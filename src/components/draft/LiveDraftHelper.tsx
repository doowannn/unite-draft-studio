import { Eye, Lightbulb, X } from 'lucide-react';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import type { SynergyMatch } from '../../data/synergies';
import type { TeamSide } from '../../types/draft';
import type { PokemonData, RouteName } from '../../types/pokemon';
import type { RivalTeam } from '../../types/rival';
import { TIER_META } from '../../types/tierlist';
import type {
  BanStrategyGuidance,
  DraftPickPhaseInfo,
  EnemyRolePrediction,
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
  onSelectPokemon: (slug: string) => void;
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
  onSelectPokemon,
}: LiveDraftHelperProps) {
  return (
    <div className="rounded-xl border border-[#232836] bg-[#13161d] p-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleShowHelper}
          aria-expanded={showHelper}
          className="flex items-center gap-2 text-xs font-display font-bold text-slate-100"
        >
          <Lightbulb className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          Live Draft Helper
          <span className="text-[11px] text-slate-400 font-normal">
            {showHelper ? '(Sembunyikan)' : '(Tampilkan)'}
          </span>
        </button>

        {showHelper && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <div className="flex items-center rounded-lg bg-[#0c0e12] border border-[#252b3b] p-0.5">
              <button
                type="button"
                onClick={() => onSetHelperMode('pick')}
                className={`min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-md text-[11px] font-medium ${
                  helperMode === 'pick'
                    ? 'bg-[#232938] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Saran Pick
              </button>
              <button
                type="button"
                onClick={() => onSetHelperMode('ban')}
                className={`min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-md text-[11px] font-medium ${
                  helperMode === 'ban'
                    ? 'bg-red-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Saran Ban
              </button>
            </div>

            <button
              type="button"
              onClick={() => onSetHelperSide('left')}
              className={`min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-lg text-[11px] font-semibold ${
                helperSide === 'left'
                  ? 'bg-purple-600 text-white'
                  : 'bg-[#0c0e12] text-slate-300 border border-[#252b3b] hover:text-white'
              }`}
            >
              {leftTeamName}
            </button>
            <button
              type="button"
              onClick={() => onSetHelperSide('right')}
              className={`min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-lg text-[11px] font-semibold ${
                helperSide === 'right'
                  ? 'bg-orange-500 text-slate-950 font-bold'
                  : 'bg-[#0c0e12] text-slate-300 border border-[#252b3b] hover:text-white'
              }`}
            >
              {rightTeamName}
            </button>

            <button
              type="button"
              aria-pressed={showEnemyPredictions}
              onClick={onToggleEnemyPredictions}
              title="Tampilkan atau sembunyikan prediksi pool hero lawan tersisa dari Notes Tim LCQ"
              className={`flex items-center gap-1 min-h-[34px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 rounded-lg text-[11px] font-medium border transition ${
                showEnemyPredictions
                  ? 'bg-orange-500/20 border-orange-400 text-orange-200'
                  : 'bg-[#0c0e12] border-[#252b3b] text-slate-300 hover:text-white'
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
            className={`min-h-[48px] py-2 sm:py-0 sm:h-[48px] px-2.5 rounded-lg border text-xs flex items-center justify-between gap-2.5 overflow-hidden ${
              helperSide === 'left'
                ? 'bg-purple-950/25 border-purple-500/35'
                : 'bg-orange-950/25 border-orange-500/35'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 overflow-hidden sm:whitespace-nowrap">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-bold text-white text-[11px] leading-tight truncate">
                    Saran Pick: {helperSide === 'left' ? leftTeamName : rightTeamName}
                  </span>
                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-semibold text-slate-200 leading-none">
                    {helperPhaseInfo.phaseLabel}
                  </span>
                </div>
                {helperPhaseInfo.openSlots.length > 0 && (
                  <span className="shrink-0 text-[9px] text-slate-300 leading-none">
                    Slot:{' '}
                    <strong className="text-slate-100">
                      {helperPhaseInfo.openSlots.slice(0, 3).join(', ')}
                    </strong>
                  </span>
                )}
              </div>
              <div
                className="text-[10px] text-slate-300 leading-snug sm:leading-tight sm:truncate"
                title={pickAdviceText}
              >
                {pickAdviceText}
              </div>
            </div>
          </div>

          {helperRecs.length === 0 ? (
            <div className="min-h-[102px] sm:min-h-[156px] xl:min-h-[102px] flex items-center justify-center px-2 rounded-lg bg-[#0c0e12] border border-[#252b3b]">
              <p className="text-xs text-slate-300">
                Tidak ada hero tersedia untuk filter aktif.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-1.5 sm:min-h-[156px] xl:min-h-[102px] content-start">
              {helperRecs.map((rec) => {
                const isPreviewed = activePreviewSlug === rec.pokemon.slug;
                return (
                  <div
                    key={rec.pokemon.slug}
                    className={`min-h-[54px] sm:h-[48px] flex items-center gap-1.5 px-2 py-1.5 sm:py-1 rounded-lg bg-[#0c0e12] border transition overflow-hidden ${
                      isPreviewed
                        ? 'border-cyan-400 ring-1 ring-cyan-400/40'
                        : 'border-[#252b3b] hover:border-slate-500'
                    }`}
                  >
                    <button
                      type="button"
                      title={rec.reasons.join(' · ')}
                      onClick={() => onSelectPokemon(rec.pokemon.slug)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <PokemonAvatar slug={rec.pokemon.slug} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs sm:text-[11px] font-semibold text-white leading-tight truncate">
                            {rec.pokemon.displayName}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-400 leading-none shrink-0 tabular-nums">
                            +{rec.score}
                          </span>
                        </div>
                        {(Boolean(rec.customTier) ||
                          rec.tags.some((t) =>
                            [
                              'hard-counter',
                              'flex-3lane',
                              'blind-safe',
                              'synergy',
                              'my-pool',
                              'deny',
                              'counter',
                            ].includes(t)
                          )) && (
                          <div className="flex items-center gap-1 flex-nowrap overflow-hidden whitespace-nowrap mt-0.5">
                            {rec.customTier && (
                              <span
                                className={`shrink-0 text-[9px] px-1 rounded font-bold ${TIER_META[rec.customTier].badgeBg}`}
                              >
                                {rec.customTier}
                              </span>
                            )}
                            {rec.tags.includes('hard-counter') && (
                              <span className="shrink-0 text-[9px] px-1 rounded bg-rose-500/25 text-rose-200 font-bold">
                                Hard Counter
                              </span>
                            )}
                            {rec.tags.includes('flex-3lane') && (
                              <span className="shrink-0 text-[9px] px-1 rounded bg-indigo-500/25 text-indigo-200 font-semibold">
                                Flex 3 Lane
                              </span>
                            )}
                            {rec.tags.includes('blind-safe') && !rec.tags.includes('flex-3lane') && (
                              <span className="shrink-0 text-[9px] px-1 rounded bg-sky-500/20 text-sky-300 font-semibold">
                                Blind Safe
                              </span>
                            )}
                            {rec.tags.includes('synergy') && (
                              <span className="shrink-0 text-[9px] px-1 rounded bg-teal-500/20 text-teal-300 font-semibold">
                                Sinergi
                              </span>
                            )}
                            {rec.tags.includes('my-pool') && (
                              <span className="shrink-0 text-[9px] px-1 rounded bg-purple-500/20 text-purple-300 font-semibold">
                                Pool {helperActiveTeamTag}
                              </span>
                            )}
                            {rec.tags.includes('deny') && (
                              <span className="shrink-0 text-[9px] px-1 rounded bg-orange-500/20 text-orange-300 font-semibold">
                                Deny
                              </span>
                            )}
                            {rec.tags.includes('counter') && !rec.tags.includes('hard-counter') && (
                              <span className="shrink-0 text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                                Counter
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
                      className={`shrink-0 flex items-center gap-0.5 min-h-[34px] sm:min-h-0 px-2 sm:px-1.5 py-1 sm:py-0.5 rounded text-[10px] sm:text-[9px] leading-none font-semibold border ${
                        isPreviewed
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-[#13161d] border-[#3a4459] text-slate-300 hover:text-white'
                      }`}
                    >
                      <Eye className="w-3 h-3 sm:w-2.5 sm:h-2.5" aria-hidden="true" />
                      Cek
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {previewComparison && (
            <div className="p-2.5 rounded-lg bg-[#0c0e12] border border-cyan-500/45 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <PokemonAvatar slug={previewComparison.pokemon.slug} size="xs" />
                  <span className="font-bold text-white">
                    Simulasi Pick: {previewComparison.pokemon.displayName}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      previewComparison.delta >= 0
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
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
                    className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-[11px] font-bold text-white cursor-pointer"
                  >
                    Pilih Hero
                  </button>
                  <button
                    type="button"
                    onClick={() => onTogglePreviewSlug(null)}
                    className="p-1 rounded bg-[#13161d] text-slate-400 hover:text-white cursor-pointer"
                    title="Tutup preview"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-300">
                <span>
                  <strong className="text-slate-400">Top:</strong>{' '}
                  {previewComparison.routes['Upper Route']
                    .map((p) => p.displayName)
                    .join(', ') || '-'}
                </span>
                <span className="text-slate-600">|</span>
                <span>
                  <strong className="text-slate-400">Jungle:</strong>{' '}
                  {previewComparison.routes.Jungle.map((p) => p.displayName).join(', ') || '-'}
                </span>
                <span className="text-slate-600">|</span>
                <span>
                  <strong className="text-slate-400">Bot:</strong>{' '}
                  {previewComparison.routes['Lower Route']
                    .map((p) => p.displayName)
                    .join(', ') || '-'}
                </span>
              </div>

              {previewComparison.newSynergies.length > 0 && (
                <div className="text-[10px] text-teal-300">
                  <strong>Kombo Baru:</strong>{' '}
                  {previewComparison.newSynergies.map((s) => s.reason).join(' · ')}
                </div>
              )}
              {previewComparison.reasons.length > 0 && (
                <div className="text-[10px] text-slate-400">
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
            className={`min-h-[48px] py-2 sm:py-0 sm:h-[48px] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 px-2.5 rounded-lg border text-xs overflow-hidden ${
              banStrategy.mode === 'first-pick-trim-splus'
                ? 'bg-rose-950/35 border-rose-500/55'
                : banStrategy.mode === 'full-deny'
                ? 'bg-rose-950/25 border-rose-500/40'
                : banStrategy.mode === 'leave-two-open'
                ? 'bg-amber-950/40 border-amber-500/55'
                : banStrategy.mode === 'trade-splus'
                ? 'bg-orange-950/25 border-orange-500/40'
                : banStrategy.mode === 'first-pick-secure'
                ? 'bg-purple-950/25 border-purple-500/40'
                : 'bg-[#0c0e12] border-[#252b3b]'
            }`}
          >
            <div className="min-w-0 flex-1 space-y-0.5">
              <div
                className="font-bold text-white text-[11px] leading-tight sm:truncate"
                title={banStrategy.headline}
              >
                {banStrategy.headline}
              </div>
              <div
                className="text-[10px] text-slate-300 leading-snug sm:leading-tight sm:truncate"
                title={banStrategy.detail}
              >
                {banStrategy.detail}
              </div>
            </div>
            {banStrategy.openSPlusSlugs.length > 0 && (
              <div className="shrink-0 flex items-center gap-1.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-rose-300">
                  S+
                </span>
                <div className="flex items-center gap-1">
                  {banStrategy.openSPlusSlugs.map((sSlug) => (
                    <span
                      key={sSlug}
                      title={POKEMON_BY_SLUG[sSlug]?.displayName || sSlug}
                      className="inline-flex rounded-md border border-rose-500/40 bg-[#0c0e12]"
                    >
                      <PokemonAvatar slug={sSlug} size="xs" />
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {banHelperRecs.length === 0 ? (
            <div className="min-h-[102px] sm:min-h-[156px] xl:min-h-[102px] flex items-center px-2.5 rounded-lg bg-[#0c0e12] border border-[#252b3b]">
              <p className="text-xs text-slate-300">
                Belum ada rekomendasi Ban tersedia. Atur Target Ban di Notes Tim LCQ atau isi Tier S+/S di menu <strong>Tier List</strong>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-1.5 sm:min-h-[156px] xl:min-h-[102px] content-start">
              {banHelperRecs.map((rec) => {
                const isTrimSPlus = rec.reasons.some((r) => r.includes('Wajib Ban 1 S+'));
                return (
                  <button
                    key={rec.pokemon.slug}
                    type="button"
                    title={rec.reasons.join(' · ')}
                    onClick={() => onSelectPokemon(rec.pokemon.slug)}
                    className="min-h-[54px] sm:h-[48px] flex items-center gap-2 px-2 py-1.5 sm:py-1 rounded-lg bg-[#0c0e12] border border-red-500/35 hover:border-red-400 text-left overflow-hidden"
                  >
                    <PokemonAvatar slug={rec.pokemon.slug} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-semibold text-white leading-tight truncate">
                          {rec.pokemon.displayName}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[10px] font-semibold text-red-300 leading-none">
                            +{rec.score}
                          </span>
                          <span className="text-[9px] leading-none font-bold px-1 py-0.5 rounded bg-red-600/80 text-white">
                            BAN
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 flex-nowrap overflow-hidden whitespace-nowrap mt-0.5">
                        {rec.customTier && (
                          <span
                            className={`shrink-0 text-[9px] px-1 rounded font-bold ${TIER_META[rec.customTier].badgeBg}`}
                          >
                            {rec.customTier}
                          </span>
                        )}
                        {isTrimSPlus && (
                          <span className="shrink-0 text-[9px] px-1 rounded bg-rose-500/30 border border-rose-400/50 text-rose-100 font-bold">
                            Pangkas S+
                          </span>
                        )}
                        {rec.tags.includes('target-ban') && (
                          <span className="shrink-0 text-[9px] px-1 rounded bg-orange-500/20 text-orange-300 font-semibold">
                            Target Lawan
                          </span>
                        )}
                        {!isTrimSPlus && rec.tags.includes('tier-meta') && (
                          <span className="shrink-0 text-[9px] px-1 rounded bg-rose-500/20 text-rose-200 font-semibold">
                            Prioritas Meta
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
        <div className="mt-2 pt-2 border-t border-[#232836] space-y-1.5">
          {!opponentTeam ? (
            <p className="text-[11px] text-slate-400">
              Pilih Tim LCQ lawan pada dropdown tim untuk melihat prediksi pool hero lawan yang tersisa.
            </p>
          ) : opponentPickCount >= 5 ? (
            <p className="text-[11px] text-slate-400">
              Semua 5 slot pick {opponentTeam.name} sudah terisi.
            </p>
          ) : enemyPredictions.length === 0 ? (
            <p className="text-[11px] text-slate-400">
              Belum ada kandidat tersisa di Notes Tim LCQ untuk {opponentTeam.name} (isi Priority Pick player atau pool sudah terkunci).
            </p>
          ) : (
            <>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-orange-300">
                Prediksi Pool Lawan Tersisa ({opponentTeam.name})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {enemyPredictions.map((ep) => (
                  <div
                    key={`${ep.playerSlot}-${ep.ign}`}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#0c0e12] border border-[#232836] text-[10px]"
                  >
                    <span className="font-semibold text-slate-300">
                      {ep.ign} <span className="text-slate-500">({ep.role}):</span>
                    </span>
                    <div className="flex items-center gap-1">
                      {ep.candidates.slice(0, 3).map((c) => (
                        <button
                          key={c.slug}
                          type="button"
                          onClick={() => onSelectPokemon(c.slug)}
                          title={`${POKEMON_BY_SLUG[c.slug]?.displayName || c.slug} (${c.tier}): klik untuk pilih ke slot aktif`}
                          className="inline-flex items-center gap-1 pr-1.5 rounded bg-[#13161d] hover:bg-[#1e2433] border border-[#2a3142] text-slate-200 cursor-pointer"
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
