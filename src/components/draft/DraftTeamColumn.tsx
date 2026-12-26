import { AlertCircle, Ban, BookOpen, Check, Pin, Settings, X } from 'lucide-react';
import { BATTLE_ITEMS, HELD_ITEMS } from '../../data/items';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import type { BanCount, PickSetup, TeamSide } from '../../types/draft';
import type { RouteName } from '../../types/pokemon';
import type { RivalTeam } from '../../types/rival';
import type { TeamAnalysis, WinConditionItem } from '../../utils/analyzer';
import { RoleIcon } from '../BrandAssets';
import { PokemonAvatar } from '../PokemonAvatar';
import {
  BATTLE_ITEM_SHORT,
  ROUTE_SHORT,
  getKeyHeldBadges,
  type DraftSlotTarget,
} from './draftUiHelpers';

interface DraftTeamColumnProps {
  side: TeamSide;
  myTeamSide: TeamSide;
  myTeam: RivalTeam;
  teamName: string;
  rivalId: string;
  rivalTeams: RivalTeam[];
  opponentRivalId: string;
  onOpponentRivalChange: (id: string) => void;
  banCount: BanCount;
  bans: (string | null)[];
  picks: (string | null)[];
  setups: Record<string, PickSetup>;
  analysis: TeamAnalysis;
  assignedRouteMap: Record<string, RouteName>;
  topWinCon: WinConditionItem | null;
  manualSlot: DraftSlotTarget | null;
  nextTurn: DraftSlotTarget | null;
  activeTurnBatch: DraftSlotTarget[];
  openSetupKey: string | null;
  onToggleSetupKey: (key: string | null) => void;
  onSelectSlot: (target: DraftSlotTarget) => void;
  onClearSlot: (phase: 'ban' | 'pick', side: TeamSide, index: number) => void;
  onUpdateSetup: (key: string, partial: Partial<PickSetup>) => void;
  onCycleHeroRoute: (side: TeamSide, slug: string) => void;
  onOpenDrawer: (id: string) => void;
}

