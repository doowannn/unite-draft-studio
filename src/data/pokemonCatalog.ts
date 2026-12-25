import rawPokemon from './pokemon.json';
import type { PokemonData, PokemonRole, PokemonTrait } from '../types/pokemon';

export const POKEMON_LIST: PokemonData[] = rawPokemon as PokemonData[];

export const POKEMON_BY_SLUG: Record<string, PokemonData> = Object.fromEntries(
  POKEMON_LIST.map((p) => [p.slug, p])
);

export const ROLE_META: Record<
  PokemonRole,
  {
    label: string;
    color: string;
    bg: string;
    border: string;
    badge: string;
    tile: string;
  }
> = {
  Attacker: {
    label: 'Attacker',
    color: '#F16C38',
    bg: 'bg-[#F16C38]/15',
    border: 'border-[#F16C38]/50',
    badge: 'bg-[#F16C38] text-slate-950',
    tile: 'bg-[#F16C38]/18 border-[#F16C38]/45 hover:bg-[#F16C38]/28 hover:border-[#F16C38]/80',
  },
  'All-Rounder': {
    label: 'All-Rounder',
    color: '#CE5FD3',
    bg: 'bg-[#CE5FD3]/15',
    border: 'border-[#CE5FD3]/50',
    badge: 'bg-[#CE5FD3] text-slate-950',
    tile: 'bg-[#CE5FD3]/18 border-[#CE5FD3]/45 hover:bg-[#CE5FD3]/28 hover:border-[#CE5FD3]/80',
  },
  Defender: {
    label: 'Defender',
    color: '#86C93A',
    bg: 'bg-[#86C93A]/15',
    border: 'border-[#86C93A]/50',
    badge: 'bg-[#86C93A] text-slate-950',
    tile: 'bg-[#86C93A]/18 border-[#86C93A]/45 hover:bg-[#86C93A]/28 hover:border-[#86C93A]/80',
  },
  Speedster: {
    label: 'Speedster',
    color: '#29A5E3',
    bg: 'bg-[#29A5E3]/15',
    border: 'border-[#29A5E3]/50',
    badge: 'bg-[#29A5E3] text-slate-950',
    tile: 'bg-[#29A5E3]/18 border-[#29A5E3]/45 hover:bg-[#29A5E3]/28 hover:border-[#29A5E3]/80',
  },
  Supporter: {
    label: 'Supporter',
    color: '#EAB308',
    bg: 'bg-[#EAB308]/15',
    border: 'border-[#EAB308]/50',
    badge: 'bg-[#EAB308] text-slate-950',
    tile: 'bg-[#EAB308]/18 border-[#EAB308]/45 hover:bg-[#EAB308]/28 hover:border-[#EAB308]/80',
  },
};

export const ALL_TRAITS: { key: PokemonTrait; label: string; desc: string }[] = [
  { key: 'Teamfight initiation', label: 'Teamfight initiation', desc: 'Kemampuan engage / membuka war terlebih dahulu' },
  { key: 'Ally protection', label: 'Ally protection', desc: 'Kemampuan peel dan melindungi carry dari diver musuh' },
  { key: 'Burst damage', label: 'Burst damage', desc: 'Damage besar dalam waktu singkat untuk pick-off' },
  { key: 'Sustained fighting', label: 'Sustained fighting', desc: 'Tahan bertarung lama lewat heal, lifesteal, atau bruiser kit' },
  { key: 'Ranged Poke', label: 'Ranged Poke', desc: 'Mencicil HP lawan dari jarak aman sebelum teamfight' },
  { key: 'Objective Secure', label: 'Objective Secure', desc: 'Last-hit & secure objektif (Regieleki, Regi Bot, Rayquaza)' },
  { key: 'Mobility', label: 'Mobility', desc: 'Dash, teleport, atau movement speed untuk rotasi cepat' },
  { key: 'Hindrance', label: 'Hindrance', desc: 'Efek CC kuat seperti stun, throw, shove, dan bind' },
  { key: 'Frontline durability', label: 'Frontline durability', desc: 'Menahan garis depan dan menyerap damage musuh' },
  { key: 'Recovery', label: 'Recovery', desc: 'Heal untuk diri sendiri maupun rekan satu tim' },
  { key: 'Shield', label: 'Shield', desc: 'Memberikan shield tambahan saat teamfight' },
  { key: 'Disengage', label: 'Disengage', desc: 'Alat untuk mundur, reset posisi, atau mengusir dive' },
  { key: 'Early-game pressure', label: 'Early-game pressure', desc: 'Kuat di fase lane awal & perebutan farm/Regi pertama (Lv 1–5)' },
  { key: 'Late-game scaling', label: 'Late-game scaling', desc: 'Semakin kuat saat memasuki fase Rayquaza (level 13+)' },
];
