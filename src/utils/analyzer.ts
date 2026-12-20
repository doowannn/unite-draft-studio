import { ALL_TRAITS, POKEMON_BY_SLUG, POKEMON_LIST } from '../data/pokemonCatalog';
import {
  applyPokemonOverride,
  ASSASSIN_SLUGS,
  BIG_UNITE_SLUGS,
  BLIND_SAFE_SLUGS,
  CORE_PICKOFF_SLUGS,
  CORE_POKE_KITE_SLUGS,
  COUNTER_PRONE_CARRY_SLUGS,
  detectTeamSynergies,
  ELITE_OBJECTIVE_RIP_SLUGS,
  ELITE_POKE_KITE_SLUGS,
  evaluateHeroMatchup,
  evaluatePairSynergy,
  FRONTLINE_LANE_BRUISER_SLUGS,
  getEffectiveArchetypes,
  getEffectiveMoves,
  getTeamPickConflicts,
  HARD_DIVE_SLUGS,
  isTeamHealer,
  NON_HEALER_SUPPORT_SLUGS,
  OBJECTIVE_RIP_SLUGS,
  PEEL_PROTECTOR_SLUGS,
  PICKOFF_CATCH_SLUGS,
  resolveEffectivePokemon,
  TARGET_LOCK_ANTI_ASSASSIN_SLUGS,
  UTILITY_SUPPORT_FLEX_SLUGS,
  type SynergyMatch,
} from '../data/synergies';
import type { PickSetup } from '../types/draft';
import type {
  PokemonData,
  PokemonOverridesMap,
  PokemonRole,
  PokemonStats,
  PokemonTrait,
  RouteName,
} from '../types/pokemon';
import type { RivalTeam } from '../types/rival';
import { TIER_META, TIER_ORDER, type CustomTierList, type TierRank } from '../types/tierlist';

export interface RouteAssignment {
  'Upper Route': PokemonData[];
  Jungle: PokemonData[];
  'Lower Route': PokemonData[];
}

export interface TraitSummary {
  key: PokemonTrait;
  label: string;
  desc: string;
  count: number;
  strongCount: number;
}

export interface WeaknessItem {
  title: string;
  explanation: string;
  suggestion: string;
}

export interface ScoreBreakdown {
  meta: number;     // 0 - 40
  comp: number;     // 0 - 30
  stats: number;    // 0 - 20
  synergy: number;  // 0 - 10
  penalty: number;  // deducted for role over-stacking
}

export interface ItemAuditSuggestion {
  item: string;
  reason: string;
  severity: 'must' | 'recommended';
  status?: 'missing' | 'equipped' | 'conflict';
  equippedOn?: string[];
}

export interface LaneMatchupSummary {
  route: RouteName;
  leftHeroes: PokemonData[];
  rightHeroes: PokemonData[];
  advantage: 'left' | 'right' | 'even';
  edgeLabel: string;
  detail: string;
}

export interface EnemyRolePrediction {
  playerSlot: number;
  ign: string;
  role: string;
  candidates: { slug: string; tier: 'mustBan' | 'primary' | 'comfort' }[];
}

export interface TeamAnalysis {
  pokemon: PokemonData[];
  overallScore: number;
  scoreBreakdown: ScoreBreakdown;
  ratingLabel: string;
  stats: PokemonStats;
  routes: RouteAssignment;
  roleCounts: Record<PokemonRole, number>;
  meleeCount: number;
  rangedCount: number;
  physicalCount: number;
  specialCount: number;
  traits: TraitSummary[];
  strengths: string[];
  weaknesses: WeaknessItem[];
  missingElements: string[];
  activeSynergies: SynergyMatch[];
  hasTeamHealer: boolean;
}

export interface MatchupInsight {
  title: string;
  detail: string;
  recommendedTraits: PokemonTrait[];
  severity: 'info' | 'warning';
}

export interface WinConditionItem {
  key:
    | 'kiting'
    | 'hard-engage'
    | 'brawl-sustain'
    | 'dive-pickoff'
    | 'pick-off'
    | 'big-unite'
    | 'rip-objective'
    | 'flip-secure'
    | 'protect-carry'
    | 'early-snowball';
  title: string;
  plan: string;
  isMatchupEdge: boolean;
}

export interface HelperRecommendation {
  pokemon: PokemonData;
  score: number;
  reasons: string[];
  tags: (
    | 'my-pool'
    | 'deny'
    | 'target-ban'
    | 'comp-gap'
    | 'counter'
    | 'hard-counter'
    | 'tier-meta'
    | 'synergy'
    | 'blind-safe'
    | 'flex-3lane'
    | 'slot-fill'
  )[];
  customTier?: TierRank;
  slotHint?: string;
}

export interface DraftPickPhaseInfo {
  phase: 'early' | 'mid' | 'last';
  phaseLabel: string;
  jungleFilled: boolean;
  topCarryFilled: boolean;
  botCarryFilled: boolean;
  upperSupportFilled: boolean;
  lowerTankFilled: boolean;
  frontlineFilled: boolean;
  openSlots: string[];
}

export interface BanStrategyGuidance {
  mode:
    | 'full-deny'
    | 'leave-two-open'
    | 'trade-splus'
    | 'first-pick-secure'
    | 'first-pick-trim-splus'
    | 'normal';
  headline: string;
  detail: string;
  warning?: string;
  openSPlusSlugs: string[];
}

// Dedicated / primary Junglers (Speedsters + dedicated Jungle carries)
const DEDICATED_JUNGLER_SLUGS = new Set([
  'mimikyu', 'urshifu', 'scyther', 'greninja', 'cinderace', 'dragapult', 'glaceon', 'ceruledge',
  'leafeon', 'zoroark', 'dodrio', 'absol', 'gengar', 'talonflame',
  'zeraora', 'meowscarada', 'darkrai', 'rapidash', 'meowth', 'jolteon', 'morpeko',
]);

// Jungle-flex carries (play Jungle cleanly if no dedicated Speedster/Jungler is picked)
const JUNGLE_FLEX_ALLROUNDER_SLUGS = new Set([
  'zacian', 'blaziken', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
  'dragonite', 'tyranitar', 'garchomp', 'gyarados', 'mega-gyarados',
  'mewtwox', 'moltres', 'palkia', 'pawmot', 'quaquaval', 'flareon',
]);

const JUNGLE_FLEX_ATTACKER_SLUGS = new Set([
  'gardevoir', 'delphox', 'chandelure', 'mewtwoy',
  'decidueye', 'miraidon', 'inteleon', 'raichu', 'duraludon', 'latios',
  'zapdos', 'reshiram', 'yveltal', 'venusaur', 'typhlosion', 'toxtricity',
]);

// High-priority scaling Jungle mages/ADCs that edge out All-Rounder flex when 2+ Attackers are drafted
const HIGH_JUNGLE_ATTACKER_SLUGS = new Set([
  'gardevoir', 'delphox', 'chandelure', 'mewtwoy', 'decidueye', 'inteleon', 'miraidon', 'latios',
]);

// Early-lane Attackers capable of flexing Upper Route cleanly
const TOP_FLEX_ATTACKER_SLUGS = new Set([
  'mew', 'pikachu', 'espeon', 'ninetales', 'cramorant', 'sylveon', 'armarouge',
]);

// Carries that strongly prefer Upper Route (Top Lane: stackers, melee brawlers, skirmishers)
const TOP_PREF_CARRY_SLUGS = new Set([
  'zacian', 'lucario', 'mega-lucario', 'tsareena', 'buzzwole', 'blaziken',
  'machamp', 'azumarill', 'scizor', 'dhelmise', 'aegislash', 'gyarados', 'mega-gyarados',
  'falinks', 'tinkaton', 'metagross', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
  'garchomp', 'tyranitar', 'dragonite', 'ceruledge', 'sirfetchd', 'pawmot', 'quaquaval',
  'feraligatr', 'empoleon', 'solgaleo', 'mewtwox', 'urshifu', 'mimikyu',
  'sylveon', 'armarouge', 'dodrio', 'flareon', 'moltres',
]);

export function assignRoutes(
  team: PokemonData[],
  setupsBySlug?: Record<string, PickSetup | undefined>
): RouteAssignment {
  const result: RouteAssignment = {
    'Upper Route': [],
    Jungle: [],
    'Lower Route': [],
  };
  if (team.length === 0) return result;

  const isSupportOrTankSlot = (p: PokemonData) =>
    p.role === 'Defender' || p.role === 'Supporter' || UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);

  // Phase 0: honor explicit per-pick manual route pins (PickSetup.routeOverride) first!
  const remaining: PokemonData[] = [];
  for (const p of team) {
    const pinned = setupsBySlug?.[p.slug]?.routeOverride;
    if (pinned === 'Upper Route' || pinned === 'Jungle' || pinned === 'Lower Route') {
      result[pinned].push(p);
    } else {
      remaining.push(p);
    }
  }
  if (remaining.length === 0) return result;

  // Determine sole Bot Attacker using full team (including pinned lane Attackers):
  // If the team has ONLY 1 Bot-viable Attacker and at least 1 other non-utility carry (All-Rounder / Speedster),
  // keep that sole Attacker anchored in Lower Route instead of pulling it into Jungle.
  const botViableAttackers = team.filter(
    (p) => p.role === 'Attacker' && p.routes.includes('Lower Route')
  );
  const nonUtilityAllRounders = team.filter(
    (p) => p.role === 'All-Rounder' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  );
  const hasJungleMeleeCarry =
    team.some(
      (p) =>
        (p.role === 'Speedster' && p.routes.includes('Jungle')) ||
        (p.role === 'All-Rounder' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug))
    ) || nonUtilityAllRounders.length >= 2;
  const botAlreadyHasAttacker = result['Lower Route'].some((p) => p.role === 'Attacker');
  const soleBotAttackerSlug =
    !botAlreadyHasAttacker && botViableAttackers.length === 1 && hasJungleMeleeCarry
      ? botViableAttackers[0].slug
      : null;

  // Phase 1: Assign Jungle only if unpinned AND there is a genuinely eligible hero
  // (never dump a Support/Tank or non-Jungle lane hero into Jungle on partial 1-4 pick drafts!)
  if (result.Jungle.length === 0) {
    const isPureJungle = (p: PokemonData) => p.routes.length === 1 && p.routes[0] === 'Jungle';
    const jungleEligible = remaining.filter((p) => {
      if (isPureJungle(p)) return true;
      if (isSupportOrTankSlot(p)) return false;
      return p.routes.includes('Jungle');
    });

    const fallbackCarries =
      jungleEligible.length === 0 && team.length >= 5
        ? remaining.filter((p) => !isSupportOrTankSlot(p))
        : [];
    const junglePool = jungleEligible.length > 0 ? jungleEligible : fallbackCarries;

    if (junglePool.length > 0) {
      const jungleScore = (p: PokemonData) => {
        let s = 0;
        const pureJgl = isPureJungle(p);
        const hasJgl = p.routes.includes('Jungle');

        if (isSupportOrTankSlot(p)) {
          s -= 200;
        } else if (pureJgl) {
          s += 300;
        } else if (hasJgl) {
          s += 150;
        }

        if (!isSupportOrTankSlot(p)) {
          if (p.role === 'Speedster') {
            s += 44;
          } else if (DEDICATED_JUNGLER_SLUGS.has(p.slug)) {
            s += 38;
          } else if (HIGH_JUNGLE_ATTACKER_SLUGS.has(p.slug) && hasJgl) {
            s += 28;
          } else if (JUNGLE_FLEX_ALLROUNDER_SLUGS.has(p.slug)) {
            s += hasJgl ? 22 : 14;
          } else if (JUNGLE_FLEX_ATTACKER_SLUGS.has(p.slug) && hasJgl) {
            s += 18;
          } else if (p.role === 'Attacker' || p.role === 'All-Rounder') {
            s += 10;
          }
        }

        // Strongly anchor sole Bot Attacker in Lower Route unless user explicitly set Jungle-only
        if (soleBotAttackerSlug === p.slug && !pureJgl) {
          s -= 200;
        }

        return s + p.stats.mobility * 0.12 + p.stats.attack * 0.12;
      };

      junglePool.sort((a, b) => {
        const diff = jungleScore(b) - jungleScore(a);
        return diff !== 0 ? diff : a.slug.localeCompare(b.slug);
      });
      const chosen = junglePool[0];
      // Do not dump a sole non-pure-Jungle Bot Attacker into Jungle on partial drafts
      const blockSoleBotPartial =
        team.length < 5 && soleBotAttackerSlug === chosen.slug && !isPureJungle(chosen);
      if (!blockSoleBotPartial) {
        result.Jungle.push(chosen);
        const remIdx = remaining.findIndex((x) => x.slug === chosen.slug);
        if (remIdx >= 0) remaining.splice(remIdx, 1);
      }
    }
  }

  const tanksAndSupps = remaining.filter(isSupportOrTankSlot);
  const carries = remaining.filter((p) => !isSupportOrTankSlot(p));

  const placeIntoLane = (p: PokemonData, preferredLane?: 'Upper Route' | 'Lower Route') => {
    const prefersTop = p.routes.includes('Upper Route') && !p.routes.includes('Lower Route');
    const prefersBot = p.routes.includes('Lower Route') && !p.routes.includes('Upper Route');
    const targetLane = prefersTop ? 'Upper Route' : prefersBot ? 'Lower Route' : preferredLane;

    if (targetLane === 'Upper Route' && result['Upper Route'].length < 2) {
      result['Upper Route'].push(p);
    } else if (targetLane === 'Lower Route' && result['Lower Route'].length < 2) {
      result['Lower Route'].push(p);
    } else if (result['Upper Route'].length <= result['Lower Route'].length && result['Upper Route'].length < 2) {
      result['Upper Route'].push(p);
    } else if (result['Lower Route'].length < 2) {
      result['Lower Route'].push(p);
    } else {
      result['Upper Route'].push(p);
    }
  };

  // Phase 2: Prioritize explicit single-lane overrides first, then Supporter / Utility Flex (Suicune) -> Upper Route & Defender -> Lower Route
  const orderedSupportFrontline = [...tanksAndSupps].sort((a, b) => {
    const aSingle = a.routes.includes('Upper Route') !== a.routes.includes('Lower Route') ? 0 : 1;
    const bSingle = b.routes.includes('Upper Route') !== b.routes.includes('Lower Route') ? 0 : 1;
    if (aSingle !== bSingle) return aSingle - bSingle;
    const aIsSuppLike = a.role === 'Supporter' || UTILITY_SUPPORT_FLEX_SLUGS.has(a.slug);
    const bIsSuppLike = b.role === 'Supporter' || UTILITY_SUPPORT_FLEX_SLUGS.has(b.slug);
    if (aIsSuppLike === bIsSuppLike) {
      if (a.role === b.role) return a.slug.localeCompare(b.slug);
      return a.role === 'Supporter' ? -1 : 1;
    }
    return aIsSuppLike ? -1 : 1;
  });

  for (const p of orderedSupportFrontline) {
    const onlyTop = p.routes.includes('Upper Route') && !p.routes.includes('Lower Route');
    const onlyBot = p.routes.includes('Lower Route') && !p.routes.includes('Upper Route');
    const isSuppLike = p.role === 'Supporter' || UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);
    const preferred: 'Upper Route' | 'Lower Route' = onlyTop
      ? 'Upper Route'
      : onlyBot
      ? 'Lower Route'
      : isSuppLike
      ? 'Upper Route'
      : 'Lower Route';
    const fallback: 'Upper Route' | 'Lower Route' =
      preferred === 'Upper Route' ? 'Lower Route' : 'Upper Route';

    const prefHasTankOrSupp = result[preferred].some(isSupportOrTankSlot);
    const fallHasTankOrSupp = result[fallback].some(isSupportOrTankSlot);

    if (!prefHasTankOrSupp && result[preferred].length < 2) {
      result[preferred].push(p);
    } else if (!fallHasTankOrSupp && result[fallback].length < 2) {
      result[fallback].push(p);
    } else {
      placeIntoLane(p, preferred);
    }
  }

  // Phase 3: Frontline Bruiser Bottom Anchor (e.g. Tsareena + Early Attacker when team runs 1 Support, 0 Defender)
  // Trigger at 2+ lane carries so partial 4-pick drafts don't jump Tsareena across lanes when Pick 5 locks in!
  if (result['Lower Route'].length === 0 && result['Upper Route'].length === 1 && carries.length >= 2) {
    const hasLaneAttacker = carries.some((c) => c.role === 'Attacker');
    const botFrontCandidates = carries.filter(
      (c) =>
        FRONTLINE_LANE_BRUISER_SLUGS.has(c.slug) &&
        !(c.routes.includes('Upper Route') && !c.routes.includes('Lower Route'))
    );
    if (hasLaneAttacker && botFrontCandidates.length > 0) {
      botFrontCandidates.sort((a, b) => {
        const rank = (x: PokemonData) =>
          (x.slug === 'tsareena' ? 10 : 0) + (x.traits.includes('Early-game pressure') ? -2 : 2);
        const diff = rank(b) - rank(a);
        return diff !== 0 ? diff : a.slug.localeCompare(b.slug);
      });
      const botAnchor = botFrontCandidates[0];
      result['Lower Route'].push(botAnchor);
      const idx = carries.findIndex((c) => c.slug === botAnchor.slug);
      if (idx >= 0) carries.splice(idx, 1);
    }
  }

  // Phase 4: Carry Lane Affinity with deterministic tie-breaking (no pick-order flip!)
  const carryTopAffinity = (p: PokemonData): number => {
    const onlyTop = p.routes.includes('Upper Route') && !p.routes.includes('Lower Route');
    const onlyBot = p.routes.includes('Lower Route') && !p.routes.includes('Upper Route');
    if (onlyTop) return 100;
    if (onlyBot) return -100;

    let score = 0;
    if (TOP_PREF_CARRY_SLUGS.has(p.slug) || p.role === 'All-Rounder') score += 30;
    if (p.role === 'Attacker' && !TOP_PREF_CARRY_SLUGS.has(p.slug)) score -= 30;
    if (p.range === 'Melee') score += 12;
    else score -= 10;
    if (p.traits.includes('Early-game pressure')) score += 8;
    if (p.traits.includes('Late-game scaling')) score -= 10;
    return score;
  };

  const sortedCarries = [...carries].sort((a, b) => {
    const diff = Math.abs(carryTopAffinity(b)) - Math.abs(carryTopAffinity(a));
    if (diff !== 0) return diff;
    const rawDiff = carryTopAffinity(b) - carryTopAffinity(a);
    if (rawDiff !== 0) return rawDiff;
    return a.slug.localeCompare(b.slug);
  });
  for (const p of sortedCarries) {
    const aff = carryTopAffinity(p);
    const preferred: 'Upper Route' | 'Lower Route' = aff >= 0 ? 'Upper Route' : 'Lower Route';
    placeIntoLane(p, preferred);
  }

  return result;
}

