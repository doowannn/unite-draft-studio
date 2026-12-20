import type { PickSetup } from '../types/draft';
import type { ArchetypeTag, PokemonData, PokemonOverridesMap, PokemonTrait } from '../types/pokemon';

export const ALL_ARCHETYPES: { key: ArchetypeTag; label: string; desc: string }[] = [
  { key: 'bruiser', label: 'Bruiser / Brawl', desc: 'Melee sustained fighter (Blaziken, Tsareena, Scizor, Buzzwole, Urshifu)' },
  { key: 'auto-attacker', label: 'Auto-Attacker (ADC)', desc: 'Andalkan Attack Speed / basic attack (Raichu, Urshifu Surging, Cinderace, Dragapult)' },
  { key: 'dive', label: 'Dive / Assassin', desc: 'Mobilitas tinggi untuk menerobos backline (Zoroark, Dodrio, Leafeon, Mimikyu)' },
  { key: 'poke', label: 'Ranged Poke / Mage', desc: 'Damage jarak jauh & zoning (Inteleon, Venusaur, Miraidon, Gardevoir, Pikachu)' },
  { key: 'hypercarry', label: 'Hypercarry', desc: 'Carry scaling yang sangat kuat saat dilindungi (Dragapult, Raichu, Mewtwo Y, Decidueye)' },
  { key: 'enchanter-heal', label: 'Enchanter Heal', desc: 'Supporter heal/sustain (Blissey, Clefable, Eldegoss, Comfey, Alcremie)' },
  { key: 'enchanter-shield', label: 'Enchanter Shield / Buff', desc: 'Supporter shield, anti-CC, atau speed buff (Blissey Safeguard/HH, Eldegoss, Alcremie)' },
  { key: 'peel-tank', label: 'Peel Tank', desc: 'Defender pelindung carry (Slowbro, Umbreon, Snorlax, Ho-Oh)' },
  { key: 'engage-tank', label: 'Engage Tank', desc: 'Defender pembuka war (Blastoise, Trevenant, Mamoswine, Lapras, Ho-Oh)' },
  { key: 'portal-macro', label: 'Portal / Macro', desc: 'Pengatur rotasi & reset war global (Hoopa, Sableye)' },
];

const CURATED_ARCHETYPES: Record<string, ArchetypeTag[]> = {
  // Iconic Enchanters & Supports
  blissey: ['enchanter-heal', 'enchanter-shield'],
  comfey: ['enchanter-heal', 'enchanter-shield'],
  clefable: ['enchanter-heal'],
  eldegoss: ['enchanter-heal', 'enchanter-shield'],
  alcremie: ['enchanter-heal', 'enchanter-shield'],
  hoopa: ['portal-macro', 'enchanter-shield'],
  wigglytuff: ['peel-tank', 'engage-tank'],
  'mr-mime': ['peel-tank', 'enchanter-shield'],
  sableye: ['portal-macro'],

  // Iconic Bruisers
  blaziken: ['bruiser', 'dive'],
  tsareena: ['bruiser', 'dive'],
  scizor: ['bruiser'],
  buzzwole: ['bruiser'],
  azumarill: ['bruiser'],
  ceruledge: ['bruiser', 'dive'],
  gyarados: ['bruiser', 'auto-attacker'],
  'mega-gyarados': ['bruiser', 'auto-attacker'],
  falinks: ['bruiser'],
  metagross: ['bruiser'],
  lucario: ['bruiser', 'dive'],
  'mega-lucario': ['bruiser', 'dive'],
  aegislash: ['bruiser'],
  zacian: ['bruiser', 'auto-attacker'],
  tyranitar: ['bruiser', 'auto-attacker', 'hypercarry'],
  garchomp: ['bruiser', 'auto-attacker'],
  machamp: ['bruiser', 'dive'],
  dragonite: ['bruiser', 'auto-attacker'],
  charizard: ['bruiser', 'auto-attacker'],
  'mega-charizard-x': ['bruiser', 'auto-attacker'],
  'mega-charizard-y': ['bruiser', 'poke'],
  mewtwox: ['bruiser', 'auto-attacker'],
  urshifu: ['bruiser', 'auto-attacker'],
  tinkaton: ['bruiser'],
  sirfetchd: ['bruiser'],
  pawmot: ['bruiser', 'dive'],
  quaquaval: ['bruiser', 'dive'],
  feraligatr: ['bruiser'],
  empoleon: ['bruiser'],
  dhelmise: ['bruiser'],

  // Iconic Auto-Attackers & Hypercarries
  raichu: ['auto-attacker', 'hypercarry', 'poke'],
  cinderace: ['auto-attacker', 'hypercarry'],
  greninja: ['auto-attacker', 'hypercarry', 'dive'],
  dragapult: ['auto-attacker', 'hypercarry'],
  decidueye: ['auto-attacker', 'poke', 'hypercarry'],
  duraludon: ['auto-attacker', 'hypercarry'],
  mewtwoy: ['auto-attacker', 'hypercarry'],
  glaceon: ['auto-attacker', 'poke'],
  ninetales: ['poke', 'auto-attacker'],
  sylveon: ['poke', 'bruiser'],
  morpeko: ['auto-attacker', 'dive'],

  // Iconic Poke / Mages
  pikachu: ['poke'],
  venusaur: ['poke', 'bruiser'],
  inteleon: ['poke', 'hypercarry'],
  gardevoir: ['poke', 'hypercarry'],
  miraidon: ['poke', 'hypercarry'],
  chandelure: ['poke', 'hypercarry'],
  delphox: ['poke'],
  espeon: ['poke'],
  armarouge: ['poke', 'bruiser'],
  mew: ['poke'],
  cramorant: ['poke'],
  latios: ['poke', 'hypercarry'],
  toxtricity: ['poke'],
  typhlosion: ['poke'],
  skeledirge: ['poke', 'bruiser'],
  zapdos: ['poke', 'hypercarry'],
  reshiram: ['poke', 'hypercarry'],
  yveltal: ['poke', 'dive'],
  suicune: ['poke', 'peel-tank'],

  // Iconic Divers / Speedsters
  zoroark: ['dive'],
  dodrio: ['dive'],
  leafeon: ['dive'],
  absol: ['dive'],
  gengar: ['dive'],
  talonflame: ['dive'],
  zeraora: ['dive', 'bruiser'],
  meowscarada: ['dive', 'auto-attacker'],
  mimikyu: ['dive', 'bruiser'],
  darkrai: ['dive'],
  scyther: ['dive'],
  rapidash: ['dive'],
  meowth: ['dive'],
  jolteon: ['dive', 'poke'],

  // Additional Bruisers / Legends
  flareon: ['bruiser', 'dive'],
  moltres: ['bruiser', 'poke'],
  palkia: ['bruiser', 'hypercarry'],
  solgaleo: ['bruiser', 'engage-tank'],

  // Iconic Defenders & Utility Supports
  umbreon: ['peel-tank', 'engage-tank'],
  slowbro: ['peel-tank'],
  'ho-oh': ['peel-tank', 'engage-tank'],
  blastoise: ['engage-tank', 'peel-tank'],
  trevenant: ['engage-tank', 'bruiser'],
  snorlax: ['peel-tank', 'engage-tank'],
  mamoswine: ['engage-tank', 'peel-tank'],
  lapras: ['engage-tank', 'bruiser'],
  goodra: ['bruiser', 'peel-tank'],
  crustle: ['engage-tank'],
  greedent: ['bruiser'],
  vaporeon: ['peel-tank', 'enchanter-heal'],
  articuno: ['engage-tank', 'peel-tank'],
  psyduck: ['peel-tank', 'poke'],
  latias: ['poke', 'enchanter-shield'],
  meganium: ['enchanter-heal', 'peel-tank'],
};

