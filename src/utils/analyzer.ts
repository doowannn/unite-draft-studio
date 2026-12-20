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
  HARD_DIVE_SLUGS,
  isTeamHealer,
  NON_HEALER_SUPPORT_SLUGS,
  OBJECTIVE_RIP_SLUGS,
  PEEL_PROTECTOR_SLUGS,
  PICKOFF_CATCH_SLUGS,
  resolveEffectivePokemon,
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
  mode: 'full-deny' | 'leave-two-open' | 'trade-splus' | 'first-pick-secure' | 'normal';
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
  'mewtwox', 'moltres', 'palkia',
]);

const JUNGLE_FLEX_ATTACKER_SLUGS = new Set([
  'gardevoir', 'delphox', 'chandelure', 'mewtwoy',
  'decidueye', 'miraidon', 'inteleon', 'raichu', 'duraludon', 'latios',
  'zapdos', 'reshiram', 'yveltal', 'venusaur',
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

export function assignRoutes(team: PokemonData[]): RouteAssignment {
  const result: RouteAssignment = {
    'Upper Route': [],
    Jungle: [],
    'Lower Route': [],
  };
  if (team.length === 0) return result;

  const remaining = [...team];

  const isSupportOrTankSlot = (p: PokemonData) =>
    p.role === 'Defender' || p.role === 'Supporter' || UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);

  // If the team has ONLY 1 Bot-viable Attacker and at least 1 Jungle-capable Speedster/All-Rounder
  // (or 2+ All-Rounder carries when nobody on the team has Jungle configured),
  // keep that sole Attacker in Lower Route instead of pulling it into Jungle.
  const botViableAttackers = team.filter(
    (p) => p.role === 'Attacker' && !(p.routes.length === 1 && p.routes[0] === 'Jungle')
  );
  const nonUtilityAllRounders = team.filter(
    (p) => p.role === 'All-Rounder' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  );
  const anyCarryHasJungle = team.some(
    (p) => !isSupportOrTankSlot(p) && p.routes.includes('Jungle')
  );
  const hasJungleMeleeCarry =
    team.some(
      (p) =>
        (p.role === 'Speedster' && (p.routes.includes('Jungle') || !anyCarryHasJungle)) ||
        (p.role === 'All-Rounder' &&
          !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug) &&
          p.routes.includes('Jungle'))
    ) ||
    (!anyCarryHasJungle && nonUtilityAllRounders.length >= 2);
  const soleBotAttackerSlug =
    botViableAttackers.length === 1 && hasJungleMeleeCarry ? botViableAttackers[0].slug : null;

  const jungleScore = (p: PokemonData) => {
    let s = 0;
    const isPureJungle = p.routes.length === 1 && p.routes[0] === 'Jungle';
    const hasJungleRoute = p.routes.includes('Jungle');

    // Primary law: strictly honor effective p.routes (including user's Setting Hero overrides!)
    if (isSupportOrTankSlot(p)) {
      s -= 120;
    } else if (isPureJungle) {
      s += 300;
    } else if (hasJungleRoute) {
      s += 150;
    }

    if (isSupportOrTankSlot(p)) {
      // Utility Stun (Suicune), Defenders, Supporters never take Jungle over carries
      s -= 40;
    } else if (p.role === 'Speedster') {
      s += 44;
    } else if (DEDICATED_JUNGLER_SLUGS.has(p.slug)) {
      s += 38;
    } else if (JUNGLE_FLEX_ATTACKER_SLUGS.has(p.slug) && hasJungleRoute) {
      s += 30;
    } else if (JUNGLE_FLEX_ALLROUNDER_SLUGS.has(p.slug)) {
      s += hasJungleRoute ? 22 : 14;
    } else if (p.role === 'Attacker' || p.role === 'All-Rounder') {
      s += 10;
    }

    if (soleBotAttackerSlug === p.slug && !isPureJungle) {
      s -= 30;
    }

    return s + p.stats.mobility * 0.12 + p.stats.attack * 0.12;
  };
  remaining.sort((a, b) => jungleScore(b) - jungleScore(a));
  const jungler = remaining.shift();
  if (jungler) result.Jungle.push(jungler);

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

  // Prioritize explicit single-lane overrides/routes first, then Supporter / Utility Flex (Suicune) -> Upper Route & Defender -> Lower Route
  const orderedSupportFrontline = [...tanksAndSupps].sort((a, b) => {
    const aSingle = a.routes.includes('Upper Route') !== a.routes.includes('Lower Route') ? 0 : 1;
    const bSingle = b.routes.includes('Upper Route') !== b.routes.includes('Lower Route') ? 0 : 1;
    if (aSingle !== bSingle) return aSingle - bSingle;
    const aIsSuppLike = a.role === 'Supporter' || UTILITY_SUPPORT_FLEX_SLUGS.has(a.slug);
    const bIsSuppLike = b.role === 'Supporter' || UTILITY_SUPPORT_FLEX_SLUGS.has(b.slug);
    if (aIsSuppLike === bIsSuppLike) {
      if (a.role === b.role) return 0;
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

  // Frontline Bruiser Bottom Anchor (e.g. Tsareena + Early Attacker when team runs 1 Support, 0 Defender, and 3 lane carries):
  // Keep Lower Route anchored with a Frontline Bruiser so Upper Support pairs with the Top carry cleanly.
  if (result['Lower Route'].length === 0 && result['Upper Route'].length === 1 && carries.length >= 3) {
    const hasLaneAttacker = carries.some((c) => c.role === 'Attacker');
    const botFrontCandidates = carries.filter(
      (c) =>
        FRONTLINE_LANE_BRUISER_SLUGS.has(c.slug) &&
        !(c.routes.includes('Upper Route') && !c.routes.includes('Lower Route'))
    );
    if (hasLaneAttacker && botFrontCandidates.length > 0) {
      botFrontCandidates.sort((a, b) => {
        // Tsareena is the premier Bottom Frontline bruiser; otherwise prefer bruisers without Upper Early Pressure lock
        const rank = (x: PokemonData) =>
          (x.slug === 'tsareena' ? 10 : 0) + (x.traits.includes('Early-game pressure') ? -2 : 2);
        return rank(b) - rank(a);
      });
      const botAnchor = botFrontCandidates[0];
      result['Lower Route'].push(botAnchor);
      const idx = carries.findIndex((c) => c.slug === botAnchor.slug);
      if (idx >= 0) carries.splice(idx, 1);
    }
  }

  // Carry Lane Affinity:
  // Positive score -> prefers Upper Route (Melee All-Rounders / stackers / early lane bullies)
  // Negative score -> prefers Lower Route (Ranged Attackers / scaling Bot carries paired with Defender)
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

  // Sort carries by strongest lane preference magnitude first (|affinity| descending) so e.g.
  // explicit single-lane overrides (±100) and strongest Bot scalers (Raichu -50) claim their lane before flex laners (Mew -32)
  const sortedCarries = [...carries].sort(
    (a, b) => Math.abs(carryTopAffinity(b)) - Math.abs(carryTopAffinity(a))
  );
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

    if (bigUniteHeroes.length >= 3) {
      strengths.push(`Kuat war 5v5 Rayquaza (${bigUniteHeroes.length} Big Unite)`);
    }
    if (corePokeHeroes.length >= 2) {
      strengths.push(
        `Poke & kiting jarak jauh kuat (${corePokeHeroes.slice(0, 2).map((p) => p.displayName).join('/')})`
      );
    }
    if (corePickoffHeroes.length >= 2) {
      strengths.push(
        `Pick-off / culik target sangat berbahaya (${corePickoffHeroes.slice(0, 2).map((p) => p.displayName).join('/')})`
      );
    }
    if (frontline >= 1) {
      strengths.push('Frontline & cek bush aman');
    }
    if (initiation >= 2) {
      strengths.push('Inisiasi engage war kuat');
    }
    if (peel >= 1 && recovery >= 1) {
      strengths.push('Peel & sustain carry terjaga');
    }
    if (secure >= 1) {
      strengths.push('Last-hit objektif kuat (Regi & Rayquaza)');
    }
    if (earlyCount >= 2 && lateCount >= 1 && pokemon.length >= 4) {
      strengths.push('Tempo Early–Late seimbang');
    }
    if (roleCounts.Defender === 2 && roleCounts.Supporter === 0) {
      strengths.push('Double Defender kuat kontrol area');
    }
    if (physicalCount >= 1 && specialCount >= 1 && pokemon.length >= 4) {
      strengths.push('Mix Physical & Special seimbang');
    }
    if (meleeCount >= 2 && rangedCount >= 1 && pokemon.length >= 4) {
      strengths.push('Jarak Melee & Ranged proporsional');
    }
    // Keep strengths ultra-concise (max 4 short bullets)
    strengths.splice(4);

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
    if (pokemon.length >= 4 && lateCount >= 3 && earlyCount === 0) {
      weaknesses.push({
        title: 'Terlalu Berat di Late Game (Minim Early Pressure)',
        explanation:
          'Terlalu banyak hero scaling tanpa early bully membuat tim rawan di-invade, kalah farm awal, dan kehilangan Regi pertama menit 7:00.',
        suggestion:
          'Sisipkan minimal 1–2 hero Early-game pressure (Mew, Mewtwo Y, Pikachu, Zacian, Leafeon, atau Snorlax) untuk menjaga tempo awal.',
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
    if (pokemon.length >= 4 && (physicalCount === 0 || specialCount === 0)) {
      const onlyType = physicalCount > 0 ? 'Physical' : 'Special';
      weaknesses.push({
        title: `Damage 100% ${onlyType}`,
        explanation: `Seluruh damage bertipe ${onlyType}, memudahkan tank lawan mengoptimalkan defensif (seperti ${
          onlyType === 'Special' ? 'Assault Vest / Sp.Def' : 'Defense / Rocky Helmet'
        }) untuk meredam output tim.`,
        suggestion: `Seimbangkan minimal 1–2 pick bertipe ${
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
    const resolved: TierRank =
      custom ||
      (String(p.tier || 'B').toUpperCase() === 'S+'
        ? 'S+'
        : String(p.tier || 'B').toUpperCase() === 'S'
        ? 'S'
        : String(p.tier || 'B').toUpperCase() === 'A+'
        ? 'A+'
        : String(p.tier || 'B').toUpperCase().startsWith('A')
        ? 'A'
        : String(p.tier || 'B').toUpperCase().startsWith('B')
        ? 'B'
        : 'C');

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

    // 2. Composition & Role Balance (0 - 30 pts) with strict role-stacking penalties
    const utilitySupportFlexCount = pokemon.filter((p) => UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)).length;
    const carryCount =
      roleCounts.Attacker +
      roleCounts.Speedster +
      roleCounts['All-Rounder'] -
      utilitySupportFlexCount;
    const tankSuppCount = roleCounts.Supporter + roleCounts.Defender + utilitySupportFlexCount;
    const roleStackPenalty =
      (roleCounts.Supporter >= 3 ? 22 : roleCounts.Supporter === 2 ? 8 : 0) +
      (roleCounts.Defender >= 3 ? 14 : 0) +
      (tankSuppCount >= 3 && roleCounts.Supporter < 3 && roleCounts.Defender < 3 && utilitySupportFlexCount >= 1
        ? 14
        : 0) +
      (pokemon.length >= 4 && carryCount < 2 ? 14 : 0) +
      (pokemon.length >= 4 && roleCounts.Attacker + roleCounts.Speedster >= 4 ? 10 : 0);

    const effectiveSupportCount = roleCounts.Supporter + utilitySupportFlexCount;
    const supportUtilityPts =
      tankSuppCount >= 3
        ? 2
        : effectiveSupportCount === 1
        ? 6
        : roleCounts.Supporter === 1 && utilitySupportFlexCount >= 1
        ? 6
        : roleCounts.Defender === 2 && effectiveSupportCount === 0
        ? 5
        : roleCounts.Supporter >= 2
        ? 2
        : 0;

    const hasFrontline = (traitCounts['Frontline durability'] || 0) >= 1;
    const bigUniteCount = pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug)).length;
    // Tactical non-healer hard-engage comps (e.g. Psyduck + Snorlax) are valid pro comps:
    // don't heavily deduct compScore for 'Tanpa Healer Tim' when the team has strong hard engage (initiation >= 2)
    const hasTacticalOnlyNoHealer =
      weaknesses.some((w) => w.title.includes('Tanpa Healer Tim')) &&
      (traitCounts['Teamfight initiation'] || 0) >= 2;
    const penalizedWeaknessCount = weaknesses.length - (hasTacticalOnlyNoHealer ? 1 : 0);
    const rawCompScore =
      (hasFrontline ? 7 : 0) +
      supportUtilityPts +
      (meleeCount >= 1 && rangedCount >= 1 ? 5 : 1) +
      (physicalCount >= 1 && specialCount >= 1 ? 4 : 1) +
      ((traitCounts['Objective Secure'] || 0) >= 1 ? 4 : 0) +
      ((traitCounts['Teamfight initiation'] || 0) >= 1 ? 4 : 0) +
      (bigUniteCount >= 2 ? 2 : 0) -
      penalizedWeaknessCount * 3 -
      roleStackPenalty;
    const compScore = Math.max(0, Math.min(30, rawCompScore));

    // 3. 6-Stat Baseline (0 - 20 pts)
    const avgStat =
      (stats.attack + stats.durability + stats.cc + stats.mobility + stats.objectives + stats.teamfight) / 6;
    const statScore = (avgStat / 100) * 20;

    // 4. Active Synergy & Combo Bonus (0 - 10 pts)
    const topSynergySum = activeSynergies.slice(0, 3).reduce((acc, s) => acc + s.score, 0);
    const synergyScore = Math.min(10, topSynergySum * 1.35);

    const extraPenalty = Math.round(roleStackPenalty * 0.65);
    const rawTotal = metaScore + compScore + statScore + synergyScore - extraPenalty;
    overallScore = Math.max(20, Math.min(98, Math.round(rawTotal)));
    scoreBreakdown = {
      meta: Math.round(metaScore),
      comp: Math.round(compScore),
      stats: Math.round(statScore),
      synergy: Math.round(synergyScore),
      penalty: extraPenalty,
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
    routes: assignRoutes(pokemon),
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

export function analyzeMatchupAgainst(enemy: TeamAnalysis): MatchupInsight[] {
  if (enemy.pokemon.length === 0) return [];
  const insights: MatchupInsight[] = [];
  const traitMap = Object.fromEntries(enemy.traits.map((t) => [t.key, t.count]));

  const diveThreat = (enemy.roleCounts.Speedster || 0) + (traitMap['Mobility'] || 0);
  const enemyHasAssassins = enemy.pokemon.some((p) => ASSASSIN_SLUGS.has(p.slug));
  if (diveThreat >= 3 || (enemy.roleCounts.Speedster >= 1 && enemy.meleeCount >= 3) || enemyHasAssassins) {
    insights.push({
      title: 'Lawan Banyak Diver / Assassin Mobilitas Tinggi',
      detail:
        'Nilai lock-target (Pikachu, Machamp, Mimikyu, Morpeko, Rapidash, Mega Charizard X, Slowbro, Umbreon) & Ally protection meningkat tajam untuk menghentikan diver mereka.',
      recommendedTraits: ['Ally protection', 'Hindrance', 'Frontline durability'],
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

  const enemyCorePokes = enemy.pokemon.filter((p) => CORE_POKE_KITE_SLUGS.has(p.slug));
  if (enemyCorePokes.length >= 1 || (traitMap['Ranged Poke'] || 0) >= 2) {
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
    const edge = hasEnemy && enemyCC <= 2;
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
      (edge ? 2.3 : 0);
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
    const edge = hasEnemy && enemyLate >= 2;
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
    // Avoid pairing Flip Secure redundantly right below RIP Objective when RIP already has secure edge
    if (
      c.item.key === 'flip-secure' &&
      picked.some((p) => p.key === 'rip-objective' && p.isMatchupEdge)
    ) {
      continue;
    }
    picked.push(c.item);
  }
  return picked;
}

/**
 * Automated matchup build audit: recommends key counter held/battle items based on enemy comp.
 */
export function getMatchupItemAudit(
  ally: TeamAnalysis,
  enemy?: TeamAnalysis | null
): ItemAuditSuggestion[] {
  if (ally.pokemon.length === 0 || !enemy || enemy.pokemon.length === 0) return [];
  const items: ItemAuditSuggestion[] = [];
  const enemyTrait = (k: PokemonTrait) => enemy.traits.find((t) => t.key === k)?.count || 0;
  const enemyStrongCC = enemy.traits.find((t) => t.key === 'Hindrance')?.strongCount || 0;

  const enemySustain = enemyTrait('Recovery') + enemyTrait('Shield');
  if (enemySustain >= 3 || enemy.pokemon.some((p) => ['clefable', 'blissey', 'goodra', 'trevenant', 'scizor', 'comfey'].includes(p.slug))) {
    items.push({
      item: 'Curse Bangle / Curse Incense',
      reason: 'Potong heal/sustain tinggi lawan saat skirmish & war Rayquaza.',
      severity: enemySustain >= 3 ? 'must' : 'recommended',
    });
  }

  if (enemyTrait('Hindrance') >= 3 || enemyStrongCC >= 2) {
    items.push({
      item: 'Full Heal',
      reason: 'Wajib untuk carry melee/diver agar tidak langsung mati terkena rantai CC lawan.',
      severity: enemyStrongCC >= 2 ? 'must' : 'recommended',
    });
  }

  if (enemy.specialCount >= 4) {
    items.push({
      item: 'Assault Vest',
      reason: 'Lawan dominan Special Attack — sangat efektif di Defender / frontline.',
      severity: 'recommended',
    });
  }

  if (
    ally.roleCounts.Supporter >= 1 ||
    ally.roleCounts.Defender >= 1 ||
    ally.pokemon.some((p) => UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug))
  ) {
    items.push({
      item: 'Exp. Share',
      reason: 'Pastikan Upper Support / Utility (Suicune/Psyduck) / Defender membawa Exp. Share untuk akselerasi level carry.',
      severity: 'recommended',
    });
  }

  return items.slice(0, 3);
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

export function getDraftPickPhaseInfo(allyAnalysis: TeamAnalysis): DraftPickPhaseInfo {
  const count = allyAnalysis.pokemon.length;
  const phase: DraftPickPhaseInfo['phase'] = count <= 1 ? 'early' : count <= 3 ? 'mid' : 'last';
  const phaseLabel =
    phase === 'early'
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

  // Exact 3-slot carry route solver (Jungle / Top Carry / Bot Carry) honoring Setting Hero overrides!
  const carries = allyAnalysis.pokemon.filter((p) => !isSupportOrTank(p));
  const isOnlyJungle = (p: PokemonData) => p.routes.length === 1 && p.routes[0] === 'Jungle';
  const isOnlyTop = (p: PokemonData) => p.routes.length === 1 && p.routes[0] === 'Upper Route';
  const isOnlyBot = (p: PokemonData) => p.routes.length === 1 && p.routes[0] === 'Lower Route';
  const isDedicatedJungle = (p: PokemonData) =>
    isOnlyJungle(p) || p.role === 'Speedster' || DEDICATED_JUNGLER_SLUGS.has(p.slug);
  const canJungle = (p: PokemonData) => p.routes.includes('Jungle');
  const isTopPreferred = (p: PokemonData) =>
    isOnlyTop(p) ||
    (p.routes.includes('Upper Route') &&
      !isDedicatedJungle(p) &&
      (p.role === 'All-Rounder' || TOP_PREF_CARRY_SLUGS.has(p.slug)));
  const isBotPreferred = (p: PokemonData) =>
    isOnlyBot(p) ||
    (p.routes.includes('Lower Route') && !isOnlyJungle(p) && p.role === 'Attacker');

  const dedicatedJunglers = carries.filter(isDedicatedJungle);
  const topPreferredCarries = carries.filter(isTopPreferred);
  const botPreferredCarries = carries.filter(isBotPreferred);
  const jungleCapableCarries = carries.filter(canJungle);

  // Jungle is filled if:
  // - a dedicated Jungler / Speedster / Pure-Jungle hero is picked, OR
  // - 2+ Top-preferred carries (e.g. Zacian + Moltres) or 2+ Bot-preferred carries (e.g. Gardevoir + Pikachu)
  //   are picked and at least one of them can Jungle (forcing one into Jungle & one into Lane!), OR
  // - all 3 carry slots are already picked
  const jungleFilled =
    dedicatedJunglers.length >= 1 ||
    (jungleCapableCarries.length >= 1 &&
      (topPreferredCarries.length >= 2 || botPreferredCarries.length >= 2 || carries.length >= 3)) ||
    carries.length >= 3;

  // Top Carry is filled if:
  // - an explicit Upper-only carry is picked (e.g. Moltres / Feraligatr in Setting Hero), OR
  // - 2+ Top-preferred carries are picked (e.g. Zacian + Moltres -> one Top, one Jungle!), OR
  // - a lane-only Top carry (cannot Jungle) is picked (e.g. Feraligatr / Tsareena), OR
  // - a Top-preferred carry is picked alongside a DIFFERENT hero already filling Jungle (e.g. Mimikyu + Blaziken)
  const topCarryFilled =
    carries.some(isOnlyTop) ||
    topPreferredCarries.length >= 2 ||
    topPreferredCarries.some((c) => !canJungle(c)) ||
    (topPreferredCarries.length >= 1 &&
      dedicatedJunglers.some((j) => !topPreferredCarries.some((t) => t.slug === j.slug))) ||
    carries.length >= 3;

  // Bot Carry is filled if:
  // - an explicit Lower-only carry is picked (e.g. Espeon / Mewtwo Y / Pikachu in Setting Hero), OR
  // - 2+ Bot-preferred carries are picked, OR
  // - a lane-only Bot Attacker (cannot Jungle) is picked (e.g. Pikachu / Espeon), OR
  // - a Bot-preferred Attacker is picked alongside a DIFFERENT hero already filling Jungle (e.g. Mimikyu + Mewtwo Y)
  const botCarryFilled =
    carries.some(isOnlyBot) ||
    botPreferredCarries.length >= 2 ||
    botPreferredCarries.some((c) => !canJungle(c)) ||
    (botPreferredCarries.length >= 1 &&
      (dedicatedJunglers.some((j) => !botPreferredCarries.some((b) => b.slug === j.slug)) ||
        (jungleFilled && topPreferredCarries.length >= 2))) ||
    carries.length >= 3;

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
  const enemyInsights = analyzeMatchupAgainst(enemyAnalysis);
  const phaseInfo = getDraftPickPhaseInfo(allyAnalysis);

  const counterTraits = new Set<PokemonTrait>();
  for (const ins of enemyInsights) {
    for (const t of ins.recommendedTraits) counterTraits.add(t);
  }

  const allyUtilityFlexCount = allyAnalysis.pokemon.filter((p) =>
    UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  ).length;
  const allyTankSuppCount =
    allyAnalysis.roleCounts.Supporter + allyAnalysis.roleCounts.Defender + allyUtilityFlexCount;

  // Slot-aware indexing of Active Team player pool:
  // Disable pool bonuses for roles/lanes that are already filled!
  const isPlayerSlotOpen = (playerRoleRaw: string): boolean => {
    const r = playerRoleRaw.toLowerCase();
    if (r.includes('jung') || r.includes('center')) return !phaseInfo.jungleFilled;
    if (r.includes('top') || r.includes('upper')) return !phaseInfo.topCarryFilled;
    if (r.includes('bot') || r.includes('lower')) return !phaseInfo.botCarryFilled;
    if (r.includes('supp')) return !phaseInfo.upperSupportFilled && allyTankSuppCount < 2;
    if (r.includes('def')) {
      return !phaseInfo.lowerTankFilled && allyTankSuppCount < 2;
    }
    return true;
  };

  const myPoolInfo = new Map<string, { weight: number; label: string }>();
  if (context?.myTeam) {
    for (const pl of context.myTeam.players) {
      if (!isPlayerSlotOpen(pl.role || '')) continue;
      const pLabel = `${pl.ign || `P${pl.slotNumber}`} (${pl.role})`;
      for (const s of pl.priorityPicks.mustBan) {
        if (!myPoolInfo.has(s) || myPoolInfo.get(s)!.weight < 2.6) {
          myPoolInfo.set(s, { weight: 2.6, label: `Signature ${context.myTeam.name}: ${pLabel}` });
        }
      }
      for (const s of pl.priorityPicks.primary) {
        if (!myPoolInfo.has(s) || myPoolInfo.get(s)!.weight < 2.1) {
          myPoolInfo.set(s, { weight: 2.1, label: `Priority ${context.myTeam.name}: ${pLabel}` });
        }
      }
      for (const s of pl.priorityPicks.comfort) {
        if (!myPoolInfo.has(s) || myPoolInfo.get(s)!.weight < 1.3) {
          myPoolInfo.set(s, { weight: 1.3, label: `Comfort ${context.myTeam.name}: ${pLabel}` });
        }
      }
    }
  }

  // Role-aware Enemy LCQ team priority picks for Deny / Steal value
  const enemyPhaseInfo = getDraftPickPhaseInfo(enemyAnalysis);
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

  const baseCandidates = POKEMON_LIST.map((p) =>
    resolveEffectivePokemon(p, undefined, context?.pokemonOverrides)
  ).filter((p) => {
    if (unavailableSlugs.has(p.slug)) return false;
    if (roleFilter && roleFilter !== 'All' && p.role !== roleFilter) return false;
    if (routeFilter && routeFilter !== 'All' && !p.routes.includes(routeFilter)) return false;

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
      context?.enemySetupsBySlug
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

    // 0b. Hero-vs-Hero Counter & Anti-Synergy (on Last Pick, avoiding enemy counters weighs heavier than forcing a counter)
    if (matchup.hardCounterBonus > 0) {
      const weighted = matchup.hardCounterBonus * hardCounterMult;
      score += weighted;
      tags.add('hard-counter');
      tags.add('counter');
      for (const r of matchup.hardCounterReasons) {
        reasons.push(`${r} +${weighted.toFixed(1)}`);
      }
    }
    if (matchup.antiSynergyPenalty > 0) {
      const penaltyMult = phaseInfo.phase === 'last' ? 1.45 : 1.0;
      score -= matchup.antiSynergyPenalty * penaltyMult;
      if (phaseInfo.phase === 'last' && matchup.antiSynergyPenalty >= 3.0) {
        effectiveBlocked = true;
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

    // 4. Exact 5-Slot Route-Aware Fill & Composition Gap Bonuses
    const isUtilityFlexHero = UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug);
    const isCandidateTankOrSupp =
      p.role === 'Supporter' || p.role === 'Defender' || isUtilityFlexHero;
    const isPrimaryJungler =
      !isCandidateTankOrSupp &&
      (p.role === 'Speedster' ||
        (p.routes.length === 1 && p.routes[0] === 'Jungle') ||
        DEDICATED_JUNGLER_SLUGS.has(p.slug));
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
      // Strongly penalize redundant junglers once Jungle is already filled (e.g. Zacian + Moltres)
      score -= p.role === 'Speedster' ? 5.0 : 3.8;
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
      else if (allyAnalysis.roleCounts.Attacker >= 2 && p.role === 'Attacker') score -= 4.5;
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
    } else {
      const tierBoost = p.tier.startsWith('S') ? 1.0 : p.tier.startsWith('A') ? 0.6 : 0.2;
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
      customTier,
    };
  };

  const evaluated = baseCandidates.map(evaluateCandidate);

  // Strict pass: apply hard-block anti-synergies & Meta-Tier-Dominant filtering (no B/C; A & untiered only with strong reason)
  const primaryPool = evaluated.filter((item) => {
    if (isGeneralRoleFilter && item.blocked) return false;
    if (enforceMetaTierFilter) {
      const t = item.customTier;
      if (t === 'B' || t === 'C') return false;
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

  // Guardrailed S+ top pinning: always pin open S+ on Pick 1-3; on Pick 4-5 guard against fatal comp breaks
  const canPinSPlus = (item: (typeof evaluated)[number]): boolean => {
    if (item.customTier !== 'S+') return false;
    if (allyAnalysis.pokemon.length <= 2) return true;
    const p = item.rec.pokemon;
    // At Pick 5 with 0 Frontline, don't pin a non-frontline S+ ahead of a needed Frontline
    if (allyAnalysis.pokemon.length >= 4 && !phaseInfo.frontlineFilled && !p.traits.includes('Frontline durability')) {
      return false;
    }
    // Don't pin a 3rd Attacker or redundant Jungler when Jungle is already filled
    if (allyAnalysis.roleCounts.Attacker >= 2 && p.role === 'Attacker') return false;
    if (phaseInfo.jungleFilled && (p.role === 'Speedster' || DEDICATED_JUNGLER_SLUGS.has(p.slug))) {
      return false;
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

  return [...primaryPool, ...fallbackPool].slice(0, limit).map((x) => x.rec);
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

  // First Pick (left) logic
  if (count === 1) {
    const heroName = POKEMON_BY_SLUG[openSPlusSlugs[0]]?.displayName || openSPlusSlugs[0];
    return {
      mode: 'first-pick-secure',
      headline: `First Pick — Amankan S+ (${heroName})`,
      detail: `Tersisa 1 hero S+ terbuka (${heroName}). Jangan di-ban jika ${activeTeamName} ingin langsung mengambilnya di Pick 1; fokus ban target lawan.`,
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
 * Smart Ban Helper: combines Opponent LCQ team notes + Second Pick S+ Full Deny/Trade logic + General Tier List.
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
  activeTeamName = 'Tim Kita'
): HelperRecommendation[] {
  const tierLookup = buildTierLookup(tierList);
  const strategy = getBanStrategyGuidance(
    ourSide,
    tierList,
    unavailableSlugs,
    remainingOurBans,
    activeTeamName
  );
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

  // General Ban reference + Second Pick S+ priority boost
  if (tierList) {
    for (const slug of tierList['S+'] || []) {
      if (ourSide === 'right') {
        // When in leave-two-open mode (2 S+ open, 1 ban left), DO NOT boost S+ bans!
        if (strategy.mode === 'leave-two-open') continue;
        const sPlusWeight =
          strategy.mode === 'full-deny' ? TIER_META['S+'].banBonus : 4.2;
        const label =
          strategy.mode === 'full-deny'
            ? 'Second Pick: Full Deny S+'
            : 'Second Pick: Prioritas Ban / Trade S+';
        addReason(slug, sPlusWeight, label, 'tier-meta');
      } else {
        // First pick only suggests S+ bans when multiple S+ are open (staying above Tier S general banBonus)
        const fpWeight = strategy.openSPlusSlugs.length >= 2 ? 3.2 : 0.8;
        addReason(slug, fpWeight, 'Acuan Umum: Tier S+', 'tier-meta');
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

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