export function analyzeTeam(
  slugs: (string | null)[],
  options?: {
    overrides?: PokemonOverridesMap | null;
    setupsBySlug?: Record<string, PickSetup | undefined>;
    tierList?: CustomTierList | null;
  }
): TeamAnalysis {
  const pokemon = slugs
    .filter((s): s is string => Boolean(s))
    .map((s) => POKEMON_BY_SLUG[s])
    .filter((p): p is PokemonData => Boolean(p))
    .map((p) => resolveEffectivePokemon(p, options?.setupsBySlug?.[p.slug], options?.overrides));

  const roleCounts: Record<PokemonRole, number> = {
    Attacker: 0,
    'All-Rounder': 0,
    Defender: 0,
    Speedster: 0,
    Supporter: 0,
  };

  let meleeCount = 0;
  let rangedCount = 0;
  let physicalCount = 0;
  let specialCount = 0;

  const statSum: PokemonStats = {
    attack: 0,
    durability: 0,
    cc: 0,
    mobility: 0,
    objectives: 0,
    teamfight: 0,
  };

  const traitCounts: Record<string, number> = {};
  const strongCounts: Record<string, number> = {};

  for (const p of pokemon) {
    roleCounts[p.role]++;
    if (p.range === 'Melee') meleeCount++;
    else rangedCount++;
    if (p.damageType === 'Physical') physicalCount++;
    else specialCount++;

    statSum.attack += p.stats.attack;
    statSum.durability += p.stats.durability;
    statSum.cc += p.stats.cc;
    statSum.mobility += p.stats.mobility;
    statSum.objectives += p.stats.objectives;
    statSum.teamfight += p.stats.teamfight;

    for (const t of p.traits) traitCounts[t] = (traitCounts[t] || 0) + 1;
    for (const st of p.strongTraits) strongCounts[st] = (strongCounts[st] || 0) + 1;
  }

  const n = Math.max(1, pokemon.length);
  const stats: PokemonStats = pokemon.length
    ? {
        attack: Math.round(statSum.attack / n),
        durability: Math.round(statSum.durability / n),
        cc: Math.round(statSum.cc / n),
        mobility: Math.round(statSum.mobility / n),
        objectives: Math.round(statSum.objectives / n),
        teamfight: Math.round(statSum.teamfight / n),
      }
    : { attack: 0, durability: 0, cc: 0, mobility: 0, objectives: 0, teamfight: 0 };

  const traits: TraitSummary[] = ALL_TRAITS.map((t) => ({
    key: t.key,
    label: t.label,
    desc: t.desc,
    count: traitCounts[t.key] || 0,
    strongCount: strongCounts[t.key] || 0,
  }));

  const strengths: string[] = [];
  const weaknesses: WeaknessItem[] = [];
  const missingElements: string[] = [];

  if (pokemon.length > 0) {
    const frontline = traitCounts['Frontline durability'] || 0;
    const initiation = traitCounts['Teamfight initiation'] || 0;
    const peel = traitCounts['Ally protection'] || 0;
    const secure = traitCounts['Objective Secure'] || 0;
    const strongSecure = strongCounts['Objective Secure'] || 0;
    const effectiveSecure = secure + strongSecure;
    const ccCount = traitCounts['Hindrance'] || 0;
    const strongCCCount = strongCounts['Hindrance'] || 0;
    const effectiveCC = ccCount + strongCCCount;
    const recovery = (traitCounts['Recovery'] || 0) + (traitCounts['Shield'] || 0);
    const burst = traitCounts['Burst damage'] || 0;
    const earlyCount = traitCounts['Early-game pressure'] || 0;
    const lateCount = traitCounts['Late-game scaling'] || 0;

    const corePokeHeroes = pokemon.filter((p) => CORE_POKE_KITE_SLUGS.has(p.slug));
    const corePickoffHeroes = pokemon.filter((p) => CORE_PICKOFF_SLUGS.has(p.slug));
    const bigUniteHeroes = pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug));

    const strengthItems: { priority: number; text: string }[] = [];
    if (bigUniteHeroes.length >= 3) {
      strengthItems.push({
        priority: 100,
        text: `Kuat war 5v5 Rayquaza (${bigUniteHeroes.length} Big Unite)`,
      });
    }
    if (corePokeHeroes.length >= 2) {
      strengthItems.push({
        priority: 92,
        text: `Poke & kiting jarak jauh kuat (${corePokeHeroes.slice(0, 2).map((p) => p.displayName).join('/')})`,
      });
    }
    if (corePickoffHeroes.length >= 2) {
      strengthItems.push({
        priority: 90,
        text: `Pick-off / culik target sangat berbahaya (${corePickoffHeroes.slice(0, 2).map((p) => p.displayName).join('/')})`,
      });
    }
    if (frontline >= 1) {
      strengthItems.push({ priority: 84, text: 'Frontline & cek bush aman' });
    }
    if (initiation >= 2) {
      strengthItems.push({ priority: 80, text: 'Inisiasi engage war kuat' });
    }
    if (peel >= 1 && recovery >= 1) {
      strengthItems.push({ priority: 78, text: 'Peel & sustain carry terjaga' });
    }
    if (secure >= 1) {
      strengthItems.push({ priority: 76, text: 'Last-hit objektif kuat (Regi & Rayquaza)' });
    }
    if (earlyCount >= 2 && lateCount >= 1 && pokemon.length >= 4) {
      strengthItems.push({ priority: 79, text: 'Tempo Early–Late seimbang' });
    }
    if (roleCounts.Defender === 2 && roleCounts.Supporter === 0) {
      strengthItems.push({ priority: 74, text: 'Double Defender kuat kontrol area' });
    }
    const damageCarriesForStrength = pokemon.filter(
      (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
    );
    const carryPhysForStrength = damageCarriesForStrength.filter((p) => p.damageType === 'Physical').length;
    const carrySpecForStrength = damageCarriesForStrength.filter((p) => p.damageType === 'Special').length;
    if (
      damageCarriesForStrength.length >= 2 &&
      carryPhysForStrength >= 1 &&
      carrySpecForStrength >= 1 &&
      pokemon.length >= 4
    ) {
      strengthItems.push({ priority: 75, text: 'Mix Physical & Special carry seimbang' });
    }
    if (meleeCount >= 2 && rangedCount >= 1 && pokemon.length >= 4) {
      strengthItems.push({ priority: 70, text: 'Jarak Melee & Ranged proporsional' });
    }
    strengthItems.sort((a, b) => b.priority - a.priority);
    for (const s of strengthItems.slice(0, 4)) {
      strengths.push(s.text);
    }

    // Detailed Weaknesses with Explanation & Actionable Suggestion
    if (frontline === 0) {
      weaknesses.push({
        title: 'Tidak ada Frontline',
        explanation:
          'Tanpa badan depan yang tebal, tim kesulitan cek bush di sekitar Rayquaza 2:00 dan backline sangat mudah ditembus diver atau burst lawan.',
        suggestion:
          'Tambahkan Frontline seperti Defender (Umbreon, Slowbro, Ho-Oh), tanky Supporter (Wigglytuff, Mr. Mime), atau Bruiser tebal (Tsareena, Dhelmise, Machamp, Blaziken).',
      });
      missingElements.push('Frontline durability');
    }
    if (effectiveCC === 0 || (pokemon.length >= 4 && effectiveCC < 2 && stats.cc < 62)) {
      weaknesses.push({
        title: 'Minim CC (Hindrance)',
        explanation:
          'Kurangnya efek stun/shove/bind membuat Speedster atau carry mobile lawan bebas keluar-masuk teamfight tanpa hukuman.',
        suggestion:
          'Ambil Pokémon dengan CC pasti atau area (Slowbro, Umbreon Mean Look, Pikachu Volt Tackle, Blastoise, atau Wigglytuff).',
      });
      missingElements.push('CC (Hindrance)');
    }
    if (initiation === 0) {
      weaknesses.push({
        title: 'Kurang Inisiator Teamfight',
        explanation:
          'Tim akan pasif menunggu lawan membuka war. Saat tertinggal skor di menit 2:00, sulit memaksa teamfight yang menguntungkan.',
        suggestion:
          'Lengkapi dengan engage kuat (Blastoise, Snorlax, Ho-Oh, Buzzwole, atau Mimikyu) agar bisa mengatur tempo war.',
      });
      missingElements.push('Teamfight initiation');
    }
    if (effectiveSecure === 0) {
      weaknesses.push({
        title: 'Objective Secure Lemah',
        explanation:
          'Minimnya skill burst last-hit membuat tim rawan kalah flip/steal pada Regi Bottom menit 7:00 maupun Rayquaza.',
        suggestion:
          'Pastikan ada minimal 1–2 finisher objektif besar (Blaziken, Dragonite Hyper Beam, Zacian, Inteleon, Venusaur Solar Beam, atau Leafeon).',
      });
      missingElements.push('Objective Secure');
    }
    if (burst === 0) {
      weaknesses.push({
        title: 'Burst Damage Rendah',
        explanation:
          'Sulit menjatuhkan carry prioritas lawan dengan cepat sehingga tim lawan punya waktu penuh untuk heal dan reset posisi.',
        suggestion:
          'Tambahkan Speedster atau Attacker burst untuk mengancam backline lawan dan memaksa Eject Button mereka keluar.',
      });
      missingElements.push('Burst damage');
    }
    const utilitySupportFlexCount = pokemon.filter((p) => UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)).length;
    const effectiveSupportCount = roleCounts.Supporter + utilitySupportFlexCount;
    const hasTeamHealerInComp = pokemon.some((p) =>
      isTeamHealer(p, options?.setupsBySlug?.[p.slug], options?.overrides)
    );

    if (recovery === 0 && effectiveSupportCount === 0 && roleCounts.Defender < 2) {
      weaknesses.push({
        title: 'Tanpa Supporter / Sustain Tim',
        explanation:
          'Dalam war berkepanjangan atau duel poke sebelum Rayquaza, HP tim cepat terkikis tanpa heal/shield maupun Exp. Share.',
        suggestion:
          'Sertakan Supporter (Eldegoss, Blissey, Clefable, Hoopa, Psyduck) atau Utility Stun seperti Suicune untuk menjaga tempo dan kontrol teamfight.',
      });
      missingElements.push('Recovery / Ally protection');
    } else if (pokemon.length >= 4 && !hasTeamHealerInComp) {
      weaknesses.push({
        title: 'Tanpa Healer Tim (Rentan Kena Poke)',
        explanation:
          'Komposisi tidak membawa Supporter Healer (Blissey/Eldegoss/Clefable/Hoopa) maupun Tank Healer (seperti Umbreon Wish / Vaporeon Aqua Ring). Jika berlama-lama di depan pit, HP tim mudah tergerus oleh hero poke lawan.',
        suggestion:
          'Mainkan tempo tabrak / war cepat (paksa hard engage atau pick-off duluan sebelum HP dicicil habis), atau sisipkan Healer / Umbreon Wish.',
      });
      missingElements.push('Team Healer');
    }
    if (pokemon.length >= 4 && ((lateCount >= 3 && earlyCount <= 1) || lateCount >= 4)) {
      weaknesses.push({
        title: 'Terlalu Berat di Late Game (Minim Early Pressure)',
        explanation:
          'Terlalu banyak hero scaling tanpa cukup early bully membuat tim rawan di-invade, kalah farm awal, dan kehilangan Regi pertama menit 7:00.',
        suggestion:
          'Sisipkan minimal 2 hero Early-game pressure (Mew, Mewtwo Y, Pikachu, Zacian, Leafeon, atau Snorlax) untuk menjaga tempo awal.',
      });
    }
    if (pokemon.length >= 4 && rangedCount === 0) {
      weaknesses.push({
        title: 'Full Melee (Tanpa Ranged)',
        explanation:
          'Semua anggota harus maju dekat untuk memberi damage, sehingga sangat rentan di-kite, terkena poke area, dan sulit clear wave/push goal.',
        suggestion:
          'Sisipkan minimal 1 Ranged Attacker/Supporter untuk memberi tekanan jarak jauh dan membuka ruang engage.',
      });
      missingElements.push('Ranged Poke');
    }
    if (pokemon.length >= 4 && meleeCount === 0) {
      weaknesses.push({
        title: 'Full Ranged (Tanpa Melee)',
        explanation:
          'Tidak ada hero jarak dekat untuk menahan garis depan atau masuk ke pit Rayquaza; mudah hancur jika lawan melakukan hard engage.',
        suggestion:
          'Ganti salah satu pick dengan Defender atau All-Rounder melee sebagai jangkar frontline.',
      });
      missingElements.push('Frontline durability');
    }
    // Evaluate Physical/Special split over actual damage carries (Tanks/Supports/Suicune contribute minimal DPS)
    const carryGroup = pokemon.filter(
      (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
    );
    const dmgCheckPool = carryGroup.length >= 2 ? carryGroup : pokemon;
    const poolPhys = dmgCheckPool.filter((p) => p.damageType === 'Physical').length;
    const poolSpec = dmgCheckPool.filter((p) => p.damageType === 'Special').length;
    if (pokemon.length >= 4 && (poolPhys === 0 || poolSpec === 0)) {
      const onlyType = poolPhys > 0 ? 'Physical' : 'Special';
      weaknesses.push({
        title: `Damage Carry 100% ${onlyType}`,
        explanation: `Seluruh damage carry tim bertipe ${onlyType}, memudahkan tank lawan mengoptimalkan defensif (seperti ${
          onlyType === 'Special' ? 'Assault Vest / Sp.Def' : 'Defense / Rocky Helmet'
        }) untuk meredam output tim.`,
        suggestion: `Seimbangkan minimal 1 damage carry bertipe ${
          onlyType === 'Special' ? 'Physical' : 'Special'
        } agar damage tim tetap sulit ditahan.`,
      });
    }

    if (pokemon.length >= 4 && bigUniteHeroes.length === 0) {
      weaknesses.push({
        title: 'Minim Big Unite untuk War Rayquaza (0 Big Unite)',
        explanation:
          'Tim belum memiliki Unite Move besar penentu teamfight 5v5 (AoE CC, shutdown, atau revive), sehingga rawan kalah adu war langsung di menit 2:00 melawan tim yang menyimpan banyak Big Unite.',
        suggestion:
          'Sisipkan minimal 1–2 hero Big Unite (Blastoise, Umbreon, Slowbro, Hoopa, Blissey, Suicune, Psyduck, Espeon, Ceruledge, atau Ho-Oh) atau paksa main pick-off sebelum war 5v5.',
      });
      missingElements.push('Big Unite');
    }

    // Role Over-stacking & Carry Deficit Checks (Suicune counts as Defender/Support Utility, NOT Carry!)
    const carryCount =
      roleCounts.Attacker +
      roleCounts.Speedster +
      roleCounts['All-Rounder'] -
      utilitySupportFlexCount;
    const squishyCarryCount = roleCounts.Attacker + roleCounts.Speedster;
    const tankSuppCount = roleCounts.Supporter + roleCounts.Defender + utilitySupportFlexCount;

    if (roleCounts.Supporter >= 3) {
      weaknesses.push({
        title: `Terlalu Banyak Supporter (${roleCounts.Supporter} Supporter)`,
        explanation:
          'Memakai 3+ Supporter membuat output damage tim sangat rendah, lambat melakukan rip Regi/Rayquaza, dan mudah kalah tempo farm di mid-to-late game.',
        suggestion:
          'Idealnya tim hanya memakai 1 Supporter (maksimal 2 untuk skenario khusus hypercarry). Ganti slot Supporter berlebih dengan Damage Carry atau Bruiser.',
      });
      missingElements.push('Burst damage');
    } else if (roleCounts.Supporter === 2) {
      weaknesses.push({
        title: 'Double Supporter (2 Supporter)',
        explanation:
          'Membawa 2 Supporter mengurangi tekanan damage dan membuat tim sangat bergantung pada 1 carry utama; jika carry tumbang, war langsung kalah.',
        suggestion:
          'Pastikan salah satu pick adalah hypercarry scaling kuat, atau ganti Supporter kedua menjadi Defender / All-Rounder.',
      });
    }

    if (roleCounts.Defender >= 3) {
      weaknesses.push({
        title: `Terlalu Banyak Defender (${roleCounts.Defender} Defender)`,
        explanation:
          'Tim terlalu pasif dengan 3+ Defender sehingga kekurangan burst damage untuk menghabisi target dan lambat mengamankan objektif.',
        suggestion:
          'Cukup bawa 1–2 Defender; ganti Defender berlebih dengan Attacker, Speedster, atau All-Rounder.',
      });
    } else if (tankSuppCount >= 3 && roleCounts.Supporter < 3 && utilitySupportFlexCount >= 1) {
      weaknesses.push({
        title: `Terlalu Banyak Tank/Support (${tankSuppCount} Slot)`,
        explanation:
          'Suicune berperan sebagai Utility Stun (setara Defender/Supporter), bukan damage carry. Membawa 3+ slot Tank/Support membuat tim kekurangan damage untuk teamfight dan RIP objektif.',
        suggestion:
          'Kombinasikan maksimal 2 slot Tank/Support (misal Suicune + Defender atau Suicune + Supporter), lalu isi 3 slot sisanya dengan Damage Carry.',
      });
      missingElements.push('Burst damage');
    } else if (tankSuppCount >= 3 && roleCounts.Supporter >= 1 && roleCounts.Defender >= 2) {
      weaknesses.push({
        title: `3 Slot Tank/Support (${roleCounts.Supporter} Supp + ${roleCounts.Defender} Def)`,
        explanation:
          'Komposisi double-tank + supporter sangat kuat menahan war, tetapi output damage & kecepatan RIP objektif terbatas sehingga sangat bergantung pada 2 carry utama.',
        suggestion:
          'Pastikan kedua carry memiliki DPS/shred tinggi (misal Hypercarry/Auto-Attacker + Jungler carry), atau ganti 1 tank dengan Bruiser.',
      });
    }

    if (pokemon.length >= 4 && carryCount < 2) {
      weaknesses.push({
        title: `Kekurangan Damage Carry (Hanya ${carryCount} Carry)`,
        explanation:
          'Tim tidak memiliki cukup sumber damage utama untuk memenangkan teamfight 5v5 maupun menghancurkan Rayquaza.',
        suggestion:
          'Minimal miliki 2–3 Damage Carry (Attacker / Speedster / All-Rounder) agar output damage tim terjaga.',
      });
    }

    if (pokemon.length >= 4 && squishyCarryCount >= 4) {
      weaknesses.push({
        title: `Terlalu Banyak Carry Squishy (${squishyCarryCount} Attacker/Speedster)`,
        explanation:
          'Komposisi terlalu tipis dan berebut sumber EXP (jungle/lane), sangat mudah diratakan oleh combo engage atau diver lawan.',
        suggestion:
          'Kurangi Attacker/Speedster dan sisipkan Defender serta Supporter Exp. Share.',
      });
    }
  }

  const hasTeamHealer = pokemon.some((p) =>
    isTeamHealer(p, options?.setupsBySlug?.[p.slug], options?.overrides)
  );
  const activeSynergies = detectTeamSynergies(pokemon, options?.setupsBySlug, options?.overrides);
  const tierLookup = buildTierLookup(options?.tierList);

  const getTierQualityPoints = (p: PokemonData): { pts: number; tier: TierRank } => {
    const custom = tierLookup.get(p.slug);
    const rawTier = String(p.tier || 'B').toUpperCase();
    const resolved: TierRank =
      custom ||
      (rawTier === 'S+'
        ? 'S+'
        : rawTier === 'S'
        ? 'S'
        : rawTier === 'A+'
        ? 'A+'
        : rawTier.startsWith('A') || rawTier === 'TBD'
        ? 'A'
        : rawTier.startsWith('B')
        ? 'B'
        : 'C');

    // Distinguish B+ (22) cleanly from B (18) when using catalog fallback tiers
    if (!custom && rawTier === 'B+') {
      return { pts: 22, tier: 'B' };
    }
    const map: Record<TierRank, number> = {
      'S+': 40,
      S: 35,
      'A+': 30,
      A: 25,
      B: 18,
      C: 10,
    };
    return { pts: map[resolved], tier: resolved };
  };

  let overallScore = 0;
  let scoreBreakdown: ScoreBreakdown = { meta: 0, comp: 0, stats: 0, synergy: 0, penalty: 0 };
  if (pokemon.length > 0) {
    // 1. Meta / Tier List Quality (0 - 40 pts)
    const tierEvaluations = pokemon.map(getTierQualityPoints);
    const metaScore =
      tierEvaluations.reduce((acc, item) => acc + item.pts, 0) / tierEvaluations.length;

    const lowTierCount = tierEvaluations.filter((t) => t.tier === 'B' || t.tier === 'C').length;
    const cTierCount = tierEvaluations.filter((t) => t.tier === 'C').length;
    if (pokemon.length >= 3 && (lowTierCount >= 3 || cTierCount >= 2)) {
      weaknesses.push({
        title: `Kualitas Meta Rendah (${lowTierCount} Pick Tier B/C)`,
        explanation:
          'Meskipun struktur role terlihat lengkap, power level individu hero Tier B/C kalah jauh saat adu stat, clear farm, dan teamfight Rayquaza melawan hero meta S+/S/A+.',
        suggestion:
          'Ganti minimal 1–2 slot carry atau tank dengan hero Tier S+/S/A+ dari Tier List Anda untuk menaikkan power spike tim.',
      });
    }

    // 2. Composition & Role Balance (0 - 30 pts) — single transparent roleStackPenalty deducted once via `penalty`!
    const utilitySupportFlexCount = pokemon.filter((p) => UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)).length;
    const carryCount =
      roleCounts.Attacker +
      roleCounts.Speedster +
      roleCounts['All-Rounder'] -
      utilitySupportFlexCount;
    const tankSuppCount = roleCounts.Supporter + roleCounts.Defender + utilitySupportFlexCount;
    const roleStackPenalty =
      (roleCounts.Supporter >= 3 ? 22 : roleCounts.Supporter === 2 ? 4 : 0) +
      (roleCounts.Defender >= 3 ? 14 : 0) +
      (tankSuppCount >= 3 && roleCounts.Supporter < 3 && roleCounts.Defender < 3
        ? utilitySupportFlexCount >= 1
          ? 14
          : 6
        : 0) +
      (pokemon.length >= 4 && carryCount < 2 ? 14 : 0) +
      (pokemon.length >= 4 && roleCounts.Attacker + roleCounts.Speedster >= 4 ? 10 : 0);

    const effectiveSupportCount = roleCounts.Supporter + utilitySupportFlexCount;
    const supportUtilityPts =
      tankSuppCount >= 3
        ? 3
        : effectiveSupportCount === 1
        ? 6
        : roleCounts.Supporter === 1 && utilitySupportFlexCount >= 1
        ? 6
        : roleCounts.Defender === 2 && effectiveSupportCount === 0
        ? 5
        : roleCounts.Supporter === 2
        ? 3
        : 0;

    const hasFrontline = (traitCounts['Frontline durability'] || 0) >= 1;
    const bigUniteCount = pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug)).length;
    const hasTacticalOnlyNoHealer =
      weaknesses.some((w) => w.title.includes('Tanpa Healer Tim')) &&
      (traitCounts['Teamfight initiation'] || 0) >= 2;
    // Double Supporter / 1 Supp + 2 Def are already accounted for in roleStackPenalty; don't double-penalize them in weaknessCount
    const doubleRoleWeaknessSkip =
      (roleCounts.Supporter === 2 ? 1 : 0) +
      (hasTacticalOnlyNoHealer ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Terlalu Banyak Supporter')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Terlalu Banyak Defender')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Terlalu Banyak Tank/Support')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('3 Slot Tank/Support')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Kekurangan Damage Carry')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Terlalu Banyak Carry Squishy')) ? 1 : 0);
    const penalizedWeaknessCount = Math.max(0, weaknesses.length - doubleRoleWeaknessSkip);
    const damageCarries = pokemon.filter(
      (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
    );
    const dmgPool = damageCarries.length >= 2 ? damageCarries : pokemon;
    const mixedDmgBalanced =
      dmgPool.some((p) => p.damageType === 'Physical') &&
      dmgPool.some((p) => p.damageType === 'Special');

    const rawCompScore =
      (hasFrontline ? 7 : 0) +
      supportUtilityPts +
      (meleeCount >= 1 && rangedCount >= 1 ? 5 : 1) +
      (mixedDmgBalanced ? 4 : 1) +
      ((traitCounts['Objective Secure'] || 0) >= 1 ? 4 : 0) +
      ((traitCounts['Teamfight initiation'] || 0) >= 1 ? 4 : 0) +
      (bigUniteCount >= 2 ? 2 : 0) -
      penalizedWeaknessCount * 3;
    const compScore = Math.max(0, Math.min(30, rawCompScore));

    // 3. 6-Stat Baseline (0 - 20 pts)
    const avgStat =
      (stats.attack + stats.durability + stats.cc + stats.mobility + stats.objectives + stats.teamfight) / 6;
    const statScore = (avgStat / 100) * 20;

    // 4. Active Synergy & Combo Bonus (0 - 10 pts)
    const topSynergySum = activeSynergies.slice(0, 3).reduce((acc, s) => acc + s.score, 0);
    const synergyScore = Math.min(10, topSynergySum * 1.35);

    // Reconcile rounded components cleanly so meta + comp + stats + synergy - penalty === overallScore (when unclamped)
    const roundedMeta = Math.round(metaScore);
    const roundedComp = Math.round(compScore);
    const roundedStats = Math.round(statScore);
    const roundedSynergy = Math.round(synergyScore);
    const penalty = Math.round(roleStackPenalty);
    const reconciledTotal = roundedMeta + roundedComp + roundedStats + roundedSynergy - penalty;
    overallScore = Math.max(20, Math.min(98, reconciledTotal));
    scoreBreakdown = {
      meta: roundedMeta,
      comp: roundedComp,
      stats: roundedStats,
      synergy: roundedSynergy,
      penalty,
    };
  }

  const ratingLabel =
    pokemon.length === 0
      ? 'Belum ada pick'
      : overallScore >= 82
      ? 'Komposisi Sangat Kuat'
      : overallScore >= 70
      ? 'Komposisi Bagus'
      : overallScore >= 58
      ? 'Cukup Seimbang'
      : 'Perlu Penyesuaian';

  return {
    pokemon,
    overallScore,
    scoreBreakdown,
    ratingLabel,
    stats,
    routes: assignRoutes(pokemon, options?.setupsBySlug),
    roleCounts,
    meleeCount,
    rangedCount,
    physicalCount,
    specialCount,
    traits,
    strengths,
    weaknesses,
    missingElements: Array.from(new Set(missingElements)),
    activeSynergies,
    hasTeamHealer,
  };
}

