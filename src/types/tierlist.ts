export type TierRank = 'SSS' | 'S' | 'A' | 'B' | 'C';

export type CustomTierList = Record<TierRank, string[]>;

export const TIER_ORDER: TierRank[] = ['SSS', 'S', 'A', 'B', 'C'];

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
  SSS: {
    label: 'SSS',
    subtitle: 'Must Pick / Auto Ban',
    badgeBg: 'bg-rose-600 text-white',
    rowBorder: 'border-rose-500/40',
    pickBonus: 2.3,
    banBonus: 3.0,
  },
  S: {
    label: 'S',
    subtitle: 'Meta Top Priority',
    badgeBg: 'bg-orange-500 text-slate-950',
    rowBorder: 'border-orange-500/40',
    pickBonus: 1.6,
    banBonus: 2.0,
  },
  A: {
    label: 'A',
    subtitle: 'Strong / Situational',
    badgeBg: 'bg-amber-400 text-slate-950',
    rowBorder: 'border-amber-400/35',
    pickBonus: 0.9,
    banBonus: 0.6,
  },
  B: {
    label: 'B',
    subtitle: 'Playable / Pocket Pick',
    badgeBg: 'bg-sky-500 text-slate-950',
    rowBorder: 'border-sky-500/35',
    pickBonus: 0.3,
    banBonus: 0,
  },
  C: {
    label: 'C',
    subtitle: 'Niche / Off-Meta',
    badgeBg: 'bg-slate-600 text-white',
    rowBorder: 'border-[#232836]',
    pickBonus: -0.4,
    banBonus: 0,
  },
};
