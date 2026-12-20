import { useEffect } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { POKEMON_BY_SLUG } from '../data/pokemonCatalog';
import type { RivalTeam } from '../types/rival';
import { PokemonAvatar } from './PokemonAvatar';

interface RivalQuickDrawerProps {
  team: RivalTeam | null;
  onClose: () => void;
}

export function RivalQuickDrawer({ team, onClose }: RivalQuickDrawerProps) {
  useEffect(() => {
    if (!team) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [team, onClose]);

  if (!team) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] bg-black/65 flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#13161d] border-l border-[#232836] h-full overflow-y-auto p-5 pb-20 sm:pb-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#232836] pb-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Scouting Notes · {team.stage}
            </div>
            <h3 className="font-display font-bold text-lg text-white">
              [{team.tag}] {team.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md bg-[#1a1f2b] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <div className="p-3 rounded-lg bg-[#0c0e12] border border-purple-500/35">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-400 mb-2">
              <ShieldAlert className="w-3.5 h-3.5" /> Target Bans — First Pick (Ungu)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(team.firstPickBans || []).length > 0 ? (
                team.firstPickBans.map((slug) => (
                  <div
                    key={slug}
                    className="flex items-center gap-1.5 pr-2 rounded-md bg-[#13161d] border border-[#262c3a] text-xs text-slate-200"
                  >
                    <PokemonAvatar slug={slug} size="xs" />
                    <span>{POKEMON_BY_SLUG[slug]?.displayName || slug}</span>
                  </div>
                ))
              ) : (
                <span className="text-xs text-slate-500">Belum diatur.</span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#0c0e12] border border-orange-500/35">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-400 mb-2">
              <ShieldAlert className="w-3.5 h-3.5" /> Target Bans — Second Pick (Oren)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(team.secondPickBans || []).length > 0 ? (
                team.secondPickBans.map((slug) => (
                  <div
                    key={slug}
                    className="flex items-center gap-1.5 pr-2 rounded-md bg-[#13161d] border border-[#262c3a] text-xs text-slate-200"
                  >
                    <PokemonAvatar slug={slug} size="xs" />
                    <span>{POKEMON_BY_SLUG[slug]?.displayName || slug}</span>
                  </div>
                ))
              ) : (
                <span className="text-xs text-slate-500">Belum diatur.</span>
              )}
            </div>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            5 Player & Priority Pick
          </div>
          <div className="space-y-2">
            {team.players.map((pl) => (
              <div
                key={pl.id}
                className="p-2.5 rounded-lg bg-[#0c0e12] border border-[#232836] space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    {pl.slotNumber}. {pl.ign}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1a1f2b] text-slate-300">
                    {pl.role}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  {pl.priorityPicks.mustBan.length > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="text-red-400 font-semibold">BAN:</span>
                      {pl.priorityPicks.mustBan.map((s) => (
                        <PokemonAvatar key={s} slug={s} size="xs" />
                      ))}
                    </div>
                  )}
                  {pl.priorityPicks.primary.length > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="text-orange-400 font-semibold">PRIO:</span>
                      {pl.priorityPicks.primary.map((s) => (
                        <PokemonAvatar key={s} slug={s} size="xs" />
                      ))}
                    </div>
                  )}
                  {pl.priorityPicks.comfort.length > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400 font-semibold">FLEX:</span>
                      {pl.priorityPicks.comfort.map((s) => (
                        <PokemonAvatar key={s} slug={s} size="xs" />
                      ))}
                    </div>
                  )}
                </div>
                {pl.playerNotes && <p className="text-[11px] text-slate-400">{pl.playerNotes}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 text-xs">
          {team.firstPickPlan && (
            <div className="p-3 rounded-lg bg-[#0c0e12] border border-purple-500/35">
              <div className="font-semibold text-purple-400 mb-1">Gameplan First Pick (Ungu)</div>
              <p className="text-slate-300 whitespace-pre-line">{team.firstPickPlan}</p>
            </div>
          )}
          {team.secondPickPlan && (
            <div className="p-3 rounded-lg bg-[#0c0e12] border border-orange-500/35">
              <div className="font-semibold text-orange-400 mb-1">Gameplan Second Pick (Oren)</div>
              <p className="text-slate-300 whitespace-pre-line">{team.secondPickPlan}</p>
            </div>
          )}
          {team.draftHabits && (
            <div className="p-3 rounded-lg bg-[#0c0e12] border border-[#232836]">
              <div className="font-semibold text-slate-200 mb-1">Habit saat Draft</div>
              <p className="text-slate-400 whitespace-pre-line">{team.draftHabits}</p>
            </div>
          )}
          {team.inGameHabits && (
            <div className="p-3 rounded-lg bg-[#0c0e12] border border-[#232836]">
              <div className="font-semibold text-slate-200 mb-1">Habit saat In-Game</div>
              <p className="text-slate-400 whitespace-pre-line">{team.inGameHabits}</p>
            </div>
          )}
          {team.counterPlan && (
            <div className="p-3 rounded-lg bg-[#0c0e12] border border-emerald-500/35">
              <div className="font-semibold text-emerald-400 mb-1">Counter Plan</div>
              <p className="text-slate-300 whitespace-pre-line">{team.counterPlan}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
