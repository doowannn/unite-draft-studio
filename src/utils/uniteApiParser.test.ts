import { describe, expect, it } from 'vitest';
import {
  buildUniteApiUrl,
  extractUniteApiId,
  parseUniteApiMetaHtml,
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
});
