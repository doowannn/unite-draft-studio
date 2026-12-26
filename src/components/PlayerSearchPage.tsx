import { AlertTriangle, ExternalLink, Search, UserSearch } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SavedDraft } from '../types/draft';
import type { PlayerMatchEntry, PlayerPokemonStat, ScoutedPlayerProfile } from '../types/player';
import type { RivalTeam } from '../types/rival';
import { lookupUniteApiPlayer } from '../utils/playerLookup';
import {
  buildUniteApiUrl,
  extractUniteApiId,
  suggestPoolTiersFromStats,
  type SmartPasteResult,
} from '../utils/uniteApiParser';
import { PlayerMatchHistoryColumn } from './players/PlayerMatchHistoryColumn';
import { PlayerPokemonStatsColumn } from './players/PlayerPokemonStatsColumn';
import { PlayerProfileHeader } from './players/PlayerProfileHeader';
import { SmartPasteModal } from './players/SmartPasteModal';
import { SyncToNotesModal } from './players/SyncToNotesModal';

interface PendingLookup {
  query: string;
  teamId?: string;
  playerId?: string;
  ign?: string;
  nonce: number;
}

interface PlayerSearchPageProps {
  myTeam: RivalTeam;
  rivalTeams: RivalTeam[];
  scoutedPlayers: ScoutedPlayerProfile[];
  savedDrafts: SavedDraft[];
  pendingLookup: PendingLookup | null;
  onClearPendingLookup: () => void;
  onChangeScoutedPlayers: (next: ScoutedPlayerProfile[]) => void;
  onChangeMyTeam: (next: RivalTeam) => void;
  onChangeRivalTeams: (next: RivalTeam[]) => void;
  onOpenDraftInSimulator: (draft: SavedDraft) => void;
  onNotify: (msg: string) => void;
}

interface LookupNotice {
  type: 'info' | 'warning';
  message: string;
  profileUrl?: string;
}

