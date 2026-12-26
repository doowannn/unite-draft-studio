import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Crosshair, Pin, ShieldAlert } from 'lucide-react';
import { BIG_UNITE_SLUGS, UTILITY_SUPPORT_FLEX_SLUGS } from '../../data/synergies';
import type { PickSetup, TeamSide } from '../../types/draft';
import type { PokemonOverridesMap, PokemonRole } from '../../types/pokemon';
import {
  analyzeMatchupAgainst,
  computeWinConditions,
  getMatchupItemAudit,
  type TeamAnalysis,
} from '../../utils/analyzer';
import { RoleIcon } from '../BrandAssets';
import { PokemonAvatar } from '../PokemonAvatar';

const ROLES: PokemonRole[] = ['Attacker', 'All-Rounder', 'Defender', 'Speedster', 'Supporter'];

interface TeamDetailColumnProps {
  teamName: string;
  side: 'left' | 'right';
  analysis: TeamAnalysis;
  enemyAnalysis: TeamAnalysis;
  allySetupsBySlug?: Record<string, PickSetup | undefined>;
  enemySetupsBySlug?: Record<string, PickSetup | undefined>;
  pokemonOverrides?: PokemonOverridesMap | null;
  onCycleHeroRoute?: (side: TeamSide, slug: string) => void;
}

