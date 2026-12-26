import { Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import type { ScoutedPlayerProfile } from '../../types/player';
import type { RivalTeam } from '../../types/rival';
import { derivePoolStatsForSync } from '../../utils/playerMetrics';
import { suggestPoolTiersFromStats } from '../../utils/uniteApiParser';
import { PokemonAvatar } from '../PokemonAvatar';

interface SyncToNotesModalProps {
  profile: ScoutedPlayerProfile;
  myTeam: RivalTeam;
  rivalTeams: RivalTeam[];
  onConfirm: (params: {
    teamId: string;
    playerId: string;
    syncIgn: boolean;
    syncPool: boolean;
  }) => void;
  onClose: () => void;
}

export function SyncToNotesModal({
  profile,
  myTeam,
  rivalTeams,
  onConfirm,
  onClose,
}: SyncToNotesModalProps) {
  const allTeams = useMemo(() => [myTeam, ...rivalTeams], [myTeam, rivalTeams]);
  const [teamId, setTeamId] = useState<string>(
    () => profile.linkedTeamId || rivalTeams[0]?.id || myTeam.id
  );
  const selectedTeam = allTeams.find((t) => t.id === teamId) || allTeams[0];
  const [playerId, setPlayerId] = useState<string>(
    () =>
      profile.linkedPlayerId && selectedTeam.players.some((p) => p.id === profile.linkedPlayerId)
        ? profile.linkedPlayerId
        : selectedTeam.players[0]?.id || ''
  );
  const effectiveStats = useMemo(() => derivePoolStatsForSync(profile), [profile]);
  const [syncIgn, setSyncIgn] = useState(true);
  const [syncPool, setSyncPool] = useState(effectiveStats.length > 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const suggested = useMemo(
    () => suggestPoolTiersFromStats(effectiveStats),
    [effectiveStats]
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-md sm:rounded-md bg-[#10131a] border-t sm:border border-[#5c6882] p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#1f2533]">
          <div>
            <h3 className="font-display font-bold text-lg text-[#f8fafc] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#b794ff]" aria-hidden="true" />
              Kirim ke Notes Tim LCQ
            </h3>
            <p className="text-xs text-[#9aa5b8] mt-0.5">
              Tautkan profil <strong className="text-[#f8fafc]">{profile.ign}</strong> ke slot player agar terhubung ke Live Draft Helper.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog kirim ke Notes"
            onClick={onClose}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded bg-[#141821] border border-[#5c6882] text-[#d4dce8]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label htmlFor="sync-team-select" className="text-[11px] font-semibold text-[#d4dce8] block mb-1">
              Pilih Tim Tujuan
            </label>
            <select
              id="sync-team-select"
              value={teamId}
              onChange={(e) => {
                const nextId = e.target.value;
                setTeamId(nextId);
                const nextTeam = allTeams.find((t) => t.id === nextId);
                if (nextTeam?.players[0]) setPlayerId(nextTeam.players[0].id);
              }}
              className="w-full h-9 px-2.5 rounded bg-[#141821] border border-[#5c6882] text-xs text-[#f8fafc]"
            >
              {allTeams.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.tag}] {t.name} {t.id === myTeam.id ? '(Tim Saya)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sync-player-select" className="text-[11px] font-semibold text-[#d4dce8] block mb-1">
              Pilih Slot Player
            </label>
            <select
              id="sync-player-select"
              value={playerId}
              onChange={(e) => setPlayerId(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-[#141821] border border-[#5c6882] text-xs text-[#f8fafc]"
            >
              {selectedTeam.players.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.slotNumber}. {pl.ign} ({pl.role})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-[#d4dce8]">
              <input
                type="checkbox"
                checked={syncIgn}
                onChange={(e) => setSyncIgn(e.target.checked)}
                className="accent-[#6d3be8]"
              />
              Perbarui IGN &amp; UniteAPI ID di slot player tersebut
            </label>
            <label className="flex items-center gap-2 text-xs text-[#d4dce8]">
              <input
                type="checkbox"
                disabled={effectiveStats.length === 0}
                checked={syncPool && effectiveStats.length > 0}
                onChange={(e) => setSyncPool(e.target.checked)}
                className="accent-[#6d3be8]"
              />
              Sinkronkan Pool otomatis dari {profile.pokemonStats.length > 0 ? 'Season Pokemon' : '20 Match Terakhir'} ({effectiveStats.length} hero)
            </label>
          </div>

          {syncPool && effectiveStats.length > 0 && (
            <div className="p-3 rounded bg-[#141821] border border-[#1f2533] space-y-2">
              {(
                [
                  { label: 'BAN / MAIN', list: suggested.mustBan, cls: 'text-[#f88996]' },
                  { label: 'PRIO', list: suggested.primary, cls: 'text-[#f2a866]' },
                  { label: 'FLEX', list: suggested.comfort, cls: 'text-[#d4dce8]' },
                ] as const
              ).map((tier) => (
                <div key={tier.label} className="flex items-center gap-2">
                  <span className={`w-16 text-[10px] font-bold shrink-0 ${tier.cls}`}>
                    {tier.label}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {tier.list.length > 0 ? (
                      tier.list.map((slug) => (
                        <span
                          key={slug}
                          className="inline-flex items-center gap-1 pr-1.5 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[10px] text-[#d4dce8]"
                        >
                          <PokemonAvatar slug={slug} size="xs" />
                          {POKEMON_BY_SLUG[slug]?.displayName}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-[#9aa5b8]">-</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#1f2533]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-3 py-1.5 rounded bg-[#141821] border border-[#5c6882] text-xs font-medium text-[#d4dce8]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm({ teamId, playerId, syncIgn, syncPool: syncPool && effectiveStats.length > 0 });
              onClose();
            }}
            className="min-h-[38px] px-4 py-1.5 rounded bg-[#6d3be8] hover:bg-[#7b4df0] text-xs font-semibold text-white"
          >
            Simpan &amp; Tautkan
          </button>
        </div>
      </div>
    </div>
  );
}
