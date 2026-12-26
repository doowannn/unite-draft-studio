import seedMyTeam from '../data/myTeam.json';
import seedRivals from '../data/rivalTeams.json';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../data/pokemonCatalog';
import type { ActiveDraftState, DraftMode, DraftSet, PickSetup, SavedDraft, TeamSide } from '../types/draft';
import type { PokemonOverridesMap } from '../types/pokemon';
import type { MatchMode, PlayerMatchEntry, PlayerPokemonStat, ScoutedPlayerProfile } from '../types/player';
import type { PlayerRole, RivalPlayer, RivalTeam } from '../types/rival';
import type { GoalZoneId, ScoreMatchState, TeamScoreState } from '../types/score';
import { TIER_ORDER, type CustomTierList } from '../types/tierlist';
import type { TeamAnalysis } from './analyzer';
import { createInitialGoals, createInitialScoreMatch, GOAL_ORDER, getLeftTeamAdvice } from './scoreCalculator';

const KEYS = {
  MY_TEAM: 'uds_my_team_skj_v1',
  RIVALS: 'uds_rival_teams_v3',
  DRAFTS: 'uds_saved_drafts_v1',
  ACTIVE_DRAFT: 'uds_active_draft_v1',
  SCORE: 'uds_score_match_v2',
  TIER_LIST: 'uds_custom_tierlist_v1',
  HERO_OVERRIDES: 'uds_hero_overrides_v1',
  PLAYERS: 'uds_scouted_players_v1',
};

const DEFAULT_ROLE_SLOTS: PlayerRole[] = [
  'Supporter',
  'Top Lane',
  'Jungle',
  'Bottom Lane',
  'Defender',
];

const VALID_PLAYER_ROLES = new Set<PlayerRole>([
  'Supporter',
  'Top Lane',
  'Jungle',
  'Bottom Lane',
  'Defender',
  'Flex',
]);

export type DraftSessionTag = 'prep' | 'scrim' | 'lcq';

export type StoredActiveDraft = ActiveDraftState & {
  sessionTag?: DraftSessionTag;
};

function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode exceptions gracefully
  }
}

export async function safeCopyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to legacy execCommand below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function loadActiveDraft(): StoredActiveDraft | null {
  try {
    const raw = localStorage.getItem(KEYS.ACTIVE_DRAFT);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredActiveDraft> | null;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.sets) || parsed.sets.length === 0) {
      return null;
    }
    const rawTag = parsed.sessionTag;
    const sessionTag: DraftSessionTag =
      rawTag === 'scrim' || rawTag === 'lcq' ? rawTag : 'prep';
    return {
      draftId: typeof parsed.draftId === 'string' && parsed.draftId ? parsed.draftId : `draft-${Date.now()}`,
      draftName: typeof parsed.draftName === 'string' ? parsed.draftName : 'Singkong Keju - LCQ Prep',
      mode: parsed.mode === 'normal' ? 'normal' : 'fearless',
      banCount: parsed.banCount === 2 ? 2 : 3,
      myTeamSide: parsed.myTeamSide === 'right' ? 'right' : 'left',
      opponentRivalId: typeof parsed.opponentRivalId === 'string' ? parsed.opponentRivalId : '',
      sets: parsed.sets,
      activeSetIdx:
        typeof parsed.activeSetIdx === 'number' && parsed.activeSetIdx >= 0 && parsed.activeSetIdx < parsed.sets.length
          ? parsed.activeSetIdx
          : 0,
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : undefined,
      sessionTag,
    };
  } catch {
    return null;
  }
}

export function saveActiveDraft(state: StoredActiveDraft): void {
  safeSetItem(KEYS.ACTIVE_DRAFT, JSON.stringify(state));
}

export function loadPokemonOverrides(): PokemonOverridesMap {
  try {
    const raw = localStorage.getItem(KEYS.HERO_OVERRIDES);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as PokemonOverridesMap)
      : {};
  } catch {
    return {};
  }
}

export function savePokemonOverrides(overrides: PokemonOverridesMap): void {
  safeSetItem(KEYS.HERO_OVERRIDES, JSON.stringify(overrides));
}

