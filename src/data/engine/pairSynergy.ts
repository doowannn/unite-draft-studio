import type { PickSetup } from '../../types/draft';
import type { ArchetypeTag, PokemonData, PokemonOverridesMap } from '../../types/pokemon';
import { getEffectiveArchetypes, getEffectiveMoves } from './archetypes';
import {
  BIG_UNITE_DAMAGE_SLUGS,
  BIG_UNITE_SETUP_SLUGS,
  BURST_FOLLOWUP_MAGE_SLUGS,
  CORE_PICKOFF_SLUGS,
  CORE_POKE_KITE_SLUGS,
  EARLY_LANE_ATTACKER_SLUGS,
  FRONTLINE_LANE_BRUISER_SLUGS,
  isTeamHealer,
  LANE_EXP_SHARE_SLUGS,
  LOCK_SETUP_SLUGS,
  NON_HEALER_SUPPORT_SLUGS,
  RANGED_UTILITY_SUPPORT_SLUGS,
  UPPER_PRESSURE_CARRY_SLUGS,
  ZONING_PEEL_FOR_POKE_SLUGS,
} from './metaRegistries';

export interface SynergyMatch {
  fromSlug: string;
  toSlug: string;
  score: number;
  reason: string;
}

export function evaluatePairSynergy(
  a: PokemonData,
  b: PokemonData,
  aSetup?: PickSetup,
  bSetup?: PickSetup,
  overrides?: PokemonOverridesMap | null
): { score: number; reason: string } | null {
  if (a.slug === b.slug) return null;

  const aArch = new Set(getEffectiveArchetypes(a, overrides));
  const bArch = new Set(getEffectiveArchetypes(b, overrides));

  const aMoves = getEffectiveMoves(a, aSetup, overrides).combined;
  const bMoves = getEffectiveMoves(b, bSetup, overrides).combined;

  if (a.slug === 'urshifu' && aMoves.includes('surging')) aArch.add('auto-attacker');
  if (b.slug === 'urshifu' && bMoves.includes('surging')) bArch.add('auto-attacker');

  // Collect all matching rules and return the strongest reason so order never shadows a better match.
  const matches: { score: number; reason: string }[] = [];
  const push = (m: { score: number; reason: string } | null) => {
    if (m) matches.push(m);
  };

  const checkBlissey = (blisseyMoves: string, other: PokemonData, otherArch: Set<ArchetypeTag>, otherMoves: string) => {
    const hasHH = blisseyMoves.includes('helping hand');
    const hasSoftBoiled = blisseyMoves.includes('soft-boiled');
    const hasSafeguard = blisseyMoves.includes('safeguard');

    const isAuto = otherArch.has('auto-attacker') || (other.slug === 'urshifu' && otherMoves.includes('surging'));
    const isBruiser = otherArch.has('bruiser');

    if (isAuto && isBruiser) {
      return {
        score: hasHH ? 3.4 : 3.0,
        reason: `Sinergi Blissey (${hasHH ? 'Helping Hand' : 'Safeguard/HH'}) + Auto-Attack Bruiser (${other.displayName})`,
      };
    }
    if (isAuto) {
      return {
        score: hasHH ? 3.2 : 2.6,
        reason: `Sinergi Blissey (${hasHH ? 'Helping Hand ASPD' : 'Helping Hand/Safeguard'}) + Auto-Attacker (${other.displayName})`,
      };
    }
    if (isBruiser) {
      return {
        score: hasSafeguard || hasSoftBoiled ? 2.9 : 2.5,
        reason: `Sinergi Blissey (${hasSoftBoiled ? 'Soft-Boiled Sustain' : 'Safeguard Anti-CC'}) + Bruiser (${other.displayName})`,
      };
    }
    return null;
  };

  if (a.slug === 'blissey') push(checkBlissey(aMoves, b, bArch, bMoves));
  if (b.slug === 'blissey') push(checkBlissey(bMoves, a, aArch, aMoves));

  if (a.slug === 'comfey' && (bArch.has('dive') || bArch.has('bruiser'))) {
    push({ score: 2.3, reason: `Sinergi Comfey + Dive/Bruiser (${b.displayName})` });
  }
  if (b.slug === 'comfey' && (aArch.has('dive') || aArch.has('bruiser'))) {
    push({ score: 2.3, reason: `Sinergi Comfey + Dive/Bruiser (${a.displayName})` });
  }

  const checkClefable = (clefMoves: string, other: PokemonData, otherArch: Set<ArchetypeTag>) => {
    if (!(otherArch.has('bruiser') || otherArch.has('engage-tank'))) return null;
    const isFollowMe = clefMoves.includes('follow me');
    const isMoonlight = clefMoves.includes('moonlight') || !clefMoves.includes('draining kiss');
    if (isMoonlight) {
      return {
        score: isFollowMe ? 2.2 : 2.1,
        reason: `Sinergi Brawl Deathball: Clefable (Moonlight${isFollowMe ? ' + Follow Me' : ' AoE'}) + ${other.displayName}`,
      };
    }
    return {
      score: isFollowMe ? 1.9 : 1.4,
      reason: `Sinergi Clefable (${isFollowMe ? 'Follow Me Peel' : 'Draining Kiss'}) + ${other.displayName}`,
    };
  };
  if (a.slug === 'clefable') push(checkClefable(aMoves, b, bArch));
  if (b.slug === 'clefable') push(checkClefable(bMoves, a, aArch));

  if (a.slug === 'ho-oh' && bArch.has('bruiser')) {
    push({ score: 1.9, reason: `Sinergi Brawl Deathball: Ho-Oh (Revive Frontline) + ${b.displayName}` });
  }
  if (b.slug === 'ho-oh' && aArch.has('bruiser')) {
    push({ score: 1.9, reason: `Sinergi Brawl Deathball: Ho-Oh (Revive Frontline) + ${a.displayName}` });
  }

  const checkTankHealerPatch = (nonHealer: PokemonData, tankHealer: PokemonData, tankSetup?: PickSetup) => {
    if (!NON_HEALER_SUPPORT_SLUGS.has(nonHealer.slug)) return null;
    if (tankHealer.role !== 'Defender' || !isTeamHealer(tankHealer, tankSetup, overrides)) return null;
    return {
      score: 2.1,
      reason: `Sinergi Anti-Poke: ${nonHealer.displayName} (Non-Healer) + ${tankHealer.displayName} (Tank Healer)`,
    };
  };
  push(checkTankHealerPatch(a, b, bSetup));
  push(checkTankHealerPatch(b, a, aSetup));

  const checkLockBurst = (lock: PokemonData, burst: PokemonData) => {
    if (!LOCK_SETUP_SLUGS.has(lock.slug) || !BURST_FOLLOWUP_MAGE_SLUGS.has(burst.slug)) return null;
    const isIconicLock =
      ['mamoswine', 'machamp', 'suicune', 'psyduck', 'buzzwole', 'slowbro'].includes(lock.slug) &&
      ['espeon', 'gardevoir', 'chandelure', 'ninetales', 'inteleon', 'miraidon', 'latios'].includes(burst.slug);
    return {
      score: isIconicLock ? 2.5 : 1.9,
      reason: `Kombo Lock-Burst: ${lock.displayName} (Lock CC) + ${burst.displayName}`,
    };
  };
  push(checkLockBurst(a, b));
  push(checkLockBurst(b, a));

  const checkLaneStunChain = (tank: PokemonData, pika: PokemonData) => {
    if (pika.slug !== 'pikachu') return null;
    if (!['mamoswine', 'snorlax', 'slowbro', 'wigglytuff'].includes(tank.slug)) return null;
    return {
      score: tank.slug === 'mamoswine' ? 2.2 : 1.9,
      reason: `Kombo Stun-Chain Lane: ${tank.displayName} + Pikachu`,
    };
  };
  push(checkLaneStunChain(a, b));
  push(checkLaneStunChain(b, a));

  const checkPickoffMorpeko = (catchHero: PokemonData, finisher: PokemonData) => {
    if (finisher.slug !== 'morpeko') return null;
    if (!LOCK_SETUP_SLUGS.has(catchHero.slug) && !CORE_PICKOFF_SLUGS.has(catchHero.slug)) return null;
    return {
      score: CORE_PICKOFF_SLUGS.has(catchHero.slug) ? 2.3 : 2.0,
      reason: `Kombo Pick-off: ${catchHero.displayName} (Lock) + Morpeko (Culik Target)`,
    };
  };
  push(checkPickoffMorpeko(a, b));
  push(checkPickoffMorpeko(b, a));

  const checkUpperPressure = (carry: PokemonData, supp: PokemonData) => {
    if (!UPPER_PRESSURE_CARRY_SLUGS.has(carry.slug) || !RANGED_UTILITY_SUPPORT_SLUGS.has(supp.slug)) {
      return null;
    }
    const isTopEarlyCore =
      ['zacian', 'moltres', 'lucario', 'mega-lucario', 'buzzwole', 'blaziken'].includes(carry.slug) ||
      carry.traits.includes('Early-game pressure');
    return {
      score: isTopEarlyCore ? 2.4 : 2.0,
      reason: `Kombo Upper Lane Pressure: ${carry.displayName} + ${supp.displayName}`,
    };
  };
  push(checkUpperPressure(a, b));
  push(checkUpperPressure(b, a));

  if ((a.slug === 'eldegoss' || a.slug === 'alcremie') && (bArch.has('auto-attacker') || bArch.has('hypercarry') || bArch.has('bruiser'))) {
    push({ score: 1.9, reason: `Sinergi ${a.displayName} (Heal/Shield) + ${b.displayName}` });
  }
  if ((b.slug === 'eldegoss' || b.slug === 'alcremie') && (aArch.has('auto-attacker') || aArch.has('hypercarry') || aArch.has('bruiser'))) {
    push({ score: 1.9, reason: `Sinergi ${b.displayName} (Heal/Shield) + ${a.displayName}` });
  }

  if (a.slug === 'hoopa' && bArch.has('dive')) {
    push({ score: 2.1, reason: `Sinergi Dive Comp: Hoopa (Portal Reset) + ${b.displayName}` });
  }
  if (b.slug === 'hoopa' && aArch.has('dive')) {
    push({ score: 2.1, reason: `Sinergi Dive Comp: Hoopa (Portal Reset) + ${a.displayName}` });
  }
  if (a.slug === 'hoopa' && (bArch.has('bruiser') || bArch.has('poke'))) {
    push({ score: 1.7, reason: `Sinergi Hoopa (Hyperspace Reset) + ${b.displayName}` });
  }
  if (b.slug === 'hoopa' && (aArch.has('bruiser') || aArch.has('poke'))) {
    push({ score: 1.7, reason: `Sinergi Hoopa (Hyperspace Reset) + ${a.displayName}` });
  }

  const checkFrontlineBotEarly = (front: PokemonData, att: PokemonData) => {
    const isEarlyAtt =
      EARLY_LANE_ATTACKER_SLUGS.has(att.slug) ||
      (att.role === 'Attacker' && att.traits.includes('Early-game pressure'));
    if (!FRONTLINE_LANE_BRUISER_SLUGS.has(front.slug) || !isEarlyAtt) return null;
    return {
      score: front.slug === 'tsareena' ? 2.1 : 1.8,
      reason: `Kombo Frontline Bot + Early Attacker: ${front.displayName} + ${att.displayName}`,
    };
  };
  push(checkFrontlineBotEarly(a, b));
  push(checkFrontlineBotEarly(b, a));

  if (aArch.has('engage-tank') && bArch.has('dive')) {
    push({ score: 1.8, reason: `Sinergi Dive Comp: Engage (${a.displayName}) + ${b.displayName}` });
  }
  if (bArch.has('engage-tank') && aArch.has('dive')) {
    push({ score: 1.8, reason: `Sinergi Dive Comp: Engage (${b.displayName}) + ${a.displayName}` });
  }

  const checkPokeKite = (zoning: PokemonData, poke: PokemonData) => {
    if (!ZONING_PEEL_FOR_POKE_SLUGS.has(zoning.slug) || !CORE_POKE_KITE_SLUGS.has(poke.slug)) return null;
    return {
      score: 2.0,
      reason: `Kombo Poke & Kiting: ${zoning.displayName} (Zoning) + ${poke.displayName}`,
    };
  };
  push(checkPokeKite(a, b));
  push(checkPokeKite(b, a));

  const aIsLateCarry = a.traits.includes('Late-game scaling') && (a.role === 'Attacker' || a.role === 'All-Rounder');
  const bIsLateCarry = b.traits.includes('Late-game scaling') && (b.role === 'Attacker' || b.role === 'All-Rounder');
  const aIsPeelSupport = aArch.has('peel-tank') || aArch.has('enchanter-heal') || aArch.has('enchanter-shield');
  const bIsPeelSupport = bArch.has('peel-tank') || bArch.has('enchanter-heal') || bArch.has('enchanter-shield');

  if (aIsPeelSupport && (bIsLateCarry || bArch.has('hypercarry') || bArch.has('auto-attacker'))) {
    push({ score: 1.7, reason: `Kombo Lane 2v2: Peel (${a.displayName}) + Carry (${b.displayName})` });
  }
  if (bIsPeelSupport && (aIsLateCarry || aArch.has('hypercarry') || aArch.has('auto-attacker'))) {
    push({ score: 1.7, reason: `Kombo Lane 2v2: Peel (${b.displayName}) + Carry (${a.displayName})` });
  }

  const aIsEarlyBully = a.traits.includes('Early-game pressure') && a.role !== 'Defender' && a.role !== 'Supporter';
  const bIsEarlyBully = b.traits.includes('Early-game pressure') && b.role !== 'Defender' && b.role !== 'Supporter';
  const aIsLaneUtility = LANE_EXP_SHARE_SLUGS.has(a.slug);
  const bIsLaneUtility = LANE_EXP_SHARE_SLUGS.has(b.slug);

  if (aIsLaneUtility && bIsEarlyBully) {
    push({ score: 1.5, reason: `Kombo Lane 2v2 Early: ${a.displayName} + ${b.displayName}` });
  }
  if (bIsLaneUtility && aIsEarlyBully) {
    push({ score: 1.5, reason: `Kombo Lane 2v2 Early: ${b.displayName} + ${a.displayName}` });
  }

  if (aArch.has('bruiser') && bArch.has('bruiser') && a.role === 'All-Rounder' && b.role === 'All-Rounder') {
    push({ score: 1.2, reason: `Sinergi Brawl Frontline: ${a.displayName} + ${b.displayName}` });
  }

  const checkBigUniteCombo = (setup: PokemonData, dmg: PokemonData) => {
    if (!BIG_UNITE_SETUP_SLUGS.has(setup.slug) || !BIG_UNITE_DAMAGE_SLUGS.has(dmg.slug)) return null;
    return {
      score: 1.8,
      reason: `Kombo Big Unite 5v5: ${setup.displayName} + ${dmg.displayName}`,
    };
  };
  push(checkBigUniteCombo(a, b));
  push(checkBigUniteCombo(b, a));

  if (matches.length === 0) return null;
  matches.sort((x, y) => y.score - x.score);
  return matches[0];
}

export function detectTeamSynergies(
  team: PokemonData[],
  setupsBySlug?: Record<string, PickSetup | undefined>,
  overrides?: PokemonOverridesMap | null
): SynergyMatch[] {
  const matches: SynergyMatch[] = [];
  for (let i = 0; i < team.length; i++) {
    for (let j = i + 1; j < team.length; j++) {
      const a = team[i];
      const b = team[j];
      const res = evaluatePairSynergy(a, b, setupsBySlug?.[a.slug], setupsBySlug?.[b.slug], overrides);
      if (res) {
        matches.push({
          fromSlug: a.slug,
          toSlug: b.slug,
          score: res.score,
          reason: res.reason,
        });
      }
    }
  }
  matches.sort((x, y) => y.score - x.score);
  return matches.slice(0, 6);
}
