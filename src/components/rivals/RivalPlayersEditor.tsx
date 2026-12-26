import { Plus, UserSearch, X } from 'lucide-react';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import type { PlayerRole, RivalPlayer, RivalTeam } from '../../types/rival';
import { PokemonAvatar } from '../PokemonAvatar';

const PLAYER_ROLES: PlayerRole[] = [
  'Supporter',
  'Top Lane',
  'Jungle',
  'Bottom Lane',
  'Defender',
  'Flex',
];

interface RivalPlayersEditorProps {
  team: RivalTeam;
  isMyTeam: boolean;
  onUpdatePlayer: (playerId: string, updater: (p: RivalPlayer) => RivalPlayer) => void;
  onOpenPlayerPicker: (playerId: string, tier: 'mustBan' | 'primary' | 'comfort', title: string) => void;
  onOpenPlayerProfile?: (player: RivalPlayer, team: RivalTeam) => void;
}

export function RivalPlayersEditor({
  team,
  isMyTeam,
  onUpdatePlayer,
  onOpenPlayerPicker,
  onOpenPlayerProfile,
}: RivalPlayersEditorProps) {
  const tiers = isMyTeam
    ? ([
        { key: 'mustBan', short: 'MAIN', full: 'Signature / Main Pick', color: 'text-purple-400' },
        { key: 'primary', short: 'PRIO', full: 'Priority Pick', color: 'text-orange-400' },
        { key: 'comfort', short: 'FLEX', full: 'Comfort / Flex', color: 'text-slate-300' },
      ] as const)
    : ([
        { key: 'mustBan', short: 'BAN', full: 'Must Ban', color: 'text-red-400' },
        { key: 'primary', short: 'PRIO', full: 'Priority Pick', color: 'text-orange-400' },
        { key: 'comfort', short: 'FLEX', full: 'Comfort / Flex', color: 'text-slate-300' },
      ] as const);

  return (
    <div className="rounded-md border border-[#1f2533] bg-[#10131a] p-3.5 sm:p-4">
      <h3 className="font-display font-bold text-base text-white mb-3">
        Daftar 5 Player &amp; Tabel Priority Pick (Supp · Top · Jungle · Bottom · Defender)
      </h3>

      <div className="lg:hidden space-y-3">
        {team.players.map((pl) => (
          <div
            key={`m-${pl.id}`}
            className="p-3 rounded bg-[#141821] border border-[#1f2533] space-y-3"
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded bg-[#1a1f2b] text-[11px] font-bold text-slate-300 flex items-center justify-center shrink-0">
                {pl.slotNumber}
              </span>
              <input
                type="text"
                aria-label={`IGN Player ${pl.slotNumber}`}
                value={pl.ign}
                onChange={(e) => onUpdatePlayer(pl.id, (p) => ({ ...p, ign: e.target.value }))}
                placeholder={`IGN Player ${pl.slotNumber}`}
                className="flex-1 min-w-0 h-10 px-2.5 rounded-lg bg-[#13161d] border border-[#3a4459] text-sm font-semibold text-white"
              />
              <select
                aria-label={`Role Player ${pl.slotNumber}`}
                value={pl.role}
                onChange={(e) =>
                  onUpdatePlayer(pl.id, (p) => ({ ...p, role: e.target.value as PlayerRole }))
                }
                className="h-10 px-2 rounded-lg bg-[#13161d] border border-[#3a4459] text-xs font-medium text-slate-100 shrink-0"
              >
                {PLAYER_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                aria-label={`UniteAPI ID Player ${pl.slotNumber}`}
                value={pl.uniteApiId || ''}
                onChange={(e) =>
                  onUpdatePlayer(pl.id, (p) => ({ ...p, uniteApiId: e.target.value }))
                }
                placeholder="UniteAPI ID / Link (opsional)..."
                className="flex-1 min-w-0 h-9 px-2.5 rounded bg-[#10131a] border border-[#5c6882] text-[11px] text-[#d4dce8] font-mono"
              />
              {onOpenPlayerProfile && (
                <button
                  type="button"
                  onClick={() => onOpenPlayerProfile(pl, team)}
                  aria-label={`Buka profil ${pl.ign || `Player ${pl.slotNumber}`} di Cari Pemain`}
                  className="flex items-center gap-1 h-9 px-2.5 rounded bg-[#10131a] hover:bg-[#1b212e] border border-[#5c6882] text-[11px] font-medium text-[#b794ff] shrink-0"
                >
                  <UserSearch className="w-3.5 h-3.5" aria-hidden="true" /> Profil
                </button>
              )}
            </div>

            <div className="space-y-2">
              {tiers.map(({ key, short, full, color }) => {
                const list = pl.priorityPicks[key];
                return (
                  <div key={key} className="flex items-start gap-2">
                    <span
                      className={`w-10 pt-3 text-[10px] font-bold uppercase tracking-wider shrink-0 ${color}`}
                    >
                      {short}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 flex-1">
                      {list.map((slug) => (
                        <div key={slug} className="relative">
                          <PokemonAvatar slug={slug} size="md" />
                          <button
                            type="button"
                            aria-label={`Hapus ${POKEMON_BY_SLUG[slug]?.displayName || slug} dari ${full}`}
                            onClick={() =>
                              onUpdatePlayer(pl.id, (p) => ({
                                ...p,
                                priorityPicks: {
                                  ...p.priorityPicks,
                                  [key]: p.priorityPicks[key].filter((s) => s !== slug),
                                },
                              }))
                            }
                            className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#13161d] border border-slate-400 text-slate-100 flex items-center justify-center"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        aria-label={`Tambah ${full} untuk ${pl.ign || `Player ${pl.slotNumber}`}`}
                        onClick={() =>
                          onOpenPlayerPicker(
                            pl.id,
                            key,
                            `${pl.ign || `Player ${pl.slotNumber}`}: ${full}`
                          )
                        }
                        className="w-11 h-11 rounded-lg border border-dashed border-[#4b566e] text-slate-300 flex items-center justify-center"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <textarea
              rows={3}
              aria-label={`Catatan Player ${pl.slotNumber}`}
              value={pl.playerNotes}
              onChange={(e) => onUpdatePlayer(pl.id, (p) => ({ ...p, playerNotes: e.target.value }))}
              placeholder="Catat kebiasaan lane, item favorit, timing rotasi, posisi teamfight..."
              className="w-full px-3 py-2 rounded-lg bg-[#13161d] border border-[#3a4459] text-sm text-slate-200 leading-relaxed resize-y"
            />
          </div>
        ))}
      </div>

      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-[#232836] text-[11px] uppercase tracking-wider text-slate-400">
              <th className="py-2 pr-3 w-44">Player &amp; Role</th>
              <th className="py-2 px-3 w-[360px]">Priority Pick Pool</th>
              <th className="py-2 pl-3">Catatan Player</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#232836] text-xs">
            {team.players.map((pl) => (
              <tr key={pl.id} className="align-top">
                <td className="py-3 pr-3 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded bg-[#1a1f2b] text-[10px] font-bold text-slate-400 flex items-center justify-center shrink-0">
                      {pl.slotNumber}
                    </span>
                    <input
                      type="text"
                      aria-label={`IGN Player ${pl.slotNumber}`}
                      value={pl.ign}
                      onChange={(e) => onUpdatePlayer(pl.id, (p) => ({ ...p, ign: e.target.value }))}
                      placeholder={`IGN Player ${pl.slotNumber}`}
                      className="w-full px-2.5 py-1.5 rounded bg-[#141821] border border-[#5c6882] text-xs font-semibold text-[#f8fafc]"
                    />
                  </div>
                  <select
                    aria-label={`Role Player ${pl.slotNumber}`}
                    value={pl.role}
                    onChange={(e) =>
                      onUpdatePlayer(pl.id, (p) => ({ ...p, role: e.target.value as PlayerRole }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-[#141821] border border-[#5c6882] text-xs font-medium text-[#d4dce8]"
                  >
                    {PLAYER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      aria-label={`UniteAPI ID Player ${pl.slotNumber}`}
                      value={pl.uniteApiId || ''}
                      onChange={(e) =>
                        onUpdatePlayer(pl.id, (p) => ({ ...p, uniteApiId: e.target.value }))
                      }
                      placeholder="UniteAPI ID..."
                      className="w-full min-w-0 px-2 py-1 rounded bg-[#141821] border border-[#5c6882] text-[10px] font-mono text-[#d4dce8]"
                    />
                    {onOpenPlayerProfile && (
                      <button
                        type="button"
                        onClick={() => onOpenPlayerProfile(pl, team)}
                        title="Cari di Profil Pemain"
                        aria-label={`Buka profil ${pl.ign || `Player ${pl.slotNumber}`} di Cari Pemain`}
                        className="p-1.5 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-[#b794ff] shrink-0"
                      >
                        <UserSearch className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </td>

                <td className="py-3 px-3">
                  <div className="space-y-1.5">
                    {tiers.map(({ key, short, full, color }) => {
                      const list = pl.priorityPicks[key];
                      return (
                        <div key={key} className="flex items-center gap-1.5">
                          <span
                            className={`w-9 text-[10px] font-bold uppercase tracking-wider shrink-0 ${color}`}
                          >
                            {short}
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            {list.map((slug) => (
                              <div key={slug} className="relative group">
                                <PokemonAvatar slug={slug} size="md" />
                                <button
                                  type="button"
                                  aria-label={`Hapus ${POKEMON_BY_SLUG[slug]?.displayName || slug}`}
                                  onClick={() =>
                                    onUpdatePlayer(pl.id, (p) => ({
                                      ...p,
                                      priorityPicks: {
                                        ...p.priorityPicks,
                                        [key]: p.priorityPicks[key].filter((s) => s !== slug),
                                      },
                                    }))
                                  }
                                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0c0e12] border border-slate-600 text-slate-300 hover:text-red-400 flex sm:hidden sm:group-hover:flex items-center justify-center cursor-pointer"
                                >
                                  <X className="w-2.5 h-2.5" aria-hidden="true" />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              aria-label={`Tambah ${full} untuk ${pl.ign || `Player ${pl.slotNumber}`}`}
                              onClick={() =>
                                onOpenPlayerPicker(
                                  pl.id,
                                  key,
                                  `${pl.ign || `Player ${pl.slotNumber}`}: ${full}`
                                )
                              }
                              className="w-10 h-10 rounded-lg border border-dashed border-[#2d3548] hover:border-slate-400 text-slate-500 hover:text-slate-200 flex items-center justify-center cursor-pointer"
                              title={`Tambah ${full}`}
                            >
                              <Plus className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </td>

                <td className="py-3 pl-3">
                  <textarea
                    rows={5}
                    aria-label={`Catatan Player ${pl.slotNumber}`}
                    value={pl.playerNotes}
                    onChange={(e) =>
                      onUpdatePlayer(pl.id, (p) => ({ ...p, playerNotes: e.target.value }))
                    }
                    placeholder="Catat kebiasaan lane, item favorit, timing rotasi, posisi teamfight..."
                    className="w-full px-3 py-2 rounded bg-[#141821] border border-[#5c6882] text-sm text-[#d4dce8] leading-relaxed resize-y"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
