import { describe, expect, it } from 'vitest';
import { POKEMON_LIST } from '../data/pokemonCatalog';
import { buildDraftOrder, createEmptySet, getFearlessLockedSlugs, getNextDraftTurn } from './draftOrder';
import { analyzeMatchupAgainst, analyzeTeam, getDraftHelperRecommendations } from './analyzer';

describe('pokemonCatalog ordering', () => {
  it('sorts all 103 Pokemon by National Pokedex number ascending', () => {
    expect(POKEMON_LIST).toHaveLength(103);
    expect(POKEMON_LIST[0].slug).toBe('venusaur');
    expect(POKEMON_LIST[0].pokedexNumber).toBe(3);
    for (let i = 1; i < POKEMON_LIST.length; i++) {
      expect(POKEMON_LIST[i].pokedexNumber).toBeGreaterThanOrEqual(
        POKEMON_LIST[i - 1].pokedexNumber
      );
    }
  });
});

describe('draftOrder', () => {
  it('generates exact 3-ban alternating + 1-2-2-2-2-1 snake pick order (16 turns)', () => {
    const order = buildDraftOrder(3);
    expect(order).toHaveLength(16);
    expect(order.slice(0, 6).map((t) => `${t.phase}:${t.side}:${t.index}`)).toEqual([
      'ban:left:0',
      'ban:right:0',
      'ban:left:1',
      'ban:right:1',
      'ban:left:2',
      'ban:right:2',
    ]);
    expect(order.slice(6).map((t) => `${t.side}:${t.index}`)).toEqual([
      'left:0',
      'right:0',
      'right:1',
      'left:1',
      'left:2',
      'right:2',
      'right:3',
      'left:3',
      'left:4',
      'right:4',
    ]);
  });

  it('tracks fearless lockouts from previous sets', () => {
    const set1 = createEmptySet(0, 3);
    set1.leftPicks = ['pikachu', 'umbreon', 'blissey', 'zacian', 'venusaur'];
    set1.rightPicks = ['ho-oh', 'hoopa', 'leafeon', 'inteleon', 'mimikyu'];
    const set2 = createEmptySet(1, 3);

    const locked = getFearlessLockedSlugs([set1, set2], 1);
    expect(locked.size).toBe(10);
    expect(locked.has('pikachu')).toBe(true);
    expect(locked.has('hoopa')).toBe(true);
    expect(getNextDraftTurn(set2, 3)?.label).toBe('Tim Kiri Ban 1');
  });
});

describe('analyzer & draft helper', () => {
  it('scores balanced tournament comp higher than 5-attacker comp without frontline', () => {
    const balanced = analyzeTeam(['pikachu', 'zacian', 'leafeon', 'umbreon', 'blissey']);
    const squishy = analyzeTeam(['pikachu', 'cinderace', 'greninja', 'gardevoir', 'decidueye']);

    expect(balanced.overallScore).toBeGreaterThan(squishy.overallScore);
    expect(balanced.routes.Jungle).toHaveLength(1);
    expect(balanced.routes['Upper Route'].length + balanced.routes['Lower Route'].length).toBe(4);
    expect(squishy.missingElements).toContain('Frontline durability');
  });

  it('produces matchup insights and draft helper recommendations', () => {
    const diveEnemy = analyzeTeam(['zoroark', 'leafeon', 'dodrio', 'mimikyu', 'umbreon']);
    const insights = analyzeMatchupAgainst(diveEnemy);
    expect(insights.length).toBeGreaterThan(0);

    const recs = getDraftHelperRecommendations(
      ['pikachu', 'cinderace'],
      ['zoroark', 'leafeon', 'dodrio', 'mimikyu', 'umbreon'],
      new Set(['pikachu', 'cinderace', 'zoroark', 'leafeon', 'dodrio', 'mimikyu', 'umbreon']),
      'All',
      'All',
      5
    );
    expect(recs).toHaveLength(5);
    // Should prioritize Defender/Supporter frontline/peel
    expect(recs.some((r) => r.pokemon.role === 'Defender' || r.pokemon.role === 'Supporter')).toBe(true);
  });
});
