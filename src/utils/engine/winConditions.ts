import {
  ASSASSIN_SLUGS,
  BIG_UNITE_SLUGS,
  CORE_PICKOFF_SLUGS,
  CORE_POKE_KITE_SLUGS,
  ELITE_OBJECTIVE_RIP_SLUGS,
  ELITE_POKE_KITE_SLUGS,
  getEffectiveArchetypes,
  HARD_DIVE_SLUGS,
  OBJECTIVE_RIP_SLUGS,
  PEEL_PROTECTOR_SLUGS,
  PICKOFF_CATCH_SLUGS,
} from '../../data/synergies';
import type { PokemonOverridesMap, PokemonTrait } from '../../types/pokemon';
import type { TeamAnalysis, WinConditionItem } from './types';

export function computeWinConditions(
  team: TeamAnalysis,
  enemy?: TeamAnalysis | null,
  overrides?: PokemonOverridesMap | null
): WinConditionItem[] {
  if (team.pokemon.length === 0) return [];

  const getCount = (analysis: TeamAnalysis, trait: PokemonTrait) =>
    analysis.traits.find((t) => t.key === trait)?.count || 0;

  const pokeCount = getCount(team, 'Ranged Poke');
  const disengageCount = getCount(team, 'Disengage');
  const initiationCount = getCount(team, 'Teamfight initiation');
  const ccCount = getCount(team, 'Hindrance');
  const burstCount = getCount(team, 'Burst damage');
  const recoveryShieldCount = getCount(team, 'Recovery') + getCount(team, 'Shield');
  const secureCount = getCount(team, 'Objective Secure');
  const earlyCount = getCount(team, 'Early-game pressure');

  const archList = team.pokemon.map((p) => new Set(getEffectiveArchetypes(p, overrides)));
  const bruiserCount = archList.filter((a) => a.has('bruiser')).length;
  const diveCount = team.pokemon.filter(
    (p, idx) => HARD_DIVE_SLUGS.has(p.slug) || archList[idx].has('dive')
  ).length;
  const hyperOrAutoCount = archList.filter(
    (a) => a.has('hypercarry') || a.has('auto-attacker')
  ).length;
  const protectorCount = team.pokemon.filter((p) => PEEL_PROTECTOR_SLUGS.has(p.slug)).length;
  const ripHeroes = team.pokemon.filter((p) => OBJECTIVE_RIP_SLUGS.has(p.slug));
  const eliteRipHeroes = team.pokemon.filter((p) => ELITE_OBJECTIVE_RIP_SLUGS.has(p.slug));
  const secureHeroes = team.pokemon.filter((p) => p.traits.includes('Objective Secure'));
  const corePokeHeroes = team.pokemon.filter((p) => CORE_POKE_KITE_SLUGS.has(p.slug));
  const allPokeHeroes = team.pokemon.filter(
    (p) => ELITE_POKE_KITE_SLUGS.has(p.slug) || p.traits.includes('Ranged Poke')
  );
  const corePickoffHeroes = team.pokemon.filter((p) => CORE_PICKOFF_SLUGS.has(p.slug));
  const allPickoffHeroes = team.pokemon.filter((p) => PICKOFF_CATCH_SLUGS.has(p.slug));
  const bigUniteHeroes = team.pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug));

  const hasEnemy = Boolean(enemy && enemy.pokemon.length >= 2);
  const enemyMelee = enemy?.meleeCount || 0;
  const enemyRanged = enemy?.rangedCount || 0;
  const enemySecure = enemy ? getCount(enemy, 'Objective Secure') : 0;
  const enemyLate = enemy ? getCount(enemy, 'Late-game scaling') : 0;
  const enemyCC = enemy ? getCount(enemy, 'Hindrance') : 0;
  const enemyStrongCC = enemy ? enemy.traits.find((t) => t.key === 'Hindrance')?.strongCount || 0 : 0;
  const allyLate = getCount(team, 'Late-game scaling');
  const enemySustain = enemy ? getCount(enemy, 'Recovery') + getCount(enemy, 'Shield') : 0;
  const enemyBigUniteCount = enemy
    ? enemy.pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug)).length
    : 0;
  const strongSecureCount = team.traits.find((t) => t.key === 'Objective Secure')?.strongCount || 0;
  const enemyStrongSecureCount =
    enemy?.traits.find((t) => t.key === 'Objective Secure')?.strongCount || 0;
  const hasSecureEdge = Boolean(
    hasEnemy &&
      secureCount >= 1 &&
      (enemySecure === 0 || secureCount > enemySecure || strongSecureCount > enemyStrongSecureCount)
  );
  const enemyNoHealer = Boolean(hasEnemy && enemy && enemy.pokemon.length >= 3 && !enemy.hasTeamHealer);
  const enemyCorePokeHeroes = enemy
    ? enemy.pokemon.filter((p) => CORE_POKE_KITE_SLUGS.has(p.slug))
    : [];
  const enemyPokeCount = enemy ? getCount(enemy, 'Ranged Poke') : 0;
  const teamHasNoHealer = team.pokemon.length >= 3 && !team.hasTeamHealer;
  const isOutgunnedIn5v5 = Boolean(
    hasEnemy &&
      enemy &&
      (enemyBigUniteCount >= bigUniteHeroes.length + 2 ||
        (teamHasNoHealer && enemy.hasTeamHealer && enemyBigUniteCount >= bigUniteHeroes.length + 1))
  );
  const enemyHasPriorityTarget = Boolean(
    hasEnemy &&
      enemy &&
      (enemy.pokemon.some(
        (e) =>
          ASSASSIN_SLUGS.has(e.slug) ||
          HARD_DIVE_SLUGS.has(e.slug) ||
          getEffectiveArchetypes(e, overrides).includes('hypercarry')
      ) ||
        enemyRanged >= 3)
  );

  const candidates: Array<{ score: number; item: WinConditionItem }> = [];

  if (corePokeHeroes.length >= 1 || pokeCount >= 2 || (team.rangedCount >= 3 && disengageCount >= 2)) {
    const edge =
      hasEnemy &&
      (enemyNoHealer || enemyMelee >= 3 || (corePokeHeroes.length >= 2 && enemySustain <= 1));
    const prioritizedPoke = [
      ...corePokeHeroes,
      ...allPokeHeroes.filter((p) => !CORE_POKE_KITE_SLUGS.has(p.slug)),
    ];
    const pokeNames = prioritizedPoke
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const score =
      corePokeHeroes.length * 2.4 +
      Math.max(0, pokeCount - corePokeHeroes.length) * 1.1 +
      (team.rangedCount >= 3 ? 1.4 : 0) +
      (disengageCount >= 2 ? 0.9 : 0) +
      (edge ? 2.4 : 0) +
      (enemyNoHealer ? 1.2 : 0) +
      (isOutgunnedIn5v5 ? 1.0 : 0);
    candidates.push({
      score,
      item: {
        key: 'kiting',
        title: 'Poking & Kiting Dulu',
        plan: enemyNoHealer
          ? pokeNames
            ? `Unggul poke & kiting (${pokeNames}), lawan tanpa healer tim! Cicil HP mereka dulu sebelum war & jangan beri tabrakan gratis.`
            : 'Lawan tanpa healer tim: main sabar kiting & cicil HP mereka dari jauh sebelum war penuh.'
          : edge
          ? pokeNames
            ? `Unggul cicil HP (${pokeNames}) lawan comp Melee/minim sustain musuh: poke & kite dulu dari jauh sebelum commit war.`
            : 'Lebih kuat main kiting lawan comp Melee musuh; cicil HP dari jauh sebelum war & jaga jarak.'
          : pokeNames
          ? `Manfaatkan poke jarak jauh (${pokeNames}) untuk mencicil HP & paksa lawan mundur sebelum teamfight penuh di pit.`
          : 'Main jarak jauh, cicil HP lawan dulu di sekitar pit sebelum memaksa commit war.',
        isMatchupEdge: edge,
      },
    });
  }

  if (
    corePickoffHeroes.length >= 2 ||
    (corePickoffHeroes.length >= 1 && (allPickoffHeroes.length >= 2 || burstCount >= 2 || ccCount >= 2))
  ) {
    const edge = enemyHasPriorityTarget;
    const prioritizedPickoff = [
      ...corePickoffHeroes,
      ...allPickoffHeroes.filter((p) => !CORE_PICKOFF_SLUGS.has(p.slug)),
    ];
    const pickoffNames = prioritizedPickoff
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const score =
      corePickoffHeroes.length * 2.4 +
      Math.max(0, allPickoffHeroes.length - corePickoffHeroes.length) * 1.1 +
      (burstCount >= 2 ? 0.9 : 0) +
      (edge ? 2.3 : 0) +
      (isOutgunnedIn5v5 ? 1.2 : 0);
    candidates.push({
      score,
      item: {
        key: 'pick-off',
        title: 'Pick-off / Culik Target',
        plan: edge
          ? `Unggul culik 1 target kunci (${pickoffNames}): pancing di bush, lock & burst 1 carry/diver lawan duluan agar war langsung 5v4.`
          : `Main sabar cari momen pick-off (${pickoffNames}) lewat lock CC / isolasi 1 musuh di sekitar pit sebelum commit 5v5.`,
        isMatchupEdge: edge,
      },
    });
  }

  if (initiationCount >= 2 && (ccCount >= 2 || team.meleeCount >= 3 || teamHasNoHealer)) {
    const edge = hasEnemy && enemyRanged >= 3 && !isOutgunnedIn5v5;
    const enemyHasPokeThreat = hasEnemy && (enemyCorePokeHeroes.length >= 1 || enemyPokeCount >= 2);
    const enemyPokeNames = enemyCorePokeHeroes
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const score =
      Math.min(initiationCount, 3) * 1.35 +
      Math.min(ccCount, 4) * 0.65 +
      (team.meleeCount >= 3 ? 1.2 : 0) +
      (teamHasNoHealer && !isOutgunnedIn5v5 ? 1.6 : 0) +
      (edge ? 2.5 : 0) -
      (isOutgunnedIn5v5 ? 2.8 : 0);
    candidates.push({
      score,
      item: {
        key: 'hard-engage',
        title: teamHasNoHealer
          ? 'Tabrak / War Cepat (Hard Engage)'
          : 'Nabrak Langsung (Hard Engage)',
        plan:
          teamHasNoHealer && enemyHasPokeThreat
            ? `Tanpa healer tim: jangan beri ruang poke lawan${enemyPokeNames ? ` (${enemyPokeNames})` : ''} mencicil HP! Langsung tabrak & paksa war cepat di pit.`
            : teamHasNoHealer
            ? 'Tanpa healer tim: jangan adu cicil berlama-lama, paksa tabrak & war cepat lewat hard engage sebelum HP terkikis.'
            : edge
            ? 'Lebih kuat nabrak langsung backline Ranged lawan; paksa hard engage duluan jangan adu poke.'
            : 'Ambil inisiatif buka war duluan lewat hard engage & CC area di bush Rayquaza.',
        isMatchupEdge: edge,
      },
    });
  }

  if (bruiserCount >= 2 && (recoveryShieldCount >= 2 || team.roleCounts.Supporter >= 1)) {
    const edge = hasEnemy && enemyStrongCC === 0 && enemyCC <= 2;
    const score = bruiserCount * 1.7 + recoveryShieldCount * 0.8 + (edge ? 1.8 : 0);
    candidates.push({
      score,
      item: {
        key: 'brawl-sustain',
        title: 'Brawl Sustain (War Panjang)',
        plan: edge
          ? 'Unggul adu brawl panjang vs minimnya CC lawan; paksa skirmish terus-menerus di area objektif.'
          : 'Menang war berkepanjangan: dorong frontline bruiser + heal/shield untuk menggerus HP lawan.',
        isMatchupEdge: edge,
      },
    });
  }

  if (diveCount >= 1 && (team.roleCounts.Speedster >= 1 || diveCount >= 2)) {
    const edge = hasEnemy && enemyRanged >= 3;
    const score =
      diveCount * 1.8 +
      (team.pokemon.some((p) => p.slug === 'hoopa') ? 1.4 : 0) +
      (initiationCount >= 2 ? 0.8 : 0) +
      (edge ? 2.3 : 0) +
      (isOutgunnedIn5v5 ? 1.1 : 0);
    candidates.push({
      score,
      item: {
        key: 'dive-pickoff',
        title: 'Dive Pick-off Backline',
        plan: edge
          ? 'Fokus dive & culik carry Ranged lawan sebelum 5v5 terbentuk, lalu konversi ke objektif.'
          : 'Cari flank & pick-off carry belakang lawan duluan agar teamfight langsung pincang.',
        isMatchupEdge: edge,
      },
    });
  }

  if (
    ripHeroes.length >= 2 ||
    (eliteRipHeroes.length >= 1 && (secureCount >= 1 || team.stats.objectives >= 70)) ||
    (ripHeroes.length >= 1 && team.stats.objectives >= 78 && team.stats.attack >= 74)
  ) {
    const edge = hasSecureEdge;
    const prioritizedRip = [
      ...eliteRipHeroes,
      ...ripHeroes.filter((p) => !ELITE_OBJECTIVE_RIP_SLUGS.has(p.slug)),
    ];
    const ripNames = prioritizedRip
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const combinedRipSecureNames = Array.from(
      new Set([
        ...prioritizedRip.map((p) => p.displayName),
        ...secureHeroes.map((p) => p.displayName),
      ])
    )
      .slice(0, 2)
      .join('/');
    const score =
      ripHeroes.length * 1.7 +
      eliteRipHeroes.length * 1.45 +
      (secureCount >= 2 ? 1.4 : secureCount >= 1 ? 0.8 : 0) +
      (team.stats.objectives >= 76 ? 0.9 : 0) +
      (edge ? 3.2 : 0) +
      (isOutgunnedIn5v5 && (eliteRipHeroes.length >= 1 || ripHeroes.length >= 2) && secureCount >= 1
        ? 2.2
        : 0);
    candidates.push({
      score,
      item: {
        key: 'rip-objective',
        title: 'RIP / Burn Objektif Cepat',
        plan:
          edge && isOutgunnedIn5v5
            ? `Unggul RIP & last-hit (${combinedRipSecureNames}): hindari adu war 5v5 Big Unite penuh, paksa tempo RIP cepat Regi/Rayquaza & amankan dengan finisher tim.`
            : edge
            ? `Unggul RIP & last-hit (${combinedRipSecureNames}) dibanding secure lawan: berani langsung RIP Regi/Rayquaza & paksa lawan masuk pit terburu-buru.`
            : `DPS shred tinggi (${ripNames}): paksa tempo cepat dengan RIP objektif begitu lawan kalah posisi 1 player.`,
        isMatchupEdge: edge,
      },
    });
  }

  if (secureCount >= 1) {
    const edge = hasSecureEdge;
    const secNames = secureHeroes
      .slice(0, 2)
      .map((p) => p.displayName)
      .join('/');
    const score = secureCount * 1.9 + (edge ? 2.6 : 0.4);
    candidates.push({
      score,
      item: {
        key: 'flip-secure',
        title: 'Flip / Last-Hit Secure',
        plan: edge
          ? `Unggul last-hit (${secNames}) dibanding finisher lawan: berani adu flip di HP objektif tipis.`
          : `Punya burst last-hit besar (${secNames}) untuk mengamankan Regi & Rayquaza di momen krusial.`,
        isMatchupEdge: edge,
      },
    });
  }

  if (hyperOrAutoCount >= 1 && protectorCount >= 1 && (team.roleCounts.Supporter >= 1 || protectorCount >= 2)) {
    const edge = hasEnemy && enemyMelee >= 3;
    const score =
      hyperOrAutoCount * 1.5 +
      protectorCount * 1.3 +
      (team.activeSynergies.length >= 1 ? 1.2 : 0) +
      (edge ? 1.4 : 0);
    candidates.push({
      score,
      item: {
        key: 'protect-carry',
        title: 'Protect Hypercarry (Front-to-Back)',
        plan: 'Main front-to-back lindungi carry utama; fokus peel diver lawan agar hypercarry free-hit penuh.',
        isMatchupEdge: edge,
      },
    });
  }

  if (bigUniteHeroes.length >= 3 || (bigUniteHeroes.length >= 2 && hasEnemy && enemyBigUniteCount === 0)) {
    const edge = hasEnemy && bigUniteHeroes.length >= enemyBigUniteCount + 2;
    const uniteNames = bigUniteHeroes
      .slice(0, 3)
      .map((p) => p.displayName)
      .join('/');
    const score =
      bigUniteHeroes.length >= 3
        ? bigUniteHeroes.length * 1.65 + (edge ? 2.5 : 0.4)
        : 3.2 + (edge ? 2.5 : 0);
    candidates.push({
      score,
      item: {
        key: 'big-unite',
        title: 'War 5v5 Rayquaza (Big Unite)',
        plan: edge
          ? `Unggul Big Unite (${uniteNames} · ${bigUniteHeroes.length} vs ${enemyBigUniteCount}): simpan seluruh Unite untuk menit 2:00 & paksa war 5v5 penuh di pit Rayquaza.`
          : `Punya ${bigUniteHeroes.length} Big Unite (${uniteNames}): hindari buang Unite sebelum 2:00, main untuk combo war 5v5 di Rayquaza.`,
        isMatchupEdge: edge,
      },
    });
  }

  if (earlyCount >= 2) {
    const edge = hasEnemy && enemyLate >= 2 && allyLate <= 1;
    const score = Math.min(earlyCount, 3) * 1.35 + (edge ? 2.6 : 0);
    candidates.push({
      score,
      item: {
        key: 'early-snowball',
        title: 'Early Snowball & Tempo',
        plan: edge
          ? 'Unggul power spike Lv 1-5 vs late carry lawan; tekan lane awal, invade farm & snowball Regi 7:00.'
          : 'Kuat di fase awal Lv 1-5; paksa tekanan lane, hancurkan T1 cepat & kontrol tempo map.',
        isMatchupEdge: edge,
      },
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const picked: WinConditionItem[] = [];
  for (const c of candidates) {
    if (picked.length >= 2) break;
    if (c.item.key === 'flip-secure' && picked.some((p) => p.key === 'rip-objective')) {
      continue;
    }
    picked.push(c.item);
  }
  return picked;
}