export const SPECIES_EXCLUSION_GROUPS: string[][] = [
  ['mewtwox', 'mewtwoy'],
  ['charizard', 'mega-charizard-x', 'mega-charizard-y'],
  ['lucario', 'mega-lucario'],
  ['gyarados', 'mega-gyarados'],
  ['scyther', 'scizor'],
];

export function getConflictingSpeciesSlugs(slug: string): string[] {
  const group = SPECIES_EXCLUSION_GROUPS.find((g) => g.includes(slug));
  return group ? group.filter((s) => s !== slug) : [];
}

export function getDefaultArchetypes(p: PokemonData): ArchetypeTag[] {
  if (CURATED_ARCHETYPES[p.slug]) return [...CURATED_ARCHETYPES[p.slug]];
  const tags: ArchetypeTag[] = [];
  if (p.role === 'All-Rounder') tags.push('bruiser');
  if (p.role === 'Speedster') tags.push('dive');
  if (p.role === 'Defender') tags.push('peel-tank', 'engage-tank');
  if (p.role === 'Supporter') tags.push('enchanter-heal');
  if (p.role === 'Attacker') tags.push(p.damageType === 'Physical' ? 'auto-attacker' : 'poke');
  return tags;
}

export function getEffectiveArchetypes(
  p: PokemonData,
  overrides?: PokemonOverridesMap | null
): ArchetypeTag[] {
  const ov = overrides?.[p.slug];
  if (ov?.archetypes && ov.archetypes.length > 0) return ov.archetypes;
  return getDefaultArchetypes(p);
}

export function applyPokemonOverride(
  p: PokemonData,
  overrides?: PokemonOverridesMap | null
): PokemonData {
  const ov = overrides?.[p.slug];
  if (!ov) return p;
  const hasCustomTraits = Boolean(ov.traits && ov.traits.length > 0);
  const nextTraits = hasCustomTraits ? ov.traits! : p.traits;
  const nextStrongTraits = hasCustomTraits
    ? (p.strongTraits || []).filter((st) => nextTraits.includes(st))
    : p.strongTraits;
  return {
    ...p,
    routes: ov.routes && ov.routes.length > 0 ? ov.routes : p.routes,
    traits: nextTraits,
    strongTraits: nextStrongTraits,
    defaultBuild: {
      heldItems:
        ov.defaultHeldItems && ov.defaultHeldItems.some(Boolean)
          ? ov.defaultHeldItems
          : p.defaultBuild?.heldItems || [],
      battleItem: ov.defaultBattleItem || p.defaultBuild?.battleItem || 'Eject Button',
    },
  };
}

/**
 * Resolves a Pokemon's effective traits & strongTraits taking into account
 * user overrides (Setting Hero) and active skill choices (PickSetup / default moves).
 */
export function resolveEffectivePokemon(
  raw: PokemonData,
  setup?: PickSetup,
  overrides?: PokemonOverridesMap | null
): PokemonData {
  const p = applyPokemonOverride(raw, overrides);
  const ov = overrides?.[p.slug];
  // If user explicitly customized this hero's traits in Setting Hero, honor their list verbatim.
  if (ov?.traits && ov.traits.length > 0) return p;

  const m1 = (setup?.move1 || ov?.defaultMove1 || p.moves?.slot1?.[0] || '').toLowerCase();
  const m2 = (setup?.move2 || ov?.defaultMove2 || p.moves?.slot2?.[0] || '').toLowerCase();
  const moves = `${m1} ${m2}`;

  const traits = new Set<PokemonTrait>(p.traits);
  const strong = new Set<PokemonData['strongTraits'][number]>(p.strongTraits || []);

  // Move-aware adjustments
  if (p.slug === 'raichu') {
    if (moves.includes('stored power')) {
      traits.delete('Objective Secure');
      strong.delete('Objective Secure');
    } else if (moves.includes('electro ball')) {
      traits.add('Objective Secure');
    }
  }

  if (p.slug === 'tsareena') {
    if (moves.includes('stomp')) {
      traits.add('Hindrance');
    } else if (moves.includes('triple axel')) {
      traits.delete('Hindrance');
      strong.delete('Hindrance');
    }
  }

  if (p.slug === 'dragonite') {
    if (moves.includes('hyper beam')) {
      traits.add('Objective Secure');
      strong.add('Objective Secure');
    } else if (moves.includes('outrage')) {
      traits.delete('Objective Secure');
      strong.delete('Objective Secure');
    }
  }

  if (p.slug === 'urshifu') {
    if (moves.includes('wicked blow')) {
      traits.add('Objective Secure');
      strong.add('Objective Secure');
    } else if (moves.includes('surging strikes')) {
      traits.delete('Objective Secure');
      strong.delete('Objective Secure');
    }
  }

  if (p.slug === 'venusaur') {
    if (moves.includes('solar beam')) {
      traits.add('Objective Secure');
      strong.add('Objective Secure');
    } else if (moves.includes('petal dance')) {
      traits.delete('Objective Secure');
      strong.delete('Objective Secure');
    }
  }

  if (p.slug === 'decidueye') {
    if (moves.includes('spirit shackle')) {
      traits.add('Objective Secure');
      strong.add('Objective Secure');
    } else if (moves.includes('razor leaf')) {
      traits.delete('Objective Secure');
      strong.delete('Objective Secure');
    }
  }

  if (p.slug === 'inteleon') {
    if (moves.includes('snipe shot')) {
      traits.add('Objective Secure');
      strong.add('Objective Secure');
    } else if (moves.includes('liquidation')) {
      traits.delete('Objective Secure');
      strong.delete('Objective Secure');
    }
  }

  if (p.slug === 'cinderace') {
    if (moves.includes('pyro ball')) {
      traits.add('Objective Secure');
      strong.add('Objective Secure');
    } else if (moves.includes('blaze kick')) {
      traits.delete('Objective Secure');
      strong.delete('Objective Secure');
    }
  }

  if (p.slug === 'leafeon') {
    if (moves.includes('solar blade')) {
      traits.add('Objective Secure');
      strong.add('Objective Secure');
    } else if (moves.includes('razor leaf')) {
      traits.delete('Objective Secure');
      strong.delete('Objective Secure');
    }
  }

  if (p.slug === 'duraludon') {
    if (moves.includes('dragon pulse')) {
      traits.add('Objective Secure');
      strong.add('Objective Secure');
    } else if (moves.includes('flash cannon')) {
      traits.delete('Objective Secure');
      strong.delete('Objective Secure');
    }
  }

  if (p.slug === 'blaziken' || p.slug === 'zacian') {
    traits.add('Objective Secure');
    strong.add('Objective Secure');
  }

  return {
    ...p,
    traits: Array.from(traits),
    strongTraits: Array.from(strong),
  };
}

