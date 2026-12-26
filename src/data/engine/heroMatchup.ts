import type { PickSetup } from '../../types/draft';
import type { PokemonData, PokemonOverridesMap } from '../../types/pokemon';
import { getEffectiveArchetypes, getEffectiveMoves } from './archetypes';
import {
  ANTI_DIVE_LOCKDOWN_SLUGS,
  ANTI_SHIELD_SLUGS,
  ASSASSIN_SLUGS,
  DASH_RELIANT_SLUGS,
  HARD_DIVE_SLUGS,
  HEAVY_CC_SLUGS,
  IMMOBILE_GLASS_CARRY_SLUGS,
  PEEL_PROTECTOR_SLUGS,
  SHIELD_HEAVY_SLUGS,
  TARGET_LOCK_ANTI_ASSASSIN_SLUGS,
  UTILITY_SUPPORT_FLEX_SLUGS,
} from './metaRegistries';

export interface HeroMatchupEvaluation {
  hardCounterBonus: number;
  antiSynergyPenalty: number;
  blocked: boolean;
  hardCounterReasons: string[];
  hardCounterDetails: { reason: string; weight: number }[];
  antiSynergyReasons: string[];
}

export function evaluateHeroMatchup(
  candidate: PokemonData,
  enemyTeam: PokemonData[],
  allyTeam: PokemonData[],
  overrides?: PokemonOverridesMap | null,
  enemySetupsBySlug?: Record<string, PickSetup | undefined>,
  allySetupsBySlug?: Record<string, PickSetup | undefined>
): HeroMatchupEvaluation {
  let hardCounterBonus = 0;
  let antiSynergyPenalty = 0;
  let blocked = false;
  const hardCounterReasons: string[] = [];
  const hardCounterDetails: { reason: string; weight: number }[] = [];
  const antiSynergyReasons: string[] = [];

  const pushCounter = (reason: string, weight: number) => {
    hardCounterBonus += weight;
    hardCounterReasons.push(reason);
    hardCounterDetails.push({ reason, weight });
  };

  const enemyClefable = enemyTeam.find((e) => e.slug === 'clefable');
  const enemyHasClefableGravity = Boolean(
    enemyClefable &&
      !getEffectiveMoves(enemyClefable, enemySetupsBySlug?.clefable, overrides).combined.includes(
        'follow me'
      )
  );
  const candidateMoves = getEffectiveMoves(
    candidate,
    allySetupsBySlug?.[candidate.slug],
    overrides
  ).combined;

  const enemyDivers = enemyTeam.filter((e) => HARD_DIVE_SLUGS.has(e.slug));
  const enemyAssassins = enemyTeam.filter((e) => ASSASSIN_SLUGS.has(e.slug));
  const enemyTargetLockers = enemyTeam.filter((e) => TARGET_LOCK_ANTI_ASSASSIN_SLUGS.has(e.slug));
  const enemyDashHeavy = enemyTeam.filter((e) => DASH_RELIANT_SLUGS.has(e.slug));
  const enemyImmobileBackline = enemyTeam.filter(
    (e) =>
      IMMOBILE_GLASS_CARRY_SLUGS.has(e.slug) ||
      ['inteleon', 'mewtwoy', 'venusaur', 'miraidon', 'raichu', 'cinderace'].includes(e.slug)
  );
  const enemyHeavyCC = enemyTeam.filter(
    (e) => HEAVY_CC_SLUGS.has(e.slug) || (e.strongTraits || []).includes('Hindrance')
  );
  const enemyShieldHeavy = enemyTeam.filter((e) => SHIELD_HEAVY_SLUGS.has(e.slug));
  const enemyBruisers = enemyTeam.filter((e) =>
    getEffectiveArchetypes(e, overrides).includes('bruiser')
  );

  const allyHasStrongPeel = allyTeam.some((a) => PEEL_PROTECTOR_SLUGS.has(a.slug));
  const allyLateCarryScalers = allyTeam.filter(
    (a) =>
      a.traits.includes('Late-game scaling') &&
      a.role !== 'Defender' &&
      a.role !== 'Supporter' &&
      !UTILITY_SUPPORT_FLEX_SLUGS.has(a.slug)
  ).length;

  if (
    candidate.slug === 'clefable' &&
    !candidateMoves.includes('follow me') &&
    enemyDashHeavy.length >= 1
  ) {
    const pts = enemyDashHeavy.length >= 2 ? 3.4 : 2.7;
    pushCounter(
      `Hard Counter Gravity vs ${enemyDashHeavy.slice(0, 2).map((e) => e.displayName).join('/')}`,
      pts
    );
  }

  let triggeredLockCounter = false;
  if (TARGET_LOCK_ANTI_ASSASSIN_SLUGS.has(candidate.slug) && enemyAssassins.length >= 1) {
    const pts = enemyAssassins.length >= 2 ? 3.2 : 2.6;
    pushCounter(
      `Hard Counter Lock-Target vs Assassin (${enemyAssassins.slice(0, 2).map((e) => e.displayName).join('/')})`,
      pts
    );
    triggeredLockCounter = true;
  }

  if (!triggeredLockCounter && ANTI_DIVE_LOCKDOWN_SLUGS.has(candidate.slug) && enemyDivers.length >= 1) {
    const pts = enemyDivers.length >= 2 ? 3.1 : 2.5;
    pushCounter(
      `Hard Counter Lockdown vs ${enemyDivers.slice(0, 2).map((e) => e.displayName).join('/')}`,
      pts
    );
    triggeredLockCounter = true;
  }

  if (
    candidate.slug === 'blissey' &&
    (candidateMoves.includes('safeguard') || !candidateMoves.includes('soft-boiled')) &&
    enemyHeavyCC.length >= 2
  ) {
    pushCounter(
      `Hard Counter Safeguard vs Heavy CC (${enemyHeavyCC.slice(0, 2).map((e) => e.displayName).join('/')})`,
      3.0
    );
  }

  if (
    !triggeredLockCounter &&
    HARD_DIVE_SLUGS.has(candidate.slug) &&
    enemyImmobileBackline.length >= 1 &&
    !enemyHasClefableGravity &&
    (!ASSASSIN_SLUGS.has(candidate.slug) || enemyTargetLockers.length === 0)
  ) {
    const pts = enemyImmobileBackline.length >= 2 ? 3.0 : 2.3;
    pushCounter(
      `Hard Counter Dive vs ${enemyImmobileBackline.slice(0, 2).map((e) => e.displayName).join('/')}`,
      pts
    );
  }

  const isEffectiveAntiShield =
    ANTI_SHIELD_SLUGS.has(candidate.slug) &&
    !(candidate.slug === 'urshifu' && candidateMoves.includes('surging'));
  if (isEffectiveAntiShield && enemyShieldHeavy.length >= 2) {
    pushCounter(
      `Hard Counter Anti-Shield vs ${enemyShieldHeavy.slice(0, 2).map((e) => e.displayName).join('/')}`,
      2.6
    );
  }

  if (
    ['wigglytuff', 'mr-mime', 'snorlax', 'blastoise', 'suicune', 'psyduck'].includes(candidate.slug) &&
    enemyBruisers.length >= 2
  ) {
    pushCounter('Hard Counter Disengage vs Melee Brawl', 2.4);
  }

  if (IMMOBILE_GLASS_CARRY_SLUGS.has(candidate.slug) && enemyDivers.length >= 1) {
    if (!allyHasStrongPeel || enemyDivers.length >= 2) {
      blocked = true;
      antiSynergyPenalty += 6.0;
      antiSynergyReasons.push(`Anti-Synergy: rentan di-dive ${enemyDivers[0].displayName}`);
    } else {
      antiSynergyPenalty += 2.2;
      antiSynergyReasons.push(`Hati-hati dive ${enemyDivers[0].displayName}`);
    }
  }

  if (enemyHasClefableGravity && DASH_RELIANT_SLUGS.has(candidate.slug)) {
    if (candidate.slug === 'urshifu' && candidateMoves.includes('wicked blow')) {
      antiSynergyPenalty += 2.5;
      antiSynergyReasons.push('Hati-hati Gravity Clefable (Wicked Blow)');
    } else {
      blocked = true;
      antiSynergyPenalty += 6.0;
      antiSynergyReasons.push('Anti-Synergy: ter-counter Clefable Gravity');
    }
  }

  if (ASSASSIN_SLUGS.has(candidate.slug) && enemyTargetLockers.length >= 1) {
    const lockNames = enemyTargetLockers
      .slice(0, 2)
      .map((e) => e.displayName)
      .join('/');
    if (enemyTargetLockers.length >= 2) {
      blocked = true;
      antiSynergyPenalty += 5.5;
      antiSynergyReasons.push(`Anti-Synergy: Assassin sangat sulit vs lock-target (${lockNames})`);
    } else {
      antiSynergyPenalty += 3.2;
      antiSynergyReasons.push(`Sulit sebagai Assassin vs lock-target (${lockNames})`);
    }
  }

  const candidateIsCarryScaler =
    candidate.traits.includes('Late-game scaling') &&
    candidate.role !== 'Defender' &&
    candidate.role !== 'Supporter' &&
    !UTILITY_SUPPORT_FLEX_SLUGS.has(candidate.slug);
  if (allyLateCarryScalers >= 2 && candidateIsCarryScaler) {
    blocked = true;
    antiSynergyPenalty += 5.5;
    antiSynergyReasons.push('Anti-Synergy: terlalu banyak Late-Game carry (rebutan EXP)');
  }

  return {
    hardCounterBonus,
    antiSynergyPenalty,
    blocked,
    hardCounterReasons,
    hardCounterDetails,
    antiSynergyReasons,
  };
}
