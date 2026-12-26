import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import { applyPokemonOverride, isTeamHealer } from '../../data/synergies';
import type { DraftMode } from '../../types/draft';
import type { PokemonOverridesMap, RouteName } from '../../types/pokemon';
import type { RivalTeam } from '../../types/rival';
import { TIER_META, type CustomTierList } from '../../types/tierlist';
import { computeFearlessScarcity } from './fearlessScarcity';
import { buildTierLookup, type BanStrategyGuidance, type HelperRecommendation } from './types';

export function getBanStrategyGuidance(
  ourSide: 'left' | 'right',
  tierList: CustomTierList | null | undefined,
  unavailableSlugs: Set<string>,
  remainingOurBans: number,
  activeTeamName = 'Tim Kita'
): BanStrategyGuidance {
  const configuredSPlus = (tierList?.['S+'] || []).filter((s) => Boolean(POKEMON_BY_SLUG[s]));
  const openSPlusSlugs = configuredSPlus.filter((s) => !unavailableSlugs.has(s));
  const count = openSPlusSlugs.length;

  if (configuredSPlus.length === 0) {
    return {
      mode: 'normal',
      headline: 'Belum ada hero di Tier S+.',
      detail: 'Isi Tier S+ di tab Tier List untuk mengaktifkan strategi Full Deny / Trade S+, atau fokus ban target Tim LCQ lawan.',
      openSPlusSlugs,
    };
  }

  if (count === 0) {
    return {
      mode: 'normal',
      headline: 'Semua hero S+ sudah tertutup.',
      detail: 'Fokus ban target spesifik Tim LCQ lawan atau hero Tier S yang paling berbahaya.',
      openSPlusSlugs,
    };
  }

  if (remainingOurBans <= 0) {
    return {
      mode: 'normal',
      headline: `Fase Ban Selesai (${count} S+ masih terbuka)`,
      detail: 'Siapkan prioritas Pick 1-2 untuk mengamankan atau melakukan trade hero S+ yang masih terbuka.',
      openSPlusSlugs,
    };
  }

  if (ourSide === 'right') {
    if (count <= 3 && count <= remainingOurBans) {
      return {
        mode: 'full-deny',
        headline: `Second Pick: Full Deny S+ (${count} S+ terbuka)`,
        detail: `Prioritaskan ban semua ${count} hero S+ yang masih terbuka agar First Pick tidak mendapat hero S+ gratis.`,
        openSPlusSlugs,
      };
    }

    // With 2 S+ open and 1 ban left, banning either hands the other to First Pick for free.
    if (count === 2 && remainingOurBans === 1) {
      return {
        mode: 'leave-two-open',
        headline: 'Second Pick: Biarkan 2 S+ Terbuka (Trade 1-for-1!)',
        detail:
          'Jangan ban salah satu dari 2 hero S+ tersisa (itu memberi 1 S+ gratis ke First Pick). Gunakan ban terakhir ke target spesifik lawan / Tier S, lalu trade 1 S+ di Pick 1-2.',
        openSPlusSlugs,
      };
    }

    return {
      mode: 'trade-splus',
      headline: `Second Pick: Strategi Trade S+ (${count} S+ terbuka)`,
      detail: `Ban minimal 1 hero S+ terkuat / target lawan, lalu sisakan minimal 2 hero S+ terbuka agar Second Pick bisa melakukan trade 1 hero S+ di Pick 1-2.`,
      openSPlusSlugs,
    };
  }

  if (count === 1) {
    const heroName = POKEMON_BY_SLUG[openSPlusSlugs[0]]?.displayName || openSPlusSlugs[0];
    return {
      mode: 'first-pick-secure',
      headline: `First Pick: Amankan S+ (${heroName})`,
      detail: `Tersisa 1 hero S+ terbuka (${heroName}). Jangan di-ban jika ${activeTeamName} ingin langsung mengambilnya di Pick 1; fokus ban target lawan.`,
      openSPlusSlugs,
    };
  }

  // A3 bans before B3, so banning 1 of 2 open S+ lets Second Pick deny the last one.
  if (count === 2 && remainingOurBans === 1) {
    return {
      mode: 'first-pick-secure',
      headline: 'First Pick: Biarkan 2 S+ Terbuka (Amankan 1 S+ di Pick 1!)',
      detail: `Di ban terakhir (A3), jangan ban salah satu dari 2 hero S+ tersisa karena Second Pick (B3) bisa langsung menutup S+ terakhir. Ban target Tier S lawan agar ${activeTeamName} dijamin dapat 1 S+.`,
      warning: 'Ban 1 S+ di A3 berisiko membuat B3 melakukan Full Deny ke S+ terakhir.',
      openSPlusSlugs,
    };
  }

  if (count >= 3 && remainingOurBans === 1) {
    return {
      mode: 'first-pick-trim-splus',
      headline: `First Pick: Wajib Ban 1 S+ (${count} S+ masih terbuka!)`,
      detail: `2 ban awal lawan bukan S+ dan masih ada ${count} S+ terbuka. Wajib ban 1 S+ (utamakan di luar pool ${activeTeamName} / target lawan) agar Second Pick tidak mendapat 2 S+ sekaligus di Pick 1-2 mereka.`,
      warning: `Tanpa ban 1 S+ di ban terakhir, Second Pick bisa mengambil 2 hero S+ sekaligus di Pick 1-2.`,
      openSPlusSlugs,
    };
  }

  return {
    mode: 'first-pick-secure',
    headline: `First Pick: Kontrol Pool S+ (${count} S+ terbuka)`,
    detail: `Ban target khusus lawan atau hero S+ di luar pool ${activeTeamName} sambil menyisakan S+ andalan kita untuk Pick 1.`,
    openSPlusSlugs,
  };
}