export function getDefaultTierList(): CustomTierList {
  const tl: CustomTierList = { 'S+': [], S: [], 'A+': [], A: [], B: [], C: [] };
  for (const p of POKEMON_LIST) {
    const raw = String(p.tier || 'B').toUpperCase();
    if (raw === 'S+' || raw === 'SSS' || raw === 'SS') tl['S+'].push(p.slug);
    else if (raw === 'S') tl.S.push(p.slug);
    else if (raw === 'A+') tl['A+'].push(p.slug);
    else if (raw.startsWith('A')) tl.A.push(p.slug);
    else if (raw.startsWith('B')) tl.B.push(p.slug);
    else tl.C.push(p.slug);
  }
  return tl;
}

export function normalizeTierList(
  raw: (Partial<CustomTierList> & { SSS?: string[] }) | null | undefined
): CustomTierList {
  if (!raw || typeof raw !== 'object') return getDefaultTierList();
  const seen = new Set<string>();
  const out: CustomTierList = { 'S+': [], S: [], 'A+': [], A: [], B: [], C: [] };

  // Migrate legacy SSS -> S+ seamlessly
  const sPlusSource = [
    ...(Array.isArray(raw['S+']) ? raw['S+'] : []),
    ...(Array.isArray(raw.SSS) ? raw.SSS : []),
  ];

  for (const rank of TIER_ORDER) {
    const arr = rank === 'S+' ? sPlusSource : Array.isArray(raw[rank]) ? raw[rank] : [];
    for (const slug of arr) {
      if (typeof slug === 'string' && POKEMON_BY_SLUG[slug] && !seen.has(slug)) {
        seen.add(slug);
        out[rank].push(slug);
      }
    }
  }
  return out;
}

export function loadTierList(): CustomTierList {
  try {
    const raw = localStorage.getItem(KEYS.TIER_LIST);
    if (!raw) {
      const def = getDefaultTierList();
      safeSetItem(KEYS.TIER_LIST, JSON.stringify(def));
      return def;
    }
    return normalizeTierList(JSON.parse(raw) as Partial<CustomTierList>);
  } catch {
    return getDefaultTierList();
  }
}

export function saveTierList(tierList: CustomTierList): void {
  safeSetItem(KEYS.TIER_LIST, JSON.stringify(tierList));
}

export function getSeedMyTeam(): RivalTeam {
  return normalizeRivalTeam(JSON.parse(JSON.stringify(seedMyTeam)) as RivalTeam);
}

export function loadMyTeam(): RivalTeam {
  try {
    const raw = localStorage.getItem(KEYS.MY_TEAM);
    if (!raw) {
      const seeded = getSeedMyTeam();
      safeSetItem(KEYS.MY_TEAM, JSON.stringify(seeded));
      return seeded;
    }
    return normalizeRivalTeam(JSON.parse(raw) as RivalTeam);
  } catch {
    return getSeedMyTeam();
  }
}

export function saveMyTeam(team: RivalTeam): void {
  safeSetItem(KEYS.MY_TEAM, JSON.stringify(team));
}

export function getSeedRivalTeams(): RivalTeam[] {
  return (JSON.parse(JSON.stringify(seedRivals)) as RivalTeam[]).map(normalizeRivalTeam);
}

function sanitizeSlugArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((s): s is string => typeof s === 'string' && Boolean(POKEMON_BY_SLUG[s]));
}

