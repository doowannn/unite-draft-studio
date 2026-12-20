export type PokemonRole =
  | 'Attacker'
  | 'All-Rounder'
  | 'Defender'
  | 'Speedster'
  | 'Supporter';

export type AttackRange = 'Melee' | 'Ranged';
export type DamageType = 'Physical' | 'Special';
export type RouteName = 'Upper Route' | 'Jungle' | 'Lower Route';

export type PokemonTrait =
  | 'Teamfight initiation'
  | 'Ally protection'
  | 'Burst damage'
  | 'Sustained fighting'
  | 'Ranged Poke'
  | 'Objective Secure'
  | 'Mobility'
  | 'Hindrance'
  | 'Frontline durability'
  | 'Recovery'
  | 'Shield'
  | 'Disengage'
  | 'Early-game pressure'
  | 'Late-game scaling';

export interface PokemonStats {
  attack: number;      // 0 - 100
  durability: number;  // 0 - 100
  cc: number;          // 0 - 100
  mobility: number;    // 0 - 100
  objectives: number;  // 0 - 100
  teamfight: number;   // 0 - 100
}

export interface PokemonData {
  id: number;
  pokedexNumber: number;
  slug: string;
  name: string;
  displayName: string;
  thumbnailUrl: string;
  portraitUrl: string;
  role: PokemonRole;
  range: AttackRange;
  damageType: DamageType;
  difficulty: string;
  tier: string;
  routes: RouteName[];
  moves: {
    slot1: string[];
    slot2: string[];
  };
  defaultBuild?: {
    heldItems: string[];
    battleItem: string;
  };
  stats: PokemonStats;
  traits: PokemonTrait[];
  strongTraits: ('Teamfight initiation' | 'Hindrance' | 'Objective Secure')[];
}

export type ArchetypeTag =
  | 'bruiser'
  | 'auto-attacker'
  | 'dive'
  | 'poke'
  | 'hypercarry'
  | 'enchanter-heal'
  | 'enchanter-shield'
  | 'peel-tank'
  | 'engage-tank'
  | 'portal-macro';

export interface PokemonOverride {
  routes?: RouteName[];
  defaultMove1?: string;
  defaultMove2?: string;
  defaultHeldItems?: [string, string, string];
  defaultBattleItem?: string;
  traits?: PokemonTrait[];
  archetypes?: ArchetypeTag[];
}

export type PokemonOverridesMap = Record<string, PokemonOverride>;
