export type MatchResult = 'win' | 'loss';

export type MatchMode = 'Ranked' | 'Tournament' | 'Quick' | 'Custom' | 'Casual';

export type MatchModeFilter = 'All' | MatchMode;

export const MATCH_MODE_LIST: MatchMode[] = [
  'Ranked',
  'Tournament',
  'Quick',
  'Custom',
  'Casual',
];

export type MasteryRibbon = 'green' | 'blue' | 'gold';

export interface PlayerPokemonStat {
  slug: string;
  games: number;
  winRate: number;
  ribbon?: MasteryRibbon;
  wins?: number;
  losses?: number;
  mvps?: number;
  allTimeGames?: number;
  allTimeWins?: number;
  allTimeLosses?: number;
  allTimeMvps?: number;
  battleItem?: string;
  heldItems?: string[];
}

export interface PlayerMatchEntry {
  id: string;
  result: MatchResult;
  mode: MatchMode;
  pokemonSlug: string;
  endLevel?: number;
  arena?: string;
  queueType?: string;
  surrendered?: boolean;
  allyScore?: number;
  enemyScore?: number;
  move1?: string;
  move2?: string;
  battleItem?: string;
  score?: number;
  kills?: number;
  assists?: number;
  interrupts?: number;
  damageDealt?: number;
  damageDealtPct?: number;
  damageTaken?: number;
  damageTakenPct?: number;
  healing?: number;
  healingPct?: number;
  playedAt?: string;
  note?: string;
  source: 'paste' | 'manual';
}

export interface ScoutedPlayerProfile {
  id: string;
  trainerId: string;
  shortUid?: string;
  ign: string;
  guild?: string;
  level?: number;
  rank?: string;
  rankSubtitle?: string;
  masterPoints?: number;
  favoritePokemonSlug?: string;
  battles?: number;
  wins?: number;
  winRate?: number;
  linkedTeamId?: string;
  linkedPlayerId?: string;
  pokemonStats: PlayerPokemonStat[];
  matches: PlayerMatchEntry[];
  notes: string;
  lastFetchedAt?: string;
  updatedAt: string;
}

export interface PublicPlayerMeta {
  trainerId: string;
  shortUid?: string;
  ign: string;
  level?: number;
  rank?: string;
  masterPoints?: number;
  battles?: number;
  wins?: number;
  winRate?: number;
  profileUrl: string;
  fetchedAt: string;
}

export interface PlayerSearchCandidate {
  trainerId: string;
  ign: string;
  level?: number;
  masterPoints?: number;
  profileUrl: string;
}