export function TeamDetailColumn({
  teamName,
  side,
  analysis,
  enemyAnalysis,
  allySetupsBySlug,
  enemySetupsBySlug,
  pokemonOverrides,
  onCycleHeroRoute,
}: TeamDetailColumnProps) {
  const [activeTraitKey, setActiveTraitKey] = useState<string | null>(null);
  const matchupInsights = analyzeMatchupAgainst(enemyAnalysis, {
    setupsBySlug: enemySetupsBySlug,
    overrides: pokemonOverrides,
  });
  const winConditions = computeWinConditions(analysis, enemyAnalysis, pokemonOverrides);
  const itemAudit = getMatchupItemAudit(analysis, enemyAnalysis, {
    allySetupsBySlug,
    enemySetupsBySlug,
    overrides: pokemonOverrides,
  });
  const headerColor = side === 'left' ? 'text-purple-400' : 'text-orange-400';
  const activeTrait = activeTraitKey
    ? analysis.traits.find((t) => t.key === activeTraitKey) || null
    : null;

  if (analysis.pokemon.length === 0) {
    return (
      <div className="p-6 rounded-xl border border-[#252b3b] bg-[#0c0e12] text-center text-xs text-slate-400">
        Belum ada pick untuk <strong className="text-slate-200">{teamName}</strong>.
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3.5 sm:p-4 rounded-xl border border-[#252b3b] bg-[#0c0e12]">
      <div className="flex items-center justify-between border-b border-[#252b3b] pb-2.5">
        <h3 className={`font-display font-bold text-base tracking-wide ${headerColor}`}>{teamName}</h3>
        <span className="text-xs text-slate-300 font-medium tabular-nums">
          Skor {analysis.overallScore}/100
        </span>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Rekomendasi Route
          </span>
          {onCycleHeroRoute && (
            <span className="text-[10px] text-slate-400">Ketuk hero untuk pin/ubah route</span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(['Upper Route', 'Jungle', 'Lower Route'] as const).map((route) => (
            <div key={route} className="p-2.5 rounded-lg bg-[#13161d] border border-[#252b3b]">
              <div className="text-[10px] font-semibold text-slate-400 mb-1.5">{route}</div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.routes[route].length > 0 ? (
                  analysis.routes[route].map((p) => {
                    const isPinned = Boolean(allySetupsBySlug?.[p.slug]?.routeOverride);
                    if (onCycleHeroRoute) {
                      return (
                        <button
                          key={p.slug}
                          type="button"
                          onClick={() => onCycleHeroRoute(side, p.slug)}
                          title={
                            isPinned
                              ? `Route di-pin ke ${route}: klik untuk ganti atau reset ke Auto`
                              : `Route otomatis (${route}): klik untuk pin atau ubah route`
                          }
                          className={`flex items-center gap-1 min-h-[32px] px-1.5 py-0.5 rounded-md border text-left transition ${
                            isPinned
                              ? 'bg-cyan-950/35 border-cyan-500/50 text-cyan-200'
                              : 'bg-[#0c0e12] border-[#3a4459] hover:border-slate-300 text-slate-100'
                          }`}
                        >
                          <PokemonAvatar slug={p.slug} size="xs" />
                          <span className="text-[11px] truncate max-w-[78px]">{p.displayName}</span>
                          {isPinned && (
                            <Pin className="w-2.5 h-2.5 text-cyan-400 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    }
                    return (
                      <div key={p.slug} className="flex items-center gap-1.5">
                        <PokemonAvatar slug={p.slug} size="xs" />
                        <span className="text-[11px] text-slate-200 truncate max-w-[78px]">
                          {p.displayName}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <span className="text-[11px] text-slate-400">-</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#1e2433]">
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Role</div>
          <div className="flex flex-wrap gap-1.5">
            {ROLES.map((role) => (
              <span
                key={role}
                className={`flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded border tabular-nums ${
                  analysis.roleCounts[role] > 0
                    ? 'bg-[#1a1f2b] border-[#3a4459] text-slate-100'
                    : 'bg-[#13161d] border-[#1e2330] text-slate-400 opacity-60'
                }`}
              >
                <RoleIcon role={role} className="w-3 h-3" />
                {analysis.roleCounts[role]}
              </span>
            ))}
          </div>
          {analysis.pokemon.some((p) => UTILITY_SUPPORT_FLEX_SLUGS.has(p.slug)) && (
            <div className="text-[10px] text-cyan-300">
              Suicune dihitung sebagai Utility Supp/Def (bukan Carry)
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Attack Style &amp; Damage
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 tabular-nums">
            <span>
              Melee <strong className="text-white">{analysis.meleeCount}</strong>
            </span>
            <span>
              Ranged <strong className="text-white">{analysis.rangedCount}</strong>
            </span>
            <span className="text-slate-500">|</span>
            <span>
              Phys <strong className="text-white">{analysis.physicalCount}</strong>
            </span>
            <span>
              Sp.Atk <strong className="text-white">{analysis.specialCount}</strong>
            </span>
          </div>
          {(() => {
            const bigUnites = analysis.pokemon.filter((p) => BIG_UNITE_SLUGS.has(p.slug));
            const isLow = analysis.pokemon.length >= 4 && bigUnites.length === 0;
            const isStrong = bigUnites.length >= 3;
            return (
              <div
                className={`text-[10px] flex items-center gap-1.5 ${
                  isStrong ? 'text-purple-300' : isLow ? 'text-amber-300' : 'text-slate-300'
                }`}
                title={
                  bigUnites.length > 0
                    ? `Big Unite: ${bigUnites.map((p) => p.displayName).join(', ')}`
                    : 'Belum ada hero Big Unite'
                }
              >
                <span className="tabular-nums">
                  Big Unite: <strong className="text-white">{bigUnites.length}</strong>/5
                </span>
                {bigUnites.length > 0 && (
                  <span className="truncate text-slate-400">
                    ({bigUnites.map((p) => p.displayName).join(', ')})
                  </span>
                )}
              </div>
            );
          })()}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#1e2433]">
        <div className="space-y-2.5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-1.5">
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" /> Win Condition
            </div>
            {winConditions.length > 0 ? (
              <div className="space-y-1.5">
                {winConditions.map((wc) => (
                  <div
                    key={wc.key}
                    className="p-2.5 rounded-lg bg-[#13161d] border border-emerald-500/30 space-y-0.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-emerald-300">{wc.title}</span>
                      {wc.isMatchupEdge && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[9px] font-bold text-emerald-200">
                          Unggul Matchup
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">{wc.plan}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">Tambahkan pick untuk melihat Win Condition.</p>
            )}
          </div>

          <div className="pt-2 border-t border-[#1e2433]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200 mb-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> Kelebihan
              Ringkas
            </div>
            {analysis.strengths.length > 0 ? (
              <ul className="space-y-0.5 text-[11px] text-slate-300 list-disc list-inside">
                {analysis.strengths.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-slate-400">-</p>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 mb-2">
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> Area Perbaikan &amp; Penjelasan
          </div>
          {analysis.weaknesses.length > 0 ? (
            <div className="space-y-2">
              {analysis.weaknesses.map((w, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-[#13161d] border border-amber-500/30 space-y-1"
                >
                  <div className="text-xs font-bold text-amber-300">{w.title}</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{w.explanation}</p>
                  <p className="text-[11px] text-emerald-300 leading-relaxed">
                    <span className="font-semibold text-emerald-400">Saran: </span>
                    {w.suggestion}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-emerald-400">
              Tidak ada kelemahan mayor. Komposisi sudah seimbang untuk fase lane maupun Rayquaza.
            </p>
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-[#1e2433] space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            {analysis.traits.length} Trait Tim
          </span>
          <span className="text-[10px] text-slate-400">Ketuk trait untuk detail</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {analysis.traits.map((t) => {
            const isSelected = activeTraitKey === t.key;
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveTraitKey(isSelected ? null : t.key)}
                title={t.desc}
                className={`min-h-[30px] text-[11px] px-2 py-0.5 rounded border flex items-center gap-1.5 transition ${
                  isSelected
                    ? 'bg-purple-600/25 border-purple-400 text-white'
                    : t.count > 0
                    ? 'bg-[#1a1f2b] border-[#3a4459] text-slate-200 hover:border-slate-300'
                    : 'bg-[#13161d] border-[#1e2330] text-slate-400 opacity-70 hover:opacity-100'
                }`}
              >
                <span>{t.label}</span>
                <span className="font-bold tabular-nums">{t.count}</span>
                {t.strongCount > 0 && (
                  <span className="text-[9px] text-emerald-400 font-semibold tabular-nums">
                    Strong {t.strongCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {activeTrait && (
          <div className="px-2.5 py-2 rounded-lg bg-[#13161d] border border-purple-500/35 text-[11px] text-slate-200">
            <strong className="text-purple-300">{activeTrait.label}:</strong> {activeTrait.desc}
          </div>
        )}
      </div>

      {analysis.activeSynergies.length > 0 && (
        <div className="pt-3 border-t border-[#1e2433] space-y-1.5">
          <div className="text-xs font-semibold text-teal-300">
            Sinergi &amp; Kombo Aktif ({analysis.activeSynergies.length})
          </div>
          <div className="space-y-1.5">
            {analysis.activeSynergies.map((syn, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs text-slate-200">
                <div className="flex items-center gap-1 shrink-0">
                  <PokemonAvatar slug={syn.fromSlug} size="xs" />
                  <span className="text-slate-400">+</span>
                  <PokemonAvatar slug={syn.toSlug} size="xs" />
                </div>
                <span className="text-[11px] text-slate-300">{syn.reason}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {enemyAnalysis.pokemon.length > 0 && (
        <div className="pt-3 border-t border-[#1e2433] space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <ShieldAlert className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" /> Catatan Matchup vs
            Lawan
          </div>
          <div className="space-y-1.5">
            {matchupInsights.map((ins, idx) => (
              <div key={idx} className="text-xs">
                <div className="font-semibold text-slate-100">{ins.title}</div>
                <div className="text-slate-300">{ins.detail}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {itemAudit.length > 0 && (
        <div className="pt-3 border-t border-[#1e2433] space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            Audit &amp; Rekomendasi Item Matchup
          </div>
          <div className="space-y-1.5">
            {itemAudit.map((it, idx) => {
              const status = it.status || 'missing';
              const badge =
                status === 'equipped'
                  ? {
                      label: 'Terpasang',
                      cls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35',
                    }
                  : status === 'conflict'
                  ? {
                      label: 'Konflik',
                      cls: 'bg-amber-500/25 text-amber-200 border border-amber-500/40',
                    }
                  : it.severity === 'must'
                  ? { label: 'Wajib', cls: 'bg-rose-500/25 text-rose-200' }
                  : { label: 'Saran', cls: 'bg-cyan-500/20 text-cyan-200' };

              return (
                <div
                  key={idx}
                  className={`text-xs flex items-start gap-1.5 p-2 rounded-lg border ${
                    status === 'equipped'
                      ? 'bg-emerald-950/15 border-emerald-500/25'
                      : status === 'conflict'
                      ? 'bg-amber-950/20 border-amber-500/35'
                      : 'bg-[#13161d] border-[#252b3b]'
                  }`}
                >
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 mt-0.5 ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                  <div className="min-w-0">
                    <span className="font-semibold text-white">{it.item}</span>
                    {it.equippedOn && it.equippedOn.length > 0 && (
                      <span
                        className={`ml-1 text-[11px] font-medium ${
                          status === 'conflict' ? 'text-amber-300' : 'text-emerald-300'
                        }`}
                      >
                        ({it.equippedOn.join(', ')})
                      </span>
                    )}
                    <span className="text-slate-300">: {it.reason}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="pt-3 border-t border-[#1e2433]">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
          Per Pokemon
        </div>
        <div className="space-y-1.5">
          {analysis.pokemon.map((p) => {
            const setup = allySetupsBySlug?.[p.slug];
            const movesText = [setup?.move1, setup?.move2].filter(Boolean).join(' · ');
            const itemsText = [...(setup?.heldItems || []).filter(Boolean), setup?.battleItem]
              .filter(Boolean)
              .join(' · ');
            return (
              <div
                key={p.slug}
                className="flex items-center gap-2.5 p-2 rounded-lg bg-[#13161d] border border-[#252b3b]"
              >
                <PokemonAvatar slug={p.slug} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-white">{p.displayName}</span>
                    <RoleIcon role={p.role} className="w-3 h-3" />
                    <span className="text-[10px] text-slate-300">
                      {p.range} · {p.damageType} · {p.routes.join('/')}
                    </span>
                  </div>
                  {(movesText || itemsText) && (
                    <div className="text-[10px] text-slate-300 mt-0.5 truncate">
                      {movesText}
                      {movesText && itemsText ? ' | ' : ''}
                      <span className="text-slate-400">{itemsText}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1 mt-1">
                    {p.traits.slice(0, 5).map((tr) => (
                      <span
                        key={tr}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[#0c0e12] text-slate-300"
                      >
                        {tr}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