export function analyzeMatchupAgainst(
  enemy: TeamAnalysis,
  options?: {
    setupsBySlug?: Record<string, PickSetup | undefined>;
    overrides?: PokemonOverridesMap | null;
  }
): MatchupInsight[] {
  if (enemy.pokemon.length === 0) return [];
  const insights: MatchupInsight[] = [];
  const traitMap = Object.fromEntries(enemy.traits.map((t) => [t.key, t.count]));

  // True Dive/Assassin threat (do NOT count generic tank/support `Mobility` trait!)
  const enemyDivers = enemy.pokemon.filter(
    (p) => p.role === 'Speedster' || HARD_DIVE_SLUGS.has(p.slug) || ASSASSIN_SLUGS.has(p.slug)
  );
  const enemyHasAssassins = enemy.pokemon.some((p) => ASSASSIN_SLUGS.has(p.slug));
  if (enemyDivers.length >= 2 || (enemy.roleCounts.Speedster >= 1 && enemy.meleeCount >= 3) || enemyHasAssassins) {
    insights.push({
      title: 'Lawan Banyak Diver / Assassin Mobilitas Tinggi',
      detail:
        'Nilai lock-target (Pikachu, Machamp, Mimikyu, Morpeko, Rapidash, Mega Charizard X, Slowbro, Umbreon) & Ally protection meningkat tajam untuk menghentikan diver mereka.',
      recommendedTraits: ['Ally protection', 'Hindrance', 'Frontline durability'],
      severity: 'warning',
    });
  }

  // New Insight: Enemy Clefable Gravity (move-aware!)
  const enemyClefable = enemy.pokemon.find((p) => p.slug === 'clefable');
  if (
    enemyClefable &&
    !getEffectiveMoves(enemyClefable, options?.setupsBySlug?.clefable, options?.overrides).combined.includes(
      'follow me'
    )
  ) {
    insights.push({
      title: 'Lawan Membawa Clefable Gravity (Anti-Dash)',
      detail:
        'Gravity mematikan dash Zoroark, Dodrio, Leafeon, Scizor/Scyther, Tsareena, dan Blaziken. Gunakan carry ranged/non-dash atau Full Heal saat engage.',
      recommendedTraits: ['Ranged Poke', 'Disengage'],
      severity: 'warning',
    });
  }

  // New Insight: Enemy Blissey Safeguard (move-aware!)
  const enemyBlissey = enemy.pokemon.find((p) => p.slug === 'blissey');
  if (
    enemyBlissey &&
    getEffectiveMoves(enemyBlissey, options?.setupsBySlug?.blissey, options?.overrides).combined.includes(
      'safeguard'
    )
  ) {
    insights.push({
      title: 'Lawan Membawa Blissey Safeguard (Anti-CC)',
      detail:
        'Carry utama lawan kebal CC sesaat — jangan buang semua stun ke target ber-Safeguard; pancing Safeguard dulu atau fokus burst damage langsung.',
      recommendedTraits: ['Burst damage', 'Mobility'],
      severity: 'info',
    });
  }

  // New Insight: Enemy Target-Lock Anti-Assassin
  const enemyLockers = enemy.pokemon.filter((p) => TARGET_LOCK_ANTI_ASSASSIN_SLUGS.has(p.slug));
  if (enemyLockers.length >= 2) {
    insights.push({
      title: `Lawan Punya Multi Lock-Target (${enemyLockers.slice(0, 2).map((p) => p.displayName).join('/')})`,
      detail:
        'Hindari memilih Speedster/Assassin tipis yang rentan di-point-and-click. Prioritaskan Bruiser tebal, Poke jarak jauh, atau Cleanse/Safeguard.',
      recommendedTraits: ['Frontline durability', 'Ranged Poke', 'Sustained fighting'],
      severity: 'warning',
    });
  }

  // New Insight: Enemy Heavy Objective RIP / Shred
  const enemyEliteRip = enemy.pokemon.filter((p) => ELITE_OBJECTIVE_RIP_SLUGS.has(p.slug));
  if (enemyEliteRip.length >= 2) {
    insights.push({
      title: `Lawan Kuat RIP / Burn Objektif (${enemyEliteRip.slice(0, 2).map((p) => p.displayName).join('/')})`,
      detail:
        'Jangan tinggalkan pit Rayquaza/Regi tanpa visi bush; siapkan secure finisher kuat atau paksa fight sebelum lawan memulai burn objektif.',
      recommendedTraits: ['Objective Secure', 'Teamfight initiation'],
      severity: 'warning',
    });
  }

  if (enemy.meleeCount >= 4) {
    insights.push({
      title: 'Komposisi Lawan Dominan Melee',
      detail: 'Ranged Poke, Disengage, dan area CC sangat efektif menghukum pergerakan mereka sebelum mendekat.',
      recommendedTraits: ['Ranged Poke', 'Disengage', 'Hindrance'],
      severity: 'info',
    });
  }

  if (enemy.rangedCount >= 4) {
    insights.push({
      title: 'Komposisi Lawan Dominan Ranged / Squishy',
      detail: 'Teamfight initiation kuat, Mobility, dan Burst damage dapat langsung menembus backline mereka.',
      recommendedTraits: ['Teamfight initiation', 'Mobility', 'Burst damage'],
      severity: 'info',
    });
  }

  if ((traitMap['Hindrance'] || 0) >= 4) {
    insights.push({
      title: 'Lawan Sangat Kuat di CC (Hindrance)',
      detail: 'Pertimbangkan Full Heal, Blissey (Safeguard), atau Pokémon dengan Unstoppable / Disengage.',
      recommendedTraits: ['Ally protection', 'Disengage', 'Sustained fighting'],
      severity: 'warning',
    });
  }

  if ((traitMap['Recovery'] || 0) + (traitMap['Shield'] || 0) >= 3) {
    insights.push({
      title: 'Lawan Memiliki Sustain (Heal & Shield) Tinggi',
      detail: 'Wajib bawa Curse Bangle / Curse Incense serta Burst damage untuk memutus sustain mereka.',
      recommendedTraits: ['Burst damage', 'Hindrance'],
      severity: 'warning',
    });
  }

  if ((traitMap['Late-game scaling'] || 0) >= 3) {
    insights.push({
      title: 'Lawan Fokus Scaling Late-Game',
      detail: 'Tekan early game (invade / snowball T1 sebelum menit 5:00) dan amankan Objective Secure.',
      recommendedTraits: ['Early-game pressure', 'Objective Secure', 'Mobility', 'Burst damage'],
      severity: 'info',
    });
  }

  // New Insight: Enemy 100% Physical / 100% Special Carry Damage
  const enemyCarries = enemy.pokemon.filter(
    (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  );
  if (enemyCarries.length >= 2) {
    const enemyPhys = enemyCarries.filter((p) => p.damageType === 'Physical').length;
    const enemySpec = enemyCarries.filter((p) => p.damageType === 'Special').length;
    if (enemyPhys === 0 || enemySpec === 0) {
      const typeLabel = enemyPhys > 0 ? 'Physical' : 'Special';
      insights.push({
        title: `Damage Carry Lawan 100% ${typeLabel}`,
        detail:
          typeLabel === 'Special'
            ? 'Assault Vest pada Defender / Frontline sangat efektif meredam seluruh damage utama lawan.'
            : 'Fokus item Defense / Rocky Helmet / Resonant Guard pada frontline untuk menahan damage fisik lawan.',
        recommendedTraits: ['Frontline durability'],
        severity: 'info',
      });
    }
  }

  const enemyBigUnites = enemy.pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug));
  if (enemyBigUnites.length >= 3) {
    insights.push({
      title: `Lawan Kaya Big Unite (${enemyBigUnites.length} Big Unite)`,
      detail:
        'Tim lawan sangat kuat di war 5v5 Rayquaza. Pertimbangkan Umbreon (curi shield), Slowbro (shutdown), Blissey/Ho-Oh (counter-engage), atau pancing Unite lawan sebelum menit 2:00.',
      recommendedTraits: ['Teamfight initiation', 'Ally protection', 'Disengage'],
      severity: 'warning',
    });
  }

  if (enemy.pokemon.length >= 3 && !enemy.hasTeamHealer) {
    insights.push({
      title: 'Lawan Tanpa Healer Tim (Lemah Kena Poke)',
      detail:
        'Komposisi lawan tidak membawa Supporter Healer atau Tank Healer (seperti Umbreon Wish). Manfaatkan hero Poke/Kiting (Inteleon, Miraidon, Glaceon, Latios, Mew, Skeledirge) untuk mencicil HP mereka sebelum war & jaga jarak dari tabrakan cepat.',
      recommendedTraits: ['Ranged Poke', 'Disengage'],
      severity: 'info',
    });
  }

  // Only flag real Poke carries (do NOT let Eldegoss/Blastoise/Suicune/Psyduck trigger Poke warning!)
  const enemyCorePokes = enemy.pokemon.filter((p) => CORE_POKE_KITE_SLUGS.has(p.slug));
  const enemyAttackerPokes = enemy.pokemon.filter(
    (p) => p.role === 'Attacker' && (ELITE_POKE_KITE_SLUGS.has(p.slug) || p.traits.includes('Ranged Poke'))
  );
  if (enemyCorePokes.length >= 1 || enemyAttackerPokes.length >= 2) {
    insights.push({
      title: 'Lawan Kuat Poke & Kiting Jarak Jauh',
      detail:
        'Bawa Team Healer (Blissey/Eldegoss/Clefable/Hoopa/Umbreon Wish) agar tidak tergerus cicilan HP, atau mainkan comp Hard Engage / Dive untuk langsung menabrak cepat sebelum kena poke terus-menerus.',
      recommendedTraits: ['Recovery', 'Teamfight initiation', 'Mobility'],
      severity: 'warning',
    });
  }

  if (insights.length === 0) {
    insights.push({
      title: 'Komposisi Lawan Seimbang',
      detail: 'Fokus pada eksekusi teamfight, visi bush Rayquaza, dan sinergi combo tim sendiri.',
      recommendedTraits: ['Teamfight initiation', 'Objective Secure'],
      severity: 'info',
    });
  }

  return insights;
}

