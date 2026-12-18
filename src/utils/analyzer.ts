import { ALL_TRAITS, POKEMON_BY_SLUG, POKEMON_LIST } from '../data/pokemonCatalog';
import type { PokemonData, PokemonRole, PokemonStats, PokemonTrait, RouteName } from '../types/pokemon';

export interface RouteAssignment {
  'Upper Route': PokemonData[];
  Jungle: PokemonData[];
  'Lower Route': PokemonData[];
}

export interface TraitSummary {
  key: PokemonTrait;
  label: string;
  desc: string;
  count: number;
  strongCount: number;
}

export interface TeamAnalysis {
  pokemon: PokemonData[];
  overallScore: number;
  ratingLabel: string;
  stats: PokemonStats;
  routes: RouteAssignment;
  roleCounts: Record<PokemonRole, number>;
  meleeCount: number;
  rangedCount: number;
  physicalCount: number;
  specialCount: number;
  traits: TraitSummary[];
  strengths: string[];
  weaknesses: string[];
  missingElements: string[];
}

export interface MatchupInsight {
  title: string;
  detail: string;
  recommendedTraits: PokemonTrait[];
  severity: 'info' | 'warning';
}

export interface HelperRecommendation {
  pokemon: PokemonData;
  score: number;
  reasons: string[];
}

export function assignRoutes(team: PokemonData[]): RouteAssignment {
  const result: RouteAssignment = {
    'Upper Route': [],
    Jungle: [],
    'Lower Route': [],
  };
  if (team.length === 0) return result;

  const remaining = [...team];

  // 1. Pick best Jungle candidate
  const jungleScore = (p: PokemonData) => {
    let s = 0;
    if (p.routes.includes('Jungle')) s += 40;
    if (p.role === 'Speedster') s += 35;
    if (p.role === 'Attacker') s += 20;
    if (p.role === 'All-Rounder') s += 18;
    if (p.role === 'Defender' || p.role === 'Supporter') s -= 30;
    return s + p.stats.mobility * 0.2 + p.stats.attack * 0.2;
  };
  remaining.sort((a, b) => jungleScore(b) - jungleScore(a));
  const jungler = remaining.shift();
  if (jungler) result.Jungle.push(jungler);

  // 2. Split remaining into Upper (max 2) and Lower (max 2)
  // Aim to pair a Defender/Supporter with a Carry in each lane when possible
  const tanksAndSupps = remaining.filter((p) => p.role === 'Defender' || p.role === 'Supporter');
  const carries = remaining.filter((p) => p.role !== 'Defender' && p.role !== 'Supporter');

  const placeIntoLane = (p: PokemonData) => {
    const prefersTop = p.routes.includes('Upper Route') && !p.routes.includes('Lower Route');
    const prefersBot = p.routes.includes('Lower Route') && !p.routes.includes('Upper Route');

    if (prefersTop && result['Upper Route'].length < 2) {
      result['Upper Route'].push(p);
    } else if (prefersBot && result['Lower Route'].length < 2) {
      result['Lower Route'].push(p);
    } else if (result['Upper Route'].length <= result['Lower Route'].length && result['Upper Route'].length < 2) {
      result['Upper Route'].push(p);
    } else if (result['Lower Route'].length < 2) {
      result['Lower Route'].push(p);
    } else {
      result['Upper Route'].push(p);
    }
  };

  // Interleave tanks/supports and carries so both lanes get balanced roles
  for (const p of tanksAndSupps) {
    if (result['Upper Route'].length < 1) {
      result['Upper Route'].push(p);
    } else if (result['Lower Route'].length < 1) {
      result['Lower Route'].push(p);
    } else {
      placeIntoLane(p);
    }
  }
  for (const p of carries) {
    placeIntoLane(p);
  }

  return result;
}

