import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '../src/data/pokemon.json');

const NATIONAL_DEX_BY_SLUG = {
  venusaur: 3,
  charizard: 6,
  'mega-charizard-x': 6,
  'mega-charizard-y': 6,
  blastoise: 9,
  pikachu: 25,
  raichu: 26,
  clefable: 36,
  ninetales: 38,
  wigglytuff: 40,
  meowth: 52,
  psyduck: 54,
  machamp: 68,
  rapidash: 78,
  slowbro: 80,
  dodrio: 85,
  gengar: 94,
  'mr-mime': 122,
  scyther: 123,
  gyarados: 130,
  'mega-gyarados': 130,
  lapras: 131,
  vaporeon: 134,
  jolteon: 135,
  flareon: 136,
  snorlax: 143,
  articuno: 144,
  zapdos: 145,
  moltres: 146,
  dragonite: 149,
  mewtwox: 150,
  mewtwoy: 150,
  mew: 151,
  meganium: 154,
  typhlosion: 157,
  feraligatr: 160,
  azumarill: 184,
  espeon: 196,
  umbreon: 197,
  scizor: 212,
  blissey: 242,
  suicune: 245,
  tyranitar: 248,
  'ho-oh': 250,
  blaziken: 257,
  gardevoir: 282,
  sableye: 302,
  absol: 359,
  metagross: 376,
  latias: 380,
  latios: 381,
  empoleon: 395,
  garchomp: 445,
  lucario: 448,
  'mega-lucario': 448,
  leafeon: 470,
  glaceon: 471,
  mamoswine: 473,
  palkia: 484,
  darkrai: 491,
  crustle: 558,
  zoroark: 571,
  chandelure: 609,
  reshiram: 643,
  delphox: 655,
  greninja: 658,
  talonflame: 663,
  aegislash: 681,
  sylveon: 700,
  goodra: 706,
  trevenant: 709,
  yveltal: 717,
  hoopa: 720,
  decidueye: 724,
  tsareena: 763,
  comfey: 764,
  mimikyu: 778,
  dhelmise: 781,
  solgaleo: 791,
  buzzwole: 794,
  zeraora: 807,
  cinderace: 815,
  inteleon: 818,
  greedent: 820,
  eldegoss: 830,
  cramorant: 845,
  toxtricity: 849,
  sirfetchd: 865,
  alcremie: 869,
  falinks: 870,
  morpeko: 877,
  duraludon: 884,
  dragapult: 887,
  zacian: 888,
  urshifu: 892,
  meowscarada: 908,
  skeledirge: 911,
  quaquaval: 914,
  pawmot: 923,
  armarouge: 936,
  ceruledge: 937,
  tinkaton: 959,
  miraidon: 1008,
};

