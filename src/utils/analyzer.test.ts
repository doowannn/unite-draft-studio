import { describe, expect, it } from 'vitest';
import { HELD_ITEMS } from '../data/items';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../data/pokemonCatalog';
import {
  evaluateHeroMatchup,
  evaluatePairSynergy,
  getConflictingSpeciesSlugs,
} from '../data/synergies';
import {
  buildDraftOrder,
  createEmptySet,
  getActiveDraftTurnBatch,
  getFearlessLockedSlugs,
  getNextDraftTurn,
} from './draftOrder';
import {
  analyzeMatchupAgainst,
  analyzeTeam,
  computeWinConditions,
  getBanHelperRecommendations,
  getBanStrategyGuidance,
  getDraftHelperRecommendations,
  getDraftPickPhaseInfo,
} from './analyzer';
import type { RivalTeam } from '../types/rival';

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

  it('returns both slots together on double-pick turns (e.g. Right Pick 1 & 2)', () => {
    const s = createEmptySet(0, 2);
    s.leftBans = ['hoopa', 'zacian'];
    s.rightBans = ['miraidon', 'blissey'];
    s.leftPicks[0] = 'umbreon';

    const batch = getActiveDraftTurnBatch(s, 2);
    expect(batch.map((t) => `${t.side}:${t.index}`)).toEqual(['right:0', 'right:1']);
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
    expect(squishy.weaknesses[0].title).toBeTruthy();
    expect(squishy.weaknesses[0].explanation.length).toBeGreaterThan(20);
    expect(squishy.weaknesses[0].suggestion.length).toBeGreaterThan(10);
  });

  it('produces matchup insights and notes-driven pick & ban helper recommendations', () => {
    const diveEnemy = analyzeTeam(['zoroark', 'leafeon', 'dodrio', 'mimikyu', 'umbreon']);
    const insights = analyzeMatchupAgainst(diveEnemy);
    expect(insights.length).toBeGreaterThan(0);

    const myTeam: RivalTeam = {
      id: 'my-skj',
      isMyTeam: true,
      name: 'Singkong Keju',
      tag: 'SKJ',
      stage: 'LCQ',
      threatLevel: 'High',
      players: [
        {
          id: 'p1',
          slotNumber: 1,
          ign: 'SkjTank',
          role: 'Defender',
          priorityPicks: { mustBan: ['slowbro'], primary: ['ho-oh'], comfort: [] },
          playerNotes: '',
        },
      ],
      targetBans: [],
      firstPickBans: [],
      secondPickBans: [],
      draftHabits: '',
      inGameHabits: '',
      firstPickPlan: '',
      secondPickPlan: '',
      counterPlan: '',
      updatedAt: '',
    };

    const enemyRival: RivalTeam = {
      ...myTeam,
      id: 'bocchi',
      isMyTeam: false,
      name: 'Bocchi',
      tag: 'BOC',
      firstPickBans: ['hoopa', 'miraidon'],
      players: [
        {
          id: 'b1',
          slotNumber: 1,
          ign: 'BocSupp',
          role: 'Supporter',
          priorityPicks: { mustBan: ['blissey'], primary: ['eldegoss'], comfort: [] },
          playerNotes: '',
        },
      ],
    };

    const recs = getDraftHelperRecommendations(
      ['pikachu', 'cinderace'],
      ['zoroark', 'leafeon'],
      new Set(['pikachu', 'cinderace', 'zoroark', 'leafeon']),
      'All',
      'All',
      5,
      { myTeam, enemyRival, ourSide: 'left' }
    );
    expect(recs).toHaveLength(5);
    expect(recs.some((r) => r.pokemon.slug === 'slowbro' && r.tags.includes('my-pool'))).toBe(true);

    const bansLeft = getBanHelperRecommendations(enemyRival, 'left', new Set(['pikachu']), 5, {
      'S+': ['zacian'],
      S: ['mimikyu'],
      'A+': [],
      A: [],
      B: [],
      C: [],
    });
    expect(bansLeft[0].pokemon.slug).toBe('hoopa');
    expect(bansLeft.some((b) => b.pokemon.slug === 'blissey')).toBe(true);

    // Second Pick ('right') strongly prioritizes banning open S+ (Full Deny S+)
    const bansRight = getBanHelperRecommendations(enemyRival, 'right', new Set(['pikachu']), 5, {
      'S+': ['zacian'],
      S: ['mimikyu'],
      'A+': [],
      A: [],
      B: [],
      C: [],
    });
    expect(bansRight[0].pokemon.slug).toBe('zacian');
    expect(bansRight[0].customTier).toBe('S+');

    // Even with NO enemy rival loaded, general Tier List S+/S/A+ powers Ban Helper
    const generalBans = getBanHelperRecommendations(null, 'left', new Set(), 5, {
      'S+': ['zacian', 'miraidon'],
      S: ['ho-oh'],
      'A+': ['umbreon'],
      A: [],
      B: [],
      C: [],
    });
    expect(generalBans.map((b) => b.pokemon.slug)).toEqual(['zacian', 'miraidon', 'ho-oh', 'umbreon']);
  });

  it('recommends Bruisers (Blaziken/Tsareena) and Auto-Attackers (Raichu/Urshifu) with Blissey synergy', () => {
    const blisseySetup = {
      move1: 'Safeguard',
      move2: 'Helping Hand',
      heldItems: ['', '', ''] as [string, string, string],
    };
    const urshifuSetup = {
      move1: 'Surging Strikes',
      move2: 'Liquidation',
      heldItems: ['', '', ''] as [string, string, string],
    };

    for (const partner of ['blaziken', 'tsareena', 'raichu', 'urshifu']) {
      const syn = evaluatePairSynergy(
        POKEMON_BY_SLUG.blissey,
        POKEMON_BY_SLUG[partner],
        blisseySetup,
        partner === 'urshifu' ? urshifuSetup : undefined
      );
      expect(syn).not.toBeNull();
      expect(syn!.score).toBeGreaterThanOrEqual(2.5);
    }

    const recs = getDraftHelperRecommendations(
      ['blissey', 'umbreon'],
      [],
      new Set(['blissey', 'umbreon']),
      'All',
      'All',
      15,
      { allySetupsBySlug: { blissey: blisseySetup } }
    );
    expect(recs.every((r) => r.tags.includes('synergy'))).toBe(true);
    expect(recs.some((r) => r.pokemon.slug === 'raichu' || r.pokemon.slug === 'blaziken')).toBe(true);
  });

  it('computes Second Pick S+ Full Deny vs Trade strategy and applies custom route overrides', () => {
    const tl3 = { 'S+': ['zacian', 'miraidon', 'hoopa'], S: [], 'A+': [], A: [], B: [], C: [] };
    const fullDeny = getBanStrategyGuidance('right', tl3, new Set(), 3);
    expect(fullDeny.mode).toBe('full-deny');

    const tl5 = {
      'S+': ['zacian', 'miraidon', 'hoopa', 'mewtwox', 'mewtwoy'],
      S: [],
      'A+': [],
      A: [],
      B: [],
      C: [],
    };
    const trade = getBanStrategyGuidance('right', tl5, new Set(), 3);
    expect(trade.mode).toBe('trade-splus');

    // Route override: force Blissey to Lower Route
    const custom = analyzeTeam(['blissey', 'pikachu'], {
      overrides: { blissey: { routes: ['Lower Route'] } },
    });
    expect(custom.pokemon.find((p) => p.slug === 'blissey')?.routes).toEqual(['Lower Route']);
  });

  it('penalizes balanced C-tier draft so weak heroes never get 90+ score', () => {
    const tierList = {
      'S+': ['blissey', 'blaziken', 'raichu'],
      S: ['umbreon', 'ho-oh'],
      'A+': [],
      A: [],
      B: [],
      C: ['greedent', 'sableye', 'cramorant', 'garchomp', 'wigglytuff'],
    };

    const weakBalanced = analyzeTeam(
      ['greedent', 'sableye', 'cramorant', 'garchomp', 'wigglytuff'],
      { tierList }
    );
    const metaBalanced = analyzeTeam(
      ['blissey', 'blaziken', 'raichu', 'umbreon', 'ho-oh'],
      { tierList }
    );

    expect(weakBalanced.overallScore).toBeLessThan(65);
    expect(metaBalanced.overallScore).toBeGreaterThanOrEqual(82);
    expect(metaBalanced.overallScore - weakBalanced.overallScore).toBeGreaterThanOrEqual(25);
  });

  it('penalizes 3-Supporter comp with clear weakness and stops suggesting Supporters once 1 is picked', () => {
    const threeSupp = analyzeTeam(['blissey', 'clefable', 'eldegoss', 'umbreon', 'raichu']);
    expect(threeSupp.overallScore).toBeLessThan(60);
    expect(threeSupp.weaknesses.some((w) => w.title.includes('Terlalu Banyak Supporter'))).toBe(true);

    const recsAfterBlissey = getDraftHelperRecommendations(
      ['blissey'],
      [],
      new Set(['blissey']),
      'All',
      'All',
      6
    );
    expect(recsAfterBlissey.every((r) => r.pokemon.role !== 'Supporter')).toBe(true);
  });

  it('assigns Supporter to Upper Route and Defender to Lower Route (and splits 2 Defenders)', () => {
    // Even when Defender is picked before Supporter
    const standard = analyzeTeam(['umbreon', 'blissey', 'leafeon', 'pikachu', 'zacian']);
    expect(standard.routes['Upper Route'].some((p) => p.slug === 'blissey')).toBe(true);
    expect(standard.routes['Lower Route'].some((p) => p.slug === 'umbreon')).toBe(true);

    // Double Defender splits across Lower and Upper
    const doubleTank = analyzeTeam(['umbreon', 'slowbro', 'leafeon', 'pikachu', 'blaziken']);
    const lowerDefs = doubleTank.routes['Lower Route'].filter((p) => p.role === 'Defender').length;
    const upperDefs = doubleTank.routes['Upper Route'].filter((p) => p.role === 'Defender').length;
    expect(lowerDefs).toBe(1);
    expect(upperDefs).toBe(1);

    // Explicit Setting Hero override (force Blissey to Lower Route) is still respected
    const overridden = analyzeTeam(['blissey', 'umbreon', 'leafeon', 'pikachu', 'zacian'], {
      overrides: { blissey: { routes: ['Lower Route'] } },
    });
    expect(overridden.routes['Lower Route'].some((p) => p.slug === 'blissey')).toBe(true);
  });

  it('stops recommending Supporters and Defenders once 2 Defenders are picked', () => {
    const recs = getDraftHelperRecommendations(
      ['umbreon', 'slowbro'],
      [],
      new Set(['umbreon', 'slowbro']),
      'All',
      'All',
      8
    );
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.every((r) => r.pokemon.role !== 'Supporter' && r.pokemon.role !== 'Defender')).toBe(
      true
    );
  });

  it('evaluates CC accurately (no false Minim CC with Strong CC, Tsareena Stomp mini CC, 0-CC still flagged)', () => {
    const oneStrongCC = analyzeTeam(['umbreon', 'cinderace', 'greninja', 'leafeon', 'zoroark']);
    expect(oneStrongCC.weaknesses.some((w) => w.title.includes('Minim CC'))).toBe(false);

    const zeroCC = analyzeTeam(['cinderace', 'greninja', 'leafeon', 'glaceon', 'zoroark']);
    expect(zeroCC.weaknesses.some((w) => w.title.includes('Minim CC'))).toBe(true);

    const tsareenaStomp = analyzeTeam(['tsareena'], {
      setupsBySlug: {
        tsareena: { move1: 'Stomp', move2: 'Grassy Glide', heldItems: ['', '', ''] },
      },
    });
    expect(tsareenaStomp.pokemon[0].traits).toContain('Hindrance');

    const tsareenaAxel = analyzeTeam(['tsareena'], {
      setupsBySlug: {
        tsareena: { move1: 'Triple Axel', move2: 'Trop Kick', heldItems: ['', '', ''] },
      },
    });
    expect(tsareenaAxel.pokemon[0].traits).not.toContain('Hindrance');
  });

  it('evaluates Objective Secure (Raichu Stored Power not secure; Blaziken/Dragonite/Zacian Strong Secure) and Early Game (Mew/Mewtwo Y)', () => {
    const raichuStored = analyzeTeam(['raichu'], {
      setupsBySlug: {
        raichu: { move1: 'Stored Power', move2: 'Thunderbolt', heldItems: ['', '', ''] },
      },
    });
    expect(raichuStored.pokemon[0].traits).not.toContain('Objective Secure');

    const eliteSecurers = analyzeTeam(['blaziken', 'dragonite', 'zacian'], {
      setupsBySlug: {
        dragonite: { move1: 'Dragon Dance', move2: 'Hyper Beam', heldItems: ['', '', ''] },
      },
    });
    for (const p of eliteSecurers.pokemon) {
      expect(p.traits).toContain('Objective Secure');
      expect(p.strongTraits).toContain('Objective Secure');
    }

    const earlyCarry = analyzeTeam(['mew', 'mewtwoy']);
    for (const p of earlyCarry.pokemon) {
      expect(p.traits).toContain('Early-game pressure');
      expect(p.traits).not.toContain('Late-game scaling');
    }
  });

  it('treats bruisers and tanky supporters (Tsareena, Dhelmise, Machamp, Mr. Mime, Wigglytuff) as valid frontline without needing a Defender', () => {
    for (const slug of ['tsareena', 'dhelmise', 'machamp', 'mr-mime', 'wigglytuff']) {
      const comp = analyzeTeam([slug, 'pikachu', 'mew', 'leafeon', 'blissey']);
      const frontlineCount =
        comp.traits.find((t) => t.key === 'Frontline durability')?.count || 0;
      expect(frontlineCount).toBeGreaterThanOrEqual(1);
      expect(comp.weaknesses.some((w) => w.title.includes('Frontline'))).toBe(false);
    }
  });

  it('recommends Early-game pressure against late-game enemy comp and excludes fearless-locked S+ heroes from ban helper', () => {
    const lateEnemy = analyzeTeam(['tyranitar', 'dragapult', 'gardevoir', 'cinderace', 'blastoise']);
    const insights = analyzeMatchupAgainst(lateEnemy);
    expect(
      insights.some((ins) => ins.recommendedTraits.includes('Early-game pressure'))
    ).toBe(true);

    const tierList = {
      'S+': ['zacian', 'miraidon', 'hoopa'],
      S: ['umbreon'],
      'A+': [],
      A: [],
      B: [],
      C: [],
    };
    const fearlessLocked = new Set(['zacian', 'miraidon']);
    const strat = getBanStrategyGuidance('right', tierList, fearlessLocked, 3);
    expect(strat.openSPlusSlugs).toEqual(['hoopa']);

    const bans = getBanHelperRecommendations(null, 'right', fearlessLocked, 5, tierList, 3);
    expect(bans.some((b) => b.pokemon.slug === 'zacian' || b.pokemon.slug === 'miraidon')).toBe(
      false
    );
    expect(bans[0].pokemon.slug).toBe('hoopa');
  });

  it('assigns Mimikyu to Jungle over Zacian even when Zacian is picked first, and flags weak Objective Secure when no elite finisher is picked', () => {
    const zacianFirst = analyzeTeam(['zacian', 'mimikyu', 'umbreon', 'blissey', 'pikachu']);
    expect(zacianFirst.routes.Jungle[0].slug).toBe('mimikyu');
    expect(zacianFirst.routes.Jungle.some((p) => p.slug === 'zacian')).toBe(false);

    const noEliteSecure = analyzeTeam(['pikachu', 'charizard', 'umbreon', 'blissey', 'dodrio']);
    expect(noEliteSecure.weaknesses.some((w) => w.title.includes('Objective Secure Lemah'))).toBe(
      true
    );

    const oneEliteSecure = analyzeTeam(['pikachu', 'blaziken', 'umbreon', 'blissey', 'dodrio']);
    expect(oneEliteSecure.weaknesses.some((w) => w.title.includes('Objective Secure Lemah'))).toBe(
      false
    );
  });

  it('supports Draft Pick Engine v2: phase awareness, flexible 5-slot tracking, hard counters, hard-block anti-synergy, and meta-dominant tier filter', () => {
    const richTierList = {
      'S+': ['zacian', 'umbreon', 'blissey'],
      S: ['ho-oh', 'clefable', 'slowbro', 'mimikyu', 'blaziken'],
      'A+': ['pikachu', 'mew', 'leafeon', 'snorlax', 'raichu'],
      A: ['wigglytuff', 'tsareena', 'decidueye'],
      B: ['cramorant', 'garchomp', 'greedent'],
      C: ['duraludon', 'sableye'],
    };

    // 1. Pick 1 (Early): S+ / Blind Safe dominate, B/C excluded in All mode, Decidueye penalized
    const pick1 = getDraftHelperRecommendations([], [], new Set(), 'All', 'All', 6, {
      tierList: richTierList,
    });
    expect(pick1).toHaveLength(6);
    expect(pick1.every((r) => r.customTier !== 'B' && r.customTier !== 'C')).toBe(true);
    expect(pick1.slice(0, 3).some((r) => r.customTier === 'S+')).toBe(true);
    expect(pick1.some((r) => r.tags.includes('blind-safe'))).toBe(true);
    expect(pick1.some((r) => r.pokemon.slug === 'decidueye')).toBe(false);

    // 2. Flexible 5-slot tracking (no mandatory 2 Exp. Share): Blissey + Tsareena fills both Upper Support & Frontline
    const phaseFlex = getDraftPickPhaseInfo(analyzeTeam(['blissey', 'tsareena']));
    expect(phaseFlex.upperSupportFilled).toBe(true);
    expect(phaseFlex.frontlineFilled).toBe(true);
    expect(phaseFlex.jungleFilled).toBe(false);
    expect(phaseFlex.openSlots).toContain('Jungle');

    // Once Jungle (Mimikyu) is picked, pure-Jungle heroes like Urshifu/Greninja/Dragapult are excluded in All mode
    const afterJungle = getDraftHelperRecommendations(
      ['mimikyu'],
      [],
      new Set(['mimikyu']),
      'All',
      'All',
      15
    );
    expect(
      afterJungle.some((r) => ['urshifu', 'greninja', 'dragapult'].includes(r.pokemon.slug))
    ).toBe(false);

    // 3. Hard-block anti-synergy & aggressive hard counters:
    // Against Zoroark + Leafeon (dive), Decidueye is blocked and Clefable/Slowbro/Umbreon get hard-counter tag
    const vsDive = getDraftHelperRecommendations(
      ['pikachu'],
      ['zoroark', 'leafeon'],
      new Set(['pikachu', 'zoroark', 'leafeon']),
      'All',
      'All',
      8,
      { tierList: richTierList }
    );
    expect(vsDive.some((r) => r.pokemon.slug === 'decidueye')).toBe(false);
    expect(
      vsDive.some(
        (r) =>
          ['clefable', 'slowbro', 'umbreon', 'wigglytuff'].includes(r.pokemon.slug) &&
          r.tags.includes('hard-counter')
      )
    ).toBe(true);

    // Against Clefable (Gravity), Zoroark & Dodrio are hard-blocked
    const vsClefable = getDraftHelperRecommendations(
      ['umbreon'],
      ['clefable'],
      new Set(['umbreon', 'clefable']),
      'All',
      'All',
      20
    );
    expect(vsClefable.some((r) => r.pokemon.slug === 'zoroark' || r.pokemon.slug === 'dodrio')).toBe(
      false
    );

    // 3rd Late-game carry blocked when already holding 2 late-game carries (Tyranitar + Dragapult)
    const doubleLate = getDraftHelperRecommendations(
      ['tyranitar', 'dragapult'],
      [],
      new Set(['tyranitar', 'dragapult']),
      'All',
      'All',
      25
    );
    expect(
      doubleLate.some((r) => ['gardevoir', 'cinderace', 'decidueye'].includes(r.pokemon.slug))
    ).toBe(false);

    // 4. Expanded synergies: Dive (Hoopa + Zoroark), Brawl (Clefable + Blaziken), Lane 2v2 Early (Snorlax + Pikachu)
    expect(evaluatePairSynergy(POKEMON_BY_SLUG.hoopa, POKEMON_BY_SLUG.zoroark)).not.toBeNull();
    expect(evaluatePairSynergy(POKEMON_BY_SLUG.clefable, POKEMON_BY_SLUG.blaziken)).not.toBeNull();
    expect(evaluatePairSynergy(POKEMON_BY_SLUG.snorlax, POKEMON_BY_SLUG.pikachu)).not.toBeNull();
  });

  it('pins eligible open S+ picks strictly at the top across Pick 1-5 and computes head-to-head Win Conditions + concise strengths', () => {
    const tierList = {
      'S+': ['zacian', 'zoroark', 'blissey'],
      S: ['umbreon', 'ho-oh', 'slowbro', 'pikachu', 'blaziken', 'raichu'],
      'A+': ['mew', 'leafeon', 'snorlax', 'mimikyu'],
      A: ['clefable', 'tsareena'],
      B: ['greedent'],
      C: ['duraludon'],
    };

    // Even at Pick 5 (4 allies picked), open eligible S+ (zacian) is strictly #1
    const pick5 = getDraftHelperRecommendations(
      ['blissey', 'umbreon', 'mimikyu', 'pikachu'],
      ['ho-oh', 'mew', 'snorlax', 'raichu'],
      new Set(['blissey', 'umbreon', 'mimikyu', 'pikachu', 'ho-oh', 'mew', 'snorlax', 'raichu', 'zoroark']),
      'All',
      'All',
      6,
      { tierList }
    );
    expect(pick5[0].pokemon.slug).toBe('zacian');
    expect(pick5[0].customTier).toBe('S+');

    // S+ hero blocked by anti-synergy (zoroark vs clefable) or role cap (blissey when clefable picked) is still excluded
    const blockedSPlus = getDraftHelperRecommendations(
      ['clefable'],
      ['clefable'],
      new Set(['zacian']),
      'All',
      'All',
      6,
      { tierList }
    );
    expect(blockedSPlus.some((r) => r.pokemon.slug === 'zoroark')).toBe(false);
    expect(blockedSPlus.some((r) => r.pokemon.slug === 'blissey')).toBe(false);

    // Win Conditions: Kiting vs Melee enemy
    const kitingTeam = analyzeTeam(['mew', 'inteleon', 'venusaur', 'slowbro', 'eldegoss']);
    const meleeEnemy = analyzeTeam(['machamp', 'tsareena', 'buzzwole', 'snorlax', 'blastoise']);
    const kitingWins = computeWinConditions(kitingTeam, meleeEnemy);
    expect(kitingWins.some((w) => w.key === 'kiting' && w.isMatchupEdge)).toBe(true);
    expect(kitingTeam.strengths.length).toBeLessThanOrEqual(4);

    // Win Conditions: Hard Engage vs Ranged enemy
    const engageWins = computeWinConditions(meleeEnemy, kitingTeam);
    expect(engageWins.some((w) => w.key === 'hard-engage' && w.isMatchupEdge)).toBe(true);

    // Win Conditions: RIP Objektif Cepat
    const ripTeam = analyzeTeam(['cinderace', 'dragapult', 'blaziken', 'umbreon', 'blissey']);
    const noSecureEnemy = analyzeTeam(['pikachu', 'charizard', 'umbreon', 'blissey', 'dodrio']);
    const ripWins = computeWinConditions(ripTeam, noSecureEnemy);
    expect(ripWins.some((w) => w.key === 'rip-objective' || w.key === 'flip-secure')).toBe(true);
  });

  it('passes Engine v2.5 audit checks: 0 broken Held Items, Second Pick leave-two-open S+ ban math, Blaziken not locking jungle, Clefable Follow Me move-awareness, and species exclusion', () => {
    // 1. Zero broken default Held Items across all 103 Pokemon
    const heldSet = new Set(HELD_ITEMS);
    for (const p of POKEMON_LIST) {
      for (const item of p.defaultBuild?.heldItems || []) {
        expect(heldSet.has(item), `Missing held item "${item}" on ${p.slug}`).toBe(true);
      }
    }

    // 2. Second Pick leave-two-open (2 S+ open, 1 ban remaining -> do NOT boost S+ bans)
    const tl2 = { 'S+': ['zacian', 'miraidon'], S: ['umbreon'], 'A+': [], A: [], B: [], C: [] };
    const leaveTwo = getBanStrategyGuidance('right', tl2, new Set(), 1);
    expect(leaveTwo.mode).toBe('leave-two-open');
    const banRecs = getBanHelperRecommendations(null, 'right', new Set(), 5, tl2, 1);
    expect(banRecs.some((b) => b.pokemon.slug === 'zacian' || b.pokemon.slug === 'miraidon')).toBe(
      false
    );
    expect(banRecs[0]?.pokemon.slug).toBe('umbreon');

    // 0 bans remaining should NOT say full-deny
    expect(getBanStrategyGuidance('right', tl2, new Set(['zacian']), 0).mode).toBe('normal');

    // 3. Blaziken (lane flex) does NOT falsely lock Jungle slot
    expect(getDraftPickPhaseInfo(analyzeTeam(['blaziken'])).jungleFilled).toBe(false);
    expect(getDraftPickPhaseInfo(analyzeTeam(['mimikyu'])).jungleFilled).toBe(true);

    // 4. Move-aware Clefable: Follow Me does NOT hard-block Zoroark, while Gravity DOES
    const followMeMatch = evaluateHeroMatchup(
      POKEMON_BY_SLUG.zoroark,
      [POKEMON_BY_SLUG.clefable],
      [],
      null,
      { clefable: { move1: 'Moonlight', move2: 'Follow Me', heldItems: ['', '', ''] } }
    );
    expect(followMeMatch.blocked).toBe(false);

    const gravityMatch = evaluateHeroMatchup(
      POKEMON_BY_SLUG.zoroark,
      [POKEMON_BY_SLUG.clefable],
      [],
      null,
      { clefable: { move1: 'Moonlight', move2: 'Gravity', heldItems: ['', '', ''] } }
    );
    expect(gravityMatch.blocked).toBe(true);

    // 5. Species/Mega exclusion groups
    expect(getConflictingSpeciesSlugs('mewtwox')).toContain('mewtwoy');
    expect(getConflictingSpeciesSlugs('charizard')).toEqual(['mega-charizard-x', 'mega-charizard-y']);

    // 6. Score breakdown present on TeamAnalysis
    const sample = analyzeTeam(['blissey', 'umbreon', 'blaziken', 'raichu', 'mimikyu']);
    expect(sample.scoreBreakdown.meta).toBeGreaterThan(0);
    expect(sample.scoreBreakdown.comp).toBeGreaterThan(0);
  });

  it('assigns Carry routes accurately (All-Rounder Top, Attacker Bot, Dedicated Jungler Jungle regardless of pick order)', () => {
    // 1. Even if Pikachu is picked before Zacian, Zacian -> Upper Route & Pikachu -> Lower Route
    const comp1 = analyzeTeam(['pikachu', 'umbreon', 'blissey', 'leafeon', 'zacian']);
    expect(comp1.routes.Jungle.map((p) => p.slug)).toEqual(['leafeon']);
    expect(comp1.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['blissey', 'zacian']);
    expect(comp1.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['pikachu', 'umbreon']);

    // 2. Blaziken picked first does NOT steal Jungle from Mimikyu; Blaziken -> Upper, Raichu -> Lower
    const comp2 = analyzeTeam(['blaziken', 'raichu', 'clefable', 'slowbro', 'mimikyu']);
    expect(comp2.routes.Jungle.map((p) => p.slug)).toEqual(['mimikyu']);
    expect(comp2.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['blaziken', 'clefable']);
    expect(comp2.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['raichu', 'slowbro']);

    // 3. Espeon (previously mislabeled Jungle-only) goes Lower Route while Zoroark jungles & Tsareena goes Upper
    const comp3 = analyzeTeam(['espeon', 'zoroark', 'tsareena', 'snorlax', 'hoopa']);
    expect(comp3.routes.Jungle.map((p) => p.slug)).toEqual(['zoroark']);
    expect(comp3.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['hoopa', 'tsareena']);
    expect(comp3.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['espeon', 'snorlax']);

    // 4. Double Attacker: Early bully Mew goes Upper, Late scaling Raichu goes Lower with Defender
    const comp4 = analyzeTeam(['raichu', 'mew', 'dodrio', 'umbreon', 'eldegoss']);
    expect(comp4.routes.Jungle.map((p) => p.slug)).toEqual(['dodrio']);
    expect(comp4.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['eldegoss', 'mew']);
    expect(comp4.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['raichu', 'umbreon']);

    // 5. Sole Bot Attacker + 2 All-Rounders (Eldegoss, Umbreon, Mewtwo Y, Zacian, Feraligatr):
    // Mewtwo Y stays Lower Route with Defender, Zacian takes Jungle, Feraligatr takes Upper Route!
    const comp5 = analyzeTeam(['eldegoss', 'umbreon', 'mewtwoy', 'zacian', 'feraligatr']);
    expect(comp5.routes.Jungle.map((p) => p.slug)).toEqual(['zacian']);
    expect(comp5.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['eldegoss', 'feraligatr']);
    expect(comp5.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['mewtwoy', 'umbreon']);

    // 6. 2 Attackers + 1 All-Rounder (Gardevoir, Pikachu, Zacian, Umbreon, Blissey):
    // Scaling mage Gardevoir jungles, Zacian goes Upper, Pikachu goes Lower!
    const comp6 = analyzeTeam(['gardevoir', 'pikachu', 'zacian', 'umbreon', 'blissey']);
    expect(comp6.routes.Jungle.map((p) => p.slug)).toEqual(['gardevoir']);
    expect(comp6.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['blissey', 'zacian']);
    expect(comp6.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['pikachu', 'umbreon']);
  });
});
