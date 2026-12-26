import { describe, expect, it } from 'vitest';
import { HELD_ITEMS } from '../data/items';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../data/pokemonCatalog';
import {
  BIG_UNITE_SLUGS,
  evaluateHeroMatchup,
  evaluatePairSynergy,
  getConflictingSpeciesSlugs,
  getEffectiveMoves,
  getGlobalCharacterConflictSlugs,
  getTeamPickConflicts,
  isTeamHealer,
  resolveEffectivePokemon,
} from '../data/synergies';
import {
  buildDraftOrder,
  createEmptySet,
  getActiveDraftTurnBatch,
  getFearlessLockedSlugs,
  getNextDraftTurn,
} from './draftOrder';
import {
  analyzeLaneMatchups,
  analyzeMatchupAgainst,
  analyzeTeam,
  computeFearlessScarcity,
  computeWinConditions,
  getBanHelperRecommendations,
  getBanStrategyGuidance,
  getDoublePickPairRecommendation,
  getDraftHelperRecommendations,
  getDraftPickPhaseInfo,
  getMatchupItemAudit,
  predictEnemyRemainingPicks,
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
          slotNumber: 1 as const,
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
          slotNumber: 1 as const,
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
      10,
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

  it('encodes competitive UNITE comp knowledge: Lock-Burst, Upper Pressure, Tsareena Bot Frontline, Early 3-Lane Flex, Last Pick Balance, RIP shredders, Target-Lock anti-assassin, and Suicune Utility Stun', () => {
    // 1. Combo Lock + Burst (Mamoswine / Machamp + Espeon)
    const mamoEspeon = evaluatePairSynergy(POKEMON_BY_SLUG.mamoswine, POKEMON_BY_SLUG.espeon);
    const machampEspeon = evaluatePairSynergy(POKEMON_BY_SLUG.machamp, POKEMON_BY_SLUG.espeon);
    expect(mamoEspeon?.score).toBeGreaterThanOrEqual(2.4);
    expect(machampEspeon?.score).toBeGreaterThanOrEqual(2.4);
    expect(mamoEspeon?.reason).toContain('Lock-Burst');
    expect(machampEspeon?.reason).toContain('Lock-Burst');

    // 2. Combo Upper Lane Pressure (Zacian / Moltres + Hoopa / Eldegoss / Psyduck)
    for (const carry of ['zacian', 'moltres']) {
      for (const supp of ['hoopa', 'eldegoss', 'psyduck']) {
        const syn = evaluatePairSynergy(POKEMON_BY_SLUG[carry], POKEMON_BY_SLUG[supp]);
        expect(syn?.score).toBeGreaterThanOrEqual(2.3);
        expect(syn?.reason).toContain('Upper Lane Pressure');
      }
    }

    // 3. Frontline Tsareena Bottom + Early Attacker (synergy + route assignment without Defender)
    const tsarPika = evaluatePairSynergy(POKEMON_BY_SLUG.tsareena, POKEMON_BY_SLUG.pikachu);
    expect(tsarPika?.score).toBeGreaterThanOrEqual(2.0);
    expect(tsarPika?.reason).toContain('Frontline Bot');

    const botFrontComp = analyzeTeam(['hoopa', 'moltres', 'leafeon', 'tsareena', 'pikachu']);
    expect(botFrontComp.routes.Jungle.map((p) => p.slug)).toEqual(['leafeon']);
    expect(botFrontComp.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['hoopa', 'moltres']);
    expect(botFrontComp.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['pikachu', 'tsareena']);

    // 4. Early Pick rewards Meta + 3-Lane Flex (Zacian / Moltres / Blaziken get 'flex-3lane' tag)
    const flexTierList = {
      'S+': ['zacian'],
      S: ['moltres', 'blaziken', 'umbreon', 'pikachu'],
      'A+': ['espeon', 'suicune', 'hoopa', 'tsareena', 'ceruledge'],
      A: ['machamp', 'mamoswine'],
      B: [],
      C: [],
    };
    const earlyRecs = getDraftHelperRecommendations([], [], new Set(), 'All', 'All', 6, {
      tierList: flexTierList,
    });
    expect(earlyRecs.some((r) => r.pokemon.slug === 'zacian' && r.tags.includes('flex-3lane'))).toBe(true);
    expect(earlyRecs.some((r) => r.pokemon.slug === 'moltres' && r.tags.includes('flex-3lane'))).toBe(true);

    // 5. Last Pick prioritizes Balance & Safe from Enemy Counters (blocks Assassin into Target-Lock at Pick 5)
    const phaseLast = getDraftPickPhaseInfo(analyzeTeam(['hoopa', 'zacian', 'pikachu', 'tsareena']));
    expect(phaseLast.phase).toBe('last');
    expect(phaseLast.phaseLabel).toContain('Balance');

    const lastPickVsLock = getDraftHelperRecommendations(
      ['hoopa', 'zacian', 'pikachu', 'tsareena'],
      ['umbreon', 'machamp', 'espeon', 'eldegoss'],
      new Set(['hoopa', 'zacian', 'pikachu', 'tsareena', 'umbreon', 'machamp', 'espeon', 'eldegoss']),
      'All',
      'All',
      10,
      {
        tierList: {
          'S+': ['zoroark'],
          S: ['mimikyu', 'blaziken', 'ceruledge', 'moltres'],
          'A+': ['suicune', 'mamoswine', 'slowbro'],
          A: [],
          B: [],
          C: [],
        },
      }
    );
    // Zoroark (Assassin) is blocked at Last Pick into Umbreon + Machamp lock-target even if S+!
    expect(lastPickVsLock.some((r) => r.pokemon.slug === 'zoroark')).toBe(false);

    // 6. Objective RIP heroes: Zacian, Blaziken, Dragonite, Ceruledge trigger RIP win condition
    const ripComp = analyzeTeam(['ceruledge', 'zacian', 'umbreon', 'eldegoss', 'espeon']);
    const ripWins = computeWinConditions(ripComp);
    expect(ripWins.some((w) => w.key === 'rip-objective')).toBe(true);

    // 7. Assassins vs Target-Lock (Morpeko, Mimikyu, Rapidash, Mega Charizard X, Machamp, Pikachu)
    for (const locker of ['morpeko', 'mimikyu', 'rapidash', 'mega-charizard-x', 'machamp', 'pikachu']) {
      const counterEval = evaluateHeroMatchup(
        POKEMON_BY_SLUG[locker],
        [POKEMON_BY_SLUG.zoroark],
        []
      );
      expect(counterEval.hardCounterBonus, `${locker} should counter zoroark`).toBeGreaterThanOrEqual(2.5);

      const assassinVsOne = evaluateHeroMatchup(
        POKEMON_BY_SLUG.zoroark,
        [POKEMON_BY_SLUG[locker]],
        []
      );
      expect(assassinVsOne.antiSynergyPenalty, `zoroark penalized vs ${locker}`).toBeGreaterThanOrEqual(3.0);
    }
    const assassinVsTwo = evaluateHeroMatchup(
      POKEMON_BY_SLUG.absol,
      [POKEMON_BY_SLUG.pikachu, POKEMON_BY_SLUG.mimikyu],
      []
    );
    expect(assassinVsTwo.blocked).toBe(true);

    // 8. Suicune treated as Utility Stun (like Psyduck) despite All-Rounder tag
    expect(POKEMON_BY_SLUG.suicune.strongTraits).toContain('Hindrance');
    expect(POKEMON_BY_SLUG.suicune.stats.cc).toBeGreaterThanOrEqual(90);

    const suicunePhase = getDraftPickPhaseInfo(analyzeTeam(['suicune']));
    expect(suicunePhase.upperSupportFilled).toBe(true);
    expect(suicunePhase.openSlots).not.toContain('Upper Support');
    expect(suicunePhase.openSlots).toContain('Lane Carry');

    const suicuneComp = analyzeTeam(['suicune', 'umbreon', 'zacian', 'mewtwoy', 'mimikyu']);
    expect(suicuneComp.weaknesses.some((w) => w.title.includes('Tanpa Supporter'))).toBe(false);
    expect(suicuneComp.routes.Jungle.map((p) => p.slug)).toEqual(['mimikyu']);
    expect(suicuneComp.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['suicune', 'zacian']);
    expect(suicuneComp.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['mewtwoy', 'umbreon']);
  });

  it('strictly honors Setting Hero route overrides in assignRoutes and treats Suicune strictly as Defender/Support (never Carry)', () => {
    const userOverrides = {
      eldegoss: { routes: ['Upper Route' as const] },
      mewtwoy: { routes: ['Lower Route' as const] },
      feraligatr: { routes: ['Upper Route' as const] },
      zacian: { routes: ['Upper Route' as const, 'Jungle' as const] },
      machamp: { routes: ['Jungle' as const, 'Lower Route' as const] },
      espeon: { routes: ['Lower Route' as const] },
      moltres: { routes: ['Upper Route' as const] },
      suicune: { routes: ['Upper Route' as const, 'Lower Route' as const] },
    };

    // 1. User's exact 5-pick & 4-pick draft with Setting Hero overrides
    const full5 = analyzeTeam(['eldegoss', 'zacian', 'feraligatr', 'mewtwoy', 'umbreon'], {
      overrides: userOverrides,
    });
    expect(full5.routes.Jungle.map((p) => p.slug)).toEqual(['zacian']);
    expect(full5.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['eldegoss', 'feraligatr']);
    expect(full5.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['mewtwoy', 'umbreon']);

    const partial4 = analyzeTeam(['eldegoss', 'zacian', 'feraligatr', 'mewtwoy'], {
      overrides: userOverrides,
    });
    expect(partial4.routes.Jungle.map((p) => p.slug)).toEqual(['zacian']);
    expect(partial4.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['eldegoss', 'feraligatr']);
    expect(partial4.routes['Lower Route'].map((p) => p.slug)).toEqual(['mewtwoy']);

    // 2. Non-Jungle Mewtwo Y NEVER steals Jungle from Jungle-enabled Machamp even with 2 Attackers
    const machampJungle = analyzeTeam(['eldegoss', 'umbreon', 'mewtwoy', 'espeon', 'machamp'], {
      overrides: userOverrides,
    });
    expect(machampJungle.routes.Jungle.map((p) => p.slug)).toEqual(['machamp']);

    // 3. Even if all 5 heroes have no Jungle route configured, sole Bot Mewtwo Y stays Lower Route
    const noJungleFallback = analyzeTeam(['eldegoss', 'umbreon', 'mewtwoy', 'moltres', 'feraligatr'], {
      overrides: userOverrides,
    });
    expect(noJungleFallback.routes.Jungle.map((p) => p.slug)).not.toEqual(['mewtwoy']);
    expect(noJungleFallback.routes['Lower Route'].map((p) => p.slug)).toContain('mewtwoy');

    // 4. Suicune strictly acts as Defender/Support (NEVER Carry):
    // 4a. Eldegoss + Suicune puts Suicune in Lower Route (Defender/Utility slot), Zacian Jungle, Feraligatr Upper
    const eldeSuicune = analyzeTeam(['eldegoss', 'suicune', 'mewtwoy', 'zacian', 'feraligatr'], {
      overrides: userOverrides,
    });
    expect(eldeSuicune.routes.Jungle.map((p) => p.slug)).toEqual(['zacian']);
    expect(eldeSuicune.routes['Upper Route'].map((p) => p.slug).sort()).toEqual(['eldegoss', 'feraligatr']);
    expect(eldeSuicune.routes['Lower Route'].map((p) => p.slug).sort()).toEqual(['mewtwoy', 'suicune']);

    // 4b. Eldegoss + Umbreon + Suicune = 3 Tank/Support slots -> triggers weakness!
    const threeTankSupp = analyzeTeam(['eldegoss', 'umbreon', 'suicune', 'zacian', 'mewtwoy']);
    expect(threeTankSupp.weaknesses.some((w) => w.title.includes('Terlalu Banyak Tank/Support'))).toBe(true);

    // 4c. Suicune is NOT counted as a Carry in Carry Deficit check
    const lowCarryWithSuicune = analyzeTeam(['suicune', 'umbreon', 'snorlax', 'eldegoss', 'pikachu']);
    expect(lowCarryWithSuicune.weaknesses.some((w) => w.title.includes('Kekurangan Damage Carry (Hanya 1 Carry)'))).toBe(true);

    // 4d. Once 2 Tank/Support slots are filled (Eldegoss + Umbreon), Helper NEVER recommends Suicune
    const recsAfterTankSupp = getDraftHelperRecommendations(
      ['eldegoss', 'umbreon'],
      [],
      new Set(['eldegoss', 'umbreon']),
      'All',
      'All',
      20
    );
    expect(recsAfterTankSupp.some((r) => r.pokemon.slug === 'suicune')).toBe(false);

    // 4e. Once Eldegoss + Suicune are picked (2 Tank/Support slots), Helper stops suggesting Supporters/Defenders
    const recsAfterEldeSuicune = getDraftHelperRecommendations(
      ['eldegoss', 'suicune'],
      [],
      new Set(['eldegoss', 'suicune']),
      'All',
      'All',
      20
    );
    expect(
      recsAfterEldeSuicune.some(
        (r) => r.pokemon.role === 'Supporter' || r.pokemon.role === 'Defender'
      )
    ).toBe(false);
  });

  it('detects Poking & Kiting Dulu (Inteleon, Miraidon, Glaceon, Latios, Mew, Skeledirge) and Pick-off / Culik Target (Machamp, Buzzwole, Mamoswine, Slowbro, Morpeko) win conditions and synergies', () => {
    // 1. Poking & Kiting Dulu with Inteleon / Miraidon / Glaceon / Latios / Mew / Skeledirge
    const pokeComp1 = analyzeTeam(['miraidon', 'glaceon', 'eldegoss', 'snorlax', 'blaziken']);
    const meleeEnemy = analyzeTeam(['machamp', 'tsareena', 'buzzwole', 'umbreon', 'wigglytuff']);
    const pokeWins1 = computeWinConditions(pokeComp1, meleeEnemy);
    const kiting1 = pokeWins1.find((w) => w.key === 'kiting');
    expect(kiting1).toBeDefined();
    expect(kiting1?.title).toBe('Poking & Kiting Dulu');
    expect(kiting1?.isMatchupEdge).toBe(true);
    expect(kiting1?.plan).toContain('Miraidon');

    const pokeComp2 = analyzeTeam(['latios', 'skeledirge', 'suicune', 'umbreon', 'mimikyu']);
    const pokeWins2 = computeWinConditions(pokeComp2);
    const kiting2 = pokeWins2.find((w) => w.key === 'kiting');
    expect(kiting2).toBeDefined();
    expect(kiting2?.plan).toContain('Latios');
    expect(kiting2?.plan).toContain('Skeledirge');

    const pokeComp3 = analyzeTeam(['inteleon', 'mew', 'eldegoss', 'umbreon', 'zacian']);
    const pokeWins3 = computeWinConditions(pokeComp3);
    expect(pokeWins3.some((w) => w.key === 'kiting' && w.plan.includes('Inteleon'))).toBe(true);

    // Synergy: Zoning Tank/Support + Core Poke/Kiting Carry
    expect(evaluatePairSynergy(POKEMON_BY_SLUG.snorlax, POKEMON_BY_SLUG.glaceon)?.reason).toContain('Poke & Kiting');
    expect(evaluatePairSynergy(POKEMON_BY_SLUG.blastoise, POKEMON_BY_SLUG.skeledirge)?.reason).toContain('Poke & Kiting');

    // 2. Pick-off / Culik Target with Machamp, Buzzwole, Mamoswine, Slowbro, Morpeko
    const pickoffComp1 = analyzeTeam(['machamp', 'mamoswine', 'espeon', 'eldegoss', 'morpeko']);
    const targetEnemy = analyzeTeam(['zoroark', 'raichu', 'inteleon', 'blissey', 'umbreon']);
    const pickoffWins1 = computeWinConditions(pickoffComp1, targetEnemy);
    const pickoff1 = pickoffWins1.find((w) => w.key === 'pick-off');
    expect(pickoff1).toBeDefined();
    expect(pickoff1?.title).toBe('Pick-off / Culik Target');
    expect(pickoff1?.isMatchupEdge).toBe(true);
    expect(pickoff1?.plan).toContain('Machamp');

    const pickoffComp2 = analyzeTeam(['slowbro', 'buzzwole', 'espeon', 'hoopa', 'morpeko']);
    const pickoffWins2 = computeWinConditions(pickoffComp2, targetEnemy);
    const pickoff2 = pickoffWins2.find((w) => w.key === 'pick-off');
    expect(pickoff2).toBeDefined();
    expect(pickoff2?.plan).toContain('Slowbro');
    expect(pickoff2?.plan).toContain('Buzzwole');

    // Synergy: Pick-off Lock + Morpeko / Burst Follow-up
    expect(evaluatePairSynergy(POKEMON_BY_SLUG.slowbro, POKEMON_BY_SLUG.morpeko)?.reason).toContain('Pick-off');
    expect(evaluatePairSynergy(POKEMON_BY_SLUG.buzzwole, POKEMON_BY_SLUG.morpeko)?.reason).toContain('Pick-off');
    expect(evaluatePairSynergy(POKEMON_BY_SLUG.slowbro, POKEMON_BY_SLUG.inteleon)?.reason).toContain('Lock-Burst');
  });

  it('tracks Big Unite Move heroes across win conditions, comp weaknesses, matchup warnings, and helper gap-fill', () => {
    const expectedBigUnites = [
      'blastoise', 'espeon', 'quaquaval', 'slowbro', 'suicune', 'ceruledge', 'trevenant',
      'umbreon', 'psyduck', 'hoopa', 'mr-mime', 'machamp', 'gyarados', 'mega-gyarados',
      'miraidon', 'garchomp', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
      'crustle', 'snorlax', 'blissey', 'mega-lucario', 'mewtwox', 'mewtwoy',
      'skeledirge', 'alcremie', 'ho-oh', 'solgaleo',
    ];
    for (const slug of expectedBigUnites) {
      expect(BIG_UNITE_SLUGS.has(slug), `${slug} should be in BIG_UNITE_SLUGS`).toBe(true);
      expect(POKEMON_BY_SLUG[slug].stats.teamfight, `${slug} teamfight >= 86`).toBeGreaterThanOrEqual(86);
    }

    // 1. Heavy Big Unite team triggers War 5v5 Rayquaza (Big Unite) win con with matchup edge vs 0-Big-Unite enemy
    const bigUniteTeam = analyzeTeam(['blastoise', 'espeon', 'ceruledge', 'hoopa', 'machamp']);
    const zeroUniteTeam = analyzeTeam(['eldegoss', 'mamoswine', 'tsareena', 'pikachu', 'leafeon']);
    const wins = computeWinConditions(bigUniteTeam, zeroUniteTeam);
    expect(wins.some((w) => w.key === 'big-unite' && w.isMatchupEdge)).toBe(true);

    // 2. Enemy matchup analysis flags Lawan Kaya Big Unite
    const insights = analyzeMatchupAgainst(bigUniteTeam);
    expect(insights.some((i) => i.title.includes('Big Unite'))).toBe(true);

    // 3. 0 Big Unite comp flags Minim Big Unite weakness
    expect(zeroUniteTeam.weaknesses.some((w) => w.title.includes('Minim Big Unite'))).toBe(true);
    expect(zeroUniteTeam.missingElements).toContain('Big Unite');

    // 4. Live Draft Helper boosts Big Unite candidates when ally has 0 Big Unite at Pick 5
    const helperRecs = getDraftHelperRecommendations(
      ['eldegoss', 'mamoswine', 'tsareena', 'pikachu'],
      [],
      new Set(['eldegoss', 'mamoswine', 'tsareena', 'pikachu']),
      'All',
      'All',
      10,
      {
        tierList: {
          'S+': [],
          S: ['ceruledge', 'zoroark', 'mimikyu', 'mewtwoy'],
          'A+': ['leafeon', 'espeon', 'miraidon', 'quaquaval'],
          A: [],
          B: [],
          C: [],
        },
      }
    );
    const ceruRec = helperRecs.find((r) => r.pokemon.slug === 'ceruledge');
    const mimikyuRec = helperRecs.find((r) => r.pokemon.slug === 'mimikyu');
    expect(ceruRec).toBeDefined();
    expect(mimikyuRec).toBeDefined();
    // Ceruledge (Big Unite) outscores equal-tier non-Big-Unite All-Rounder Jungler (Mimikyu) when team has 0 Big Unite
    expect(ceruRec!.score).toBeGreaterThan(mimikyuRec!.score);
    // And Big Unite gap-fill reason appears directly on Big Unite candidates
    const defenderBoost = getDraftHelperRecommendations(
      ['eldegoss', 'pikachu', 'tsareena'],
      [],
      new Set(['eldegoss', 'pikachu', 'tsareena']),
      'Defender',
      'All',
      6
    );
    expect(
      defenderBoost.some(
        (r) => r.pokemon.slug === 'blastoise' && r.reasons.some((reason) => reason.includes('Big Unite'))
      )
    ).toBe(true);

    // 5. Big Unite 5v5 combo synergy
    expect(evaluatePairSynergy(POKEMON_BY_SLUG.crustle, POKEMON_BY_SLUG.solgaleo)?.reason).toContain('Big Unite');
  });

  it('locks filled Jungle + Top Carry slots (e.g. Zacian + Psyduck + Moltres) and recommends Bot Carry / Defender instead of extra Junglers or Top bruisers', () => {
    const userOverrides = {
      zacian: { routes: ['Upper Route' as const, 'Jungle' as const] },
      moltres: { routes: ['Upper Route' as const] },
      psyduck: { routes: ['Upper Route' as const, 'Lower Route' as const] },
      mimikyu: { routes: ['Jungle' as const] },
      dragonite: { routes: ['Jungle' as const] },
      'mega-charizard-x': { routes: ['Jungle' as const] },
      quaquaval: { routes: ['Upper Route' as const] },
      feraligatr: { routes: ['Upper Route' as const] },
      espeon: { routes: ['Lower Route' as const] },
      mewtwoy: { routes: ['Lower Route' as const] },
      snorlax: { routes: ['Lower Route' as const] },
      mamoswine: { routes: ['Lower Route' as const] },
    };
    const userTierList = {
      'S+': ['jolteon', 'toxtricity', 'flareon'],
      S: ['snorlax', 'blissey', 'blastoise', 'clefable', 'psyduck', 'umbreon', 'sirfetchd', 'feraligatr', 'eldegoss'],
      'A+': ['mimikyu', 'espeon', 'hoopa', 'zacian', 'mewtwoy', 'moltres', 'dodrio', 'leafeon', 'quaquaval'],
      A: ['raichu', 'mamoswine', 'machamp', 'crustle', 'mega-charizard-x', 'tsareena', 'suicune', 'blaziken', 'inteleon', 'miraidon', 'dragonite', 'urshifu'],
      B: [],
      C: [],
    };

    // 1. User's exact screenshot: Zacian + Psyduck + Moltres (with overrides AND without overrides)
    for (const ov of [userOverrides, undefined]) {
      const phase = getDraftPickPhaseInfo(analyzeTeam(['zacian', 'psyduck', 'moltres'], { overrides: ov }));
      expect(phase.jungleFilled).toBe(true);
      expect(phase.topCarryFilled).toBe(true);
      expect(phase.botCarryFilled).toBe(false);
      expect(phase.lowerTankFilled).toBe(false);
      expect(phase.openSlots).toContain('Bot Carry');
      expect(phase.openSlots).toContain('Defender');
      expect(phase.openSlots).not.toContain('Jungle');
    }

    const recs = getDraftHelperRecommendations(
      ['zacian', 'psyduck', 'moltres'],
      [],
      new Set(['flareon', 'jolteon', 'toxtricity', 'zacian', 'psyduck', 'moltres']),
      'All',
      'All',
      6,
      { tierList: userTierList, pokemonOverrides: userOverrides }
    );
    // Must NEVER suggest redundant Junglers or Top-only carries!
    for (const bad of ['mimikyu', 'urshifu', 'dragonite', 'mega-charizard-x', 'quaquaval', 'feraligatr']) {
      expect(recs.some((r) => r.pokemon.slug === bad), `should not recommend ${bad}`).toBe(false);
    }
    // Must recommend Bot Carry Attackers and/or Defenders!
    expect(recs.some((r) => r.pokemon.role === 'Attacker')).toBe(true);
    expect(recs.some((r) => r.pokemon.role === 'Defender')).toBe(true);

    // 2. Supp + Def + Bot + Top filled -> ONLY Jungle open
    const onlyJunglePhase = getDraftPickPhaseInfo(
      analyzeTeam(['eldegoss', 'umbreon', 'espeon', 'feraligatr'], { overrides: userOverrides })
    );
    expect(onlyJunglePhase.topCarryFilled).toBe(true);
    expect(onlyJunglePhase.botCarryFilled).toBe(true);
    expect(onlyJunglePhase.jungleFilled).toBe(false);
    expect(onlyJunglePhase.openSlots).toEqual(['Jungle']);

    // 3. Supp + Def + Jungle + Top filled -> ONLY Bot Carry open
    const onlyBotPhase = getDraftPickPhaseInfo(
      analyzeTeam(['eldegoss', 'umbreon', 'mimikyu', 'feraligatr'], { overrides: userOverrides })
    );
    expect(onlyBotPhase.topCarryFilled).toBe(true);
    expect(onlyBotPhase.jungleFilled).toBe(true);
    expect(onlyBotPhase.botCarryFilled).toBe(false);
    expect(onlyBotPhase.openSlots).toEqual(['Bot Carry']);
  });

  it('flags non-healer comps (no healer support & no tank healer like Umbreon Wish) as vulnerable to poke and enforces fast hard-engage tempo', () => {
    // 1. Move-aware Team Healer detection
    expect(
      isTeamHealer(POKEMON_BY_SLUG.umbreon, { move1: 'Foul Play', move2: 'Wish', heldItems: ['', '', ''] })
    ).toBe(true);
    expect(
      isTeamHealer(POKEMON_BY_SLUG.umbreon, { move1: 'Foul Play', move2: 'Snarl', heldItems: ['', '', ''] })
    ).toBe(false);
    expect(
      isTeamHealer(POKEMON_BY_SLUG.vaporeon, { move1: 'Hydro Pump', move2: 'Aqua Ring', heldItems: ['', '', ''] })
    ).toBe(true);
    expect(
      isTeamHealer(POKEMON_BY_SLUG.vaporeon, { move1: 'Hydro Pump', move2: 'Flip Turn', heldItems: ['', '', ''] })
    ).toBe(false);
    expect(isTeamHealer(POKEMON_BY_SLUG.psyduck)).toBe(false);
    expect(isTeamHealer(POKEMON_BY_SLUG.snorlax)).toBe(false);

    // 2. Non-healer comp (Psyduck + Snorlax) flags Tanpa Healer Tim & mandates Tabrak / War Cepat vs Poke enemy
    const noHealerComp = analyzeTeam(['psyduck', 'snorlax', 'zacian', 'moltres', 'espeon']);
    const pokeEnemy = analyzeTeam(['inteleon', 'miraidon', 'eldegoss', 'slowbro', 'mimikyu']);
    expect(noHealerComp.hasTeamHealer).toBe(false);
    expect(noHealerComp.weaknesses.some((w) => w.title.includes('Tanpa Healer Tim'))).toBe(true);

    const noHealerWins = computeWinConditions(noHealerComp, pokeEnemy);
    const fastEngage = noHealerWins.find((w) => w.key === 'hard-engage');
    expect(fastEngage).toBeDefined();
    expect(fastEngage?.title).toContain('Tabrak / War Cepat');
    expect(fastEngage?.plan).toContain('Tanpa healer tim');

    // 3. Poke enemy gets Matchup Edge exploiting the no-healer comp
    const pokeWins = computeWinConditions(pokeEnemy, noHealerComp);
    const kitingWin = pokeWins.find((w) => w.key === 'kiting');
    expect(kitingWin?.isMatchupEdge).toBe(true);
    expect(kitingWin?.plan).toContain('lawan tanpa healer tim');

    const enemyInsights = analyzeMatchupAgainst(noHealerComp);
    expect(enemyInsights.some((ins) => ins.title.includes('Lawan Tanpa Healer Tim'))).toBe(true);

    // 4. Adding Tank Healer Umbreon (Wish) resolves the Tanpa Healer Tim weakness, while Umbreon (Snarl) still flags it
    const withUmbreWish = analyzeTeam(['psyduck', 'umbreon', 'zacian', 'moltres', 'espeon'], {
      setupsBySlug: {
        umbreon: { move1: 'Foul Play', move2: 'Wish', heldItems: ['', '', ''] },
      },
    });
    expect(withUmbreWish.hasTeamHealer).toBe(true);
    expect(withUmbreWish.weaknesses.some((w) => w.title.includes('Tanpa Healer Tim'))).toBe(false);

    const withUmbreSnarl = analyzeTeam(['psyduck', 'umbreon', 'zacian', 'moltres', 'espeon'], {
      setupsBySlug: {
        umbreon: { move1: 'Foul Play', move2: 'Snarl', heldItems: ['', '', ''] },
      },
    });
    expect(withUmbreSnarl.hasTeamHealer).toBe(false);
    expect(withUmbreSnarl.weaknesses.some((w) => w.title.includes('Tanpa Healer Tim'))).toBe(true);

    // 5. Synergy: Non-Healer Support (Psyduck) + Tank Healer (Umbreon Wish)
    const antiPokeSyn = evaluatePairSynergy(POKEMON_BY_SLUG.psyduck, POKEMON_BY_SLUG.umbreon);
    expect(antiPokeSyn?.reason).toContain('Tank Healer');
  });

  it('prioritizes RIP / Burn Objektif Cepat + Pick-off/Poke over suicidal 5v5 Hard Engage when outgunned in Big Unites (exact screenshot matchup)', () => {
    const userOverrides = {
      espeon: {
        routes: ['Lower Route' as const],
        traits: ['Burst damage', 'Ranged Poke', 'Hindrance', 'Early-game pressure', 'Objective Secure'] as const,
      },
    };

    for (const ov of [userOverrides, undefined]) {
      const leftTeam = analyzeTeam(['blissey', 'feraligatr', 'mimikyu', 'suicune', 'espeon'], {
        overrides: ov as never,
      });
      const rightTeam = analyzeTeam(['psyduck', 'moltres', 'zacian', 'mamoswine', 'inteleon'], {
        overrides: ov as never,
      });

      const rightWins = computeWinConditions(rightTeam, leftTeam, ov as never);
      expect(rightWins[0]?.key).toBe('rip-objective');
      expect(rightWins[0]?.isMatchupEdge).toBe(true);
      expect(rightWins[0]?.plan).toContain('Zacian');
      expect(rightWins[0]?.plan).toContain('Inteleon');
      // 2nd win con should be Pick-off or Poke/Kite (NOT head-on Hard Engage into 3 Big Unites + Blissey!)
      expect(['pick-off', 'kiting']).toContain(rightWins[1]?.key);
      expect(rightWins.some((w) => w.key === 'hard-engage')).toBe(false);

      const leftWins = computeWinConditions(leftTeam, rightTeam, ov as never);
      expect(leftWins.some((w) => w.key === 'big-unite' && w.isMatchupEdge)).toBe(true);
    }
  });

  it('passes Engine v3 P0/P1/P2 audit checks: partial assignRoutes, routeOverride, 3-slot bipartite solver, species scoping, move-awareness, Ban A3/leave-two-open guards, reconciled scoreBreakdown, BIG_UNITE 34, lane matchups, and enemy predictor', () => {
    // 1. Partial-draft assignRoutes never dumps Supports or Bot-only carries into Jungle; routeOverride pins cleanly
    const singleSupp = analyzeTeam(['blissey']);
    expect(singleSupp.routes.Jungle).toHaveLength(0);
    expect(singleSupp.routes['Upper Route'].map((p) => p.slug)).toEqual(['blissey']);

    const noJunglePair = analyzeTeam(['eldegoss', 'pikachu']);
    expect(noJunglePair.routes.Jungle).toHaveLength(0);
    expect(noJunglePair.routes['Upper Route'].map((p) => p.slug)).toEqual(['eldegoss']);
    expect(noJunglePair.routes['Lower Route'].map((p) => p.slug)).toEqual(['pikachu']);

    const pinnedRoute = analyzeTeam(['eldegoss', 'umbreon', 'zacian', 'mimikyu', 'espeon'], {
      setupsBySlug: {
        zacian: { move1: 'Sacred Sword', move2: 'Agility', heldItems: ['', '', ''], routeOverride: 'Jungle' },
        mimikyu: { move1: 'Play Rough', move2: 'Shadow Sneak', heldItems: ['', '', ''], routeOverride: 'Upper Route' },
      },
    });
    expect(pinnedRoute.routes.Jungle.map((p) => p.slug)).toEqual(['zacian']);
    expect(pinnedRoute.routes['Upper Route'].map((p) => p.slug)).toContain('mimikyu');

    // 2. Exact 3-slot bipartite solver: 3 pure-Jungle heroes do NOT fill Top/Bot; lane-only Speedster does NOT fill Jungle
    const threePureJungle = getDraftPickPhaseInfo(analyzeTeam(['gengar', 'cinderace', 'greninja']));
    expect(threePureJungle.jungleFilled).toBe(true);
    expect(threePureJungle.topCarryFilled).toBe(false);
    expect(threePureJungle.botCarryFilled).toBe(false);

    const laneDodrio = getDraftPickPhaseInfo(
      analyzeTeam(['dodrio'], { overrides: { dodrio: { routes: ['Upper Route'] } } })
    );
    expect(laneDodrio.jungleFilled).toBe(false);
    expect(laneDodrio.topCarryFilled).toBe(true);

    const mewEspeon = getDraftPickPhaseInfo(analyzeTeam(['mew', 'espeon']));
    expect(mewEspeon.jungleFilled).toBe(false);
    expect(mewEspeon.topCarryFilled).toBe(true);
    expect(mewEspeon.botCarryFilled).toBe(true);

    // 3. Species / Mega exclusion ruling:
    // ONLY Scyther/Scizor conflict globally across both teams; Mega/X/Y only conflict on the SAME team!
    expect(getGlobalCharacterConflictSlugs('scyther')).toEqual(['scizor']);
    expect(getGlobalCharacterConflictSlugs('mewtwox')).toEqual([]);
    expect(getTeamPickConflicts('mewtwox', ['pikachu'], ['mewtwoy'])).toEqual([]);
    expect(getTeamPickConflicts('mewtwox', ['mewtwoy'], [])).toEqual(['mewtwoy']);
    expect(getTeamPickConflicts('scizor', [], ['scyther'])).toEqual(['scyther']);
    const helperBlocksSameTeamMewtwo = getDraftHelperRecommendations(
      ['mewtwoy'],
      [],
      new Set(['mewtwoy']),
      'All',
      'All',
      30
    );
    expect(helperBlocksSameTeamMewtwo.some((r) => r.pokemon.slug === 'mewtwox')).toBe(false);
    const helperAllowsCrossTeamMewtwo = getDraftHelperRecommendations(
      [],
      ['mewtwoy'],
      new Set(['mewtwoy']),
      'All',
      'All',
      30
    );
    expect(helperAllowsCrossTeamMewtwo.some((r) => r.pokemon.slug === 'mewtwox')).toBe(true);
    const helperBlocksGlobalScizor = getDraftHelperRecommendations(
      [],
      ['scyther'],
      new Set(['scyther']),
      'All',
      'All',
      30
    );
    expect(helperBlocksGlobalScizor.some((r) => r.pokemon.slug === 'scizor')).toBe(false);

    // 4. Move-aware overrides: Clefable Follow Me default override prevents Gravity block & bonus; live setup overrides ov.traits
    const clefFollowMeOv = { clefable: { defaultMove1: 'Moonlight', defaultMove2: 'Follow Me' } };
    expect(getEffectiveMoves(POKEMON_BY_SLUG.clefable, undefined, clefFollowMeOv).combined).toContain('follow me');
    expect(
      evaluateHeroMatchup(POKEMON_BY_SLUG.zoroark, [POKEMON_BY_SLUG.clefable], [], clefFollowMeOv).blocked
    ).toBe(false);
    expect(
      evaluateHeroMatchup(POKEMON_BY_SLUG.clefable, [POKEMON_BY_SLUG.zoroark], [], clefFollowMeOv).hardCounterBonus
    ).toBe(0);

    const blisseyNoSafeguard = evaluateHeroMatchup(
      POKEMON_BY_SLUG.blissey,
      [POKEMON_BY_SLUG.mamoswine, POKEMON_BY_SLUG.darkrai],
      [],
      { blissey: { defaultMove1: 'Helping Hand', defaultMove2: 'Soft-Boiled' } }
    );
    expect(blisseyNoSafeguard.hardCounterReasons.some((r) => r.includes('Safeguard'))).toBe(false);

    // Live setup swap updates traits even when Setting Hero customized base traits
    const dragoniteOutrage = resolveEffectivePokemon(
      POKEMON_BY_SLUG.dragonite,
      { move1: 'Dragon Dance', move2: 'Outrage', heldItems: ['', '', ''] },
      { dragonite: { traits: ['Objective Secure', 'Frontline durability'] } }
    );
    expect(dragoniteOutrage.traits).not.toContain('Objective Secure');

    // Umbreon Snarl strips Recovery; Vaporeon Flip Turn strips Recovery; Blastoise 3rd late scaler not blocked
    const umbreSnarl = resolveEffectivePokemon(POKEMON_BY_SLUG.umbreon, {
      move1: 'Foul Play',
      move2: 'Snarl',
      heldItems: ['', '', ''],
    });
    expect(umbreSnarl.traits).not.toContain('Recovery');
    const vapFlip = resolveEffectivePokemon(POKEMON_BY_SLUG.vaporeon, {
      move1: 'Hydro Pump',
      move2: 'Flip Turn',
      heldItems: ['', '', ''],
    });
    expect(vapFlip.traits).not.toContain('Recovery');
    const blastoiseLate = evaluateHeroMatchup(
      POKEMON_BY_SLUG.blastoise,
      [],
      [POKEMON_BY_SLUG.tyranitar, POKEMON_BY_SLUG.dragapult]
    );
    expect(blastoiseLate.blocked).toBe(false);

    // 5. Ban Helper guards: leave-two-open blocks rival note S+, includes targetBans, First Pick A3 protects S+, myTeam protects own S+
    const tl2 = { 'S+': ['zacian', 'miraidon'], S: ['umbreon'], 'A+': [], A: [], B: [], C: [] };
    const rivalWithSPlus: RivalTeam = {
      id: 'rv-1',
      name: 'Bocchi',
      tag: 'BOC',
      stage: 'LCQ',
      threatLevel: 'High',
      targetBans: ['ho-oh'],
      firstPickBans: [],
      secondPickBans: ['zacian'],
      draftHabits: '',
      inGameHabits: '',
      firstPickPlan: '',
      secondPickPlan: '',
      counterPlan: '',
      updatedAt: '',
      players: [
        {
          id: 'rp1',
          slotNumber: 1 as const,
          ign: 'R1',
          role: 'Top Lane',
          priorityPicks: { mustBan: ['miraidon'], primary: [], comfort: [] },
          playerNotes: '',
        },
      ],
    };
    const spLeaveTwo = getBanHelperRecommendations(rivalWithSPlus, 'right', new Set(), 5, tl2, 1);
    expect(spLeaveTwo.some((b) => b.pokemon.slug === 'zacian' || b.pokemon.slug === 'miraidon')).toBe(false);
    expect(spLeaveTwo.some((b) => b.pokemon.slug === 'ho-oh')).toBe(true);

    const fpA3Strat = getBanStrategyGuidance('left', tl2, new Set(), 1, 'Singkong Keju');
    expect(fpA3Strat.headline).toContain('Biarkan 2 S+ Terbuka');
    const fpA3Recs = getBanHelperRecommendations(null, 'left', new Set(), 5, tl2, 1);
    expect(fpA3Recs[0]?.pokemon.slug).toBe('umbreon');

    const myTeamSig: RivalTeam = {
      ...rivalWithSPlus,
      id: 'my-skj',
      isMyTeam: true,
      name: 'Singkong Keju',
      players: [
        {
          id: 'mp1',
          slotNumber: 1 as const,
          ign: 'Ace',
          role: 'Top Lane',
          priorityPicks: { mustBan: ['zacian'], primary: [], comfort: [] },
          playerNotes: '',
        },
      ],
    };
    const fpProtectOwn = getBanHelperRecommendations(null, 'left', new Set(), 5, tl2, 3, 'All', null, 'Singkong Keju', myTeamSig);
    const zacianBan = fpProtectOwn.find((b) => b.pokemon.slug === 'zacian');
    expect(zacianBan?.reasons[0]).toContain('Simpan untuk Singkong Keju');

    // 6. ScoreBreakdown exact reconciliation (unclamped) & single-penalty model + 1 Supp + 2 Def warning
    const balanced = analyzeTeam(['blissey', 'umbreon', 'zacian', 'mimikyu', 'espeon']);
    const bd = balanced.scoreBreakdown;
    expect(balanced.overallScore).toBe(bd.meta + bd.comp + bd.stats + bd.synergy - bd.penalty);

    const oneSuppTwoDef = analyzeTeam(['blissey', 'umbreon', 'slowbro', 'zacian', 'espeon']);
    expect(oneSuppTwoDef.weaknesses.some((w) => w.title.includes('3 Slot Tank/Support'))).toBe(true);

    // 7. False Frontline cleanup + BIG_UNITE_SLUGS expanded to 34 (keeping eldegoss/mamoswine/tsareena/pikachu/leafeon excluded)
    for (const s of ['mega-charizard-y', 'scyther', 'mimikyu', 'ceruledge']) {
      expect(POKEMON_BY_SLUG[s].traits, `${s} should not have Frontline durability`).not.toContain(
        'Frontline durability'
      );
    }
    expect(BIG_UNITE_SLUGS.size).toBe(34);
    for (const added of ['gardevoir', 'delphox', 'wigglytuff', 'clefable', 'duraludon']) {
      expect(BIG_UNITE_SLUGS.has(added)).toBe(true);
      expect(POKEMON_BY_SLUG[added].stats.teamfight).toBeGreaterThanOrEqual(86);
    }
    for (const excluded of ['eldegoss', 'mamoswine', 'tsareena', 'pikachu', 'leafeon']) {
      expect(BIG_UNITE_SLUGS.has(excluded)).toBe(false);
    }

    // 8. analyzeMatchupAgainst no longer falsely flags tank comps as Dive or support comps as Poke
    const tankComp = analyzeTeam(['umbreon', 'snorlax', 'blastoise', 'hoopa', 'blaziken']);
    const tankInsights = analyzeMatchupAgainst(tankComp);
    expect(tankInsights.some((i) => i.title.includes('Diver / Assassin'))).toBe(false);
    const brawlWithElde = analyzeTeam(['eldegoss', 'blastoise', 'snorlax', 'machamp', 'blaziken']);
    expect(analyzeMatchupAgainst(brawlWithElde).some((i) => i.title.includes('Poke & Kiting'))).toBe(false);

    // 9. Setup-aware getMatchupItemAudit detects Exp. Share conflict in same lane & equipped Curse item
    const expConflictTeam = analyzeTeam(['blissey', 'suicune', 'zacian', 'mimikyu', 'espeon'], {
      setupsBySlug: {
        blissey: { move1: 'Helping Hand', move2: 'Soft-Boiled', heldItems: ['Exp. Share', 'Buddy Barrier', 'Resonant Guard'], routeOverride: 'Upper Route' },
        suicune: { move1: 'Surf', move2: 'Ice Beam', heldItems: ['Exp. Share', 'Resonant Guard', 'Slick Spoon'], routeOverride: 'Upper Route' },
        espeon: { move1: 'Psyshock', move2: 'Psybeam', heldItems: ['Curse Incense', 'Slick Spoon', 'Choice Specs'] },
      },
    });
    const enemyHealTeam = analyzeTeam(['clefable', 'goodra', 'zacian', 'mimikyu', 'raichu']);
    const itemAudit = getMatchupItemAudit(expConflictTeam, enemyHealTeam, {
      allySetupsBySlug: {
        blissey: { move1: 'Helping Hand', move2: 'Soft-Boiled', heldItems: ['Exp. Share', 'Buddy Barrier', 'Resonant Guard'], routeOverride: 'Upper Route' },
        suicune: { move1: 'Surf', move2: 'Ice Beam', heldItems: ['Exp. Share', 'Resonant Guard', 'Slick Spoon'], routeOverride: 'Upper Route' },
        espeon: { move1: 'Psyshock', move2: 'Psybeam', heldItems: ['Curse Incense', 'Slick Spoon', 'Choice Specs'] },
      },
    });
    expect(itemAudit.some((it) => it.item === 'Exp. Share' && it.status === 'conflict')).toBe(true);
    expect(itemAudit.some((it) => it.item.includes('Curse') && it.status === 'equipped')).toBe(true);

    // 10. analyzeLaneMatchups & predictEnemyRemainingPicks
    const laneSummaries = analyzeLaneMatchups(expConflictTeam, enemyHealTeam);
    expect(laneSummaries).toHaveLength(3);
    expect(laneSummaries.map((l) => l.route)).toEqual(['Upper Route', 'Jungle', 'Lower Route']);

    const preds = predictEnemyRemainingPicks(
      rivalWithSPlus,
      analyzeTeam(['umbreon']),
      new Set(['umbreon'])
    );
    expect(preds.some((p) => p.candidates.some((c) => c.slug === 'miraidon' && c.tier === 'mustBan'))).toBe(true);

    // Full 5/5 enemy draft returns zero remaining role predictions
    const fullEnemyPreds = predictEnemyRemainingPicks(
      rivalWithSPlus,
      analyzeTeam(['umbreon', 'blissey', 'zacian', 'mimikyu', 'espeon']),
      new Set(['umbreon', 'blissey', 'zacian', 'mimikyu', 'espeon'])
    );
    expect(fullEnemyPreds).toEqual([]);
  });

  it('triggers first-pick-trim-splus on First Pick Ban 3 when 3+ S+ remain open while keeping 2-S+ A3 self-deny guard intact', () => {
    const tl3 = {
      'S+': ['zacian', 'miraidon', 'hoopa'],
      S: ['umbreon', 'slowbro'],
      'A+': [],
      A: [],
      B: [],
      C: [],
    };
    const enemyTwoNonSPlusBans = new Set(['pikachu', 'snorlax', 'dodrio', 'blaziken']);

    const myTeam: RivalTeam = {
      id: 'my-skj',
      isMyTeam: true,
      name: 'Singkong Keju',
      tag: 'SKJ',
      stage: 'LCQ',
      threatLevel: 'High',
      targetBans: [],
      firstPickBans: [],
      secondPickBans: [],
      draftHabits: '',
      inGameHabits: '',
      firstPickPlan: '',
      secondPickPlan: '',
      counterPlan: '',
      updatedAt: '',
      players: [
        {
          id: 'p1',
          slotNumber: 1 as const,
          ign: 'SkjTop',
          role: 'Top Lane',
          priorityPicks: { mustBan: ['zacian'], primary: [], comfort: [] },
          playerNotes: '',
        },
      ],
    };

    const enemyRival: RivalTeam = {
      ...myTeam,
      id: 'rival-bocchi',
      isMyTeam: false,
      name: 'Bocchi',
      tag: 'BOC',
      firstPickBans: ['umbreon', 'hoopa'],
      players: [
        {
          id: 'e1',
          slotNumber: 1 as const,
          ign: 'BocSupp',
          role: 'Supporter',
          priorityPicks: { mustBan: ['umbreon'], primary: [], comfort: [] },
          playerNotes: '',
        },
      ],
    };

    // 1. 3 S+ still open at A3 (remainingOurBans === 1) -> must ban 1 S+!
    const trimStrat = getBanStrategyGuidance('left', tl3, enemyTwoNonSPlusBans, 1, 'Singkong Keju');
    expect(trimStrat.mode).toBe('first-pick-trim-splus');
    expect(trimStrat.headline).toContain('Wajib Ban 1 S+');
    expect(trimStrat.openSPlusSlugs).toEqual(['zacian', 'miraidon', 'hoopa']);

    const trimRecs = getBanHelperRecommendations(
      enemyRival,
      'left',
      enemyTwoNonSPlusBans,
      5,
      tl3,
      1,
      'All',
      null,
      'Singkong Keju',
      myTeam
    );
    // All 3 open S+ stay strictly ahead of non-S+ stacked rival ban (umbreon), with enemy S+ #1 and myTeam S+ #3
    expect(trimRecs.slice(0, 3).map((r) => r.pokemon.slug)).toEqual(['hoopa', 'miraidon', 'zacian']);
    expect(trimRecs[0].reasons[0]).toContain('Wajib Ban 1 S+');
    expect(trimRecs[2].reasons[0]).toContain('Wajib Ban 1 S+');
    expect(trimRecs[2].score).toBeLessThan(trimRecs[1].score);
    expect(trimRecs[2].score).toBeGreaterThan(5.0);

    // 2. 2 S+ open at A3 (remainingOurBans === 1) -> keeps self-deny guard (does NOT trigger trim!)
    const tl2 = { 'S+': ['zacian', 'miraidon'], S: ['umbreon'], 'A+': [], A: [], B: [], C: [] };
    const guardStrat = getBanStrategyGuidance('left', tl2, enemyTwoNonSPlusBans, 1, 'Singkong Keju');
    expect(guardStrat.mode).toBe('first-pick-secure');
    expect(guardStrat.headline).toContain('Biarkan 2 S+ Terbuka');
  });

  it('never returns empty Saran Pick on full 5/5 drafts or heavily constrained Pick 5 scenarios', () => {
    // 1. Full 5/5 team: all 5 slots filled -> returns limit (6) valid alternatives & Draft Lengkap (5/5) label
    const full5 = ['eldegoss', 'umbreon', 'zacian', 'feraligatr', 'mewtwoy'];
    const phase5 = getDraftPickPhaseInfo(analyzeTeam(full5));
    expect(phase5.phaseLabel).toBe('Draft Lengkap (5/5)');

    const recs5 = getDraftHelperRecommendations(
      full5,
      ['blissey', 'slowbro', 'mimikyu', 'espeon', 'pikachu'],
      new Set([...full5, 'blissey', 'slowbro', 'mimikyu', 'espeon', 'pikachu']),
      'All',
      'All',
      6
    );
    expect(recs5).toHaveLength(6);
    expect(recs5.every((r) => !full5.includes(r.pokemon.slug))).toBe(true);

    // 2. Pick 5 (4 picks) keeps Pick 5 label and returns limit (6) even under heavy lock-target counters
    const pick5Team = ['eldegoss', 'umbreon', 'zacian', 'feraligatr'];
    const enemyLockHeavy = ['clefable', 'pikachu', 'mimikyu', 'slowbro', 'machamp'];
    expect(getDraftPickPhaseInfo(analyzeTeam(pick5Team)).phaseLabel).toBe(
      'Pick 5 · Balance & Aman Counter'
    );
    const recsPick5 = getDraftHelperRecommendations(
      pick5Team,
      enemyLockHeavy,
      new Set([...pick5Team, ...enemyLockHeavy]),
      'All',
      'All',
      6
    );
    expect(recsPick5).toHaveLength(6);
  });

  it('Engine v4: computes EXP power curve, penalizes 3rd Lv 9 carry, recommends valid Double-Pick pair, anticipates enemy steals, and detects Fearless scarcity', () => {
    const heavyExp = analyzeTeam(['tyranitar', 'garchomp', 'gardevoir', 'snorlax', 'blissey']);
    expect(heavyExp.powerCurve.lv9Count).toBe(3);
    expect(heavyExp.powerCurve.expLoad).toBe('Berat');
    expect(
      heavyExp.weaknesses.some(
        (w) =>
          w.title.includes('Beban EXP Terlalu Berat') ||
          w.title.includes('Terlalu Berat di Late Game')
      )
    ).toBe(true);

    const earlyExp = analyzeTeam(['pikachu', 'espeon', 'leafeon', 'umbreon', 'eldegoss'], {
      setupsBySlug: {
        umbreon: { heldItems: ['Exp. Share', 'Aeos Cookie', 'Resonant Guard'] },
        eldegoss: { heldItems: ['Exp. Share', 'Muscle Band', 'Rapid-Fire Scarf'] },
      },
    });
    expect(earlyExp.powerCurve.expLoad).toBe('Ringan');
    expect(earlyExp.powerCurve.early).toBeGreaterThan(earlyExp.powerCurve.late);

    const recAfter2Lv9 = getDraftHelperRecommendations(
      ['tyranitar', 'gardevoir'],
      ['umbreon'],
      new Set(['tyranitar', 'gardevoir', 'umbreon']),
      'All',
      'All',
      15
    );
    const garchompRec = recAfter2Lv9.find((r) => r.pokemon.slug === 'garchomp');
    if (garchompRec) {
      expect(garchompRec.reasons.some((r) => r.includes('Beban EXP Lv 9'))).toBe(true);
    }

    const pair = getDoublePickPairRecommendation(
      ['zacian'],
      ['snorlax'],
      new Set(['zacian', 'snorlax']),
      {
        tierList: {
          'S+': ['blissey', 'blaziken'],
          S: ['umbreon', 'raichu', 'espeon'],
          'A+': [],
          A: [],
          B: [],
          C: [],
        },
      }
    );
    expect(pair).not.toBeNull();
    expect(pair!.first.slug).not.toBe(pair!.second.slug);
    expect(pair!.synergyReason.length).toBeGreaterThan(5);

    const enemyNotes = {
      id: 'rival-steal-test',
      name: 'Test Rival',
      tag: 'TST',
      stage: 'LCQ',
      threatLevel: 'High' as const,
      targetBans: [],
      firstPickBans: [],
      secondPickBans: [],
      draftHabits: '',
      inGameHabits: '',
      firstPickPlan: '',
      secondPickPlan: '',
      counterPlan: '',
      updatedAt: '',
      players: [
        {
          id: 'p1',
          slotNumber: 1 as const,
          ign: 'RivalSupp',
          role: 'Supporter' as const,
          priorityPicks: { mustBan: ['blissey'], primary: ['eldegoss'], comfort: [] },
          playerNotes: '',
        },
      ],
    };
    const stealRecs = getDraftHelperRecommendations(
      ['zacian'],
      ['snorlax'],
      new Set(['zacian', 'snorlax']),
      'All',
      'All',
      6,
      {
        enemyRival: enemyNotes,
        enemyNextPickCount: 2,
        tierList: { 'S+': ['blissey'], S: ['eldegoss'], 'A+': [], A: [], B: [], C: [] },
      }
    );
    expect(
      stealRecs.some((r) => r.pokemon.slug === 'blissey' && r.tags.includes('steal-enemy'))
    ).toBe(true);

    const lockedHealers = new Set([
      'blissey',
      'clefable',
      'eldegoss',
      'comfey',
      'hoopa',
      'alcremie',
      'vaporeon',
    ]);
    expect(
      computeFearlessScarcity({
        draftMode: 'fearless',
        activeSetIdx: 0,
        unavailableSlugs: lockedHealers,
      }).active
    ).toBe(false);
    expect(
      computeFearlessScarcity({
        draftMode: 'normal',
        activeSetIdx: 2,
        unavailableSlugs: lockedHealers,
      }).active
    ).toBe(false);

    const scarce = computeFearlessScarcity({
      draftMode: 'fearless',
      activeSetIdx: 1,
      unavailableSlugs: lockedHealers,
    });
    expect(scarce.active).toBe(true);
    expect(scarce.buckets.some((b) => b.key === 'healer')).toBe(true);

    const scarcePickRecs = getDraftHelperRecommendations(
      ['zacian'],
      ['snorlax'],
      lockedHealers,
      'All',
      'All',
      10,
      { draftMode: 'fearless', activeSetIdx: 1 }
    );
    expect(
      scarcePickRecs.some(
        (r) => (r.pokemon.slug === 'umbreon' || r.pokemon.slug === 'meganium') && r.tags.includes('pool-scarce')
      )
    ).toBe(true);

    const scarceBanRecs = getBanHelperRecommendations(
      null,
      'left',
      lockedHealers,
      10,
      { 'S+': [], S: [], 'A+': [], A: [], B: [], C: [] },
      2,
      'All',
      null,
      'Singkong Keju',
      null,
      { draftMode: 'fearless', activeSetIdx: 1, enemyPicks: ['snorlax'] }
    );
    expect(scarceBanRecs.some((r) => r.tags.includes('choke-pool'))).toBe(true);
  });
});
