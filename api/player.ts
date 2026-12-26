const VALID_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const NUMERIC_TRAINER_ID_RE = /^\d{10,24}$/;
const SHORT_UID_RE = /^[A-Za-z0-9]{5,10}$/;
const UNSAFE_QUERY_CHARS_RE = /[/\\<>"'`]/;

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

interface SearchCandidate {
  trainerId: string;
  ign: string;
  level?: number;
  masterPoints?: number;
  profileUrl: string;
}

function jsonResponse(body: unknown, status = 200, cacheControl = 'no-store, max-age=0'): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': cacheControl,
    },
  });
}

function extractUrlId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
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

type ClassifiedQuery =
  | { kind: 'direct_id'; trainerId: string }
  | { kind: 'search'; query: string; shortUid?: string }
  | { kind: 'invalid'; message: string };

function classifyQuery(rawInput: string): ClassifiedQuery {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      kind: 'invalid',
      message: 'Masukkan nama pemain, UID (contoh: #QKRRHE0), ID angka, atau URL UniteAPI.',
    };
  }

  // Reject arbitrary URLs from non-UniteAPI hosts (anti-SSRF)
  if (/^https?:\/\//i.test(trimmed) || /^(www\.)?[a-z0-9-]+\.[a-z]{2,}\//i.test(trimmed)) {
    const idFromUrl = extractUrlId(trimmed);
    if (!idFromUrl) {
      return {
        kind: 'invalid',
        message: 'URL tidak valid. Gunakan link profil uniteapi.dev/en/p/{id} atau u-api.dev/{id}.',
      };
    }
    return { kind: 'direct_id', trainerId: idFromUrl };
  }

  if (NUMERIC_TRAINER_ID_RE.test(trimmed)) {
    return { kind: 'direct_id', trainerId: trimmed };
  }

  const withoutHash = trimmed.replace(/^#/, '').trim();
  if (
    !withoutHash ||
    withoutHash.length > 64 ||
    UNSAFE_QUERY_CHARS_RE.test(withoutHash) ||
    hasControlChars(withoutHash)
  ) {
    return {
      kind: 'invalid',
      message: 'Format pencarian tidak valid. Hindari karakter / \\ < > atau lebih dari 64 karakter.',
    };
  }

  if (SHORT_UID_RE.test(withoutHash) && /\d/.test(withoutHash) && /[A-Za-z]/.test(withoutHash)) {
    const normalizedUid = withoutHash.toUpperCase();
    return { kind: 'search', query: normalizedUid, shortUid: normalizedUid };
  }

  return { kind: 'search', query: trimmed };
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

function parseSearchHtml(html: string): SearchCandidate[] {
  const seen = new Set<string>();
  const out: SearchCandidate[] = [];
  const anchorRe = /<a\b[^>]*href="(?:\/en)?\/p\/([A-Za-z0-9_-]{6,64})"[^>]*>([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(anchorRe)) {
    const trainerId = match[1];
    if (!VALID_ID_RE.test(trainerId) || seen.has(trainerId)) continue;
    const inner = match[2];

    const firstP = inner.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i);
    const plainFull = decodeHtmlEntities(inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim();
    let ign = firstP
      ? decodeHtmlEntities(firstP[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')).trim()
      : '';
    if (!ign) {
      const beforeLevel = plainFull.split(/\bLevel\b/i)[0]?.trim();
      ign = beforeLevel || trainerId;
    }

    const levelM = inner.match(/Level\s*(?:<!--[\s\S]*?-->\s*)*(\d+)/i);
    const spanMatches = Array.from(inner.matchAll(/<span\b[^>]*>([\d,]+)<\/span>/gi));
    const lastSpanNum =
      spanMatches.length > 0 ? parseNumber(spanMatches[spanMatches.length - 1][1]) : undefined;

    seen.add(trainerId);
    out.push({
      trainerId,
      ign,
      level: parseNumber(levelM?.[1]),
      masterPoints: lastSpanNum,
      profileUrl: `https://uniteapi.dev/en/p/${encodeURIComponent(trainerId)}`,
    });
  }

  return out;
}

type FetchProfileResult =
  | {
      ok: true;
      profile: {
        trainerId: string;
        ign: string;
        level?: number;
        rank?: string;
        battles?: number;
        wins?: number;
        winRate?: number;
        profileUrl: string;
        fetchedAt: string;
      };
    }
  | {
      ok: false;
      reason: 'not_found' | 'rate_limited';
      message: string;
      profileUrl: string;
    };

async function fetchProfileById(id: string): Promise<FetchProfileResult> {
  const profileUrl = `https://uniteapi.dev/en/p/${encodeURIComponent(id)}`;
  const res = await fetch(profileUrl, {
    method: 'GET',
    headers: { Accept: 'text/html,application/xhtml+xml' },
    signal: AbortSignal.timeout(10000),
  });

  if (res.headers.get('cf-mitigated') || res.status === 403 || res.status === 429) {
    return {
      ok: false,
      reason: 'rate_limited',
      profileUrl,
      message:
        'UniteAPI membatasi akses otomatis dari server. Buka profil di tab baru lalu gunakan Smart Paste.',
    };
  }
  if (res.status === 404) {
    return {
      ok: false,
      reason: 'not_found',
      profileUrl,
      message: 'Pemain tidak ditemukan di UniteAPI. Pastikan nama, UID, atau ID benar.',
    };
  }
  if (!res.ok) {
    return {
      ok: false,
      reason: 'rate_limited',
      profileUrl,
      message: `UniteAPI merespons status ${res.status}. Buka profil di tab baru lalu gunakan Smart Paste.`,
    };
  }

  const html = await res.text();
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]).trim() : '';
  const ogTitle = readMetaContent(html, 'og:title') || rawTitle;
  const ogDesc = readMetaContent(html, 'og:description') || readMetaContent(html, 'description') || '';

  if (!ogTitle || `${rawTitle} ${ogTitle}`.toLowerCase().includes('player not found')) {
    return {
      ok: false,
      reason: 'not_found',
      profileUrl,
      message: 'Pemain tidak ditemukan di UniteAPI. Pastikan nama, UID, atau ID benar.',
    };
  }

  const ign = ogTitle.replace(/\s*-\s*UniteAPI\s*$/i, '').trim();
  if (!ign) {
    return {
      ok: false,
      reason: 'rate_limited',
      profileUrl,
      message: 'Metadata profil UniteAPI tidak dapat dibaca. Buka profil di tab baru lalu gunakan Smart Paste.',
    };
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

  return {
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
  };
}

type FetchSearchResult =
  | { ok: true; searchUrl: string; candidates: SearchCandidate[] }
  | { ok: false; reason: 'rate_limited'; searchUrl: string; message: string };

async function fetchSearchCandidates(query: string): Promise<FetchSearchResult> {
  const searchUrl = `https://uniteapi.dev/en/search?q=${encodeURIComponent(query)}`;
  const res = await fetch(searchUrl, {
    method: 'GET',
    headers: { Accept: 'text/html,application/xhtml+xml' },
    signal: AbortSignal.timeout(10000),
  });

  if (res.headers.get('cf-mitigated') || res.status === 403 || res.status === 429 || !res.ok) {
    return {
      ok: false,
      reason: 'rate_limited',
      searchUrl,
      message:
        'UniteAPI membatasi pencarian otomatis dari server. Buka pencarian di tab baru untuk melihat hasilnya.',
    };
  }

  const html = await res.text();
  const candidates = parseSearchHtml(html);
  const qLower = query.toLowerCase();
  candidates.sort((a, b) => {
    const aExact = a.ign.toLowerCase() === qLower ? 0 : 1;
    const bExact = b.ign.toLowerCase() === qLower ? 0 : 1;
    return aExact - bExact;
  });

  return { ok: true, searchUrl, candidates };
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rawQuery = url.searchParams.get('q') || '';
  const classified = classifyQuery(rawQuery);

  if (classified.kind === 'invalid') {
    return jsonResponse(
      { ok: false, reason: 'invalid_id', message: classified.message },
      400
    );
  }

  try {
    if (classified.kind === 'direct_id') {
      const profileRes = await fetchProfileById(classified.trainerId);
      if (profileRes.ok) {
        return jsonResponse(
          { ok: true, mode: 'profile', profile: profileRes.profile },
          200,
          'public, max-age=120'
        );
      }

      if (profileRes.reason === 'not_found') {
        const searchFallback = await fetchSearchCandidates(classified.trainerId);
        if (searchFallback.ok && searchFallback.candidates.length === 1) {
          const single = searchFallback.candidates[0];
          const resolved = await fetchProfileById(single.trainerId);
          if (resolved.ok) {
            return jsonResponse(
              {
                ok: true,
                mode: 'profile',
                profile: { ...resolved.profile, masterPoints: single.masterPoints },
              },
              200,
              'public, max-age=120'
            );
          }
        }
        if (searchFallback.ok && searchFallback.candidates.length > 1) {
          return jsonResponse(
            {
              ok: true,
              mode: 'candidates',
              query: classified.trainerId,
              searchUrl: searchFallback.searchUrl,
              candidates: searchFallback.candidates,
            },
            200,
            'public, max-age=120'
          );
        }
      }

      return jsonResponse({
        ok: false,
        reason: profileRes.reason,
        trainerId: classified.trainerId,
        profileUrl: profileRes.profileUrl,
        message: profileRes.message,
      });
    }

    // Name or short Trainer UID search
    const searchRes = await fetchSearchCandidates(classified.query);
    if (!searchRes.ok) {
      return jsonResponse({
        ok: false,
        reason: searchRes.reason,
        searchUrl: searchRes.searchUrl,
        message: searchRes.message,
      });
    }

    if (searchRes.candidates.length === 0) {
      return jsonResponse({
        ok: false,
        reason: 'not_found',
        searchUrl: searchRes.searchUrl,
        message: `Pemain "${classified.query}" tidak ditemukan di UniteAPI. Coba cek ejaan nama atau gunakan UID/ID angka.`,
      });
    }

    if (searchRes.candidates.length === 1) {
      const single = searchRes.candidates[0];
      const profileRes = await fetchProfileById(single.trainerId);
      if (profileRes.ok) {
        return jsonResponse(
          {
            ok: true,
            mode: 'profile',
            profile: {
              ...profileRes.profile,
              shortUid: classified.shortUid,
              masterPoints: single.masterPoints,
            },
          },
          200,
          'public, max-age=120'
        );
      }

      return jsonResponse(
        {
          ok: true,
          mode: 'candidates',
          query: classified.query,
          searchUrl: searchRes.searchUrl,
          candidates: searchRes.candidates,
        },
        200,
        'public, max-age=60'
      );
    }

    return jsonResponse(
      {
        ok: true,
        mode: 'candidates',
        query: classified.query,
        searchUrl: searchRes.searchUrl,
        candidates: searchRes.candidates,
      },
      200,
      'public, max-age=120'
    );
  } catch (err) {
    console.error('[api/player GET]', err);
    return jsonResponse({
      ok: false,
      reason: 'rate_limited',
      searchUrl:
        classified.kind === 'search'
          ? `https://uniteapi.dev/en/search?q=${encodeURIComponent(classified.query)}`
          : undefined,
      profileUrl:
        classified.kind === 'direct_id'
          ? `https://uniteapi.dev/en/p/${encodeURIComponent(classified.trainerId)}`
          : undefined,
      message: 'Gagal menghubungi UniteAPI dari server. Buka profil di tab baru lalu gunakan Smart Paste.',
    });
  }
}