function toSlug(rawName) {
  return String(rawName)
    .toLowerCase()
    .replace(/\./g, '-')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

function clamp(v, min = 20, max = 98) {
  return Math.max(min, Math.min(max, Math.round(v)));
}

const LANE_ONLY_CARRIES = new Set([
  'pikachu', 'ninetales', 'espeon', 'sylveon', 'cramorant', 'armarouge', 'mew',
  'lucario', 'mega-lucario', 'buzzwole', 'tsareena', 'machamp', 'azumarill',
  'dhelmise', 'tinkaton', 'aegislash', 'scizor', 'suicune', 'sirfetchd',
  'metagross', 'falinks', 'feraligatr', 'empoleon', 'solgaleo',
]);

const FLEX_ALL_ROUTES_CARRIES = new Set([
  'zacian', 'blaziken', 'ceruledge', 'mimikyu', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
  'dragonite', 'tyranitar', 'garchomp', 'gyarados', 'mega-gyarados',
  'venusaur', 'raichu', 'gardevoir', 'delphox', 'chandelure', 'decidueye',
  'inteleon', 'miraidon', 'mewtwoy', 'mewtwox', 'duraludon',
]);

function extractRoutes(p) {
  const slug = toSlug(p.name);
  const role = p.tags?.role || 'Attacker';
  if (role === 'Defender') return ['Lower Route', 'Upper Route'];
  if (role === 'Supporter') return ['Upper Route', 'Lower Route'];
  if (LANE_ONLY_CARRIES.has(slug)) {
    return role === 'All-Rounder' || slug === 'sylveon' || slug === 'armarouge'
      ? ['Upper Route', 'Lower Route']
      : ['Lower Route', 'Upper Route'];
  }
  if (FLEX_ALL_ROUTES_CARRIES.has(slug)) {
    return role === 'All-Rounder'
      ? ['Upper Route', 'Lower Route', 'Jungle']
      : ['Lower Route', 'Upper Route', 'Jungle'];
  }

  const lanes = new Set();
  const builds = Array.isArray(p.builds) ? p.builds : [];
  for (const b of builds) {
    const laneStr = String(b.lane || '').toLowerCase();
    if (laneStr.includes('top') || laneStr.includes('upper')) lanes.add('Upper Route');
    if (laneStr.includes('bot') || laneStr.includes('lower')) lanes.add('Lower Route');
    if (laneStr.includes('jung') || laneStr.includes('center') || laneStr.includes('mid')) lanes.add('Jungle');
    if (laneStr.includes('anywhere') || laneStr.includes('lane')) {
      lanes.add('Upper Route');
      lanes.add('Lower Route');
      if (role === 'Speedster' || role === 'Attacker' || role === 'All-Rounder') {
        lanes.add('Jungle');
      }
    }
  }
  if (lanes.size === 0) {
    if (role === 'Speedster') {
      lanes.add('Jungle');
      lanes.add('Upper Route');
    } else if (role === 'Defender' || role === 'Supporter') {
      lanes.add('Upper Route');
      lanes.add('Lower Route');
    } else if (role === 'All-Rounder') {
      lanes.add('Upper Route');
      lanes.add('Lower Route');
      lanes.add('Jungle');
    } else {
      lanes.add('Lower Route');
      lanes.add('Jungle');
    }
  }
  return Array.from(lanes);
}

function extractMoves(p) {
  const slot1 = new Set();
  const slot2 = new Set();
  const skills = Array.isArray(p.skills) ? p.skills : [];
  let moveGroupIndex = 0;

  for (const s of skills) {
    if (s.upgrades && Array.isArray(s.upgrades) && s.upgrades.length > 0) {
      const target = moveGroupIndex === 0 ? slot1 : slot2;
      for (const up of s.upgrades) {
        if (up.name) target.add(up.name);
      }
      moveGroupIndex++;
    }
  }

  // Fallback to builds upgrades if skills didn't expose upgrades
  if (slot1.size === 0 && Array.isArray(p.builds)) {
    for (const b of p.builds) {
      if (Array.isArray(b.upgrade)) {
        if (b.upgrade[0]) slot1.add(b.upgrade[0]);
        if (b.upgrade[1]) slot2.add(b.upgrade[1]);
      }
    }
  }

  return {
    slot1: Array.from(slot1),
    slot2: Array.from(slot2),
  };
}

function deriveStatsAndTraits(p) {
  const role = p.tags?.role || 'Attacker';
  const range = p.tags?.range || 'Melee';
  const tier = String(p.tier || 'B').toUpperCase();
  const skills = Array.isArray(p.skills) ? p.skills : [];

  // Collect all skill types and descriptions
  const typeCounts = {};
  let descBlob = '';
  for (const s of skills) {
    const t = String(s.type || '').toLowerCase();
    if (t) typeCounts[t] = (typeCounts[t] || 0) + 1;
    descBlob += ' ' + String(s.description || '').toLowerCase();
    if (Array.isArray(s.upgrades)) {
      for (const u of s.upgrades) {
        const ut = String(u.type || '').toLowerCase();
        if (ut) typeCounts[ut] = (typeCounts[ut] || 0) + 1;
        descBlob += ' ' + String(u.description || '').toLowerCase();
      }
    }
  }

  const hindranceCount = typeCounts['hindrance'] || 0;
  const dashCount = typeCounts['dash'] || 0;
  const areaCount = typeCounts['area'] || 0;
  const recoveryCount = typeCounts['recovery'] || 0;
  const buffCount = typeCounts['buff'] || 0;
  const sureHitCount = typeCounts['sure hit'] || 0;
  const debuffCount = typeCounts['debuff'] || 0;

  const hasShield = descBlob.includes('shield');
  const hasHeal = recoveryCount > 0 || descBlob.includes('restore') || descBlob.includes('hp recovery') || descBlob.includes('heals');
  const hasStun = hindranceCount > 0 || descBlob.includes('stun') || descBlob.includes('shove') || descBlob.includes('throw') || descBlob.includes('incapacitate') || descBlob.includes('freeze');
  const hasUnstoppable = descBlob.includes('unstoppable') || descBlob.includes('hindrance resistant');
  const hasExecuteOrSecure = sureHitCount > 0 || descBlob.includes('missing hp') || descBlob.includes('remaining hp') || descBlob.includes('crit');
  const hasDisengage = dashCount >= 2 || descBlob.includes('movement speed') || descBlob.includes('pushes') || descBlob.includes('shoves');

  // Role baselines
  const baseByRole = {
    Attacker: { attack: 84, durability: 40, cc: 52, mobility: 56, objectives: 78, teamfight: 74 },
    'All-Rounder': { attack: 78, durability: 72, cc: 62, mobility: 66, objectives: 72, teamfight: 76 },
    Defender: { attack: 48, durability: 90, cc: 82, mobility: 52, objectives: 58, teamfight: 84 },
    Speedster: { attack: 88, durability: 42, cc: 50, mobility: 90, objectives: 76, teamfight: 64 },
    Supporter: { attack: 40, durability: 70, cc: 74, mobility: 60, objectives: 48, teamfight: 86 },
  };

  const base = { ...(baseByRole[role] || baseByRole.Attacker) };
  const tierBonus = tier.startsWith('S') ? 5 : tier.startsWith('A') ? 2 : 0;

  const stats = {
    attack: clamp(base.attack + areaCount * 2 + sureHitCount * 2 + tierBonus),
    durability: clamp(base.durability + (hasShield ? 6 : 0) + (hasHeal ? 5 : 0) + (range === 'Melee' ? 4 : -4)),
    cc: clamp(base.cc + hindranceCount * 6 + debuffCount * 3 + (hasStun ? 4 : 0)),
    mobility: clamp(base.mobility + dashCount * 7 + (hasUnstoppable ? 3 : 0)),
    objectives: clamp(base.objectives + (hasExecuteOrSecure ? 6 : 0) + areaCount * 2 + tierBonus),
    teamfight: clamp(base.teamfight + areaCount * 4 + hindranceCount * 3 + (hasShield ? 4 : 0) + tierBonus),
  };

  // Derive 13 PokemonHub traits
  const traits = new Set();
  const strongTraits = new Set();

  if (role === 'Defender' || (role === 'All-Rounder' && (dashCount > 0 || hindranceCount > 0)) || (role === 'Supporter' && hindranceCount >= 2)) {
    traits.add('Teamfight initiation');
    if (role === 'Defender' || (hindranceCount >= 2 && dashCount >= 1)) {
      strongTraits.add('Teamfight initiation');
    }
  }
  if (role === 'Supporter' || role === 'Defender' || (hasShield && hasStun)) {
    traits.add('Ally protection');
  }
  if (role === 'Speedster' || role === 'Attacker' || stats.attack >= 82) {
    traits.add('Burst damage');
  }
  if (role === 'All-Rounder' || (role === 'Defender' && hasHeal) || (hasHeal && range === 'Melee')) {
    traits.add('Sustained fighting');
  }
  if (range === 'Ranged' && (role === 'Attacker' || areaCount >= 2 || sureHitCount >= 1)) {
    traits.add('Ranged Poke');
  }
  const STRONG_SECURE_SLUGS = new Set([
    'blaziken', 'dragonite', 'zacian', 'inteleon', 'venusaur', 'decidueye',
    'urshifu', 'leafeon', 'talonflame', 'lucario', 'mega-lucario', 'mew',
    'gardevoir', 'miraidon', 'duraludon', 'cinderace', 'chandelure',
    'espeon', 'zapdos', 'greninja', 'delphox', 'ceruledge', 'armarouge', 'dhelmise', 'meowscarada',
  ]);
  const EXTRA_CC_SLUGS = new Set([
    'darkrai', 'delphox', 'espeon', 'eldegoss', 'latias', 'gyarados',
    'dhelmise', 'tinkaton', 'charizard', 'mega-charizard-x', 'mewtwox',
    'zapdos', 'morpeko', 'skeledirge',
  ]);
  const NON_FRONTLINE_ALLROUNDER_SLUGS = new Set([
    'mega-charizard-y', 'scyther', 'mimikyu', 'ceruledge', 'suicune',
  ]);
  const NON_INITIATOR_SUPPORTER_SLUGS = new Set(['sableye', 'comfey']);
  const EXTRA_SHIELD_SLUGS = new Set(['eldegoss', 'alcremie']);
  const EXTRA_RECOVERY_SLUGS = new Set(['hoopa', 'goodra', 'trevenant', 'lapras', 'greedent', 'ho-oh']);
  const UTILITY_STUN_SLUGS = new Set(['suicune']);
  const ELITE_RIP_STAT_SLUGS = new Set(['zacian', 'blaziken', 'dragonite', 'ceruledge']);
  const BIG_UNITE_STAT_SLUGS = new Set([
    'blastoise', 'espeon', 'quaquaval', 'slowbro', 'suicune', 'ceruledge', 'trevenant',
    'umbreon', 'psyduck', 'hoopa', 'mr-mime', 'machamp', 'gyarados', 'mega-gyarados',
    'miraidon', 'garchomp', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
    'crustle', 'snorlax', 'blissey', 'mega-lucario', 'mewtwox', 'mewtwoy',
    'skeledirge', 'alcremie', 'ho-oh', 'solgaleo',
    'gardevoir', 'delphox', 'wigglytuff', 'clefable', 'duraludon',
  ]);
  const EARLY_GAME_SLUGS = new Set([
    'mew', 'mewtwoy', 'mewtwox', 'zacian', 'miraidon', 'suicune', 'pikachu',
    'cramorant', 'espeon', 'leafeon', 'absol', 'zoroark', 'lucario', 'snorlax',
    'hoopa', 'sableye', 'eldegoss', 'buzzwole', 'dodrio', 'psyduck', 'mamoswine',
    'wigglytuff', 'articuno', 'zapdos', 'moltres', 'latias', 'latios', 'inteleon',
  ]);
  const LATE_GAME_SLUGS = new Set([
    'tyranitar', 'dragapult', 'gardevoir', 'garchomp', 'gyarados', 'mega-gyarados',
    'greninja', 'cinderace', 'decidueye', 'dragonite', 'charizard',
    'mega-charizard-x', 'mega-charizard-y', 'delphox', 'chandelure', 'blastoise',
    'typhlosion', 'skeledirge', 'armarouge', 'raichu', 'duraludon', 'glaceon',
    'reshiram', 'palkia',
  ]);

  const slug = toSlug(p.name);
  // Objective Secure is strictly reserved for elite burst last-hitters
  if (STRONG_SECURE_SLUGS.has(slug)) {
    traits.add('Objective Secure');
    strongTraits.add('Objective Secure');
    stats.objectives = Math.max(stats.objectives, 88);
  } else {
    traits.delete('Objective Secure');
    strongTraits.delete('Objective Secure');
  }
  if (dashCount >= 1 || role === 'Speedster' || stats.mobility >= 70) {
    traits.add('Mobility');
  }
  if (hasStun || hindranceCount >= 1 || role === 'Defender' || EXTRA_CC_SLUGS.has(slug)) {
    traits.add('Hindrance');
    if (hindranceCount >= 2 || role === 'Defender') {
      strongTraits.add('Hindrance');
    }
  }
  const EXTRA_FRONTLINE_SLUGS = new Set(['mr-mime', 'wigglytuff', 'dragonite']);
  if (
    role === 'Defender' ||
    (role === 'All-Rounder' && stats.durability >= 74 && !NON_FRONTLINE_ALLROUNDER_SLUGS.has(slug)) ||
    EXTRA_FRONTLINE_SLUGS.has(slug)
  ) {
    traits.add('Frontline durability');
  }
  if ((hasHeal && (role === 'Supporter' || recoveryCount >= 1)) || EXTRA_RECOVERY_SLUGS.has(slug)) {
    traits.add('Recovery');
  }
  if ((hasShield && (role === 'Supporter' || role === 'Defender' || buffCount >= 1)) || EXTRA_SHIELD_SLUGS.has(slug)) {
    traits.add('Shield');
  }
  if (slug === 'goodra') traits.add('Sustained fighting');
  if (slug === 'alcremie') strongTraits.add('Hindrance');
  if (NON_INITIATOR_SUPPORTER_SLUGS.has(slug)) {
    traits.delete('Teamfight initiation');
    strongTraits.delete('Teamfight initiation');
  }
  if (slug === 'yveltal') {
    for (const t of ['Recovery', 'Mobility', 'Teamfight initiation']) traits.add(t);
  }
  if (slug === 'toxtricity') {
    for (const t of ['Mobility', 'Late-game scaling']) traits.add(t);
  }
  if (slug === 'morpeko') {
    for (const t of ['Hindrance', 'Early-game pressure']) traits.add(t);
  }
  if (slug === 'darkrai') {
    for (const t of ['Disengage', 'Teamfight initiation']) traits.add(t);
  }
  if (slug === 'rapidash') {
    for (const t of ['Disengage', 'Early-game pressure']) traits.add(t);
  }
  if (slug === 'jolteon' || slug === 'meowth') {
    traits.add('Early-game pressure');
  }
  if (slug === 'skeledirge') {
    for (const t of ['Sustained fighting', 'Hindrance']) traits.add(t);
  }
  if (hasDisengage || role === 'Supporter') {
    traits.add('Disengage');
  }
  if (UTILITY_STUN_SLUGS.has(slug)) {
    traits.delete('Burst damage');
    traits.delete('Sustained fighting');
    traits.add('Teamfight initiation');
    traits.add('Ally protection');
    traits.add('Disengage');
    traits.add('Hindrance');
    strongTraits.add('Hindrance');
    stats.attack = Math.min(stats.attack, 66);
    stats.durability = Math.max(stats.durability, 78);
    stats.cc = Math.max(stats.cc, 94);
    stats.objectives = Math.min(stats.objectives, 68);
  }
  if (ELITE_RIP_STAT_SLUGS.has(slug)) {
    stats.objectives = Math.max(stats.objectives, 86);
  }
  if (BIG_UNITE_STAT_SLUGS.has(slug)) {
    stats.teamfight = Math.max(stats.teamfight, 86);
  }

  // Early-game pressure vs Late-game scaling (curated competitive power spikes)
  if (EARLY_GAME_SLUGS.has(slug)) {
    traits.add('Early-game pressure');
    traits.delete('Late-game scaling');
  } else if (LATE_GAME_SLUGS.has(slug)) {
    traits.add('Late-game scaling');
  }

  return {
    stats,
    traits: Array.from(traits),
    strongTraits: Array.from(strongTraits),
  };
}

function normalizeHeldItemName(name) {
  if (name === 'Exp Share') return 'Exp. Share';
  if (name === 'Rapid Fire Scarf') return 'Rapid-Fire Scarf';
  return name;
}

async function main() {
  console.log('Fetching https://unite-db.com/pokemon.json ...');
  const res = await fetch('https://unite-db.com/pokemon.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const raw = await res.json();

  const list = raw
    .map((p) => {
      const slug = toSlug(p.name);
      const { stats, traits, strongTraits } = deriveStatsAndTraits(p);
      const firstBuild = Array.isArray(p.builds) && p.builds.length > 0 ? p.builds[0] : null;
      return {
        id: p.id,
        pokedexNumber: NATIONAL_DEX_BY_SLUG[slug] ?? 9999,
        slug,
        name: p.name,
        displayName: p.display_name || p.name,
        thumbnailUrl: `https://unite-db.com/img/pokemon/thumbnail/${slug}.webp`,
        portraitUrl: `https://unite-db.com/img/pokemon/portrait/${slug}.webp`,
        role: p.tags?.role || 'Attacker',
        range: p.tags?.range || 'Melee',
        damageType: p.damage_type || 'Physical',
        difficulty: p.tags?.difficulty || 'Intermediate',
        tier: p.tier || 'B',
        routes: extractRoutes(p),
        moves: extractMoves(p),
        defaultBuild: firstBuild
          ? {
              heldItems: Array.isArray(firstBuild.held_items)
                ? firstBuild.held_items.slice(0, 3).map(normalizeHeldItemName)
                : [],
              battleItem: firstBuild.battle_item || 'Eject Button',
            }
          : undefined,
        stats,
        traits,
        strongTraits,
      };
    })
    .sort((a, b) => a.pokedexNumber - b.pokedexNumber || a.displayName.localeCompare(b.displayName));

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(list, null, 2), 'utf8');
  console.log(`Saved ${list.length} Pokémon to ${OUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
