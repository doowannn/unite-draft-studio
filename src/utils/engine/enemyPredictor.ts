import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import { getTeamPickConflicts, resolveEffectivePokemon, UTILITY_SUPPORT_FLEX_SLUGS } from '../../data/synergies';
import type { PokemonOverridesMap } from '../../types/pokemon';
import type { RivalTeam } from '../../types/rival';
import { getDraftPickPhaseInfo } from './draftHelper';
import type { EnemyRolePrediction, TeamAnalysis } from './types';

export function predictEnemyRemainingPicks(
  enemyRival: RivalTeam | null | undefined,
  enemyAnalysis: TeamAnalysis,
  unavailableSlugs: Set<string>,
  overrides?: PokemonOverridesMap | null
): EnemyRolePrediction[] {
  if (!enemyRival || enemyAnalysis.pokemon.length >= 5) return [];
  const enemyPickedSlugs = new Set(enemyAnalysis.pokemon.map((p) => p.slug));
  const phase = getDraftPickPhaseInfo(enemyAnalysis);
  const utilityFlexCount = enemyAnalysis.pokemon.filter((p) =>
    UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  ).length;
  const tankSuppCount =
    enemyAnalysis.roleCounts.Supporter + enemyAnalysis.roleCounts.Defender + utilityFlexCount;

  const isPlayerLikelyFilled = (pl: RivalTeam['players'][number]): boolean => {
    const allPool = [
      ...pl.priorityPicks.mustBan,
      ...pl.priorityPicks.primary,
      ...pl.priorityPicks.comfort,
    ];
    if (allPool.some((s) => enemyPickedSlugs.has(s))) return true;
    const r = (pl.role || '').toLowerCase();
    if (r.includes('jung') || r.includes('center')) return phase.jungleFilled;
    if (r.includes('top') || r.includes('upper')) return phase.topCarryFilled;
    if (r.includes('bot') || r.includes('lower')) return phase.botCarryFilled;
    if (r.includes('supp')) return phase.upperSupportFilled || tankSuppCount >= 2;
    if (r.includes('def')) return phase.lowerTankFilled || tankSuppCount >= 2;
    return false;
  };

  const results: EnemyRolePrediction[] = [];
  for (const pl of enemyRival.players) {
    if (isPlayerLikelyFilled(pl)) continue;
    const seen = new Set<string>();
    const candidates: EnemyRolePrediction['candidates'] = [];
    const pushList = (slugs: string[], tier: 'mustBan' | 'primary' | 'comfort') => {
      for (const s of slugs) {
        if (seen.has(s) || unavailableSlugs.has(s) || !POKEMON_BY_SLUG[s]) continue;
        const rawP = POKEMON_BY_SLUG[s];
        const eff = resolveEffectivePokemon(rawP, undefined, overrides);
        if (!eff) continue;
        if (getTeamPickConflicts(s, Array.from(enemyPickedSlugs), []).length > 0) continue;
        seen.add(s);
        candidates.push({ slug: s, tier });
      }
    };
    pushList(pl.priorityPicks.mustBan, 'mustBan');
    pushList(pl.priorityPicks.primary, 'primary');
    pushList(pl.priorityPicks.comfort, 'comfort');

    results.push({
      playerSlot: pl.slotNumber,
      ign: pl.ign || `Player ${pl.slotNumber}`,
      role: pl.role,
      candidates: candidates.slice(0, 5),
    });
  }

  return results;
}
