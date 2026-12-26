import { FRONTLINE_LANE_BRUISER_SLUGS, UTILITY_SUPPORT_FLEX_SLUGS } from '../../data/synergies';
import type { PickSetup } from '../../types/draft';
import type { PokemonData, RouteName } from '../../types/pokemon';
import type { RouteAssignment } from './types';

export const DEDICATED_JUNGLER_SLUGS = new Set([
  'mimikyu', 'urshifu', 'scyther', 'greninja', 'cinderace', 'dragapult', 'glaceon', 'ceruledge',
  'leafeon', 'zoroark', 'dodrio', 'absol', 'gengar', 'talonflame',
  'zeraora', 'meowscarada', 'darkrai', 'rapidash', 'meowth', 'jolteon', 'morpeko',
]);

export const JUNGLE_FLEX_ALLROUNDER_SLUGS = new Set([
  'zacian', 'blaziken', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
  'dragonite', 'tyranitar', 'garchomp', 'gyarados', 'mega-gyarados',
  'mewtwox', 'moltres', 'palkia', 'pawmot', 'quaquaval', 'flareon',
]);

export const JUNGLE_FLEX_ATTACKER_SLUGS = new Set([
  'gardevoir', 'delphox', 'chandelure', 'mewtwoy',
  'decidueye', 'miraidon', 'inteleon', 'raichu', 'duraludon', 'latios',
  'zapdos', 'reshiram', 'yveltal', 'venusaur', 'typhlosion', 'toxtricity',
]);

export const HIGH_JUNGLE_ATTACKER_SLUGS = new Set([
  'gardevoir', 'delphox', 'chandelure', 'mewtwoy', 'decidueye', 'inteleon', 'miraidon', 'latios',
]);

export const TOP_FLEX_ATTACKER_SLUGS = new Set([
  'mew', 'pikachu', 'espeon', 'ninetales', 'cramorant', 'sylveon', 'armarouge',
]);

export const TOP_PREF_CARRY_SLUGS = new Set([
  'zacian', 'lucario', 'mega-lucario', 'tsareena', 'buzzwole', 'blaziken',
  'machamp', 'azumarill', 'scizor', 'dhelmise', 'aegislash', 'gyarados', 'mega-gyarados',
  'falinks', 'tinkaton', 'metagross', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
  'garchomp', 'tyranitar', 'dragonite', 'ceruledge', 'sirfetchd', 'pawmot', 'quaquaval',
  'feraligatr', 'empoleon', 'solgaleo', 'mewtwox', 'urshifu', 'mimikyu',
  'sylveon', 'armarouge', 'dodrio', 'flareon', 'moltres',
]);

const CARRY_SLOTS: RouteName[] = ['Jungle', 'Upper Route', 'Lower Route'];

export function isCarryDedicatedJungle(p: PokemonData): boolean {
  const isOnlyJungle = p.routes.length === 1 && p.routes[0] === 'Jungle';
  return (
    isOnlyJungle ||
    (p.routes.includes('Jungle') && (p.role === 'Speedster' || DEDICATED_JUNGLER_SLUGS.has(p.slug)))
  );
}

// Weighted bipartite solver over {Jungle, Upper Route, Lower Route}, honoring pinned overrides and Setting Hero routes.
export function solveCarrySlots(
  carries: PokemonData[],
  setupsBySlug?: Record<string, PickSetup | undefined>
): { jungleFilled: boolean; topCarryFilled: boolean; botCarryFilled: boolean } {
  if (carries.length === 0) {
    return { jungleFilled: false, topCarryFilled: false, botCarryFilled: false };
  }

  const slotAffinity = (p: PokemonData, slot: RouteName): number | null => {
    const pinned = setupsBySlug?.[p.slug]?.routeOverride;
    if (pinned) return pinned === slot ? 1000 : null;
    if (!p.routes.includes(slot)) return null;
    if (p.routes.length === 1) return 200;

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
    if (isCarryDedicatedJungle(p) && p.role !== 'Attacker') return 14;
    if (p.role === 'Attacker') return p.traits.includes('Late-game scaling') ? 72 : 58;
    return 18;
  };

  let bestCount = -1;
  let bestScore = -1;
  let bestMask = 0;

  const dfs = (idx: number, usedMask: number, count: number, score: number) => {
    if (idx === carries.length) {
      if (count > bestCount || (count === bestCount && score > bestScore)) {
        bestCount = count;
        bestScore = score;
        bestMask = usedMask;
      }
      return;
    }
    const p = carries[idx];
    if (count < 3) {
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        if ((usedMask & (1 << sIdx)) !== 0) continue;
        const aff = slotAffinity(p, CARRY_SLOTS[sIdx]);
        if (aff === null) continue;
        dfs(idx + 1, usedMask | (1 << sIdx), count + 1, score + aff);
      }
    }
    dfs(idx + 1, usedMask, count, score);
  };

  dfs(0, 0, 0, 0);

  return {
    jungleFilled: (bestMask & 1) !== 0,
    topCarryFilled: (bestMask & 2) !== 0,
    botCarryFilled: (bestMask & 4) !== 0,
  };
}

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

  // Keep a sole Bot-viable Attacker anchored in Lower Route when another carry can Jungle.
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

  // Trigger frontline bot anchor only once 2+ carries are picked so 4-pick drafts stay stable.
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
