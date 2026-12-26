import { POKEMON_BY_SLUG, POKEMON_LIST } from '../../data/pokemonCatalog';
import {
  BIG_UNITE_SLUGS,
  BLIND_SAFE_SLUGS,
  computeTeamPowerCurve,
  CORE_POKE_KITE_SLUGS,
  COUNTER_PRONE_CARRY_SLUGS,
  ELITE_POKE_KITE_SLUGS,
  evaluateHeroMatchup,
  evaluatePairSynergy,
  FRONTLINE_LANE_BRUISER_SLUGS,
  getPowerSpikeProfile,
  getTeamPickConflicts,
  HARD_DIVE_SLUGS,
  isTeamHealer,
  NON_HEALER_SUPPORT_SLUGS,
  resolveEffectivePokemon,
  UTILITY_SUPPORT_FLEX_SLUGS,
} from '../../data/synergies';
import type { PickSetup } from '../../types/draft';
import type { PokemonData, PokemonRole, PokemonTrait, RouteName } from '../../types/pokemon';
import { TIER_META } from '../../types/tierlist';
import { predictEnemyRemainingPicks } from './enemyPredictor';
import { computeFearlessScarcity } from './fearlessScarcity';
import { analyzeMatchupAgainst } from './matchupAudit';
import { isCarryDedicatedJungle, solveCarrySlots, TOP_FLEX_ATTACKER_SLUGS, TOP_PREF_CARRY_SLUGS } from './routes';
import { analyzeTeam } from './teamScoring';
import {
  buildTierLookup,
  type DoublePickPairRecommendation,
  type DraftHelperContext,
  type DraftPickPhaseInfo,
  type HelperRecommendation,
  type TeamAnalysis,
} from './types';

export function getDraftPickPhaseInfo(
  allyAnalysis: TeamAnalysis,
  setupsBySlug?: Record<string, PickSetup | undefined>
): DraftPickPhaseInfo {
  const count = allyAnalysis.pokemon.length;
  const phase: DraftPickPhaseInfo['phase'] = count <= 1 ? 'early' : count <= 3 ? 'mid' : 'last';
  const phaseLabel =
    count >= 5
      ? 'Draft Lengkap (5/5)'
      : phase === 'early'
      ? 'Pick 1-2 · Meta & Flex 3 Lane'
      : phase === 'mid'
      ? 'Pick 3-4 · Sinergi Core'
      : 'Pick 5 · Balance & Aman Counter';

  const isSupportOrTank = (p: PokemonData) =>
    p.role === 'Defender' || p.role === 'Supporter' || UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);

  const utilityFlexCount = allyAnalysis.pokemon.filter((p) =>
    UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  ).length;
  const tankSuppCount =
    allyAnalysis.roleCounts.Supporter + allyAnalysis.roleCounts.Defender + utilityFlexCount;
  const upperSupportFilled =
    allyAnalysis.roleCounts.Supporter >= 1 ||
    utilityFlexCount >= 1 ||
    allyAnalysis.roleCounts.Defender >= 2 ||
    tankSuppCount >= 2;
  const lowerTankFilled = allyAnalysis.roleCounts.Defender >= 1 || tankSuppCount >= 2;
  const frontlineFilled =
    (allyAnalysis.traits.find((t) => t.key === 'Frontline durability')?.count || 0) >= 1;

  const carries = allyAnalysis.pokemon.filter((p) => !isSupportOrTank(p));
  const { jungleFilled, topCarryFilled, botCarryFilled } = solveCarrySlots(carries, setupsBySlug);

  const openSlots: string[] = [];
  if (!jungleFilled) openSlots.push('Jungle');
  if (!topCarryFilled && !botCarryFilled) {
    openSlots.push('Lane Carry');
  } else {
    if (!topCarryFilled) openSlots.push('Top Carry');
    if (!botCarryFilled) openSlots.push('Bot Carry');
  }
  if (!frontlineFilled) openSlots.push('Frontline');
  else if (!lowerTankFilled && count >= 2) openSlots.push('Defender');
  if (!upperSupportFilled) openSlots.push('Upper Support');

  return {
    phase,
    phaseLabel,
    jungleFilled,
    topCarryFilled,
    botCarryFilled,
    upperSupportFilled,
    lowerTankFilled,
    frontlineFilled,
    openSlots,
  };
}