/**
 * Computes top 2 concrete Win Conditions for a drafted team (9 competitive UNITE win cons),
 * automatically incorporating head-to-head matchup edges against the opponent comp.
 */
export function computeWinConditions(
  team: TeamAnalysis,
  enemy?: TeamAnalysis | null,
  overrides?: PokemonOverridesMap | null
): WinConditionItem[] {
  if (team.pokemon.length === 0) return [];

  const getCount = (analysis: TeamAnalysis, trait: PokemonTrait) =>
    analysis.traits.find((t) => t.key === trait)?.count || 0;

  const pokeCount = getCount(team, 'Ranged Poke');
  const disengageCount = getCount(team, 'Disengage');
  const initiationCount = getCount(team, 'Teamfight initiation');
  const ccCount = getCount(team, 'Hindrance');
  const burstCount = getCount(team, 'Burst damage');
  const recoveryShieldCount = getCount(team, 'Recovery') + getCount(team, 'Shield');
  const secureCount = getCount(team, 'Objective Secure');
  const earlyCount = getCount(team, 'Early-game pressure');

  const archList = team.pokemon.map((p) => new Set(getEffectiveArchetypes(p, overrides)));
  const bruiserCount = archList.filter((a) => a.has('bruiser')).length;
  const diveCount = team.pokemon.filter(
    (p, idx) => HARD_DIVE_SLUGS.has(p.slug) || archList[idx].has('dive')
  ).length;
  const hyperOrAutoCount = archList.filter(
    (a) => a.has('hypercarry') || a.has('auto-attacker')
  ).length;
  const protectorCount = team.pokemon.filter((p) => PEEL_PROTECTOR_SLUGS.has(p.slug)).length;
  const ripHeroes = team.pokemon.filter((p) => OBJECTIVE_RIP_SLUGS.has(p.slug));
  const eliteRipHeroes = team.pokemon.filter((p) => ELITE_OBJECTIVE_RIP_SLUGS.has(p.slug));
  const secureHeroes = team.pokemon.filter((p) => p.traits.includes('Objective Secure'));
  const corePokeHeroes = team.pokemon.filter((p) => CORE_POKE_KITE_SLUGS.has(p.slug));
  const allPokeHeroes = team.pokemon.filter(
    (p) => ELITE_POKE_KITE_SLUGS.has(p.slug) || p.traits.includes('Ranged Poke')
  );
  const corePickoffHeroes = team.pokemon.filter((p) => CORE_PICKOFF_SLUGS.has(p.slug));
  const allPickoffHeroes = team.pokemon.filter((p) => PICKOFF_CATCH_SLUGS.has(p.slug));
  const bigUniteHeroes = team.pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug));

  const hasEnemy = Boolean(enemy && enemy.pokemon.length >= 2);
  const enemyMelee = enemy?.meleeCount || 0;
  const enemyRanged = enemy?.rangedCount || 0;
  const enemySecure = enemy ? getCount(enemy, 'Objective Secure') : 0;
  const enemyLate = enemy ? getCount(enemy, 'Late-game scaling') : 0;
  const enemyCC = enemy ? getCount(enemy, 'Hindrance') : 0;
  const enemyStrongCC = enemy ? enemy.traits.find((t) => t.key === 'Hindrance')?.strongCount || 0 : 0;
  const allyLate = getCount(team, 'Late-game scaling');
  const enemySustain = enemy ? getCount(enemy, 'Recovery') + getCount(enemy, 'Shield') : 0;
  const enemyBigUniteCount = enemy
    ? enemy.pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug)).length
    : 0;
  const strongSecureCount = team.traits.find((t) => t.key === 'Objective Secure')?.strongCount || 0;
  const enemyStrongSecureCount =
    enemy?.traits.find((t) => t.key === 'Objective Secure')?.strongCount || 0;
  const hasSecureEdge = Boolean(
    hasEnemy &&
      secureCount >= 1 &&
      (enemySecure === 0 || secureCount > enemySecure || strongSecureCount > enemyStrongSecureCount)
  );
  const enemyNoHealer = Boolean(hasEnemy && enemy && enemy.pokemon.length >= 3 && !enemy.hasTeamHealer);
  const enemyCorePokeHeroes = enemy
    ? enemy.pokemon.filter((p) => CORE_POKE_KITE_SLUGS.has(p.slug))
    : [];
  const enemyPokeCount = enemy ? getCount(enemy, 'Ranged Poke') : 0;
  const teamHasNoHealer = team.pokemon.length >= 3 && !team.hasTeamHealer;
  // True when enemy clearly dominates straight 5v5 teamfights (2+ more Big Unites, or Healer + more Big Unites vs 0 Healer)
  const isOutgunnedIn5v5 = Boolean(
    hasEnemy &&
      enemy &&
      (enemyBigUniteCount >= bigUniteHeroes.length + 2 ||
        (teamHasNoHealer && enemy.hasTeamHealer && enemyBigUniteCount >= bigUniteHeroes.length + 1))
  );
  const enemyHasPriorityTarget = Boolean(
    hasEnemy &&
      enemy &&
      (enemy.pokemon.some(
        (e) =>
          ASSASSIN_SLUGS.has(e.slug) ||
          HARD_DIVE_SLUGS.has(e.slug) ||
          getEffectiveArchetypes(e, overrides).includes('hypercarry')
      ) ||
        enemyRanged >= 3)
  );

  const candidates: Array<{ score: number; item: WinConditionItem }> = [];

  // 1. Poking & Kiting Dulu (Inteleon, Miraidon, Glaceon, Latios, Mew, Skeledirge, dll.)
  if (corePokeHeroes.length >= 1 || pokeCount >= 2 || (team.rangedCount >= 3 && disengageCount >= 2)) {
    const edge =
      hasEnemy &&
      (enemyNoHealer || enemyMelee >= 3 || (corePokeHeroes.length >= 2 && enemySustain <= 1));
    const prioritizedPoke = [
      ...corePokeHeroes,
      ...allPokeHeroes.filter((p) => !CORE_POKE_KITE_SLUGS.has(p.slug)),
    ];
    const pokeNames = prioritizedPoke
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const score =
      corePokeHeroes.length * 2.4 +
      Math.max(0, pokeCount - corePokeHeroes.length) * 1.1 +
      (team.rangedCount >= 3 ? 1.4 : 0) +
      (disengageCount >= 2 ? 0.9 : 0) +
      (edge ? 2.4 : 0) +
      (enemyNoHealer ? 1.2 : 0) +
      (isOutgunnedIn5v5 ? 1.0 : 0);
    candidates.push({
      score,
      item: {
        key: 'kiting',
        title: 'Poking & Kiting Dulu',
        plan: enemyNoHealer
          ? pokeNames
            ? `Unggul poke & kiting (${pokeNames}) — lawan tanpa healer tim! Cicil HP mereka dulu sebelum war & jangan beri tabrakan gratis.`
            : 'Lawan tanpa healer tim — main sabar kiting & cicil HP mereka dari jauh sebelum war penuh.'
          : edge
          ? pokeNames
            ? `Unggul cicil HP (${pokeNames}) lawan comp Melee/minim sustain musuh — poke & kite dulu dari jauh sebelum commit war.`
            : 'Lebih kuat main kiting lawan comp Melee musuh; cicil HP dari jauh sebelum war & jaga jarak.'
          : pokeNames
          ? `Manfaatkan poke jarak jauh (${pokeNames}) untuk mencicil HP & paksa lawan mundur sebelum teamfight penuh di pit.`
          : 'Main jarak jauh, cicil HP lawan dulu di sekitar pit sebelum memaksa commit war.',
        isMatchupEdge: edge,
      },
    });
  }

  // 2. Pick-off / Culik Target (Machamp, Buzzwole, Mamoswine, Slowbro, Morpeko)
  if (
    corePickoffHeroes.length >= 2 ||
    (corePickoffHeroes.length >= 1 && (allPickoffHeroes.length >= 2 || burstCount >= 2 || ccCount >= 2))
  ) {
    const edge = enemyHasPriorityTarget;
    const prioritizedPickoff = [
      ...corePickoffHeroes,
      ...allPickoffHeroes.filter((p) => !CORE_PICKOFF_SLUGS.has(p.slug)),
    ];
    const pickoffNames = prioritizedPickoff
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const score =
      corePickoffHeroes.length * 2.4 +
      Math.max(0, allPickoffHeroes.length - corePickoffHeroes.length) * 1.1 +
      (burstCount >= 2 ? 0.9 : 0) +
      (edge ? 2.3 : 0) +
      (isOutgunnedIn5v5 ? 1.2 : 0);
    candidates.push({
      score,
      item: {
        key: 'pick-off',
        title: 'Pick-off / Culik Target',
        plan: edge
          ? `Unggul culik 1 target kunci (${pickoffNames}) — pancing di bush, lock & burst 1 carry/diver lawan duluan agar war langsung 5v4.`
          : `Main sabar cari momen pick-off (${pickoffNames}) lewat lock CC / isolasi 1 musuh di sekitar pit sebelum commit 5v5.`,
        isMatchupEdge: edge,
      },
    });
  }

  // 3. Nabrak Langsung (Hard Engage / War Cepat)
  if (initiationCount >= 2 && (ccCount >= 2 || team.meleeCount >= 3 || teamHasNoHealer)) {
    const edge = hasEnemy && enemyRanged >= 3 && !isOutgunnedIn5v5;
    const enemyHasPokeThreat = hasEnemy && (enemyCorePokeHeroes.length >= 1 || enemyPokeCount >= 2);
    const enemyPokeNames = enemyCorePokeHeroes
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const score =
      Math.min(initiationCount, 3) * 1.35 +
      Math.min(ccCount, 4) * 0.65 +
      (team.meleeCount >= 3 ? 1.2 : 0) +
      (teamHasNoHealer && !isOutgunnedIn5v5 ? 1.6 : 0) +
      (edge ? 2.5 : 0) -
      (isOutgunnedIn5v5 ? 2.8 : 0);
    candidates.push({
      score,
      item: {
        key: 'hard-engage',
        title: teamHasNoHealer
          ? 'Tabrak / War Cepat (Hard Engage)'
          : 'Nabrak Langsung (Hard Engage)',
        plan:
          teamHasNoHealer && enemyHasPokeThreat
            ? `Tanpa healer tim — jangan beri ruang poke lawan${enemyPokeNames ? ` (${enemyPokeNames})` : ''} mencicil HP! Langsung tabrak & paksa war cepat di pit.`
            : teamHasNoHealer
            ? 'Tanpa healer tim — jangan adu cicil berlama-lama; paksa tabrak & war cepat lewat hard engage sebelum HP terkikis.'
            : edge
            ? 'Lebih kuat nabrak langsung backline Ranged lawan; paksa hard engage duluan jangan adu poke.'
            : 'Ambil inisiatif buka war duluan lewat hard engage & CC area di bush Rayquaza.',
        isMatchupEdge: edge,
      },
    });
  }

  // 4. Brawl Sustain (War Panjang)
  if (bruiserCount >= 2 && (recoveryShieldCount >= 2 || team.roleCounts.Supporter >= 1)) {
    const edge = hasEnemy && enemyStrongCC === 0 && enemyCC <= 2;
    const score = bruiserCount * 1.7 + recoveryShieldCount * 0.8 + (edge ? 1.8 : 0);
    candidates.push({
      score,
      item: {
        key: 'brawl-sustain',
        title: 'Brawl Sustain (War Panjang)',
        plan: edge
          ? 'Unggul adu brawl panjang vs minimnya CC lawan; paksa skirmish terus-menerus di area objektif.'
          : 'Menang war berkepanjangan — dorong frontline bruiser + heal/shield untuk menggerus HP lawan.',
        isMatchupEdge: edge,
      },
    });
  }

  // 5. Dive Pick-off Backline
  if (diveCount >= 1 && (team.roleCounts.Speedster >= 1 || diveCount >= 2)) {
    const edge = hasEnemy && enemyRanged >= 3;
    const score =
      diveCount * 1.8 +
      (team.pokemon.some((p) => p.slug === 'hoopa') ? 1.4 : 0) +
      (initiationCount >= 2 ? 0.8 : 0) +
      (edge ? 2.3 : 0) +
      (isOutgunnedIn5v5 ? 1.1 : 0);
    candidates.push({
      score,
      item: {
        key: 'dive-pickoff',
        title: 'Dive Pick-off Backline',
        plan: edge
          ? 'Fokus dive & culik carry Ranged lawan sebelum 5v5 terbentuk, lalu konversi ke objektif.'
          : 'Cari flank & pick-off carry belakang lawan duluan agar teamfight langsung pincang.',
        isMatchupEdge: edge,
      },
    });
  }

  // 6. RIP / Burn Objektif Cepat (Zacian, Blaziken, Dragonite, Ceruledge, ADC Shredders + Strong Last-Hit Secure)
  if (
    ripHeroes.length >= 2 ||
    (eliteRipHeroes.length >= 1 && (secureCount >= 1 || team.stats.objectives >= 70)) ||
    (ripHeroes.length >= 1 && team.stats.objectives >= 78 && team.stats.attack >= 74)
  ) {
    const edge = hasSecureEdge;
    const prioritizedRip = [
      ...eliteRipHeroes,
      ...ripHeroes.filter((p) => !ELITE_OBJECTIVE_RIP_SLUGS.has(p.slug)),
    ];
    const ripNames = prioritizedRip
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const combinedRipSecureNames = Array.from(
      new Set([
        ...prioritizedRip.map((p) => p.displayName),
        ...secureHeroes.map((p) => p.displayName),
      ])
    )
      .slice(0, 2)
      .join('/');
    const score =
      ripHeroes.length * 1.7 +
      eliteRipHeroes.length * 1.45 +
      (secureCount >= 2 ? 1.4 : secureCount >= 1 ? 0.8 : 0) +
      (team.stats.objectives >= 76 ? 0.9 : 0) +
      (edge ? 3.2 : 0) +
      (isOutgunnedIn5v5 && (eliteRipHeroes.length >= 1 || ripHeroes.length >= 2) && secureCount >= 1
        ? 2.2
        : 0);
    candidates.push({
      score,
      item: {
        key: 'rip-objective',
        title: 'RIP / Burn Objektif Cepat',
        plan:
          edge && isOutgunnedIn5v5
            ? `Unggul RIP & last-hit (${combinedRipSecureNames}) — hindari adu war 5v5 Big Unite penuh; paksa tempo RIP cepat Regi/Rayquaza & amankan dengan finisher tim.`
            : edge
            ? `Unggul RIP & last-hit (${combinedRipSecureNames}) dibanding secure lawan — berani langsung RIP Regi/Rayquaza & paksa lawan masuk pit terburu-buru.`
            : `DPS shred tinggi (${ripNames}) — paksa tempo cepat dengan RIP objektif begitu lawan kalah posisi 1 player.`,
        isMatchupEdge: edge,
      },
    });
  }

  // 7. Flip / Last-Hit Secure
  if (secureCount >= 1) {
    const edge = hasSecureEdge;
    const secNames = secureHeroes
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const score = secureCount * 1.9 + (edge ? 2.6 : 0.4);
    candidates.push({
      score,
      item: {
        key: 'flip-secure',
        title: 'Flip / Last-Hit Secure',
        plan: edge
          ? `Unggul last-hit (${secNames}) dibanding finisher lawan — berani adu flip di HP objektif tipis.`
          : `Punya burst last-hit besar (${secNames}) untuk mengamankan Regi & Rayquaza di momen krusial.`,
        isMatchupEdge: edge,
      },
    });
  }

  // 8. Protect Hypercarry (Front-to-Back)
  if (hyperOrAutoCount >= 1 && protectorCount >= 1 && (team.roleCounts.Supporter >= 1 || protectorCount >= 2)) {
    const edge = hasEnemy && enemyMelee >= 3;
    const score =
      hyperOrAutoCount * 1.5 +
      protectorCount * 1.3 +
      (team.activeSynergies.length >= 1 ? 1.2 : 0) +
      (edge ? 1.4 : 0);
    candidates.push({
      score,
      item: {
        key: 'protect-carry',
        title: 'Protect Hypercarry (Front-to-Back)',
        plan: 'Main front-to-back lindungi carry utama; fokus peel diver lawan agar hypercarry free-hit penuh.',
        isMatchupEdge: edge,
      },
    });
  }

  // 9. War 5v5 Rayquaza (Big Unite Combo)
  if (bigUniteHeroes.length >= 3 || (bigUniteHeroes.length >= 2 && hasEnemy && enemyBigUniteCount === 0)) {
    const edge = hasEnemy && bigUniteHeroes.length >= enemyBigUniteCount + 2;
    const uniteNames = bigUniteHeroes
      .slice(0, 3)
      .map((p) => p.displayName)
      .join('/');
    const score =
      bigUniteHeroes.length >= 3
        ? bigUniteHeroes.length * 1.65 + (edge ? 2.5 : 0.4)
        : 3.2 + (edge ? 2.5 : 0);
    candidates.push({
      score,
      item: {
        key: 'big-unite',
        title: 'War 5v5 Rayquaza (Big Unite)',
        plan: edge
          ? `Unggul Big Unite (${uniteNames} · ${bigUniteHeroes.length} vs ${enemyBigUniteCount}) — simpan seluruh Unite untuk menit 2:00 & paksa war 5v5 penuh di pit Rayquaza.`
          : `Punya ${bigUniteHeroes.length} Big Unite (${uniteNames}) — hindari buang Unite sebelum 2:00; main untuk combo war 5v5 di Rayquaza.`,
        isMatchupEdge: edge,
      },
    });
  }

  // 10. Early Snowball & Tempo
  if (earlyCount >= 2) {
    const edge = hasEnemy && enemyLate >= 2 && allyLate <= 1;
    const score = Math.min(earlyCount, 3) * 1.35 + (edge ? 2.6 : 0);
    candidates.push({
      score,
      item: {
        key: 'early-snowball',
        title: 'Early Snowball & Tempo',
        plan: edge
          ? 'Unggul power spike Lv 1–5 vs late carry lawan; tekan lane awal, invade farm & snowball Regi 7:00.'
          : 'Kuat di fase awal Lv 1–5; paksa tekanan lane, hancurkan T1 cepat & kontrol tempo map.',
        isMatchupEdge: edge,
      },
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const picked: WinConditionItem[] = [];
  for (const c of candidates) {
    if (picked.length >= 2) break;
    // Avoid pairing Flip Secure redundantly right below RIP Objective regardless of edge flag
    if (c.item.key === 'flip-secure' && picked.some((p) => p.key === 'rip-objective')) {
      continue;
    }
    picked.push(c.item);
  }
  return picked;
}

/**
 * Automated matchup & live-build audit: inspects equipped items + enemy movesets
 * and flags missing counters, green equipped items, and same-lane Exp. Share conflicts.
 */
export function getMatchupItemAudit(
  ally: TeamAnalysis,
  enemy?: TeamAnalysis | null,
  options?: {
    allySetupsBySlug?: Record<string, PickSetup | undefined>;
    enemySetupsBySlug?: Record<string, PickSetup | undefined>;
    overrides?: PokemonOverridesMap | null;
  }
): ItemAuditSuggestion[] {
  if (ally.pokemon.length === 0 || !enemy || enemy.pokemon.length === 0) return [];
  const items: ItemAuditSuggestion[] = [];
  const allySetups = options?.allySetupsBySlug;
  const enemySetups = options?.enemySetupsBySlug;
  const overrides = options?.overrides;

  const findHeldOwners = (match: (item: string) => boolean) =>
    ally.pokemon
      .filter((p) => {
        const held = allySetups?.[p.slug]?.heldItems || p.defaultBuild?.heldItems || [];
        return held.some((it) => it && match(it));
      })
      .map((p) => p.displayName);

  const findBattleOwners = (name: string) =>
    ally.pokemon
      .filter((p) => {
        const bi = allySetups?.[p.slug]?.battleItem || p.defaultBuild?.battleItem || '';
        return bi.toLowerCase() === name.toLowerCase();
      })
      .map((p) => p.displayName);

  const enemyTrait = (k: PokemonTrait) => enemy.traits.find((t) => t.key === k)?.count || 0;
  const enemyStrongCC = enemy.traits.find((t) => t.key === 'Hindrance')?.strongCount || 0;
  const enemyRecovery = enemyTrait('Recovery');
  const enemySustain = enemyRecovery + enemyTrait('Shield');
  const enemyHasActiveHealer =
    enemy.hasTeamHealer ||
    enemy.pokemon.some((p) => isTeamHealer(p, enemySetups?.[p.slug], overrides));
  const enemyHasSelfSustainBruiser = enemy.pokemon.some((p) =>
    ['goodra', 'trevenant', 'scizor', 'azumarill', 'tsareena', 'ho-oh'].includes(p.slug)
  );

  // 1. Curse Bangle / Curse Incense (move-aware against real sustain/healers!)
  if (enemyHasActiveHealer || enemySustain >= 3 || enemyHasSelfSustainBruiser) {
    const owners = findHeldOwners((it) => it === 'Curse Bangle' || it === 'Curse Incense');
    items.push({
      item: 'Curse Bangle / Curse Incense',
      reason:
        owners.length > 0
          ? `Sudah terpasang di ${owners.join(', ')} untuk memotong heal/sustain lawan.`
          : 'Potong heal/sustain tinggi lawan saat skirmish & war Rayquaza.',
      severity: enemySustain >= 3 || enemyHasActiveHealer ? 'must' : 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  // 2. Full Heal (checks ally melee/carry presence + Blissey Safeguard alternative)
  const allyHasSafeguard = ally.pokemon.some(
    (p) =>
      p.slug === 'blissey' &&
      getEffectiveMoves(p, allySetups?.blissey, overrides).combined.includes('safeguard')
  );
  const allyHasMeleeCarry = ally.pokemon.some(
    (p) => p.range === 'Melee' && (p.role === 'All-Rounder' || p.role === 'Speedster')
  );
  if ((enemyTrait('Hindrance') >= 3 || enemyStrongCC >= 2) && (allyHasMeleeCarry || !allyHasSafeguard)) {
    const owners = findBattleOwners('Full Heal');
    items.push({
      item: 'Full Heal',
      reason: allyHasSafeguard
        ? 'Tim sudah punya Blissey Safeguard, tetapi Full Heal tetap membantu diver mandiri saat war.'
        : owners.length > 0
        ? `Sudah dipakai di ${owners.join(', ')} untuk lepas dari rantai CC lawan.`
        : 'Wajib untuk carry melee/diver agar tidak langsung mati terkena rantai CC lawan.',
      severity: enemyStrongCC >= 2 && !allyHasSafeguard ? 'must' : 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  // 3. Exp. Share live lane-conflict audit
  const allyHasSupportOrTank =
    ally.roleCounts.Supporter >= 1 ||
    ally.roleCounts.Defender >= 1 ||
    ally.pokemon.some((p) => UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug));
  if (allyHasSupportOrTank) {
    const expOwners = ally.pokemon.filter((p) => {
      const held = allySetups?.[p.slug]?.heldItems || p.defaultBuild?.heldItems || [];
      return held.includes('Exp. Share');
    });
    const expNames = expOwners.map((p) => p.displayName);
    const sameLaneConflict = (['Upper Route', 'Lower Route', 'Jungle'] as RouteName[]).find(
      (lane) => ally.routes[lane].filter((p) => expOwners.some((o) => o.slug === p.slug)).length >= 2
    );
    if (sameLaneConflict) {
      const conflictNames = ally.routes[sameLaneConflict]
        .filter((p) => expOwners.some((o) => o.slug === p.slug))
        .map((p) => p.displayName);
      items.push({
        item: 'Exp. Share',
        reason: `Konflik lane! 2 Exp. Share di ${sameLaneConflict} (${conflictNames.join(' & ')}) — pisahkan lane atau lepas salah satu.`,
        severity: 'must',
        status: 'conflict',
        equippedOn: conflictNames,
      });
    } else if (expOwners.length === 0) {
      items.push({
        item: 'Exp. Share',
        reason: 'Belum ada Exp. Share! Pasang pada Support / Utility (Suicune/Psyduck) / Defender untuk akselerasi level carry.',
        severity: 'must',
        status: 'missing',
        equippedOn: [],
      });
    } else {
      items.push({
        item: 'Exp. Share',
        reason: `Sudah terpasang rapi di ${expNames.join(', ')}.`,
        severity: 'recommended',
        status: 'equipped',
        equippedOn: expNames,
      });
    }
  }

  // 4. Carry-damage-aware Defensive & Shred Counters (Assault Vest, Rocky Helmet, Slick Spoon, Shedinja Doll)
  const enemyCarries = enemy.pokemon.filter(
    (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  );
  const enemySpecCarries = enemyCarries.filter((p) => p.damageType === 'Special').length;
  const enemyPhysCarries = enemyCarries.filter((p) => p.damageType === 'Physical').length;

  if (enemySpecCarries >= 3 || enemy.specialCount >= 4) {
    const owners = findHeldOwners((it) => it === 'Assault Vest');
    items.push({
      item: 'Assault Vest',
      reason: 'Lawan dominan Special Attack — sangat efektif di Defender / frontline.',
      severity: 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  } else if (enemyPhysCarries >= 3 || enemy.physicalCount >= 4) {
    const owners = findHeldOwners((it) => it === 'Rocky Helmet');
    items.push({
      item: 'Rocky Helmet',
      reason: 'Lawan dominan Physical damage — pertimbangkan Defense / Rocky Helmet di frontline.',
      severity: 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  if (enemy.roleCounts.Defender >= 2 && ally.pokemon.some((p) => p.damageType === 'Special')) {
    const owners = findHeldOwners((it) => it === 'Slick Spoon');
    items.push({
      item: 'Slick Spoon',
      reason: 'Lawan membawa Double Defender — Slick Spoon menembus Sp.Def frontline.',
      severity: 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  const enemyDiveOrLock = enemy.pokemon.filter(
    (p) => ASSASSIN_SLUGS.has(p.slug) || HARD_DIVE_SLUGS.has(p.slug) || TARGET_LOCK_ANTI_ASSASSIN_SLUGS.has(p.slug)
  );
  if (enemyDiveOrLock.length >= 2) {
    const owners = findBattleOwners('Shedinja Doll');
    items.push({
      item: 'Shedinja Doll',
      reason: 'Opsi anti-burst / stall untuk carry menghadapi dive & target-lock lawan.',
      severity: 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  // Prioritize conflicts & must-have missing items first
  const rank = (it: ItemAuditSuggestion) =>
    (it.status === 'conflict' ? 4 : it.status === 'missing' ? 2 : 0) + (it.severity === 'must' ? 2 : 0);
  items.sort((a, b) => rank(b) - rank(a));
  return items.slice(0, 4);
}

export interface DraftHelperContext {
  myTeam?: RivalTeam | null;
  enemyRival?: RivalTeam | null;
  ourSide?: 'left' | 'right';
  tierList?: CustomTierList | null;
  pokemonOverrides?: PokemonOverridesMap | null;
  allySetupsBySlug?: Record<string, PickSetup | undefined>;
  enemySetupsBySlug?: Record<string, PickSetup | undefined>;
}

function buildTierLookup(tierList?: CustomTierList | null): Map<string, TierRank> {
  const map = new Map<string, TierRank>();
  if (!tierList) return map;
  for (const rank of TIER_ORDER) {
    for (const slug of tierList[rank] || []) {
      map.set(slug, rank);
    }
  }
  return map;
}

const CARRY_SLOTS: RouteName[] = ['Jungle', 'Upper Route', 'Lower Route'];

function isCarryDedicatedJungle(p: PokemonData): boolean {
  const isOnlyJungle = p.routes.length === 1 && p.routes[0] === 'Jungle';
  return (
    isOnlyJungle ||
    (p.routes.includes('Jungle') && (p.role === 'Speedster' || DEDICATED_JUNGLER_SLUGS.has(p.slug)))
  );
}

/**
 * Exact 3-slot maximum weighted bipartite solver assigning carries (non-Support/Tank)
 * to distinct slots in {Jungle, Upper Route, Lower Route}, honoring pinned `routeOverride`
 * and effective Setting Hero `routes` strictly.
 */
function solveCarrySlots(
  carries: PokemonData[],
  setupsBySlug?: Record<string, PickSetup | undefined>
): { jungleFilled: boolean; topCarryFilled: boolean; botCarryFilled: boolean } {
  if (carries.length === 0) {
    return { jungleFilled: false, topCarryFilled: false, botCarryFilled: false };
  }

  const slotAffinity = (p: PokemonData, slot: RouteName): number | null => {
    const pinned = setupsBySlug?.[p.slug]?.routeOverride;
    if (pinned) {
      return pinned === slot ? 1000 : null;
    }
    if (!p.routes.includes(slot)) return null;

    const isSingle = p.routes.length === 1;
    if (isSingle) return 200;

    if (slot === 'Jungle') {
      if (isCarryDedicatedJungle(p)) return 90;
      if (HIGH_JUNGLE_ATTACKER_SLUGS.has(p.slug)) return 32;
      if (JUNGLE_FLEX_ALLROUNDER_SLUGS.has(p.slug)) return 26;
      if (JUNGLE_FLEX_ATTACKER_SLUGS.has(p.slug)) return 22;
      return 10;
    }
    if (slot === 'Upper Route') {
      if (isCarryDedicatedJungle(p)) return 30;
      if (p.role === 'All-Rounder' || TOP_PREF_CARRY_SLUGS.has(p.slug)) return 60;
      if (TOP_FLEX_ATTACKER_SLUGS.has(p.slug)) return 38;
      return 16;
    }
    // Lower Route
    if (isCarryDedicatedJungle(p) && p.role !== 'Attacker') return 14;
    if (p.role === 'Attacker') return p.traits.includes('Late-game scaling') ? 72 : 58;
    return 18;
  };

  let bestCount = -1;
  let bestScore = -1;
  let bestMask = 0; // bit 0=Jungle, bit 1=Upper, bit 2=Lower

  const dfs = (idx: number, usedMask: number, count: number, score: number) => {
    if (idx === carries.length) {
      if (count > bestCount || (count === bestCount && score > bestScore)) {
        bestCount = count;
        bestScore = score;
        bestMask = usedMask;
      }
      return;
    }
    // Branch limit: cannot exceed 3 total filled slots
    const p = carries[idx];
    if (count < 3) {
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        if ((usedMask & (1 << sIdx)) !== 0) continue;
        const aff = slotAffinity(p, CARRY_SLOTS[sIdx]);
        if (aff === null) continue;
        dfs(idx + 1, usedMask | (1 << sIdx), count + 1, score + aff);
      }
    }
    // Also allow leaving carry unassigned if all slots full or no valid slot exists
    dfs(idx + 1, usedMask, count, score);
  };

  dfs(0, 0, 0, 0);

  return {
    jungleFilled: (bestMask & 1) !== 0,
    topCarryFilled: (bestMask & 2) !== 0,
    botCarryFilled: (bestMask & 4) !== 0,
  };
}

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
      ? 'Pick 1–2 · Meta & Flex 3 Lane'
      : phase === 'mid'
      ? 'Pick 3–4 · Sinergi Core'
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

  // Exact 3-slot carry route solver (Jungle / Top Carry / Bot Carry) honoring routeOverride & Setting Hero overrides!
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

/**
 * Smart Live Draft Helper (Pick Recommendations v2):
 * Phase-adaptive (Early Blind Safe -> Mid Synergy -> Last Counter/Slot Fill),
 * flexible 5-slot tracking (no mandatory 2 Exp. Share), aggressive hard counters &
 * hard-block anti-synergies, and Meta-Tier-Dominant filtering (S+/S/A+ + conditional A).
 */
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

  // Slot- & cross-lane-aware indexing of Active Team player pool:
  // Supports 'Flex' role AND cross-checks whether a player's listed hero actually plays an open lane!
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

  // Role-aware Enemy LCQ team priority picks for Deny / Steal value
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
    // Same-set species/character conflict guard: same-team Mega/X/Y + global Scyther/Scizor (NOT fearlessLocked!)
    if (getTeamPickConflicts(p.slug, allySlugs, enemySlugs).length > 0) return false;
    if (roleFilter && roleFilter !== 'All' && p.role !== roleFilter) return false;
    if (routeFilter && routeFilter !== 'All' && !p.routes.includes(routeFilter)) return false;
    return true;
  });

  const baseCandidates = availableBase.filter((p) => {
    // Smart role & 5-slot lane caps when user is on 'All' role filter:
    // Suicune is treated as a Defender/Support Utility slot (never a 3rd Tank/Support carry!)
    if (isGeneralRoleFilter) {
      const isCandidateTankOrSupp =
        p.role === 'Supporter' ||
        p.role === 'Defender' ||
        UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);
      if (allyAnalysis.roleCounts.Supporter >= 1 && p.role === 'Supporter') {
        return false;
      }
      if (allyTankSuppCount >= 2 && isCandidateTankOrSupp) {
        return false;
      }
      if (!isCandidateTankOrSupp) {
        const isOnlyJungle = p.routes.length === 1 && p.routes[0] === 'Jungle';
        const isOnlyTop = p.routes.length === 1 && p.routes[0] === 'Upper Route';
        const isOnlyBot = p.routes.length === 1 && p.routes[0] === 'Lower Route';

        // Block single-route carries for already-filled slots
        if (phaseInfo.jungleFilled && isOnlyJungle) return false;
        if (phaseInfo.topCarryFilled && isOnlyTop) return false;
        if (phaseInfo.botCarryFilled && isOnlyBot) return false;

        // Block carries that literally have NO open carry lane left on the map!
        if (phaseInfo.topCarryFilled && phaseInfo.jungleFilled && !phaseInfo.botCarryFilled) {
          if (!p.routes.includes('Lower Route')) return false;
        }
        if (phaseInfo.topCarryFilled && phaseInfo.botCarryFilled && !phaseInfo.jungleFilled) {
          if (!p.routes.includes('Jungle')) return false;
        }
        if (phaseInfo.jungleFilled && phaseInfo.botCarryFilled && !phaseInfo.topCarryFilled) {
          if (!p.routes.includes('Upper Route')) return false;
        }
        // Once all 3 carry slots are filled, stop recommending extra carries unless Frontline Bot flex (e.g. Tsareena)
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

  // Phase weights:
  // - Pick 1-2: Meta + Flex 3 Lane + Blind Safe
  // - Pick 3-4: Core Synergy + Slot Fill
  // - Pick 5 (Last Pick): Balance & Close Gaps + Safe from Enemy Counters (Hard Counter is bonus, NOT mandatory)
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

    // 0. Synergy with already-picked allies (diminishing top-2 cap prevents 3-bruiser synergy inflation)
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

    // 0b. Hero-vs-Hero Counter & Anti-Synergy (per-reason individual weights + visible anti-synergy warnings!)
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

    // 1. Active team player pool (slot-aware!)
    const myPool = myPoolInfo.get(p.slug);
    if (myPool) {
      score += myPool.weight;
      reasons.push(`${myPool.label} +${myPool.weight.toFixed(1)}`);
      tags.add('my-pool');
    }

    // 2. Deny / Steal opponent priority pick
    const enemyPrio = enemyPrioInfo.get(p.slug);
    if (enemyPrio) {
      score += enemyPrio.weight;
      reasons.push(`${enemyPrio.label} +${enemyPrio.weight.toFixed(1)}`);
      tags.add('deny');
    }

    // 3. Draft Phase Awareness (Pick 1-2: Meta + Flex 3 Lane / Lane-Jungle Flex + Blind Safe; avoid counter-prone carries early)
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

    // 4. Exact 5-Slot Route-Aware Fill & Composition Gap Bonuses (strictly requires effective route!)
    const isUtilityFlexHero = UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);
    const isCandidateTankOrSupp =
      p.role === 'Supporter' || p.role === 'Defender' || isUtilityFlexHero;
    const isPrimaryJungler =
      !isCandidateTankOrSupp && isCarryDedicatedJungle(p);
    const canFillJungle =
      !isCandidateTankOrSupp &&
      (isPrimaryJungler ||
        (p.routes.includes('Jungle') &&
          phaseInfo.topCarryFilled &&
          phaseInfo.botCarryFilled));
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

    // Award at most ONE primary carry/lane slot-fill bonus per candidate (no double-dipping Jungle + Top!)
    if (!phaseInfo.jungleFilled && canFillJungle && allyAnalysis.pokemon.length >= 1) {
      const pts = (isPrimaryJungler ? 2.1 : 1.8) * slotFillMult;
      score += pts;
      reasons.push(`Isi Slot Jungle +${pts.toFixed(1)}`);
      tags.add('slot-fill');
      tags.add('comp-gap');
      slotHint = 'Jungle';
    } else if (phaseInfo.jungleFilled && isPrimaryJungler && isGeneralRoleFilter) {
      // Only penalize redundant junglers when Top Carry cannot be filled cleanly by them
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
    } else if (
      !phaseInfo.lowerTankFilled &&
      p.role === 'Defender' &&
      allyAnalysis.pokemon.length >= 2
    ) {
      const pts = 2.2 * slotFillMult;
      score += pts;
      reasons.push(`Isi Slot Defender +${pts.toFixed(1)}`);
      tags.add('slot-fill');
      tags.add('comp-gap');
      if (!slotHint) slotHint = 'Defender';
    }

    // Upper Support / Utility Stun (Supporter or Suicune as Support/Defender slot):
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
      // Suicune paired with a Supporter takes the 2nd Support/Defender Utility slot (not Carry!)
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

    const allyBigUniteCount = allyAnalysis.pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug)).length;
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

    // Prevent role over-stacking in general recommendations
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
        // Allow Jungle ADC flex when Jungle is still open; penalize 3rd lane Attacker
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
        // Avoid stacking a 3rd Melee All-Rounder when Bot Ranged Carry is still open!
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

    // 5. Generic trait counters + Poke vs No-Healer tactical counters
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

    // Enemy has strong Poke & our team has NO Healer -> boost Team Healers (incl. Tank Healer Umbreon Wish) & Fast Hard Engage!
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

    // Enemy has 3+ picks with NO Team Healer -> boost Core Poke/Kiting carries to punish them!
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

    // 6. Meta-Tier-Dominant Scoring (single source of truth from TIER_META; S+/S boosted in Early Pick)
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
    } else if (enforceMetaTierFilter) {
      // Do not let untiered/TBD heroes outscore custom Tier B/C when custom Tier List is active
      score += 0;
    } else {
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

  // Strict pass: apply hard-block anti-synergies & Meta-Tier-Dominant filtering
  // Tier B is allowed ONLY when justified as `my-pool` signature or `hard-counter`; C stays excluded in primaryPool.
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

  // Guardrailed S+ top pinning: respect counters, open carry lanes, and Frontline balance!
  const realAllRounderCount = allyAnalysis.roleCounts['All-Rounder'] - allyUtilityFlexCount;
  const canPinSPlus = (item: (typeof evaluated)[number]): boolean => {
    if (item.customTier !== 'S+') return false;
    if (item.antiSynergyPenalty >= 2.0) return false;
    if (allyAnalysis.pokemon.length <= 2) return true;
    const p = item.rec.pokemon;
    // At Pick 4-5 with 0 Frontline, don't pin a non-frontline S+ ahead of a needed Frontline
    if (
      allyAnalysis.pokemon.length >= 3 &&
      !phaseInfo.frontlineFilled &&
      !p.traits.includes('Frontline durability')
    ) {
      return false;
    }
    // Don't pin a 3rd Melee All-Rounder when Bot Attacker Carry is still open and we have 0 Attackers
    if (
      realAllRounderCount >= 2 &&
      allyAnalysis.roleCounts.Attacker === 0 &&
      !phaseInfo.botCarryFilled &&
      p.role === 'All-Rounder' &&
      !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
    ) {
      return false;
    }
    // Don't pin a 2nd squishy Attacker at Pick 5 when Top Carry is open and we lack strong frontline
    if (
      allyAnalysis.pokemon.length >= 4 &&
      !phaseInfo.topCarryFilled &&
      phaseInfo.botCarryFilled &&
      p.role === 'Attacker' &&
      !TOP_FLEX_ATTACKER_SLUGS.has(p.slug)
    ) {
      return false;
    }
    // Don't pin a 3rd Attacker or redundant Jungler when Jungle is already filled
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

  // Fallback only if fewer than `limit` heroes survived strict filtering
  const pickedSlugs = new Set(primaryPool.map((x) => x.rec.pokemon.slug));
  const fallbackPool = evaluated
    .filter((item) => !pickedSlugs.has(item.rec.pokemon.slug) && !(isGeneralRoleFilter && item.blocked))
    .sort((a, b) => b.rec.score - a.rec.score);

  const combined = [...primaryPool, ...fallbackPool];
  if (combined.length >= limit) {
    return combined.slice(0, limit).map((x) => x.rec);
  }

  // Guaranteed non-empty fallback: when 5/5 slots are filled or strict Pick-5 lockouts leave < limit cards,
  // evaluate remaining eligible heroes from availableBase (non-blocked first, then highest score).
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

/**
 * Computes competitive S+ ban/trade strategy guidance for First Pick vs Second Pick.
 */
export function getBanStrategyGuidance(
  ourSide: 'left' | 'right',
  tierList: CustomTierList | null | undefined,
  unavailableSlugs: Set<string>,
  remainingOurBans: number,
  activeTeamName = 'Tim Kita'
): BanStrategyGuidance {
  const configuredSPlus = (tierList?.['S+'] || []).filter((s) => Boolean(POKEMON_BY_SLUG[s]));
  const openSPlusSlugs = configuredSPlus.filter((s) => !unavailableSlugs.has(s));
  const count = openSPlusSlugs.length;

  if (configuredSPlus.length === 0) {
    return {
      mode: 'normal',
      headline: 'Belum ada hero di Tier S+.',
      detail: 'Isi Tier S+ di tab Tier List untuk mengaktifkan strategi Full Deny / Trade S+, atau fokus ban target Tim LCQ lawan.',
      openSPlusSlugs,
    };
  }

  if (count === 0) {
    return {
      mode: 'normal',
      headline: 'Semua hero S+ sudah tertutup.',
      detail: 'Fokus ban target spesifik Tim LCQ lawan atau hero Tier S yang paling berbahaya.',
      openSPlusSlugs,
    };
  }

  if (remainingOurBans <= 0) {
    return {
      mode: 'normal',
      headline: `Fase Ban Selesai (${count} S+ masih terbuka)`,
      detail: 'Siapkan prioritas Pick 1–2 untuk mengamankan atau melakukan trade hero S+ yang masih terbuka.',
      openSPlusSlugs,
    };
  }

  if (ourSide === 'right') {
    // Second Pick: if we have enough bans to close ALL open S+ (<=3), Full Deny!
    if (count <= 3 && count <= remainingOurBans) {
      return {
        mode: 'full-deny',
        headline: `Second Pick — Full Deny S+ (${count} S+ terbuka)`,
        detail: `Prioritaskan ban semua ${count} hero S+ yang masih terbuka agar First Pick tidak mendapat hero S+ gratis.`,
        openSPlusSlugs,
      };
    }

    // Critical trap guard: 2 S+ open and only 1 ban left -> DO NOT ban an S+ (leaving 1 free for First Pick!)
    if (count === 2 && remainingOurBans === 1) {
      return {
        mode: 'leave-two-open',
        headline: 'Second Pick — Biarkan 2 S+ Terbuka (Trade 1-for-1!)',
        detail:
          'Jangan ban salah satu dari 2 hero S+ tersisa (itu memberi 1 S+ gratis ke First Pick). Gunakan ban terakhir ke target spesifik lawan / Tier S, lalu trade 1 S+ di Pick 1–2.',
        openSPlusSlugs,
      };
    }

    return {
      mode: 'trade-splus',
      headline: `Second Pick — Strategi Trade S+ (${count} S+ terbuka)`,
      detail: `Ban minimal 1 hero S+ terkuat / target lawan, lalu sisakan minimal 2 hero S+ terbuka agar Second Pick bisa melakukan trade 1 hero S+ di Pick 1–2.`,
      openSPlusSlugs,
    };
  }

  // First Pick (left) logic — remember A3 bans BEFORE B3!
  if (count === 1) {
    const heroName = POKEMON_BY_SLUG[openSPlusSlugs[0]]?.displayName || openSPlusSlugs[0];
    return {
      mode: 'first-pick-secure',
      headline: `First Pick — Amankan S+ (${heroName})`,
      detail: `Tersisa 1 hero S+ terbuka (${heroName}). Jangan di-ban jika ${activeTeamName} ingin langsung mengambilnya di Pick 1; fokus ban target lawan.`,
      openSPlusSlugs,
    };
  }

  if (count === 2 && remainingOurBans === 1) {
    return {
      mode: 'first-pick-secure',
      headline: 'First Pick — Biarkan 2 S+ Terbuka (Amankan 1 S+ di Pick 1!)',
      detail: `Di ban terakhir (A3), jangan ban salah satu dari 2 hero S+ tersisa karena Second Pick (B3) bisa langsung menutup S+ terakhir. Ban target Tier S lawan agar ${activeTeamName} dijamin dapat 1 S+.`,
      warning: 'Ban 1 S+ di A3 berisiko membuat B3 melakukan Full Deny ke S+ terakhir.',
      openSPlusSlugs,
    };
  }

  if (count >= 3 && remainingOurBans === 1) {
    return {
      mode: 'first-pick-trim-splus',
      headline: `First Pick — Wajib Ban 1 S+ (${count} S+ masih terbuka!)`,
      detail: `2 ban awal lawan bukan S+ dan masih ada ${count} S+ terbuka. Wajib ban 1 S+ (utamakan di luar pool ${activeTeamName} / target lawan) agar Second Pick tidak mendapat 2 S+ sekaligus di Pick 1–2 mereka.`,
      warning: `Tanpa ban 1 S+ di ban terakhir, Second Pick bisa mengambil 2 hero S+ sekaligus di Pick 1–2.`,
      openSPlusSlugs,
    };
  }

  return {
    mode: 'first-pick-secure',
    headline: `First Pick — Kontrol Pool S+ (${count} S+ terbuka)`,
    detail: `Ban target khusus lawan atau hero S+ di luar pool ${activeTeamName} sambil menyisakan S+ andalan kita untuk Pick 1.`,
    openSPlusSlugs,
  };
}

/**
 * Smart Ban Helper: combines Opponent LCQ team notes + Second Pick S+ Full Deny/Trade logic +
 * First Pick A3 self-protection + active team signature protection + General Tier List.
 */
export function getBanHelperRecommendations(
  enemyRival: RivalTeam | null | undefined,
  ourSide: 'left' | 'right',
  unavailableSlugs: Set<string>,
  limit = 6,
  tierList?: CustomTierList | null,
  remainingOurBans = 3,
  routeFilter?: RouteName | 'All',
  pokemonOverrides?: PokemonOverridesMap | null,
  activeTeamName = 'Tim Kita',
  myTeam?: RivalTeam | null
): HelperRecommendation[] {
  const tierLookup = buildTierLookup(tierList);
  const strategy = getBanStrategyGuidance(
    ourSide,
    tierList,
    unavailableSlugs,
    remainingOurBans,
    activeTeamName
  );
  const openSPlusSet = new Set(strategy.openSPlusSlugs);

  const mySignatureSlugs = new Set<string>();
  if (myTeam) {
    for (const pl of myTeam.players) {
      for (const s of [...pl.priorityPicks.mustBan, ...pl.priorityPicks.primary]) {
        mySignatureSlugs.add(s);
      }
    }
  }

  const scoreMap = new Map<
    string,
    { score: number; reasons: string[]; tags: Set<HelperRecommendation['tags'][number]> }
  >();

  const addReason = (
    slug: string,
    weight: number,
    reason: string,
    tag: HelperRecommendation['tags'][number]
  ) => {
    if (unavailableSlugs.has(slug) || !POKEMON_BY_SLUG[slug]) return;
    // Trap guard: in leave-two-open mode (2 S+ left, 1 ban left), NEVER recommend banning one of the 2 open S+
    if (strategy.mode === 'leave-two-open' && openSPlusSet.has(slug)) return;
    const prev = scoreMap.get(slug) || { score: 0, reasons: [], tags: new Set() };
    prev.score += weight;
    prev.tags.add(tag);
    if (!prev.reasons.includes(reason)) prev.reasons.push(reason);
    scoreMap.set(slug, prev);
  };

  if (enemyRival) {
    const primarySideBans =
      ourSide === 'left' ? enemyRival.firstPickBans || [] : enemyRival.secondPickBans || [];
    const secondarySideBans =
      ourSide === 'left' ? enemyRival.secondPickBans || [] : enemyRival.firstPickBans || [];

    primarySideBans.forEach((slug, idx) => {
      addReason(
        slug,
        5.0 - idx * 0.2,
        `Target Ban ${ourSide === 'left' ? 'First Pick' : 'Second Pick'} #${idx + 1} (${enemyRival.name})`,
        'target-ban'
      );
    });

    (enemyRival.targetBans || []).forEach((slug) => {
      addReason(slug, 3.0, `Global Target Ban (${enemyRival.name})`, 'target-ban');
    });

    secondarySideBans.forEach((slug) => {
      addReason(slug, 2.2, `Target Ban sisi lain (${enemyRival.name})`, 'target-ban');
    });

    for (const pl of enemyRival.players) {
      const pLabel = `${pl.ign || `Player ${pl.slotNumber}`} (${pl.role})`;
      for (const s of pl.priorityPicks.mustBan) {
        addReason(s, 3.6, `Must Ban ${pLabel}`, 'target-ban');
      }
      for (const s of pl.priorityPicks.primary) {
        addReason(s, 2.1, `Priority Pick ${pLabel}`, 'target-ban');
      }
    }
  }

  // General Ban reference + Second Pick S+ priority boost + First Pick A3 / own-pool guard
  if (tierList) {
    for (const slug of tierList['S+'] || []) {
      if (ourSide === 'right') {
        if (strategy.mode === 'leave-two-open') continue;
        const sPlusWeight =
          strategy.mode === 'full-deny' ? TIER_META['S+'].banBonus : 4.2;
        const label =
          strategy.mode === 'full-deny'
            ? 'Second Pick: Full Deny S+'
            : 'Second Pick: Prioritas Ban / Trade S+';
        addReason(slug, sPlusWeight, label, 'tier-meta');
      } else {
        const isOwnSig = mySignatureSlugs.has(slug);
        if (strategy.mode === 'first-pick-trim-splus') {
          const baseTrimWeight = Math.max(TIER_META['S+'].banBonus, 6.5);
          const fpWeight = isOwnSig ? baseTrimWeight - 1.2 : baseTrimWeight;
          const label = 'First Pick: Wajib Ban 1 S+ (Cegah Lawan 2 S+)';
          if (!unavailableSlugs.has(slug) && POKEMON_BY_SLUG[slug]) {
            const prev = scoreMap.get(slug) || { score: 0, reasons: [], tags: new Set() };
            prev.score += fpWeight;
            prev.tags.add('tier-meta');
            // Prepend so the mandatory trim label always stays visible in reasons.slice(0, 3)
            prev.reasons = [
              label,
              ...(isOwnSig ? [`Pool ${activeTeamName} (Prioritas Lebih Rendah)`] : []),
              ...prev.reasons.filter((r) => r !== label),
            ];
            scoreMap.set(slug, prev);
          }
        } else {
          const isA3TwoLeft = strategy.openSPlusSlugs.length === 2 && remainingOurBans === 1;
          // On A3 with 2 S+ open, avoid recommending S+ bans above Tier S so B3 cannot deny the last S+!
          const baseFpWeight =
            strategy.openSPlusSlugs.length >= 2 && !isA3TwoLeft ? 3.2 : 0.8;
          const fpWeight = isOwnSig ? Math.min(baseFpWeight, 0.6) : baseFpWeight;
          const label = isOwnSig
            ? `Simpan untuk ${activeTeamName} (Pool S+)`
            : isA3TwoLeft
            ? 'Hindari Ban S+ di A3 (Jaga 1 S+)'
            : 'Acuan Umum: Tier S+';
          addReason(slug, fpWeight, label, 'tier-meta');
        }
      }
    }
    for (const slug of tierList.S || []) {
      addReason(slug, TIER_META.S.banBonus, 'Acuan Umum: Tier S', 'tier-meta');
    }
    for (const slug of tierList['A+'] || []) {
      addReason(slug, TIER_META['A+'].banBonus, 'Acuan Umum: Tier A+', 'tier-meta');
    }
  }

  const results: HelperRecommendation[] = [];
  for (const [slug, info] of scoreMap.entries()) {
    const rawP = POKEMON_BY_SLUG[slug];
    if (!rawP) continue;
    const p = applyPokemonOverride(rawP, pokemonOverrides);
    if (routeFilter && routeFilter !== 'All' && !p.routes.includes(routeFilter)) continue;
    results.push({
      pokemon: p,
      score: Number(info.score.toFixed(1)),
      reasons: info.reasons.slice(0, 3),
      tags: Array.from(info.tags),
      customTier: tierLookup.get(slug),
    });
  }

  results.sort((a, b) => {
    if (strategy.mode === 'first-pick-trim-splus') {
      const aOpenSPlus = openSPlusSet.has(a.pokemon.slug) ? 1 : 0;
      const bOpenSPlus = openSPlusSet.has(b.pokemon.slug) ? 1 : 0;
      if (aOpenSPlus !== bOpenSPlus) return bOpenSPlus - aOpenSPlus;
    }
    return b.score - a.score;
  });
  return results.slice(0, limit);
}

/**
 * Head-to-head lane & jungle matchup analyzer (Upper Route 2v2, Jungle 1v1, Lower Route 2v2).
 */
export function analyzeLaneMatchups(
  left: TeamAnalysis,
  right: TeamAnalysis,
  options?: {
    leftSetupsBySlug?: Record<string, PickSetup | undefined>;
    rightSetupsBySlug?: Record<string, PickSetup | undefined>;
    overrides?: PokemonOverridesMap | null;
  }
): LaneMatchupSummary[] {
  const routes: RouteName[] = ['Upper Route', 'Jungle', 'Lower Route'];
  const overrides = options?.overrides;
  const leftSetups = options?.leftSetupsBySlug;
  const rightSetups = options?.rightSetupsBySlug;

  return routes.map((route) => {
    const leftHeroes = left.routes[route] || [];
    const rightHeroes = right.routes[route] || [];

    if (leftHeroes.length === 0 || rightHeroes.length === 0) {
      return {
        route,
        leftHeroes,
        rightHeroes,
        advantage: 'even',
        edgeLabel: 'Belum lengkap',
        detail:
          leftHeroes.length === 0 && rightHeroes.length === 0
            ? `Belum ada hero di ${route}.`
            : `Tunggu lawan/tim mengisi slot ${route} untuk membandingkan matchup.`,
      };
    }

    const scoreSide = (
      sideHeroes: PokemonData[],
      oppHeroes: PokemonData[],
      sideSetups?: Record<string, PickSetup | undefined>,
      oppSetups?: Record<string, PickSetup | undefined>
    ) => {
      let s = 0;
      const notes: string[] = [];
      const early = sideHeroes.filter((h) => h.traits.includes('Early-game pressure')).length;
      const late = sideHeroes.filter((h) => h.traits.includes('Late-game scaling')).length;
      const poke = sideHeroes.filter(
        (h) => CORE_POKE_KITE_SLUGS.has(h.slug) || (h.role === 'Attacker' && h.traits.includes('Ranged Poke'))
      ).length;
      const cc = sideHeroes.filter((h) => h.strongTraits.includes('Hindrance')).length;
      const heal = sideHeroes.filter((h) => isTeamHealer(h, sideSetups?.[h.slug], overrides)).length;
      const objSecure = sideHeroes.filter((h) => h.traits.includes('Objective Secure')).length;

      if (route === 'Jungle') {
        s += early * 2.0 + objSecure * 1.1;
        const avgMob = sideHeroes.reduce((a, h) => a + h.stats.mobility, 0) / sideHeroes.length;
        const avgAtk = sideHeroes.reduce((a, h) => a + h.stats.attack, 0) / sideHeroes.length;
        s += (avgMob + avgAtk) / 90 - late * 0.8;
        if (early > 0) notes.push('Tempo gank cepat');
      } else {
        s += early * 2.0 - late * 0.8 + poke * 1.0 + cc * 0.9 + heal * 1.2 + objSecure * 0.7;
        if (early > 0) notes.push('Early pressure');
        if (heal > 0) notes.push('Sustain heal');
        if (poke > 0) notes.push('Poke range');
      }

      // Direct hero-vs-hero in-lane counter bonus
      for (const h of sideHeroes) {
        const ev = evaluateHeroMatchup(h, oppHeroes, sideHeroes, overrides, oppSetups, sideSetups);
        if (ev.hardCounterBonus > 0) {
          s += ev.hardCounterBonus * 0.7;
          notes.push(`${h.displayName} counter`);
        }
        if (ev.antiSynergyPenalty > 0) {
          s -= ev.antiSynergyPenalty * 0.4;
        }
      }
      return { score: s, notes: Array.from(new Set(notes)) };
    };

    const lRes = scoreSide(leftHeroes, rightHeroes, leftSetups, rightSetups);
    const rRes = scoreSide(rightHeroes, leftHeroes, rightSetups, leftSetups);
    const diff = lRes.score - rRes.score;

    if (Math.abs(diff) < 1.1) {
      return {
        route,
        leftHeroes,
        rightHeroes,
        advantage: 'even',
        edgeLabel: 'Imbang / Skill Matchup',
        detail:
          route === 'Jungle'
            ? 'Clear & gank tempo seimbang — fokus rotasi pertama & kontes Altaria.'
            : 'Kekuatan lane seimbang — siapa yang lebih rapi last-hit farm & secure Altaria unggul.',
      };
    }

    const advantage: 'left' | 'right' = diff > 0 ? 'left' : 'right';
    const winNotes = advantage === 'left' ? lRes.notes : rRes.notes;
    const winLabel = advantage === 'left' ? 'Unggul Tim Kiri' : 'Unggul Tim Kanan';
    const detail =
      winNotes.length > 0
        ? `${winLabel} (${winNotes.slice(0, 2).join(', ')}).`
        : `${winLabel} pada duel ${route}.`;

    return {
      route,
      leftHeroes,
      rightHeroes,
      advantage,
      edgeLabel: winLabel,
      detail,
    };
  });
}

/**
 * Predicts remaining open opponent player roles & their unpicked signature heroes from Notes Tim LCQ.
 */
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
        // Skip picks that conflict with enemy's own picked Mega/X/Y or global Scyther/Scizor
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
