import type { PickSetup } from '../../types/draft';
import type { PokemonData, PokemonOverridesMap } from '../../types/pokemon';
import { getEffectiveMoves } from './archetypes';

// All-Rounders played competitively as utility stun / Exp. Share support.
export const UTILITY_SUPPORT_FLEX_SLUGS = new Set(['suicune']);

export const LOCK_SETUP_SLUGS = new Set([
  'mamoswine', 'machamp', 'buzzwole', 'slowbro', 'umbreon',
  'wigglytuff', 'suicune', 'psyduck', 'pikachu', 'snorlax',
]);

export const BURST_FOLLOWUP_MAGE_SLUGS = new Set([
  'espeon', 'gardevoir', 'chandelure', 'ninetales', 'delphox', 'mew', 'armarouge',
  'miraidon', 'inteleon', 'latios',
]);

export const CORE_POKE_KITE_SLUGS = new Set([
  'inteleon', 'miraidon', 'glaceon', 'latios', 'mew', 'skeledirge',
]);

export const ELITE_POKE_KITE_SLUGS = new Set([
  'inteleon', 'miraidon', 'glaceon', 'latios', 'mew', 'skeledirge',
  'venusaur', 'decidueye', 'chandelure', 'espeon', 'delphox', 'raichu', 'armarouge',
]);

export const ZONING_PEEL_FOR_POKE_SLUGS = new Set([
  'slowbro', 'snorlax', 'umbreon', 'suicune', 'psyduck', 'wigglytuff',
  'mr-mime', 'blastoise', 'mamoswine', 'eldegoss', 'hoopa', 'vaporeon',
]);

export const CORE_PICKOFF_SLUGS = new Set([
  'machamp', 'buzzwole', 'mamoswine', 'slowbro', 'morpeko',
]);

export const PICKOFF_CATCH_SLUGS = new Set([
  'machamp', 'buzzwole', 'mamoswine', 'slowbro', 'morpeko',
  'mimikyu', 'umbreon', 'pikachu', 'suicune', 'psyduck', 'mega-charizard-x',
]);

export const UPPER_PRESSURE_CARRY_SLUGS = new Set([
  'zacian', 'moltres', 'lucario', 'mega-lucario', 'blaziken', 'buzzwole', 'feraligatr', 'tsareena', 'machamp',
]);

export const RANGED_UTILITY_SUPPORT_SLUGS = new Set([
  'hoopa', 'eldegoss', 'psyduck', 'suicune', 'latias',
]);

export const FRONTLINE_LANE_BRUISER_SLUGS = new Set([
  'tsareena', 'machamp', 'dhelmise', 'blaziken', 'buzzwole', 'feraligatr',
]);

export const EARLY_LANE_ATTACKER_SLUGS = new Set([
  'pikachu', 'espeon', 'ninetales', 'mew', 'sylveon', 'cramorant', 'armarouge', 'miraidon', 'mewtwoy', 'latios',
]);

export const BLIND_SAFE_SLUGS = new Set([
  'umbreon', 'slowbro', 'ho-oh', 'snorlax', 'blastoise', 'trevenant', 'lapras', 'mamoswine', 'vaporeon',
  'blissey', 'clefable', 'eldegoss', 'hoopa', 'wigglytuff', 'mr-mime', 'psyduck', 'alcremie',
  'mew', 'pikachu', 'zacian', 'moltres', 'blaziken', 'suicune', 'miraidon', 'mewtwoy', 'mewtwox', 'mimikyu', 'leafeon',
]);

export const COUNTER_PRONE_CARRY_SLUGS = new Set([
  'decidueye', 'gardevoir', 'chandelure', 'duraludon', 'cinderace', 'dragapult', 'greninja', 'tyranitar',
  'garchomp', 'delphox', 'glaceon', 'inteleon',
]);

export const LANE_EXP_SHARE_SLUGS = new Set([
  'snorlax', 'wigglytuff', 'eldegoss', 'mr-mime', 'psyduck', 'suicune', 'mamoswine', 'hoopa', 'umbreon',
  'blissey', 'clefable', 'slowbro', 'ho-oh', 'alcremie', 'blastoise', 'trevenant', 'latias',
]);

export const HARD_DIVE_SLUGS = new Set([
  'zoroark', 'leafeon', 'mimikyu', 'absol', 'talonflame', 'darkrai', 'dodrio',
  'zeraora', 'meowscarada', 'gengar', 'ceruledge', 'rapidash', 'scyther',
]);

export const ASSASSIN_SLUGS = new Set([
  'zoroark', 'absol', 'gengar', 'talonflame', 'leafeon', 'dodrio',
  'zeraora', 'meowscarada', 'darkrai', 'scyther', 'meowth', 'jolteon', 'greninja',
]);

export const TARGET_LOCK_ANTI_ASSASSIN_SLUGS = new Set([
  'morpeko', 'mimikyu', 'rapidash', 'mega-charizard-x', 'charizard',
  'machamp', 'pikachu', 'slowbro', 'umbreon',
]);

