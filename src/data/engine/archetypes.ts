import type { PickSetup } from '../../types/draft';
import type { ArchetypeTag, PokemonData, PokemonOverridesMap, PokemonTrait } from '../../types/pokemon';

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
  blissey: ['enchanter-heal', 'enchanter-shield'],
  comfey: ['enchanter-heal', 'enchanter-shield'],
  clefable: ['enchanter-heal'],
  eldegoss: ['enchanter-heal', 'enchanter-shield'],
  alcremie: ['enchanter-heal', 'enchanter-shield'],
  hoopa: ['portal-macro', 'enchanter-shield'],
  wigglytuff: ['peel-tank', 'engage-tank'],
  'mr-mime': ['peel-tank', 'enchanter-shield'],
  sableye: ['portal-macro'],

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

  flareon: ['bruiser', 'dive'],
  moltres: ['bruiser', 'poke'],
  palkia: ['bruiser', 'hypercarry'],
  solgaleo: ['bruiser', 'engage-tank'],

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

export function getEffectiveMoves(
  p: PokemonData,
  setup?: PickSetup,
  overrides?: PokemonOverridesMap | null
): { move1: string; move2: string; combined: string } {
  const ov = overrides?.[p.slug];
  const move1 = setup?.move1 || ov?.defaultMove1 || p.moves?.slot1?.[0] || '';
  const move2 = setup?.move2 || ov?.defaultMove2 || p.moves?.slot2?.[0] || '';
  return {
    move1,
    move2,
    combined: `${move1} ${move2}`.trim().toLowerCase(),
  };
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

export function resolveEffectivePokemon(
  raw: PokemonData,
  setup?: PickSetup,
  overrides?: PokemonOverridesMap | null
): PokemonData {
  const p = applyPokemonOverride(raw, overrides);
  const ov = overrides?.[p.slug];
  const hasCustomTraits = Boolean(ov?.traits && ov.traits.length > 0);
  const defaultMove1 = (ov?.defaultMove1 || p.moves?.slot1?.[0] || '').toLowerCase();
  const defaultMove2 = (ov?.defaultMove2 || p.moves?.slot2?.[0] || '').toLowerCase();
  const hasLiveMoveChange = Boolean(
    setup &&
      ((setup.move1 && setup.move1.toLowerCase() !== defaultMove1) ||
        (setup.move2 && setup.move2.toLowerCase() !== defaultMove2))
  );

  // Honor Setting Hero custom traits verbatim unless moves were swapped live in the draft.
  if (hasCustomTraits && !hasLiveMoveChange) return p;

  const { combined: moves } = getEffectiveMoves(p, setup, overrides);
  const traits = new Set<PokemonTrait>(p.traits);
  const strong = new Set<PokemonData['strongTraits'][number]>(p.strongTraits || []);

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

  if (!hasCustomTraits && (p.slug === 'blaziken' || p.slug === 'zacian')) {
    traits.add('Objective Secure');
    strong.add('Objective Secure');
  }

  if (p.slug === 'umbreon') {
    if (moves.includes('wish')) {
      traits.add('Recovery');
    } else if (moves.includes('snarl')) {
      traits.delete('Recovery');
      traits.add('Shield');
      traits.add('Disengage');
    }
    if (moves.includes('foul play') && !moves.includes('mean look')) {
      traits.add('Mobility');
    }
  }

  if (p.slug === 'vaporeon') {
    if (moves.includes('aqua ring')) {
      traits.add('Recovery');
    } else if (moves.includes('flip turn')) {
      traits.delete('Recovery');
      traits.add('Mobility');
      traits.add('Disengage');
    }
  }

  if (p.slug === 'clefable') {
    if (moves.includes('moonlight')) {
      traits.add('Recovery');
    } else if (moves.includes('draining kiss')) {
      traits.delete('Recovery');
    }
    if (moves.includes('follow me')) {
      traits.add('Shield');
      traits.add('Ally protection');
      traits.add('Teamfight initiation');
      strong.delete('Hindrance');
    } else if (moves.includes('gravity')) {
      traits.add('Hindrance');
      strong.add('Hindrance');
    }
  }

  if (p.slug === 'blissey') {
    if (moves.includes('soft-boiled')) {
      traits.add('Recovery');
    } else if (moves.includes('safeguard')) {
      traits.delete('Recovery');
      traits.add('Shield');
    }
  }

  if (p.slug === 'eldegoss') {
    if (moves.includes('pollen puff')) {
      traits.add('Recovery');
    } else if (moves.includes('leaf tornado')) {
      traits.delete('Recovery');
      traits.add('Mobility');
      traits.add('Disengage');
    }
    if (moves.includes('cotton guard')) {
      traits.add('Shield');
    } else if (moves.includes('cotton spore')) {
      traits.delete('Shield');
    }
  }

  if (p.slug === 'comfey') {
    if (moves.includes('floral healing')) {
      traits.add('Recovery');
    } else if (moves.includes('sweet kiss')) {
      traits.delete('Recovery');
      traits.add('Hindrance');
    }
  }

  if (p.slug === 'alcremie') {
    if (moves.includes('recover')) {
      traits.add('Recovery');
    } else if (moves.includes('decorate')) {
      traits.delete('Recovery');
      traits.add('Shield');
    }
  }

  if (p.slug === 'hoopa') {
    if (moves.includes('hyperspace hole')) {
      traits.add('Recovery');
      traits.delete('Shield');
    } else if (moves.includes('trick')) {
      traits.delete('Recovery');
      traits.add('Shield');
    }
  }

  if (p.slug === 'mr-mime' && moves.includes('power swap')) {
    traits.add('Recovery');
  }

  if (p.slug === 'snorlax' && moves.includes('flail') && !moves.includes('block')) {
    strong.delete('Teamfight initiation');
    strong.delete('Hindrance');
  }

  if (p.slug === 'blastoise' && moves.includes('rapid spin')) {
    traits.add('Sustained fighting');
    if (!moves.includes('hydro pump')) {
      strong.delete('Hindrance');
    }
  }

  for (const st of [...strong]) {
    if (!traits.has(st)) strong.delete(st);
  }

  return {
    ...p,
    traits: Array.from(traits),
    strongTraits: Array.from(strong),
  };
}
