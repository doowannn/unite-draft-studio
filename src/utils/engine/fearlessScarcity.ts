import { POKEMON_LIST } from '../../data/pokemonCatalog';
import {
  BIG_UNITE_SLUGS,
  isTeamHealer,
  resolveEffectivePokemon,
} from '../../data/synergies';
import type { DraftMode } from '../../types/draft';
import type { PokemonOverridesMap } from '../../types/pokemon';
import type { CustomTierList } from '../../types/tierlist';

export type ScarcityBucketKey = 'healer' | 'frontline' | 'big-unite' | 'meta-top';

export interface ScarcityBucket {
  key: ScarcityBucketKey;
  label: string;
  remaining: number;
  threshold: number;
  openSlugs: string[];
}

export interface FearlessScarcitySummary {
  active: boolean;
  buckets: ScarcityBucket[];
  scarceSlugMap: Map<string, ScarcityBucketKey[]>;
}

const EMPTY_SUMMARY: FearlessScarcitySummary = {
  active: false,
  buckets: [],
  scarceSlugMap: new Map(),
};

export function computeFearlessScarcity(params: {
  draftMode?: DraftMode;
  activeSetIdx?: number;
  unavailableSlugs: Set<string>;
  tierList?: CustomTierList | null;
  pokemonOverrides?: PokemonOverridesMap | null;
}): FearlessScarcitySummary {
  const { draftMode, activeSetIdx = 0, unavailableSlugs, tierList, pokemonOverrides } = params;
  if (draftMode !== 'fearless' || activeSetIdx <= 0) return EMPTY_SUMMARY;

  const openPokemon = POKEMON_LIST.map((p) =>
    resolveEffectivePokemon(p, undefined, pokemonOverrides)
  ).filter((p) => !unavailableSlugs.has(p.slug));

  const healerSlugs = openPokemon
    .filter((p) => isTeamHealer(p, undefined, pokemonOverrides))
    .map((p) => p.slug);
  const frontlineSlugs = openPokemon
    .filter((p) => p.role === 'Defender' || p.traits.includes('Frontline durability'))
    .map((p) => p.slug);
  const bigUniteSlugs = openPokemon
    .filter((p) => BIG_UNITE_SLUGS.has(p.slug))
    .map((p) => p.slug);

  const topTierSet = new Set<string>([
    ...(tierList?.['S+'] || []),
    ...(tierList?.S || []),
  ]);
  const metaTopSlugs = openPokemon
    .filter((p) => topTierSet.has(p.slug))
    .map((p) => p.slug);

  const rawBuckets: ScarcityBucket[] = [
    { key: 'healer', label: 'Healer', remaining: healerSlugs.length, threshold: 3, openSlugs: healerSlugs },
    { key: 'frontline', label: 'Frontline', remaining: frontlineSlugs.length, threshold: 5, openSlugs: frontlineSlugs },
    { key: 'big-unite', label: 'Big Unite', remaining: bigUniteSlugs.length, threshold: 6, openSlugs: bigUniteSlugs },
    { key: 'meta-top', label: 'S+/S Meta', remaining: metaTopSlugs.length, threshold: 4, openSlugs: metaTopSlugs },
  ];

  const scarceBuckets = rawBuckets.filter((b) => b.remaining > 0 && b.remaining <= b.threshold);
  const scarceSlugMap = new Map<string, ScarcityBucketKey[]>();
  for (const b of scarceBuckets) {
    for (const slug of b.openSlugs) {
      const list = scarceSlugMap.get(slug) || [];
      list.push(b.key);
      scarceSlugMap.set(slug, list);
    }
  }

  return {
    active: true,
    buckets: scarceBuckets,
    scarceSlugMap,
  };
}