export const DASH_RELIANT_SLUGS = new Set([
  'zoroark', 'dodrio', 'leafeon', 'talonflame', 'tsareena', 'lucario', 'mega-lucario',
  'zeraora', 'urshifu', 'ceruledge', 'blaziken', 'meowscarada', 'absol', 'rapidash',
  'scizor', 'scyther', 'gyarados', 'mega-gyarados', 'pawmot', 'quaquaval', 'azumarill', 'greninja',
]);

export const IMMOBILE_GLASS_CARRY_SLUGS = new Set([
  'decidueye', 'gardevoir', 'chandelure', 'duraludon', 'espeon', 'delphox', 'ninetales', 'toxtricity',
]);

export const PEEL_PROTECTOR_SLUGS = new Set([
  'blissey', 'clefable', 'umbreon', 'slowbro', 'wigglytuff', 'snorlax', 'mr-mime', 'ho-oh', 'eldegoss', 'suicune', 'psyduck',
]);

export const NON_HEALER_SUPPORT_SLUGS = new Set([
  'psyduck', 'wigglytuff', 'mr-mime', 'sableye', 'latias', 'suicune',
]);

export function isTeamHealer(
  p: PokemonData,
  setup?: PickSetup,
  overrides?: PokemonOverridesMap | null
): boolean {
  const { combined: moves } = getEffectiveMoves(p, setup, overrides);

  if (p.slug === 'umbreon') return moves.includes('wish') || !moves.includes('snarl');
  if (p.slug === 'vaporeon') return moves.includes('aqua ring');
  if (p.slug === 'blissey') return moves.includes('soft-boiled') || !moves.includes('safeguard');
  if (p.slug === 'clefable') return moves.includes('moonlight') || !moves.includes('draining kiss');
  if (p.slug === 'eldegoss') return moves.includes('pollen puff') || !moves.includes('leaf tornado');
  if (p.slug === 'comfey') return moves.includes('floral healing') || !moves.includes('sweet kiss');
  if (p.slug === 'hoopa') return moves.includes('hyperspace hole') || !moves.includes('trick');
  if (p.slug === 'alcremie') return moves.includes('recover') || !moves.includes('decorate');
  if (p.slug === 'meganium') return true;
  return false;
}

export const BIG_UNITE_SLUGS = new Set([
  'blastoise', 'espeon', 'quaquaval', 'slowbro', 'suicune', 'ceruledge', 'trevenant',
  'umbreon', 'psyduck', 'hoopa', 'mr-mime', 'machamp', 'gyarados', 'mega-gyarados',
  'miraidon', 'garchomp', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
  'crustle', 'snorlax', 'blissey', 'mega-lucario', 'mewtwox', 'mewtwoy',
  'skeledirge', 'alcremie', 'ho-oh', 'solgaleo',
  'gardevoir', 'delphox', 'wigglytuff', 'clefable', 'duraludon',
]);

export const BIG_UNITE_SETUP_SLUGS = new Set([
  'blastoise', 'slowbro', 'suicune', 'trevenant', 'umbreon', 'psyduck',
  'hoopa', 'mr-mime', 'snorlax', 'crustle', 'ho-oh', 'blissey', 'alcremie',
  'wigglytuff', 'clefable',
]);

export const BIG_UNITE_DAMAGE_SLUGS = new Set([
  'espeon', 'quaquaval', 'ceruledge', 'machamp', 'gyarados', 'mega-gyarados',
  'miraidon', 'garchomp', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
  'mega-lucario', 'mewtwox', 'mewtwoy', 'skeledirge', 'solgaleo',
  'gardevoir', 'delphox', 'duraludon',
]);

export const SHIELD_HEAVY_SLUGS = new Set([
  'umbreon', 'blissey', 'eldegoss', 'alcremie', 'lapras', 'crustle', 'wigglytuff', 'ho-oh', 'blastoise', 'snorlax',
]);

export const ANTI_SHIELD_SLUGS = new Set(['tyranitar', 'urshifu', 'umbreon']);

export const ANTI_DIVE_LOCKDOWN_SLUGS = new Set([
  'slowbro', 'umbreon', 'pikachu', 'wigglytuff', 'snorlax', 'mr-mime', 'suicune', 'psyduck', 'mamoswine',
]);

export const HEAVY_CC_SLUGS = new Set([
  'darkrai', 'wigglytuff', 'pikachu', 'ninetales', 'mamoswine', 'trevenant',
  'suicune', 'psyduck', 'blastoise', 'snorlax', 'mr-mime', 'delphox', 'articuno', 'machamp',
]);

export const ELITE_OBJECTIVE_RIP_SLUGS = new Set([
  'zacian', 'blaziken', 'dragonite', 'ceruledge',
  'cinderace', 'decidueye', 'dragapult', 'garchomp', 'duraludon', 'glaceon',
]);

export const OBJECTIVE_RIP_SLUGS = new Set([
  'zacian', 'blaziken', 'dragonite', 'ceruledge',
  'cinderace', 'decidueye', 'dragapult', 'garchomp', 'duraludon', 'raichu',
  'urshifu', 'greninja', 'glaceon', 'mewtwoy', 'tyranitar',
  'gyarados', 'mega-gyarados', 'venusaur',
  'miraidon', 'charizard', 'mega-charizard-x', 'mega-charizard-y', 'scizor',
  'absol', 'mewtwox',
]);
