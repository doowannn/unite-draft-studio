import { Eye, Lightbulb, X } from 'lucide-react';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import type { SynergyMatch } from '../../data/synergies';
import type { TeamSide } from '../../types/draft';
import type { PokemonData, RouteName } from '../../types/pokemon';
import type { RivalTeam } from '../../types/rival';
import { TIER_META } from '../../types/tierlist';
import type {
  BanStrategyGuidance,
  DoublePickPairRecommendation,
  DraftPickPhaseInfo,
  EnemyRolePrediction,
  FearlessScarcitySummary,
  HelperRecommendation,
} from '../../utils/analyzer';
import { PokemonAvatar } from '../PokemonAvatar';

export interface PreviewComparisonData {
  pokemon: PokemonData;
  baseScore: number;
  simScore: number;
  delta: number;
  routes: Record<RouteName, PokemonData[]>;
  newSynergies: SynergyMatch[];
  reasons: string[];
  spikeLevel?: 4 | 5 | 7 | 9;
  expLoad?: 'Ringan' | 'Seimbang' | 'Berat';
}

interface LiveDraftHelperProps {
  showHelper: boolean;
  onToggleShowHelper: () => void;
  helperMode: 'pick' | 'ban';
  onSetHelperMode: (mode: 'pick' | 'ban') => void;
  helperSide: TeamSide;
  onSetHelperSide: (side: TeamSide) => void;
  leftTeamName: string;
  rightTeamName: string;
  showEnemyPredictions: boolean;
  onToggleEnemyPredictions: () => void;
  enemyPredictions: EnemyRolePrediction[];
  opponentTeam: RivalTeam | null;
  opponentPickCount: number;
  helperPhaseInfo: DraftPickPhaseInfo;
  pickAdviceText: string;
  helperActiveTeamTag: string;
  helperRecs: HelperRecommendation[];
  banStrategy: BanStrategyGuidance;
  banHelperRecs: HelperRecommendation[];
  activePreviewSlug: string | null;
  onTogglePreviewSlug: (slug: string | null) => void;
  previewComparison: PreviewComparisonData | null;
  doublePickPair?: DoublePickPairRecommendation | null;
  fearlessScarcity?: FearlessScarcitySummary | null;
  activeSetIdx?: number;
  onSelectPokemon: (slug: string) => void;
}

function buildPickMetaLine(rec: HelperRecommendation, teamTag: string): { primaryAlert: string | null; plainMeta: string } {
  let primaryAlert: string | null = null;
  const parts: string[] = [];

  if (rec.tags.includes('hard-counter')) primaryAlert = 'Hard Counter';
  else if (rec.tags.includes('steal-enemy')) primaryAlert = 'Curi Lawan';
  if (rec.tags.includes('pool-scarce')) parts.push('Pool Tipis');
  if (rec.tags.includes('flex-3lane')) parts.push('Flex 3 Lane');
  else if (rec.tags.includes('blind-safe')) parts.push('Blind Safe');
  if (rec.tags.includes('synergy')) parts.push('Sinergi');
  if (rec.tags.includes('my-pool')) parts.push(`Pool ${teamTag}`);
  if (rec.tags.includes('deny')) parts.push('Deny');
  if (rec.tags.includes('counter') && !rec.tags.includes('hard-counter')) parts.push('Counter');

  return { primaryAlert, plainMeta: parts.join(' · ') };
}

