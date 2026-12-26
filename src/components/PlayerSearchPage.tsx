import { AlertTriangle, ExternalLink, Search, UserSearch, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SavedDraft } from '../types/draft';
import type {
  MatchModeFilter,
  PlayerMatchEntry,
  PlayerPokemonStat,
  PlayerSearchCandidate,
  ScoutedPlayerProfile,
} from '../types/player';
import type { RivalTeam } from '../types/rival';
import { lookupUniteApiPlayer } from '../utils/playerLookup';
import { computeModeRecentSummary, derivePoolStatsForSync } from '../utils/playerMetrics';
import {
  buildUniteApiSearchUrl,
  buildUniteApiUrl,
  classifyPlayerQuery,
  suggestPoolTiersFromStats,
  type SmartPasteResult,
} from '../utils/uniteApiParser';
import { PlayerMatchHistoryColumn } from './players/PlayerMatchHistoryColumn';
import { PlayerOverviewStrip, type OverviewScope } from './players/PlayerOverviewStrip';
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

interface SearchCandidatesState {
  query: string;
  searchUrl: string;
  candidates: PlayerSearchCandidate[];
}

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return 'UN';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  return Array.from(clean).slice(0, 2).join('').toUpperCase();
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
  const [activeMode, setActiveMode] = useState<MatchModeFilter>('All');
  const [overviewScope, setOverviewScope] = useState<OverviewScope>('recent20');
  const [selectedHeroSlug, setSelectedHeroSlug] = useState<string | null>(null);
  const [showAddMatchForm, setShowAddMatchForm] = useState(false);
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<LookupNotice | null>(null);
  const [searchResults, setSearchResults] = useState<SearchCandidatesState | null>(null);
  const [mobileSection, setMobileSection] = useState<'stats' | 'matches'>('stats');
  const [showSmartPaste, setShowSmartPaste] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const handledNonceRef = useRef<number | null>(null);

  const allTeams = useMemo(() => [myTeam, ...rivalTeams], [myTeam, rivalTeams]);

  const activeProfile = useMemo(
    () => scoutedPlayers.find((p) => p.id === selectedId) || scoutedPlayers[0] || null,
    [scoutedPlayers, selectedId]
  );

  const handleChangeMode = useCallback((mode: MatchModeFilter) => {
    setActiveMode(mode);
    setSelectedHeroSlug(null);
  }, []);

  const handleSelectProfile = useCallback((id: string) => {
    setSelectedId(id);
    setSelectedHeroSlug(null);
    setNotice(null);
  }, []);

  const recentSummary = useMemo(
    () => computeModeRecentSummary(activeProfile?.matches || [], activeMode, 20),
    [activeProfile?.matches, activeMode]
  );

  const favoriteSlug = useMemo(() => {
    if (!activeProfile) return undefined;
    return (
      activeProfile.favoritePokemonSlug ||
      recentSummary.mostUsedPokemon[0]?.slug ||
      activeProfile.pokemonStats[0]?.slug
    );
  }, [activeProfile, recentSummary.mostUsedPokemon]);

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
    const q = query.trim().toLowerCase().replace(/^#/, '');
    if (!q) return scoutedPlayers;
    return scoutedPlayers.filter((p) =>
      `${p.ign} ${p.trainerId} ${p.shortUid || ''} ${p.rank || ''}`.toLowerCase().includes(q)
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
        masterPointsHint?: number;
        isRefresh?: boolean;
      }
    ) => {
      const cleaned = rawQuery.trim();
      if (!cleaned) return;
      const classified = classifyPlayerQuery(cleaned);

      if (classified.kind === 'invalid') {
        setNotice({ type: 'warning', message: classified.message });
        return;
      }

      if (opts?.isRefresh) setRefreshing(true);
      else setSearching(true);
      setNotice(null);
      if (!opts?.isRefresh) setSearchResults(null);

      const res = await lookupUniteApiPlayer(cleaned);
      setSearching(false);
      setRefreshing(false);

      if (res.ok && res.mode === 'candidates') {
        setSearchResults({
          query: res.query,
          searchUrl: res.searchUrl,
          candidates: res.candidates,
        });
        return;
      }

      if (res.ok && res.mode === 'profile') {
        setSearchResults(null);
        const existing = scoutedPlayers.find(
          (p) =>
            p.trainerId === res.profile.trainerId ||
            (opts?.playerId &&
              p.linkedPlayerId === opts.playerId &&
              p.linkedTeamId === opts.teamId)
        );
        const merged: ScoutedPlayerProfile = {
          id: existing?.id || `sp-${res.profile.trainerId}`,
          trainerId: res.profile.trainerId,
          shortUid: res.profile.shortUid ?? existing?.shortUid,
          ign: res.profile.ign,
          guild: existing?.guild,
          level: res.profile.level,
          rank: res.profile.rank,
          rankSubtitle: existing?.rankSubtitle,
          masterPoints: res.profile.masterPoints ?? opts?.masterPointsHint ?? existing?.masterPoints,
          favoritePokemonSlug: existing?.favoritePokemonSlug,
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
        return;
      }

      if (classified.kind === 'direct_id') {
        const existing = scoutedPlayers.find(
          (p) =>
            p.trainerId === classified.trainerId ||
            (opts?.playerId &&
              p.linkedPlayerId === opts.playerId &&
              p.linkedTeamId === opts.teamId)
        );
        if (res.reason !== 'not_found' || existing) {
          upsertProfile(
            existing || {
              id: `sp-${classified.trainerId}`,
              trainerId: classified.trainerId,
              ign: opts?.fallbackIgn || `Trainer ${classified.trainerId.slice(0, 8)}`,
              linkedTeamId: opts?.teamId,
              linkedPlayerId: opts?.playerId,
              pokemonStats: [],
              matches: [],
              notes: '',
              updatedAt: new Date().toISOString(),
            }
          );
        }
      } else {
        const localHit = scoutedPlayers.find(
          (p) =>
            p.ign.toLowerCase().includes(cleaned.toLowerCase()) ||
            (p.shortUid && p.shortUid.toLowerCase() === cleaned.replace(/^#/, '').toLowerCase())
        );
        if (localHit) {
          setSelectedId(localHit.id);
        } else if (opts?.teamId && opts?.playerId) {
          const stubId = `sp-local-${opts.teamId}-${opts.playerId}`;
          const existing = scoutedPlayers.find((p) => p.id === stubId);
          upsertProfile(
            existing || {
              id: stubId,
              trainerId: '',
              ign: opts.fallbackIgn || cleaned,
              linkedTeamId: opts.teamId,
              linkedPlayerId: opts.playerId,
              pokemonStats: [],
              matches: [],
              notes: '',
              updatedAt: new Date().toISOString(),
            }
          );
        }
      }

      setNotice({
        type: 'warning',
        message: res.message,
        profileUrl:
          res.searchUrl ||
          res.profileUrl ||
          (classified.kind === 'direct_id'
            ? buildUniteApiUrl(classified.trainerId)
            : buildUniteApiSearchUrl(classified.query)),
      });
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
      shortUid: result.profilePatch.shortUid ?? activeProfile.shortUid,
      guild: result.profilePatch.guild ?? activeProfile.guild,
      level: result.profilePatch.level ?? activeProfile.level,
      rank: result.profilePatch.rank ?? activeProfile.rank,
      rankSubtitle: result.profilePatch.rankSubtitle ?? activeProfile.rankSubtitle,
      masterPoints: result.profilePatch.masterPoints ?? activeProfile.masterPoints,
      favoritePokemonSlug:
        result.profilePatch.favoritePokemonSlug ?? activeProfile.favoritePokemonSlug,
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

  const handleToggleMatchResult = (matchId: string) => {
    if (!activeProfile) return;
    upsertProfile({
      ...activeProfile,
      matches: activeProfile.matches.map((m) =>
        m.id === matchId ? { ...m, result: m.result === 'win' ? 'loss' : 'win' } : m
      ),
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
    const sourceStats = derivePoolStatsForSync(activeProfile);
    const tiers = suggestPoolTiersFromStats(sourceStats);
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

  const handleQuickAddMatch = () => {
    setMobileSection('matches');
    setShowAddMatchForm(true);
  };

  return (
    <div className="max-w-[1140px] mx-auto px-3 sm:px-4 py-3 sm:py-5 space-y-4">
      {/* UniteAPI-style Search Bar */}
      <section className="rounded-md border border-[#1f2533] bg-[#10131a] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display font-bold text-xl text-[#f8fafc] flex items-center gap-2">
              <UserSearch className="w-5 h-5 text-[#b794ff]" aria-hidden="true" />
              Cari Pemain (UniteAPI Layout &amp; Scouting)
            </h1>
            <p className="text-xs text-[#9aa5b8]">
              Cari berdasarkan nama pemain (IGN), UID Trainer (#QKRRHE0), ID angka, atau link uniteapi.dev/en/p/id.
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
              aria-label="Nama pemain, UID, Trainer ID, atau URL UniteAPI"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: CrisHeroes, #QKRRHE0, 10144190353600969420, atau link UniteAPI"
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

        {(savedMatches.length > 0 || rosterMatches.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {savedMatches.map((p) => {
              const active = activeProfile?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectProfile(p.id)}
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
        )}

        {searchResults && (
          <div className="p-3 rounded border border-[#5c6882] bg-[#141821] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#f8fafc]">
                Hasil Pencarian UniteAPI untuk &quot;{searchResults.query}&quot; ({searchResults.candidates.length})
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={searchResults.searchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#10131a] hover:bg-[#1b212e] border border-[#5c6882] text-[11px] font-medium text-[#d4dce8]"
                >
                  <ExternalLink className="w-3 h-3" aria-hidden="true" /> Buka di UniteAPI
                </a>
                <button
                  type="button"
                  onClick={() => setSearchResults(null)}
                  aria-label="Tutup hasil pencarian"
                  className="p-1.5 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[#9aa5b8] hover:text-[#f8fafc]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-0.5">
              {searchResults.candidates.map((cand) => (
                <button
                  key={cand.trainerId}
                  type="button"
                  onClick={() => {
                    setQuery(cand.trainerId);
                    void performLookup(cand.trainerId, {
                      masterPointsHint: cand.masterPoints,
                    });
                  }}
                  className="w-full text-left p-2.5 rounded bg-[#10131a] hover:bg-[#1b212e] border border-[#1f2533] hover:border-[#b794ff] flex items-center gap-2.5 min-w-0 transition-colors"
                >
                  <div className="relative w-10 h-10 rounded bg-[#141821] border border-[#5c6882] flex items-center justify-center shrink-0">
                    <span className="font-display font-bold text-sm text-[#f8fafc]">
                      {getInitials(cand.ign)}
                    </span>
                    {cand.level !== undefined && (
                      <span className="absolute -bottom-1 -right-1 px-1 rounded-[2px] bg-[#6d3be8] text-white text-[9px] font-bold tabular-nums leading-tight">
                        {cand.level}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#f8fafc] truncate">{cand.ign}</div>
                    <div className="font-mono text-[10px] text-[#9aa5b8] truncate">
                      ID: {cand.trainerId}
                    </div>
                  </div>
                  {cand.masterPoints !== undefined && (
                    <span className="px-1.5 py-0.5 rounded-[3px] bg-[#f5b951]/15 border border-[#f5b951]/45 text-[#f5b951] text-[10px] font-bold tabular-nums shrink-0">
                      {cand.masterPoints.toLocaleString('id-ID')} MP
                    </span>
                  )}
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
            Masukkan Trainer ID atau tempel URL UniteAPI untuk melihat profil, ringkasan 8 statistik, Most Used Pokemon 20 match terakhir per mode (Ranked, Tournament, Quick, Custom), dan match history.
          </p>
          <button
            type="button"
            onClick={() => {
              const sampleId = '10144190353600969420';
              setQuery(sampleId);
              void performLookup(sampleId);
            }}
            className="mt-2 inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-semibold text-[#d4dce8]"
          >
            Coba ID Contoh: 10144190353600969420
          </button>
        </section>
      ) : (
        <div className="space-y-4">
          {/* 1. UniteAPI Profile Header Banner */}
          <PlayerProfileHeader
            profile={activeProfile}
            favoriteSlug={favoriteSlug}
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

          {/* 2. UniteAPI Filter Bar + 8-KPI Overview Strip + Streaks */}
          <PlayerOverviewStrip
            profile={activeProfile}
            summary={recentSummary}
            scope={overviewScope}
            activeMode={activeMode}
            onChangeScope={setOverviewScope}
            onChangeMode={handleChangeMode}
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
              className={`min-h-[44px] rounded-[3px] text-xs font-semibold ${
                mobileSection === 'stats'
                  ? 'bg-[#1b212e] border border-[#5c6882] text-[#f8fafc]'
                  : 'text-[#9aa5b8]'
              }`}
            >
              Most Used 20 ({recentSummary.mostUsedPokemon.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileSection === 'matches'}
              onClick={() => setMobileSection('matches')}
              className={`min-h-[44px] rounded-[3px] text-xs font-semibold ${
                mobileSection === 'matches'
                  ? 'bg-[#1b212e] border border-[#5c6882] text-[#f8fafc]'
                  : 'text-[#9aa5b8]'
              }`}
            >
              Match History ({recentSummary.modeCounts[activeMode] || 0})
            </button>
          </div>

          {/* 3. UniteAPI 2-Column Section: Left Most Used (20 Match) | Right Match History */}
          <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
            <div className={`min-w-0 ${mobileSection === 'stats' ? 'block' : 'hidden lg:block'}`}>
              <PlayerPokemonStatsColumn
                recentSummary={recentSummary}
                activeMode={activeMode}
                allTimeStats={activeProfile.pokemonStats}
                linkedPlayer={linkedPlayer}
                selectedHeroSlug={selectedHeroSlug}
                onSelectHero={(slug) => {
                  setSelectedHeroSlug(slug);
                  if (slug) setMobileSection('matches');
                }}
                onAddStat={handleAddStat}
                onRemoveStat={handleRemoveStat}
                onOpenSmartPaste={() => setShowSmartPaste(true)}
                onOpenQuickAddMatch={handleQuickAddMatch}
              />
            </div>

            <div className={`min-w-0 ${mobileSection === 'matches' ? 'block' : 'hidden lg:block'}`}>
              <PlayerMatchHistoryColumn
                profileKey={activeProfile.id}
                matches={activeProfile.matches}
                activeMode={activeMode}
                onChangeMode={handleChangeMode}
                selectedHeroSlug={selectedHeroSlug}
                onClearHeroFilter={() => setSelectedHeroSlug(null)}
                linkedTeam={linkedTeam}
                savedDrafts={savedDrafts}
                showAddForm={showAddMatchForm}
                onSetShowAddForm={setShowAddMatchForm}
                onAddMatch={handleAddMatch}
                onToggleMatchResult={handleToggleMatchResult}
                onRemoveMatch={handleRemoveMatch}
                onOpenDraftInSimulator={onOpenDraftInSimulator}
                onOpenSmartPaste={() => setShowSmartPaste(true)}
              />
            </div>
          </div>

          {/* 4. Scouting Notes */}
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
          defaultMode={activeMode === 'All' ? 'Ranked' : activeMode}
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