export function analyzeTeam(slugs: (string | null)[]): TeamAnalysis {
  const pokemon = slugs
    .filter((s): s is string => Boolean(s))
    .map((s) => POKEMON_BY_SLUG[s])
    .filter((p): p is PokemonData => Boolean(p));

  const roleCounts: Record<PokemonRole, number> = {
    Attacker: 0,
    'All-Rounder': 0,
    Defender: 0,
    Speedster: 0,
    Supporter: 0,
  };

  let meleeCount = 0;
  let rangedCount = 0;
  let physicalCount = 0;
  let specialCount = 0;

  const statSum: PokemonStats = {
    attack: 0,
    durability: 0,
    cc: 0,
    mobility: 0,
    objectives: 0,
    teamfight: 0,
  };

  const traitCounts: Record<string, number> = {};
  const strongCounts: Record<string, number> = {};

  for (const p of pokemon) {
    roleCounts[p.role]++;
    if (p.range === 'Melee') meleeCount++;
    else rangedCount++;
    if (p.damageType === 'Physical') physicalCount++;
    else specialCount++;

    statSum.attack += p.stats.attack;
    statSum.durability += p.stats.durability;
    statSum.cc += p.stats.cc;
    statSum.mobility += p.stats.mobility;
    statSum.objectives += p.stats.objectives;
    statSum.teamfight += p.stats.teamfight;

    for (const t of p.traits) {
      traitCounts[t] = (traitCounts[t] || 0) + 1;
    }
    for (const st of p.strongTraits) {
      strongCounts[st] = (strongCounts[st] || 0) + 1;
    }
  }

  const n = Math.max(1, pokemon.length);
  const stats: PokemonStats = pokemon.length
    ? {
        attack: Math.round(statSum.attack / n),
        durability: Math.round(statSum.durability / n),
        cc: Math.round(statSum.cc / n),
        mobility: Math.round(statSum.mobility / n),
        objectives: Math.round(statSum.objectives / n),
        teamfight: Math.round(statSum.teamfight / n),
      }
    : { attack: 0, durability: 0, cc: 0, mobility: 0, objectives: 0, teamfight: 0 };

  const traits: TraitSummary[] = ALL_TRAITS.map((t) => ({
    key: t.key,
    label: t.label,
    desc: t.desc,
    count: traitCounts[t.key] || 0,
    strongCount: strongCounts[t.key] || 0,
  }));

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const missingElements: string[] = [];

  if (pokemon.length > 0) {
    const frontline = traitCounts['Frontline durability'] || 0;
    const initiation = traitCounts['Teamfight initiation'] || 0;
    const peel = traitCounts['Ally protection'] || 0;
    const secure = traitCounts['Objective Secure'] || 0;
    const ccCount = traitCounts['Hindrance'] || 0;
    const recovery = (traitCounts['Recovery'] || 0) + (traitCounts['Shield'] || 0);
    const burst = traitCounts['Burst damage'] || 0;

    // Strengths
    if (frontline >= 1 && (roleCounts.Defender >= 1 || roleCounts['All-Rounder'] >= 2)) {
      strengths.push('Memiliki frontline solid untuk menahan garis depan saat war Rayquaza.');
    }
    if (initiation >= 2) {
      strengths.push('Opsi teamfight initiation kuat untuk membuka engage lebih dulu.');
    }
    if (peel >= 1 && recovery >= 1) {
      strengths.push('Proteksi carry bagus (peel, heal, dan/atau shield tersedia).');
    }
    if (meleeCount >= 2 && rangedCount >= 1 && pokemon.length >= 4) {
      strengths.push('Keseimbangan jarak serang Melee & Ranged terjaga.');
    }
    if (physicalCount >= 1 && specialCount >= 1 && pokemon.length >= 4) {
      strengths.push('Campuran damage Physical & Special menyulitkan item defensif lawan.');
    }
    if (secure >= 2) {
      strengths.push('Objective Secure sangat kuat untuk perebutan Regi & Rayquaza.');
    }
    if (roleCounts.Defender >= 1 && roleCounts.Supporter >= 1) {
      strengths.push('Struktur role turnamen ideal (Defender + Supporter hadir).');
    }

    // Weaknesses & Missing Elements
    if (frontline === 0) {
      weaknesses.push('Tidak ada frontline/Defender — sangat rentan terkena burst atau dive musuh.');
      missingElements.push('Frontline durability');
    }
    if (ccCount < 2) {
      weaknesses.push('Minim CC (Hindrance) — sulit menghentikan diver atau mengunci carry lawan.');
      missingElements.push('CC (Hindrance)');
    }
    if (initiation === 0) {
      weaknesses.push('Kurang inisiator teamfight — sulit membuka war secara proaktif.');
      missingElements.push('Teamfight initiation');
    }
    if (secure === 0) {
      weaknesses.push('Objective Secure lemah — berisiko kalah last-hit saat perebutan Rayquaza.');
      missingElements.push('Objective Secure');
    }
    if (burst === 0) {
      weaknesses.push('Burst damage rendah — sulit menjatuhkan target prioritas dengan cepat.');
      missingElements.push('Burst damage');
    }
    if (recovery === 0 && roleCounts.Supporter === 0) {
      weaknesses.push('Tanpa Supporter / heal — kurang kuat dalam teamfight jangka panjang.');
      missingElements.push('Recovery / Ally protection');
    }
    if (pokemon.length >= 4 && rangedCount === 0) {
      weaknesses.push('Full Melee (tanpa Ranged) — rawan terkena kite & poke sebelum masuk.');
      missingElements.push('Ranged Poke');
    }
    if (pokemon.length >= 4 && meleeCount === 0) {
      weaknesses.push('Full Ranged (tanpa Melee) — tidak ada badan untuk cek bush & tahan damage.');
      missingElements.push('Frontline durability');
    }
    if (pokemon.length >= 4 && (physicalCount === 0 || specialCount === 0)) {
      weaknesses.push(
        `Damage 100% ${physicalCount > 0 ? 'Physical' : 'Special'} — lawan mudah counter dengan item defensif.`
      );
    }
  }

  // Overall composition score (0 - 100)
  let overallScore = 0;
  if (pokemon.length > 0) {
    const avgStat =
      (stats.attack + stats.durability + stats.cc + stats.mobility + stats.objectives + stats.teamfight) / 6;
    const balanceBonus =
      (roleCounts.Defender >= 1 ? 7 : -6) +
      (roleCounts.Supporter >= 1 ? 6 : -3) +
      (meleeCount >= 1 && rangedCount >= 1 ? 5 : -4) +
      (physicalCount >= 1 && specialCount >= 1 ? 4 : -2) +
      ((traitCounts['Objective Secure'] || 0) >= 2 ? 4 : 0) -
      weaknesses.length * 3.5;

    overallScore = Math.max(25, Math.min(98, Math.round(avgStat + balanceBonus)));
  }

  const ratingLabel =
    pokemon.length === 0
      ? 'Belum ada pick'
      : overallScore >= 82
      ? 'Komposisi Sangat Kuat'
      : overallScore >= 70
      ? 'Komposisi Bagus'
      : overallScore >= 58
      ? 'Cukup Seimbang'
      : 'Perlu Penyesuaian';

  return {
    pokemon,
    overallScore,
    ratingLabel,
    stats,
    routes: assignRoutes(pokemon),
    roleCounts,
    meleeCount,
    rangedCount,
    physicalCount,
    specialCount,
    traits,
    strengths,
    weaknesses,
    missingElements: Array.from(new Set(missingElements)),
  };
}

