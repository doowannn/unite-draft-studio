import type { PickSetup } from '../../types/draft';
import type { PokemonData, PokemonOverridesMap } from '../../types/pokemon';

export type SpikeLevel = 4 | 5 | 7 | 9;
export type ExpHunger = 'share' | 'low' | 'mid' | 'high';

export interface PowerSpikeProfile {
  early: number;
  mid: number;
  late: number;
  spikeLevel: SpikeLevel;
  expHunger: ExpHunger;
}

export interface TeamPowerCurve {
  early: number;
  mid: number;
  late: number;
  expLoad: 'Ringan' | 'Seimbang' | 'Berat';
  lv9Count: number;
  expShareUsers: number;
  profileLabel: string;
}

// Canonical slugs verified against src/data/pokemon.json.
const LV4_EARLY_SPIKE_SLUGS = new Set([
  'pikachu', 'espeon', 'ninetales', 'sylveon', 'leafeon', 'glaceon', 'umbreon',
  'eldegoss', 'hoopa', 'blissey', 'clefable', 'wigglytuff', 'mr-mime',
  'psyduck', 'snorlax', 'mamoswine', 'slowbro', 'crustle', 'sableye',
  'comfey', 'alcremie', 'vaporeon', 'latias', 'meganium',
]);

const LV5_MID_EARLY_SPIKE_SLUGS = new Set([
  'mew', 'zacian', 'lucario', 'mega-lucario', 'moltres', 'suicune',
  'ho-oh', 'lapras', 'trevenant', 'mimikyu', 'zoroark', 'absol',
  'talonflame', 'dodrio', 'buzzwole', 'machamp', 'dhelmise', 'feraligatr',
  'urshifu', 'azumarill', 'cramorant', 'armarouge', 'miraidon', 'mewtwoy',
  'mewtwox', 'darkrai', 'rapidash', 'scyther', 'scizor', 'ceruledge',
  'meowth', 'pawmot', 'quaquaval', 'morpeko', 'articuno',
]);

const LV9_HEAVY_SCALING_SLUGS = new Set([
  'tyranitar', 'garchomp', 'gardevoir', 'decidueye', 'cinderace', 'greninja',
  'dragapult', 'delphox', 'chandelure', 'duraludon', 'dragonite', 'metagross',
  'venusaur', 'charizard', 'mega-charizard-x', 'mega-charizard-y', 'gyarados',
  'mega-gyarados', 'empoleon', 'tinkaton', 'solgaleo', 'palkia', 'reshiram',
  'yveltal', 'zapdos',
]);

export function getPowerSpikeProfile(
  p: PokemonData,
  setup?: PickSetup,
  overrides?: PokemonOverridesMap | null
): PowerSpikeProfile {
  const heldItems =
    setup?.heldItems && setup.heldItems.some(Boolean)
      ? setup.heldItems
      : overrides?.[p.slug]?.defaultHeldItems || p.defaultBuild?.heldItems || [];
  const hasExpShare = heldItems.includes('Exp. Share');
  const hasEarlyTrait = p.traits.includes('Early-game pressure');
  const hasLateTrait = p.traits.includes('Late-game scaling');

  let spikeLevel: SpikeLevel = 7;
  let early = 58;
  let mid = 68;
  let late = 64;
  let expHunger: ExpHunger = 'mid';

  if (LV4_EARLY_SPIKE_SLUGS.has(p.slug) || (p.role === 'Supporter' && !hasLateTrait)) {
    spikeLevel = 4;
    early = 84;
    mid = 68;
    late = 56;
    expHunger = p.role === 'Supporter' || p.role === 'Defender' ? 'low' : 'mid';
  } else if (LV5_MID_EARLY_SPIKE_SLUGS.has(p.slug)) {
    spikeLevel = 5;
    early = 76;
    mid = 78;
    late = 66;
    expHunger = p.role === 'Defender' || p.slug === 'suicune' ? 'low' : 'mid';
  } else if (LV9_HEAVY_SCALING_SLUGS.has(p.slug)) {
    spikeLevel = 9;
    early = 42;
    mid = 62;
    late = 88;
    expHunger = 'high';
  }

  if (hasEarlyTrait) {
    early = Math.min(96, early + 10);
    if (spikeLevel === 9) spikeLevel = 7;
  }
  if (hasLateTrait) {
    late = Math.min(96, late + 10);
    early = Math.max(28, early - 6);
    if (spikeLevel === 7) spikeLevel = 9;
  }

  if (hasExpShare) {
    expHunger = 'share';
  } else if (p.role === 'Supporter' || p.role === 'Defender' || p.slug === 'suicune') {
    if (expHunger === 'high') expHunger = 'low';
  }

  return { early, mid, late, spikeLevel, expHunger };
}

export function computeTeamPowerCurve(
  pokemon: PokemonData[],
  setupsBySlug?: Record<string, PickSetup | undefined>,
  overrides?: PokemonOverridesMap | null
): TeamPowerCurve {
  if (pokemon.length === 0) {
    return {
      early: 0,
      mid: 0,
      late: 0,
      expLoad: 'Seimbang',
      lv9Count: 0,
      expShareUsers: 0,
      profileLabel: '-',
    };
  }

  let earlySum = 0;
  let midSum = 0;
  let lateSum = 0;
  let lv9Count = 0;
  let expShareUsers = 0;

  for (const p of pokemon) {
    const profile = getPowerSpikeProfile(p, setupsBySlug?.[p.slug], overrides);
    earlySum += profile.early;
    midSum += profile.mid;
    lateSum += profile.late;
    if (profile.expHunger === 'high') lv9Count++;
    if (profile.expHunger === 'share') expShareUsers++;
  }

  const n = pokemon.length;
  const early = Math.round(earlySum / n);
  const mid = Math.round(midSum / n);
  const late = Math.round(lateSum / n);

  const expLoad: TeamPowerCurve['expLoad'] =
    lv9Count >= 3 || (pokemon.length >= 4 && lv9Count >= 2 && expShareUsers === 0)
      ? 'Berat'
      : expShareUsers >= 2 || (lv9Count === 0 && early >= 70)
      ? 'Ringan'
      : 'Seimbang';

  const profileLabel =
    early >= late + 10 && early >= mid + 4
      ? 'Early Tempo'
      : late >= early + 10 && late >= mid + 4
      ? 'Late Scaling'
      : mid >= early + 6 && mid >= late + 6
      ? 'Mid Spike'
      : 'Seimbang';

  return {
    early,
    mid,
    late,
    expLoad,
    lv9Count,
    expShareUsers,
    profileLabel,
  };
}