export interface SynergyMatch {
  fromSlug: string;
  toSlug: string;
  score: number;
  reason: string;
}

/**
 * Evaluates directional + symmetric synergy between an already-picked ally `ally` (with optional chosen moves)
 * and a candidate/partner `partner` (with optional chosen moves).
 */
export function evaluatePairSynergy(
  a: PokemonData,
  b: PokemonData,
  aSetup?: PickSetup,
  bSetup?: PickSetup,
  overrides?: PokemonOverridesMap | null
): { score: number; reason: string } | null {
  if (a.slug === b.slug) return null;

  const aArch = new Set(getEffectiveArchetypes(a, overrides));
  const bArch = new Set(getEffectiveArchetypes(b, overrides));

  const aMoves = `${aSetup?.move1 || ''} ${aSetup?.move2 || ''}`.toLowerCase();
  const bMoves = `${bSetup?.move1 || ''} ${bSetup?.move2 || ''}`.toLowerCase();

  // Move-aware dynamic archetype boosts
  if (a.slug === 'urshifu' && aMoves.includes('surging')) aArch.add('auto-attacker');
  if (b.slug === 'urshifu' && bMoves.includes('surging')) bArch.add('auto-attacker');

  // Helper to check a pair in either order
  const checkBlissey = (blisseySetup: PickSetup | undefined, other: PokemonData, otherArch: Set<ArchetypeTag>, otherMoves: string) => {
    const bm = `${blisseySetup?.move1 || ''} ${blisseySetup?.move2 || ''}`.toLowerCase();
    const hasHH = bm.includes('helping hand');
    const hasSoftBoiled = bm.includes('soft-boiled');
    const hasSafeguard = bm.includes('safeguard');

    const isAuto = otherArch.has('auto-attacker') || (other.slug === 'urshifu' && otherMoves.includes('surging'));
    const isBruiser = otherArch.has('bruiser');

    if (isAuto && isBruiser) {
      const bonus = hasHH ? 3.4 : 3.0;
      return {
        score: bonus,
        reason: `Sinergi Blissey (${hasHH ? 'Helping Hand' : 'Safeguard/HH'}) + Auto-Attack Bruiser (${other.displayName})`,
      };
    }
    if (isAuto) {
      const bonus = hasHH ? 3.2 : 2.6;
      return {
        score: bonus,
        reason: `Sinergi Blissey (${hasHH ? 'Helping Hand ASPD' : 'Helping Hand/Safeguard'}) + Auto-Attacker (${other.displayName})`,
      };
    }
    if (isBruiser) {
      const bonus = hasSafeguard || hasSoftBoiled ? 2.9 : 2.5;
      return {
        score: bonus,
        reason: `Sinergi Blissey (${hasSoftBoiled ? 'Soft-Boiled Sustain' : 'Safeguard Anti-CC'}) + Bruiser (${other.displayName})`,
      };
    }
    return null;
  };

  if (a.slug === 'blissey') {
    const res = checkBlissey(aSetup, b, bArch, bMoves);
    if (res) return res;
  }
  if (b.slug === 'blissey') {
    const res = checkBlissey(bSetup, a, aArch, aMoves);
    if (res) return res;
  }

  // Comfey + Dive / Bruiser
  if (a.slug === 'comfey' && (bArch.has('dive') || bArch.has('bruiser'))) {
    return { score: 2.3, reason: `Sinergi Comfey + Dive/Bruiser (${b.displayName})` };
  }
  if (b.slug === 'comfey' && (aArch.has('dive') || aArch.has('bruiser'))) {
    return { score: 2.3, reason: `Sinergi Comfey + Dive/Bruiser (${a.displayName})` };
  }

  // Clefable / Ho-Oh + Melee Bruiser / Engage Brawl (Deathball)
  if (a.slug === 'clefable' && (bArch.has('bruiser') || bArch.has('engage-tank'))) {
    return { score: 2.1, reason: `Sinergi Brawl Deathball: Clefable (Moonlight AoE) + ${b.displayName}` };
  }
  if (b.slug === 'clefable' && (aArch.has('bruiser') || aArch.has('engage-tank'))) {
    return { score: 2.1, reason: `Sinergi Brawl Deathball: Clefable (Moonlight AoE) + ${a.displayName}` };
  }

  if (a.slug === 'ho-oh' && bArch.has('bruiser')) {
    return { score: 1.9, reason: `Sinergi Brawl Deathball: Ho-Oh (Revive Frontline) + ${b.displayName}` };
  }
  if (b.slug === 'ho-oh' && aArch.has('bruiser')) {
    return { score: 1.9, reason: `Sinergi Brawl Deathball: Ho-Oh (Revive Frontline) + ${a.displayName}` };
  }

  // Non-Healer Support (Psyduck, Wigglytuff, Mr. Mime, Suicune) + Tank Healer (Umbreon Wish / Vaporeon Aqua Ring)
  const checkTankHealerPatch = (nonHealer: PokemonData, tankHealer: PokemonData, tankSetup?: PickSetup) => {
    if (!NON_HEALER_SUPPORT_SLUGS.has(nonHealer.slug)) return null;
    if (tankHealer.role !== 'Defender' || !isTeamHealer(tankHealer, tankSetup, overrides)) return null;
    return {
      score: 2.1,
      reason: `Sinergi Anti-Poke: ${nonHealer.displayName} (Non-Healer) + ${tankHealer.displayName} (Tank Healer)`,
    };
  };
  const tankHealAB = checkTankHealerPatch(a, b, bSetup);
  if (tankHealAB) return tankHealAB;
  const tankHealBA = checkTankHealerPatch(b, a, aSetup);
  if (tankHealBA) return tankHealBA;

  // Combo Lock-CC + Burst Follow-up (e.g. Mamoswine / Machamp / Slowbro / Buzzwole / Suicune / Psyduck + Espeon / Inteleon / Latios)
  const checkLockBurst = (lock: PokemonData, burst: PokemonData) => {
    if (!LOCK_SETUP_SLUGS.has(lock.slug) || !BURST_FOLLOWUP_MAGE_SLUGS.has(burst.slug)) return null;
    const isIconicLock =
      ['mamoswine', 'machamp', 'suicune', 'psyduck', 'buzzwole', 'slowbro'].includes(lock.slug) &&
      ['espeon', 'gardevoir', 'chandelure', 'ninetales', 'inteleon', 'miraidon', 'latios'].includes(burst.slug);
    return {
      score: isIconicLock ? 2.5 : 1.9,
      reason: `Kombo Lock-Burst: ${lock.displayName} (Lock CC) + ${burst.displayName}`,
    };
  };
  const lockBurstAB = checkLockBurst(a, b);
  if (lockBurstAB) return lockBurstAB;
  const lockBurstBA = checkLockBurst(b, a);
  if (lockBurstBA) return lockBurstBA;

  // Combo Pick-off / Catch Target (Machamp, Buzzwole, Mamoswine, Slowbro, Umbreon, Suicune, Psyduck + Morpeko burst culik)
  const checkPickoffMorpeko = (catchHero: PokemonData, finisher: PokemonData) => {
    if (finisher.slug !== 'morpeko') return null;
    if (!LOCK_SETUP_SLUGS.has(catchHero.slug) && !CORE_PICKOFF_SLUGS.has(catchHero.slug)) return null;
    return {
      score: CORE_PICKOFF_SLUGS.has(catchHero.slug) ? 2.3 : 2.0,
      reason: `Kombo Pick-off: ${catchHero.displayName} (Lock) + Morpeko (Culik Target)`,
    };
  };
  const pickoffAB = checkPickoffMorpeko(a, b);
  if (pickoffAB) return pickoffAB;
  const pickoffBA = checkPickoffMorpeko(b, a);
  if (pickoffBA) return pickoffBA;

  // Combo Upper Lane Pressure: Early Top Carry (Zacian / Moltres / etc.) + Ranged Support (Hoopa / Eldegoss / Psyduck / Suicune)
  const checkUpperPressure = (carry: PokemonData, supp: PokemonData) => {
    if (!UPPER_PRESSURE_CARRY_SLUGS.has(carry.slug) || !RANGED_UTILITY_SUPPORT_SLUGS.has(supp.slug)) {
      return null;
    }
    const isTopEarlyCore =
      ['zacian', 'moltres', 'lucario', 'mega-lucario', 'buzzwole', 'blaziken'].includes(carry.slug) ||
      carry.traits.includes('Early-game pressure');
    return {
      score: isTopEarlyCore ? 2.4 : 2.0,
      reason: `Kombo Upper Lane Pressure: ${carry.displayName} + ${supp.displayName}`,
    };
  };
  const upperAB = checkUpperPressure(a, b);
  if (upperAB) return upperAB;
  const upperBA = checkUpperPressure(b, a);
  if (upperBA) return upperBA;

  // Eldegoss / Alcremie + Auto-Attacker / Hypercarry / Bruiser
  if ((a.slug === 'eldegoss' || a.slug === 'alcremie') && (bArch.has('auto-attacker') || bArch.has('hypercarry') || bArch.has('bruiser'))) {
    return { score: 1.9, reason: `Sinergi ${a.displayName} (Heal/Shield) + ${b.displayName}` };
  }
  if ((b.slug === 'eldegoss' || b.slug === 'alcremie') && (aArch.has('auto-attacker') || aArch.has('hypercarry') || aArch.has('bruiser'))) {
    return { score: 1.9, reason: `Sinergi ${b.displayName} (Heal/Shield) + ${a.displayName}` };
  }

  // Hoopa + Dive / Bruiser / Poke (Dive Pick-off & Macro Reset)
  if (a.slug === 'hoopa' && bArch.has('dive')) {
    return { score: 2.1, reason: `Sinergi Dive Comp: Hoopa (Portal Reset) + ${b.displayName}` };
  }
  if (b.slug === 'hoopa' && aArch.has('dive')) {
    return { score: 2.1, reason: `Sinergi Dive Comp: Hoopa (Portal Reset) + ${a.displayName}` };
  }
  if (a.slug === 'hoopa' && (bArch.has('bruiser') || bArch.has('poke'))) {
    return { score: 1.7, reason: `Sinergi Hoopa (Hyperspace Reset) + ${b.displayName}` };
  }
  if (b.slug === 'hoopa' && (aArch.has('bruiser') || aArch.has('poke'))) {
    return { score: 1.7, reason: `Sinergi Hoopa (Hyperspace Reset) + ${a.displayName}` };
  }

  // Frontline Bruiser Bottom + Early Attacker (e.g. Tsareena + Pikachu / Espeon / Mew / Ninetales)
  const checkFrontlineBotEarly = (front: PokemonData, att: PokemonData) => {
    const isEarlyAtt =
      EARLY_LANE_ATTACKER_SLUGS.has(att.slug) ||
      (att.role === 'Attacker' && att.traits.includes('Early-game pressure'));
    if (!FRONTLINE_LANE_BRUISER_SLUGS.has(front.slug) || !isEarlyAtt) return null;
    return {
      score: front.slug === 'tsareena' ? 2.1 : 1.8,
      reason: `Kombo Frontline Bot + Early Attacker: ${front.displayName} + ${att.displayName}`,
    };
  };
  const frontBotAB = checkFrontlineBotEarly(a, b);
  if (frontBotAB) return frontBotAB;
  const frontBotBA = checkFrontlineBotEarly(b, a);
  if (frontBotBA) return frontBotBA;

  // Engage Tank + Dive / Pick-off Comp
  if (aArch.has('engage-tank') && bArch.has('dive')) {
    return { score: 1.8, reason: `Sinergi Dive Comp: Engage (${a.displayName}) + ${b.displayName}` };
  }
  if (bArch.has('engage-tank') && aArch.has('dive')) {
    return { score: 1.8, reason: `Sinergi Dive Comp: Engage (${b.displayName}) + ${a.displayName}` };
  }

  // Combo Poke & Kiting: Zoning/Disengage Frontline or Utility + Core Poke/Kite Carry (Inteleon, Miraidon, Glaceon, Latios, Mew, Skeledirge)
  const checkPokeKite = (zoning: PokemonData, poke: PokemonData) => {
    if (!ZONING_PEEL_FOR_POKE_SLUGS.has(zoning.slug) || !CORE_POKE_KITE_SLUGS.has(poke.slug)) return null;
    return {
      score: 2.0,
      reason: `Kombo Poke & Kiting: ${zoning.displayName} (Zoning) + ${poke.displayName}`,
    };
  };
  const pokeKiteAB = checkPokeKite(a, b);
  if (pokeKiteAB) return pokeKiteAB;
  const pokeKiteBA = checkPokeKite(b, a);
  if (pokeKiteBA) return pokeKiteBA;

  // Lane 2v2: Late-game Carry + Peel Tank / Enchanter
  const aIsLateCarry = a.traits.includes('Late-game scaling') && (a.role === 'Attacker' || a.role === 'All-Rounder');
  const bIsLateCarry = b.traits.includes('Late-game scaling') && (b.role === 'Attacker' || b.role === 'All-Rounder');
  const aIsPeelSupport = aArch.has('peel-tank') || aArch.has('enchanter-heal') || aArch.has('enchanter-shield');
  const bIsPeelSupport = bArch.has('peel-tank') || bArch.has('enchanter-heal') || bArch.has('enchanter-shield');

  if (aIsPeelSupport && (bIsLateCarry || bArch.has('hypercarry') || bArch.has('auto-attacker'))) {
    return { score: 1.7, reason: `Kombo Lane 2v2: Peel (${a.displayName}) + Carry (${b.displayName})` };
  }
  if (bIsPeelSupport && (aIsLateCarry || aArch.has('hypercarry') || aArch.has('auto-attacker'))) {
    return { score: 1.7, reason: `Kombo Lane 2v2: Peel (${b.displayName}) + Carry (${a.displayName})` };
  }

  // Lane 2v2: Early Bully Carry + Exp. Share Lane Partner
  const aIsEarlyBully = a.traits.includes('Early-game pressure') && a.role !== 'Defender' && a.role !== 'Supporter';
  const bIsEarlyBully = b.traits.includes('Early-game pressure') && b.role !== 'Defender' && b.role !== 'Supporter';
  const aIsLaneUtility = LANE_EXP_SHARE_SLUGS.has(a.slug);
  const bIsLaneUtility = LANE_EXP_SHARE_SLUGS.has(b.slug);

  if (aIsLaneUtility && bIsEarlyBully) {
    return { score: 1.5, reason: `Kombo Lane 2v2 Early: ${a.displayName} + ${b.displayName}` };
  }
  if (bIsLaneUtility && aIsEarlyBully) {
    return { score: 1.5, reason: `Kombo Lane 2v2 Early: ${b.displayName} + ${a.displayName}` };
  }

  // Brawl / Sustain Deathball: Double Bruiser Frontline Synergy
  if (aArch.has('bruiser') && bArch.has('bruiser') && a.role === 'All-Rounder' && b.role === 'All-Rounder') {
    return { score: 1.2, reason: `Sinergi Brawl Frontline: ${a.displayName} + ${b.displayName}` };
  }

  // Big Unite 5v5 Rayquaza Combo: AoE Unite Setup + High-Impact AoE Unite Carry
  const checkBigUniteCombo = (setup: PokemonData, dmg: PokemonData) => {
    if (!BIG_UNITE_SETUP_SLUGS.has(setup.slug) || !BIG_UNITE_DAMAGE_SLUGS.has(dmg.slug)) return null;
    return {
      score: 1.8,
      reason: `Kombo Big Unite 5v5: ${setup.displayName} + ${dmg.displayName}`,
    };
  };
  const bigUniteAB = checkBigUniteCombo(a, b);
  if (bigUniteAB) return bigUniteAB;
  const bigUniteBA = checkBigUniteCombo(b, a);
  if (bigUniteBA) return bigUniteBA;

  return null;
}