export function normalizeRivalTeam(raw: Partial<RivalTeam> | null | undefined): RivalTeam {
  const t = raw && typeof raw === 'object' ? raw : {};
  const rawPlayers = Array.isArray(t.players) ? t.players : [];

  const players: RivalPlayer[] = DEFAULT_ROLE_SLOTS.map((defaultRole, idx) => {
    const slotNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
    const matched =
      rawPlayers.find((pl) => pl && pl.slotNumber === slotNum) ||
      rawPlayers[idx] ||
      rawPlayers.find((pl) => pl && pl.role === defaultRole) ||
      ({} as Partial<RivalPlayer>);
    const resolvedRole: PlayerRole =
      matched.role && VALID_PLAYER_ROLES.has(matched.role) ? matched.role : defaultRole;
    const pp =
      matched && typeof matched.priorityPicks === 'object' && matched.priorityPicks
        ? matched.priorityPicks
        : { mustBan: [], primary: [], comfort: [] };
    return {
      id: typeof matched.id === 'string' && matched.id ? matched.id : `pl-${idx + 1}`,
      slotNumber: slotNum,
      ign: typeof matched.ign === 'string' ? matched.ign : `Player ${idx + 1}`,
      role: resolvedRole,
      uniteApiId: typeof matched.uniteApiId === 'string' ? matched.uniteApiId : undefined,
      priorityPicks: {
        mustBan: sanitizeSlugArray(pp.mustBan),
        primary: sanitizeSlugArray(pp.primary),
        comfort: sanitizeSlugArray(pp.comfort),
      },
      playerNotes: typeof matched.playerNotes === 'string' ? matched.playerNotes : '',
    };
  });

  const threat = t.threatLevel === 'High' || t.threatLevel === 'Low' ? t.threatLevel : 'Medium';
  return {
    id: typeof t.id === 'string' && t.id ? t.id : `rival-${Date.now()}`,
    isMyTeam: Boolean(t.isMyTeam),
    name: typeof t.name === 'string' && t.name.trim() ? t.name : 'Tim LCQ',
    tag: typeof t.tag === 'string' && t.tag.trim() ? t.tag : 'LCQ',
    stage: typeof t.stage === 'string' ? t.stage : 'LCQ',
    threatLevel: threat,
    players,
    targetBans: sanitizeSlugArray(t.targetBans),
    firstPickBans: sanitizeSlugArray(t.firstPickBans),
    secondPickBans: sanitizeSlugArray(t.secondPickBans),
    draftHabits: typeof t.draftHabits === 'string' ? t.draftHabits : '',
    inGameHabits: typeof t.inGameHabits === 'string' ? t.inGameHabits : '',
    firstPickPlan: typeof t.firstPickPlan === 'string' ? t.firstPickPlan : '',
    secondPickPlan: typeof t.secondPickPlan === 'string' ? t.secondPickPlan : '',
    counterPlan: typeof t.counterPlan === 'string' ? t.counterPlan : '',
    updatedAt: typeof t.updatedAt === 'string' ? t.updatedAt : new Date().toISOString(),
  };
}

