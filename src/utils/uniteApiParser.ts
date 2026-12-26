import { POKEMON_LIST } from '../data/pokemonCatalog';
import type {
  MatchMode,
  MasteryRibbon,
  PlayerMatchEntry,
  PlayerPokemonStat,
  PlayerSearchCandidate,
  PublicPlayerMeta,
  ScoutedPlayerProfile,
} from '../types/player';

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

export function buildUniteApiSearchUrl(query: string): string {
  return `https://uniteapi.dev/en/search?q=${encodeURIComponent(query)}`;
}

export type ClassifiedPlayerQuery =
  | { kind: 'direct_id'; trainerId: string }
  | { kind: 'search'; query: string; shortUid?: string }
  | { kind: 'invalid'; message: string };

export function classifyPlayerQuery(rawInput: string): ClassifiedPlayerQuery {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      kind: 'invalid',
      message: 'Masukkan nama pemain, UID (contoh: #QKRRHE0), ID angka, atau URL UniteAPI.',
    };
  }

  // Reject arbitrary URLs from non-UniteAPI hosts (anti-SSRF)
  if (/^https?:\/\//i.test(trimmed) || /^(www\.)?[a-z0-9-]+\.[a-z]{2,}\//i.test(trimmed)) {
    const idFromUrl = extractUniteApiId(trimmed);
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

  // Short Trainer UID (e.g., QKRRHE0 or #QKRRHE0)
  if (SHORT_UID_RE.test(withoutHash) && /\d/.test(withoutHash) && /[A-Za-z]/.test(withoutHash)) {
    const normalizedUid = withoutHash.toUpperCase();
    return { kind: 'search', query: normalizedUid, shortUid: normalizedUid };
  }

  return { kind: 'search', query: trimmed };
}

export function parseUniteApiSearchHtml(html: string): PlayerSearchCandidate[] {
  const seen = new Set<string>();
  const out: PlayerSearchCandidate[] = [];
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
    const level = parseNumberToken(levelM?.[1]);

    // Trailing rank/MP span (e.g., <span class="text-sm font-medium tabular-nums">2,561</span>)
    const spanMatches = Array.from(inner.matchAll(/<span\b[^>]*>([\d,]+)<\/span>/gi));
    const lastSpanNum =
      spanMatches.length > 0 ? parseNumberToken(spanMatches[spanMatches.length - 1][1]) : undefined;

    seen.add(trainerId);
    out.push({
      trainerId,
      ign,
      level,
      masterPoints: lastSpanNum,
      profileUrl: buildUniteApiUrl(trainerId),
    });
  }

  return out;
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

function parseModeFromLine(line: string): MatchMode | null {
  const lower = line.toLowerCase();
  if (lower.includes('tournament') || lower.includes('lcq') || lower.includes('scrim')) {
    return 'Tournament';
  }
  if (lower.includes('custom')) return 'Custom';
  if (lower.includes('quick')) return 'Quick';
  if (lower.includes('unranked') || lower.includes('casual') || lower.includes('standard')) {
    return 'Casual';
  }
  if (lower.includes('ranked') || /\brank\b/.test(lower)) return 'Ranked';
  return null;
}

function parseRibbonFromLine(line: string): MasteryRibbon | undefined {
  const lower = line.toLowerCase();
  if (lower.includes('gold')) return 'gold';
  if (lower.includes('blue')) return 'blue';
  if (lower.includes('green')) return 'green';
  return undefined;
}

function parseScaledNumber(numStr: string, hasK?: string): number | undefined {
  const base = Number(numStr.replace(/,/g, ''));
  if (!Number.isFinite(base)) return undefined;
  return hasK ? Math.round(base * 1000) : Math.round(base);
}

const ARENA_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /theia sky ruins(?:\s*\([^)]+\))?/i, label: 'Theia Sky Ruins' },
  { re: /remoat stadium/i, label: 'Remoat Stadium' },
  { re: /auroma park/i, label: 'Auroma Park' },
  { re: /shivre city/i, label: 'Shivre City' },
  { re: /mer stadium/i, label: 'Mer Stadium' },
  { re: /panic parade/i, label: 'Panic Parade' },
];

function extractArena(text: string): string | undefined {
  for (const a of ARENA_PATTERNS) {
    if (a.re.test(text)) return a.label;
  }
  return undefined;
}

const TIME_AGO_RE = /\b(\d+\s+(?:sec|min|minute|hour|day|week|month|year)s?\s+ago|just now|yesterday)\b/i;
const QUEUE_RE = /\b(5-stack|trio|duo|solo|scrim|lobby)\b/i;
const VS_SCORE_RE = /\b(\d{1,4})\s*vs\s*(\d{1,4})\b/i;
const TRIPLE_KAI_RE = /\b(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})\b/;
const BREAKDOWN_RE =
  /([\d,]+)\s*battles?\s+([\d,]+)\s*wins?\s+([\d,]+)\s*loss(?:es)?(?:\s+([\d,]+)\s*mvps?)?/i;