/**
 * Detect enemy comp tendencies & counter insights (like PokemonHub Draft Helper)
 */
export function analyzeMatchupAgainst(enemy: TeamAnalysis): MatchupInsight[] {
  if (enemy.pokemon.length === 0) return [];
  const insights: MatchupInsight[] = [];
  const traitMap = Object.fromEntries(enemy.traits.map((t) => [t.key, t.count]));

  const diveThreat = (enemy.roleCounts.Speedster || 0) + (traitMap['Mobility'] || 0);
  if (diveThreat >= 3 || (enemy.roleCounts.Speedster >= 1 && enemy.meleeCount >= 3)) {
    insights.push({
      title: 'Lawan Banyak Diver / Mobilitas Tinggi',
      detail: 'Nilai Ally protection, CC (Hindrance), dan Frontline durability meningkat drastis untuk menahan dive mereka.',
      recommendedTraits: ['Ally protection', 'Hindrance', 'Frontline durability'],
      severity: 'warning',
    });
  }

  if (enemy.meleeCount >= 4) {
    insights.push({
      title: 'Komposisi Lawan Dominan Melee',
      detail: 'Ranged Poke, Disengage, dan area CC sangat efektif menghukum pergerakan mereka sebelum mendekat.',
      recommendedTraits: ['Ranged Poke', 'Disengage', 'Hindrance'],
      severity: 'info',
    });
  }

  if (enemy.rangedCount >= 4) {
    insights.push({
      title: 'Komposisi Lawan Dominan Ranged / Squishy',
      detail: 'Teamfight initiation kuat, Mobility, dan Burst damage dapat langsung menembus backline mereka.',
      recommendedTraits: ['Teamfight initiation', 'Mobility', 'Burst damage'],
      severity: 'info',
    });
  }

  if ((traitMap['Hindrance'] || 0) >= 4) {
    insights.push({
      title: 'Lawan Sangat Kuat di CC (Hindrance)',
      detail: 'Pertimbangkan Full Heal, Blissey (Safeguard), atau Pokémon dengan Unstoppable / Disengage.',
      recommendedTraits: ['Ally protection', 'Disengage', 'Sustained fighting'],
      severity: 'warning',
    });
  }

  if ((traitMap['Recovery'] || 0) + (traitMap['Shield'] || 0) >= 3) {
    insights.push({
      title: 'Lawan Memiliki Sustain (Heal & Shield) Tinggi',
      detail: 'Wajib bawa Curse Bangle / Curse Incense serta Burst damage untuk memutus sustain mereka.',
      recommendedTraits: ['Burst damage', 'Hindrance'],
      severity: 'warning',
    });
  }

  if ((traitMap['Late-game scaling'] || 0) >= 3) {
    insights.push({
      title: 'Lawan Fokus Scaling Late-Game',
      detail: 'Tekan early game (invade / snowball T1 sebelum menit 5:00) dan amankan Objective Secure.',
      recommendedTraits: ['Objective Secure', 'Mobility', 'Burst damage'],
      severity: 'info',
    });
  }

  if (insights.length === 0) {
    insights.push({
      title: 'Komposisi Lawan Seimbang',
      detail: 'Fokus pada eksekusi teamfight, visi bush Rayquaza, dan sinergi combo tim sendiri.',
      recommendedTraits: ['Teamfight initiation', 'Objective Secure'],
      severity: 'info',
    });
  }

  return insights;
}

