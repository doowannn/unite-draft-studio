import { get, put } from '@vercel/blob';

const STATE_PATH = 'lcq-studio/state.json';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}

export async function GET(): Promise<Response> {
  try {
    const result = await get(STATE_PATH, {
      access: 'private',
      useCache: false,
    });

    if (!result || result.statusCode !== 200 || !result.stream) {
      return jsonResponse({ exists: false, data: null }, 200);
    }

    const text = await new Response(result.stream).text();
    const data = JSON.parse(text);
    return jsonResponse({ exists: true, data }, 200);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    if (message.toLowerCase().includes('not found') || message.includes('404')) {
      return jsonResponse({ exists: false, data: null }, 200);
    }
    return jsonResponse({ error: 'Gagal membaca data cloud', detail: message }, 500);
  }
}

export async function PUT(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Payload tidak valid' }, 400);
    }

    const payload = {
      myTeam: body.myTeam ?? null,
      rivalTeams: Array.isArray(body.rivalTeams) ? body.rivalTeams : [],
      savedDrafts: Array.isArray(body.savedDrafts) ? body.savedDrafts : [],
      scoreMatch: body.scoreMatch ?? null,
      tierList: body.tierList ?? null,
      pokemonOverrides: body.pokemonOverrides && typeof body.pokemonOverrides === 'object' ? body.pokemonOverrides : {},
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
    const message = err instanceof Error ? err.message : 'Unknown error';
    return jsonResponse({ error: 'Gagal menyimpan data cloud', detail: message }, 500);
  }
}
