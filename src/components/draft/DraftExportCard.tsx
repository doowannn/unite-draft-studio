import type { RefObject } from 'react';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import type { DraftMode, DraftSet } from '../../types/draft';
import type { PokemonOverridesMap, RouteName } from '../../types/pokemon';
import { computeWinConditions, type TeamAnalysis } from '../../utils/analyzer';
import { PokemonAvatar } from '../PokemonAvatar';

interface DraftExportCardProps {
  exportCardRef: RefObject<HTMLDivElement | null>;
  draftName: string;
  activeSet: DraftSet;
  mode: DraftMode;
  leftTeamName: string;
  rightTeamName: string;
  leftAnalysis: TeamAnalysis;
  rightAnalysis: TeamAnalysis;
  leftAssignedRoutes: Record<string, RouteName>;
  rightAssignedRoutes: Record<string, RouteName>;
  pokemonOverrides: PokemonOverridesMap;
}

export function DraftExportCard({
  exportCardRef,
  draftName,
  activeSet,
  mode,
  leftTeamName,
  rightTeamName,
  leftAnalysis,
  rightAnalysis,
  leftAssignedRoutes,
  rightAssignedRoutes,
  pokemonOverrides,
}: DraftExportCardProps) {
  return (
    <div
      aria-hidden="true"
      className="fixed -left-[9999px] top-0 pointer-events-none select-none"
    >
      <div
        ref={exportCardRef}
        className="w-[1080px] p-6 bg-[#0c0e12] text-slate-100 space-y-5 font-sans"
      >
        <div className="flex items-center justify-between border-b border-[#232836] pb-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-purple-400">
              Singkong Keju · LCQ Draft Studio
            </div>
            <div className="text-xl font-display font-bold text-white">
              {draftName}: {activeSet.name} ({mode === 'fearless' ? 'All-Star Fearless' : 'Normal'})
            </div>
          </div>
          <div className="text-right text-xs text-slate-400">
            {leftTeamName} ({leftAnalysis.overallScore}/100) vs {rightTeamName} ({rightAnalysis.overallScore}/100)
          </div>
        </div>

        <div className="grid grid-cols-2 gap-5">
          {(['left', 'right'] as const).map((side) => {
            const isLeft = side === 'left';
            const tName = isLeft ? leftTeamName : rightTeamName;
            const tBans = isLeft ? activeSet.leftBans : activeSet.rightBans;
            const tPicks = isLeft ? activeSet.leftPicks : activeSet.rightPicks;
            const tAnalysis = isLeft ? leftAnalysis : rightAnalysis;
            const eAnalysis = isLeft ? rightAnalysis : leftAnalysis;
            const routeMap = isLeft ? leftAssignedRoutes : rightAssignedRoutes;
            const winCons = computeWinConditions(tAnalysis, eAnalysis, pokemonOverrides);
            return (
              <div
                key={`exp-${side}`}
                className={`rounded-xl border bg-[#13161d] overflow-hidden ${
                  isLeft ? 'border-purple-500/50' : 'border-orange-500/50'
                }`}
              >
                <div className={`h-1.5 ${isLeft ? 'bg-purple-500' : 'bg-orange-500'}`} />
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isLeft ? 'text-purple-400' : 'text-orange-400'
                        }`}
                      >
                        {isLeft ? 'Tim Ungu · First Pick' : 'Tim Oren · Second Pick'}
                      </div>
                      <div className="text-lg font-display font-bold text-white">{tName}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-display font-bold text-white">
                        {tAnalysis.overallScore}
                        <span className="text-xs text-slate-500">/100</span>
                      </div>
                      <div className="text-[10px] text-slate-400">{tAnalysis.ratingLabel}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase text-slate-400 w-10">Bans</span>
                    <div className="flex items-center gap-2">
                      {tBans.map((slug, idx) => (
                        <div
                          key={`exp-ban-${side}-${idx}`}
                          className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#0c0e12] border border-[#232836]"
                        >
                          {slug ? (
                            <>
                              <PokemonAvatar slug={slug} size="xs" eager className="grayscale-[30%]" />
                              <span className="text-[11px] text-slate-300">
                                {POKEMON_BY_SLUG[slug]?.displayName}
                              </span>
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-600">-</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {tPicks.map((slug, idx) => {
                      const setup = activeSet.setups[`${side}-${idx}`];
                      const p = slug ? POKEMON_BY_SLUG[slug] : null;
                      const assignedRoute = slug
                        ? setup?.routeOverride || routeMap[slug]
                        : undefined;
                      const heldText = (setup?.heldItems || []).filter(Boolean).join(', ');
                      const itemSummary = [heldText, setup?.battleItem]
                        .filter(Boolean)
                        .join(' · ');
                      return (
                        <div
                          key={`exp-pick-${side}-${idx}`}
                          className="flex items-center gap-3 p-2 rounded-lg bg-[#0c0e12] border border-[#232836]"
                        >
                          {slug && p ? (
                            <>
                              <PokemonAvatar slug={slug} size="md" eager />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-sm font-bold text-white">
                                    {p.displayName}
                                  </span>
                                  {assignedRoute && (
                                    <span className="px-1.5 py-0.5 rounded bg-[#1a1f2b] text-[10px] font-bold text-cyan-300">
                                      {assignedRoute}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-300">
                                  {[setup?.move1 || p.moves.slot1[0], setup?.move2 || p.moves.slot2[0]]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </div>
                                {itemSummary && (
                                  <div className="text-[10px] text-slate-400 truncate">
                                    {itemSummary}
                                  </div>
                                )}
                              </div>
                              <span className="text-[10px] font-semibold text-slate-400">
                                {p.role}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-slate-600 py-2">Pick {idx + 1} kosong</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {winCons.length > 0 && (
                    <div className="pt-2 border-t border-[#232836] space-y-1">
                      <div className="text-[10px] font-bold uppercase text-emerald-400">
                        Win Condition
                      </div>
                      {winCons.map((wc) => (
                        <div key={wc.key} className="text-[11px] text-slate-300">
                          <strong className="text-emerald-300">{wc.title}:</strong> {wc.plan}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
