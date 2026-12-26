import { Ban, BookOpen, Check, Pin, Settings, X } from 'lucide-react';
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

  const topBar = isLeft ? 'bg-[#6d3be8]' : 'bg-[#e58632]';
  const labelColor = isLeft ? 'text-[#b794ff]' : 'text-[#f2a866]';
  const activeBorder = isLeft
    ? 'border-[#b794ff] bg-[#6d3be8]/15'
    : 'border-[#f2a866] bg-[#e58632]/15';
  const noFrontline =
    analysis.pokemon.length >= 2 &&
    (analysis.traits.find((t) => t.key === 'Frontline durability')?.count || 0) === 0;

  return (
    <div className="hidden lg:flex min-w-0 rounded-md border border-[#1f2533] bg-[#10131a] overflow-hidden flex-col">
      <div className={`h-[3px] w-full ${topBar}`} />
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
                className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-[3px] bg-[#6d3be8]/20 text-[#b794ff] hover:bg-[#6d3be8]/35 border border-[#6d3be8]/50"
              >
                <BookOpen className="w-3 h-3" aria-hidden="true" /> Notes Tim
              </button>
            ) : (
              rivalId && (
                <button
                  type="button"
                  onClick={() => onOpenDrawer(rivalId)}
                  className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-[3px] bg-[#141821] text-[#d4dce8] hover:bg-[#1b212e] border border-[#5c6882]"
                >
                  <BookOpen className="w-3 h-3" aria-hidden="true" /> Notes
                </button>
              )
            )}
          </div>

          {isMySide ? (
            <div className="h-8 px-2.5 rounded bg-[#141821] border border-[#6d3be8]/55 flex items-center justify-between gap-2">
              <span className="text-xs font-display font-bold text-[#f8fafc] truncate">
                {teamName}
              </span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-[3px] bg-[#6d3be8]/30 text-[#d4dce8] font-semibold shrink-0">
                {myTeam.tag}
              </span>
            </div>
          ) : (
            <select
              aria-label={`Pilih Tim LCQ untuk ${isLeft ? 'Tim Ungu' : 'Tim Oren'}`}
              value={opponentRivalId}
              onChange={(e) => onOpponentRivalChange(e.target.value)}
              className="w-full h-8 px-2.5 rounded bg-[#141821] border border-[#5c6882] text-xs font-display font-bold text-[#f8fafc]"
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

          {/* Broadcast Telemetry Strip: calm 1-line readout, no rainbow chips */}
          <div className="h-[22px] flex items-center gap-1.5 flex-nowrap overflow-hidden whitespace-nowrap border-y border-[#1f2533] text-[10px] tabular-nums">
            {analysis.pokemon.length > 0 ? (
              <span
                title={
                  analysis.scoreBreakdown.penalty > 0
                    ? `Skor ${analysis.overallScore}/100 (Penalti -${analysis.scoreBreakdown.penalty})`
                    : `Skor ${analysis.overallScore}/100 (${analysis.ratingLabel})`
                }
                className={`shrink-0 font-display text-[12px] font-bold ${labelColor}`}
              >
                {analysis.overallScore}
              </span>
            ) : (
              <span className="shrink-0 font-display text-[12px] font-bold text-[#9aa5b8]">
                --
              </span>
            )}
            <span className="w-px h-3 bg-[#1f2533] shrink-0" aria-hidden="true" />
            <span className="shrink-0 text-[#9aa5b8]">
              M{analysis.meleeCount}/R{analysis.rangedCount}
            </span>
            <span className="shrink-0 text-[#5c6882]" aria-hidden="true">·</span>
            <span className="shrink-0 text-[#9aa5b8]">
              P{analysis.physicalCount}/S{analysis.specialCount}
            </span>
            {noFrontline ? (
              <>
                <span className="shrink-0 text-[#5c6882]" aria-hidden="true">·</span>
                <span className="shrink-0 text-[#f5b951] font-semibold">No Tank</span>
              </>
            ) : (
              topWinCon && (
                <>
                  <span className="shrink-0 text-[#5c6882]" aria-hidden="true">·</span>
                  <span
                    title={topWinCon.plan}
                    className="text-[#4ade80] font-medium truncate min-w-0"
                  >
                    {topWinCon.title}
                  </span>
                </>
              )
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#9aa5b8] mb-1">
            <Ban className="w-3 h-3" aria-hidden="true" /> Bans ({bans.filter(Boolean).length}/{banCount})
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
                  className={`relative h-[60px] min-w-0 overflow-hidden rounded border flex flex-col items-center justify-center transition-colors ${
                    isTargeted
                      ? activeBorder
                      : 'border-[#1f2533] bg-[#141821] hover:border-[#5c6882]'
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
                        <span className="text-[10px] leading-tight text-[#d4dce8] truncate max-w-full mt-0.5">
                          {p.displayName}
                        </span>
                      </>
                    ) : (
                      <span className="text-[10px] text-[#9aa5b8]">Ban {idx + 1}</span>
                    )}
                  </button>
                  {p && (
                    <button
                      type="button"
                      onClick={() => onClearSlot('ban', side, idx)}
                      aria-label={`Hapus ban ${p.displayName}`}
                      className="absolute top-1 right-1 p-0.5 rounded-[3px] bg-[#10131a] text-[#9aa5b8] hover:text-[#f88996]"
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
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#9aa5b8]">
            <Check className="w-3 h-3" aria-hidden="true" /> Picks ({picks.filter(Boolean).length}/5)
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
                  className={`relative h-[78px] flex items-center gap-2 px-2.5 rounded border cursor-pointer transition-colors ${
                    isTargeted
                      ? activeBorder
                      : 'border-[#1f2533] bg-[#141821] hover:border-[#5c6882]'
                  }`}
                >
                  {p && slug ? (
                    <div className="w-full flex items-center gap-2">
                      <PokemonAvatar slug={p.slug} size="lg" />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="text-xs font-bold text-[#f8fafc] truncate">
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
                                className={`flex items-center gap-0.5 px-1 py-0.5 rounded-[3px] text-[9px] font-bold border ${
                                  isRoutePinned
                                    ? 'bg-[#38bdf8]/15 border-[#38bdf8]/60 text-[#38bdf8]'
                                    : 'bg-[#10131a] border-[#5c6882] text-[#d4dce8] hover:border-[#9aa5b8]'
                                }`}
                              >
                                {ROUTE_SHORT[resolvedRoute].pill}
                                {isRoutePinned && <Pin className="w-2 h-2 text-[#38bdf8]" aria-hidden="true" />}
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
                                className="px-1 py-0.5 rounded-[3px] text-[8px] font-bold border bg-[#10131a] border-[#5c6882] text-[#d4dce8]"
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
                                  className="px-1 py-0.5 rounded-[3px] text-[8px] font-semibold bg-[#10131a] border border-[#1f2533] text-[#9aa5b8] hover:text-[#f8fafc]"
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
                              className={`p-0.5 rounded-[3px] border ${
                                isSetupOpen
                                  ? 'bg-[#1b212e] border-[#64748b] text-[#f8fafc]'
                                  : 'bg-[#10131a] border-[#1f2533] text-[#9aa5b8] hover:text-[#f8fafc]'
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
                              className="p-0.5 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[#9aa5b8] hover:text-[#f88996]"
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
                            aria-label={`Skill 1 ${p.displayName}`}
                            value={setup?.move1 || ''}
                            onChange={(e) => onUpdateSetup(setupKey, { move1: e.target.value })}
                            className="w-full px-1.5 py-1 rounded-[3px] bg-[#10131a] border border-[#5c6882] text-[10px] text-[#d4dce8]"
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
                            aria-label={`Skill 2 ${p.displayName}`}
                            value={setup?.move2 || ''}
                            onChange={(e) => onUpdateSetup(setupKey, { move2: e.target.value })}
                            className="w-full px-1.5 py-1 rounded-[3px] bg-[#10131a] border border-[#5c6882] text-[10px] text-[#d4dce8]"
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
                    <div className="w-full flex items-center justify-between px-2 text-xs text-[#9aa5b8]">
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
                  <div className="p-2.5 rounded bg-[#141821] border border-[#5c6882] space-y-2 text-xs">
                    <div>
                      <span className="text-[10px] text-[#9aa5b8] block mb-1">
                        Pin Route (Override Solver)
                      </span>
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
                              className={`py-1 rounded-[3px] text-[10px] font-semibold border ${
                                active
                                  ? 'bg-[#38bdf8]/15 border-[#38bdf8] text-[#38bdf8]'
                                  : 'bg-[#10131a] border-[#5c6882] text-[#9aa5b8] hover:text-[#f8fafc]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] text-[#9aa5b8] block mb-0.5">Held Items</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[0, 1, 2].map((itemIdx) => (
                          <select
                            key={itemIdx}
                            aria-label={`Held Item ${itemIdx + 1} ${p.displayName}`}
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
                            className="w-full px-1.5 py-1 rounded-[3px] bg-[#10131a] border border-[#5c6882] text-[#d4dce8] text-[10px]"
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
                      <span className="text-[10px] text-[#9aa5b8] block mb-0.5">Battle Item</span>
                      <select
                        aria-label={`Battle Item ${p.displayName}`}
                        value={setup?.battleItem || ''}
                        onChange={(e) => onUpdateSetup(setupKey, { battleItem: e.target.value })}
                        className="w-full px-2 py-1 rounded-[3px] bg-[#10131a] border border-[#5c6882] text-[#d4dce8] text-[11px]"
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