export function LiveDraftHelper({
  showHelper,
  onToggleShowHelper,
  helperMode,
  onSetHelperMode,
  helperSide,
  onSetHelperSide,
  leftTeamName,
  rightTeamName,
  showEnemyPredictions,
  onToggleEnemyPredictions,
  enemyPredictions,
  opponentTeam,
  opponentPickCount,
  helperPhaseInfo,
  pickAdviceText,
  helperActiveTeamTag,
  helperRecs,
  banStrategy,
  banHelperRecs,
  activePreviewSlug,
  onTogglePreviewSlug,
  previewComparison,
  doublePickPair,
  fearlessScarcity,
  activeSetIdx = 0,
  onSelectPokemon,
}: LiveDraftHelperProps) {
  return (
    <div className="rounded-md border border-[#1f2533] bg-[#10131a] p-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleShowHelper}
          aria-expanded={showHelper}
          className="flex items-center gap-2 text-xs font-display font-bold text-[#f8fafc]"
        >
          <Lightbulb className="w-3.5 h-3.5 text-[#f5b951]" aria-hidden="true" />
          Live Draft Helper
          <span className="text-[11px] text-[#9aa5b8] font-normal">
            {showHelper ? '(Sembunyikan)' : '(Tampilkan)'}
          </span>
        </button>

        {showHelper && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <div className="flex items-center rounded bg-[#141821] border border-[#1f2533] p-0.5">
              <button
                type="button"
                onClick={() => onSetHelperMode('pick')}
                className={`min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-[3px] text-[11px] font-medium transition-colors ${
                  helperMode === 'pick'
                    ? 'bg-[#1b212e] text-[#f8fafc] border border-[#5c6882]'
                    : 'text-[#9aa5b8] hover:text-[#f8fafc] border border-transparent'
                }`}
              >
                Saran Pick
              </button>
              <button
                type="button"
                onClick={() => onSetHelperMode('ban')}
                className={`min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-[3px] text-[11px] font-medium transition-colors ${
                  helperMode === 'ban'
                    ? 'bg-[#c82d42] text-white border border-[#c82d42]'
                    : 'text-[#9aa5b8] hover:text-[#f8fafc] border border-transparent'
                }`}
              >
                Saran Ban
              </button>
            </div>

            <button
              type="button"
              onClick={() => onSetHelperSide('left')}
              className={`min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded text-[11px] font-semibold transition-colors ${
                helperSide === 'left'
                  ? 'bg-[#6d3be8] text-white'
                  : 'bg-[#141821] text-[#9aa5b8] border border-[#5c6882] hover:text-[#f8fafc]'
              }`}
            >
              {leftTeamName}
            </button>
            <button
              type="button"
              onClick={() => onSetHelperSide('right')}
              className={`min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded text-[11px] font-semibold transition-colors ${
                helperSide === 'right'
                  ? 'bg-[#e58632] text-[#090b0f] font-bold'
                  : 'bg-[#141821] text-[#9aa5b8] border border-[#5c6882] hover:text-[#f8fafc]'
              }`}
            >
              {rightTeamName}
            </button>

            <button
              type="button"
              aria-pressed={showEnemyPredictions}
              onClick={onToggleEnemyPredictions}
              title="Tampilkan atau sembunyikan prediksi pool hero lawan tersisa dari Notes Tim LCQ"
              className={`flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded text-[11px] font-medium border transition-colors ${
                showEnemyPredictions
                  ? 'bg-[#e58632]/15 border-[#f2a866] text-[#f2a866]'
                  : 'bg-[#141821] border-[#5c6882] text-[#d4dce8] hover:text-[#f8fafc]'
              }`}
            >
              <span>
                Prediksi{enemyPredictions.length > 0 ? ` (${enemyPredictions.length})` : ''}
              </span>
            </button>
          </div>
        )}
      </div>

      {showHelper && helperMode === 'pick' && (
        <div className="mt-2 space-y-1.5">
          <div
            className={`min-h-[48px] py-2 sm:py-0 sm:h-[48px] px-2.5 rounded border text-xs flex items-center justify-between gap-2.5 overflow-hidden ${
              helperSide === 'left'
                ? 'bg-[#6d3be8]/10 border-[#6d3be8]/45'
                : 'bg-[#e58632]/10 border-[#e58632]/45'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 overflow-hidden sm:whitespace-nowrap">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-bold text-[#f8fafc] text-[11px] leading-tight truncate">
                    Saran Pick: {helperSide === 'left' ? leftTeamName : rightTeamName}
                  </span>
                  <span className="shrink-0 text-[10px] font-medium text-[#9aa5b8] leading-none">
                    {helperPhaseInfo.phaseLabel}
                  </span>
                </div>
                {helperPhaseInfo.openSlots.length > 0 && (
                  <span className="shrink-0 text-[9px] text-[#9aa5b8] leading-none">
                    Slot:{' '}
                    <strong className="text-[#d4dce8]">
                      {helperPhaseInfo.openSlots.slice(0, 3).join(', ')}
                    </strong>
                  </span>
                )}
              </div>
              {doublePickPair ? (
                <div
                  className="text-[10px] text-[#d4dce8] leading-snug sm:leading-tight sm:truncate"
                  title={`Kombo 2-Pick: ${doublePickPair.first.displayName} + ${doublePickPair.second.displayName} (${doublePickPair.synergyReason})`}
                >
                  <strong className="text-[#f8fafc]">
                    Kombo 2-Pick: {doublePickPair.first.displayName} + {doublePickPair.second.displayName}
                  </strong>{' '}
                  <span className="text-[#9aa5b8]">({doublePickPair.synergyReason})</span>
                </div>
              ) : (
                <div
                  className="text-[10px] text-[#d4dce8] leading-snug sm:leading-tight sm:truncate"
                  title={pickAdviceText}
                >
                  {pickAdviceText}
                </div>
              )}
            </div>
          </div>

          {helperRecs.length === 0 ? (
            <div className="min-h-[102px] sm:min-h-[156px] xl:min-h-[102px] flex items-center justify-center px-2 rounded bg-[#141821] border border-[#1f2533]">
              <p className="text-xs text-[#d4dce8]">
                Tidak ada hero tersedia untuk filter aktif.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-1.5 sm:min-h-[156px] xl:min-h-[102px] content-start">
              {helperRecs.map((rec) => {
                const isPreviewed = activePreviewSlug === rec.pokemon.slug;
                const meta = buildPickMetaLine(rec, helperActiveTeamTag);
                return (
                  <div
                    key={rec.pokemon.slug}
                    className={`min-h-[54px] sm:h-[48px] flex items-center gap-1 px-1.5 py-1.5 sm:py-1 rounded bg-[#141821] border transition-colors overflow-hidden ${
                      isPreviewed
                        ? 'border-[#38bdf8]'
                        : 'border-[#1f2533] hover:border-[#5c6882]'
                    }`}
                  >
                      <button
                        type="button"
                        title={rec.reasons.join(' · ')}
                        onClick={() => onSelectPokemon(rec.pokemon.slug)}
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
                      >
                      <PokemonAvatar slug={rec.pokemon.slug} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs sm:text-[11px] font-semibold text-[#f8fafc] leading-tight truncate">
                            {rec.pokemon.displayName}
                          </span>
                          <span className="text-[10px] font-semibold text-[#4ade80] leading-none shrink-0 tabular-nums">
                            +{rec.score}
                          </span>
                        </div>
                        {(rec.customTier || meta.primaryAlert || meta.plainMeta) && (
                          <div className="flex items-center gap-1.5 flex-nowrap overflow-hidden whitespace-nowrap mt-0.5 text-[9px] leading-tight">
                            {rec.customTier && (
                              <span
                                className={`shrink-0 px-1 py-0.2 rounded-[3px] font-bold ${TIER_META[rec.customTier].badgeBg}`}
                              >
                                {rec.customTier}
                              </span>
                            )}
                            {meta.primaryAlert && (
                              <span className="shrink-0 font-bold text-[#f88996]">
                                {meta.primaryAlert}
                              </span>
                            )}
                            {meta.plainMeta && (
                              <span className="text-[#9aa5b8] truncate min-w-0">
                                {meta.plainMeta}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-pressed={isPreviewed}
                      aria-label={`Simulasi What-If ${rec.pokemon.displayName}`}
                      onClick={() => onTogglePreviewSlug(isPreviewed ? null : rec.pokemon.slug)}
                      title="Simulasi What-If (Cek dampak skor, route, & sinergi sebelum pilih)"
                      className={`shrink-0 flex items-center gap-0.5 min-h-[34px] sm:min-h-0 px-2 sm:px-1 py-1 sm:py-0.5 rounded-[3px] text-[10px] sm:text-[9px] leading-none font-semibold border transition-colors ${
                        isPreviewed
                          ? 'bg-[#38bdf8]/15 border-[#38bdf8] text-[#38bdf8]'
                          : 'bg-[#10131a] border-[#5c6882] text-[#d4dce8] hover:text-[#f8fafc]'
                      }`}
                    >
                      <Eye className="w-3 h-3 sm:hidden" aria-hidden="true" />
                      Cek
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {previewComparison && (
            <div className="p-2.5 rounded bg-[#141821] border border-[#38bdf8]/60 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <PokemonAvatar slug={previewComparison.pokemon.slug} size="xs" />
                  <span className="font-bold text-[#f8fafc]">
                    Simulasi Pick: {previewComparison.pokemon.displayName}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-[3px] text-[10px] font-bold tabular-nums ${
                      previewComparison.delta >= 0
                        ? 'bg-[#4ade80]/15 text-[#4ade80]'
                        : 'bg-[#f5b951]/15 text-[#f5b951]'
                    }`}
                  >
                    Skor {previewComparison.baseScore} → {previewComparison.simScore} (
                    {previewComparison.delta >= 0 ? `+${previewComparison.delta}` : previewComparison.delta})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectPokemon(previewComparison.pokemon.slug)}
                    className="px-2.5 py-1 rounded-[3px] bg-[#6d3be8] hover:bg-[#7b4df0] text-[11px] font-semibold text-white"
                  >
                    Pilih Hero
                  </button>
                  <button
                    type="button"
                    aria-label="Tutup preview"
                    onClick={() => onTogglePreviewSlug(null)}
                    className="p-1 rounded-[3px] bg-[#10131a] border border-[#5c6882] text-[#9aa5b8] hover:text-[#f8fafc]"
                    title="Tutup preview"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#d4dce8]">
                <span>
                  <strong className="text-[#9aa5b8]">Top:</strong>{' '}
                  {previewComparison.routes['Upper Route']
                    .map((p) => p.displayName)
                    .join(', ') || '-'}
                </span>
                <span className="text-[#5c6882]">|</span>
                <span>
                  <strong className="text-[#9aa5b8]">Jungle:</strong>{' '}
                  {previewComparison.routes.Jungle.map((p) => p.displayName).join(', ') || '-'}
                </span>
                <span className="text-[#5c6882]">|</span>
                <span>
                  <strong className="text-[#9aa5b8]">Bot:</strong>{' '}
                  {previewComparison.routes['Lower Route']
                    .map((p) => p.displayName)
                    .join(', ') || '-'}
                </span>
              </div>

              {previewComparison.spikeLevel && previewComparison.expLoad && (
                <div className="text-[10px] text-[#d4dce8]">
                  <strong className="text-[#9aa5b8]">Spike:</strong> Lv {previewComparison.spikeLevel}{' '}
                  <span className="text-[#5c6882]">|</span>{' '}
                  <strong className="text-[#9aa5b8]">EXP Tim:</strong>{' '}
                  <span
                    className={
                      previewComparison.expLoad === 'Berat' ? 'text-[#f5b951] font-semibold' : 'text-[#d4dce8]'
                    }
                  >
                    {previewComparison.expLoad}
                  </span>
                </div>
              )}
              {doublePickPair && (
                <div className="text-[10px] text-[#b794ff]">
                  <strong>Kombo 2-Pick:</strong> {doublePickPair.first.displayName} +{' '}
                  {doublePickPair.second.displayName} ({doublePickPair.synergyReason})
                </div>
              )}
              {previewComparison.newSynergies.length > 0 && (
                <div className="text-[10px] text-[#4ade80]">
                  <strong>Kombo Baru:</strong>{' '}
                  {previewComparison.newSynergies.map((s) => s.reason).join(' · ')}
                </div>
              )}
              {previewComparison.reasons.length > 0 && (
                <div className="text-[10px] text-[#9aa5b8]">
                  {previewComparison.reasons.join(' · ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showHelper && helperMode === 'ban' && (
        <div className="mt-2 space-y-1.5">
          <div
            className={`min-h-[48px] py-2 sm:py-0 sm:h-[48px] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 px-2.5 rounded border text-xs overflow-hidden ${
              banStrategy.mode === 'first-pick-trim-splus' || banStrategy.mode === 'full-deny'
                ? 'bg-[#c82d42]/12 border-[#c82d42]/55'
                : banStrategy.mode === 'leave-two-open'
                ? 'bg-[#f5b951]/10 border-[#f5b951]/50'
                : banStrategy.mode === 'trade-splus'
                ? 'bg-[#e58632]/10 border-[#e58632]/50'
                : banStrategy.mode === 'first-pick-secure'
                ? 'bg-[#6d3be8]/10 border-[#6d3be8]/45'
                : 'bg-[#141821] border-[#1f2533]'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <div
                className="font-bold text-[#f8fafc] text-[11px] leading-tight sm:truncate"
                title={banStrategy.headline}
              >
                {banStrategy.headline}
              </div>
              <div
                className="text-[10px] text-[#d4dce8] leading-snug sm:leading-tight sm:truncate"
                title={banStrategy.detail}
              >
                {banStrategy.detail}
              </div>
            </div>
            {banStrategy.openSPlusSlugs.length > 0 && (
              <div className="shrink-0 flex items-center gap-1.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-[#f88996]">
                  S+
                </span>
                <div className="flex items-center gap-1">
                  {banStrategy.openSPlusSlugs.map((sSlug) => (
                    <span
                      key={sSlug}
                      title={POKEMON_BY_SLUG[sSlug]?.displayName || sSlug}
                      className="inline-flex rounded-[3px] border border-[#c82d42]/55 bg-[#10131a]"
                    >
                      <PokemonAvatar slug={sSlug} size="xs" />
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {banHelperRecs.length === 0 ? (
            <div className="min-h-[102px] sm:min-h-[156px] xl:min-h-[102px] flex items-center px-2.5 rounded bg-[#141821] border border-[#1f2533]">
              <p className="text-xs text-[#d4dce8]">
                Belum ada rekomendasi Ban tersedia. Atur Target Ban di Notes Tim LCQ atau isi Tier S+/S di menu <strong>Tier List</strong>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-1.5 sm:min-h-[156px] xl:min-h-[102px] content-start">
              {banHelperRecs.map((rec) => {
                const isTrimSPlus = rec.reasons.some((r) => r.includes('Wajib Ban 1 S+'));
                const metaParts: string[] = [];
                if (rec.tags.includes('choke-pool')) metaParts.push('Choke Pool');
                if (rec.tags.includes('target-ban')) metaParts.push('Target Lawan');
                if (!isTrimSPlus && rec.tags.includes('tier-meta')) metaParts.push('Prioritas Meta');
                return (
                  <button
                    key={rec.pokemon.slug}
                    type="button"
                    title={rec.reasons.join(' · ')}
                    onClick={() => onSelectPokemon(rec.pokemon.slug)}
                    className="min-h-[54px] sm:h-[48px] flex items-center gap-2 px-2 py-1.5 sm:py-1 rounded bg-[#141821] border border-[#c82d42]/40 hover:border-[#f88996] text-left overflow-hidden transition-colors"
                  >
                    <PokemonAvatar slug={rec.pokemon.slug} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-semibold text-[#f8fafc] leading-tight truncate">
                          {rec.pokemon.displayName}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[10px] font-semibold text-[#f88996] leading-none tabular-nums">
                            +{rec.score}
                          </span>
                          <span className="text-[9px] leading-none font-bold px-1 py-0.5 rounded-[3px] bg-[#c82d42] text-white">
                            BAN
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-nowrap overflow-hidden whitespace-nowrap mt-0.5 text-[9px] leading-tight">
                        {rec.customTier && (
                          <span
                            className={`shrink-0 px-1 rounded-[3px] font-bold ${TIER_META[rec.customTier].badgeBg}`}
                          >
                            {rec.customTier}
                          </span>
                        )}
                        {isTrimSPlus && (
                          <span className="shrink-0 font-bold text-[#f88996]">
                            Pangkas S+
                          </span>
                        )}
                        {metaParts.length > 0 && (
                          <span className="text-[#9aa5b8] truncate min-w-0">
                            {metaParts.join(' · ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {showHelper && showEnemyPredictions && (
        <div className="mt-2 pt-2 border-t border-[#1f2533] space-y-1.5">
          {fearlessScarcity?.active && fearlessScarcity.buckets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] pb-1.5 border-b border-[#1f2533]">
              <span className="font-semibold uppercase tracking-wider text-[#f5b951]">
                Scarcity Fearless (Set {activeSetIdx + 1}):
              </span>
              {fearlessScarcity.buckets.map((b) => (
                <span
                  key={b.key}
                  className="px-1.5 py-0.5 rounded-[3px] bg-[#141821] border border-[#f5b951]/45 text-[#d4dce8] tabular-nums"
                >
                  {b.label}: <strong className="text-[#f5b951]">{b.remaining}</strong>
                </span>
              ))}
            </div>
          )}
          {!opponentTeam ? (
            <p className="text-[11px] text-[#9aa5b8]">
              Pilih Tim LCQ lawan pada dropdown tim untuk melihat prediksi pool hero lawan yang tersisa.
            </p>
          ) : opponentPickCount >= 5 ? (
            <p className="text-[11px] text-[#9aa5b8]">
              Semua 5 slot pick {opponentTeam.name} sudah terisi.
            </p>
          ) : enemyPredictions.length === 0 ? (
            <p className="text-[11px] text-[#9aa5b8]">
              Belum ada kandidat tersisa di Notes Tim LCQ untuk {opponentTeam.name} (isi Priority Pick player atau pool sudah terkunci).
            </p>
          ) : (
            <>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#f2a866]">
                Prediksi Pool Lawan Tersisa ({opponentTeam.name})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {enemyPredictions.map((ep) => (
                  <div
                    key={`${ep.playerSlot}-${ep.ign}`}
                    className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#141821] border border-[#1f2533] text-[10px]"
                  >
                    <span className="font-semibold text-[#d4dce8]">
                      {ep.ign} <span className="text-[#9aa5b8]">({ep.role}):</span>
                    </span>
                    <div className="flex items-center gap-1">
                      {ep.candidates.slice(0, 3).map((c) => (
                        <button
                          key={c.slug}
                          type="button"
                          onClick={() => onSelectPokemon(c.slug)}
                          title={`${POKEMON_BY_SLUG[c.slug]?.displayName || c.slug} (${c.tier}): klik untuk pilih ke slot aktif`}
                          className="inline-flex items-center gap-1 pr-1.5 rounded-[3px] bg-[#10131a] hover:bg-[#1b212e] border border-[#5c6882] text-[#d4dce8]"
                        >
                          <PokemonAvatar slug={c.slug} size="xs" />
                          <span className="text-[10px]">
                            {POKEMON_BY_SLUG[c.slug]?.displayName || c.slug}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
