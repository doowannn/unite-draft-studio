import { X } from 'lucide-react';
import { BATTLE_ITEMS, HELD_ITEMS } from '../../data/items';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import type { DraftSet, PickSetup, TeamSide } from '../../types/draft';
import type { RouteName } from '../../types/pokemon';
import { PokemonAvatar } from '../PokemonAvatar';
import type { DraftSlotTarget } from './draftUiHelpers';

interface MobileSlotSheetProps {
  slot: DraftSlotTarget;
  activeSet: DraftSet;
  leftTeamName: string;
  rightTeamName: string;
  onClose: () => void;
  onUpdateSetup: (key: string, partial: Partial<PickSetup>) => void;
  onReplaceSlot: (slot: DraftSlotTarget) => void;
  onClearSlot: (phase: 'ban' | 'pick', side: TeamSide, index: number) => void;
}

export function MobileSlotSheet({
  slot,
  activeSet,
  leftTeamName,
  rightTeamName,
  onClose,
  onUpdateSetup,
  onReplaceSlot,
  onClearSlot,
}: MobileSlotSheetProps) {
  const { phase, side, index } = slot;
  const slug =
    phase === 'ban'
      ? side === 'left'
        ? activeSet.leftBans[index]
        : activeSet.rightBans[index]
      : side === 'left'
      ? activeSet.leftPicks[index]
      : activeSet.rightPicks[index];
  const p = slug ? POKEMON_BY_SLUG[slug] : null;
  if (!slug || !p) return null;

  const setupKey = `${side}-${index}`;
  const setup = activeSet.setups[setupKey] || {
    move1: p.moves.slot1[0] || '',
    move2: p.moves.slot2[0] || '',
    heldItems: ['', '', ''] as [string, string, string],
    battleItem: p.defaultBuild?.battleItem || 'Eject Button',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="lg:hidden fixed inset-0 z-[60] bg-black/70 flex items-end"
      onClick={onClose}
    >
      <div
        className="w-full rounded-t-2xl bg-[#13161d] border-t border-[#3a4459] p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-3 max-h-[88dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <PokemonAvatar slug={slug} size="md" />
            <div className="min-w-0">
              <div className="text-base font-display font-bold text-white truncate">
                {p.displayName}
              </div>
              <div className="text-[11px] text-slate-400">
                {side === 'left' ? leftTeamName : rightTeamName} ·{' '}
                {phase === 'ban' ? `Ban ${index + 1}` : `Pick ${index + 1}`}
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Tutup edit slot"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#1a1f2b] text-slate-200 border border-[#3a4459]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {phase === 'pick' && (
          <>
            <div className="space-y-1">
              <span className="text-[10px] font-semibold uppercase text-slate-400 block">
                Pin Route (Override Solver)
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { val: undefined, label: 'Auto' },
                    { val: 'Upper Route' as RouteName, label: 'Upper' },
                    { val: 'Jungle' as RouteName, label: 'Jungle' },
                    { val: 'Lower Route' as RouteName, label: 'Lower' },
                  ] as const
                ).map((opt) => {
                  const active = setup.routeOverride === opt.val;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onUpdateSetup(setupKey, { routeOverride: opt.val })}
                      className={`h-11 rounded-lg text-xs font-semibold border ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-[#0c0e12] border-[#3a4459] text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="mobile-edit-move1" className="text-[10px] font-semibold uppercase text-slate-400 block">
                  Skill 1
                </label>
                <select
                  id="mobile-edit-move1"
                  value={setup.move1 || ''}
                  onChange={(e) => onUpdateSetup(setupKey, { move1: e.target.value })}
                  className="w-full h-11 px-2 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
                >
                  {p.moves.slot1.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="mobile-edit-move2" className="text-[10px] font-semibold uppercase text-slate-400 block">
                  Skill 2
                </label>
                <select
                  id="mobile-edit-move2"
                  value={setup.move2 || ''}
                  onChange={(e) => onUpdateSetup(setupKey, { move2: e.target.value })}
                  className="w-full h-11 px-2 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
                >
                  {p.moves.slot2.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-semibold uppercase text-slate-400 block">
                Held Items (3 Slot)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[0, 1, 2].map((hiIdx) => (
                  <select
                    key={hiIdx}
                    aria-label={`Held Item ${hiIdx + 1}`}
                    value={setup.heldItems?.[hiIdx] || ''}
                    onChange={(e) => {
                      const nextItems: [string, string, string] = [
                        setup.heldItems?.[0] || '',
                        setup.heldItems?.[1] || '',
                        setup.heldItems?.[2] || '',
                      ];
                      nextItems[hiIdx] = e.target.value;
                      onUpdateSetup(setupKey, { heldItems: nextItems });
                    }}
                    className="w-full h-11 px-1.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-[11px] text-white"
                  >
                    <option value="">Item {hiIdx + 1}...</option>
                    {HELD_ITEMS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="mobile-edit-battle" className="text-[10px] font-semibold uppercase text-slate-400 block">
                Battle Item
              </label>
              <select
                id="mobile-edit-battle"
                value={setup.battleItem || 'Eject Button'}
                onChange={(e) => onUpdateSetup(setupKey, { battleItem: e.target.value })}
                className="w-full h-11 px-2 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
              >
                {BATTLE_ITEMS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onReplaceSlot({ phase, side, index });
              onClose();
            }}
            className="h-11 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white"
          >
            {phase === 'ban' ? 'Ganti Ban' : 'Ganti Hero'}
          </button>
          <button
            type="button"
            onClick={() => {
              onClearSlot(phase, side, index);
              onClose();
            }}
            className="h-11 rounded-lg bg-red-950/60 border border-red-500/45 text-xs font-bold text-red-200"
          >
            {phase === 'ban' ? 'Hapus Ban' : 'Hapus Pick'}
          </button>
        </div>
      </div>
    </div>
  );
}
