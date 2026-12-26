import type {
  MatchModeFilter,
  PlayerMatchEntry,
  PlayerPokemonStat,
  ScoutedPlayerProfile,
} from '../types/player';

export interface RecentPokemonUsage {
  slug: string;
  games: number;
  wins: number;
  losses: number;
  winRate: number;
  sharePct: number;
  avgKills?: number;
  avgAssists?: number;
  avgInterrupts?: number;
  avgScore?: number;
  avgDamageDealt?: number;
  topMoves: [string?, string?];
  topBattleItem?: string;
}

export interface ModeRecentSummary {
  mode: MatchModeFilter;
  totalMatches: number;
  wins: number;
  losses: number;
  winRate?: number;
  totalKills: number;
  totalAssists: number;
  totalInterrupts: number;
  avgKills?: number;
  avgAssists?: number;
  totalScore: number;
  avgScore?: number;
  avgDamageDealt?: number;
  streaks: {
    currentWin: number;
    currentLoss: number;
    bestWin: number;
  };
  form: ('win' | 'loss')[];
  mostUsedPokemon: RecentPokemonUsage[];
  modeCounts: Record<MatchModeFilter, number>;
}

function meanOf(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  return Number((values.reduce((acc, v) => acc + v, 0) / values.length).toFixed(1));
}

function pickTopString(counts: Map<string, number>): string | undefined {
  let bestKey: string | undefined;
  let bestCount = 0;
  for (const [k, c] of counts.entries()) {
    if (c > bestCount) {
      bestKey = k;
      bestCount = c;
    }
  }
  return bestKey;
}

