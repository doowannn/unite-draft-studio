import { POKEMON_LIST } from '../data/pokemonCatalog';
import type {
  MatchMode,
  MasteryRibbon,
  PlayerMatchEntry,
  PlayerPokemonStat,
  PublicPlayerMeta,
  ScoutedPlayerProfile,
} from '../types/player';

const VALID_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

const EXTRA_ALIASES: Record<string, string> = {
  'alolan ninetales': 'ninetales',
  'alolan raichu': 'raichu',
  'galarian rapidash': 'rapidash',
  'mr mime': 'mr-mime',
  'mr. mime': 'mr-mime',
  'ho oh': 'ho-oh',
  'ho-oh': 'ho-oh',
  sirfetchd: 'sirfetchd',
  "sirfetch'd": 'sirfetchd',
  'mewtwo x': 'mewtwox',
  'mewtwo y': 'mewtwoy',
  'mega mewtwo x': 'mewtwox',
  'mega mewtwo y': 'mewtwoy',
  'mega charizard x': 'mega-charizard-x',
  'mega charizard y': 'mega-charizard-y',
  'mega gyarados': 'mega-gyarados',
  'mega lucario': 'mega-lucario',
  'urshifu rapid strike': 'urshifu',
  'urshifu single strike': 'urshifu',
};