export function getBanHelperRecommendations(
  enemyRival: RivalTeam | null | undefined,
  ourSide: 'left' | 'right',
  unavailableSlugs: Set<string>,
  limit = 6,
  tierList?: CustomTierList | null,
  remainingOurBans = 3,
  routeFilter?: RouteName | 'All',
  pokemonOverrides?: PokemonOverridesMap | null,
  helperTeamName = 'Tim Kita',
  myTeam?: RivalTeam | null,
  options?: {
    draftMode?: DraftMode;
    activeSetIdx?: number;
    enemyPicks?: (string | null)[];
  }
): HelperRecommendation[] {
  const tierLookup = buildTierLookup(tierList);
  const strategy = getBanStrategyGuidance(
    ourSide,
    tierList,
    unavailableSlugs,
    remainingOurBans,
    helperTeamName
  );
  const openSPlusSet = new Set(strategy.openSPlusSlugs);

  const mySignatureSlugs = new Set<string>();
  if (myTeam) {
    for (const pl of myTeam.players) {
      for (const s of [...pl.priorityPicks.mustBan, ...pl.priorityPicks.primary]) {
        mySignatureSlugs.add(s);
      }
    }
  }

  const scoreMap = new Map<
    string,
    { score: number; reasons: string[]; tags: Set<HelperRecommendation['tags'][number]> }
  >();

  const addReason = (
    slug: string,
    weight: number,
    reason: string,
    tag: HelperRecommendation['tags'][number]
  ) => {
    if (unavailableSlugs.has(slug) || !POKEMON_BY_SLUG[slug]) return;
    if (strategy.mode === 'leave-two-open' && openSPlusSet.has(slug)) return;
    const prev = scoreMap.get(slug) || { score: 0, reasons: [], tags: new Set() };
    prev.score += weight;
    prev.tags.add(tag);
    if (!prev.reasons.includes(reason)) prev.reasons.push(reason);
    scoreMap.set(slug, prev);
  };

  if (enemyRival) {
    const primarySideBans =
      ourSide === 'left' ? enemyRival.firstPickBans || [] : enemyRival.secondPickBans || [];
    const secondarySideBans =
      ourSide === 'left' ? enemyRival.secondPickBans || [] : enemyRival.firstPickBans || [];

    primarySideBans.forEach((slug, idx) => {
      addReason(
        slug,
        5.0 - idx * 0.2,
        `Target Ban ${ourSide === 'left' ? 'First Pick' : 'Second Pick'} #${idx + 1} (${enemyRival.name})`,
        'target-ban'
      );
    });

    (enemyRival.targetBans || []).forEach((slug) => {
      addReason(slug, 3.0, `Global Target Ban (${enemyRival.name})`, 'target-ban');
    });

    secondarySideBans.forEach((slug) => {
      addReason(slug, 2.2, `Target Ban sisi lain (${enemyRival.name})`, 'target-ban');
    });

    for (const pl of enemyRival.players) {
      const pLabel = `${pl.ign || `Player ${pl.slotNumber}`} (${pl.role})`;
      for (const s of pl.priorityPicks.mustBan) {
        addReason(s, 3.6, `Must Ban ${pLabel}`, 'target-ban');
      }
      for (const s of pl.priorityPicks.primary) {
        addReason(s, 2.1, `Priority Pick ${pLabel}`, 'target-ban');
      }
    }
  }

  if (tierList) {
    for (const slug of tierList['S+'] || []) {
      if (ourSide === 'right') {
        if (strategy.mode === 'leave-two-open') continue;
        const sPlusWeight = strategy.mode === 'full-deny' ? TIER_META['S+'].banBonus : 4.2;
        const label =
          strategy.mode === 'full-deny'
            ? 'Second Pick: Full Deny S+'
            : 'Second Pick: Prioritas Ban / Trade S+';
        addReason(slug, sPlusWeight, label, 'tier-meta');
      } else {
        const isOwnSig = mySignatureSlugs.has(slug);
        if (strategy.mode === 'first-pick-trim-splus') {
          const baseTrimWeight = Math.max(TIER_META['S+'].banBonus, 6.5);
          const fpWeight = isOwnSig ? baseTrimWeight - 1.2 : baseTrimWeight;
          const label = 'First Pick: Wajib Ban 1 S+ (Cegah Lawan 2 S+)';
          if (!unavailableSlugs.has(slug) && POKEMON_BY_SLUG[slug]) {
            const prev = scoreMap.get(slug) || { score: 0, reasons: [], tags: new Set() };
            prev.score += fpWeight;
            prev.tags.add('tier-meta');
            prev.reasons = [
              label,
              ...(isOwnSig ? [`Pool ${helperTeamName} (Prioritas Lebih Rendah)`] : []),
              ...prev.reasons.filter((r) => r !== label),
            ];
            scoreMap.set(slug, prev);
          }
        } else {
          const isA3TwoLeft = strategy.openSPlusSlugs.length === 2 && remainingOurBans === 1;
          const baseFpWeight =
            strategy.openSPlusSlugs.length >= 2 && !isA3TwoLeft ? 3.2 : 0.8;
          const fpWeight = isOwnSig ? Math.min(baseFpWeight, 0.6) : baseFpWeight;
          const label = isOwnSig
            ? `Simpan untuk ${helperTeamName} (Pool S+)`
            : isA3TwoLeft
            ? 'Hindari Ban S+ di A3 (Jaga 1 S+)'
            : 'Acuan Umum: Tier S+';
          addReason(slug, fpWeight, label, 'tier-meta');
        }
      }
    }
    for (const slug of tierList.S || []) {
      addReason(slug, TIER_META.S.banBonus, 'Acuan Umum: Tier S', 'tier-meta');
    }
    for (const slug of tierList['A+'] || []) {
      addReason(slug, TIER_META['A+'].banBonus, 'Acuan Umum: Tier A+', 'tier-meta');
    }
  }

  const scarcity = computeFearlessScarcity({
    draftMode: options?.draftMode,
    activeSetIdx: options?.activeSetIdx,
    unavailableSlugs,
    tierList,
    pokemonOverrides,
  });
  if (scarcity.active && scarcity.buckets.length > 0) {
    const enemyPickedData = (options?.enemyPicks || [])
      .filter((s): s is string => Boolean(s))
      .map((s) => POKEMON_BY_SLUG[s])
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    const enemyHasHealer = enemyPickedData.some((p) => isTeamHealer(p, undefined, pokemonOverrides));
    const enemyHasFrontline = enemyPickedData.some(
      (p) => p.role === 'Defender' || p.traits.includes('Frontline durability')
    );

    for (const bucket of scarcity.buckets) {
      if (bucket.key === 'healer' && !enemyHasHealer) {
        for (const slug of bucket.openSlugs) {
          addReason(slug, 1.6, `Choke Pool Fearless (Sisa ${bucket.remaining} Healer)`, 'choke-pool');
        }
      } else if (bucket.key === 'meta-top') {
        for (const slug of bucket.openSlugs) {
          addReason(slug, 1.5, `Choke Pool Fearless (Sisa ${bucket.remaining} S+/S)`, 'choke-pool');
        }
      } else if (bucket.key === 'frontline' && !enemyHasFrontline) {
        for (const slug of bucket.openSlugs) {
          addReason(slug, 1.2, `Choke Pool Fearless (Sisa ${bucket.remaining} Frontline)`, 'choke-pool');
        }
      }
    }
  }

  const results: HelperRecommendation[] = [];
  for (const [slug, info] of scoreMap.entries()) {
    const rawP = POKEMON_BY_SLUG[slug];
    if (!rawP) continue;
    const p = applyPokemonOverride(rawP, pokemonOverrides);
    if (routeFilter && routeFilter !== 'All' && !p.routes.includes(routeFilter)) continue;
    results.push({
      pokemon: p,
      score: Number(info.score.toFixed(1)),
      reasons: info.reasons.slice(0, 3),
      tags: Array.from(info.tags),
      customTier: tierLookup.get(slug),
    });
  }

  results.sort((a, b) => {
    if (strategy.mode === 'first-pick-trim-splus') {
      const aOpenSPlus = openSPlusSet.has(a.pokemon.slug) ? 1 : 0;
      const bOpenSPlus = openSPlusSet.has(b.pokemon.slug) ? 1 : 0;
      if (aOpenSPlus !== bOpenSPlus) return bOpenSPlus - aOpenSPlus;
    }
    return b.score - a.score;
  });
  return results.slice(0, limit);
}