export function getDraftHelperRecommendations(
  allySlugs: (string | null)[],
  enemySlugs: (string | null)[],
  unavailableSlugs: Set<string>,
  roleFilter?: PokemonRole | 'All',
  routeFilter?: RouteName | 'All',
  limit = 6,
  context?: DraftHelperContext
): HelperRecommendation[] {
  const allyAnalysis = analyzeTeam(allySlugs, {
    overrides: context?.pokemonOverrides,
    setupsBySlug: context?.allySetupsBySlug,
    tierList: context?.tierList,
  });
  const enemyAnalysis = analyzeTeam(enemySlugs, {
    overrides: context?.pokemonOverrides,
    setupsBySlug: context?.enemySetupsBySlug,
    tierList: context?.tierList,
  });
  const enemyInsights = analyzeMatchupAgainst(enemyAnalysis, {
    setupsBySlug: context?.enemySetupsBySlug,
    overrides: context?.pokemonOverrides,
  });
  const phaseInfo = getDraftPickPhaseInfo(allyAnalysis, context?.allySetupsBySlug);

  const counterTraits = new Set<PokemonTrait>();
  for (const ins of enemyInsights) {
    for (const t of ins.recommendedTraits) counterTraits.add(t);
  }

  const allyUtilityFlexCount = allyAnalysis.pokemon.filter((p) =>
    UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  ).length;
  const allyTankSuppCount =
    allyAnalysis.roleCounts.Supporter + allyAnalysis.roleCounts.Defender + allyUtilityFlexCount;

  const heroCanFillAnyOpenLane = (slug: string, playerRoleRaw: string): boolean => {
    const r = playerRoleRaw.toLowerCase();
    const rawP = POKEMON_BY_SLUG[slug];
    const eff = rawP ? resolveEffectivePokemon(rawP, undefined, context?.pokemonOverrides) : null;
    if (r.includes('flex')) return true;
    if (r.includes('supp')) return !phaseInfo.upperSupportFilled && allyTankSuppCount < 2;
    if (r.includes('def')) return !phaseInfo.lowerTankFilled && allyTankSuppCount < 2;
    if (r.includes('jung') || r.includes('center')) {
      if (!phaseInfo.jungleFilled) return true;
      return Boolean(
        eff &&
          ((!phaseInfo.topCarryFilled && eff.routes.includes('Upper Route')) ||
            (!phaseInfo.botCarryFilled && eff.routes.includes('Lower Route')))
      );
    }
    if (r.includes('top') || r.includes('upper')) {
      if (!phaseInfo.topCarryFilled) return true;
      return Boolean(eff && !phaseInfo.jungleFilled && eff.routes.includes('Jungle'));
    }
    if (r.includes('bot') || r.includes('lower')) {
      if (!phaseInfo.botCarryFilled) return true;
      return Boolean(eff && !phaseInfo.jungleFilled && eff.routes.includes('Jungle'));
    }
    return true;
  };

  const myPoolInfo = new Map<string, { weight: number; label: string }>();
  if (context?.myTeam) {
    for (const pl of context.myTeam.players) {
      const pLabel = `${pl.ign || `P${pl.slotNumber}`} (${pl.role})`;
      for (const s of pl.priorityPicks.mustBan) {
        if (!heroCanFillAnyOpenLane(s, pl.role || '')) continue;
        if (!myPoolInfo.has(s) || myPoolInfo.get(s)!.weight < 2.6) {
          myPoolInfo.set(s, { weight: 2.6, label: `Signature ${context.myTeam.name}: ${pLabel}` });
        }
      }
      for (const s of pl.priorityPicks.primary) {
        if (!heroCanFillAnyOpenLane(s, pl.role || '')) continue;
        if (!myPoolInfo.has(s) || myPoolInfo.get(s)!.weight < 2.1) {
          myPoolInfo.set(s, { weight: 2.1, label: `Priority ${context.myTeam.name}: ${pLabel}` });
        }
      }
      for (const s of pl.priorityPicks.comfort) {
        if (!heroCanFillAnyOpenLane(s, pl.role || '')) continue;
        if (!myPoolInfo.has(s) || myPoolInfo.get(s)!.weight < 1.3) {
          myPoolInfo.set(s, { weight: 1.3, label: `Comfort ${context.myTeam.name}: ${pLabel}` });
        }
      }
    }
  }

  const enemyPhaseInfo = getDraftPickPhaseInfo(enemyAnalysis, context?.enemySetupsBySlug);
  const enemyUtilityFlexCount = enemyAnalysis.pokemon.filter((p) =>
    UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  ).length;
  const enemyTankSuppCount =
    enemyAnalysis.roleCounts.Supporter + enemyAnalysis.roleCounts.Defender + enemyUtilityFlexCount;
  const isEnemyRoleOpen = (playerRoleRaw: string): boolean => {
    const r = playerRoleRaw.toLowerCase();
    if (r.includes('jung') || r.includes('center')) return !enemyPhaseInfo.jungleFilled;
    if (r.includes('top') || r.includes('upper')) return !enemyPhaseInfo.topCarryFilled;
    if (r.includes('bot') || r.includes('lower')) return !enemyPhaseInfo.botCarryFilled;
    if (r.includes('supp')) return !enemyPhaseInfo.upperSupportFilled && enemyTankSuppCount < 2;
    if (r.includes('def')) return !enemyPhaseInfo.lowerTankFilled && enemyTankSuppCount < 2;
    return true;
  };

  const enemyPrioInfo = new Map<string, { weight: number; label: string }>();
  if (context?.enemyRival) {
    for (const pl of context.enemyRival.players) {
      if (!isEnemyRoleOpen(pl.role || '')) continue;
      for (const s of pl.priorityPicks.mustBan) {
        enemyPrioInfo.set(s, {
          weight: 1.6,
          label: `Deny Must-Ban ${context.enemyRival.name} (${pl.ign})`,
        });
      }
      for (const s of pl.priorityPicks.primary) {
        if (!enemyPrioInfo.has(s)) {
          enemyPrioInfo.set(s, {
            weight: 1.1,
            label: `Deny Priority ${context.enemyRival.name} (${pl.ign})`,
          });
        }
      }
    }
  }

  const tierLookup = buildTierLookup(context?.tierList);
  const scarcity = computeFearlessScarcity({
    draftMode: context?.draftMode,
    activeSetIdx: context?.activeSetIdx,
    unavailableSlugs,
    tierList: context?.tierList,
    pokemonOverrides: context?.pokemonOverrides,
  });
  const scarceBucketLabels = new Map<string, { label: string; remaining: number }>();
  for (const b of scarcity.buckets) {
    scarceBucketLabels.set(b.key, { label: b.label, remaining: b.remaining });
  }
  const allyPowerCurve = computeTeamPowerCurve(
    allyAnalysis.pokemon,
    context?.allySetupsBySlug,
    context?.pokemonOverrides
  );
  const enemyNextPickCount = context?.enemyNextPickCount ?? 0;
  const imminentEnemyStealSlugs = new Set<string>();
  if (context?.enemyRival && enemyNextPickCount >= 1) {
    const preds = predictEnemyRemainingPicks(
      context.enemyRival,
      enemyAnalysis,
      unavailableSlugs,
      context.pokemonOverrides
    );
    for (const pred of preds) {
      for (const c of pred.candidates.slice(0, 2)) {
        imminentEnemyStealSlugs.add(c.slug);
      }
    }
  }
  const topMetaCount = context?.tierList
    ? (context.tierList['S+']?.length || 0) +
      (context.tierList.S?.length || 0) +
      (context.tierList['A+']?.length || 0)
    : 0;
  const enforceMetaTierFilter =
    topMetaCount >= 6 && (!roleFilter || roleFilter === 'All') && (!routeFilter || routeFilter === 'All');
  const isGeneralRoleFilter = !roleFilter || roleFilter === 'All';

  const availableBase = POKEMON_LIST.map((p) =>
    resolveEffectivePokemon(p, undefined, context?.pokemonOverrides)
  ).filter((p) => {
    if (unavailableSlugs.has(p.slug)) return false;
    if (getTeamPickConflicts(p.slug, allySlugs, enemySlugs).length > 0) return false;
    if (roleFilter && roleFilter !== 'All' && p.role !== roleFilter) return false;
    if (routeFilter && routeFilter !== 'All' && !p.routes.includes(routeFilter)) return false;
    return true;
  });

  const baseCandidates = availableBase.filter((p) => {
    if (isGeneralRoleFilter) {
      const isCandidateTankOrSupp =
        p.role === 'Supporter' ||
        p.role === 'Defender' ||
        UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);
      if (allyAnalysis.roleCounts.Supporter >= 1 && p.role === 'Supporter') return false;
      if (allyTankSuppCount >= 2 && isCandidateTankOrSupp) return false;
      if (!isCandidateTankOrSupp) {
        const isOnlyJungle = p.routes.length === 1 && p.routes[0] === 'Jungle';
        const isOnlyTop = p.routes.length === 1 && p.routes[0] === 'Upper Route';
        const isOnlyBot = p.routes.length === 1 && p.routes[0] === 'Lower Route';

        if (phaseInfo.jungleFilled && isOnlyJungle) return false;
        if (phaseInfo.topCarryFilled && isOnlyTop) return false;
        if (phaseInfo.botCarryFilled && isOnlyBot) return false;

        if (phaseInfo.topCarryFilled && phaseInfo.jungleFilled && !phaseInfo.botCarryFilled) {
          if (!p.routes.includes('Lower Route')) return false;
        }
        if (phaseInfo.topCarryFilled && phaseInfo.botCarryFilled && !phaseInfo.jungleFilled) {
          if (!p.routes.includes('Jungle')) return false;
        }
        if (phaseInfo.jungleFilled && phaseInfo.botCarryFilled && !phaseInfo.topCarryFilled) {
          if (!p.routes.includes('Upper Route')) return false;
        }
        if (phaseInfo.topCarryFilled && phaseInfo.jungleFilled && phaseInfo.botCarryFilled) {
          const isBotFrontlineFlex =
            !phaseInfo.lowerTankFilled &&
            FRONTLINE_LANE_BRUISER_SLUGS.has(p.slug) &&
            p.routes.includes('Lower Route');
          if (!isBotFrontlineFlex) return false;
        }
      }
    }
    return true;
  });

  const synergyMult =
    phaseInfo.phase === 'mid' ? 1.25 : phaseInfo.phase === 'last' ? 1.2 : 1.0;
  const hardCounterMult =
    phaseInfo.phase === 'last' ? 1.05 : phaseInfo.phase === 'mid' ? 1.15 : 1.0;
  const slotFillMult = phaseInfo.phase === 'last' ? 1.75 : phaseInfo.phase === 'mid' ? 1.15 : 0.85;

  const evaluateCandidate = (p: PokemonData) => {
    let score = 0;
    const reasons: string[] = [];
    const tags = new Set<HelperRecommendation['tags'][number]>();
    let slotHint: string | undefined;

    const matchup = evaluateHeroMatchup(
      p,
      enemyAnalysis.pokemon,
      allyAnalysis.pokemon,
      context?.pokemonOverrides,
      context?.enemySetupsBySlug,
      context?.allySetupsBySlug
    );
    let effectiveBlocked = matchup.blocked;

    // Cap top-2 synergies to avoid inflating multi-bruiser drafts.
    const pairSynergies: { score: number; reason: string }[] = [];
    for (const ally of allyAnalysis.pokemon) {
      const syn = evaluatePairSynergy(
        ally,
        p,
        context?.allySetupsBySlug?.[ally.slug],
        undefined,
        context?.pokemonOverrides
      );
      if (syn) pairSynergies.push(syn);
    }
    if (pairSynergies.length > 0) {
      pairSynergies.sort((a, b) => b.score - a.score);
      const primarySyn = pairSynergies[0];
      const secondarySyn = pairSynergies[1];
      const combinedRaw = primarySyn.score + (secondarySyn ? secondarySyn.score * 0.45 : 0);
      const cappedWeighted = Math.min(4.2 * synergyMult, combinedRaw * synergyMult);
      score += cappedWeighted;
      reasons.push(`${primarySyn.reason} +${cappedWeighted.toFixed(1)}`);
      tags.add('synergy');
    }

    if (matchup.hardCounterBonus > 0) {
      const weighted = matchup.hardCounterBonus * hardCounterMult;
      score += weighted;
      tags.add('hard-counter');
      tags.add('counter');
      for (const detail of matchup.hardCounterDetails) {
        const indivWeight = detail.weight * hardCounterMult;
        reasons.push(`${detail.reason} +${indivWeight.toFixed(1)}`);
      }
    }
    if (matchup.antiSynergyPenalty > 0) {
      const penaltyMult = phaseInfo.phase === 'last' ? 1.45 : 1.0;
      const weightedPenalty = matchup.antiSynergyPenalty * penaltyMult;
      score -= weightedPenalty;
      if (phaseInfo.phase === 'last' && matchup.antiSynergyPenalty >= 3.0) {
        effectiveBlocked = true;
      } else if (matchup.antiSynergyReasons.length > 0) {
        reasons.push(`${matchup.antiSynergyReasons[0]} -${weightedPenalty.toFixed(1)}`);
      }
    } else if (phaseInfo.phase === 'last' && !matchup.blocked && enemyAnalysis.pokemon.length >= 3) {
      score += 0.8;
      reasons.push('Aman dari Counter Lawan +0.8');
    }

    const myPool = myPoolInfo.get(p.slug);
    if (myPool) {
      score += myPool.weight;
      reasons.push(`${myPool.label} +${myPool.weight.toFixed(1)}`);
      tags.add('my-pool');
    }

    const enemyPrio = enemyPrioInfo.get(p.slug);
    if (enemyPrio) {
      score += enemyPrio.weight;
      reasons.push(`${enemyPrio.label} +${enemyPrio.weight.toFixed(1)}`);
      tags.add('deny');
    }

    if (phaseInfo.phase === 'early') {
      if (p.routes.length >= 3 && !COUNTER_PRONE_CARRY_SLUGS.has(p.slug)) {
        score += 1.4;
        reasons.push('Flex 3 Lane (Sulit Dibaca) +1.4');
        tags.add('flex-3lane');
      } else if (
        p.routes.length === 2 &&
        p.routes.includes('Jungle') &&
        !COUNTER_PRONE_CARRY_SLUGS.has(p.slug)
      ) {
        score += 0.9;
        reasons.push('Flex Lane/Jungle +0.9');
        tags.add('blind-safe');
      }
      if (BLIND_SAFE_SLUGS.has(p.slug)) {
        score += 1.3;
        reasons.push('Blind Pick Aman +1.3');
        tags.add('blind-safe');
      }
      if (COUNTER_PRONE_CARRY_SLUGS.has(p.slug) && !matchup.hardCounterBonus) {
        score -= 2.8;
      }
    }

    const isUtilityFlexHero = UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);
    const isCandidateTankOrSupp =
      p.role === 'Supporter' || p.role === 'Defender' || isUtilityFlexHero;
    const isPrimaryJungler = !isCandidateTankOrSupp && isCarryDedicatedJungle(p);
    const canFillJungle =
      !isCandidateTankOrSupp &&
      (isPrimaryJungler ||
        (p.routes.includes('Jungle') && phaseInfo.topCarryFilled && phaseInfo.botCarryFilled));
    const canFillBotCarry =
      !isCandidateTankOrSupp &&
      p.routes.includes('Lower Route') &&
      (p.role === 'Attacker' || (p.routes.length === 1 && p.routes[0] === 'Lower Route'));
    const canFillTopCarry =
      !isCandidateTankOrSupp &&
      p.routes.includes('Upper Route') &&
      (p.role === 'All-Rounder' ||
        TOP_PREF_CARRY_SLUGS.has(p.slug) ||
        TOP_FLEX_ATTACKER_SLUGS.has(p.slug) ||
        (p.routes.length === 1 && p.routes[0] === 'Upper Route'));
    const carryCount =
      allyAnalysis.roleCounts.Attacker +
      allyAnalysis.roleCounts.Speedster +
      allyAnalysis.roleCounts['All-Rounder'] -
      allyUtilityFlexCount;

    if (!phaseInfo.jungleFilled && canFillJungle && allyAnalysis.pokemon.length >= 1) {
      const pts = (isPrimaryJungler ? 2.1 : 1.8) * slotFillMult;
      score += pts;
      reasons.push(`Isi Slot Jungle +${pts.toFixed(1)}`);
      tags.add('slot-fill');
      tags.add('comp-gap');
      slotHint = 'Jungle';
    } else if (phaseInfo.jungleFilled && isPrimaryJungler && isGeneralRoleFilter) {
      const canPivotTop = !phaseInfo.topCarryFilled && p.routes.includes('Upper Route');
      if (!canPivotTop) {
        score -= p.role === 'Speedster' ? 5.0 : 3.8;
      }
    }

    if (!slotHint && !phaseInfo.botCarryFilled && canFillBotCarry && allyAnalysis.pokemon.length >= 2) {
      const pts = 2.3 * slotFillMult;
      score += pts;
      reasons.push(`Isi Slot Bot Carry +${pts.toFixed(1)}`);
      tags.add('slot-fill');
      tags.add('comp-gap');
      slotHint = 'Bot Carry';
    } else if (!slotHint && !phaseInfo.topCarryFilled && canFillTopCarry && allyAnalysis.pokemon.length >= 2) {
      const pts = 2.0 * slotFillMult;
      score += pts;
      reasons.push(`Isi Slot Top Carry +${pts.toFixed(1)}`);
      tags.add('slot-fill');
      tags.add('comp-gap');
      slotHint = 'Top Carry';
    }

    if (!phaseInfo.frontlineFilled && p.traits.includes('Frontline durability')) {
      const pts = 2.3 * slotFillMult;
      score += pts;
      reasons.push(`Isi Frontline +${pts.toFixed(1)}`);
      tags.add('comp-gap');
      if (!slotHint) slotHint = 'Frontline';
    } else if (!phaseInfo.lowerTankFilled && p.role === 'Defender' && allyAnalysis.pokemon.length >= 2) {
      const pts = 2.2 * slotFillMult;
      score += pts;
      reasons.push(`Isi Slot Defender +${pts.toFixed(1)}`);
      tags.add('slot-fill');
      tags.add('comp-gap');
      if (!slotHint) slotHint = 'Defender';
    }

    if (!phaseInfo.upperSupportFilled && (p.role === 'Supporter' || isUtilityFlexHero)) {
      const pts = 1.9 * (phaseInfo.phase === 'early' ? 1.1 : slotFillMult);
      score += pts;
      reasons.push(`${isUtilityFlexHero ? 'Isi Utility Supp/Def (Suicune)' : 'Isi Upper Support'} +${pts.toFixed(1)}`);
      tags.add('comp-gap');
      if (!slotHint) slotHint = isUtilityFlexHero ? 'Utility Supp/Def' : 'Upper Supp';
    } else if (
      isUtilityFlexHero &&
      allyTankSuppCount === 1 &&
      allyAnalysis.roleCounts.Supporter === 1 &&
      allyAnalysis.roleCounts.Defender === 0
    ) {
      const pts = 1.6 * slotFillMult;
      score += pts;
      reasons.push(`Isi Slot Utility Def/Supp +${pts.toFixed(1)}`);
      tags.add('slot-fill');
      tags.add('comp-gap');
      if (!slotHint) slotHint = 'Utility Supp/Def';
    } else if (
      (phaseInfo.upperSupportFilled || phaseInfo.frontlineFilled) &&
      carryCount < 3 &&
      !isCandidateTankOrSupp &&
      !slotHint
    ) {
      const pts = 1.2 * slotFillMult;
      score += pts;
      reasons.push(`Lengkapi Lane Carry +${pts.toFixed(1)}`);
      tags.add('comp-gap');
    }

    const allyBigUniteCount = allyAnalysis.pokemon.filter((ap) => BIG_UNITE_SLUGS.has(ap.slug)).length;
    if (allyAnalysis.pokemon.length >= 2 && allyBigUniteCount === 0 && BIG_UNITE_SLUGS.has(p.slug)) {
      const pts = allyAnalysis.pokemon.length >= 3 ? 1.15 * slotFillMult : 0.7;
      score += pts;
      reasons.push(`Tambah Big Unite Rayquaza +${pts.toFixed(1)}`);
      tags.add('comp-gap');
    }

    if (allyAnalysis.roleCounts.Attacker === 0 && p.role === 'Attacker' && allyAnalysis.pokemon.length >= 2) {
      score += 1.4 * slotFillMult;
      reasons.push('Tambah Ranged Carry');
      tags.add('comp-gap');
    }

    if (isGeneralRoleFilter) {
      const realAllRounderCarries = allyAnalysis.roleCounts['All-Rounder'] - allyUtilityFlexCount;
      if (allyTankSuppCount >= 2 && (p.role === 'Defender' || p.role === 'Supporter' || isUtilityFlexHero)) {
        score -= 5.5;
      }
      if (allyAnalysis.roleCounts.Speedster >= 2 && p.role === 'Speedster') score -= 6.5;
      if (allyAnalysis.roleCounts.Attacker >= 3 && p.role === 'Attacker') score -= 7.5;
      else if (
        allyAnalysis.roleCounts.Attacker >= 2 &&
        p.role === 'Attacker' &&
        !(!phaseInfo.jungleFilled && p.routes.includes('Jungle'))
      ) {
        score -= 4.5;
      }
      if (realAllRounderCarries >= 3 && p.role === 'All-Rounder' && !isUtilityFlexHero) {
        score -= 5.5;
      } else if (
        realAllRounderCarries >= 2 &&
        allyAnalysis.roleCounts.Attacker === 0 &&
        !phaseInfo.botCarryFilled &&
        p.role === 'All-Rounder' &&
        !isUtilityFlexHero
      ) {
        score -= 3.8;
      }
    }

    for (const missing of allyAnalysis.missingElements) {
      if (missing.includes('Frontline') && p.traits.includes('Frontline durability')) {
        score += 1.2 * slotFillMult;
        reasons.push('Tutup kekurangan Frontline');
        tags.add('comp-gap');
      }
      if (missing.includes('CC') && p.traits.includes('Hindrance')) {
        score += 1.2 * slotFillMult;
        reasons.push('Tambah CC (Hindrance)');
        tags.add('comp-gap');
      }
      if (missing.includes('initiation') && p.traits.includes('Teamfight initiation')) {
        score += 1.0 * slotFillMult;
        reasons.push('Tambah Inisiasi War');
        tags.add('comp-gap');
      }
      if (missing.includes('Objective') && p.traits.includes('Objective Secure')) {
        const isStrongSec = p.strongTraits.includes('Objective Secure');
        const secBonus = (isStrongSec ? 1.6 : 1.1) * slotFillMult;
        score += secBonus;
        reasons.push(`Strong Objective Secure +${secBonus.toFixed(1)}`);
        tags.add('comp-gap');
      }
      if (missing.includes('Burst') && p.traits.includes('Burst damage')) {
        score += 1.0;
        reasons.push('Tambah Burst Damage');
        tags.add('comp-gap');
      }
      if (missing.includes('Ranged') && p.range === 'Ranged') {
        score += 1.1 * slotFillMult;
        reasons.push('Seimbangkan jarak Ranged');
        tags.add('comp-gap');
      }
    }

    for (const ct of counterTraits) {
      if (p.traits.includes(ct)) {
        score += 0.85 * hardCounterMult;
        reasons.push(`Counter lawan (${ct})`);
        tags.add('counter');
      }
    }

    const enemyHasPoke =
      enemyAnalysis.pokemon.some((e) => CORE_POKE_KITE_SLUGS.has(e.slug)) ||
      (enemyAnalysis.traits.find((t) => t.key === 'Ranged Poke')?.count || 0) >= 2;
    const allyHasNonHealerSupp = allyAnalysis.pokemon.some((a) =>
      NON_HEALER_SUPPORT_SLUGS.has(a.slug)
    );
    const candidateIsHealer = isTeamHealer(p, undefined, context?.pokemonOverrides);

    if (enemyHasPoke && !allyAnalysis.hasTeamHealer) {
      if (candidateIsHealer) {
        const pts = 2.0 * hardCounterMult;
        score += pts;
        reasons.push(`Tahan Poke Lawan (Healer Tim) +${pts.toFixed(1)}`);
        tags.add('counter');
      } else if (
        allyHasNonHealerSupp &&
        (p.strongTraits.includes('Teamfight initiation') || HARD_DIVE_SLUGS.has(p.slug))
      ) {
        const pts = 1.2 * hardCounterMult;
        score += pts;
        reasons.push(`Tabrak Cepat vs Poke Lawan +${pts.toFixed(1)}`);
        tags.add('counter');
      }
    }

    if (
      enemyAnalysis.pokemon.length >= 3 &&
      !enemyAnalysis.hasTeamHealer &&
      (CORE_POKE_KITE_SLUGS.has(p.slug) || ELITE_POKE_KITE_SLUGS.has(p.slug))
    ) {
      const pts = (CORE_POKE_KITE_SLUGS.has(p.slug) ? 1.8 : 1.1) * hardCounterMult;
      score += pts;
      reasons.push(`Punish Lawan Tanpa Healer (Poke/Kite) +${pts.toFixed(1)}`);
      tags.add('counter');
    }

    if (allyAnalysis.pokemon.length >= 2) {
      const dmgBalancePts = phaseInfo.phase === 'last' ? 1.6 : 0.9;
      if (allyAnalysis.physicalCount === 0 && p.damageType === 'Physical') {
        score += dmgBalancePts;
        reasons.push('Seimbangkan Physical damage');
        tags.add('comp-gap');
      } else if (allyAnalysis.specialCount === 0 && p.damageType === 'Special') {
        score += dmgBalancePts;
        reasons.push('Seimbangkan Special damage');
        tags.add('comp-gap');
      }
      if (phaseInfo.phase === 'last') {
        if (allyAnalysis.rangedCount === 0 && p.range === 'Ranged') {
          score += 1.8;
          reasons.push('Seimbangkan jarak Ranged');
          tags.add('comp-gap');
        } else if (allyAnalysis.meleeCount === 0 && p.range === 'Melee') {
          score += 1.8;
          reasons.push('Seimbangkan jarak Melee');
          tags.add('comp-gap');
        }
      }
    }

    const customTier = tierLookup.get(p.slug);
    if (customTier) {
      const earlyMetaBoost =
        phaseInfo.phase === 'early' ? (customTier === 'S+' ? 1.2 : customTier === 'S' ? 0.5 : 0) : 0;
      const bonus = TIER_META[customTier].pickBonus + earlyMetaBoost;
      score += bonus;
      if (customTier === 'S+' || customTier === 'S' || customTier === 'A+') {
        reasons.push(`Tier List ${customTier} +${bonus.toFixed(1)}`);
        tags.add('tier-meta');
      }
    } else if (!enforceMetaTierFilter) {
      const rawTier = p.tier.toUpperCase();
      const tierBoost = rawTier.startsWith('S')
        ? 1.0
        : rawTier.startsWith('A') || rawTier === 'TBD'
        ? 0.6
        : rawTier === 'B+'
        ? 0.45
        : rawTier.startsWith('B')
        ? 0.2
        : 0.0;
      score += tierBoost;
    }

    const candSpike = getPowerSpikeProfile(p, undefined, context?.pokemonOverrides);
    if (allyPowerCurve.lv9Count >= 2) {
      if (candSpike.expHunger === 'high') {
        score -= 1.8;
        reasons.push('Beban EXP Lv 9 berlebih -1.8');
      } else if (candSpike.spikeLevel <= 5 || candSpike.expHunger === 'share') {
        score += 1.1;
        reasons.push(`Penyeimbang EXP (Lv ${candSpike.spikeLevel}) +1.1`);
      }
    } else if (
      allyAnalysis.pokemon.length >= 2 &&
      allyPowerCurve.early < 55 &&
      candSpike.early >= 76
    ) {
      score += 0.8;
      reasons.push(`Jaga Tempo Early (Lv ${candSpike.spikeLevel}) +0.8`);
    }

    if (scarcity.active) {
      const slugBuckets = scarcity.scarceSlugMap.get(p.slug) || [];
      const allyBigUnite = allyAnalysis.pokemon.filter((a) => BIG_UNITE_SLUGS.has(a.slug)).length;
      if (slugBuckets.includes('healer') && !allyAnalysis.hasTeamHealer) {
        const info = scarceBucketLabels.get('healer');
        score += 1.35;
        reasons.push(`Pool Healer Tipis (Sisa ${info?.remaining ?? 0}) +1.35`);
        tags.add('pool-scarce');
      } else if (slugBuckets.includes('frontline') && !phaseInfo.frontlineFilled) {
        const info = scarceBucketLabels.get('frontline');
        score += 1.25;
        reasons.push(`Pool Frontline Tipis (Sisa ${info?.remaining ?? 0}) +1.25`);
        tags.add('pool-scarce');
      } else if (slugBuckets.includes('big-unite') && allyBigUnite === 0) {
        const info = scarceBucketLabels.get('big-unite');
        score += 0.95;
        reasons.push(`Pool Big Unite Tipis (Sisa ${info?.remaining ?? 0}) +0.95`);
        tags.add('pool-scarce');
      } else if (slugBuckets.includes('meta-top')) {
        const info = scarceBucketLabels.get('meta-top');
        score += 0.85;
        reasons.push(`Pool S+/S Tipis (Sisa ${info?.remaining ?? 0}) +0.85`);
        tags.add('pool-scarce');
      }
    }

    const fitsOurComp =
      tags.has('my-pool') ||
      tags.has('synergy') ||
      tags.has('slot-fill') ||
      customTier === 'S+' ||
      customTier === 'S' ||
      customTier === 'A+';
    if (enemyNextPickCount >= 1 && imminentEnemyStealSlugs.has(p.slug) && fitsOurComp) {
      const stealBoost = enemyNextPickCount >= 2 ? 1.4 : 1.0;
      score += stealBoost;
      reasons.push(`Curi Lawan: Target Pick Berikutnya +${stealBoost.toFixed(1)}`);
      tags.add('steal-enemy');
    }

    score += (p.stats.teamfight + p.stats.objectives) / 300;

    return {
      rec: {
        pokemon: p,
        score: Number(score.toFixed(2)),
        reasons: Array.from(new Set(reasons)).slice(0, 3),
        tags: Array.from(tags),
        customTier,
        slotHint,
      },
      blocked: effectiveBlocked,
      antiSynergyPenalty: matchup.antiSynergyPenalty,
      customTier,
    };
  };

  const evaluated = baseCandidates.map(evaluateCandidate);

  const primaryPool = evaluated.filter((item) => {
    if (isGeneralRoleFilter && item.blocked) return false;
    if (enforceMetaTierFilter) {
      const t = item.customTier;
      if (t === 'C') return false;
      if (t === 'B') {
        const isHighValuePocket =
          item.rec.tags.includes('my-pool') || item.rec.tags.includes('hard-counter');
        if (!isHighValuePocket) return false;
      }
      if (t === 'A' || !t) {
        const hasStrongJustification =
          item.rec.tags.includes('hard-counter') ||
          item.rec.tags.includes('synergy') ||
          item.rec.tags.includes('my-pool');
        if (!hasStrongJustification) return false;
      }
    }
    return true;
  });

  const realAllRounderCount = allyAnalysis.roleCounts['All-Rounder'] - allyUtilityFlexCount;
  const canPinSPlus = (item: (typeof evaluated)[number]): boolean => {
    if (item.customTier !== 'S+') return false;
    if (item.antiSynergyPenalty >= 2.0) return false;
    if (allyAnalysis.pokemon.length <= 2) return true;
    const p = item.rec.pokemon;
    if (
      allyAnalysis.pokemon.length >= 3 &&
      !phaseInfo.frontlineFilled &&
      !p.traits.includes('Frontline durability')
    ) {
      return false;
    }
    if (
      realAllRounderCount >= 2 &&
      allyAnalysis.roleCounts.Attacker === 0 &&
      !phaseInfo.botCarryFilled &&
      p.role === 'All-Rounder' &&
      !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
    ) {
      return false;
    }
    if (
      allyAnalysis.pokemon.length >= 4 &&
      !phaseInfo.topCarryFilled &&
      phaseInfo.botCarryFilled &&
      p.role === 'Attacker' &&
      !TOP_FLEX_ATTACKER_SLUGS.has(p.slug)
    ) {
      return false;
    }
    if (allyAnalysis.roleCounts.Attacker >= 2 && p.role === 'Attacker') return false;
    if (phaseInfo.jungleFilled && isCarryDedicatedJungle(p)) {
      const canPivotTop = !phaseInfo.topCarryFilled && p.routes.includes('Upper Route');
      if (!canPivotTop) return false;
    }
    return true;
  };

  primaryPool.sort((a, b) => {
    const aPin = canPinSPlus(a) ? 1 : 0;
    const bPin = canPinSPlus(b) ? 1 : 0;
    if (aPin !== bPin) return bPin - aPin;
    return b.rec.score - a.rec.score;
  });

  if (primaryPool.length >= limit) {
    return primaryPool.slice(0, limit).map((x) => x.rec);
  }

  const pickedSlugs = new Set(primaryPool.map((x) => x.rec.pokemon.slug));
  const fallbackPool = evaluated
    .filter((item) => !pickedSlugs.has(item.rec.pokemon.slug) && !(isGeneralRoleFilter && item.blocked))
    .sort((a, b) => b.rec.score - a.rec.score);

  const combined = [...primaryPool, ...fallbackPool];
  if (combined.length >= limit) {
    return combined.slice(0, limit).map((x) => x.rec);
  }

  // Keep the recommendation row populated even at 5/5 picks or tight Pick-5 lockouts.
  const usedSlugs = new Set(combined.map((x) => x.rec.pokemon.slug));
  const extraFallback = availableBase
    .filter((p) => !usedSlugs.has(p.slug))
    .map(evaluateCandidate)
    .sort((a, b) => {
      if (a.blocked !== b.blocked) return a.blocked ? 1 : -1;
      return b.rec.score - a.rec.score;
    });

  return [...combined, ...extraFallback].slice(0, limit).map((x) => x.rec);
}

