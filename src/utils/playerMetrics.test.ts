import { describe, expect, it } from 'vitest';
import type { PlayerMatchEntry } from '../types/player';
import { computeModeRecentSummary, derivePoolStatsForSync, formatCompactDamage } from './playerMetrics';

function makeMatch(
  idx: number,
  overrides: Partial<PlayerMatchEntry> = {}
): PlayerMatchEntry {
  return {
    id: `m-${idx}`,
    result: idx % 2 === 0 ? 'win' : 'loss',
    mode: 'Ranked',
    pokemonSlug: 'blaziken',
    kills: 8,
    assists: 6,
    score: 120,
    damageDealt: 80000,
    source: 'manual',
    ...overrides,
  };
}

describe('playerMetrics', () => {
  it('enforces a strict 20-match cap for recent summaries', () => {
    const matches: PlayerMatchEntry[] = Array.from({ length: 25 }, (_, i) =>
      makeMatch(i, {
        pokemonSlug: i < 20 ? 'zoroark' : 'pikachu',
        result: i < 20 ? 'win' : 'loss',
      })
    );

    const summary = computeModeRecentSummary(matches, 'Ranked', 20);
    expect(summary.totalMatches).toBe(20);
    expect(summary.wins).toBe(20);
    expect(summary.losses).toBe(0);
    expect(summary.winRate).toBe(100);
    expect(summary.streaks).toEqual({ currentWin: 20, currentLoss: 0, bestWin: 20 });
    expect(summary.modeCounts.Ranked).toBe(25);
    expect(summary.mostUsedPokemon).toHaveLength(1);
    expect(summary.mostUsedPokemon[0].slug).toBe('zoroark');
  });

  it('isolates modes and ranks Most Used Pokémon by games then win rate', () => {
    const matches: PlayerMatchEntry[] = [
      makeMatch(1, { mode: 'Ranked', pokemonSlug: 'zacian', result: 'win', kills: 10, assists: 5, move1: 'Metal Claw', move2: 'Agility', battleItem: 'Eject Button' }),
      makeMatch(2, { mode: 'Ranked', pokemonSlug: 'zacian', result: 'win', kills: 12, assists: 7, move1: 'Metal Claw', move2: 'Agility', battleItem: 'Eject Button' }),
      makeMatch(3, { mode: 'Ranked', pokemonSlug: 'blaziken', result: 'loss', kills: 6, assists: 4 }),
      makeMatch(4, { mode: 'Ranked', pokemonSlug: 'umbreon', result: 'win', kills: 3, assists: 15 }),
      makeMatch(5, { mode: 'Tournament', pokemonSlug: 'eldgoss', result: 'win' }),
      makeMatch(6, { mode: 'Tournament', pokemonSlug: 'blissey', result: 'loss' }),
      makeMatch(7, { mode: 'Quick', pokemonSlug: 'pikachu', result: 'win' }),
      makeMatch(8, { mode: 'Custom', pokemonSlug: 'lucario', result: 'loss' }),
    ];

    const ranked = computeModeRecentSummary(matches, 'Ranked', 20);
    expect(ranked.totalMatches).toBe(4);
    expect(ranked.modeCounts.Tournament).toBe(2);
    expect(ranked.modeCounts.Quick).toBe(1);
    expect(ranked.modeCounts.Custom).toBe(1);
    expect(ranked.modeCounts.All).toBe(8);
    expect(ranked.mostUsedPokemon.map((p) => p.slug)).toEqual(['zacian', 'umbreon', 'blaziken']);
    expect(ranked.mostUsedPokemon[0].avgKills).toBe(11);
    expect(ranked.mostUsedPokemon[0].avgAssists).toBe(6);
    expect(ranked.mostUsedPokemon[0].topMoves).toEqual(['Metal Claw', 'Agility']);
    expect(ranked.mostUsedPokemon[0].topBattleItem).toBe('Eject Button');
    expect(ranked.mostUsedPokemon[0].sharePct).toBe(50);

    const custom = computeModeRecentSummary(matches, 'Custom', 20);
    expect(custom.totalMatches).toBe(1);
    expect(custom.streaks).toEqual({ currentWin: 0, currentLoss: 1, bestWin: 0 });
  });

  it('handles empty matches cleanly and formats compact damage', () => {
    const empty = computeModeRecentSummary([], 'Tournament', 20);
    expect(empty.totalMatches).toBe(0);
    expect(empty.winRate).toBeUndefined();
    expect(empty.avgKills).toBeUndefined();
    expect(empty.mostUsedPokemon).toEqual([]);
    expect(empty.streaks).toEqual({ currentWin: 0, currentLoss: 0, bestWin: 0 });

    expect(formatCompactDamage(147200)).toBe('147k');
    expect(formatCompactDamage(4500)).toBe('4.5k');
    expect(formatCompactDamage(950)).toBe('950');
    expect(formatCompactDamage(undefined)).toBe('-');

    const derived = derivePoolStatsForSync({
      id: 'sp-1',
      trainerId: '123',
      ign: 'Test',
      pokemonStats: [],
      matches: [makeMatch(1, { pokemonSlug: 'zacian', result: 'win' })],
      notes: '',
      updatedAt: '2026-01-01T00:00:00Z',
    });
    expect(derived).toHaveLength(1);
    expect(derived[0].slug).toBe('zacian');
  });
});