// All-Rounders played competitively as Utility Stun / Exp. Share Support (like Psyduck)
export const UTILITY_SUPPORT_FLEX_SLUGS = new Set(['suicune']);

// Combo Lock-CC initiators + Burst follow-up mages (e.g. Mamoswine/Machamp + Espeon)
export const LOCK_SETUP_SLUGS = new Set([
  'mamoswine', 'machamp', 'buzzwole', 'slowbro', 'umbreon',
  'wigglytuff', 'suicune', 'psyduck', 'pikachu', 'snorlax',
]);
export const BURST_FOLLOWUP_MAGE_SLUGS = new Set([
  'espeon', 'gardevoir', 'chandelure', 'ninetales', 'delphox', 'mew', 'armarouge',
  'miraidon', 'inteleon', 'latios',
]);

// Premier Poke & Kiting Carries (poking/kiting musuh dulu sebelum war penuh)
export const CORE_POKE_KITE_SLUGS = new Set([
  'inteleon', 'miraidon', 'glaceon', 'latios', 'mew', 'skeledirge',
]);
export const ELITE_POKE_KITE_SLUGS = new Set([
  'inteleon', 'miraidon', 'glaceon', 'latios', 'mew', 'skeledirge',
  'venusaur', 'decidueye', 'chandelure', 'espeon', 'delphox', 'raichu', 'armarouge',
]);
export const ZONING_PEEL_FOR_POKE_SLUGS = new Set([
  'slowbro', 'snorlax', 'umbreon', 'suicune', 'psyduck', 'wigglytuff',
  'mr-mime', 'blastoise', 'mamoswine', 'eldegoss', 'hoopa', 'vaporeon',
]);

