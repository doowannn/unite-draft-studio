const VALID_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function jsonResponse(body: unknown, status = 200, cacheControl = 'no-store, max-age=0'): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': cacheControl,
    },
  });
}

function extractId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed) || /^(www\.)?(uniteapi\.dev|u-api\.dev)\//i.test(trimmed)) {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const url = new URL(withProto);
      const host = url.hostname.toLowerCase().replace(/^www\./, '');
      if (host === 'uniteapi.dev') {
        const parts = url.pathname.split('/').filter(Boolean);
        const pIdx = parts.indexOf('p');
        if (pIdx >= 0 && parts[pIdx + 1]) {
          const candidate = decodeURIComponent(parts[pIdx + 1]);
          return VALID_ID_RE.test(candidate) ? candidate : null;
        }
        return null;
      }
      if (host === 'u-api.dev') {
        const parts = url.pathname.split('/').filter(Boolean);
        if (parts.length === 1) {
          const candidate = decodeURIComponent(parts[0]);
          return VALID_ID_RE.test(candidate) ? candidate : null;
        }
        return null;
      }
      return null;
    } catch {
      return null;
    }
  }

  return VALID_ID_RE.test(trimmed) ? trimmed : null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    });
}

function readMetaContent(html: string, keyName: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const target = keyName.toLowerCase();
  for (const tag of tags) {
    const attrs: Record<string, string> = {};
    for (const m of tag.matchAll(/([a-zA-Z0-9:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? '';
    }
    const prop = (attrs.property || attrs.name || '').toLowerCase();
    if (prop === target && attrs.content) {
      return decodeHtmlEntities(attrs.content).trim();
    }
  }
  return null;
}

function parseNumber(raw?: string): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw.replace(/[,\s]/g, ''));
  return Number.isFinite(n) ? n : undefined;
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rawQuery = url.searchParams.get('q') || '';
  const id = extractId(rawQuery);

  if (!id) {
    return jsonResponse(
      {
        ok: false,
        reason: 'invalid_id',
        message: 'Format Trainer ID atau URL UniteAPI tidak valid. Gunakan ID angka atau link uniteapi.dev/en/p/{id}.',
      },
      400
    );
  }

  const profileUrl = `https://uniteapi.dev/en/p/${encodeURIComponent(id)}`;

  try {
    const res = await fetch(profileUrl, {
      method: 'GET',
      headers: {
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (res.headers.get('cf-mitigated') || res.status === 403 || res.status === 429) {
      return jsonResponse({
        ok: false,
        reason: 'rate_limited',
        trainerId: id,
        profileUrl,
        message:
          'UniteAPI membatasi akses otomatis dari server. Buka profil di tab baru lalu gunakan Smart Paste.',
      });
    }

    if (res.status === 404) {
      return jsonResponse({
        ok: false,
        reason: 'not_found',
        trainerId: id,
        profileUrl,
        message: 'Pemain tidak ditemukan di UniteAPI. Pastikan Trainer ID atau slug benar.',
      });
    }

    if (!res.ok) {
      return jsonResponse({
        ok: false,
        reason: 'rate_limited',
        trainerId: id,
        profileUrl,
        message: `UniteAPI merespons status ${res.status}. Buka profil di tab baru lalu gunakan Smart Paste.`,
      });
    }

    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]).trim() : '';
    const ogTitle = readMetaContent(html, 'og:title') || rawTitle;
    const ogDesc = readMetaContent(html, 'og:description') || readMetaContent(html, 'description') || '';

    if (!ogTitle || `${rawTitle} ${ogTitle}`.toLowerCase().includes('player not found')) {
      return jsonResponse({
        ok: false,
        reason: 'not_found',
        trainerId: id,
        profileUrl,
        message: 'Pemain tidak ditemukan di UniteAPI. Pastikan Trainer ID atau slug benar.',
      });
    }

    const ign = ogTitle.replace(/\s*-\s*UniteAPI\s*$/i, '').trim();
    if (!ign) {
      return jsonResponse({
        ok: false,
        reason: 'rate_limited',
        trainerId: id,
        profileUrl,
        message: 'Metadata profil UniteAPI tidak dapat dibaca. Buka profil di tab baru lalu gunakan Smart Paste.',
      });
    }

    const levelMatch = ogDesc.match(/Lv\.?\s*(\d+)/i);
    const rankMatch = ogDesc.match(/Lv\.?\s*\d+\s+([^\n\r]+?)(?:\s+Battles:|\s*$)/i);
    const battlesMatch = ogDesc.match(/Battles:\s*([\d,]+)/i);
    const winsMatch = ogDesc.match(/Wins:\s*([\d,]+)/i);
    const winRateMatch = ogDesc.match(/Win%?:\s*([\d.]+)\s*%?/i);

    const battles = parseNumber(battlesMatch?.[1]);
    const wins = parseNumber(winsMatch?.[1]);
    let winRate = parseNumber(winRateMatch?.[1]);
    if (winRate === undefined && battles && wins !== undefined && battles > 0) {
      winRate = Number(((wins / battles) * 100).toFixed(1));
    }

    return jsonResponse(
      {
        ok: true,
        profile: {
          trainerId: id,
          ign,
          level: parseNumber(levelMatch?.[1]),
          rank: rankMatch?.[1]?.trim() || undefined,
          battles,
          wins,
          winRate,
          profileUrl,
          fetchedAt: new Date().toISOString(),
        },
      },
      200,
      'public, max-age=120'
    );
  } catch (err) {
    console.error('[api/player GET]', err);
    return jsonResponse({
      ok: false,
      reason: 'rate_limited',
      trainerId: id,
      profileUrl,
      message: 'Gagal menghubungi UniteAPI dari server. Buka profil di tab baru lalu gunakan Smart Paste.',
    });
  }
}