/**
 * Live Draft Helper: recommends top unpicked/unbanned Pokémon for a team
 */
export function getDraftHelperRecommendations(
  allySlugs: (string | null)[],
  enemySlugs: (string | null)[],
  unavailableSlugs: Set<string>,
  roleFilter?: PokemonRole | 'All',
  routeFilter?: RouteName | 'All',
  limit = 6
): HelperRecommendation[] {
  const allyAnalysis = analyzeTeam(allySlugs);
  const enemyAnalysis = analyzeTeam(enemySlugs);
  const enemyInsights = analyzeMatchupAgainst(enemyAnalysis);

  const counterTraits = new Set<PokemonTrait>();
  for (const ins of enemyInsights) {
    for (const t of ins.recommendedTraits) counterTraits.add(t);
  }

  const candidates = POKEMON_LIST.filter((p) => {
    if (unavailableSlugs.has(p.slug)) return false;
    if (roleFilter && roleFilter !== 'All' && p.role !== roleFilter) return false;
    if (routeFilter && routeFilter !== 'All' && !p.routes.includes(routeFilter)) return false;
    return true;
  });

  const scored: HelperRecommendation[] = candidates.map((p) => {
    let score = 0;
    const reasons: string[] = [];

    // Role gap bonuses
    if (allyAnalysis.roleCounts.Defender === 0 && p.role === 'Defender') {
      score += 2.6;
      reasons.push('Mengisi Frontline / Defender +2.6');
    }
    if (allyAnalysis.roleCounts.Supporter === 0 && p.role === 'Supporter') {
      score += 2.2;
      reasons.push('Mengisi Supporter / Utility +2.2');
    }
    if (allyAnalysis.roleCounts.Attacker === 0 && p.role === 'Attacker') {
      score += 1.6;
      reasons.push('Menambah Ranged Carry +1.6');
    }

    // Missing element bonuses
    for (const missing of allyAnalysis.missingElements) {
      if (missing.includes('Frontline') && p.traits.includes('Frontline durability')) {
        score += 1.5;
        reasons.push('Tutup kekurangan Frontline +1.5');
      }
      if (missing.includes('CC') && p.traits.includes('Hindrance')) {
        score += 1.3;
        reasons.push('Tambah CC (Hindrance) +1.3');
      }
      if (missing.includes('initiation') && p.traits.includes('Teamfight initiation')) {
        score += 1.2;
        reasons.push('Tambah Inisiasi War +1.2');
      }
      if (missing.includes('Objective') && p.traits.includes('Objective Secure')) {
        score += 1.2;
        reasons.push('Perkuat Objective Secure +1.2');
      }
      if (missing.includes('Burst') && p.traits.includes('Burst damage')) {
        score += 1.1;
        reasons.push('Tambah Burst Damage +1.1');
      }
      if (missing.includes('Ranged') && p.range === 'Ranged') {
        score += 1.1;
        reasons.push('Seimbangkan jarak Ranged +1.1');
      }
    }

    // Enemy counter trait bonuses
    for (const ct of counterTraits) {
      if (p.traits.includes(ct)) {
        score += 0.9;
        reasons.push(`Counter lawan (${ct}) +0.9`);
      }
    }

    // Damage type balance
    if (allyAnalysis.pokemon.length >= 2) {
      if (allyAnalysis.physicalCount === 0 && p.damageType === 'Physical') {
        score += 0.8;
        reasons.push('Tambah Physical damage +0.8');
      } else if (allyAnalysis.specialCount === 0 && p.damageType === 'Special') {
        score += 0.8;
        reasons.push('Tambah Special damage +0.8');
      }
    }

    // Tier & overall stat tie-breaker
    const tierBoost = p.tier.startsWith('S') ? 1.0 : p.tier.startsWith('A') ? 0.6 : 0.2;
    score += tierBoost + (p.stats.teamfight + p.stats.objectives) / 300;

    return {
      pokemon: p,
      score: Number(score.toFixed(2)),
      reasons: Array.from(new Set(reasons)).slice(0, 3),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