export function loadRivalTeams(): RivalTeam[] {
  try {
    const raw = localStorage.getItem(KEYS.RIVALS);
    if (!raw) {
      const seeded = getSeedRivalTeams();
      safeSetItem(KEYS.RIVALS, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as Partial<RivalTeam>[]).map(normalizeRivalTeam)
      : getSeedRivalTeams();
  } catch {
    return getSeedRivalTeams();
  }
}

export function saveRivalTeams(teams: RivalTeam[]): void {
  safeSetItem(KEYS.RIVALS, JSON.stringify(teams));
}

export function loadSavedDrafts(): SavedDraft[] {
  try {
    const raw = localStorage.getItem(KEYS.DRAFTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedDraft[]) : [];
  } catch {
    return [];
  }
}

export function saveSavedDrafts(drafts: SavedDraft[]): void {
  safeSetItem(KEYS.DRAFTS, JSON.stringify(drafts));
}

const VALID_MATCH_MODES = new Set<MatchMode>([
  'Ranked',
  'Tournament',
  'Quick',
  'Custom',
  'Casual',
]);

function optFiniteNum(val: unknown): number | undefined {
  return typeof val === 'number' && Number.isFinite(val) ? val : undefined;
}

function optTrimStr(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed || undefined;
}

export function normalizeScoutedPlayer(
  raw: Partial<ScoutedPlayerProfile> | null | undefined
): ScoutedPlayerProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const trainerId = typeof raw.trainerId === 'string' ? raw.trainerId.trim() : '';
  const ign = typeof raw.ign === 'string' ? raw.ign.trim() : '';
  if (!trainerId && !ign) return null;

  const pokemonStats: PlayerPokemonStat[] = Array.isArray(raw.pokemonStats)
    ? raw.pokemonStats
        .filter(
          (s): s is PlayerPokemonStat =>
            Boolean(s) &&
            typeof s.slug === 'string' &&
            Boolean(POKEMON_BY_SLUG[s.slug]) &&
            typeof s.games === 'number' &&
            s.games > 0 &&
            typeof s.winRate === 'number'
        )
        .map((s) => ({
          slug: s.slug,
          games: Math.round(s.games),
          winRate: Number(Math.max(0, Math.min(100, s.winRate)).toFixed(1)),
          ribbon: s.ribbon === 'gold' || s.ribbon === 'blue' || s.ribbon === 'green' ? s.ribbon : undefined,
          wins: optFiniteNum(s.wins),
          losses: optFiniteNum(s.losses),
          mvps: optFiniteNum(s.mvps),
          allTimeGames: optFiniteNum(s.allTimeGames),
          allTimeWins: optFiniteNum(s.allTimeWins),
          allTimeLosses: optFiniteNum(s.allTimeLosses),
          allTimeMvps: optFiniteNum(s.allTimeMvps),
          battleItem: optTrimStr(s.battleItem),
          heldItems: Array.isArray(s.heldItems)
            ? s.heldItems.filter((it): it is string => typeof it === 'string' && Boolean(it.trim())).slice(0, 3)
            : undefined,
        }))
    : [];

  const matches: PlayerMatchEntry[] = Array.isArray(raw.matches)
    ? raw.matches
        .filter(
          (m): m is PlayerMatchEntry =>
            Boolean(m) &&
            typeof m.id === 'string' &&
            (m.result === 'win' || m.result === 'loss') &&
            typeof m.pokemonSlug === 'string' &&
            Boolean(POKEMON_BY_SLUG[m.pokemonSlug])
        )
        .map((m) => ({
          id: m.id,
          result: m.result,
          mode: VALID_MATCH_MODES.has(m.mode) ? m.mode : 'Ranked',
          pokemonSlug: m.pokemonSlug,
          endLevel: optFiniteNum(m.endLevel),
          arena: optTrimStr(m.arena),
          queueType: optTrimStr(m.queueType),
          surrendered: typeof m.surrendered === 'boolean' ? m.surrendered : undefined,
          allyScore: optFiniteNum(m.allyScore),
          enemyScore: optFiniteNum(m.enemyScore),
          move1: optTrimStr(m.move1),
          move2: optTrimStr(m.move2),
          battleItem: optTrimStr(m.battleItem),
          score: optFiniteNum(m.score),
          kills: optFiniteNum(m.kills),
          assists: optFiniteNum(m.assists),
          interrupts: optFiniteNum(m.interrupts),
          damageDealt: optFiniteNum(m.damageDealt),
          damageDealtPct: optFiniteNum(m.damageDealtPct),
          damageTaken: optFiniteNum(m.damageTaken),
          damageTakenPct: optFiniteNum(m.damageTakenPct),
          healing: optFiniteNum(m.healing),
          healingPct: optFiniteNum(m.healingPct),
          playedAt: optTrimStr(m.playedAt),
          note: optTrimStr(m.note),
          source: m.source === 'paste' ? ('paste' as const) : ('manual' as const),
        }))
        .slice(0, 100)
    : [];

  const favoriteSlug = optTrimStr(raw.favoritePokemonSlug);

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `sp-${trainerId || Date.now()}`,
    trainerId,
    shortUid: optTrimStr(raw.shortUid),
    ign: ign || trainerId,
    guild: optTrimStr(raw.guild),
    level: optFiniteNum(raw.level),
    rank: optTrimStr(raw.rank),
    rankSubtitle: optTrimStr(raw.rankSubtitle),
    masterPoints: optFiniteNum(raw.masterPoints),
    favoritePokemonSlug: favoriteSlug && POKEMON_BY_SLUG[favoriteSlug] ? favoriteSlug : undefined,
    battles: optFiniteNum(raw.battles),
    wins: optFiniteNum(raw.wins),
    winRate: optFiniteNum(raw.winRate),
    linkedTeamId: typeof raw.linkedTeamId === 'string' ? raw.linkedTeamId : undefined,
    linkedPlayerId: typeof raw.linkedPlayerId === 'string' ? raw.linkedPlayerId : undefined,
    pokemonStats,
    matches,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    lastFetchedAt: typeof raw.lastFetchedAt === 'string' ? raw.lastFetchedAt : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

export function loadScoutedPlayers(): ScoutedPlayerProfile[] {
  try {
    const raw = localStorage.getItem(KEYS.PLAYERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeScoutedPlayer(item as Partial<ScoutedPlayerProfile>))
      .filter((item): item is ScoutedPlayerProfile => Boolean(item));
  } catch {
    return [];
  }
}

export function saveScoutedPlayers(players: ScoutedPlayerProfile[]): void {
  safeSetItem(KEYS.PLAYERS, JSON.stringify(players));
}

export function normalizeScoreMatch(raw: Partial<ScoreMatchState> | null | undefined): ScoreMatchState {
  const fallback = createInitialScoreMatch('Singkong Keju', 'Tim Oren');
  if (!raw || typeof raw !== 'object') return fallback;

  const normalizeTeam = (rawTeam: Partial<TeamScoreState> | undefined, defaultName: string): TeamScoreState => {
    const baseGoals = createInitialGoals();
    const incomingGoals = rawTeam?.goals && typeof rawTeam.goals === 'object' ? rawTeam.goals : null;
    for (const gid of GOAL_ORDER) {
      const g = incomingGoals?.[gid as GoalZoneId];
      if (g && typeof g === 'object') {
        baseGoals[gid] = {
          ...baseGoals[gid],
          remainingHp:
            baseGoals[gid].maxHp === null
              ? null
              : typeof g.remainingHp === 'number'
              ? g.remainingHp
              : baseGoals[gid].maxHp,
          broken: Boolean(g.broken),
          totalScored: typeof g.totalScored === 'number' ? g.totalScored : 0,
          overcapTotal: typeof g.overcapTotal === 'number' ? g.overcapTotal : 0,
        };
      }
    }
    return {
      name: typeof rawTeam?.name === 'string' && rawTeam.name.trim() ? rawTeam.name : defaultName,
      goals: baseGoals,
      totalScore: typeof rawTeam?.totalScore === 'number' ? rawTeam.totalScore : 0,
      rayquazaSecured: Boolean(rawTeam?.rayquazaSecured),
      regielekiPushes: typeof rawTeam?.regielekiPushes === 'number' ? rawTeam.regielekiPushes : 0,
      bottomRegis: typeof rawTeam?.bottomRegis === 'number' ? rawTeam.bottomRegis : 0,
    };
  };

  return {
    left: normalizeTeam(raw.left, 'Singkong Keju'),
    right: normalizeTeam(raw.right, 'Tim Oren'),
    isFinalStretch: Boolean(raw.isFinalStretch),
    logs: Array.isArray(raw.logs) ? raw.logs : [],
  };
}

export function loadScoreMatch(): ScoreMatchState {
  try {
    const raw = localStorage.getItem(KEYS.SCORE);
    if (!raw) return createInitialScoreMatch('Singkong Keju', 'Tim Oren');
    return normalizeScoreMatch(JSON.parse(raw) as Partial<ScoreMatchState>);
  } catch {
    return createInitialScoreMatch('Singkong Keju', 'Tim Oren');
  }
}

export function saveScoreMatch(match: ScoreMatchState): void {
  safeSetItem(KEYS.SCORE, JSON.stringify(match));
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const pName = (slug: string | null) => (slug ? POKEMON_BY_SLUG[slug]?.displayName || slug : '-');

const SESSION_TAG_LABELS: Record<DraftSessionTag, string> = {
  prep: 'PREP',
  scrim: 'SCRIM',
  lcq: 'LCQ MATCH',
};

function formatRouteLine(analysis: TeamAnalysis): string {
  const top = analysis.routes['Upper Route'].map((p) => p.displayName).join(', ') || '-';
  const jgl = analysis.routes.Jungle.map((p) => p.displayName).join(', ') || '-';
  const bot = analysis.routes['Lower Route'].map((p) => p.displayName).join(', ') || '-';
  return `Upper: ${top} | Jungle: ${jgl} | Lower: ${bot}`;
}

function formatPickWithBuild(
  slug: string | null,
  side: TeamSide,
  idx: number,
  setups?: Record<string, PickSetup>
): string {
  if (!slug) return '-';
  const p = POKEMON_BY_SLUG[slug];
  const name = p?.displayName || slug;
  const setup = setups?.[`${side}-${idx}`];
  if (!setup) return name;

  const moves = [setup.move1, setup.move2].filter(Boolean).join('/');
  const keyItems = (setup.heldItems || []).filter((it) =>
    ['Exp. Share', 'Curse Bangle', 'Curse Incense', 'Slick Spoon', 'Rocky Helmet', 'Assault Vest', 'Shedinja Doll'].includes(it)
  );
  const itemParts = [...keyItems, setup.battleItem].filter(Boolean).join(', ');
  const details = [moves, itemParts].filter(Boolean).join(' · ');
  return details ? `${name} (${details})` : name;
}

export function formatDraftForDiscord(params: {
  draftName: string;
  setName: string;
  leftTeamName: string;
  rightTeamName: string;
  leftBans: (string | null)[];
  rightBans: (string | null)[];
  leftPicks: (string | null)[];
  rightPicks: (string | null)[];
  leftAnalysis: TeamAnalysis;
  rightAnalysis: TeamAnalysis;
  setups?: Record<string, PickSetup>;
  mode?: DraftMode;
  sessionTag?: DraftSessionTag;
  setResult?: 'win' | 'loss';
  finalScore?: { left: number; right: number };
  setNote?: string;
}): string {
  const {
    draftName,
    setName,
    leftTeamName,
    rightTeamName,
    leftBans,
    rightBans,
    leftPicks,
    rightPicks,
    leftAnalysis,
    rightAnalysis,
    setups,
    mode,
    sessionTag,
    setResult,
    finalScore,
    setNote,
  } = params;

  const tagPrefix = sessionTag ? `[${SESSION_TAG_LABELS[sessionTag]}] ` : '';
  const modeSuffix = mode ? ` · ${mode === 'fearless' ? 'All-Star Fearless' : 'Normal'}` : '';
  const resultSuffix = setResult
    ? ` | Hasil Singkong Keju: ${setResult === 'win' ? 'WIN' : 'LOSS'}${
        finalScore ? ` (${finalScore.left}-${finalScore.right})` : ''
      }`
    : '';

  const lines = [
    `**[DRAFT] ${tagPrefix}${draftName || 'Simulasi Draft Pokemon UNITE'} (${setName}${modeSuffix})${resultSuffix}**`,
  ];

  if (setNote && setNote.trim()) {
    lines.push(`*Catatan Set:* ${setNote.trim()}`);
  }

  lines.push(
    '',
    `**${leftTeamName} (Ungu / First Pick)** | Skor ${leftAnalysis.overallScore}/100 (${leftAnalysis.ratingLabel})`,
    `- Bans: ${leftBans.map(pName).join(', ')}`,
    `- Picks: ${leftPicks.map((s, i) => formatPickWithBuild(s, 'left', i, setups)).join(' | ')}`,
    `- Routes: ${formatRouteLine(leftAnalysis)}`,
    `- Style: ${leftAnalysis.meleeCount} Melee / ${leftAnalysis.rangedCount} Ranged | ${leftAnalysis.physicalCount} Physical / ${leftAnalysis.specialCount} Special`,
    '',
    `**${rightTeamName} (Oren / Second Pick)** | Skor ${rightAnalysis.overallScore}/100 (${rightAnalysis.ratingLabel})`,
    `- Bans: ${rightBans.map(pName).join(', ')}`,
    `- Picks: ${rightPicks.map((s, i) => formatPickWithBuild(s, 'right', i, setups)).join(' | ')}`,
    `- Routes: ${formatRouteLine(rightAnalysis)}`,
    `- Style: ${rightAnalysis.meleeCount} Melee / ${rightAnalysis.rangedCount} Ranged | ${rightAnalysis.physicalCount} Physical / ${rightAnalysis.specialCount} Special`
  );

  return lines.join('\n');
}

export function formatSeriesForDiscord(params: {
  draftName: string;
  mode: DraftMode;
  sessionTag?: DraftSessionTag;
  leftTeamName: string;
  rightTeamName: string;
  myTeamSide: TeamSide;
  sets: {
    set: DraftSet;
    leftAnalysis: TeamAnalysis;
    rightAnalysis: TeamAnalysis;
  }[];
}): string {
  const { draftName, mode, sessionTag, leftTeamName, rightTeamName, myTeamSide, sets } = params;
  const wins = sets.filter((s) => s.set.result === 'win').length;
  const losses = sets.filter((s) => s.set.result === 'loss').length;
  const tagPrefix = sessionTag ? `[${SESSION_TAG_LABELS[sessionTag]}] ` : '';
  const recordText = wins > 0 || losses > 0 ? ` | Rekor Singkong Keju: ${wins}W-${losses}L` : '';

  const header = [
    `**[SERIES DRAFT] ${tagPrefix}${draftName || 'Simulasi Series'} (${sets.length} Set · ${
      mode === 'fearless' ? 'All-Star Fearless' : 'Normal'
    })${recordText}**`,
  ];

  if (mode === 'fearless' && sets.length > 1) {
    const myBurned: string[] = [];
    const oppBurned: string[] = [];
    for (const { set } of sets) {
      const myArr = myTeamSide === 'left' ? set.leftPicks : set.rightPicks;
      const oppArr = myTeamSide === 'left' ? set.rightPicks : set.leftPicks;
      for (const s of myArr) if (s && !myBurned.includes(s)) myBurned.push(s);
      for (const s of oppArr) if (s && !oppBurned.includes(s)) oppBurned.push(s);
    }
    const myName = myTeamSide === 'left' ? leftTeamName : rightTeamName;
    const oppName = myTeamSide === 'left' ? rightTeamName : leftTeamName;
    header.push(
      `- Burned ${myName} (${myBurned.length}): ${myBurned.map(pName).join(', ') || '-'}`,
      `- Burned ${oppName} (${oppBurned.length}): ${oppBurned.map(pName).join(', ') || '-'}`
    );
  }

  const blocks = sets.map(({ set, leftAnalysis, rightAnalysis }) =>
    formatDraftForDiscord({
      draftName,
      setName: set.name,
      leftTeamName,
      rightTeamName,
      leftBans: set.leftBans,
      rightBans: set.rightBans,
      leftPicks: set.leftPicks,
      rightPicks: set.rightPicks,
      leftAnalysis,
      rightAnalysis,
      setups: set.setups,
      setResult: set.result,
      finalScore: set.finalScore,
      setNote: set.setNote,
    })
  );

  return [...header, '', blocks.join('\n\n---\n\n')].join('\n');
}

export function formatRivalForDiscord(team: RivalTeam): string {
  const playerLines = team.players.map((pl) => {
    const mb = pl.priorityPicks.mustBan.map(pName).join(', ') || '-';
    const pr = pl.priorityPicks.primary.map(pName).join(', ') || '-';
    const cf = pl.priorityPicks.comfort.map(pName).join(', ') || '-';
    return `  ${pl.slotNumber}. **${pl.ign || `Player ${pl.slotNumber}`}** (${pl.role}) | Must Ban: ${mb} | Priority: ${pr} | Comfort: ${cf}`;
  });

  return [
    `**[SCOUTING] ${team.name} [${team.tag}]** (${team.stage} | Threat: ${team.threatLevel})`,
    `**Target Bans (First Pick / Ungu):** ${team.firstPickBans.map(pName).join(', ') || '-'}`,
    `**Target Bans (Second Pick / Oren):** ${team.secondPickBans.map(pName).join(', ') || '-'}`,
    '',
    `**5 Player & Priority Pick:**`,
    ...playerLines,
    '',
    `**Draft Habits:**\n${team.draftHabits || '-'}`,
    `**In-Game Habits:**\n${team.inGameHabits || '-'}`,
    `**First Pick Plan:** ${team.firstPickPlan || '-'}`,
    `**Second Pick Plan:** ${team.secondPickPlan || '-'}`,
    `**Counter Plan:** ${team.counterPlan || '-'}`,
  ].join('\n');
}

export function formatScoreForDiscord(match: ScoreMatchState): string {
  const advice = getLeftTeamAdvice(match);
  const leftBroken = Object.values(match.left.goals).filter((g) => g.broken).length;
  const rightBroken = Object.values(match.right.goals).filter((g) => g.broken).length;

  return [
    `**[SCORE] Theia Sky Ruins (Map Rayquaza)**`,
    `- **${match.left.name} (Ungu):** ${match.left.totalScore} pts (Goal lawan pecah: ${rightBroken}/4)`,
    `- **${match.right.name} (Oren):** ${match.right.totalScore} pts (Goal lawan pecah: ${leftBroken}/4)`,
    `- Final Stretch 2x: ${match.isFinalStretch ? 'AKTIF' : 'OFF'}`,
    `- Saran ${match.left.name}: ${advice.headline} ${advice.detail}`,
  ].join('\n');
}