// Core Single-Target Catch & Pick-off Heroes (culik 1 target kunci sebelum war 5v5)
export const CORE_PICKOFF_SLUGS = new Set([
  'machamp', 'buzzwole', 'mamoswine', 'slowbro', 'morpeko',
]);
export const PICKOFF_CATCH_SLUGS = new Set([
  'machamp', 'buzzwole', 'mamoswine', 'slowbro', 'morpeko',
  'mimikyu', 'umbreon', 'pikachu', 'suicune', 'psyduck', 'mega-charizard-x',
]);

// Upper Lane Pressure Carry + Ranged Utility Support (e.g. Zacian/Moltres + Hoopa/Eldegoss/Psyduck/Suicune)
export const UPPER_PRESSURE_CARRY_SLUGS = new Set([
  'zacian', 'moltres', 'lucario', 'mega-lucario', 'blaziken', 'buzzwole', 'feraligatr', 'tsareena', 'machamp',
]);
export const RANGED_UTILITY_SUPPORT_SLUGS = new Set([
  'hoopa', 'eldegoss', 'psyduck', 'suicune', 'latias',
]);

// Frontline Lane Bruisers (can anchor Bottom Lane paired with an Early Attacker without a Defender)
export const FRONTLINE_LANE_BRUISER_SLUGS = new Set([
  'tsareena', 'machamp', 'dhelmise', 'blaziken', 'buzzwole', 'feraligatr',
]);
export const EARLY_LANE_ATTACKER_SLUGS = new Set([
  'pikachu', 'espeon', 'ninetales', 'mew', 'sylveon', 'cramorant', 'armarouge', 'miraidon', 'mewtwoy', 'latios',
]);