export function computeModeRecentSummary(
  matches: PlayerMatchEntry[],
  mode: MatchModeFilter,
  limit = 20
): ModeRecentSummary {
  const modeCounts: Record<MatchModeFilter, number> = {
    All: matches.length,
    Ranked: 0,
    Tournament: 0,
    Quick: 0,
    Custom: 0,
    Casual: 0,
  };
  for (const m of matches) {
    modeCounts[m.mode] = (modeCounts[m.mode] || 0) + 1;
  }

  const filtered = mode === 'All' ? matches : matches.filter((m) => m.mode === mode);
  const windowSlice = filtered.slice(0, Math.max(1, limit));

  let wins = 0;
  let losses = 0;
  let totalKills = 0;
  let totalAssists = 0;
  let totalInterrupts = 0;
  let totalScore = 0;

  const killVals: number[] = [];
  const assistVals: number[] = [];
  const scoreVals: number[] = [];
  const dmgVals: number[] = [];
  const form: ('win' | 'loss')[] = [];

  interface GroupAcc {
    games: number;
    wins: number;
    losses: number;
    kills: number[];
    assists: number[];
    interrupts: number[];
    scores: number[];
    damages: number[];
    movePairCounts: Map<string, number>;
    itemCounts: Map<string, number>;
  }
  const bySlug = new Map<string, GroupAcc>();

  for (const m of windowSlice) {
    const isWin = m.result === 'win';
    if (isWin) wins++;
    else losses++;
    form.push(m.result);

    if (m.kills !== undefined) {
      totalKills += m.kills;
      killVals.push(m.kills);
    }
    if (m.assists !== undefined) {
      totalAssists += m.assists;
      assistVals.push(m.assists);
    }
    if (m.interrupts !== undefined) {
      totalInterrupts += m.interrupts;
    }
    const effectiveScore = m.score ?? m.allyScore;
    if (effectiveScore !== undefined) {
      totalScore += effectiveScore;
      scoreVals.push(effectiveScore);
    }
    if (m.damageDealt !== undefined) {
      dmgVals.push(m.damageDealt);
    }

    let acc = bySlug.get(m.pokemonSlug);
    if (!acc) {
      acc = {
        games: 0,
        wins: 0,
        losses: 0,
        kills: [],
        assists: [],
        interrupts: [],
        scores: [],
        damages: [],
        movePairCounts: new Map(),
        itemCounts: new Map(),
      };
      bySlug.set(m.pokemonSlug, acc);
    }
    acc.games++;
    if (isWin) acc.wins++;
    else acc.losses++;
    if (m.kills !== undefined) acc.kills.push(m.kills);
    if (m.assists !== undefined) acc.assists.push(m.assists);
    if (m.interrupts !== undefined) acc.interrupts.push(m.interrupts);
    if (effectiveScore !== undefined) acc.scores.push(effectiveScore);
    if (m.damageDealt !== undefined) acc.damages.push(m.damageDealt);
    if (m.move1 || m.move2) {
      const pairKey = `${m.move1 || ''}\u0000${m.move2 || ''}`;
      acc.movePairCounts.set(pairKey, (acc.movePairCounts.get(pairKey) || 0) + 1);
    }
    if (m.battleItem) {
      acc.itemCounts.set(m.battleItem, (acc.itemCounts.get(m.battleItem) || 0) + 1);
    }
  }

  // Leading streak (index 0 = most recent match)
  let currentWin = 0;
  let currentLoss = 0;
  if (windowSlice.length > 0) {
    if (windowSlice[0].result === 'win') {
      for (const m of windowSlice) {
        if (m.result === 'win') currentWin++;
        else break;
      }
    } else {
      for (const m of windowSlice) {
        if (m.result === 'loss') currentLoss++;
        else break;
      }
    }
  }

  let bestWin = 0;
  let run = 0;
  for (const m of windowSlice) {
    if (m.result === 'win') {
      run++;
      if (run > bestWin) bestWin = run;
    } else {
      run = 0;
    }
  }

  const totalMatches = windowSlice.length;
  const mostUsedPokemon: RecentPokemonUsage[] = Array.from(bySlug.entries())
    .map(([slug, acc]) => {
      const topPair = pickTopString(acc.movePairCounts);
      const [m1, m2] = topPair ? topPair.split('\u0000') : ['', ''];
      return {
        slug,
        games: acc.games,
        wins: acc.wins,
        losses: acc.losses,
        winRate: Number(((acc.wins / acc.games) * 100).toFixed(1)),
        sharePct: totalMatches > 0 ? Math.round((acc.games / totalMatches) * 100) : 0,
        avgKills: meanOf(acc.kills),
        avgAssists: meanOf(acc.assists),
        avgInterrupts: meanOf(acc.interrupts),
        avgScore: meanOf(acc.scores),
        avgDamageDealt:
          acc.damages.length > 0
            ? Math.round(acc.damages.reduce((a, b) => a + b, 0) / acc.damages.length)
            : undefined,
        topMoves: [m1 || undefined, m2 || undefined] as [string?, string?],
        topBattleItem: pickTopString(acc.itemCounts),
      };
    })
    .sort((a, b) => b.games - a.games || b.winRate - a.winRate || (b.avgKills ?? 0) - (a.avgKills ?? 0));

  return {
    mode,
    totalMatches,
    wins,
    losses,
    winRate: totalMatches > 0 ? Number(((wins / totalMatches) * 100).toFixed(1)) : undefined,
    totalKills,
    totalAssists,
    totalInterrupts,
    avgKills: meanOf(killVals),
    avgAssists: meanOf(assistVals),
    totalScore,
    avgScore: meanOf(scoreVals),
    avgDamageDealt:
      dmgVals.length > 0 ? Math.round(dmgVals.reduce((a, b) => a + b, 0) / dmgVals.length) : undefined,
    streaks: { currentWin, currentLoss, bestWin },
    form,
    mostUsedPokemon,
    modeCounts,
  };
}

export function formatCompactDamage(val?: number): string {
  if (val === undefined || !Number.isFinite(val)) return '-';
  if (val >= 1000) {
    const k = val / 1000;
    return k >= 10 ? `${Math.round(k)}k` : `${Number(k.toFixed(1))}k`;
  }
  return String(Math.round(val));
}

export function derivePoolStatsForSync(profile: ScoutedPlayerProfile): PlayerPokemonStat[] {
  if (profile.pokemonStats.length > 0) return profile.pokemonStats;
  return computeModeRecentSummary(profile.matches, 'All', 20).mostUsedPokemon.map((u) => ({
    slug: u.slug,
    games: u.games,
    winRate: u.winRate,
    wins: u.wins,
    losses: u.losses,
    battleItem: u.topBattleItem,
  }));
}
