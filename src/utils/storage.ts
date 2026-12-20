import seedMyTeam from '../data/myTeam.json';
import seedRivals from '../data/rivalTeams.json';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../data/pokemonCatalog';
import type { ActiveDraftState, SavedDraft } from '../types/draft';
import type { PokemonOverridesMap } from '../types/pokemon';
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
};

const DEFAULT_ROLE_SLOTS: PlayerRole[] = [
  'Supporter',
  'Top Lane',
  'Jungle',
  'Bottom Lane',
  'Defender',
];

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

export function loadActiveDraft(): ActiveDraftState | null {
  try {
    const raw = localStorage.getItem(KEYS.ACTIVE_DRAFT);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveDraftState> | null;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.sets) || parsed.sets.length === 0) {
      return null;
    }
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
    };
  } catch {
    return null;
  }
}

export function saveActiveDraft(state: ActiveDraftState): void {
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
    const matched =
      rawPlayers.find((pl) => pl && pl.role === defaultRole) ||
      rawPlayers[idx] ||
      ({} as Partial<RivalPlayer>);
    const pp =
      matched && typeof matched.priorityPicks === 'object' && matched.priorityPicks
        ? matched.priorityPicks
        : { mustBan: [], primary: [], comfort: [] };
    return {
      id: typeof matched.id === 'string' && matched.id ? matched.id : `pl-${idx + 1}`,
      slotNumber: (idx + 1) as 1 | 2 | 3 | 4 | 5,
      ign: typeof matched.ign === 'string' ? matched.ign : `Player ${idx + 1}`,
      role: defaultRole,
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
  } = params;

  return [
    `**[DRAFT] ${draftName || 'Simulasi Draft Pokemon UNITE'} (${setName})**`,
    '',
    `**${leftTeamName} (Ungu / First Pick)** — Skor ${leftAnalysis.overallScore}/100 (${leftAnalysis.ratingLabel})`,
    `- Bans: ${leftBans.map(pName).join(', ')}`,
    `- Picks: ${leftPicks.map(pName).join(', ')}`,
    `- Style: ${leftAnalysis.meleeCount} Melee / ${leftAnalysis.rangedCount} Ranged | ${leftAnalysis.physicalCount} Physical / ${leftAnalysis.specialCount} Special`,
    '',
    `**${rightTeamName} (Oren / Second Pick)** — Skor ${rightAnalysis.overallScore}/100 (${rightAnalysis.ratingLabel})`,
    `- Bans: ${rightBans.map(pName).join(', ')}`,
    `- Picks: ${rightPicks.map(pName).join(', ')}`,
    `- Style: ${rightAnalysis.meleeCount} Melee / ${rightAnalysis.rangedCount} Ranged | ${rightAnalysis.physicalCount} Physical / ${rightAnalysis.specialCount} Special`,
  ].join('\n');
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
