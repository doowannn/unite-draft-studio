import { Plus, ShieldAlert, X } from 'lucide-react';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import type { RivalTeam } from '../../types/rival';
import { PokemonAvatar } from '../PokemonAvatar';

interface RivalTargetBansProps {
  team: RivalTeam;
  onOpenPicker: (kind: 'firstPickBans' | 'secondPickBans') => void;
  onRemoveBan: (kind: 'firstPickBans' | 'secondPickBans', slug: string) => void;
}

export function RivalTargetBans({ team, onOpenPicker, onRemoveBan }: RivalTargetBansProps) {
  const rows = [
    {
      kind: 'firstPickBans' as const,
      label: 'Target Bans: First Pick (Tim Ungu)',
      border: 'border-purple-500/35',
      text: 'text-purple-400',
      btn: 'bg-purple-600 hover:bg-purple-500 text-white',
      list: team.firstPickBans || [],
    },
    {
      kind: 'secondPickBans' as const,
      label: 'Target Bans: Second Pick (Tim Oren)',
      border: 'border-orange-500/35',
      text: 'text-orange-400',
      btn: 'bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold',
      list: team.secondPickBans || [],
    },
  ];

  return (
    <div className="pt-3 border-t border-[#252b3b] space-y-3">
      {rows.map((row) => (
        <div key={row.kind} className={`p-3 rounded-lg bg-[#0c0e12] border ${row.border} space-y-2.5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`flex items-center gap-1.5 text-xs font-semibold ${row.text}`}>
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {row.label}
            </span>
            <button
              type="button"
              onClick={() => onOpenPicker(row.kind)}
              className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${row.btn}`}
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Pilih Ban
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[0, 1, 2].map((slotIdx) => {
              const slug = row.list[slotIdx];
              const p = slug ? POKEMON_BY_SLUG[slug] : null;
              return (
                <div
                  key={slotIdx}
                  className="relative flex items-center gap-2 rounded-lg bg-[#13161d] border border-[#252b3b] hover:border-slate-500 transition min-h-[56px]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPicker(row.kind)}
                    className="flex-1 flex items-center gap-2.5 px-3 py-2 text-left min-w-0"
                  >
                    {p ? (
                      <>
                        <PokemonAvatar slug={p.slug} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] text-slate-400 font-semibold uppercase">
                            Ban {slotIdx + 1}
                          </div>
                          <div className="text-xs font-bold text-white truncate">
                            {p.displayName}
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="w-full flex items-center justify-center gap-1.5 text-xs text-slate-400 py-1.5">
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Ban {slotIdx + 1}
                      </div>
                    )}
                  </button>
                  {p && (
                    <button
                      type="button"
                      aria-label={`Hapus ban ${p.displayName}`}
                      onClick={() => onRemoveBan(row.kind, slug)}
                      className="mr-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-md bg-[#0c0e12] text-slate-300 hover:text-red-400 border border-[#252b3b]"
                      title="Hapus ban"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