export function DraftTeamColumn({
  side,
  myTeamSide,
  myTeam,
  teamName,
  rivalId,
  rivalTeams,
  opponentRivalId,
  onOpponentRivalChange,
  banCount,
  bans,
  picks,
  setups,
  analysis,
  assignedRouteMap,
  topWinCon,
  manualSlot,
  nextTurn,
  activeTurnBatch,
  openSetupKey,
  onToggleSetupKey,
  onSelectSlot,
  onClearSlot,
  onUpdateSetup,
  onCycleHeroRoute,
  onOpenDrawer,
}: DraftTeamColumnProps) {
  const isLeft = side === 'left';
  const isMySide = side === myTeamSide;

  const topBar = isLeft ? 'bg-purple-500' : 'bg-orange-500';
  const labelColor = isLeft ? 'text-purple-400' : 'text-orange-400';
  const activeBorder = isLeft
    ? 'border-purple-400 bg-purple-500/20'
    : 'border-orange-400 bg-orange-500/20';

  return (
    <div className="hidden lg:flex min-w-0 rounded-xl border border-[#232836] bg-[#13161d] overflow-hidden flex-col">
      <div className={`h-1 w-full ${topBar}`} />
      <div className="p-2.5 flex flex-col gap-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${labelColor}`}>
              {isLeft ? 'Tim Ungu · First Pick' : 'Tim Oren · Second Pick'}
            </span>
            {isMySide ? (
              <button
                type="button"
                onClick={() => onOpenDrawer(myTeam.id)}
                className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-purple-600/25 text-purple-200 hover:bg-purple-600/35 border border-purple-500/40 cursor-pointer"
              >
                <BookOpen className="w-3 h-3" /> Notes Tim
              </button>
            ) : (
              rivalId && (
                <button
                  type="button"
                  onClick={() => onOpenDrawer(rivalId)}
                  className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-[#1a1f2b] text-slate-200 hover:bg-[#232938] border border-[#2a3142] cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" /> Notes
                </button>
              )
            )}
          </div>

          {isMySide ? (
            <div className="h-8 px-2.5 rounded-md bg-[#0c0e12] border border-purple-500/40 flex items-center justify-between gap-2">
              <span className="text-xs font-display font-bold text-white truncate">
                {teamName}
              </span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-600/30 text-purple-200 font-semibold shrink-0">
                {myTeam.tag}
              </span>
            </div>
          ) : (
            <select
              aria-label={`Pilih Tim LCQ untuk ${isLeft ? 'Tim Ungu' : 'Tim Oren'}`}
              value={opponentRivalId}
              onChange={(e) => onOpponentRivalChange(e.target.value)}
              className="w-full h-8 px-2.5 rounded-md bg-[#0c0e12] border border-[#3a4459] text-xs font-display font-bold text-white"
            >
              <option value="">
                {isLeft ? 'Tim Ungu (Pilih Tim LCQ...)' : 'Tim Oren (Pilih Tim LCQ...)'}
              </option>
              {rivalTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.tag}] {t.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center gap-1 flex-nowrap overflow-hidden whitespace-nowrap text-[10px]">
            {analysis.pokemon.length > 0 && (
              <span
                title={
                  analysis.scoreBreakdown.penalty > 0
                    ? `Skor ${analysis.overallScore}/100 (Penalti -${analysis.scoreBreakdown.penalty})`
                    : `Skor ${analysis.overallScore}/100 (${analysis.ratingLabel})`
                }
                className={`shrink-0 px-1.5 py-0.5 rounded border font-bold ${
                  isLeft
                    ? 'bg-purple-950/35 border-purple-500/40 text-purple-200'
                    : 'bg-orange-950/35 border-orange-500/40 text-orange-200'
                }`}
              >
                Skor {analysis.overallScore}
              </span>
            )}
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#0c0e12] border border-[#232836] text-slate-300">
              M:{analysis.meleeCount} R:{analysis.rangedCount}
            </span>
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#0c0e12] border border-[#232836] text-slate-300">
              Phys:{analysis.physicalCount} Sp:{analysis.specialCount}
            </span>
            {analysis.pokemon.length >= 2 &&
              (analysis.traits.find((t) => t.key === 'Frontline durability')?.count || 0) === 0 && (
                <span className="shrink-0 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                  <AlertCircle className="w-2.5 h-2.5" /> No Tank
                </span>
              )}
            {topWinCon && (
              <span
                title={topWinCon.plan}
                className="px-1.5 py-0.5 rounded bg-emerald-950/35 border border-emerald-500/35 text-emerald-300 font-semibold truncate min-w-0"
              >
                {topWinCon.title}
              </span>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            <Ban className="w-3 h-3 text-slate-400" /> Bans ({bans.filter(Boolean).length}/{banCount})
          </div>
          <div className={`grid gap-1.5 ${banCount === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {bans.map((slug, idx) => {
              const isTargeted =
                (manualSlot?.phase === 'ban' &&
                  manualSlot.side === side &&
                  manualSlot.index === idx) ||
                (!manualSlot &&
                  nextTurn?.phase === 'ban' &&
                  nextTurn.side === side &&
                  nextTurn.index === idx);
              const p = slug ? POKEMON_BY_SLUG[slug] : null;
              return (
                <div
                  key={idx}
                  className={`relative h-[60px] min-w-0 overflow-hidden rounded-lg border flex flex-col items-center justify-center transition ${
                    isTargeted
                      ? activeBorder
                      : 'border-[#252b3b] bg-[#0c0e12] hover:border-slate-500'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSlot({ phase: 'ban', side, index: idx })}
                    aria-label={
                      p
                        ? `${teamName} Ban ${idx + 1}: ${p.displayName}. Klik untuk ganti.`
                        : `Pilih target ${teamName} Ban ${idx + 1}`
                    }
                    className="w-full h-full min-w-0 flex flex-col items-center justify-center px-1 py-1 overflow-hidden"
                  >
                    {p ? (
                      <>
                        <PokemonAvatar slug={p.slug} size="sm" className="grayscale opacity-75 shrink-0" />
                        <span className="text-[10px] leading-tight text-slate-300 truncate max-w-full mt-0.5">
                          {p.displayName}
                        </span>
                      </>
                    ) : (
                      <span className="text-[10px] text-slate-400">Ban {idx + 1}</span>
                    )}
                  </button>
                  {p && (
                    <button
                      type="button"
                      onClick={() => onClearSlot('ban', side, idx)}
                      aria-label={`Hapus ban ${p.displayName}`}
                      className="absolute top-1 right-1 p-0.5 rounded bg-[#0c0e12] text-slate-400 hover:text-red-400"
                      title="Hapus ban"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Check className="w-3 h-3 text-slate-400" /> Picks ({picks.filter(Boolean).length}/5)
          </div>
          {picks.map((slug, idx) => {
            const isTargeted =
              (manualSlot?.phase === 'pick' &&
                manualSlot.side === side &&
                manualSlot.index === idx) ||
              (!manualSlot &&
                activeTurnBatch.some(
                  (t) => t.phase === 'pick' && t.side === side && t.index === idx
                ));
            const p = slug ? POKEMON_BY_SLUG[slug] : null;
            const setupKey = `${side}-${idx}`;
            const setup = setups[setupKey];
            const isSetupOpen = openSetupKey === setupKey;
            const resolvedRoute = slug
              ? setup?.routeOverride || assignedRouteMap[slug]
              : undefined;
            const isRoutePinned = Boolean(setup?.routeOverride);
            const keyHeldBadges = getKeyHeldBadges(setup?.heldItems);
            const battleShort = setup?.battleItem
              ? BATTLE_ITEM_SHORT[setup.battleItem] || setup.battleItem
              : '';

            return (
              <div key={idx} className="space-y-1.5">
                <div
                  onClick={() => onSelectSlot({ phase: 'pick', side, index: idx })}
                  className={`relative h-[78px] flex items-center gap-2 px-2.5 rounded-lg border cursor-pointer transition ${
                    isTargeted
                      ? activeBorder
                      : 'border-[#232836] bg-[#0c0e12] hover:border-slate-600'
                  }`}
                >
                  {p && slug ? (
                    <div className="w-full flex items-center gap-2">
                      <PokemonAvatar slug={p.slug} size="lg" />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="text-xs font-bold text-white truncate">
                              {p.displayName}
                            </span>
                            <RoleIcon role={p.role} className="w-3 h-3 shrink-0" />
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            {resolvedRoute && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onCycleHeroRoute(side, slug);
                                }}
                                title={
                                  isRoutePinned
                                    ? `Route di-pin ke ${resolvedRoute}: klik untuk ubah atau reset`
                                    : `Route otomatis (${resolvedRoute}): klik untuk pin atau ubah`
                                }
                                className={`flex items-center gap-0.5 px-1 py-0.5 rounded text-[9px] font-bold border cursor-pointer ${
                                  isRoutePinned
                                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                                    : 'bg-[#13161d] border-[#262c3a] text-slate-300 hover:border-slate-400'
                                }`}
                              >
                                {ROUTE_SHORT[resolvedRoute].pill}
                                {isRoutePinned && <Pin className="w-2 h-2 text-cyan-300" />}
                              </button>
                            )}
                            {keyHeldBadges.length > 0 ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleSetupKey(isSetupOpen ? null : setupKey);
                                }}
                                title={`Held: ${setup?.heldItems.filter(Boolean).join(', ') || '-'} | Battle: ${setup?.battleItem || '-'}`}
                                className={`px-1 py-0.5 rounded text-[8px] font-bold border cursor-pointer ${
                                  keyHeldBadges[0].cls
                                }`}
                              >
                                {keyHeldBadges.map((b) => b.label).join('+')}
                              </button>
                            ) : (
                              battleShort && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleSetupKey(isSetupOpen ? null : setupKey);
                                  }}
                                  title={`Battle Item: ${setup?.battleItem} | Held: ${setup?.heldItems.filter(Boolean).join(', ') || '-'}`}
                                  className="px-1 py-0.5 rounded text-[8px] font-semibold bg-[#13161d] border border-[#262c3a] text-slate-300 hover:text-white cursor-pointer"
                                >
                                  {battleShort}
                                </button>
                              )
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleSetupKey(isSetupOpen ? null : setupKey);
                              }}
                              className={`p-0.5 rounded border cursor-pointer ${
                                isSetupOpen
                                  ? 'bg-[#232938] border-slate-500 text-white'
                                  : 'bg-[#13161d] border-[#262c3a] text-slate-400 hover:text-white'
                              }`}
                              aria-label={`Atur route dan item ${p.displayName}`}
                              title={`Atur Route & Items (${[...(setup?.heldItems || []).filter(Boolean), setup?.battleItem].filter(Boolean).join(' · ')})`}
                            >
                              <Settings className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onClearSlot('pick', side, idx);
                              }}
                              aria-label={`Hapus pick ${p.displayName}`}
                              className="p-0.5 rounded bg-[#13161d] border border-[#262c3a] text-slate-400 hover:text-red-400 cursor-pointer"
                              title="Hapus pick"
                            >
                              <X className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div
                          className="grid grid-cols-2 gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={setup?.move1 || ''}
                            onChange={(e) => onUpdateSetup(setupKey, { move1: e.target.value })}
                            className="w-full px-1.5 py-1 rounded bg-[#13161d] border border-[#262c3a] text-[10px] text-slate-200 focus:outline-none focus:border-slate-500"
                            title="Pilih Skill 1"
                          >
                            <option value="">Skill 1...</option>
                            {p.moves.slot1.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                          <select
                            value={setup?.move2 || ''}
                            onChange={(e) => onUpdateSetup(setupKey, { move2: e.target.value })}
                            className="w-full px-1.5 py-1 rounded bg-[#13161d] border border-[#262c3a] text-[10px] text-slate-200 focus:outline-none focus:border-slate-500"
                            title="Pilih Skill 2"
                          >
                            <option value="">Skill 2...</option>
                            {p.moves.slot2.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full flex items-center justify-between px-2 text-xs text-slate-400">
                      <span>Pick {idx + 1}</span>
                      {isTargeted && (
                        <span className={`text-[10px] font-semibold ${labelColor}`}>
                          Giliran Pilih
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {p && isSetupOpen && (
                  <div className="p-2.5 rounded-lg bg-[#0c0e12] border border-[#2d3548] space-y-2 text-xs">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">
                        Pin Route (Override Solver)
                      </label>
                      <div className="grid grid-cols-4 gap-1">
                        {(
                          [
                            { val: undefined, label: 'Auto' },
                            { val: 'Upper Route' as RouteName, label: 'Upper' },
                            { val: 'Jungle' as RouteName, label: 'Jungle' },
                            { val: 'Lower Route' as RouteName, label: 'Lower' },
                          ] as const
                        ).map((opt) => {
                          const active = setup?.routeOverride === opt.val;
                          return (
                            <button
                              key={opt.label}
                              type="button"
                              onClick={() => onUpdateSetup(setupKey, { routeOverride: opt.val })}
                              className={`py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                                active
                                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                                  : 'bg-[#13161d] border-[#262c3a] text-slate-400 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Held Items</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[0, 1, 2].map((itemIdx) => (
                          <select
                            key={itemIdx}
                            value={setup?.heldItems[itemIdx] || ''}
                            onChange={(e) => {
                              const nextItems: [string, string, string] = [
                                setup?.heldItems[0] || '',
                                setup?.heldItems[1] || '',
                                setup?.heldItems[2] || '',
                              ];
                              nextItems[itemIdx] = e.target.value;
                              onUpdateSetup(setupKey, { heldItems: nextItems });
                            }}
                            className="w-full px-1.5 py-1 rounded bg-[#13161d] border border-[#262c3a] text-slate-200 text-[10px]"
                          >
                            <option value="">Item {itemIdx + 1}</option>
                            {HELD_ITEMS.map((it) => (
                              <option key={it} value={it}>
                                {it}
                              </option>
                            ))}
                          </select>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Battle Item</label>
                      <select
                        value={setup?.battleItem || ''}
                        onChange={(e) => onUpdateSetup(setupKey, { battleItem: e.target.value })}
                        className="w-full px-2 py-1 rounded bg-[#13161d] border border-[#262c3a] text-slate-200 text-[11px]"
                      >
                        <option value="">Battle Item</option>
                        {BATTLE_ITEMS.map((bi) => (
                          <option key={bi} value={bi}>
                            {bi}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