export const BLIND_SAFE_SLUGS = new Set([
  'umbreon', 'slowbro', 'ho-oh', 'snorlax', 'blastoise', 'trevenant', 'lapras', 'mamoswine', 'vaporeon',
  'blissey', 'clefable', 'eldegoss', 'hoopa', 'wigglytuff', 'mr-mime', 'psyduck', 'alcremie',
  'mew', 'pikachu', 'zacian', 'moltres', 'blaziken', 'suicune', 'miraidon', 'mewtwoy', 'mewtwox', 'mimikyu', 'leafeon',
]);

export const COUNTER_PRONE_CARRY_SLUGS = new Set([
  'decidueye', 'gardevoir', 'chandelure', 'duraludon', 'cinderace', 'dragapult', 'greninja', 'tyranitar',
  'garchomp', 'delphox', 'glaceon', 'inteleon',
]);

export const LANE_EXP_SHARE_SLUGS = new Set([
  'snorlax', 'wigglytuff', 'eldegoss', 'mr-mime', 'psyduck', 'suicune', 'mamoswine', 'hoopa', 'umbreon',
  'blissey', 'clefable', 'slowbro', 'ho-oh', 'alcremie', 'blastoise', 'trevenant', 'latias',
]);

export const HARD_DIVE_SLUGS = new Set([
  'zoroark', 'leafeon', 'mimikyu', 'absol', 'talonflame', 'darkrai', 'dodrio',
  'zeraora', 'meowscarada', 'gengar', 'ceruledge', 'rapidash', 'scyther',
]);

// Squishy burst Assassins that struggle heavily into point-and-click / lock-target heroes
export const ASSASSIN_SLUGS = new Set([
  'zoroark', 'absol', 'gengar', 'talonflame', 'leafeon', 'dodrio',
  'zeraora', 'meowscarada', 'darkrai', 'scyther', 'meowth', 'jolteon', 'greninja',
]);

// Lock-target / guaranteed point-and-click anti-assassin counters
export const TARGET_LOCK_ANTI_ASSASSIN_SLUGS = new Set([
  'morpeko', 'mimikyu', 'rapidash', 'mega-charizard-x', 'charizard',
  'machamp', 'pikachu', 'slowbro', 'umbreon',
]);

export const DASH_RELIANT_SLUGS = new Set([
  'zoroark', 'dodrio', 'leafeon', 'talonflame', 'tsareena', 'lucario', 'mega-lucario',
  'zeraora', 'urshifu', 'ceruledge', 'blaziken', 'meowscarada', 'absol', 'rapidash',
]);

export const IMMOBILE_GLASS_CARRY_SLUGS = new Set([
  'decidueye', 'gardevoir', 'chandelure', 'duraludon',
]);

export const PEEL_PROTECTOR_SLUGS = new Set([
  'blissey', 'clefable', 'umbreon', 'slowbro', 'wigglytuff', 'snorlax', 'mr-mime', 'ho-oh', 'eldegoss', 'suicune', 'psyduck',
]);

// Non-healer Supporters / Utility Supports (strong CC/tempo, but vulnerable to prolonged poke without a Tank Healer)
export const NON_HEALER_SUPPORT_SLUGS = new Set([
  'psyduck', 'wigglytuff', 'mr-mime', 'sableye', 'latias', 'suicune',
]);

// Move-aware Team Healer check (Supporter Healers + Tank Healers like Umbreon Wish / Vaporeon Aqua Ring)
export function isTeamHealer(
  p: PokemonData,
  setup?: PickSetup,
  overrides?: PokemonOverridesMap | null
): boolean {
  const ov = overrides?.[p.slug];
  const m1 = (setup?.move1 || ov?.defaultMove1 || p.moves?.slot1?.[0] || '').toLowerCase();
  const m2 = (setup?.move2 || ov?.defaultMove2 || p.moves?.slot2?.[0] || '').toLowerCase();
  const moves = `${m1} ${m2}`;

  if (p.slug === 'umbreon') return moves.includes('wish') || !moves.includes('snarl');
  if (p.slug === 'vaporeon') return moves.includes('aqua ring');
  if (p.slug === 'blissey') return moves.includes('soft-boiled') || !moves.includes('safeguard');
  if (p.slug === 'clefable') return moves.includes('moonlight') || !moves.includes('draining kiss');
  if (p.slug === 'eldegoss') return moves.includes('pollen puff') || !moves.includes('leaf tornado');
  if (p.slug === 'comfey') return moves.includes('floral healing') || !moves.includes('sweet kiss');
  if (p.slug === 'hoopa') return moves.includes('hyperspace hole') || !moves.includes('trick');
  if (p.slug === 'alcremie') return moves.includes('recover') || !moves.includes('decorate');
  if (p.slug === 'meganium') return true;
  return false;
}

