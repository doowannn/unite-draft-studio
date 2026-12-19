import seedMyTeam from '../data/myTeam.json';
import seedRivals from '../data/rivalTeams.json';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../data/pokemonCatalog';
import type { SavedDraft } from '../types/draft';
import type { PokemonOverridesMap } from '../types/pokemon';
import type { RivalTeam } from '../types/rival';
import type { ScoreMatchState } from '../types/score';
import { TIER_ORDER, type CustomTierList } from '../types/tierlist';
import type { TeamAnalysis } from './analyzer';
import { createInitialScoreMatch, getLeftTeamAdvice } from './scoreCalculator';

const KEYS = {
  MY_TEAM: 'uds_my_team_skj_v1',
  RIVALS: 'uds_rival_teams_v3',
  DRAFTS: 'uds_saved_drafts_v1',
  SCORE: 'uds_score_match_v2',
  TIER_LIST: 'uds_custom_tierlist_v1',
  HERO_OVERRIDES: 'uds_hero_overrides_v1',
};

export function loadPokemonOverrides(): PokemonOverridesMap {
  try {
    const raw = localStorage.getItem(KEYS.HERO_OVERRIDES);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as PokemonOverridesMap) : {};
  } catch {
    return {};
  }
}

export function savePokemonOverrides(overrides: PokemonOverridesMap): void {
  localStorage.setItem(KEYS.HERO_OVERRIDES, JSON.stringify(overrides));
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
      localStorage.setItem(KEYS.TIER_LIST, JSON.stringify(def));
      return def;
    }
    return normalizeTierList(JSON.parse(raw) as Partial<CustomTierList>);
  } catch {
    return getDefaultTierList();
  }
}

export function saveTierList(tierList: CustomTierList): void {
  localStorage.setItem(KEYS.TIER_LIST, JSON.stringify(tierList));
}

export function getSeedMyTeam(): RivalTeam {
  return normalizeRivalTeam(JSON.parse(JSON.stringify(seedMyTeam)) as RivalTeam);
}

export function loadMyTeam(): RivalTeam {
  try {
    const raw = localStorage.getItem(KEYS.MY_TEAM);
    if (!raw) {
      const seeded = getSeedMyTeam();
      localStorage.setItem(KEYS.MY_TEAM, JSON.stringify(seeded));
      return seeded;
    }
    return normalizeRivalTeam(JSON.parse(raw) as RivalTeam);
  } catch {
    return getSeedMyTeam();
  }
}

export function saveMyTeam(team: RivalTeam): void {
  localStorage.setItem(KEYS.MY_TEAM, JSON.stringify(team));
}

export function getSeedRivalTeams(): RivalTeam[] {
  return JSON.parse(JSON.stringify(seedRivals)) as RivalTeam[];
}

function normalizeRivalTeam(t: RivalTeam): RivalTeam {
  return {
    ...t,
    targetBans: Array.isArray(t.targetBans) ? t.targetBans : [],
    firstPickBans: Array.isArray(t.firstPickBans) ? t.firstPickBans : [],
    secondPickBans: Array.isArray(t.secondPickBans) ? t.secondPickBans : [],
  };
}

export function loadRivalTeams(): RivalTeam[] {
  try {
    const raw = localStorage.getItem(KEYS.RIVALS);
    if (!raw) {
      const seeded = getSeedRivalTeams().map(normalizeRivalTeam);
      localStorage.setItem(KEYS.RIVALS, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as RivalTeam[]).map(normalizeRivalTeam)
      : getSeedRivalTeams().map(normalizeRivalTeam);
  } catch {
    return getSeedRivalTeams().map(normalizeRivalTeam);
  }
}

export function saveRivalTeams(teams: RivalTeam[]): void {
  localStorage.setItem(KEYS.RIVALS, JSON.stringify(teams));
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
  localStorage.setItem(KEYS.DRAFTS, JSON.stringify(drafts));
}

export function loadScoreMatch(): ScoreMatchState {
  try {
    const raw = localStorage.getItem(KEYS.SCORE);
    if (!raw) return createInitialScoreMatch('Singkong Keju', 'Tim Oren');
    return JSON.parse(raw) as ScoreMatchState;
  } catch {
    return createInitialScoreMatch('Singkong Keju', 'Tim Oren');
  }
}

export function saveScoreMatch(match: ScoreMatchState): void {
  localStorage.setItem(KEYS.SCORE, JSON.stringify(match));
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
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