function extractCombatMetric(
  text: string,
  labelPattern: string
): { value?: number; pct?: number } {
  const afterRe = new RegExp(`([\\d,.]+)\\s*(k)?\\s*(?:(\\d{1,3})\\s*%\\s*)?(?:${labelPattern})\\b`, 'i');
  const mAfter = text.match(afterRe);
  if (mAfter) {
    return {
      value: parseScaledNumber(mAfter[1], mAfter[2]),
      pct: mAfter[3] ? Number(mAfter[3]) : undefined,
    };
  }
  const beforeRe = new RegExp(`\\b(?:${labelPattern})[:\\s]+([\\d,.]+)\\s*(k)?(?:\\s*(\\d{1,3})\\s*%)?`, 'i');
  const mBefore = text.match(beforeRe);
  if (mBefore) {
    return {
      value: parseScaledNumber(mBefore[1], mBefore[2]),
      pct: mBefore[3] ? Number(mBefore[3]) : undefined,
    };
  }
  return {};
}

export interface SmartPasteResult {
  profilePatch: Partial<
    Pick<
      ScoutedPlayerProfile,
      | 'ign'
      | 'shortUid'
      | 'guild'
      | 'level'
      | 'rank'
      | 'rankSubtitle'
      | 'masterPoints'
      | 'favoritePokemonSlug'
      | 'battles'
      | 'wins'
      | 'winRate'
    >
  >;
  pokemonStats: PlayerPokemonStat[];
  matches: PlayerMatchEntry[];
  warnings: string[];
}