// High-Impact Big Unite Moves (penentu war 5v5 Rayquaza menit 2:00)
export const BIG_UNITE_SLUGS = new Set([
  'blastoise', 'espeon', 'quaquaval', 'slowbro', 'suicune', 'ceruledge', 'trevenant',
  'umbreon', 'psyduck', 'hoopa', 'mr-mime', 'machamp', 'gyarados', 'mega-gyarados',
  'miraidon', 'garchomp', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
  'crustle', 'snorlax', 'blissey', 'mega-lucario', 'mewtwox', 'mewtwoy',
  'skeledirge', 'alcremie', 'ho-oh', 'solgaleo',
]);

export const BIG_UNITE_SETUP_SLUGS = new Set([
  'blastoise', 'slowbro', 'suicune', 'trevenant', 'umbreon', 'psyduck',
  'hoopa', 'mr-mime', 'snorlax', 'crustle', 'ho-oh', 'blissey', 'alcremie',
]);

export const BIG_UNITE_DAMAGE_SLUGS = new Set([
  'espeon', 'quaquaval', 'ceruledge', 'machamp', 'gyarados', 'mega-gyarados',
  'miraidon', 'garchomp', 'charizard', 'mega-charizard-x', 'mega-charizard-y',
  'mega-lucario', 'mewtwox', 'mewtwoy', 'skeledirge', 'solgaleo',
]);

export const SHIELD_HEAVY_SLUGS = new Set([
  'umbreon', 'blissey', 'eldegoss', 'alcremie', 'lapras', 'crustle', 'wigglytuff', 'ho-oh', 'blastoise', 'snorlax',
]);

export const ANTI_SHIELD_SLUGS = new Set(['tyranitar', 'urshifu', 'umbreon']);

export const ANTI_DIVE_LOCKDOWN_SLUGS = new Set([
  'slowbro', 'umbreon', 'pikachu', 'wigglytuff', 'snorlax', 'mr-mime', 'suicune', 'psyduck', 'mamoswine',
]);

export const HEAVY_CC_SLUGS = new Set([
  'darkrai', 'wigglytuff', 'pikachu', 'ninetales', 'mamoswine', 'trevenant',
  'suicune', 'psyduck', 'blastoise', 'snorlax', 'mr-mime', 'delphox', 'articuno', 'machamp',
]);

export const ELITE_OBJECTIVE_RIP_SLUGS = new Set([
  'zacian', 'blaziken', 'dragonite', 'ceruledge',
  'cinderace', 'decidueye', 'dragapult', 'garchomp', 'duraludon', 'glaceon',
]);

export const OBJECTIVE_RIP_SLUGS = new Set([
  'zacian', 'blaziken', 'dragonite', 'ceruledge',
  'cinderace', 'decidueye', 'dragapult', 'garchomp', 'duraludon', 'raichu',
  'urshifu', 'greninja', 'glaceon', 'mewtwoy', 'tyranitar',
  'gyarados', 'mega-gyarados', 'venusaur',
  'miraidon', 'charizard', 'mega-charizard-x', 'mega-charizard-y', 'scizor',
  'absol', 'mewtwox',
]);

export interface HeroMatchupEvaluation {
  hardCounterBonus: number;
  antiSynergyPenalty: number;
  blocked: boolean;
  hardCounterReasons: string[];
  antiSynergyReasons: string[];
}

/**
 * Evaluates aggressive hero-vs-hero hard counters and hard-block anti-synergies.
 */