export function PlayerSearchPage({
  myTeam,
  rivalTeams,
  scoutedPlayers,
  savedDrafts,
  pendingLookup,
  onClearPendingLookup,
  onChangeScoutedPlayers,
  onChangeMyTeam,
  onChangeRivalTeams,
  onOpenDraftInSimulator,
  onNotify,
}: PlayerSearchPageProps) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(() => scoutedPlayers[0]?.id || '');
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<LookupNotice | null>(null);
  const [mobileSection, setMobileSection] = useState<'stats' | 'matches'>('stats');
  const [showSmartPaste, setShowSmartPaste] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const handledNonceRef = useRef<number | null>(null);

  const allTeams = useMemo(() => [myTeam, ...rivalTeams], [myTeam, rivalTeams]);

  const activeProfile = useMemo(
    () => scoutedPlayers.find((p) => p.id === selectedId) || scoutedPlayers[0] || null,
    [scoutedPlayers, selectedId]
  );

  const linkedTeam = useMemo(
    () =>
      activeProfile?.linkedTeamId
        ? allTeams.find((t) => t.id === activeProfile.linkedTeamId) || null
        : null,
    [activeProfile, allTeams]
  );
  const linkedPlayer = useMemo(
    () =>
      linkedTeam && activeProfile?.linkedPlayerId
        ? linkedTeam.players.find((pl) => pl.id === activeProfile.linkedPlayerId) || null
        : null,
    [linkedTeam, activeProfile]
  );

  const rosterMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const entries: {
      key: string;
      team: RivalTeam;
      playerName: string;
      playerId: string;
      role: string;
      uniteApiId?: string;
    }[] = [];
    for (const t of allTeams) {
      for (const pl of t.players) {
        if (!q) {
          if (pl.uniteApiId) {
            entries.push({
              key: `${t.id}-${pl.id}`,
              team: t,
              playerName: pl.ign,
              playerId: pl.id,
              role: pl.role,
              uniteApiId: pl.uniteApiId,
            });
          }
          continue;
        }
        const hay = `${pl.ign} ${t.name} ${t.tag} ${pl.role} ${pl.uniteApiId || ''}`.toLowerCase();
        if (hay.includes(q)) {
          entries.push({
            key: `${t.id}-${pl.id}`,
            team: t,
            playerName: pl.ign,
            playerId: pl.id,
            role: pl.role,
            uniteApiId: pl.uniteApiId,
          });
        }
      }
    }
    return entries.slice(0, 8);
  }, [allTeams, query]);

  const savedMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scoutedPlayers;
    return scoutedPlayers.filter((p) =>
      `${p.ign} ${p.trainerId} ${p.rank || ''}`.toLowerCase().includes(q)
    );
  }, [scoutedPlayers, query]);

  const upsertProfile = useCallback(
    (nextProfile: ScoutedPlayerProfile) => {
      const exists = scoutedPlayers.some((p) => p.id === nextProfile.id);
      const next = exists
        ? scoutedPlayers.map((p) => (p.id === nextProfile.id ? nextProfile : p))
        : [nextProfile, ...scoutedPlayers];
      onChangeScoutedPlayers(next);
      setSelectedId(nextProfile.id);
    },
    [scoutedPlayers, onChangeScoutedPlayers]
  );

  const performLookup = useCallback(
    async (
      rawQuery: string,
      opts?: {
        teamId?: string;
        playerId?: string;
        fallbackIgn?: string;
        isRefresh?: boolean;
      }
    ) => {
      const cleaned = rawQuery.trim();
      if (!cleaned) return;
      const extractedId = extractUniteApiId(cleaned);

      if (!extractedId) {
        const localHit = scoutedPlayers.find(
          (p) =>
            p.ign.toLowerCase().includes(cleaned.toLowerCase()) ||
            p.trainerId.toLowerCase().includes(cleaned.toLowerCase())
        );
        if (localHit) {
          setSelectedId(localHit.id);
          setNotice(null);
          return;
        }
        if (opts?.teamId && opts?.playerId) {
          const stubId = `sp-local-${opts.teamId}-${opts.playerId}`;
          const existing = scoutedPlayers.find((p) => p.id === stubId);
          const profile: ScoutedPlayerProfile = existing || {
            id: stubId,
            trainerId: '',
            ign: opts.fallbackIgn || cleaned,
            linkedTeamId: opts.teamId,
            linkedPlayerId: opts.playerId,
            pokemonStats: [],
            matches: [],
            notes: '',
            updatedAt: new Date().toISOString(),
          };
          upsertProfile(profile);
          setNotice({
            type: 'info',
            message:
              'Pemain ini belum memiliki Trainer ID UniteAPI. Tambahkan ID di Notes Tim LCQ atau ketik ID/link UniteAPI di kolom pencarian.',
          });
          return;
        }
        setNotice({
          type: 'warning',
          message:
            'Tidak ditemukan di daftar lokal. Untuk lookup UniteAPI, masukkan Trainer ID angka (contoh: 10144190353600969420) atau link uniteapi.dev/en/p/{id}.',
        });
        return;
      }

      if (opts?.isRefresh) setRefreshing(true);
      else setSearching(true);
      setNotice(null);

      const res = await lookupUniteApiPlayer(extractedId);
      setSearching(false);
      setRefreshing(false);

      const existing = scoutedPlayers.find(
        (p) =>
          p.trainerId === extractedId ||
          (opts?.playerId && p.linkedPlayerId === opts.playerId && p.linkedTeamId === opts.teamId)
      );

      if (res.ok) {
        const merged: ScoutedPlayerProfile = {
          id: existing?.id || `sp-${res.profile.trainerId}`,
          trainerId: res.profile.trainerId,
          ign: res.profile.ign,
          level: res.profile.level,
          rank: res.profile.rank,
          battles: res.profile.battles,
          wins: res.profile.wins,
          winRate: res.profile.winRate,
          linkedTeamId: opts?.teamId || existing?.linkedTeamId,
          linkedPlayerId: opts?.playerId || existing?.linkedPlayerId,
          pokemonStats: existing?.pokemonStats || [],
          matches: existing?.matches || [],
          notes: existing?.notes || '',
          lastFetchedAt: res.profile.fetchedAt,
          updatedAt: new Date().toISOString(),
        };
        upsertProfile(merged);
        onNotify(`Profil ${merged.ign} dimuat dari UniteAPI.`);
      } else {
        const fallbackProfile: ScoutedPlayerProfile = existing || {
          id: `sp-${extractedId}`,
          trainerId: extractedId,
          ign: opts?.fallbackIgn || `Trainer ${extractedId.slice(0, 8)}`,
          linkedTeamId: opts?.teamId,
          linkedPlayerId: opts?.playerId,
          pokemonStats: [],
          matches: [],
          notes: '',
          updatedAt: new Date().toISOString(),
        };
        if (res.reason !== 'not_found' || existing) {
          upsertProfile(fallbackProfile);
        }
        setNotice({
          type: 'warning',
          message: res.message,
          profileUrl: res.profileUrl || buildUniteApiUrl(extractedId),
        });
      }
    },
    [scoutedPlayers, upsertProfile, onNotify]
  );

  useEffect(() => {
    if (!pendingLookup || handledNonceRef.current === pendingLookup.nonce) return;
    handledNonceRef.current = pendingLookup.nonce;
    setQuery(pendingLookup.query);
    void performLookup(pendingLookup.query, {
      teamId: pendingLookup.teamId,
      playerId: pendingLookup.playerId,
      fallbackIgn: pendingLookup.ign,
    });
    onClearPendingLookup();
  }, [pendingLookup, performLookup, onClearPendingLookup]);

  const handleApplySmartPaste = (result: SmartPasteResult, mode: 'merge' | 'replace') => {
    if (!activeProfile) return;
    const statsMap = new Map<string, PlayerPokemonStat>();
    if (mode === 'merge') {
      for (const s of activeProfile.pokemonStats) statsMap.set(s.slug, s);
    }
    for (const s of result.pokemonStats) statsMap.set(s.slug, s);

    const nextMatches: PlayerMatchEntry[] =
      mode === 'replace'
        ? result.matches
        : [...result.matches, ...activeProfile.matches].slice(0, 100);

    const nextProfile: ScoutedPlayerProfile = {
      ...activeProfile,
      level: result.profilePatch.level ?? activeProfile.level,
      rank: result.profilePatch.rank ?? activeProfile.rank,
      battles: result.profilePatch.battles ?? activeProfile.battles,
      wins: result.profilePatch.wins ?? activeProfile.wins,
      winRate: result.profilePatch.winRate ?? activeProfile.winRate,
      pokemonStats: Array.from(statsMap.values()).sort((a, b) => b.games - a.games),
      matches: nextMatches,
      updatedAt: new Date().toISOString(),
    };
    upsertProfile(nextProfile);
    onNotify(
      `Smart Paste diterapkan: ${result.pokemonStats.length} hero, ${result.matches.length} match.`
    );
  };

  const handleAddStat = (stat: PlayerPokemonStat) => {
    if (!activeProfile) return;
    const nextStats = [
      ...activeProfile.pokemonStats.filter((s) => s.slug !== stat.slug),
      stat,
    ].sort((a, b) => b.games - a.games);
    upsertProfile({ ...activeProfile, pokemonStats: nextStats, updatedAt: new Date().toISOString() });
  };

  const handleRemoveStat = (slug: string) => {
    if (!activeProfile) return;
    upsertProfile({
      ...activeProfile,
      pokemonStats: activeProfile.pokemonStats.filter((s) => s.slug !== slug),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddMatch = (match: PlayerMatchEntry) => {
    if (!activeProfile) return;
    upsertProfile({
      ...activeProfile,
      matches: [match, ...activeProfile.matches].slice(0, 100),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRemoveMatch = (matchId: string) => {
    if (!activeProfile) return;
    upsertProfile({
      ...activeProfile,
      matches: activeProfile.matches.filter((m) => m.id !== matchId),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDeleteProfile = () => {
    if (!activeProfile) return;
    const next = scoutedPlayers.filter((p) => p.id !== activeProfile.id);
    onChangeScoutedPlayers(next);
    setSelectedId(next[0]?.id || '');
    setNotice(null);
    onNotify(`Profil ${activeProfile.ign} dihapus.`);
  };

  const handleSyncToNotes = (params: {
    teamId: string;
    playerId: string;
    syncIgn: boolean;
    syncPool: boolean;
  }) => {
    if (!activeProfile) return;
    const tiers = suggestPoolTiersFromStats(activeProfile.pokemonStats);
    const patchTeam = (team: RivalTeam): RivalTeam => ({
      ...team,
      updatedAt: new Date().toISOString(),
      players: team.players.map((pl) => {
        if (pl.id !== params.playerId) return pl;
        return {
          ...pl,
          ign: params.syncIgn ? activeProfile.ign : pl.ign,
          uniteApiId: params.syncIgn && activeProfile.trainerId ? activeProfile.trainerId : pl.uniteApiId,
          priorityPicks: params.syncPool
            ? {
                mustBan: tiers.mustBan,
                primary: tiers.primary,
                comfort: tiers.comfort,
              }
            : pl.priorityPicks,
        };
      }),
    });

    if (params.teamId === myTeam.id) {
      onChangeMyTeam(patchTeam(myTeam));
    } else {
      onChangeRivalTeams(
        rivalTeams.map((t) => (t.id === params.teamId ? patchTeam(t) : t))
      );
    }

    upsertProfile({
      ...activeProfile,
      linkedTeamId: params.teamId,
      linkedPlayerId: params.playerId,
      updatedAt: new Date().toISOString(),
    });
    const targetName = allTeams.find((t) => t.id === params.teamId)?.name || 'Notes Tim LCQ';
    onNotify(`Profil ${activeProfile.ign} ditautkan ke ${targetName}.`);
  };

  return (
    <div className="max-w-[1520px] mx-auto px-3 sm:px-4 py-3 sm:py-5 space-y-4">
      {/* UniteAPI-style Search Bar */}
      <section className="rounded-md border border-[#1f2533] bg-[#10131a] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display font-bold text-xl text-[#f8fafc] flex items-center gap-2">
              <UserSearch className="w-5 h-5 text-[#b794ff]" aria-hidden="true" />
              Cari Pemain (UniteAPI Lookup &amp; Scouting)
            </h1>
            <p className="text-xs text-[#9aa5b8]">
              Masukkan Trainer ID angka, link uniteapi.dev/en/p/id, atau nama pemain dari Notes Tim LCQ.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void performLookup(query);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-[#9aa5b8] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Trainer ID, URL UniteAPI, atau nama pemain"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: 10144190353600969420 atau https://uniteapi.dev/en/p/10144190353600969420"
              className="w-full h-11 pl-9 pr-3 rounded bg-[#141821] border border-[#5c6882] text-sm text-[#f8fafc]"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="h-11 px-6 rounded bg-[#6d3be8] hover:bg-[#7b4df0] disabled:opacity-50 text-sm font-semibold text-white shrink-0 transition-colors"
          >
            {searching ? 'Mencari...' : 'Cari Pemain'}
          </button>
        </form>

        {/* Quick Chips: Saved Profiles & LCQ Players */}
        {(savedMatches.length > 0 || rosterMatches.length > 0) && (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {savedMatches.map((p) => {
                const active = activeProfile?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(p.id);
                      setNotice(null);
                    }}
                    className={`px-2.5 py-1 rounded-[3px] text-[11px] font-semibold border transition-colors ${
                      active
                        ? 'bg-[#6d3be8]/20 border-[#b794ff] text-[#f8fafc]'
                        : 'bg-[#141821] border-[#1f2533] text-[#d4dce8] hover:border-[#5c6882]'
                    }`}
                  >
                    {p.ign}
                    {p.winRate !== undefined && (
                      <span className="ml-1.5 text-[#4ade80] tabular-nums">{p.winRate.toFixed(1)}%</span>
                    )}
                  </button>
                );
              })}

              {rosterMatches.map((rm) => (
                <button
                  key={rm.key}
                  type="button"
                  onClick={() => {
                    const target = rm.uniteApiId || rm.playerName;
                    setQuery(target);
                    void performLookup(target, {
                      teamId: rm.team.id,
                      playerId: rm.playerId,
                      fallbackIgn: rm.playerName,
                    });
                  }}
                  className="px-2.5 py-1 rounded-[3px] bg-[#141821] hover:bg-[#1b212e] border border-[#1f2533] text-[11px] text-[#9aa5b8] hover:text-[#f8fafc]"
                >
                  [{rm.team.tag}] {rm.playerName}
                </button>
              ))}
            </div>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className={`p-3 rounded border text-xs flex flex-wrap items-center justify-between gap-2 ${
              notice.type === 'warning'
                ? 'bg-[#f5b951]/10 border-[#f5b951]/50 text-[#f5b951]'
                : 'bg-[#38bdf8]/10 border-[#38bdf8]/45 text-[#38bdf8]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{notice.message}</span>
            </div>
            {notice.profileUrl && (
              <a
                href={notice.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#10131a] border border-[#5c6882] text-[#f8fafc] font-semibold shrink-0"
              >
                <ExternalLink className="w-3 h-3" aria-hidden="true" /> Buka di UniteAPI
              </a>
            )}
          </div>
        )}
      </section>

      {/* Main UniteAPI Profile Area */}
      {!activeProfile ? (
        <section className="rounded-md border border-[#1f2533] bg-[#10131a] p-8 sm:p-12 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-md bg-[#141821] border border-[#1f2533] flex items-center justify-center mx-auto">
            <UserSearch className="w-6 h-6 text-[#b794ff]" aria-hidden="true" />
          </div>
          <h2 className="font-display font-bold text-lg text-[#f8fafc]">
            Belum Ada Profil Pemain Dipilih
          </h2>
          <p className="text-xs text-[#9aa5b8] max-w-md mx-auto leading-relaxed">
            Masukkan Trainer ID atau tempel URL UniteAPI di kolom pencarian untuk melihat ringkasan akun, menyalin statistik Pokemon via Smart Paste, lalu mengirim hero pool ke Notes Tim LCQ.
          </p>
          <button
            type="button"
            onClick={() => {
              const sampleId = '10144190353600969420';
              setQuery(sampleId);
              void performLookup(sampleId);
            }}
            className="mt-2 inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-semibold text-[#d4dce8]"
          >
            Coba ID Contoh: 10144190353600969420
          </button>
        </section>
      ) : (
        <div className="space-y-4">
          <PlayerProfileHeader
            profile={activeProfile}
            linkedTeam={linkedTeam}
            linkedPlayer={linkedPlayer}
            refreshing={refreshing}
            onRefresh={() =>
              void performLookup(activeProfile.trainerId, {
                teamId: activeProfile.linkedTeamId,
                playerId: activeProfile.linkedPlayerId,
                fallbackIgn: activeProfile.ign,
                isRefresh: true,
              })
            }
            onOpenSmartPaste={() => setShowSmartPaste(true)}
            onOpenSyncNotes={() => setShowSyncModal(true)}
            onDelete={handleDeleteProfile}
            onNotify={onNotify}
          />

          {/* Mobile Section Switcher */}
          <div
            role="tablist"
            aria-label="Pilih bagian profil pemain"
            className="lg:hidden grid grid-cols-2 gap-1.5 p-1 rounded bg-[#10131a] border border-[#1f2533]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileSection === 'stats'}
              onClick={() => setMobileSection('stats')}
              className={`min-h-[40px] rounded-[3px] text-xs font-semibold ${
                mobileSection === 'stats'
                  ? 'bg-[#1b212e] border border-[#5c6882] text-[#f8fafc]'
                  : 'text-[#9aa5b8]'
              }`}
            >
              Pokemon Stats ({activeProfile.pokemonStats.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileSection === 'matches'}
              onClick={() => setMobileSection('matches')}
              className={`min-h-[40px] rounded-[3px] text-xs font-semibold ${
                mobileSection === 'matches'
                  ? 'bg-[#1b212e] border border-[#5c6882] text-[#f8fafc]'
                  : 'text-[#9aa5b8]'
              }`}
            >
              Match History ({activeProfile.matches.length})
            </button>
          </div>

          {/* Desktop 2-Column UniteAPI Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
            <div className={`min-w-0 ${mobileSection === 'stats' ? 'block' : 'hidden lg:block'}`}>
              <PlayerPokemonStatsColumn
                stats={activeProfile.pokemonStats}
                linkedPlayer={linkedPlayer}
                onAddStat={handleAddStat}
                onRemoveStat={handleRemoveStat}
                onOpenSmartPaste={() => setShowSmartPaste(true)}
              />
            </div>

            <div className={`min-w-0 ${mobileSection === 'matches' ? 'block' : 'hidden lg:block'}`}>
              <PlayerMatchHistoryColumn
                matches={activeProfile.matches}
                linkedTeam={linkedTeam}
                savedDrafts={savedDrafts}
                onAddMatch={handleAddMatch}
                onRemoveMatch={handleRemoveMatch}
                onOpenDraftInSimulator={onOpenDraftInSimulator}
                onOpenSmartPaste={() => setShowSmartPaste(true)}
              />
            </div>
          </div>

          {/* Scout Notes for this player */}
          <section className="rounded-md border border-[#1f2533] bg-[#10131a] p-3.5 sm:p-4 space-y-1.5">
            <label
              htmlFor="scouted-player-notes"
              className="font-display font-bold text-sm text-[#f8fafc] block"
            >
              Catatan Scouting ({activeProfile.ign})
            </label>
            <textarea
              id="scouted-player-notes"
              rows={3}
              value={activeProfile.notes}
              onChange={(e) =>
                upsertProfile({
                  ...activeProfile,
                  notes: e.target.value,
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="Catat gaya main, timing rotasi, atau kelemahan lane pemain ini..."
              className="w-full p-2.5 rounded bg-[#141821] border border-[#5c6882] text-xs text-[#d4dce8]"
            />
          </section>
        </div>
      )}

      {showSmartPaste && activeProfile && (
        <SmartPasteModal
          playerIgn={activeProfile.ign}
          onApply={handleApplySmartPaste}
          onClose={() => setShowSmartPaste(false)}
        />
      )}

      {showSyncModal && activeProfile && (
        <SyncToNotesModal
          profile={activeProfile}
          myTeam={myTeam}
          rivalTeams={rivalTeams}
          onConfirm={handleSyncToNotes}
          onClose={() => setShowSyncModal(false)}
        />
      )}
    </div>
  );
}
