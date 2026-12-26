import { BarChart3, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';
import type { BanCount, DraftSet, TeamSide } from '../../types/draft';
import type { RouteName } from '../../types/pokemon';
import type { RivalTeam } from '../../types/rival';
import type { TeamAnalysis } from '../../utils/analyzer';
import { PokemonAvatar } from '../PokemonAvatar';
import { ROUTE_SHORT, type DraftSlotTarget } from './draftUiHelpers';

interface MobileDraftStripProps {
  myTeam: RivalTeam;
  myTeamSide: TeamSide;
  leftTeamName: string;
  rightTeamName: string;
  leftRivalId: string;
  rightRivalId: string;
  rivalTeams: RivalTeam[];
  opponentRivalId: string;
  onOpponentRivalChange: (id: string) => void;
  banCount: BanCount;
  activeSet: DraftSet;
  leftAnalysis: TeamAnalysis;
  rightAnalysis: TeamAnalysis;
  leftAssignedRoutes: Record<string, RouteName>;
  rightAssignedRoutes: Record<string, RouteName>;
  manualSlot: DraftSlotTarget | null;
  nextTurn: DraftSlotTarget | null;
  activeTurnBatch: DraftSlotTarget[];
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onSelectManualSlot: (target: DraftSlotTarget) => void;
  onOpenMobileEdit: (target: DraftSlotTarget) => void;
  onOpenDrawer: (id: string) => void;
  onScrollToAnalysis: () => void;
}

export function MobileDraftStrip({
  myTeam,
  myTeamSide,
  leftTeamName,
  rightTeamName,
  leftRivalId,
  rightRivalId,
  rivalTeams,
  opponentRivalId,
  onOpponentRivalChange,
  banCount,
  activeSet,
  leftAnalysis,
  rightAnalysis,
  leftAssignedRoutes,
  rightAssignedRoutes,
  manualSlot,
  nextTurn,
  activeTurnBatch,
  collapsed,
  onToggleCollapsed,
  onSelectManualSlot,
  onOpenMobileEdit,
  onOpenDrawer,
  onScrollToAnalysis,
}: MobileDraftStripProps) {
  const renderMiniSide = (side: TeamSide) => {
    const isLeft = side === 'left';
    const isMySide = side === myTeamSide;
    const teamName = isLeft ? leftTeamName : rightTeamName;
    const rivalId = isLeft ? leftRivalId : rightRivalId;
    const bans = isLeft ? activeSet.leftBans : activeSet.rightBans;
    const picks = isLeft ? activeSet.leftPicks : activeSet.rightPicks;
    const assignedRouteMap = isLeft ? leftAssignedRoutes : rightAssignedRoutes;
    const activeRing = isLeft
      ? 'border-purple-400 bg-purple-500/20 ring-1 ring-purple-400/60'
      : 'border-orange-400 bg-orange-500/20 ring-1 ring-orange-400/60';

    return (
      <div
        className={`p-2 rounded-lg bg-[#0c0e12] border-t-2 border-x border-b border-x-[#232836] border-b-[#232836] space-y-1.5 min-w-0 ${
          isLeft ? 'border-t-purple-500' : 'border-t-orange-500'
        }`}
      >
        <div className="flex items-center justify-between gap-1 min-w-0">
          {isMySide ? (
            <>
              <span className="text-[11px] font-display font-bold text-white truncate">
                {teamName}
              </span>
              <button
                type="button"
                onClick={() => onOpenDrawer(myTeam.id)}
                aria-label="Lihat Notes Singkong Keju"
                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-md bg-purple-600/25 text-purple-200 border border-purple-500/40 shrink-0"
                title="Lihat Notes Singkong Keju"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <select
                aria-label={`Pilih Tim LCQ untuk ${isLeft ? 'Tim Ungu' : 'Tim Oren'}`}
                value={opponentRivalId}
                onChange={(e) => onOpponentRivalChange(e.target.value)}
                className="w-full h-8 px-1.5 rounded-md bg-[#13161d] border border-[#3a4459] text-[11px] font-semibold text-white truncate min-w-0"
              >
                <option value="">{isLeft ? 'Tim Ungu...' : 'Tim Oren...'}</option>
                {rivalTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.tag}] {t.name}
                  </option>
                ))}
              </select>
              {rivalId && (
                <button
                  type="button"
                  onClick={() => onOpenDrawer(rivalId)}
                  aria-label="Lihat Notes Tim Lawan"
                  className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-md bg-[#1a1f2b] text-slate-200 border border-[#3a4459] shrink-0"
                  title="Lihat Notes Tim Lawan"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>

        <div className={`grid gap-1 ${banCount === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {bans.map((slug, idx) => {
            const isTargeted =
              manualSlot?.phase === 'ban' &&
              manualSlot.side === side &&
              manualSlot.index === idx;
            const isAuto =
              !manualSlot &&
              activeTurnBatch.some(
                (t) => t.phase === 'ban' && t.side === side && t.index === idx
              );
            return (
              <button
                key={`m-ban-${side}-${idx}`}
                type="button"
                onClick={() => {
                  if (slug) onOpenMobileEdit({ phase: 'ban', side, index: idx });
                  else onSelectManualSlot({ phase: 'ban', side, index: idx });
                }}
                className={`h-8 rounded border flex items-center justify-center relative overflow-hidden cursor-pointer ${
                  isTargeted || isAuto
                    ? activeRing
                    : slug
                    ? 'border-[#2c3345] bg-[#13161d]'
                    : 'border-[#1d2230] bg-[#101319]'
                }`}
              >
                {slug ? (
                  <PokemonAvatar slug={slug} size="xs" className="opacity-75 grayscale-[30%]" />
                ) : (
                  <span className="text-[9px] text-slate-400 font-semibold">B{idx + 1}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-5 gap-1">
          {picks.map((slug, idx) => {
            const isTargeted =
              manualSlot?.phase === 'pick' &&
              manualSlot.side === side &&
              manualSlot.index === idx;
            const isAuto =
              !manualSlot &&
              activeTurnBatch.some(
                (t) => t.phase === 'pick' && t.side === side && t.index === idx
              );
            const setup = activeSet.setups[`${side}-${idx}`];
            const resolvedRoute = slug
              ? setup?.routeOverride || assignedRouteMap[slug]
              : undefined;
            const isPinned = Boolean(setup?.routeOverride);

            return (
              <button
                key={`m-pick-${side}-${idx}`}
                type="button"
                onClick={() => {
                  if (slug) onOpenMobileEdit({ phase: 'pick', side, index: idx });
                  else onSelectManualSlot({ phase: 'pick', side, index: idx });
                }}
                className={`aspect-square rounded border flex items-center justify-center relative overflow-hidden cursor-pointer ${
                  isTargeted || isAuto
                    ? activeRing
                    : slug
                    ? 'border-[#2c3345] bg-[#13161d]'
                    : 'border-[#1d2230] bg-[#101319]'
                }`}
              >
                {slug ? (
                  <>
                    <PokemonAvatar slug={slug} size="xs" className="w-full h-full object-cover" />
                    {resolvedRoute && (
                      <span
                        className={`absolute bottom-0 right-0 px-0.5 rounded-tl text-[7px] font-bold leading-tight ${
                          isPinned
                            ? 'bg-cyan-500 text-slate-950'
                            : 'bg-[#0c0e12]/90 text-slate-200'
                        }`}
                      >
                        {ROUTE_SHORT[resolvedRoute].mini}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-[10px] text-slate-400 font-semibold">{idx + 1}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const currentTurnSide = manualSlot?.side ?? nextTurn?.side ?? null;
  const currentTurnPhase = manualSlot?.phase ?? nextTurn?.phase ?? null;
  const currentTurnIdx = manualSlot?.index ?? nextTurn?.index ?? 0;
  const turnTeamLabel = currentTurnSide === 'left' ? leftTeamName : rightTeamName;

  return (
    <div className="lg:hidden sticky top-12 z-30 -mx-3 px-3 py-2 bg-[#0c0e12] border-b border-[#252b3b] mb-2.5 space-y-1.5">
      {!collapsed && (
        <div className="grid grid-cols-2 gap-2">
          {renderMiniSide('left')}
          {renderMiniSide('right')}
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="text-slate-300 truncate min-w-0">
          {currentTurnSide && currentTurnPhase ? (
            <>
              Aktif:{' '}
              <strong className={currentTurnSide === 'left' ? 'text-purple-300' : 'text-orange-300'}>
                {turnTeamLabel} {currentTurnPhase === 'ban' ? 'Ban' : 'Pick'} {currentTurnIdx + 1}
              </strong>
            </>
          ) : (
            <strong className="text-emerald-400">Draft Selesai (10/10)</strong>
          )}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {(leftAnalysis.pokemon.length > 0 || rightAnalysis.pokemon.length > 0) && (
            <span className="text-[11px] text-slate-400 tabular-nums">
              <strong className="text-purple-300">{leftAnalysis.overallScore}</strong>:
              <strong className="text-orange-300">{rightAnalysis.overallScore}</strong>
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Buka papan draft ringkas' : 'Perkecil papan draft ringkas'}
            className="flex items-center gap-1 min-h-[34px] px-2 rounded-md bg-[#13161d] border border-[#3a4459] text-slate-200 font-semibold text-[11px]"
          >
            {collapsed ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" /> Buka
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" /> Ringkas
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onScrollToAnalysis}
            className="flex items-center gap-1 min-h-[34px] px-2.5 rounded-md bg-[#1a1f2b] border border-[#3a4459] text-slate-100 font-semibold text-[11px] shrink-0"
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" /> Analisis
          </button>
        </div>
      </div>
    </div>
  );
}