export function parseUniteApiSmartPaste(
  rawText: string,
  defaultMode: MatchMode = 'Ranked'
): SmartPasteResult {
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

  const uidM = text.match(/\bID:\s*#([A-Za-z0-9]{5,12})\b/i);
  if (uidM) profilePatch.shortUid = uidM[1].toUpperCase();
  const guildM = text.match(/\bGUILD\s+([^\n\r|]+)/i);
  if (guildM) profilePatch.guild = guildM[1].trim().slice(0, 40);
  const rankSubM = text.match(/\b(\d+x\s+Master)\b/i);
  if (rankSubM) profilePatch.rankSubtitle = rankSubM[1].trim();
  const mpM = text.match(/\b([\d,]+)\s*MP\b/);
  if (mpM) profilePatch.masterPoints = parseNumberToken(mpM[1]);
  const favM = text.match(/\bFAVORITE\s+([^\n\r|]+)/i);
  if (favM) {
    const favSlug = resolvePokemonSlugFromText(favM[1]);
    if (favSlug) profilePatch.favoritePokemonSlug = favSlug;
  }

  const lines = text
    .split('\n')
    .map((l) => l.replace(/\t+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const isOutcomeTokenLine = (s: string) =>
    /\b(victory|defeat|win|loss)\b/i.test(s) &&
    !/\b(battles|wins|win%)\s*:/i.test(s) &&
    !/\bwin%/i.test(s) &&
    !/^games\b/i.test(s) &&
    !/\b\d{1,3}(?:\.\d+)?\s*%/.test(s) &&
    !BREAKDOWN_RE.test(s);

  const isStatLine = (s: string) =>
    /\b\d{1,3}(?:\.\d+)?\s*%/.test(s) &&
    /\b\d{1,4}\b/.test(s) &&
    !VS_SCORE_RE.test(s) &&
    !TRIPLE_KAI_RE.test(s) &&
    !/\b(dmg|tkn|heal)\b/i.test(s);

  const isMatchHeaderLine = (s: string) => TIME_AGO_RE.test(s);

  // Track last parsed Pokémon stat so SEASON / ALL TIME breakdown lines attach cleanly
  let currentStatSlug: string | null = null;
  let lastExplicitMode: MatchMode | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Remember standalone mode header line (e.g., "Tournament" or "Quick Play")
    const standaloneMode =
      line.length <= 24 && !resolvePokemonSlugFromText(line) ? parseModeFromLine(line) : null;
    if (standaloneMode) {
      lastExplicitMode = standaloneMode;
      continue;
    }

    // Attach SEASON / ALL TIME breakdown rows to the previous Pokémon stat
    const isAllTimeBreakdown = /\ball[\s-]?time\b/i.test(line);
    const isSeasonBreakdown = /\bseason\b/i.test(line) && !/season\s+pokemon/i.test(line);
    const bdMatch = line.match(BREAKDOWN_RE);
    if (bdMatch && currentStatSlug) {
      const target = statsBySlug.get(currentStatSlug);
      if (target) {
        const b = parseNumberToken(bdMatch[1]);
        const w = parseNumberToken(bdMatch[2]);
        const l = parseNumberToken(bdMatch[3]);
        const mvp = parseNumberToken(bdMatch[4]);
        if (isAllTimeBreakdown) {
          target.allTimeGames = b;
          target.allTimeWins = w;
          target.allTimeLosses = l;
          target.allTimeMvps = mvp;
        } else if (isSeasonBreakdown || target.wins === undefined) {
          target.wins = w;
          target.losses = l;
          target.mvps = mvp;
          if (b && b > target.games) target.games = b;
        }
        continue;
      }
    }

    // 1. Multi-line UniteAPI match block starting with relative timestamp (e.g. "5 days ago")
    if (isMatchHeaderLine(line)) {
      const blockLines: string[] = [line];
      let j = i + 1;
      while (
        j < lines.length &&
        j < i + 14 &&
        !isMatchHeaderLine(lines[j]) &&
        !/^season\s+pokemon/i.test(lines[j])
      ) {
        blockLines.push(lines[j]);
        j++;
      }
      const blockText = blockLines.join(' | ');
      const slug = resolvePokemonSlugFromText(blockText);
      const vsMatch = blockText.match(VS_SCORE_RE);
      const tripleMatch = blockText.match(TRIPLE_KAI_RE);
      const explicitOutcome = blockText.match(/\b(victory|defeat|win|loss)\b/i);

      if (slug && (vsMatch || tripleMatch || explicitOutcome)) {
        const allyScore = vsMatch ? Number(vsMatch[1]) : undefined;
        const enemyScore = vsMatch ? Number(vsMatch[2]) : undefined;
        const surrendered = /\bsurrendered\b/i.test(blockText) || undefined;
        let result: 'win' | 'loss' = 'win';
        if (explicitOutcome) {
          const tok = explicitOutcome[1].toLowerCase();
          result = tok === 'victory' || tok === 'win' ? 'win' : 'loss';
        } else if (allyScore !== undefined && enemyScore !== undefined) {
          result = allyScore >= enemyScore ? 'win' : 'loss';
        } else if (surrendered) {
          result = 'loss';
        }

        const timeMatch = line.match(TIME_AGO_RE);
        const queueMatch = blockText.match(QUEUE_RE);
        const dmg = extractCombatMetric(blockText, 'dmg|damage|dealt');
        const tkn = extractCombatMetric(blockText, 'tkn|taken');
        const heal = extractCombatMetric(blockText, 'heal|healing|rec');
        const kaPair = !tripleMatch
          ? blockText.match(/(\d{1,2})\s*[/·,\s]+\s*(\d{1,2})\s*(?:a|assists?)/i)
          : null;

        matches.push({
          id: `m-${Date.now()}-${matches.length}`,
          result,
          mode: parseModeFromLine(blockText) ?? lastExplicitMode ?? defaultMode,
          pokemonSlug: slug,
          arena: extractArena(blockText),
          queueType: queueMatch ? queueMatch[1] : undefined,
          surrendered,
          allyScore,
          enemyScore,
          score: allyScore,
          kills: tripleMatch ? Number(tripleMatch[1]) : kaPair ? Number(kaPair[1]) : undefined,
          assists: tripleMatch ? Number(tripleMatch[2]) : kaPair ? Number(kaPair[2]) : undefined,
          interrupts: tripleMatch ? Number(tripleMatch[3]) : undefined,
          damageDealt: dmg.value,
          damageDealtPct: dmg.pct,
          damageTaken: tkn.value,
          damageTakenPct: tkn.pct,
          healing: heal.value,
          healingPct: heal.pct,
          playedAt: timeMatch ? timeMatch[1] : undefined,
          source: 'paste',
        });
        i = j - 1;
        continue;
      }
    }

    const nextLine = lines[i + 1] || '';
    const slug = resolvePokemonSlugFromText(line);

    const lineIsStat = isStatLine(line);
    const hasMatchOutcome = !lineIsStat && isOutcomeTokenLine(line);
    const hasMatchOutcomePrev = !lineIsStat && i > 0 && isOutcomeTokenLine(lines[i - 1]);
    const hasMatchOutcomeNext = !lineIsStat && isOutcomeTokenLine(nextLine);

    // 2. Single-line or outcome-paired match entry (original Smart Paste format)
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
        const vsM = windowText.match(VS_SCORE_RE);
        const tripleM = windowText.match(TRIPLE_KAI_RE);
        const kaM = !tripleM
          ? windowText.match(/(\d{1,2})\s*(?:k|kills?)\s*[/·,\s]+\s*(\d{1,2})\s*(?:a|assists?)/i)
          : null;
        const slashKaM = !tripleM && !kaM ? windowText.match(/\b(\d{1,2})\s*\/\s*(\d{1,2})\b/) : null;
        const dmg = extractCombatMetric(windowText, 'dmg|damage|dealt');
        const tkn = extractCombatMetric(windowText, 'tkn|taken');
        const heal = extractCombatMetric(windowText, 'heal|healing|rec');
        const queueM = windowText.match(QUEUE_RE);

        const entry: PlayerMatchEntry = {
          id: `m-${Date.now()}-${matches.length}`,
          result,
          mode: parseModeFromLine(windowText) ?? lastExplicitMode ?? defaultMode,
          pokemonSlug: slug,
          arena: extractArena(windowText),
          queueType: queueM ? queueM[1] : undefined,
          surrendered: /\bsurrendered\b/i.test(windowText) || undefined,
          allyScore: vsM ? Number(vsM[1]) : undefined,
          enemyScore: vsM ? Number(vsM[2]) : undefined,
          score: parseNumberToken(scoreM?.[1]) ?? (vsM ? Number(vsM[1]) : undefined),
          kills: tripleM
            ? Number(tripleM[1])
            : kaM
            ? Number(kaM[1])
            : slashKaM
            ? Number(slashKaM[1])
            : undefined,
          assists: tripleM
            ? Number(tripleM[2])
            : kaM
            ? Number(kaM[2])
            : slashKaM
            ? Number(slashKaM[2])
            : undefined,
          interrupts: tripleM ? Number(tripleM[3]) : undefined,
          damageDealt: dmg.value,
          damageDealtPct: dmg.pct,
          damageTaken: tkn.value,
          damageTakenPct: tkn.pct,
          healing: heal.value,
          healingPct: heal.pct,
          source: 'paste',
        };
        matches.push(entry);
        if (!hasMatchOutcome && hasMatchOutcomeNext) i++;
        continue;
      }
    }

    // 3. Pokemon stats line detection (with or without trailing "%" sign)
    if (slug && !/\bfavorite\b/i.test(line)) {
      const lookahead = lines.slice(i, i + 5);
      const headerStyleBlock = lookahead.some((l) => /\bgames\b/i.test(l) || /\bwin%\b/i.test(l));

      let games: number | undefined;
      let winRate: number | undefined;
      let combined = line;

      if (headerStyleBlock && !/%/.test(line)) {
        // UniteAPI Season Pokémon card layout: "Zoroark" / "Games Win%" / "49 81.6"
        const numTokens = lookahead
          .slice(1)
          .join(' ')
          .match(/\b\d+(?:\.\d+)?\b/g);
        const gamesLabelIdx = lookahead.findIndex((l) => /^games$/i.test(l));
        const wrLabelIdx = lookahead.findIndex((l) => /^win%?$/i.test(l));
        if (gamesLabelIdx > 0 && wrLabelIdx > 0) {
          const gRaw = lookahead[gamesLabelIdx + 1]?.match(/^\d+$/)?.[0];
          const wRaw = lookahead[wrLabelIdx + 1]?.match(/^\d+(?:\.\d+)?$/)?.[0];
          games = parseNumberToken(gRaw);
          winRate = parseNumberToken(wRaw);
          i = Math.min(lines.length - 1, i + Math.max(gamesLabelIdx, wrLabelIdx) + 1);
        } else if (numTokens && numTokens.length >= 2) {
          const gCand = Number(numTokens[0]);
          const wCand = Number(numTokens[1]);
          if (Number.isInteger(gCand) && gCand > 0 && wCand >= 0 && wCand <= 100) {
            games = gCand;
            winRate = wCand;
          }
        }
        combined = lookahead.join(' ');
      } else {
        combined = /^\d/.test(nextLine) && !/\d/.test(line) ? `${line} ${nextLine}` : line;
        const pctMatch = combined.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
        const gamesLabelMatch = combined.match(/([\d,]+)\s*(?:games?|battles?|matches?|main|g)\b/i);
        const bareNums = combined
          .replace(/(\d{1,3}(?:\.\d+)?)\s*%/g, ' ')
          .match(/\b\d{1,4}\b/g);

        games = gamesLabelMatch
          ? parseNumberToken(gamesLabelMatch[1])
          : bareNums && bareNums.length > 0 && pctMatch
          ? parseNumberToken(bareNums[0])
          : undefined;
        winRate = pctMatch ? Number(pctMatch[1]) : undefined;
      }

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
        currentStatSlug = slug;
      }
    }
  }

  const pokemonStats = Array.from(statsBySlug.values()).sort((a, b) => b.games - a.games);
  if (pokemonStats.length === 0 && matches.length === 0 && Object.keys(profilePatch).length === 0) {
    warnings.push(
      'Tidak ditemukan pola statistik Pokemon atau match history. Pastikan baris memuat nama Pokemon, jumlah game, dan WR% (contoh: "Blaziken 248 Games 66.1%") atau blok match history dari UniteAPI.'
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
