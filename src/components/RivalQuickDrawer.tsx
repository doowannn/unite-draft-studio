import { useEffect } from 'react';
import { Check, ShieldAlert, Swords, X } from 'lucide-react';
import { POKEMON_BY_SLUG } from '../data/pokemonCatalog';
import type { RivalTeam } from '../types/rival';
import { PokemonAvatar } from './PokemonAvatar';

export interface RivalDrawerDraftContext {
  bannedSlugs: Set<string>;
  pickedSlugs: Set<string>;
  fearlessSlugs: Set<string>;
  conflictSlugs?: Set<string>;
  activeSlotLabel: string | null;
  activePhase: 'ban' | 'pick' | null;
  onSelectPokemon: (slug: string) => void;
}

interface RivalQuickDrawerProps {
  team: RivalTeam | null;
  onClose: () => void;
  draftContext?: RivalDrawerDraftContext | null;
}

export function RivalQuickDrawer({ team, onClose, draftContext }: RivalQuickDrawerProps) {
  useEffect(() => {
    if (!team) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [team, onClose]);

  if (!team) return null;

  const getHeroStatus = (slug: string): 'banned' | 'picked' | 'fearless' | 'conflict' | 'available' => {
    if (!draftContext) return 'available';
    if (draftContext.bannedSlugs.has(slug)) return 'banned';
    if (draftContext.pickedSlugs.has(slug)) return 'picked';
    if (draftContext.fearlessSlugs.has(slug)) return 'fearless';
    if (draftContext.conflictSlugs?.has(slug)) return 'conflict';
    return 'available';
  };

  const renderHeroChip = (slug: string, compact = false) => {
    const name = POKEMON_BY_SLUG[slug]?.displayName || slug;
    const status = getHeroStatus(slug);
    const canPickOrBan =
      Boolean(draftContext?.activeSlotLabel) && status === 'available';

    const statusBadge =
      status === 'banned' ? (
        <span className="px-1 py-0.5 rounded bg-rose-500/20 text-[8px] font-bold text-rose-300">
          BANNED
        </span>
      ) : status === 'picked' ? (
        <span className="px-1 py-0.5 rounded bg-emerald-500/20 text-[8px] font-bold text-emerald-300">
          PICKED
        </span>
      ) : status === 'fearless' ? (
        <span className="px-1 py-0.5 rounded bg-amber-500/20 text-[8px] font-bold text-amber-300">
          FEARLESS
        </span>
      ) : status === 'conflict' ? (
        <span className="px-1 py-0.5 rounded bg-slate-700/60 text-[8px] font-bold text-slate-300">
          KONFLIK
        </span>
      ) : null;

    if (canPickOrBan && draftContext) {
      const actionVerb = draftContext.activePhase === 'ban' ? 'Ban' : 'Pick';
      return (
        <button
          key={slug}
          type="button"
          onClick={() => draftContext.onSelectPokemon(slug)}
          title={`Klik untuk ${actionVerb} ${name} (${draftContext.activeSlotLabel})`}
          className={`group flex items-center gap-1.5 rounded-md bg-[#13161d] border border-[#2a3142] hover:border-purple-400 hover:bg-[#1a2030] text-xs text-slate-100 cursor-pointer transition ${
            compact ? 'pr-1.5 py-0.5 pl-0.5' : 'pr-2 py-0.5 pl-0.5'
          }`}
        >
          <PokemonAvatar slug={slug} size="xs" />
          <span className={compact ? 'text-[11px] font-medium' : 'text-xs font-medium'}>
            {name}
          </span>
          <span
            className={`text-[9px] font-bold px-1 rounded ${
              draftContext.activePhase === 'ban'
                ? 'bg-red-500/20 text-red-300'
                : 'bg-purple-500/25 text-purple-200'
            }`}
          >
            {actionVerb}
          </span>
        </button>
      );
    }

    return (
      <div
        key={slug}
        title={status !== 'available' ? `${name} (${status.toUpperCase()})` : name}
        className={`flex items-center gap-1.5 rounded-md bg-[#13161d] border border-[#232836] text-xs ${
          compact ? 'pr-1.5 py-0.5 pl-0.5' : 'pr-2 py-0.5 pl-0.5'
        } ${status !== 'available' ? 'opacity-50 grayscale-[35%]' : 'text-slate-200'}`}
      >
        <PokemonAvatar slug={slug} size="xs" />
        <span className={compact ? 'text-[11px] text-slate-300' : 'text-xs text-slate-200'}>
          {name}
        </span>
        {statusBadge}
      </div>
    );
  };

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
            aria-label="Tutup panel scouting"
            onClick={onClose}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-[#1a1f2b] text-slate-200 hover:text-white border border-[#3a4459]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {draftContext && (
          <div
            className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
              draftContext.activeSlotLabel
                ? draftContext.activePhase === 'ban'
                  ? 'bg-red-950/25 border-red-500/40 text-red-200'
                  : 'bg-purple-950/25 border-purple-500/40 text-purple-200'
                : 'bg-[#0c0e12] border-[#232836] text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {draftContext.activeSlotLabel ? (
                <>
                  <Swords className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    Slot Aktif: <strong className="text-white">{draftContext.activeSlotLabel}</strong>. Klik hero tersedia untuk langsung {draftContext.activePhase === 'ban' ? 'Ban' : 'Pick'}
                  </span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Draft selesai (10/10). Klik slot di papan draft jika ingin mengganti hero.</span>
                </>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5">
          <div className="p-3 rounded-lg bg-[#0c0e12] border border-purple-500/35">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-400 mb-2">
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" /> Target Bans: First Pick (Ungu)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(team.firstPickBans || []).length > 0 ? (
                team.firstPickBans.map((slug) => renderHeroChip(slug))
              ) : (
                <span className="text-xs text-slate-400">Belum diatur.</span>
              )}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#0c0e12] border border-orange-500/35">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-400 mb-2">
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" /> Target Bans: Second Pick (Oren)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(team.secondPickBans || []).length > 0 ? (
                team.secondPickBans.map((slug) => renderHeroChip(slug))
              ) : (
                <span className="text-xs text-slate-400">Belum diatur.</span>
              )}
            </div>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
            5 Player &amp; Priority Pick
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
                <div className="space-y-1 text-[10px]">
                  {pl.priorityPicks.mustBan.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="w-9 text-red-400 font-semibold shrink-0">
                        {team.isMyTeam ? 'MAIN:' : 'BAN:'}
                      </span>
                      {pl.priorityPicks.mustBan.map((s) => renderHeroChip(s, true))}
                    </div>
                  )}
                  {pl.priorityPicks.primary.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="w-9 text-orange-400 font-semibold shrink-0">PRIO:</span>
                      {pl.priorityPicks.primary.map((s) => renderHeroChip(s, true))}
                    </div>
                  )}
                  {pl.priorityPicks.comfort.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="w-9 text-slate-400 font-semibold shrink-0">FLEX:</span>
                      {pl.priorityPicks.comfort.map((s) => renderHeroChip(s, true))}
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