export function evaluateHeroMatchup(
  candidate: PokemonData,
  enemyTeam: PokemonData[],
  allyTeam: PokemonData[],
  overrides?: PokemonOverridesMap | null,
  enemySetupsBySlug?: Record<string, PickSetup | undefined>
): HeroMatchupEvaluation {
  let hardCounterBonus = 0;
  let antiSynergyPenalty = 0;
  let blocked = false;
  const hardCounterReasons: string[] = [];
  const antiSynergyReasons: string[] = [];

  const enemySlugs = new Set(enemyTeam.map((e) => e.slug));
  const enemyClefableMoves = `${enemySetupsBySlug?.clefable?.move1 || ''} ${enemySetupsBySlug?.clefable?.move2 || ''}`.toLowerCase();
  const enemyHasClefableGravity =
    enemySlugs.has('clefable') && !enemyClefableMoves.includes('follow me');

  const enemyDivers = enemyTeam.filter((e) => HARD_DIVE_SLUGS.has(e.slug));
  const enemyAssassins = enemyTeam.filter((e) => ASSASSIN_SLUGS.has(e.slug));
  const enemyTargetLockers = enemyTeam.filter((e) => TARGET_LOCK_ANTI_ASSASSIN_SLUGS.has(e.slug));
  const enemyDashHeavy = enemyTeam.filter((e) => DASH_RELIANT_SLUGS.has(e.slug));
  const enemyImmobileBackline = enemyTeam.filter(
    (e) =>
      IMMOBILE_GLASS_CARRY_SLUGS.has(e.slug) ||
      ['inteleon', 'mewtwoy', 'venusaur', 'miraidon', 'raichu', 'cinderace'].includes(e.slug)
  );
  const enemyHeavyCC = enemyTeam.filter(
    (e) => HEAVY_CC_SLUGS.has(e.slug) || (e.strongTraits || []).includes('Hindrance')
  );
  const enemyShieldHeavy = enemyTeam.filter((e) => SHIELD_HEAVY_SLUGS.has(e.slug));
  const enemyBruisers = enemyTeam.filter((e) =>
    getEffectiveArchetypes(e, overrides).includes('bruiser')
  );

  const allyHasStrongPeel = allyTeam.some((a) => PEEL_PROTECTOR_SLUGS.has(a.slug));
  const allyLateScalers = allyTeam.filter((a) => a.traits.includes('Late-game scaling')).length;

  // === HARD COUNTERS (Aggressive Boost) ===
  // 1. Clefable Gravity hard-counters Dash/Dive comps
  if (candidate.slug === 'clefable' && enemyDashHeavy.length >= 1) {
    const pts = enemyDashHeavy.length >= 2 ? 3.4 : 2.7;
    hardCounterBonus += pts;
    hardCounterReasons.push(
      `Hard Counter Gravity vs ${enemyDashHeavy.slice(0, 2).map((e) => e.displayName).join('/')}`
    );
  }

  // 2a. Target-Lock Anti-Assassin counters (Morpeko, Mimikyu, Rapidash, Mega Charizard X, Machamp, Pikachu, Slowbro, Umbreon)
  let triggeredLockCounter = false;
  if (TARGET_LOCK_ANTI_ASSASSIN_SLUGS.has(candidate.slug) && enemyAssassins.length >= 1) {
    const pts = enemyAssassins.length >= 2 ? 3.2 : 2.6;
    hardCounterBonus += pts;
    hardCounterReasons.push(
      `Hard Counter Lock-Target vs Assassin (${enemyAssassins.slice(0, 2).map((e) => e.displayName).join('/')})`
    );
    triggeredLockCounter = true;
  }

  // 2b. Lockdown tanks/utility supports hard-counter Dive & Hypercarries
  if (!triggeredLockCounter && ANTI_DIVE_LOCKDOWN_SLUGS.has(candidate.slug) && enemyDivers.length >= 1) {
    const pts = enemyDivers.length >= 2 ? 3.1 : 2.5;
    hardCounterBonus += pts;
    hardCounterReasons.push(
      `Hard Counter Lockdown vs ${enemyDivers.slice(0, 2).map((e) => e.displayName).join('/')}`
    );
  }

  // 3. Blissey Safeguard hard-counters Heavy CC comps
  if (candidate.slug === 'blissey' && enemyHeavyCC.length >= 2) {
    hardCounterBonus += 3.0;
    hardCounterReasons.push(
      `Hard Counter Safeguard vs Heavy CC (${enemyHeavyCC.slice(0, 2).map((e) => e.displayName).join('/')})`
    );
  }

  // 4. Dive Assassins hard-counter Immobile Poke/Backline carries (when enemy lacks Gravity Clefable & target-lock counters)
  if (
    HARD_DIVE_SLUGS.has(candidate.slug) &&
    enemyImmobileBackline.length >= 1 &&
    !enemyHasClefableGravity &&
    (!ASSASSIN_SLUGS.has(candidate.slug) || enemyTargetLockers.length === 0)
  ) {
    const pts = enemyImmobileBackline.length >= 2 ? 3.0 : 2.3;
    hardCounterBonus += pts;
    hardCounterReasons.push(
      `Hard Counter Dive vs ${enemyImmobileBackline.slice(0, 2).map((e) => e.displayName).join('/')}`
    );
  }

  // 5. True-damage / Shield-piercing carries counter heavy Shield comps
  if (ANTI_SHIELD_SLUGS.has(candidate.slug) && enemyShieldHeavy.length >= 2) {
    hardCounterBonus += 2.6;
    hardCounterReasons.push(`Hard Counter Anti-Shield vs ${enemyShieldHeavy.slice(0, 2).map((e) => e.displayName).join('/')}`);
  }

  // 6. Disengage / Peel frontliners & Utility Stun (Suicune / Psyduck) counter heavy Melee Brawl
  if (
    ['wigglytuff', 'mr-mime', 'snorlax', 'blastoise', 'suicune', 'psyduck'].includes(candidate.slug) &&
    enemyBruisers.length >= 2
  ) {
    hardCounterBonus += 2.4;
    hardCounterReasons.push(`Hard Counter Disengage vs Melee Brawl`);
  }

  // === HARD-BLOCK ANTI-SYNERGIES ===
  // 1. Immobile glass carry into Enemy Dive without strong peel
  if (IMMOBILE_GLASS_CARRY_SLUGS.has(candidate.slug) && enemyDivers.length >= 1) {
    if (!allyHasStrongPeel || enemyDivers.length >= 2) {
      blocked = true;
      antiSynergyPenalty += 6.0;
      antiSynergyReasons.push(
        `Anti-Synergy: rentan di-dive ${enemyDivers[0].displayName}`
      );
    } else {
      antiSynergyPenalty += 2.2;
      antiSynergyReasons.push(`Hati-hati dive ${enemyDivers[0].displayName}`);
    }
  }

  // 2. Heavy dash-reliant diver into Enemy Clefable (Gravity only, not Follow Me)
  if (enemyHasClefableGravity && DASH_RELIANT_SLUGS.has(candidate.slug)) {
    blocked = true;
    antiSynergyPenalty += 6.0;
    antiSynergyReasons.push('Anti-Synergy: ter-counter Clefable Gravity');
  }

  // 3. Assassin into Enemy Target-Lock (Morpeko, Mimikyu, Rapidash, Mega Charizard X, Machamp, Pikachu, Slowbro, Umbreon)
  if (ASSASSIN_SLUGS.has(candidate.slug) && enemyTargetLockers.length >= 1) {
    const lockNames = enemyTargetLockers
      .slice(0, 2)
      .map((e) => e.displayName)
      .join('/');
    if (enemyTargetLockers.length >= 2) {
      blocked = true;
      antiSynergyPenalty += 5.5;
      antiSynergyReasons.push(`Anti-Synergy: Assassin sangat sulit vs lock-target (${lockNames})`);
    } else {
      antiSynergyPenalty += 3.2;
      antiSynergyReasons.push(`Sulit sebagai Assassin vs lock-target (${lockNames})`);
    }
  }

  // 4. 3rd Late-game EXP-hungry scaler anti-synergy
  if (allyLateScalers >= 2 && candidate.traits.includes('Late-game scaling')) {
    blocked = true;
    antiSynergyPenalty += 5.5;
    antiSynergyReasons.push('Anti-Synergy: terlalu banyak Late-Game scaler (rebutan EXP)');
  }

  return {
    hardCounterBonus,
    antiSynergyPenalty,
    blocked,
    hardCounterReasons,
    antiSynergyReasons,
  };
}

export function detectTeamSynergies(
  team: PokemonData[],
  setupsBySlug?: Record<string, PickSetup | undefined>,
  overrides?: PokemonOverridesMap | null
): SynergyMatch[] {
  const matches: SynergyMatch[] = [];
  for (let i = 0; i < team.length; i++) {
    for (let j = i + 1; j < team.length; j++) {
      const a = team[i];
      const b = team[j];
      const res = evaluatePairSynergy(a, b, setupsBySlug?.[a.slug], setupsBySlug?.[b.slug], overrides);
      if (res) {
        matches.push({
          fromSlug: a.slug,
          toSlug: b.slug,
          score: res.score,
          reason: res.reason,
        });
      }
    }
  }
  matches.sort((x, y) => y.score - x.score);
  return matches.slice(0, 6);
}
