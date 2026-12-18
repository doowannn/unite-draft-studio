import type { BanCount, DraftSet, DraftTurn } from '../types/draft';

/**
 * Generates exact tournament draft order:
 * - Bans: alternating A1, B1, A2, B2, (A3, B3)
 * - Picks: 1-2-2-2-2-1 snake order
 *   A1 -> B1, B2 -> A2, A3 -> B3, B4 -> A4, A5 -> B5
 */
export function buildDraftOrder(banCount: BanCount): DraftTurn[] {
  const turns: DraftTurn[] = [];

  for (let i = 0; i < banCount; i++) {
    turns.push({ phase: 'ban', side: 'left', index: i, label: `Tim Kiri Ban ${i + 1}` });
    turns.push({ phase: 'ban', side: 'right', index: i, label: `Tim Kanan Ban ${i + 1}` });
  }

  const pickSequence: Array<{ side: 'left' | 'right'; index: number }> = [
    { side: 'left', index: 0 },
    { side: 'right', index: 0 },
    { side: 'right', index: 1 },
    { side: 'left', index: 1 },
    { side: 'left', index: 2 },
    { side: 'right', index: 2 },
    { side: 'right', index: 3 },
    { side: 'left', index: 3 },
    { side: 'left', index: 4 },
    { side: 'right', index: 4 },
  ];

  for (const p of pickSequence) {
    turns.push({
      phase: 'pick',
      side: p.side,
      index: p.index,
      label: `${p.side === 'left' ? 'Tim Kiri' : 'Tim Kanan'} Pick ${p.index + 1}`,
    });
  }

  return turns;
}

export function createEmptySet(index: number, banCount: BanCount): DraftSet {
  return {
    id: `set-${Date.now()}-${index}`,
    name: `Set ${index + 1}`,
    leftBans: Array(banCount).fill(null),
    rightBans: Array(banCount).fill(null),
    leftPicks: Array(5).fill(null),
    rightPicks: Array(5).fill(null),
    setups: {},
  };
}

export function getNextDraftTurn(set: DraftSet, banCount: BanCount): DraftTurn | null {
  const order = buildDraftOrder(banCount);
  for (const turn of order) {
    if (turn.phase === 'ban') {
      const arr = turn.side === 'left' ? set.leftBans : set.rightBans;
      if (!arr[turn.index]) return turn;
    } else {
      const arr = turn.side === 'left' ? set.leftPicks : set.rightPicks;
      if (!arr[turn.index]) return turn;
    }
  }
  return null;
}

export function getTakenInSet(set: DraftSet): Set<string> {
  const taken = new Set<string>();
  for (const s of [...set.leftBans, ...set.rightBans, ...set.leftPicks, ...set.rightPicks]) {
    if (s) taken.add(s);
  }
  return taken;
}

/**
 * In All-Star / Fearless mode, any Pokémon picked in earlier sets cannot be picked again.
 */
export function getFearlessLockedSlugs(sets: DraftSet[], activeSetIndex: number): Set<string> {
  const locked = new Set<string>();
  for (let i = 0; i < activeSetIndex; i++) {
    const prev = sets[i];
    if (!prev) continue;
    for (const slug of [...prev.leftPicks, ...prev.rightPicks]) {
      if (slug) locked.add(slug);
    }
  }
  return locked;
}
