import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Copy,
  Crosshair,
  Pin,
  ShieldAlert,
  Swords,
} from 'lucide-react';
import { BIG_UNITE_SLUGS, UTILITY_SUPPORT_FLEX_SLUGS } from '../data/synergies';
import type { PickSetup, TeamSide } from '../types/draft';
import type { PokemonOverridesMap, PokemonRole, PokemonStats } from '../types/pokemon';
import {
  analyzeLaneMatchups,
  analyzeMatchupAgainst,
  computeWinConditions,
  getMatchupItemAudit,
  type ScoreBreakdown,
  type TeamAnalysis,
} from '../utils/analyzer';
import { RoleIcon } from './BrandAssets';
import { PokemonAvatar } from './PokemonAvatar';

interface DraftAnalysisPanelProps {
  leftTeamName: string;
  rightTeamName: string;
  leftAnalysis: TeamAnalysis;
  rightAnalysis: TeamAnalysis;
  leftSetupsBySlug?: Record<string, PickSetup | undefined>;
  rightSetupsBySlug?: Record<string, PickSetup | undefined>;
  pokemonOverrides?: PokemonOverridesMap | null;
  isComplete: boolean;
  onCopySummary: () => void;
  onCycleHeroRoute?: (side: TeamSide, slug: string) => void;
}

const STAT_META: { key: keyof PokemonStats; label: string }[] = [
  { key: 'attack', label: 'Attack Power' },
  { key: 'durability', label: 'Durability' },
  { key: 'cc', label: 'CC (Hindrance)' },
  { key: 'mobility', label: 'Mobility' },
  { key: 'objectives', label: 'Objectives' },
  { key: 'teamfight', label: 'Teamfight' },
];

const ROLES: PokemonRole[] = ['Attacker', 'All-Rounder', 'Defender', 'Speedster', 'Supporter'];

