import { ALL_TRAITS, POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import {
  BIG_UNITE_SLUGS,
  computeTeamPowerCurve,
  CORE_PICKOFF_SLUGS,
  CORE_POKE_KITE_SLUGS,
  detectTeamSynergies,
  isTeamHealer,
  resolveEffectivePokemon,
  UTILITY_SUPPORT_FLEX_SLUGS,
} from '../../data/synergies';
import type { PickSetup } from '../../types/draft';
import type { PokemonData, PokemonOverridesMap, PokemonRole, PokemonStats } from '../../types/pokemon';
import type { CustomTierList, TierRank } from '../../types/tierlist';
import { assignRoutes } from './routes';
import { buildTierLookup, type ScoreBreakdown, type TeamAnalysis, type TraitSummary, type WeaknessItem } from './types';

export function analyzeTeam(
  slugs: (string | null)[],
  options?: {
    overrides?: PokemonOverridesMap | null;
    setupsBySlug?: Record<string, PickSetup | undefined>;
    tierList?: CustomTierList | null;
  }
): TeamAnalysis {
  const pokemon = slugs
    .filter((s): s is string => Boolean(s))
    .map((s) => POKEMON_BY_SLUG[s])
    .filter((p): p is PokemonData => Boolean(p))
    .map((p) => resolveEffectivePokemon(p, options?.setupsBySlug?.[p.slug], options?.overrides));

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

    for (const t of p.traits) traitCounts[t] = (traitCounts[t] || 0) + 1;
    for (const st of p.strongTraits) strongCounts[st] = (strongCounts[st] || 0) + 1;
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
  const weaknesses: WeaknessItem[] = [];
  const missingElements: string[] = [];

  if (pokemon.length > 0) {
    const frontline = traitCounts['Frontline durability'] || 0;
    const initiation = traitCounts['Teamfight initiation'] || 0;
    const peel = traitCounts['Ally protection'] || 0;
    const secure = traitCounts['Objective Secure'] || 0;
    const strongSecure = strongCounts['Objective Secure'] || 0;
    const effectiveSecure = secure + strongSecure;
    const ccCount = traitCounts['Hindrance'] || 0;
    const strongCCCount = strongCounts['Hindrance'] || 0;
    const effectiveCC = ccCount + strongCCCount;
    const recovery = (traitCounts['Recovery'] || 0) + (traitCounts['Shield'] || 0);
    const burst = traitCounts['Burst damage'] || 0;
    const earlyCount = traitCounts['Early-game pressure'] || 0;
    const lateCount = traitCounts['Late-game scaling'] || 0;

    const corePokeHeroes = pokemon.filter((p) => CORE_POKE_KITE_SLUGS.has(p.slug));
    const corePickoffHeroes = pokemon.filter((p) => CORE_PICKOFF_SLUGS.has(p.slug));
    const bigUniteHeroes = pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug));

    const strengthItems: { priority: number; text: string }[] = [];
    if (bigUniteHeroes.length >= 3) {
      strengthItems.push({
        priority: 100,
        text: `Kuat war 5v5 Rayquaza (${bigUniteHeroes.length} Big Unite)`,
      });
    }
    if (corePokeHeroes.length >= 2) {
      strengthItems.push({
        priority: 92,
        text: `Poke & kiting jarak jauh kuat (${corePokeHeroes.slice(0, 2).map((p) => p.displayName).join('/')})`,
      });
    }
    if (corePickoffHeroes.length >= 2) {
      strengthItems.push({
        priority: 90,
        text: `Pick-off / culik target sangat berbahaya (${corePickoffHeroes.slice(0, 2).map((p) => p.displayName).join('/')})`,
      });
    }
    if (frontline >= 1) {
      strengthItems.push({ priority: 84, text: 'Frontline & cek bush aman' });
    }
    if (initiation >= 2) {
      strengthItems.push({ priority: 80, text: 'Inisiasi engage war kuat' });
    }
    if (peel >= 1 && recovery >= 1) {
      strengthItems.push({ priority: 78, text: 'Peel & sustain carry terjaga' });
    }
    if (secure >= 1) {
      strengthItems.push({ priority: 76, text: 'Last-hit objektif kuat (Regi & Rayquaza)' });
    }
    if (earlyCount >= 2 && lateCount >= 1 && pokemon.length >= 4) {
      strengthItems.push({ priority: 79, text: 'Tempo Early-Late seimbang' });
    }
    if (roleCounts.Defender === 2 && roleCounts.Supporter === 0) {
      strengthItems.push({ priority: 74, text: 'Double Defender kuat kontrol area' });
    }
    const damageCarriesForStrength = pokemon.filter(
      (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
    );
    const carryPhysForStrength = damageCarriesForStrength.filter((p) => p.damageType === 'Physical').length;
    const carrySpecForStrength = damageCarriesForStrength.filter((p) => p.damageType === 'Special').length;
    if (
      damageCarriesForStrength.length >= 2 &&
      carryPhysForStrength >= 1 &&
      carrySpecForStrength >= 1 &&
      pokemon.length >= 4
    ) {
      strengthItems.push({ priority: 75, text: 'Mix Physical & Special carry seimbang' });
    }
    if (meleeCount >= 2 && rangedCount >= 1 && pokemon.length >= 4) {
      strengthItems.push({ priority: 70, text: 'Jarak Melee & Ranged proporsional' });
    }
    strengthItems.sort((a, b) => b.priority - a.priority);
    for (const s of strengthItems.slice(0, 4)) {
      strengths.push(s.text);
    }

    if (frontline === 0) {
      weaknesses.push({
        title: 'Tidak ada Frontline',
        explanation:
          'Tanpa badan depan yang tebal, tim kesulitan cek bush di sekitar Rayquaza 2:00 dan backline sangat mudah ditembus diver atau burst lawan.',
        suggestion:
          'Tambahkan Frontline seperti Defender (Umbreon, Slowbro, Ho-Oh), tanky Supporter (Wigglytuff, Mr. Mime), atau Bruiser tebal (Tsareena, Dhelmise, Machamp, Blaziken).',
      });
      missingElements.push('Frontline durability');
    }
    if (effectiveCC === 0 || (pokemon.length >= 4 && effectiveCC < 2 && stats.cc < 62)) {
      weaknesses.push({
        title: 'Minim CC (Hindrance)',
        explanation:
          'Kurangnya efek stun/shove/bind membuat Speedster atau carry mobile lawan bebas keluar-masuk teamfight tanpa hukuman.',
        suggestion:
          'Ambil Pokémon dengan CC pasti atau area (Slowbro, Umbreon Mean Look, Pikachu Volt Tackle, Blastoise, atau Wigglytuff).',
      });
      missingElements.push('CC (Hindrance)');
    }
    if (initiation === 0) {
      weaknesses.push({
        title: 'Kurang Inisiator Teamfight',
        explanation:
          'Tim akan pasif menunggu lawan membuka war. Saat tertinggal skor di menit 2:00, sulit memaksa teamfight yang menguntungkan.',
        suggestion:
          'Lengkapi dengan engage kuat (Blastoise, Snorlax, Ho-Oh, Buzzwole, atau Mimikyu) agar bisa mengatur tempo war.',
      });
      missingElements.push('Teamfight initiation');
    }
    if (effectiveSecure === 0) {
      weaknesses.push({
        title: 'Objective Secure Lemah',
        explanation:
          'Minimnya skill burst last-hit membuat tim rawan kalah flip/steal pada Regi Bottom menit 7:00 maupun Rayquaza.',
        suggestion:
          'Pastikan ada minimal 1-2 finisher objektif besar (Blaziken, Dragonite Hyper Beam, Zacian, Inteleon, Venusaur Solar Beam, atau Leafeon).',
      });
      missingElements.push('Objective Secure');
    }
    if (burst === 0) {
      weaknesses.push({
        title: 'Burst Damage Rendah',
        explanation:
          'Sulit menjatuhkan carry prioritas lawan dengan cepat sehingga tim lawan punya waktu penuh untuk heal dan reset posisi.',
        suggestion:
          'Tambahkan Speedster atau Attacker burst untuk mengancam backline lawan dan memaksa Eject Button mereka keluar.',
      });
      missingElements.push('Burst damage');
    }
    const utilitySupportFlexCount = pokemon.filter((p) => UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)).length;
    const effectiveSupportCount = roleCounts.Supporter + utilitySupportFlexCount;
    const hasTeamHealerInComp = pokemon.some((p) =>
      isTeamHealer(p, options?.setupsBySlug?.[p.slug], options?.overrides)
    );

    if (recovery === 0 && effectiveSupportCount === 0 && roleCounts.Defender < 2) {
      weaknesses.push({
        title: 'Tanpa Supporter / Sustain Tim',
        explanation:
          'Dalam war berkepanjangan atau duel poke sebelum Rayquaza, HP tim cepat terkikis tanpa heal/shield maupun Exp. Share.',
        suggestion:
          'Sertakan Supporter (Eldegoss, Blissey, Clefable, Hoopa, Psyduck) atau Utility Stun seperti Suicune untuk menjaga tempo dan kontrol teamfight.',
      });
      missingElements.push('Recovery / Ally protection');
    } else if (pokemon.length >= 4 && !hasTeamHealerInComp) {
      weaknesses.push({
        title: 'Tanpa Healer Tim (Rentan Kena Poke)',
        explanation:
          'Komposisi tidak membawa Supporter Healer (Blissey/Eldegoss/Clefable/Hoopa) maupun Tank Healer (seperti Umbreon Wish / Vaporeon Aqua Ring). Jika berlama-lama di depan pit, HP tim mudah tergerus oleh hero poke lawan.',
        suggestion:
          'Mainkan tempo tabrak / war cepat (paksa hard engage atau pick-off duluan sebelum HP dicicil habis), atau sisipkan Healer / Umbreon Wish.',
      });
      missingElements.push('Team Healer');
    }
    if (pokemon.length >= 4 && ((lateCount >= 3 && earlyCount <= 1) || lateCount >= 4)) {
      weaknesses.push({
        title: 'Terlalu Berat di Late Game (Minim Early Pressure)',
        explanation:
          'Terlalu banyak hero scaling tanpa cukup early bully membuat tim rawan di-invade, kalah farm awal, dan kehilangan Regi pertama menit 7:00.',
        suggestion:
          'Sisipkan minimal 2 hero Early-game pressure (Mew, Mewtwo Y, Pikachu, Zacian, Leafeon, atau Snorlax) untuk menjaga tempo awal.',
      });
    }
    if (pokemon.length >= 4 && rangedCount === 0) {
      weaknesses.push({
        title: 'Full Melee (Tanpa Ranged)',
        explanation:
          'Semua anggota harus maju dekat untuk memberi damage, sehingga sangat rentan di-kite, terkena poke area, dan sulit clear wave/push goal.',
        suggestion:
          'Sisipkan minimal 1 Ranged Attacker/Supporter untuk memberi tekanan jarak jauh dan membuka ruang engage.',
      });
      missingElements.push('Ranged Poke');
    }
    if (pokemon.length >= 4 && meleeCount === 0) {
      weaknesses.push({
        title: 'Full Ranged (Tanpa Melee)',
        explanation:
          'Tidak ada hero jarak dekat untuk menahan garis depan atau masuk ke pit Rayquaza; mudah hancur jika lawan melakukan hard engage.',
        suggestion:
          'Ganti salah satu pick dengan Defender atau All-Rounder melee sebagai jangkar frontline.',
      });
      missingElements.push('Frontline durability');
    }
    // Check Physical/Special split over actual carries since tanks/supports deal minimal DPS.
    const carryGroup = pokemon.filter(
      (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
    );
    const dmgCheckPool = carryGroup.length >= 2 ? carryGroup : pokemon;
    const poolPhys = dmgCheckPool.filter((p) => p.damageType === 'Physical').length;
    const poolSpec = dmgCheckPool.filter((p) => p.damageType === 'Special').length;
    if (pokemon.length >= 4 && (poolPhys === 0 || poolSpec === 0)) {
      const onlyType = poolPhys > 0 ? 'Physical' : 'Special';
      weaknesses.push({
        title: `Damage Carry 100% ${onlyType}`,
        explanation: `Seluruh damage carry tim bertipe ${onlyType}, memudahkan tank lawan mengoptimalkan defensif (seperti ${
          onlyType === 'Special' ? 'Assault Vest / Sp.Def' : 'Defense / Rocky Helmet'
        }) untuk meredam output tim.`,
        suggestion: `Seimbangkan minimal 1 damage carry bertipe ${
          onlyType === 'Special' ? 'Physical' : 'Special'
        } agar damage tim tetap sulit ditahan.`,
      });
    }

    if (pokemon.length >= 4 && bigUniteHeroes.length === 0) {
      weaknesses.push({
        title: 'Minim Big Unite untuk War Rayquaza (0 Big Unite)',
        explanation:
          'Tim belum memiliki Unite Move besar penentu teamfight 5v5 (AoE CC, shutdown, atau revive), sehingga rawan kalah adu war langsung di menit 2:00 melawan tim yang menyimpan banyak Big Unite.',
        suggestion:
          'Sisipkan minimal 1-2 hero Big Unite (Blastoise, Umbreon, Slowbro, Hoopa, Blissey, Suicune, Psyduck, Espeon, Ceruledge, atau Ho-Oh) atau paksa main pick-off sebelum war 5v5.',
      });
      missingElements.push('Big Unite');
    }

    const carryCount =
      roleCounts.Attacker +
      roleCounts.Speedster +
      roleCounts['All-Rounder'] -
      utilitySupportFlexCount;
    const squishyCarryCount = roleCounts.Attacker + roleCounts.Speedster;
    const tankSuppCount = roleCounts.Supporter + roleCounts.Defender + utilitySupportFlexCount;

    if (roleCounts.Supporter >= 3) {
      weaknesses.push({
        title: `Terlalu Banyak Supporter (${roleCounts.Supporter} Supporter)`,
        explanation:
          'Memakai 3+ Supporter membuat output damage tim sangat rendah, lambat melakukan rip Regi/Rayquaza, dan mudah kalah tempo farm di mid-to-late game.',
        suggestion:
          'Idealnya tim hanya memakai 1 Supporter (maksimal 2 untuk skenario khusus hypercarry). Ganti slot Supporter berlebih dengan Damage Carry atau Bruiser.',
      });
      missingElements.push('Burst damage');
    } else if (roleCounts.Supporter === 2) {
      weaknesses.push({
        title: 'Double Supporter (2 Supporter)',
        explanation:
          'Membawa 2 Supporter mengurangi tekanan damage dan membuat tim sangat bergantung pada 1 carry utama; jika carry tumbang, war langsung kalah.',
        suggestion:
          'Pastikan salah satu pick adalah hypercarry scaling kuat, atau ganti Supporter kedua menjadi Defender / All-Rounder.',
      });
    }

    if (roleCounts.Defender >= 3) {
      weaknesses.push({
        title: `Terlalu Banyak Defender (${roleCounts.Defender} Defender)`,
        explanation:
          'Tim terlalu pasif dengan 3+ Defender sehingga kekurangan burst damage untuk menghabisi target dan lambat mengamankan objektif.',
        suggestion:
          'Cukup bawa 1-2 Defender; ganti Defender berlebih dengan Attacker, Speedster, atau All-Rounder.',
      });
    } else if (tankSuppCount >= 3 && roleCounts.Supporter < 3 && utilitySupportFlexCount >= 1) {
      weaknesses.push({
        title: `Terlalu Banyak Tank/Support (${tankSuppCount} Slot)`,
        explanation:
          'Suicune berperan sebagai Utility Stun (setara Defender/Supporter), bukan damage carry. Membawa 3+ slot Tank/Support membuat tim kekurangan damage untuk teamfight dan RIP objektif.',
        suggestion:
          'Kombinasikan maksimal 2 slot Tank/Support (misal Suicune + Defender atau Suicune + Supporter), lalu isi 3 slot sisanya dengan Damage Carry.',
      });
      missingElements.push('Burst damage');
    } else if (tankSuppCount >= 3 && roleCounts.Supporter >= 1 && roleCounts.Defender >= 2) {
      weaknesses.push({
        title: `3 Slot Tank/Support (${roleCounts.Supporter} Supp + ${roleCounts.Defender} Def)`,
        explanation:
          'Komposisi double-tank + supporter sangat kuat menahan war, tetapi output damage & kecepatan RIP objektif terbatas sehingga sangat bergantung pada 2 carry utama.',
        suggestion:
          'Pastikan kedua carry memiliki DPS/shred tinggi (misal Hypercarry/Auto-Attacker + Jungler carry), atau ganti 1 tank dengan Bruiser.',
      });
    }

    if (pokemon.length >= 4 && carryCount < 2) {
      weaknesses.push({
        title: `Kekurangan Damage Carry (Hanya ${carryCount} Carry)`,
        explanation:
          'Tim tidak memiliki cukup sumber damage utama untuk memenangkan teamfight 5v5 maupun menghancurkan Rayquaza.',
        suggestion:
          'Minimal miliki 2-3 Damage Carry (Attacker / Speedster / All-Rounder) agar output damage tim terjaga.',
      });
    }

    if (pokemon.length >= 4 && squishyCarryCount >= 4) {
      weaknesses.push({
        title: `Terlalu Banyak Carry Squishy (${squishyCarryCount} Attacker/Speedster)`,
        explanation:
          'Komposisi terlalu tipis dan berebut sumber EXP (jungle/lane), sangat mudah diratakan oleh combo engage atau diver lawan.',
        suggestion:
          'Kurangi Attacker/Speedster dan sisipkan Defender serta Supporter Exp. Share.',
      });
    }
  }

  const hasTeamHealer = pokemon.some((p) =>
    isTeamHealer(p, options?.setupsBySlug?.[p.slug], options?.overrides)
  );
  const powerCurve = computeTeamPowerCurve(pokemon, options?.setupsBySlug, options?.overrides);
  const hasLateWeakness = weaknesses.some((w) => w.title.includes('Terlalu Berat di Late Game'));
  if (pokemon.length >= 4 && powerCurve.lv9Count >= 3 && !hasLateWeakness) {
    weaknesses.push({
      title: `Beban EXP Terlalu Berat (${powerCurve.lv9Count} Carry Lv 9)`,
      explanation:
        'Terlalu banyak hero scaling Lv 9 berebut EXP dari jungle dan farm lane, sehingga tim rawan kalah tempo di Regi pertama (7:00) sebelum power spike aktif.',
      suggestion:
        'Ganti salah satu carry Lv 9 dengan hero spike Lv 4-5 (Pikachu, Espeon, Leafeon, Zacian, Urshifu) atau pasangkan Exp. Share.',
    });
  }
  const activeSynergies = detectTeamSynergies(pokemon, options?.setupsBySlug, options?.overrides);
  const tierLookup = buildTierLookup(options?.tierList);

  const getTierQualityPoints = (p: PokemonData): { pts: number; tier: TierRank } => {
    const custom = tierLookup.get(p.slug);
    const rawTier = String(p.tier || 'B').toUpperCase();
    const resolved: TierRank =
      custom ||
      (rawTier === 'S+'
        ? 'S+'
        : rawTier === 'S'
        ? 'S'
        : rawTier === 'A+'
        ? 'A+'
        : rawTier.startsWith('A') || rawTier === 'TBD'
        ? 'A'
        : rawTier.startsWith('B')
        ? 'B'
        : 'C');

    if (!custom && rawTier === 'B+') {
      return { pts: 22, tier: 'B' };
    }
    const map: Record<TierRank, number> = {
      'S+': 40,
      S: 35,
      'A+': 30,
      A: 25,
      B: 18,
      C: 10,
    };
    return { pts: map[resolved], tier: resolved };
  };

  let overallScore = 0;
  let scoreBreakdown: ScoreBreakdown = { meta: 0, comp: 0, stats: 0, synergy: 0, penalty: 0 };
  if (pokemon.length > 0) {
    const tierEvaluations = pokemon.map(getTierQualityPoints);
    const metaScore =
      tierEvaluations.reduce((acc, item) => acc + item.pts, 0) / tierEvaluations.length;

    const lowTierCount = tierEvaluations.filter((t) => t.tier === 'B' || t.tier === 'C').length;
    const cTierCount = tierEvaluations.filter((t) => t.tier === 'C').length;
    if (pokemon.length >= 3 && (lowTierCount >= 3 || cTierCount >= 2)) {
      weaknesses.push({
        title: `Kualitas Meta Rendah (${lowTierCount} Pick Tier B/C)`,
        explanation:
          'Meskipun struktur role terlihat lengkap, power level individu hero Tier B/C kalah jauh saat adu stat, clear farm, dan teamfight Rayquaza melawan hero meta S+/S/A+.',
        suggestion:
          'Ganti minimal 1-2 slot carry atau tank dengan hero Tier S+/S/A+ dari Tier List Anda untuk menaikkan power spike tim.',
      });
    }

    const utilitySupportFlexCount = pokemon.filter((p) => UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)).length;
    const carryCount =
      roleCounts.Attacker +
      roleCounts.Speedster +
      roleCounts['All-Rounder'] -
      utilitySupportFlexCount;
    const tankSuppCount = roleCounts.Supporter + roleCounts.Defender + utilitySupportFlexCount;
    const roleStackPenalty =
      (roleCounts.Supporter >= 3 ? 22 : roleCounts.Supporter === 2 ? 4 : 0) +
      (roleCounts.Defender >= 3 ? 14 : 0) +
      (tankSuppCount >= 3 && roleCounts.Supporter < 3 && roleCounts.Defender < 3
        ? utilitySupportFlexCount >= 1
          ? 14
          : 6
        : 0) +
      (pokemon.length >= 4 && carryCount < 2 ? 14 : 0) +
      (pokemon.length >= 4 && roleCounts.Attacker + roleCounts.Speedster >= 4 ? 10 : 0);

    const effectiveSupportCount = roleCounts.Supporter + utilitySupportFlexCount;
    const supportUtilityPts =
      tankSuppCount >= 3
        ? 3
        : effectiveSupportCount === 1
        ? 6
        : roleCounts.Supporter === 1 && utilitySupportFlexCount >= 1
        ? 6
        : roleCounts.Defender === 2 && effectiveSupportCount === 0
        ? 5
        : roleCounts.Supporter === 2
        ? 3
        : 0;

    const hasFrontline = (traitCounts['Frontline durability'] || 0) >= 1;
    const bigUniteCount = pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug)).length;
    const hasTacticalOnlyNoHealer =
      weaknesses.some((w) => w.title.includes('Tanpa Healer Tim')) &&
      (traitCounts['Teamfight initiation'] || 0) >= 2;
    // Skip items already deducted via roleStackPenalty so penalties are never double-counted.
    const doubleRoleWeaknessSkip =
      (roleCounts.Supporter === 2 ? 1 : 0) +
      (hasTacticalOnlyNoHealer ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Beban EXP Terlalu Berat')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Terlalu Banyak Supporter')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Terlalu Banyak Defender')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Terlalu Banyak Tank/Support')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('3 Slot Tank/Support')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Kekurangan Damage Carry')) ? 1 : 0) +
      (weaknesses.some((w) => w.title.includes('Terlalu Banyak Carry Squishy')) ? 1 : 0);
    const penalizedWeaknessCount = Math.max(0, weaknesses.length - doubleRoleWeaknessSkip);
    const damageCarries = pokemon.filter(
      (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
    );
    const dmgPool = damageCarries.length >= 2 ? damageCarries : pokemon;
    const mixedDmgBalanced =
      dmgPool.some((p) => p.damageType === 'Physical') &&
      dmgPool.some((p) => p.damageType === 'Special');

    const rawCompScore =
      (hasFrontline ? 7 : 0) +
      supportUtilityPts +
      (meleeCount >= 1 && rangedCount >= 1 ? 5 : 1) +
      (mixedDmgBalanced ? 4 : 1) +
      ((traitCounts['Objective Secure'] || 0) >= 1 ? 4 : 0) +
      ((traitCounts['Teamfight initiation'] || 0) >= 1 ? 4 : 0) +
      (bigUniteCount >= 2 ? 2 : 0) -
      penalizedWeaknessCount * 3;
    const compScore = Math.max(0, Math.min(30, rawCompScore));

    const avgStat =
      (stats.attack + stats.durability + stats.cc + stats.mobility + stats.objectives + stats.teamfight) / 6;
    const statScore = (avgStat / 100) * 20;

    const topSynergySum = activeSynergies.slice(0, 3).reduce((acc, s) => acc + s.score, 0);
    const synergyScore = Math.min(10, topSynergySum * 1.35);

    const roundedMeta = Math.round(metaScore);
    const roundedComp = Math.round(compScore);
    const roundedStats = Math.round(statScore);
    const roundedSynergy = Math.round(synergyScore);
    const penalty = Math.round(roleStackPenalty);
    const reconciledTotal = roundedMeta + roundedComp + roundedStats + roundedSynergy - penalty;
    overallScore = Math.max(20, Math.min(98, reconciledTotal));
    scoreBreakdown = {
      meta: roundedMeta,
      comp: roundedComp,
      stats: roundedStats,
      synergy: roundedSynergy,
      penalty,
    };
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
    scoreBreakdown,
    ratingLabel,
    stats,
    routes: assignRoutes(pokemon, options?.setupsBySlug),
    roleCounts,
    meleeCount,
    rangedCount,
    physicalCount,
    specialCount,
    traits,
    strengths,
    weaknesses,
    missingElements: Array.from(new Set(missingElements)),
    activeSynergies,
    hasTeamHealer,
    powerCurve,
  };
}