interface AliasEntry {
  alias: string;
  slug: string;
  regex: RegExp;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ALIAS_ENTRIES: AliasEntry[] = (() => {
  const map = new Map<string, string>();
  for (const p of POKEMON_LIST) {
    map.set(p.displayName.toLowerCase(), p.slug);
    map.set(p.name.toLowerCase(), p.slug);
    map.set(p.slug.toLowerCase(), p.slug);
    map.set(p.slug.replace(/-/g, ' ').toLowerCase(), p.slug);
  }
  for (const [alias, slug] of Object.entries(EXTRA_ALIASES)) {
    map.set(alias.toLowerCase(), slug);
  }

  return Array.from(map.entries())
    .sort((a, b) => b[0].length - a[0].length)
    .map(([alias, slug]) => ({
      alias,
      slug,
      regex: new RegExp(`(?<![a-z0-9])${escapeRegex(alias)}(?![a-z0-9])`, 'i'),
    }));
})();

export function extractUniteApiId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed) || /^(www\.)?(uniteapi\.dev|u-api\.dev)\//i.test(trimmed)) {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const url = new URL(withProto);
      const host = url.hostname.toLowerCase().replace(/^www\./, '');
      if (host === 'uniteapi.dev') {
        const parts = url.pathname.split('/').filter(Boolean);
        // Supported forms: /en/p/<id>, /p/<id>, /<locale>/p/<id>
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

export function buildUniteApiUrl(trainerId: string): string {
  return `https://uniteapi.dev/en/p/${encodeURIComponent(trainerId)}`;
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

function parseNumberToken(raw?: string): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/[,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

export type ParseMetaResult =
  | { ok: true; profile: PublicPlayerMeta }
  | { ok: false; reason: 'not_found' | 'unparseable'; message: string };

export function parseUniteApiMetaHtml(html: string, trainerId: string): ParseMetaResult {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]).trim() : '';
  const ogTitle = readMetaContent(html, 'og:title') || rawTitle;
  const ogDesc = readMetaContent(html, 'og:description') || readMetaContent(html, 'description') || '';

  const combinedTitle = `${rawTitle} ${ogTitle}`.toLowerCase();
  if (!ogTitle || combinedTitle.includes('player not found')) {
    return {
      ok: false,
      reason: 'not_found',
      message: 'Pemain tidak ditemukan di UniteAPI. Pastikan Trainer ID atau slug benar.',
    };
  }

  const ign = ogTitle.replace(/\s*-\s*UniteAPI\s*$/i, '').trim();
  if (!ign) {
    return {
      ok: false,
      reason: 'unparseable',
      message: 'Metadata profil UniteAPI tidak dapat dibaca. Buka profil di tab baru lalu gunakan Smart Paste.',
    };
  }

  // Example og:description: "Lv.92 Legend\nBattles: 8488 Wins: 5488 Win%: 64.7%"
  const levelMatch = ogDesc.match(/Lv\.?\s*(\d+)/i);
  const rankMatch = ogDesc.match(/Lv\.?\s*\d+\s+([^\n\r]+?)(?:\s+Battles:|\s*$)/i);
  const battlesMatch = ogDesc.match(/Battles:\s*([\d,]+)/i);
  const winsMatch = ogDesc.match(/Wins:\s*([\d,]+)/i);
  const winRateMatch = ogDesc.match(/Win%?:\s*([\d.]+)\s*%?/i);

  const battles = parseNumberToken(battlesMatch?.[1]);
  const wins = parseNumberToken(winsMatch?.[1]);
  let winRate = parseNumberToken(winRateMatch?.[1]);
  if (winRate === undefined && battles && wins !== undefined && battles > 0) {
    winRate = Number(((wins / battles) * 100).toFixed(1));
  }

  return {
    ok: true,
    profile: {
      trainerId,
      ign,
      level: parseNumberToken(levelMatch?.[1]),
      rank: rankMatch?.[1]?.trim() || undefined,
      battles,
      wins,
      winRate,
      profileUrl: buildUniteApiUrl(trainerId),
      fetchedAt: new Date().toISOString(),
    },
  };
}

export function resolvePokemonSlugFromText(text: string): string | null {
  const normalized = text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return null;
  for (const entry of ALIAS_ENTRIES) {
    if (entry.regex.test(normalized)) return entry.slug;
  }
  return null;
}

function parseModeFromLine(line: string): MatchMode {
  const lower = line.toLowerCase();
  if (lower.includes('tournament') || lower.includes('lcq') || lower.includes('scrim')) {
    return 'Tournament';
  }
  if (lower.includes('custom')) return 'Custom';
  if (lower.includes('quick')) return 'Quick';
  if (lower.includes('casual') || lower.includes('standard')) return 'Casual';
  return 'Ranked';
}

function parseRibbonFromLine(line: string): MasteryRibbon | undefined {
  const lower = line.toLowerCase();
  if (lower.includes('gold')) return 'gold';
  if (lower.includes('blue')) return 'blue';
  if (lower.includes('green')) return 'green';
  return undefined;
}

export interface SmartPasteResult {
  profilePatch: Partial<Pick<ScoutedPlayerProfile, 'ign' | 'level' | 'rank' | 'battles' | 'wins' | 'winRate'>>;
  pokemonStats: PlayerPokemonStat[];
  matches: PlayerMatchEntry[];
  warnings: string[];
}

export function parseUniteApiSmartPaste(rawText: string): SmartPasteResult {
  const profilePatch: SmartPasteResult['profilePatch'] = {};
  const statsBySlug = new Map<string, PlayerPokemonStat>();
  const matches: PlayerMatchEntry[] = [];
  const warnings: string[] = [];

  const text = rawText.replace(/\r\n/g, '\n').trim();
  if (!text) {
    return { profilePatch, pokemonStats: [], matches: [], warnings: ['Teks kosong.'] };
  }

  // Extract optional profile summary fields anywhere in the paste
  const lvM = text.match(/Lv\.?\s*(\d+)/i);
  if (lvM) profilePatch.level = parseNumberToken(lvM[1]);
  const rankM = text.match(/Lv\.?\s*\d+\s+([A-Za-z0-9 +'-]{3,28})(?:\n|Battles:|$)/i);
  if (rankM) profilePatch.rank = rankM[1].trim();
  const batM = text.match(/Battles:\s*([\d,]+)/i);
  if (batM) profilePatch.battles = parseNumberToken(batM[1]);
  const winM = text.match(/Wins:\s*([\d,]+)/i);
  if (winM) profilePatch.wins = parseNumberToken(winM[1]);
  const wrM = text.match(/Win%?:\s*([\d.]+)\s*%?/i);
  if (wrM) profilePatch.winRate = parseNumberToken(wrM[1]);

  const lines = text
    .split('\n')
    .map((l) => l.replace(/\t+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const isOutcomeTokenLine = (s: string) =>
    /\b(victory|defeat|win|loss)\b/i.test(s) &&
    !/\b(battles|wins|win%)\s*:/i.test(s) &&
    !/\b\d{1,3}(?:\.\d+)?\s*%/.test(s);

  const isStatLine = (s: string) =>
    /\b\d{1,3}(?:\.\d+)?\s*%/.test(s) && /\b\d{1,4}\b/.test(s);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nextLine = lines[i + 1] || '';
    const slug = resolvePokemonSlugFromText(line);

    const lineIsStat = isStatLine(line);
    const hasMatchOutcome = !lineIsStat && isOutcomeTokenLine(line);
    const hasMatchOutcomePrev = !lineIsStat && i > 0 && isOutcomeTokenLine(lines[i - 1]);
    const hasMatchOutcomeNext = !lineIsStat && isOutcomeTokenLine(nextLine);

    // Match history entry detection (single-line or paired with adjacent outcome line)
    if (slug && (hasMatchOutcome || hasMatchOutcomePrev || hasMatchOutcomeNext)) {
      const windowText = hasMatchOutcome
        ? line
        : [hasMatchOutcomePrev ? lines[i - 1] : '', line, hasMatchOutcomeNext ? nextLine : '']
            .filter(Boolean)
            .join(' | ');
      const outcomeMatch = windowText.match(/\b(victory|defeat|win|loss)\b/i);
      if (outcomeMatch) {
        const token = outcomeMatch[1].toLowerCase();
        const result = token === 'victory' || token === 'win' ? 'win' : 'loss';
        const scoreM = windowText.match(/(?:score|skor)[:\s]*(\d{1,3})/i);
        const kaM = windowText.match(/(\d{1,2})\s*(?:k|kills?)\s*[/·,\s]+\s*(\d{1,2})\s*(?:a|assists?)/i);
        const slashKaM = !kaM ? windowText.match(/\b(\d{1,2})\s*\/\s*(\d{1,2})\b/) : null;
        const dmgM = windowText.match(/([\d,.]+)\s*(k)?\s*(?:dmg|damage|dealt)/i);
        let damageDealt: number | undefined;
        if (dmgM) {
          const base = Number(dmgM[1].replace(/,/g, ''));
          if (Number.isFinite(base)) {
            damageDealt = dmgM[2] ? Math.round(base * 1000) : Math.round(base);
          }
        }
        const entry: PlayerMatchEntry = {
          id: `m-${Date.now()}-${matches.length}`,
          result,
          mode: parseModeFromLine(windowText),
          pokemonSlug: slug,
          score: parseNumberToken(scoreM?.[1]),
          kills: kaM ? Number(kaM[1]) : slashKaM ? Number(slashKaM[1]) : undefined,
          assists: kaM ? Number(kaM[2]) : slashKaM ? Number(slashKaM[2]) : undefined,
          damageDealt,
          source: 'paste',
        };
        matches.push(entry);
        if (!hasMatchOutcome && hasMatchOutcomeNext) i++;
        continue;
      }
    }

    // Pokemon stats line detection (e.g., "Blaziken 248 Games 66.1%", "Zacian 190 63.2%")
    if (slug) {
      const combined = /^\d/.test(nextLine) && !/\d/.test(line) ? `${line} ${nextLine}` : line;
      const pctMatch = combined.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
      const gamesLabelMatch = combined.match(/([\d,]+)\s*(?:games?|battles?|matches?|main|g)\b/i);
      const bareNums = combined
        .replace(/(\d{1,3}(?:\.\d+)?)\s*%/g, ' ')
        .match(/\b\d{1,4}\b/g);

      const games = gamesLabelMatch
        ? parseNumberToken(gamesLabelMatch[1])
        : bareNums && bareNums.length > 0 && pctMatch
        ? parseNumberToken(bareNums[0])
        : undefined;
      const winRate = pctMatch ? Number(pctMatch[1]) : undefined;

      if (games !== undefined && games > 0 && winRate !== undefined && winRate >= 0 && winRate <= 100) {
        const prev = statsBySlug.get(slug);
        if (!prev || games > prev.games) {
          statsBySlug.set(slug, {
            slug,
            games,
            winRate: Number(winRate.toFixed(1)),
            ribbon: parseRibbonFromLine(combined),
          });
        }
      }
    }
  }

  const pokemonStats = Array.from(statsBySlug.values()).sort((a, b) => b.games - a.games);
  if (pokemonStats.length === 0 && matches.length === 0 && Object.keys(profilePatch).length === 0) {
    warnings.push(
      'Tidak ditemukan pola statistik Pokémon atau match history. Pastikan baris memuat nama Pokémon, jumlah game, dan WR% (contoh: "Blaziken 248 Games 66.1%") atau hasil match (contoh: "Win Ranked Blaziken 9/11 Skor 142").'
    );
  }

  return { profilePatch, pokemonStats, matches, warnings };
}

export function suggestPoolTiersFromStats(stats: PlayerPokemonStat[]): {
  mustBan: string[];
  primary: string[];
  comfort: string[];
} {
  const sorted = [...stats].sort((a, b) => b.games - a.games || b.winRate - a.winRate);
  const mustBan: string[] = [];
  const primary: string[] = [];
  const comfort: string[] = [];

  for (const s of sorted.slice(0, 10)) {
    if (mustBan.length < 2 && (s.winRate >= 58 || s.games >= 100)) {
      mustBan.push(s.slug);
    } else if (primary.length < 3) {
      primary.push(s.slug);
    } else if (comfort.length < 4) {
      comfort.push(s.slug);
    }
  }

  return { mustBan, primary, comfort };
}