export function getDoublePickPairRecommendation(
  allySlugs: (string | null)[],
  enemySlugs: (string | null)[],
  unavailableSlugs: Set<string>,
  context?: DraftHelperContext
): DoublePickPairRecommendation | null {
  const singles = getDraftHelperRecommendations(
    allySlugs,
    enemySlugs,
    unavailableSlugs,
    'All',
    'All',
    10,
    context
  );
  if (singles.length < 2) return null;

  const existingAlly = allySlugs
    .filter((s): s is string => Boolean(s))
    .map((s) => POKEMON_BY_SLUG[s])
    .filter((p): p is PokemonData => Boolean(p));
  const isTankSupp = (p: PokemonData) =>
    p.role === 'Defender' || p.role === 'Supporter' || UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);
  const existingSupports = existingAlly.filter((p) => p.role === 'Supporter').length;
  const existingTankSupp = existingAlly.filter(isTankSupp).length;
  const existingHasFrontline = existingAlly.some((p) => p.traits.includes('Frontline durability'));

  let best: DoublePickPairRecommendation | null = null;

  for (let i = 0; i < singles.length; i++) {
    for (let j = i + 1; j < singles.length; j++) {
      const a = singles[i];
      const b = singles[j];
      const pa = a.pokemon;
      const pb = b.pokemon;

      if (getTeamPickConflicts(pb.slug, [...allySlugs, pa.slug], enemySlugs).length > 0) continue;
      if (existingSupports + (pa.role === 'Supporter' ? 1 : 0) + (pb.role === 'Supporter' ? 1 : 0) >= 2) {
        continue;
      }
      if (existingTankSupp + (isTankSupp(pa) ? 1 : 0) + (isTankSupp(pb) ? 1 : 0) > 2) continue;
      if (isCarryDedicatedJungle(pa) && isCarryDedicatedJungle(pb)) continue;

      const syn = evaluatePairSynergy(
        pa,
        pb,
        undefined,
        undefined,
        context?.pokemonOverrides
      );
      const aFront = pa.traits.includes('Frontline durability');
      const bFront = pb.traits.includes('Frontline durability');
      const aCarry = !isTankSupp(pa);
      const bCarry = !isTankSupp(pb);
      const complementaryFrontlineCarry =
        !existingHasFrontline && ((aFront && bCarry) || (bFront && aCarry));
      const mixedPhysSpec =
        aCarry && bCarry && pa.damageType !== pb.damageType;

      const combinedScore = Number(
        (
          a.score +
          b.score +
          (syn ? syn.score * 1.35 : 0) +
          (complementaryFrontlineCarry ? 1.2 : 0) +
          (mixedPhysSpec ? 0.5 : 0)
        ).toFixed(2)
      );

      if (!best || combinedScore > best.combinedScore) {
        const synergyReason = syn
          ? syn.reason
          : complementaryFrontlineCarry
          ? 'Frontline + Carry seimbang untuk 2-pick'
          : mixedPhysSpec
          ? 'Kombo damage Physical + Special'
          : 'Dua pick nilai tertinggi tanpa bentrok lane';
        best = {
          first: pa,
          second: pb,
          combinedScore,
          synergyReason,
        };
      }
    }
  }

  return best;
}
