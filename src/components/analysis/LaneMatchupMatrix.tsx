import { Pin, Swords } from 'lucide-react';
import type { PickSetup, TeamSide } from '../../types/draft';
import type { LaneMatchupSummary } from '../../utils/analyzer';
import { PokemonAvatar } from '../PokemonAvatar';

interface LaneMatchupMatrixProps {
  leftTeamName: string;
  rightTeamName: string;
  laneMatchups: LaneMatchupSummary[];
  leftSetupsBySlug?: Record<string, PickSetup | undefined>;
  rightSetupsBySlug?: Record<string, PickSetup | undefined>;
  onCycleHeroRoute?: (side: TeamSide, slug: string) => void;
}

export function LaneMatchupMatrix({
  leftTeamName,
  rightTeamName,
  laneMatchups,
  leftSetupsBySlug,
  rightSetupsBySlug,
  onCycleHeroRoute,
}: LaneMatchupMatrixProps) {
  if (laneMatchups.length === 0) return null;

  return (
    <div className="p-4 rounded-md bg-[#141821] border border-[#1f2533] mb-5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-display font-bold text-white uppercase tracking-wider">
          <Swords className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
          Head-to-Head Matchup Lane &amp; Jungle
        </div>
        <span className="text-[10px] text-slate-400">Upper 2v2 · Jungle 1v1 · Lower 2v2</span>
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
                  cls: 'bg-[#6d3be8]/20 text-[#b794ff] border-[#6d3be8]/50',
                }
              : lm.advantage === 'right'
              ? {
                  text: `Unggul ${rightTeamName}`,
                  cls: 'bg-[#e58632]/20 text-[#f2a866] border-[#e58632]/50',
                }
              : {
                  text: 'Matchup Seimbang',
                  cls: 'bg-[#1b212e] text-[#d4dce8] border-[#5c6882]',
                };

          return (
            <div
              key={lm.route}
              className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_280px_minmax(0,1fr)] gap-2.5 items-center p-2.5 rounded bg-[#10131a] border border-[#1f2533]"
            >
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
                        {pinned && <Pin className="w-2.5 h-2.5 text-cyan-400" aria-hidden="true" />}
                      </button>
                    );
                  })
                ) : (
                  <span className="text-[11px] text-slate-400">Belum terisi</span>
                )}
              </div>

              <div className="text-left lg:text-center space-y-1 px-1">
                <div className="flex flex-wrap lg:justify-center items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {routeShort}
                  </span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${advBadge.cls}`}>
                    {advBadge.text}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-slate-200">{lm.edgeLabel}</div>
                <div className="text-[10px] text-slate-400 leading-snug">{lm.detail}</div>
              </div>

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
                        {pinned && <Pin className="w-2.5 h-2.5 text-cyan-400" aria-hidden="true" />}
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
  );
}
