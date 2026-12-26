import {
  ASSASSIN_SLUGS,
  BIG_UNITE_SLUGS,
  CORE_POKE_KITE_SLUGS,
  ELITE_OBJECTIVE_RIP_SLUGS,
  ELITE_POKE_KITE_SLUGS,
  evaluateHeroMatchup,
  getEffectiveMoves,
  HARD_DIVE_SLUGS,
  isTeamHealer,
  TARGET_LOCK_ANTI_ASSASSIN_SLUGS,
  UTILITY_SUPPORT_FLEX_SLUGS,
} from '../../data/synergies';
import type { PickSetup } from '../../types/draft';
import type { PokemonData, PokemonOverridesMap, PokemonTrait, RouteName } from '../../types/pokemon';
import type { ItemAuditSuggestion, LaneMatchupSummary, MatchupInsight, TeamAnalysis } from './types';

export function analyzeMatchupAgainst(
  enemy: TeamAnalysis,
  options?: {
    setupsBySlug?: Record<string, PickSetup | undefined>;
    overrides?: PokemonOverridesMap | null;
  }
): MatchupInsight[] {
  if (enemy.pokemon.length === 0) return [];
  const insights: MatchupInsight[] = [];
  const traitMap = Object.fromEntries(enemy.traits.map((t) => [t.key, t.count]));

  const enemyDivers = enemy.pokemon.filter(
    (p) => p.role === 'Speedster' || HARD_DIVE_SLUGS.has(p.slug) || ASSASSIN_SLUGS.has(p.slug)
  );
  const enemyHasAssassins = enemy.pokemon.some((p) => ASSASSIN_SLUGS.has(p.slug));
  if (enemyDivers.length >= 2 || (enemy.roleCounts.Speedster >= 1 && enemy.meleeCount >= 3) || enemyHasAssassins) {
    insights.push({
      title: 'Lawan Banyak Diver / Assassin Mobilitas Tinggi',
      detail:
        'Nilai lock-target (Pikachu, Machamp, Mimikyu, Morpeko, Rapidash, Mega Charizard X, Slowbro, Umbreon) & Ally protection meningkat tajam untuk menghentikan diver mereka.',
      recommendedTraits: ['Ally protection', 'Hindrance', 'Frontline durability'],
      severity: 'warning',
    });
  }

  const enemyClefable = enemy.pokemon.find((p) => p.slug === 'clefable');
  if (
    enemyClefable &&
    !getEffectiveMoves(enemyClefable, options?.setupsBySlug?.clefable, options?.overrides).combined.includes(
      'follow me'
    )
  ) {
    insights.push({
      title: 'Lawan Membawa Clefable Gravity (Anti-Dash)',
      detail:
        'Gravity mematikan dash Zoroark, Dodrio, Leafeon, Scizor/Scyther, Tsareena, dan Blaziken. Gunakan carry ranged/non-dash atau Full Heal saat engage.',
      recommendedTraits: ['Ranged Poke', 'Disengage'],
      severity: 'warning',
    });
  }

  const enemyBlissey = enemy.pokemon.find((p) => p.slug === 'blissey');
  if (
    enemyBlissey &&
    getEffectiveMoves(enemyBlissey, options?.setupsBySlug?.blissey, options?.overrides).combined.includes(
      'safeguard'
    )
  ) {
    insights.push({
      title: 'Lawan Membawa Blissey Safeguard (Anti-CC)',
      detail:
        'Carry utama lawan kebal CC sesaat: jangan buang semua stun ke target ber-Safeguard, pancing Safeguard dulu atau fokus burst damage langsung.',
      recommendedTraits: ['Burst damage', 'Mobility'],
      severity: 'info',
    });
  }

  const enemyLockers = enemy.pokemon.filter((p) => TARGET_LOCK_ANTI_ASSASSIN_SLUGS.has(p.slug));
  if (enemyLockers.length >= 2) {
    insights.push({
      title: `Lawan Punya Multi Lock-Target (${enemyLockers.slice(0, 2).map((p) => p.displayName).join('/')})`,
      detail:
        'Hindari memilih Speedster/Assassin tipis yang rentan di-point-and-click. Prioritaskan Bruiser tebal, Poke jarak jauh, atau Cleanse/Safeguard.',
      recommendedTraits: ['Frontline durability', 'Ranged Poke', 'Sustained fighting'],
      severity: 'warning',
    });
  }

  const enemyEliteRip = enemy.pokemon.filter((p) => ELITE_OBJECTIVE_RIP_SLUGS.has(p.slug));
  if (enemyEliteRip.length >= 2) {
    insights.push({
      title: `Lawan Kuat RIP / Burn Objektif (${enemyEliteRip.slice(0, 2).map((p) => p.displayName).join('/')})`,
      detail:
        'Jangan tinggalkan pit Rayquaza/Regi tanpa visi bush; siapkan secure finisher kuat atau paksa fight sebelum lawan memulai burn objektif.',
      recommendedTraits: ['Objective Secure', 'Teamfight initiation'],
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
      recommendedTraits: ['Early-game pressure', 'Objective Secure', 'Mobility', 'Burst damage'],
      severity: 'info',
    });
  }

  const enemyCarries = enemy.pokemon.filter(
    (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  );
  if (enemyCarries.length >= 2) {
    const enemyPhys = enemyCarries.filter((p) => p.damageType === 'Physical').length;
    const enemySpec = enemyCarries.filter((p) => p.damageType === 'Special').length;
    if (enemyPhys === 0 || enemySpec === 0) {
      const typeLabel = enemyPhys > 0 ? 'Physical' : 'Special';
      insights.push({
        title: `Damage Carry Lawan 100% ${typeLabel}`,
        detail:
          typeLabel === 'Special'
            ? 'Assault Vest pada Defender / Frontline sangat efektif meredam seluruh damage utama lawan.'
            : 'Fokus item Defense / Rocky Helmet / Resonant Guard pada frontline untuk menahan damage fisik lawan.',
        recommendedTraits: ['Frontline durability'],
        severity: 'info',
      });
    }
  }

  const enemyBigUnites = enemy.pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug));
  if (enemyBigUnites.length >= 3) {
    insights.push({
      title: `Lawan Kaya Big Unite (${enemyBigUnites.length} Big Unite)`,
      detail:
        'Tim lawan sangat kuat di war 5v5 Rayquaza. Pertimbangkan Umbreon (curi shield), Slowbro (shutdown), Blissey/Ho-Oh (counter-engage), atau pancing Unite lawan sebelum menit 2:00.',
      recommendedTraits: ['Teamfight initiation', 'Ally protection', 'Disengage'],
      severity: 'warning',
    });
  }

  if (enemy.pokemon.length >= 3 && !enemy.hasTeamHealer) {
    insights.push({
      title: 'Lawan Tanpa Healer Tim (Lemah Kena Poke)',
      detail:
        'Komposisi lawan tidak membawa Supporter Healer atau Tank Healer (seperti Umbreon Wish). Manfaatkan hero Poke/Kiting (Inteleon, Miraidon, Glaceon, Latios, Mew, Skeledirge) untuk mencicil HP mereka sebelum war & jaga jarak dari tabrakan cepat.',
      recommendedTraits: ['Ranged Poke', 'Disengage'],
      severity: 'info',
    });
  }

  const enemyCorePokes = enemy.pokemon.filter((p) => CORE_POKE_KITE_SLUGS.has(p.slug));
  const enemyAttackerPokes = enemy.pokemon.filter(
    (p) => p.role === 'Attacker' && (ELITE_POKE_KITE_SLUGS.has(p.slug) || p.traits.includes('Ranged Poke'))
  );
  if (enemyCorePokes.length >= 1 || enemyAttackerPokes.length >= 2) {
    insights.push({
      title: 'Lawan Kuat Poke & Kiting Jarak Jauh',
      detail:
        'Bawa Team Healer (Blissey/Eldegoss/Clefable/Hoopa/Umbreon Wish) agar tidak tergerus cicilan HP, atau mainkan comp Hard Engage / Dive untuk langsung menabrak cepat sebelum kena poke terus-menerus.',
      recommendedTraits: ['Recovery', 'Teamfight initiation', 'Mobility'],
      severity: 'warning',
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

export function getMatchupItemAudit(
  ally: TeamAnalysis,
  enemy?: TeamAnalysis | null,
  options?: {
    allySetupsBySlug?: Record<string, PickSetup | undefined>;
    enemySetupsBySlug?: Record<string, PickSetup | undefined>;
    overrides?: PokemonOverridesMap | null;
  }
): ItemAuditSuggestion[] {
  if (ally.pokemon.length === 0 || !enemy || enemy.pokemon.length === 0) return [];
  const items: ItemAuditSuggestion[] = [];
  const allySetups = options?.allySetupsBySlug;
  const enemySetups = options?.enemySetupsBySlug;
  const overrides = options?.overrides;

  const findHeldOwners = (match: (item: string) => boolean) =>
    ally.pokemon
      .filter((p) => {
        const held = allySetups?.[p.slug]?.heldItems || p.defaultBuild?.heldItems || [];
        return held.some((it) => it && match(it));
      })
      .map((p) => p.displayName);

  const findBattleOwners = (name: string) =>
    ally.pokemon
      .filter((p) => {
        const bi = allySetups?.[p.slug]?.battleItem || p.defaultBuild?.battleItem || '';
        return bi.toLowerCase() === name.toLowerCase();
      })
      .map((p) => p.displayName);

  const enemyTrait = (k: PokemonTrait) => enemy.traits.find((t) => t.key === k)?.count || 0;
  const enemyStrongCC = enemy.traits.find((t) => t.key === 'Hindrance')?.strongCount || 0;
  const enemyRecovery = enemyTrait('Recovery');
  const enemySustain = enemyRecovery + enemyTrait('Shield');
  const enemyHasActiveHealer =
    enemy.hasTeamHealer ||
    enemy.pokemon.some((p) => isTeamHealer(p, enemySetups?.[p.slug], overrides));
  const enemyHasSelfSustainBruiser = enemy.pokemon.some((p) =>
    ['goodra', 'trevenant', 'scizor', 'azumarill', 'tsareena', 'ho-oh'].includes(p.slug)
  );

  if (enemyHasActiveHealer || enemySustain >= 3 || enemyHasSelfSustainBruiser) {
    const owners = findHeldOwners((it) => it === 'Curse Bangle' || it === 'Curse Incense');
    items.push({
      item: 'Curse Bangle / Curse Incense',
      reason:
        owners.length > 0
          ? `Sudah terpasang di ${owners.join(', ')} untuk memotong heal/sustain lawan.`
          : 'Potong heal/sustain tinggi lawan saat skirmish & war Rayquaza.',
      severity: enemySustain >= 3 || enemyHasActiveHealer ? 'must' : 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  const allyHasSafeguard = ally.pokemon.some(
    (p) =>
      p.slug === 'blissey' &&
      getEffectiveMoves(p, allySetups?.blissey, overrides).combined.includes('safeguard')
  );
  const allyHasMeleeCarry = ally.pokemon.some(
    (p) => p.range === 'Melee' && (p.role === 'All-Rounder' || p.role === 'Speedster')
  );
  if ((enemyTrait('Hindrance') >= 3 || enemyStrongCC >= 2) && (allyHasMeleeCarry || !allyHasSafeguard)) {
    const owners = findBattleOwners('Full Heal');
    items.push({
      item: 'Full Heal',
      reason: allyHasSafeguard
        ? 'Tim sudah punya Blissey Safeguard, tetapi Full Heal tetap membantu diver mandiri saat war.'
        : owners.length > 0
        ? `Sudah dipakai di ${owners.join(', ')} untuk lepas dari rantai CC lawan.`
        : 'Wajib untuk carry melee/diver agar tidak langsung mati terkena rantai CC lawan.',
      severity: enemyStrongCC >= 2 && !allyHasSafeguard ? 'must' : 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  const allyHasSupportOrTank =
    ally.roleCounts.Supporter >= 1 ||
    ally.roleCounts.Defender >= 1 ||
    ally.pokemon.some((p) => UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug));
  if (allyHasSupportOrTank) {
    const expOwners = ally.pokemon.filter((p) => {
      const held = allySetups?.[p.slug]?.heldItems || p.defaultBuild?.heldItems || [];
      return held.includes('Exp. Share');
    });
    const expNames = expOwners.map((p) => p.displayName);
    const sameLaneConflict = (['Upper Route', 'Lower Route', 'Jungle'] as RouteName[]).find(
      (lane) => ally.routes[lane].filter((p) => expOwners.some((o) => o.slug === p.slug)).length >= 2
    );
    if (sameLaneConflict) {
      const conflictNames = ally.routes[sameLaneConflict]
        .filter((p) => expOwners.some((o) => o.slug === p.slug))
        .map((p) => p.displayName);
      items.push({
        item: 'Exp. Share',
        reason: `Konflik lane! 2 Exp. Share di ${sameLaneConflict} (${conflictNames.join(' & ')}): pisahkan lane atau lepas salah satu.`,
        severity: 'must',
        status: 'conflict',
        equippedOn: conflictNames,
      });
    } else if (expOwners.length === 0) {
      items.push({
        item: 'Exp. Share',
        reason: 'Belum ada Exp. Share! Pasang pada Support / Utility (Suicune/Psyduck) / Defender untuk akselerasi level carry.',
        severity: 'must',
        status: 'missing',
        equippedOn: [],
      });
    } else {
      items.push({
        item: 'Exp. Share',
        reason: `Sudah terpasang rapi di ${expNames.join(', ')}.`,
        severity: 'recommended',
        status: 'equipped',
        equippedOn: expNames,
      });
    }
  }

  const enemyCarries = enemy.pokemon.filter(
    (p) => p.role !== 'Defender' && p.role !== 'Supporter' && !UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)
  );
  const enemySpecCarries = enemyCarries.filter((p) => p.damageType === 'Special').length;
  const enemyPhysCarries = enemyCarries.filter((p) => p.damageType === 'Physical').length;

  if (enemySpecCarries >= 3 || enemy.specialCount >= 4) {
    const owners = findHeldOwners((it) => it === 'Assault Vest');
    items.push({
      item: 'Assault Vest',
      reason: 'Lawan dominan Special Attack: sangat efektif di Defender / frontline.',
      severity: 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  } else if (enemyPhysCarries >= 3 || enemy.physicalCount >= 4) {
    const owners = findHeldOwners((it) => it === 'Rocky Helmet');
    items.push({
      item: 'Rocky Helmet',
      reason: 'Lawan dominan Physical damage: pertimbangkan Defense / Rocky Helmet di frontline.',
      severity: 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  if (enemy.roleCounts.Defender >= 2 && ally.pokemon.some((p) => p.damageType === 'Special')) {
    const owners = findHeldOwners((it) => it === 'Slick Spoon');
    items.push({
      item: 'Slick Spoon',
      reason: 'Lawan membawa Double Defender: Slick Spoon menembus Sp.Def frontline.',
      severity: 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  const enemyDiveOrLock = enemy.pokemon.filter(
    (p) => ASSASSIN_SLUGS.has(p.slug) || HARD_DIVE_SLUGS.has(p.slug) || TARGET_LOCK_ANTI_ASSASSIN_SLUGS.has(p.slug)
  );
  if (enemyDiveOrLock.length >= 2) {
    const owners = findBattleOwners('Shedinja Doll');
    items.push({
      item: 'Shedinja Doll',
      reason: 'Opsi anti-burst / stall untuk carry menghadapi dive & target-lock lawan.',
      severity: 'recommended',
      status: owners.length > 0 ? 'equipped' : 'missing',
      equippedOn: owners,
    });
  }

  const rank = (it: ItemAuditSuggestion) =>
    (it.status === 'conflict' ? 4 : it.status === 'missing' ? 2 : 0) + (it.severity === 'must' ? 2 : 0);
  items.sort((a, b) => rank(b) - rank(a));
  return items.slice(0, 4);
}

export function analyzeLaneMatchups(
  left: TeamAnalysis,
  right: TeamAnalysis,
  options?: {
    leftSetupsBySlug?: Record<string, PickSetup | undefined>;
    rightSetupsBySlug?: Record<string, PickSetup | undefined>;
    overrides?: PokemonOverridesMap | null;
  }
): LaneMatchupSummary[] {
  const routes: RouteName[] = ['Upper Route', 'Jungle', 'Lower Route'];
  const overrides = options?.overrides;
  const leftSetups = options?.leftSetupsBySlug;
  const rightSetups = options?.rightSetupsBySlug;

  return routes.map((route) => {
    const leftHeroes = left.routes[route] || [];
    const rightHeroes = right.routes[route] || [];

    if (leftHeroes.length === 0 || rightHeroes.length === 0) {
      return {
        route,
        leftHeroes,
        rightHeroes,
        advantage: 'even',
        edgeLabel: 'Belum lengkap',
        detail:
          leftHeroes.length === 0 && rightHeroes.length === 0
            ? `Belum ada hero di ${route}.`
            : `Tunggu lawan/tim mengisi slot ${route} untuk membandingkan matchup.`,
      };
    }

    const scoreSide = (
      sideHeroes: PokemonData[],
      oppHeroes: PokemonData[],
      sideSetups?: Record<string, PickSetup | undefined>,
      oppSetups?: Record<string, PickSetup | undefined>
    ) => {
      let s = 0;
      const notes: string[] = [];
      const early = sideHeroes.filter((h) => h.traits.includes('Early-game pressure')).length;
      const late = sideHeroes.filter((h) => h.traits.includes('Late-game scaling')).length;
      const poke = sideHeroes.filter(
        (h) => CORE_POKE_KITE_SLUGS.has(h.slug) || (h.role === 'Attacker' && h.traits.includes('Ranged Poke'))
      ).length;
      const cc = sideHeroes.filter((h) => h.strongTraits.includes('Hindrance')).length;
      const heal = sideHeroes.filter((h) => isTeamHealer(h, sideSetups?.[h.slug], overrides)).length;
      const objSecure = sideHeroes.filter((h) => h.traits.includes('Objective Secure')).length;

      if (route === 'Jungle') {
        s += early * 2.0 + objSecure * 1.1;
        const avgMob = sideHeroes.reduce((a, h) => a + h.stats.mobility, 0) / sideHeroes.length;
        const avgAtk = sideHeroes.reduce((a, h) => a + h.stats.attack, 0) / sideHeroes.length;
        s += (avgMob + avgAtk) / 90 - late * 0.8;
        if (early > 0) notes.push('Tempo gank cepat');
      } else {
        s += early * 2.0 - late * 0.8 + poke * 1.0 + cc * 0.9 + heal * 1.2 + objSecure * 0.7;
        if (early > 0) notes.push('Early pressure');
        if (heal > 0) notes.push('Sustain heal');
        if (poke > 0) notes.push('Poke range');
      }

      for (const h of sideHeroes) {
        const ev = evaluateHeroMatchup(h, oppHeroes, sideHeroes, overrides, oppSetups, sideSetups);
        if (ev.hardCounterBonus > 0) {
          s += ev.hardCounterBonus * 0.7;
          notes.push(`${h.displayName} counter`);
        }
        if (ev.antiSynergyPenalty > 0) {
          s -= ev.antiSynergyPenalty * 0.4;
        }
      }
      return { score: s, notes: Array.from(new Set(notes)) };
    };

    const lRes = scoreSide(leftHeroes, rightHeroes, leftSetups, rightSetups);
    const rRes = scoreSide(rightHeroes, leftHeroes, rightSetups, leftSetups);
    const diff = lRes.score - rRes.score;

    if (Math.abs(diff) < 1.1) {
      return {
        route,
        leftHeroes,
        rightHeroes,
        advantage: 'even',
        edgeLabel: 'Imbang / Skill Matchup',
        detail:
          route === 'Jungle'
            ? 'Clear & gank tempo seimbang: fokus rotasi pertama & kontes Altaria.'
            : 'Kekuatan lane seimbang: siapa yang lebih rapi last-hit farm & secure Altaria unggul.',
      };
    }

    const advantage: 'left' | 'right' = diff > 0 ? 'left' : 'right';
    const winNotes = advantage === 'left' ? lRes.notes : rRes.notes;
    const winLabel = advantage === 'left' ? 'Unggul Tim Kiri' : 'Unggul Tim Kanan';
    const detail =
      winNotes.length > 0
        ? `${winLabel} (${winNotes.slice(0, 2).join(', ')}).`
        : `${winLabel} pada duel ${route}.`;

    return {
      route,
      leftHeroes,
      rightHeroes,
      advantage,
      edgeLabel: winLabel,
      detail,
    };
  });
}
