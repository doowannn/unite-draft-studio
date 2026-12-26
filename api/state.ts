import { get, put } from '@vercel/blob';

const STATE_PATH = 'lcq-studio/state.json';
const MAX_BODY_BYTES = 1_500_000;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

async function readExistingBlob(): Promise<Record<string, unknown> | null> {
  try {
    const result = await get(STATE_PATH, {
      access: 'private',
      useCache: false,
    });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text);
    return isPlainObject(parsed) ? parsed : null;
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.toLowerCase().includes('not found') || message.includes('404')) {
      return null;
    }
    throw err;
  }
}

export async function GET(): Promise<Response> {
  try {
    const data = await readExistingBlob();
    if (!data) {
      return jsonResponse({ exists: false, data: null }, 200);
    }
    return jsonResponse({ exists: true, data }, 200);
  } catch (err) {
    console.error('[api/state GET]', err);
    return jsonResponse({ error: 'Gagal membaca data cloud' }, 500);
  }
}

export async function PUT(request: Request): Promise<Response> {
  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return jsonResponse({ error: 'Gagal membaca body request' }, 400);
  }

  if (rawText.length > MAX_BODY_BYTES) {
    return jsonResponse({ error: 'Ukuran payload melebihi batas maksimum' }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: 'Format JSON tidak valid' }, 400);
  }

  if (!isPlainObject(body)) {
    return jsonResponse({ error: 'Payload harus berupa JSON object' }, 400);
  }

  try {
    const expectedUpdatedAt =
      typeof body.expectedUpdatedAt === 'string' ? body.expectedUpdatedAt : null;
    const forceOverwrite = body.forceOverwrite === true;

    if (expectedUpdatedAt && !forceOverwrite) {
      const existing = await readExistingBlob();
      if (
        existing &&
        typeof existing.updatedAt === 'string' &&
        existing.updatedAt !== expectedUpdatedAt
      ) {
        return jsonResponse(
          {
            conflict: true,
            error: 'Data cloud telah diperbarui dari perangkat lain',
            updatedAt: existing.updatedAt,
            data: existing,
          },
          409
        );
      }
    }

    const payload = {
      myTeam: isPlainObject(body.myTeam) ? body.myTeam : null,
      rivalTeams: Array.isArray(body.rivalTeams) ? body.rivalTeams : [],
      scoutedPlayers: Array.isArray(body.scoutedPlayers) ? body.scoutedPlayers : [],
      savedDrafts: Array.isArray(body.savedDrafts) ? body.savedDrafts : [],
      scoreMatch: isPlainObject(body.scoreMatch) ? body.scoreMatch : null,
      tierList: isPlainObject(body.tierList) ? body.tierList : null,
      pokemonOverrides: isPlainObject(body.pokemonOverrides) ? body.pokemonOverrides : {},
      sectionUpdatedAt: isPlainObject(body.sectionUpdatedAt) ? body.sectionUpdatedAt : undefined,
      updatedAt: new Date().toISOString(),
    };

    await put(STATE_PATH, JSON.stringify(payload), {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
    });

    return jsonResponse({ ok: true, updatedAt: payload.updatedAt }, 200);
  } catch (err) {
    console.error('[api/state PUT]', err);
    return jsonResponse({ error: 'Gagal menyimpan data cloud' }, 500);
  }
}
