import { describe, expect, it } from 'vitest';
import {
  buildUniteApiUrl,
  classifyPlayerQuery,
  extractUniteApiId,
  parseUniteApiMetaHtml,
  parseUniteApiSearchHtml,
  parseUniteApiSmartPaste,
  resolvePokemonSlugFromText,
  suggestPoolTiersFromStats,
} from './uniteApiParser';

describe('uniteApiParser', () => {
  it('extracts valid UniteAPI IDs and rejects SSRF or invalid inputs', () => {
    expect(extractUniteApiId('10144190353600969420')).toBe('10144190353600969420');
    expect(extractUniteApiId('https://uniteapi.dev/en/p/10144190353600969420')).toBe(
      '10144190353600969420'
    );
    expect(extractUniteApiId('https://u-api.dev/my-slug_1')).toBe('my-slug_1');
    expect(extractUniteApiId('uniteapi.dev/en/p/abc-123')).toBe('abc-123');

    // Reject path traversal, external hosts, and non-ID symbols
    expect(extractUniteApiId('https://evil.example/en/p/10144190353600969420')).toBeNull();
    expect(extractUniteApiId('https://uniteapi.dev/en/rankings')).toBeNull();
    expect(extractUniteApiId('../../etc/passwd')).toBeNull();
    expect(extractUniteApiId('')).toBeNull();
    expect(buildUniteApiUrl('10144190353600969420')).toBe(
      'https://uniteapi.dev/en/p/10144190353600969420'
    );
  });

  it('parses public OpenGraph metadata from UniteAPI HTML and handles Player Not Found', () => {
    const html = `<!doctype html><html><head>
      <title>氷Ƥɴɪx・oƤツ - UniteAPI</title>
      <meta property="og:title" content="氷Ƥɴɪx・oƤツ - UniteAPI" />
      <meta property="og:description" content="Lv.92 Legend&#10;Battles: 8488 Wins: 5488 Win%: 64.7%" />
    </head><body></body></html>`;

    const res = parseUniteApiMetaHtml(html, '10144190353600969420');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.profile.ign).toBe('氷Ƥɴɪx・oƤツ');
      expect(res.profile.level).toBe(92);
      expect(res.profile.rank).toBe('Legend');
      expect(res.profile.battles).toBe(8488);
      expect(res.profile.wins).toBe(5488);
      expect(res.profile.winRate).toBe(64.7);
    }

    const notFound = parseUniteApiMetaHtml(
      '<html><head><title>Player Not Found</title></head></html>',
      '000000'
    );
    expect(notFound.ok).toBe(false);
    if (!notFound.ok) expect(notFound.reason).toBe('not_found');
  });

  it('resolves Pokémon aliases using longest match first', () => {
    expect(resolvePokemonSlugFromText('Mewtwo Y 45 Games 62%')).toBe('mewtwoy');
    expect(resolvePokemonSlugFromText('Mega Charizard X')).toBe('mega-charizard-x');
    expect(resolvePokemonSlugFromText('Alolan Ninetales')).toBe('ninetales');
    expect(resolvePokemonSlugFromText('Galarian Rapidash')).toBe('rapidash');
    expect(resolvePokemonSlugFromText('Mr. Mime')).toBe('mr-mime');
    expect(resolvePokemonSlugFromText('Ho-Oh')).toBe('ho-oh');
  });

  it('parses Smart Paste text for stats and match history', () => {
    const sample = `
      Lv.92 Legend
      Battles: 8488 Wins: 5488 Win%: 64.7%
      Blaziken 248 Games 66.1% Gold
      Zacian 190 Games 63.2%
      Mewtwo Y 40 55%
      Victory Ranked Blaziken 9/11 Skor 142 78k dmg
      Defeat Ranked Zacian 5/6 Score 88 61000 dmg
    `;
    const parsed = parseUniteApiSmartPaste(sample);
    expect(parsed.profilePatch.level).toBe(92);
    expect(parsed.profilePatch.battles).toBe(8488);
    expect(parsed.pokemonStats.length).toBe(3);
    expect(parsed.pokemonStats[0]).toEqual({
      slug: 'blaziken',
      games: 248,
      winRate: 66.1,
      ribbon: 'gold',
    });
    expect(parsed.matches.length).toBe(2);
    expect(parsed.matches[0].result).toBe('win');
    expect(parsed.matches[0].kills).toBe(9);
    expect(parsed.matches[0].assists).toBe(11);
    expect(parsed.matches[0].score).toBe(142);
    expect(parsed.matches[0].damageDealt).toBe(78000);
    expect(parsed.matches[1].result).toBe('loss');
    expect(parsed.matches[1].damageDealt).toBe(61000);
  });

  it('suggests BAN / PRIO / FLEX pool tiers from player stats', () => {
    const tiers = suggestPoolTiersFromStats([
      { slug: 'blaziken', games: 248, winRate: 66.1 },
      { slug: 'zacian', games: 190, winRate: 63.2 },
      { slug: 'mimikyu', games: 80, winRate: 56.0 },
      { slug: 'urshifu', games: 60, winRate: 54.0 },
      { slug: 'raichu', games: 40, winRate: 52.0 },
      { slug: 'umbreon', games: 30, winRate: 51.0 },
    ]);
    expect(tiers.mustBan).toEqual(['blaziken', 'zacian']);
    expect(tiers.primary).toEqual(['mimikyu', 'urshifu', 'raichu']);
    expect(tiers.comfort).toEqual(['umbreon']);
  });

  it('parses UniteAPI Season Pokémon cards without % sign plus header & breakdown rows', () => {
    const sample = `
      GUILD 4-Leaf-Clover
      13x Master
      2,561 MP
      FAVORITE Zoroark
      SEASON POKEMON
      Zoroark
      Games Win%
      49 81.6
      SEASON 49 BATTLES 40 WINS 9 LOSSES 46 MVP
      ALL TIME 1027 BATTLES 695 WINS 332 LOSSES 740 MVP
      2
      Galarian Rapidash
      Games
      28
      Win%
      60.7
    `;
    const parsed = parseUniteApiSmartPaste(sample);
    expect(parsed.profilePatch.guild).toBe('4-Leaf-Clover');
    expect(parsed.profilePatch.rankSubtitle).toBe('13x Master');
    expect(parsed.profilePatch.masterPoints).toBe(2561);
    expect(parsed.profilePatch.favoritePokemonSlug).toBe('zoroark');
    expect(parsed.pokemonStats).toHaveLength(2);
    expect(parsed.pokemonStats[0]).toMatchObject({
      slug: 'zoroark',
      games: 49,
      winRate: 81.6,
      wins: 40,
      losses: 9,
      mvps: 46,
      allTimeGames: 1027,
      allTimeWins: 695,
      allTimeLosses: 332,
      allTimeMvps: 740,
    });
    expect(parsed.pokemonStats[1]).toMatchObject({
      slug: 'rapidash',
      games: 28,
      winRate: 60.7,
    });
  });

  it('parses UniteAPI multi-line Match History blocks with defaultMode fallback and explicit override', () => {
    const sample = `
      5 days ago
      Theia Sky Ruins
      5-stack
      Surrendered
      Galarian Rapidash
      366 vs 627
      12 / 12 / 0
      147k 39% DMG
      86k 29% TKN
      12k 7% HEAL
      6 days ago
      Theia Sky Ruins
      5-stack
      Quick Play
      Zoroark
      473 vs 52
      16 / 4 / 0
      95k 28% DMG
      34k 14% TKN
      18k 21% HEAL
    `;
    const parsed = parseUniteApiSmartPaste(sample, 'Tournament');
    expect(parsed.matches).toHaveLength(2);
    expect(parsed.matches[0]).toMatchObject({
      mode: 'Tournament',
      result: 'loss',
      pokemonSlug: 'rapidash',
      arena: 'Theia Sky Ruins',
      queueType: '5-stack',
      surrendered: true,
      allyScore: 366,
      enemyScore: 627,
      kills: 12,
      assists: 12,
      interrupts: 0,
      damageDealt: 147000,
      damageDealtPct: 39,
      damageTaken: 86000,
      damageTakenPct: 29,
      healing: 12000,
      healingPct: 7,
      playedAt: '5 days ago',
    });
    // Explicit "Quick Play" overrides defaultMode
    expect(parsed.matches[1]).toMatchObject({
      mode: 'Quick',
      result: 'win',
      pokemonSlug: 'zoroark',
      allyScore: 473,
      enemyScore: 52,
    });
  });

  it('classifies numeric ID, UniteAPI URL, short UID, IGN, and rejects non-UniteAPI URLs', () => {
    expect(classifyPlayerQuery('10144190353600969420')).toEqual({
      kind: 'direct_id',
      trainerId: '10144190353600969420',
    });
    expect(classifyPlayerQuery('https://uniteapi.dev/en/p/10144190353600969420')).toEqual({
      kind: 'direct_id',
      trainerId: '10144190353600969420',
    });
    expect(classifyPlayerQuery('#qkrrhe0')).toEqual({
      kind: 'search',
      query: 'QKRRHE0',
      shortUid: 'QKRRHE0',
    });
    expect(classifyPlayerQuery('QKRRHE0')).toEqual({
      kind: 'search',
      query: 'QKRRHE0',
      shortUid: 'QKRRHE0',
    });
    expect(classifyPlayerQuery('CrisHeroes')).toEqual({
      kind: 'search',
      query: 'CrisHeroes',
    });
    expect(classifyPlayerQuery('氷Ƥɴɪx・oƤツ')).toEqual({
      kind: 'search',
      query: '氷Ƥɴɪx・oƤツ',
    });
    expect(classifyPlayerQuery('https://evil.example/en/p/123').kind).toBe('invalid');
    expect(classifyPlayerQuery('../../etc/passwd').kind).toBe('invalid');
  });

  it('parses UniteAPI public search HTML into deduplicated player candidates', () => {
    const html = `
      <a href="/en/p/10144190353600969420">
        <div><p class="font-medium truncate">氷Ƥɴɪx・oƤツ</p><p>Level <!-- -->92</p></div>
        <div><span class="text-sm font-medium tabular-nums">2,561</span></div>
      </a>
      <a href="/en/p/10144190353600969420">duplicate</a>
      <a href="/en/p/11802581043204784289">
        <div><p>CrisHeroes</p><p>Level <!-- -->142</p></div>
        <div><span>523</span></div>
      </a>
    `;
    const candidates = parseUniteApiSearchHtml(html);
    expect(candidates).toHaveLength(2);
    expect(candidates[0]).toEqual({
      trainerId: '10144190353600969420',
      ign: '氷Ƥɴɪx・oƤツ',
      level: 92,
      masterPoints: 2561,
      profileUrl: 'https://uniteapi.dev/en/p/10144190353600969420',
    });
    expect(candidates[1]).toEqual({
      trainerId: '11802581043204784289',
      ign: 'CrisHeroes',
      level: 142,
      masterPoints: 523,
      profileUrl: 'https://uniteapi.dev/en/p/11802581043204784289',
    });
  });
});
