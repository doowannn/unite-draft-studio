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
  silveon: ['poke'],
  sylveon: ['poke', 'bruiser'],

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

  // Iconic Defenders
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
};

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
  return {
    ...p,
    routes: ov.routes && ov.routes.length > 0 ? ov.routes : p.routes,
    traits: ov.traits && ov.traits.length > 0 ? ov.traits : p.traits,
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

  if (a.slug === 'blissey') return checkBlissey(aSetup, b, bArch, bMoves);
  if (b.slug === 'blissey') return checkBlissey(bSetup, a, aArch, aMoves);

  // Comfey + Dive / Bruiser
  if (a.slug === 'comfey' && (bArch.has('dive') || bArch.has('bruiser'))) {
    return { score: 2.3, reason: `Sinergi Comfey + Dive/Bruiser (${b.displayName})` };
  }
  if (b.slug === 'comfey' && (aArch.has('dive') || aArch.has('bruiser'))) {
    return { score: 2.3, reason: `Sinergi Comfey + Dive/Bruiser (${a.displayName})` };
  }

  // Clefable + Melee Bruiser Brawl
  if (a.slug === 'clefable' && (bArch.has('bruiser') || b.range === 'Melee')) {
    return { score: 1.9, reason: `Sinergi Clefable (Moonlight AoE) + Melee Brawl (${b.displayName})` };
  }
  if (b.slug === 'clefable' && (aArch.has('bruiser') || a.range === 'Melee')) {
    return { score: 1.9, reason: `Sinergi Clefable (Moonlight AoE) + Melee Brawl (${a.displayName})` };
  }

  // Eldegoss / Alcremie + Auto-Attacker / Hypercarry
  if ((a.slug === 'eldegoss' || a.slug === 'alcremie') && (bArch.has('auto-attacker') || bArch.has('hypercarry'))) {
    return { score: 1.8, reason: `Sinergi ${a.displayName} (Heal/Shield) + Carry (${b.displayName})` };
  }
  if ((b.slug === 'eldegoss' || b.slug === 'alcremie') && (aArch.has('auto-attacker') || aArch.has('hypercarry'))) {
    return { score: 1.8, reason: `Sinergi ${b.displayName} (Heal/Shield) + Carry (${a.displayName})` };
  }

  // Hoopa + Bruiser / Poke
  if (a.slug === 'hoopa' && (bArch.has('bruiser') || bArch.has('poke'))) {
    return { score: 1.7, reason: `Sinergi Hoopa (Hyperspace Reset) + ${b.displayName}` };
  }
  if (b.slug === 'hoopa' && (aArch.has('bruiser') || aArch.has('poke'))) {
    return { score: 1.7, reason: `Sinergi Hoopa (Hyperspace Reset) + ${a.displayName}` };
  }

  // Peel Tank + Hypercarry / Poke
  if (aArch.has('peel-tank') && (bArch.has('hypercarry') || bArch.has('auto-attacker'))) {
    return { score: 1.4, reason: `Sinergi Frontline Peel (${a.displayName}) + Carry (${b.displayName})` };
  }
  if (bArch.has('peel-tank') && (aArch.has('hypercarry') || aArch.has('auto-attacker'))) {
    return { score: 1.4, reason: `Sinergi Frontline Peel (${b.displayName}) + Carry (${a.displayName})` };
  }

  // Engage Tank + Dive / Burst follow-up
  if (aArch.has('engage-tank') && bArch.has('dive')) {
    return { score: 1.2, reason: `Sinergi Engage (${a.displayName}) + Follow-up Dive (${b.displayName})` };
  }
  if (bArch.has('engage-tank') && aArch.has('dive')) {
    return { score: 1.2, reason: `Sinergi Engage (${b.displayName}) + Follow-up Dive (${a.displayName})` };
  }

  return null;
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
