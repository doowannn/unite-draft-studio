import type { PokemonRole, RouteName } from '../../types/pokemon';
import type { TeamAnalysis } from '../../utils/analyzer';

export const ROLES: (PokemonRole | 'All')[] = [
  'All',
  'Attacker',
  'All-Rounder',
  'Speedster',
  'Defender',
  'Supporter',
];

export const ROUTE_CYCLE: (RouteName | undefined)[] = [
  undefined,
  'Upper Route',
  'Jungle',
  'Lower Route',
];

export const ROUTE_SHORT: Record<RouteName, { pill: string; mini: string }> = {
  'Upper Route': { pill: 'Top', mini: 'T' },
  Jungle: { pill: 'Jgl', mini: 'J' },
  'Lower Route': { pill: 'Bot', mini: 'B' },
};

export const BATTLE_ITEM_SHORT: Record<string, string> = {
  'Eject Button': 'Eject',
  'Full Heal': 'F.Heal',
  'X Speed': 'X-Spd',
  'Slow Smoke': 'Slow',
  Potion: 'Potion',
  'X Attack': 'X-Atk',
  'Shedinja Doll': 'Doll',
  'Goal-Getter': 'Goal',
  'Fluffy Tail': 'Tail',
};

export interface DraftSlotTarget {
  phase: 'ban' | 'pick';
  side: 'left' | 'right';
  index: number;
}

export function buildAssignedRouteMap(analysis: TeamAnalysis): Record<string, RouteName> {
  const map: Record<string, RouteName> = {};
  for (const r of ['Upper Route', 'Jungle', 'Lower Route'] as const) {
    for (const p of analysis.routes[r]) {
      map[p.slug] = r;
    }
  }
  return map;
}

export function getKeyHeldBadges(heldItems?: [string, string, string]): { label: string; cls: string }[] {
  if (!heldItems) return [];
  const badges: { label: string; cls: string }[] = [];
  const hasExp = heldItems.includes('Exp. Share');
  const hasCurse =
    heldItems.includes('Curse Bangle') || heldItems.includes('Curse Incense');
  if (hasExp) {
    badges.push({
      label: 'Exp',
      cls: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/35',
    });
  }
  if (hasCurse) {
    badges.push({
      label: 'Curse',
      cls: 'bg-rose-500/20 text-rose-200 border-rose-500/35',
    });
  }
  return badges;
}
