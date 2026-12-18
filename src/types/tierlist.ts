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
    pickBonus: 1.7,
    banBonus: 2.1,
  },
  'A+': {
    label: 'A+',
    subtitle: 'High Priority / Strong',
    badgeBg: 'bg-amber-400 text-slate-950',
    rowBorder: 'border-amber-400/40',
    pickBonus: 1.2,
    banBonus: 1.1,
  },
  A: {
    label: 'A',
    subtitle: 'Solid / Situational',
    badgeBg: 'bg-yellow-300 text-slate-950',
    rowBorder: 'border-yellow-400/30',
    pickBonus: 0.8,
    banBonus: 0.4,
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
