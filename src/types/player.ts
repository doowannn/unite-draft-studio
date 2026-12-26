export type MatchResult = 'win' | 'loss';

export type MatchMode = 'Ranked' | 'Casual' | 'Quick' | 'Custom' | 'Tournament';

export type MasteryRibbon = 'green' | 'blue' | 'gold';

export interface PlayerPokemonStat {
  slug: string;
  games: number;
  winRate: number;
  ribbon?: MasteryRibbon;
}

export interface PlayerMatchEntry {
  id: string;
  result: MatchResult;
  mode: MatchMode;
  pokemonSlug: string;
  move1?: string;
  move2?: string;
  battleItem?: string;
  score?: number;
  kills?: number;
  assists?: number;
  interrupts?: number;
  damageDealt?: number;
  damageTaken?: number;
  healing?: number;
  playedAt?: string;
  note?: string;
  source: 'paste' | 'manual';
}

export interface ScoutedPlayerProfile {
  id: string;
  trainerId: string;
  ign: string;
  level?: number;
  rank?: string;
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
  ign: string;
  level?: number;
  rank?: string;
  battles?: number;
  wins?: number;
  winRate?: number;
  profileUrl: string;
  fetchedAt: string;
}
