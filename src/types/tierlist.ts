export type TierRank = 'S+' | 'S' | 'A+' | 'A' | 'B' | 'C';

export type CustomTierList = Record<TierRank, string[]>;

export const TIER_ORDER: TierRank[] = ['S+', 'S', 'A+', 'A', 'B', 'C'];

export const TIER_META: Record<
  TierRank,
  {
    label: TierRank;
    subtitle: string;
    badgeBg: string;
    rowBorder: string;
    pickBonus: number;
    banBonus: number;
  }
> = {
  'S+': {
    label: 'S+',
    subtitle: 'Must Pick / Auto Ban',
    badgeBg: 'bg-[#c82d42] text-white',
    rowBorder: 'border-[#c82d42]/45',
    pickBonus: 4.2,
    banBonus: 5.8,
  },
  S: {
    label: 'S',
    subtitle: 'Meta Top Priority',
    badgeBg: 'bg-[#e58632] text-[#090b0f]',
    rowBorder: 'border-[#e58632]/45',
    pickBonus: 3.0,
    banBonus: 3.0,
  },
  'A+': {
    label: 'A+',
    subtitle: 'High Priority / Strong',
    badgeBg: 'bg-amber-400 text-slate-950',
    rowBorder: 'border-amber-400/40',
    pickBonus: 2.2,
    banBonus: 1.9,
  },
  A: {
    label: 'A',
    subtitle: 'Solid / Situational',
    badgeBg: 'bg-yellow-300 text-slate-950',
    rowBorder: 'border-yellow-400/30',
    pickBonus: 0.8,
    banBonus: 0.6,
  },
  B: {
    label: 'B',
    subtitle: 'Playable / Pocket Pick',
    badgeBg: 'bg-sky-500 text-slate-950',
    rowBorder: 'border-sky-500/35',
    pickBonus: -1.5,
    banBonus: 0,
  },
  C: {
    label: 'C',
    subtitle: 'Niche / Off-Meta',
    badgeBg: 'bg-[#475569] text-white',
    rowBorder: 'border-[#1f2533]',
    pickBonus: -3.5,
    banBonus: 0,
  },
};