function ScoreGauge({
  score,
  breakdown,
  label,
  teamName,
  side,
  count,
}: {
  score: number;
  breakdown: ScoreBreakdown;
  label: string;
  teamName: string;
  side: 'left' | 'right';
  count: number;
}) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const stroke = side === 'left' ? '#a855f7' : '#f97316';

  return (
    <div className="flex items-center gap-4 p-4 rounded-xl border border-[#232836] bg-[#0c0e12]">
      <div className="relative w-18 h-18 shrink-0">
        <svg className="w-18 h-18 -rotate-90" viewBox="0 0 76 76">
          <circle
            cx="38"
            cy="38"
            r={radius}
            stroke="#232836"
            strokeWidth="6"
            fill="none"
          />
          <circle
            cx="38"
            cy="38"
            r={radius}
            stroke={stroke}
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-display font-bold text-white tabular-nums">{score}</span>
          <span className="text-[10px] text-slate-400">/100</span>
        </div>
      </div>

      <div className="min-w-0">
        <div
          className={`text-[11px] font-bold uppercase tracking-wider ${
            side === 'left' ? 'text-purple-400' : 'text-orange-400'
          }`}
        >
          {side === 'left' ? 'Tim Ungu · First Pick' : 'Tim Oren · Second Pick'}
        </div>
        <div className="text-base font-display font-bold text-white truncate">{teamName}</div>
        <div className="text-xs text-slate-400 mt-0.5">
          {label} · {count}/5 Pick
        </div>
        {count > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5 text-[10px]">
            <span className="px-1.5 py-0.5 rounded bg-[#13161d] border border-[#232836] text-slate-300">
              Meta <strong className="text-white">{breakdown.meta}</strong>/40
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#13161d] border border-[#232836] text-slate-300">
              Comp <strong className="text-white">{breakdown.comp}</strong>/30
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#13161d] border border-[#232836] text-slate-300">
              Stat <strong className="text-white">{breakdown.stats}</strong>/20
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#13161d] border border-[#232836] text-slate-300">
              Sinergi <strong className="text-white">{breakdown.synergy}</strong>/10
            </span>
            {breakdown.penalty > 0 && (
              <span
                title="Penalti komposisi (over-stacking role atau ketimpangan lane)"
                className="px-1.5 py-0.5 rounded bg-rose-950/35 border border-rose-500/40 text-rose-300 font-semibold"
              >
                Penalti <strong className="text-rose-200">-{breakdown.penalty}</strong>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TeamDetailColumn({
  teamName,
  side,
  analysis,
  enemyAnalysis,
  allySetupsBySlug,
  enemySetupsBySlug,
  pokemonOverrides,
  onCycleHeroRoute,
}: {
  teamName: string;
  side: 'left' | 'right';
  analysis: TeamAnalysis;
  enemyAnalysis: TeamAnalysis;
  allySetupsBySlug?: Record<string, PickSetup | undefined>;
  enemySetupsBySlug?: Record<string, PickSetup | undefined>;
  pokemonOverrides?: PokemonOverridesMap | null;
  onCycleHeroRoute?: (side: TeamSide, slug: string) => void;
}) {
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
        <span className="text-xs text-slate-300 font-medium tabular-nums">Skor {analysis.overallScore}/100</span>
      </div>

      {/* Routes (Interactive Route Override) */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Rekomendasi Route
          </span>
          {onCycleHeroRoute && (
            <span className="text-[10px] text-slate-400">
              Ketuk hero untuk pin/ubah route
            </span>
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
                          {isPinned && <Pin className="w-2.5 h-2.5 text-cyan-400 shrink-0" aria-hidden="true" />}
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

      {/* Roles + Style (flattened with dividers, no redundant outer cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#1e2433]">
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Role
          </div>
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
                  isStrong
                    ? 'text-purple-300'
                    : isLow
                    ? 'text-amber-300'
                    : 'text-slate-300'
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

      {/* Win Condition & Concise Strengths vs Weaknesses (flattened sections) */}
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
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> Kelebihan Ringkas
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

      {/* Traits (tappable on touchscreens to reveal description) */}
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

      {/* Active Synergies & Combos */}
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

      {/* Matchup Insights */}
      {enemyAnalysis.pokemon.length > 0 && (
        <div className="pt-3 border-t border-[#1e2433] space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
            <ShieldAlert className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" /> Catatan Matchup vs Lawan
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

      {/* Setup-Aware Matchup Item Audit */}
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
                  ? { label: 'Terpasang', cls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35' }
                  : status === 'conflict'
                  ? { label: 'Konflik', cls: 'bg-amber-500/25 text-amber-200 border border-amber-500/40' }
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

      {/* Breakdown by Pokemon */}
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

export function DraftAnalysisPanel({
  leftTeamName,
  rightTeamName,
  leftAnalysis,
  rightAnalysis,
  leftSetupsBySlug,
  rightSetupsBySlug,
  pokemonOverrides,
  isComplete,
  onCopySummary,
  onCycleHeroRoute,
}: DraftAnalysisPanelProps) {
  const [mobileDetailSide, setMobileDetailSide] = useState<TeamSide>('left');
  const laneMatchups =
    leftAnalysis.pokemon.length > 0 && rightAnalysis.pokemon.length > 0
      ? analyzeLaneMatchups(leftAnalysis, rightAnalysis, {
          leftSetupsBySlug,
          rightSetupsBySlug,
          overrides: pokemonOverrides,
        })
      : [];

  return (
    <section
      id="draft-analysis-section"
      className="mt-5 rounded-xl border border-[#252b3b] bg-[#13161d] p-3.5 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-slate-300 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-white">
              Analisis Draft: {leftTeamName} vs {rightTeamName}
            </h2>
            <p className="text-xs text-slate-400">
              {isComplete
                ? 'Draft selesai. Perbandingan skor, 6 metrik, head-to-head lane, 14 trait, win condition, dan audit item.'
                : 'Analisis live terupdate otomatis setiap pick.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCopySummary}
          className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1a1f2b] hover:bg-[#232938] text-xs font-medium text-slate-100 border border-[#3a4459]"
        >
          <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Salin Ringkasan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <ScoreGauge
          score={leftAnalysis.overallScore}
          breakdown={leftAnalysis.scoreBreakdown}
          label={leftAnalysis.ratingLabel}
          teamName={leftTeamName}
          side="left"
          count={leftAnalysis.pokemon.length}
        />
        <ScoreGauge
          score={rightAnalysis.overallScore}
          breakdown={rightAnalysis.scoreBreakdown}
          label={rightAnalysis.ratingLabel}
          teamName={rightTeamName}
          side="right"
          count={rightAnalysis.pokemon.length}
        />
      </div>

      {/* 6 Stat Comparison */}
      <div className="p-4 rounded-xl bg-[#0c0e12] border border-[#232836] mb-4">
        <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
          <span className="text-purple-400">{leftTeamName}</span>
          <span>6 Metrik Utama</span>
          <span className="text-orange-400">{rightTeamName}</span>
        </div>

        <div className="space-y-3 sm:space-y-2.5">
          {STAT_META.map(({ key, label }) => {
            const lv = leftAnalysis.stats[key];
            const rv = rightAnalysis.stats[key];
            return (
              <div key={key}>
                {/* Mobile stacked metric bar */}
                <div className="sm:hidden space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-semibold tabular-nums ${
                        lv >= rv && lv > 0 ? 'text-purple-300' : 'text-slate-400'
                      }`}
                    >
                      {lv}
                    </span>
                    <span className="text-slate-200 font-medium">{label}</span>
                    <span
                      className={`font-semibold tabular-nums ${
                        rv >= lv && rv > 0 ? 'text-orange-300' : 'text-slate-400'
                      }`}
                    >
                      {rv}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="h-2 rounded-full bg-[#1a1f2b] overflow-hidden flex justify-end">
                      <div
                        className="h-full bg-purple-500 rounded-full transition-all duration-300"
                        style={{ width: `${lv}%` }}
                      />
                    </div>
                    <div className="h-2 rounded-full bg-[#1a1f2b] overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full transition-all duration-300"
                        style={{ width: `${rv}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Desktop horizontal tug-of-war */}
                <div className="hidden sm:grid sm:grid-cols-[minmax(0,1fr)_150px_minmax(0,1fr)] items-center gap-3">
                  <div className="flex items-center gap-2 justify-end">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        lv >= rv && lv > 0 ? 'text-purple-300' : 'text-slate-400'
                      }`}
                    >
                      {lv}
                    </span>
                    <div className="w-full h-2 rounded-full bg-[#1a1f2b] overflow-hidden flex justify-end">
                      <div
                        className="h-full bg-purple-500 rounded-full transition-all duration-300"
                        style={{ width: `${lv}%` }}
                      />
                    </div>
                  </div>

                  <div className="text-center text-xs text-slate-300 truncate">{label}</div>

                  <div className="flex items-center gap-2">
                    <div className="w-full h-2 rounded-full bg-[#1a1f2b] overflow-hidden">
                      <div
                        className="h-full bg-orange-500 rounded-full transition-all duration-300"
                        style={{ width: `${rv}%` }}
                      />
                    </div>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        rv >= lv && rv > 0 ? 'text-orange-300' : 'text-slate-400'
                      }`}
                    >
                      {rv}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Head-to-Head Lane & Jungle Matchup Matrix (P1.3) */}
      {laneMatchups.length > 0 && (
        <div className="p-4 rounded-xl bg-[#0c0e12] border border-[#232836] mb-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-white uppercase tracking-wider">
              <Swords className="w-3.5 h-3.5 text-slate-300" />
              Head-to-Head Matchup Lane &amp; Jungle
            </div>
            <span className="text-[10px] text-slate-500">
              Upper 2v2 · Jungle 1v1 · Lower 2v2
            </span>
          </div>

          <div className="space-y-2">
            {laneMatchups.map((lm) => {
              const routeShort =
                lm.route === 'Upper Route'
                  ? 'Upper Route (Top)'
                  : lm.route === 'Jungle'
                  ? 'Jungle (Central)'
                  : 'Lower Route (Bot)';
              const advBadge =
                lm.advantage === 'left'
                  ? {
                      text: `Unggul ${leftTeamName}`,
                      cls: 'bg-purple-500/20 text-purple-200 border-purple-500/40',
                    }
                  : lm.advantage === 'right'
                  ? {
                      text: `Unggul ${rightTeamName}`,
                      cls: 'bg-orange-500/20 text-orange-200 border-orange-500/40',
                    }
                  : {
                      text: 'Matchup Seimbang',
                      cls: 'bg-[#1a1f2b] text-slate-300 border-[#2d3548]',
                    };

              return (
                <div
                  key={lm.route}
                  className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px_minmax(0,1fr)] gap-2.5 items-center p-2.5 rounded-lg bg-[#13161d] border border-[#232836]"
                >
                  {/* Left Side Heroes */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {lm.leftHeroes.length > 0 ? (
                      lm.leftHeroes.map((p) => {
                        const pinned = Boolean(leftSetupsBySlug?.[p.slug]?.routeOverride);
                        return (
                          <button
                            key={`lh-${p.slug}`}
                            type="button"
                            onClick={() => onCycleHeroRoute?.('left', p.slug)}
                            title={
                              onCycleHeroRoute
                                ? 'Klik untuk pin/ubah route hero ini'
                                : p.displayName
                            }
                            className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs ${
                              pinned
                                ? 'bg-cyan-950/30 border-cyan-500/45 text-cyan-100'
                                : 'bg-[#0c0e12] border-purple-500/30 text-slate-100'
                            } ${onCycleHeroRoute ? 'cursor-pointer hover:border-purple-400' : ''}`}
                          >
                            <PokemonAvatar slug={p.slug} size="xs" />
                            <span className="font-medium">{p.displayName}</span>
                            {pinned && <Pin className="w-2.5 h-2.5 text-cyan-400" />}
                          </button>
                        );
                      })
                    ) : (
                      <span className="text-[11px] text-slate-600">Belum terisi</span>
                    )}
                  </div>

                  {/* Center Verdict */}
                  <div className="text-left lg:text-center space-y-1 px-1">
                    <div className="flex flex-wrap lg:justify-center items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {routeShort}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${advBadge.cls}`}
                      >
                        {advBadge.text}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-200">{lm.edgeLabel}</div>
                    <div className="text-[10px] text-slate-400 leading-snug">{lm.detail}</div>
                  </div>

                  {/* Right Side Heroes */}
                  <div className="flex flex-wrap items-center lg:justify-end gap-1.5">
                    {lm.rightHeroes.length > 0 ? (
                      lm.rightHeroes.map((p) => {
                        const pinned = Boolean(rightSetupsBySlug?.[p.slug]?.routeOverride);
                        return (
                          <button
                            key={`rh-${p.slug}`}
                            type="button"
                            onClick={() => onCycleHeroRoute?.('right', p.slug)}
                            title={
                              onCycleHeroRoute
                                ? 'Klik untuk pin/ubah route hero ini'
                                : p.displayName
                            }
                            className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs ${
                              pinned
                                ? 'bg-cyan-950/30 border-cyan-500/45 text-cyan-100'
                                : 'bg-[#0c0e12] border-orange-500/30 text-slate-100'
                            } ${onCycleHeroRoute ? 'cursor-pointer hover:border-orange-400' : ''}`}
                          >
                            <PokemonAvatar slug={p.slug} size="xs" />
                            <span className="font-medium">{p.displayName}</span>
                            {pinned && <Pin className="w-2.5 h-2.5 text-cyan-400" />}
                          </button>
                        );
                      })
                    ) : (
                      <span className="text-[11px] text-slate-400">Belum terisi</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile & Tablet Team Detail Switcher (< xl) */}
      <div
        role="tablist"
        aria-label="Pilih detail analisis tim"
        className="xl:hidden grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0c0e12] border border-[#252b3b] mb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileDetailSide === 'left'}
          onClick={() => setMobileDetailSide('left')}
          className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-semibold transition truncate ${
            mobileDetailSide === 'left'
              ? 'bg-purple-600 text-white'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          {leftTeamName} ({leftAnalysis.overallScore})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileDetailSide === 'right'}
          onClick={() => setMobileDetailSide('right')}
          className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-semibold transition truncate ${
            mobileDetailSide === 'right'
              ? 'bg-orange-500 text-slate-950 font-bold'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          {rightTeamName} ({rightAnalysis.overallScore})
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className={`min-w-0 ${mobileDetailSide === 'left' ? 'block' : 'hidden xl:block'}`}>
          <TeamDetailColumn
            teamName={leftTeamName}
            side="left"
            analysis={leftAnalysis}
            enemyAnalysis={rightAnalysis}
            allySetupsBySlug={leftSetupsBySlug}
            enemySetupsBySlug={rightSetupsBySlug}
            pokemonOverrides={pokemonOverrides}
            onCycleHeroRoute={onCycleHeroRoute}
          />
        </div>
        <div className={`min-w-0 ${mobileDetailSide === 'right' ? 'block' : 'hidden xl:block'}`}>
          <TeamDetailColumn
            teamName={rightTeamName}
            side="right"
            analysis={rightAnalysis}
            enemyAnalysis={leftAnalysis}
            allySetupsBySlug={rightSetupsBySlug}
            enemySetupsBySlug={leftSetupsBySlug}
            pokemonOverrides={pokemonOverrides}
            onCycleHeroRoute={onCycleHeroRoute}
          />
        </div>
      </div>
    </section>
  );
}
