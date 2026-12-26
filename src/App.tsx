import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, GitMerge } from 'lucide-react';
import { DraftBoard } from './components/DraftBoard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type ActiveTab } from './components/Navbar';
import type { SavedDraft } from './types/draft';
import type { ScoutedPlayerProfile } from './types/player';
import type { PokemonOverridesMap } from './types/pokemon';
import type { RivalPlayer, RivalTeam } from './types/rival';
import type { ScoreMatchState } from './types/score';
import type { CustomTierList } from './types/tierlist';
import {
  diffCloudModules,
  fetchCloudState,
  mergeCloudStates,
  pushCloudState,
  type CloudModuleKey,
  type CloudStudioState,
  type CloudSyncStatus,
} from './utils/cloudSync';
import {
  loadActiveDraft,
  loadMyTeam,
  loadPokemonOverrides,
  loadRivalTeams,
  loadSavedDrafts,
  loadScoutedPlayers,
  loadScoreMatch,
  loadTierList,
  normalizeRivalTeam,
  normalizeScoutedPlayer,
  normalizeScoreMatch,
  normalizeTierList,
  saveActiveDraft,
  saveMyTeam,
  savePokemonOverrides,
  saveRivalTeams,
  saveSavedDrafts,
  saveScoutedPlayers,
  saveScoreMatch,
  saveTierList,
} from './utils/storage';

const RivalNotesPage = lazy(() =>
  import('./components/RivalNotesPage').then((m) => ({ default: m.RivalNotesPage }))
);
const PlayerSearchPage = lazy(() =>
  import('./components/PlayerSearchPage').then((m) => ({ default: m.PlayerSearchPage }))
);
const TierListPage = lazy(() =>
  import('./components/TierListPage').then((m) => ({ default: m.TierListPage }))
);
const HeroSettingsPage = lazy(() =>
  import('./components/HeroSettingsPage').then((m) => ({ default: m.HeroSettingsPage }))
);
const ScoreCalculatorPage = lazy(() =>
  import('./components/ScoreCalculatorPage').then((m) => ({ default: m.ScoreCalculatorPage }))
);

function TabFallback() {
  return (
    <div className="max-w-[1520px] mx-auto px-4 py-12 text-center text-xs text-slate-400">
      Memuat halaman...
    </div>
  );
}

function formatConflictTimestamp(iso?: string): string {
  if (!iso) return 'baru saja';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('draft');
  const [myTeam, setMyTeam] = useState<RivalTeam>(() => loadMyTeam());
  const [rivalTeams, setRivalTeams] = useState<RivalTeam[]>(() => loadRivalTeams());
  const [scoutedPlayers, setScoutedPlayers] = useState<ScoutedPlayerProfile[]>(() =>
    loadScoutedPlayers()
  );
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => loadSavedDrafts());
  const [pendingPlayerLookup, setPendingPlayerLookup] = useState<{
    query: string;
    teamId?: string;
    playerId?: string;
    ign?: string;
    nonce: number;
  } | null>(null);
  const [scoreMatch, setScoreMatch] = useState<ScoreMatchState>(() => loadScoreMatch());
  const [tierList, setTierList] = useState<CustomTierList>(() => loadTierList());
  const [pokemonOverrides, setPokemonOverrides] = useState<PokemonOverridesMap>(() =>
    loadPokemonOverrides()
  );

  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('loading');
  const [cloudConflictData, setCloudConflictData] = useState<Partial<CloudStudioState> | null>(null);
  const [lastSyncedSnapshot, setLastSyncedSnapshot] = useState<Partial<CloudStudioState> | null>(
    null
  );

  const cloudReadyRef = useRef(false);
  const userEditedBeforeHydrateRef = useRef(false);
  const lastCloudUpdatedAtRef = useRef<string | null>(null);
  const lastSyncedSnapshotRef = useRef<Partial<CloudStudioState> | null>(null);
  const pushTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Keep latest state in a ref for safe debounced cloud pushes without stale closures
  const latestStateRef = useRef<CloudStudioState>({
    myTeam,
    rivalTeams,
    scoutedPlayers,
    savedDrafts,
    scoreMatch,
    tierList,
    pokemonOverrides,
    sectionUpdatedAt: {},
  });

  const [draftSessionKey, setDraftSessionKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  const snapshotCurrentAsSynced = useCallback((overrideTs?: string) => {
    const snap = JSON.parse(
      JSON.stringify({
        ...latestStateRef.current,
        updatedAt: overrideTs ?? lastCloudUpdatedAtRef.current ?? undefined,
      })
    ) as Partial<CloudStudioState>;
    lastSyncedSnapshotRef.current = snap;
    setLastSyncedSnapshot(snap);
  }, []);

  const applyCloudData = useCallback(
    (data: Partial<CloudStudioState>, options?: { skipSnapshot?: boolean }) => {
      if (data.myTeam && data.myTeam.id) {
        const normalized = normalizeRivalTeam(data.myTeam);
        setMyTeam(normalized);
        saveMyTeam(normalized);
        latestStateRef.current.myTeam = normalized;
      }
      if (Array.isArray(data.rivalTeams) && data.rivalTeams.length > 0) {
        const normalized = data.rivalTeams.map(normalizeRivalTeam);
        setRivalTeams(normalized);
        saveRivalTeams(normalized);
        latestStateRef.current.rivalTeams = normalized;
      }
      if (Array.isArray(data.scoutedPlayers)) {
        const normalized = data.scoutedPlayers
          .map((item) => normalizeScoutedPlayer(item))
          .filter((item): item is ScoutedPlayerProfile => Boolean(item));
        setScoutedPlayers(normalized);
        saveScoutedPlayers(normalized);
        latestStateRef.current.scoutedPlayers = normalized;
      }
      if (Array.isArray(data.savedDrafts)) {
        setSavedDrafts(data.savedDrafts);
        saveSavedDrafts(data.savedDrafts);
        latestStateRef.current.savedDrafts = data.savedDrafts;
      }
      if (data.scoreMatch && data.scoreMatch.left && data.scoreMatch.right) {
        const normalized = normalizeScoreMatch(data.scoreMatch);
        setScoreMatch(normalized);
        saveScoreMatch(normalized);
        latestStateRef.current.scoreMatch = normalized;
      }
      if (data.tierList) {
        const normalized = normalizeTierList(data.tierList);
        setTierList(normalized);
        saveTierList(normalized);
        latestStateRef.current.tierList = normalized;
      }
      if (
        data.pokemonOverrides &&
        typeof data.pokemonOverrides === 'object' &&
        !Array.isArray(data.pokemonOverrides)
      ) {
        setPokemonOverrides(data.pokemonOverrides);
        savePokemonOverrides(data.pokemonOverrides);
        latestStateRef.current.pokemonOverrides = data.pokemonOverrides;
      }
      latestStateRef.current.sectionUpdatedAt =
        data.sectionUpdatedAt && typeof data.sectionUpdatedAt === 'object'
          ? { ...data.sectionUpdatedAt }
          : {};
      if (typeof data.updatedAt === 'string') {
        lastCloudUpdatedAtRef.current = data.updatedAt;
      }
      if (!options?.skipSnapshot) {
        snapshotCurrentAsSynced(data.updatedAt);
      }
    },
    [snapshotCurrentAsSynced]
  );

  const markSectionEdited = useCallback((key: CloudModuleKey) => {
    latestStateRef.current.sectionUpdatedAt = {
      ...(latestStateRef.current.sectionUpdatedAt || {}),
      [key]: new Date().toISOString(),
    };
  }, []);

  const scheduleCloudPush = useCallback(
    (forceOverwrite = false) => {
      if (!cloudReadyRef.current) {
        userEditedBeforeHydrateRef.current = true;
        return;
      }
      if (pushTimerRef.current !== null) window.clearTimeout(pushTimerRef.current);
      setSyncStatus('saving');
      pushTimerRef.current = window.setTimeout(async () => {
        pushTimerRef.current = null;
        const res = await pushCloudState(latestStateRef.current, {
          expectedUpdatedAt: forceOverwrite ? null : lastCloudUpdatedAtRef.current,
          forceOverwrite,
        });
        if (res.conflict) {
          setCloudConflictData(res.serverData ?? null);
          setSyncStatus('local');
          return;
        }
        if (res.ok) {
          if (res.updatedAt) lastCloudUpdatedAtRef.current = res.updatedAt;
          snapshotCurrentAsSynced(res.updatedAt);
          setCloudConflictData(null);
          setSyncStatus('synced');
        } else {
          setSyncStatus('local');
        }
      }, 650);
    },
    [snapshotCurrentAsSynced]
  );

  const hydrateFromCloud = useCallback(
    async (manualRefresh = false) => {
      setSyncStatus('loading');
      const res = await fetchCloudState();
      if (!res.available) {
        cloudReadyRef.current = false;
        setSyncStatus('local');
        if (manualRefresh) notify('Mode lokal aktif (Cloud API berjalan di Vercel).');
        return;
      }

      cloudReadyRef.current = true;

      if (!manualRefresh && userEditedBeforeHydrateRef.current) {
        userEditedBeforeHydrateRef.current = false;
        const pushed = await pushCloudState(latestStateRef.current, { forceOverwrite: true });
        if (pushed.ok && pushed.updatedAt) {
          lastCloudUpdatedAtRef.current = pushed.updatedAt;
          snapshotCurrentAsSynced(pushed.updatedAt);
        }
        setSyncStatus(pushed.ok ? 'synced' : 'local');
        return;
      }

      if (res.exists && res.data) {
        userEditedBeforeHydrateRef.current = false;
        setCloudConflictData(null);
        applyCloudData(res.data);
        setSyncStatus('synced');
        if (manualRefresh) notify('Data terbaru dari Cloud berhasil dimuat.');
      } else {
        const pushed = await pushCloudState(latestStateRef.current, { forceOverwrite: true });
        if (pushed.ok && pushed.updatedAt) {
          lastCloudUpdatedAtRef.current = pushed.updatedAt;
          snapshotCurrentAsSynced(pushed.updatedAt);
        }
        setSyncStatus(pushed.ok ? 'synced' : 'local');
      }
    },
    [applyCloudData, notify, snapshotCurrentAsSynced]
  );

  // Initial mount hydration (safe under React StrictMode: never triggers userEditedBeforeHydrateRef)
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const res = await fetchCloudState();
      if (cancelled) return;
      if (!res.available) {
        cloudReadyRef.current = false;
        setSyncStatus('local');
        return;
      }
      cloudReadyRef.current = true;
      if (userEditedBeforeHydrateRef.current) {
        userEditedBeforeHydrateRef.current = false;
        const pushed = await pushCloudState(latestStateRef.current, { forceOverwrite: true });
        if (cancelled) return;
        if (pushed.ok && pushed.updatedAt) {
          lastCloudUpdatedAtRef.current = pushed.updatedAt;
          snapshotCurrentAsSynced(pushed.updatedAt);
        }
        setSyncStatus(pushed.ok ? 'synced' : 'local');
        return;
      }
      if (res.exists && res.data) {
        applyCloudData(res.data);
        setSyncStatus('synced');
      } else {
        const pushed = await pushCloudState(latestStateRef.current, { forceOverwrite: true });
        if (cancelled) return;
        if (pushed.ok && pushed.updatedAt) {
          lastCloudUpdatedAtRef.current = pushed.updatedAt;
          snapshotCurrentAsSynced(pushed.updatedAt);
        }
        setSyncStatus(pushed.ok ? 'synced' : 'local');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyCloudData, snapshotCurrentAsSynced]);

  // Explicit mutation handlers (no reactive useEffect ping-pong, clean oxlint!)
  const handleChangeMyTeam = useCallback(
    (next: RivalTeam) => {
      setMyTeam(next);
      latestStateRef.current.myTeam = next;
      markSectionEdited('notes');
      saveMyTeam(next);
      scheduleCloudPush();
    },
    [markSectionEdited, scheduleCloudPush]
  );

  const handleChangeRivalTeams = useCallback(
    (next: RivalTeam[]) => {
      setRivalTeams(next);
      latestStateRef.current.rivalTeams = next;
      markSectionEdited('notes');
      saveRivalTeams(next);
      scheduleCloudPush();
    },
    [markSectionEdited, scheduleCloudPush]
  );

  const handleChangeScoutedPlayers = useCallback(
    (next: ScoutedPlayerProfile[]) => {
      setScoutedPlayers(next);
      latestStateRef.current.scoutedPlayers = next;
      markSectionEdited('players');
      saveScoutedPlayers(next);
      scheduleCloudPush();
    },
    [markSectionEdited, scheduleCloudPush]
  );

  const handleOpenPlayerFromNotes = useCallback((player: RivalPlayer, team: RivalTeam) => {
    setPendingPlayerLookup({
      query: player.uniteApiId?.trim() || player.ign,
      teamId: team.id,
      playerId: player.id,
      ign: player.ign,
      nonce: Date.now(),
    });
    setActiveTab('players');
  }, []);

  const handleChangeTierList = useCallback(
    (next: CustomTierList) => {
      setTierList(next);
      latestStateRef.current.tierList = next;
      markSectionEdited('tierlist');
      saveTierList(next);
      scheduleCloudPush();
    },
    [markSectionEdited, scheduleCloudPush]
  );

  const handleChangeOverrides = useCallback(
    (next: PokemonOverridesMap) => {
      setPokemonOverrides(next);
      latestStateRef.current.pokemonOverrides = next;
      markSectionEdited('heroes');
      savePokemonOverrides(next);
      scheduleCloudPush();
    },
    [markSectionEdited, scheduleCloudPush]
  );

  const handleChangeScoreMatch = useCallback(
    (next: ScoreMatchState) => {
      setScoreMatch(next);
      latestStateRef.current.scoreMatch = next;
      markSectionEdited('score');
      saveScoreMatch(next);
      scheduleCloudPush();
    },
    [markSectionEdited, scheduleCloudPush]
  );

  const handleSaveDraft = useCallback(
    (draft: SavedDraft) => {
      setSavedDrafts((prev) => {
        const exists = prev.some((d) => d.id === draft.id);
        const next = exists ? prev.map((d) => (d.id === draft.id ? draft : d)) : [draft, ...prev];
        latestStateRef.current.savedDrafts = next;
        markSectionEdited('drafts');
        saveSavedDrafts(next);
        return next;
      });
      scheduleCloudPush();
    },
    [markSectionEdited, scheduleCloudPush]
  );

  const handleDeleteDraft = useCallback(
    (id: string) => {
      setSavedDrafts((prev) => {
        const next = prev.filter((d) => d.id !== id);
        latestStateRef.current.savedDrafts = next;
        markSectionEdited('drafts');
        saveSavedDrafts(next);
        return next;
      });
      scheduleCloudPush();
      notify('Draft tersimpan dihapus.');
    },
    [markSectionEdited, notify, scheduleCloudPush]
  );

  const handleMergeCloudConflict = useCallback(() => {
    if (!cloudConflictData) return;
    const merged = mergeCloudStates(
      latestStateRef.current,
      cloudConflictData,
      lastSyncedSnapshotRef.current
    );
    // Anchor base snapshot to the server state until the merged PUT succeeds (res.ok updates snapshot)
    const serverAnchor = JSON.parse(JSON.stringify(cloudConflictData)) as Partial<CloudStudioState>;
    lastSyncedSnapshotRef.current = serverAnchor;
    setLastSyncedSnapshot(serverAnchor);

    applyCloudData(
      {
        ...merged,
        updatedAt: cloudConflictData.updatedAt,
      },
      { skipSnapshot: true }
    );
    setCloudConflictData(null);
    scheduleCloudPush(false);
    notify('Perubahan perangkat ini & Cloud berhasil digabungkan.');
  }, [applyCloudData, cloudConflictData, notify, scheduleCloudPush]);

  const handleOpenDraftFromRival = useCallback(
    (draft: SavedDraft) => {
      const resolvedSide = draft.myTeamSide ?? (draft.leftRivalId ? 'right' : 'left');
      const resolvedOpponentId =
        resolvedSide === 'left' ? draft.rightRivalId || '' : draft.leftRivalId || '';
      saveActiveDraft({
        draftId: draft.id,
        draftName: draft.draftName,
        mode: draft.mode,
        banCount: draft.banCount,
        myTeamSide: resolvedSide,
        opponentRivalId: resolvedOpponentId,
        sets: draft.sets,
        activeSetIdx: 0,
        createdAt: draft.createdAt,
        sessionTag: draft.sessionTag || 'prep',
      });
      setDraftSessionKey((k) => k + 1);
      setActiveTab('draft');
      notify(`Draft "${draft.draftName}" dibuka di simulator.`);
    },
    [notify]
  );

  // Derive active draft team names for Score Calculator 1-click sync (P2.3)
  const activeDraftTeams = useMemo(() => {
    if (activeTab !== 'score') return null;
    const active = loadActiveDraft();
    const mySide = active?.myTeamSide || 'left';
    const opp = active?.opponentRivalId
      ? rivalTeams.find((t) => t.id === active.opponentRivalId)
      : null;
    const myName = myTeam.name || 'Singkong Keju';
    return {
      leftName: mySide === 'left' ? myName : opp?.name || 'Tim Ungu',
      rightName: mySide === 'right' ? myName : opp?.name || 'Tim Oren',
    };
  }, [activeTab, myTeam.name, rivalTeams]);

  const conflictDiffs = useMemo(() => {
    if (!cloudConflictData) return [];
    const currentLocalState: CloudStudioState = {
      myTeam,
      rivalTeams,
      scoutedPlayers,
      savedDrafts,
      scoreMatch,
      tierList,
      pokemonOverrides,
    };
    return diffCloudModules(currentLocalState, cloudConflictData, lastSyncedSnapshot);
  }, [
    cloudConflictData,
    lastSyncedSnapshot,
    myTeam,
    pokemonOverrides,
    rivalTeams,
    scoutedPlayers,
    savedDrafts,
    scoreMatch,
    tierList,
  ]);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#090b0f] text-[#d4dce8] flex flex-col">
        <a href="#main-content" className="skip-link">
          Loncat ke konten utama
        </a>
        <Navbar
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          rivalCount={rivalTeams.length}
          syncStatus={syncStatus}
          onRefreshCloud={() => void hydrateFromCloud(true)}
        />

        {cloudConflictData && (
          <div className="bg-amber-950/85 border-b border-amber-500/45 px-4 py-2.5">
            <div className="max-w-[1520px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Konflik Cloud terdeteksi (Server diperbarui{' '}
                    <strong className="text-white">
                      {formatConflictTimestamp(cloudConflictData.updatedAt)}
                    </strong>
                    ).
                  </span>
                </div>
                {conflictDiffs.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pl-6">
                    <span className="text-[11px] text-amber-300/90">Modul berbeda:</span>
                    {conflictDiffs.map((d) => {
                      const origin =
                        d.changedLocally && d.changedRemotely
                          ? 'Keduanya'
                          : d.changedLocally
                          ? 'Perangkat Ini'
                          : 'Cloud';
                      return (
                        <span
                          key={d.key}
                          className="px-2 py-0.5 rounded bg-[#0c0e12]/80 border border-amber-500/40 text-[10px] font-semibold text-amber-100"
                        >
                          {d.label} ({origin})
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pl-6 lg:pl-0">
                <button
                  type="button"
                  onClick={handleMergeCloudConflict}
                  className="flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded bg-[#6d3be8] hover:bg-[#7b4df0] text-white font-semibold"
                >
                  <GitMerge className="w-3.5 h-3.5" aria-hidden="true" /> Gabungkan Perubahan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    applyCloudData(cloudConflictData);
                    setCloudConflictData(null);
                    setSyncStatus('synced');
                    notify('Versi terbaru dari Cloud dimuat.');
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
                >
                  Muat dari Cloud
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCloudConflictData(null);
                    scheduleCloudPush(true);
                    notify('Menimpa Cloud dengan data perangkat ini...');
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  Timpa dengan Data Saya
                </button>
              </div>
            </div>
          </div>
        )}

        <main id="main-content" tabIndex={-1} className="flex-1 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-12">
          {activeTab === 'draft' && (
            <DraftBoard
              key={draftSessionKey}
              myTeam={myTeam}
              rivalTeams={rivalTeams}
              tierList={tierList}
              pokemonOverrides={pokemonOverrides}
              savedDrafts={savedDrafts}
              onSaveDraft={handleSaveDraft}
              onDeleteDraft={handleDeleteDraft}
              onNotify={notify}
            />
          )}

          {activeTab === 'rivals' && (
            <Suspense fallback={<TabFallback />}>
              <RivalNotesPage
                myTeam={myTeam}
                onChangeMyTeam={handleChangeMyTeam}
                teams={rivalTeams}
                savedDrafts={savedDrafts}
                onChangeTeams={handleChangeRivalTeams}
                onOpenDraftInSimulator={handleOpenDraftFromRival}
                onOpenPlayerProfile={handleOpenPlayerFromNotes}
                onNotify={notify}
              />
            </Suspense>
          )}

          {activeTab === 'players' && (
            <Suspense fallback={<TabFallback />}>
              <PlayerSearchPage
                myTeam={myTeam}
                rivalTeams={rivalTeams}
                scoutedPlayers={scoutedPlayers}
                savedDrafts={savedDrafts}
                pendingLookup={pendingPlayerLookup}
                onClearPendingLookup={() => setPendingPlayerLookup(null)}
                onChangeScoutedPlayers={handleChangeScoutedPlayers}
                onChangeMyTeam={handleChangeMyTeam}
                onChangeRivalTeams={handleChangeRivalTeams}
                onOpenDraftInSimulator={handleOpenDraftFromRival}
                onNotify={notify}
              />
            </Suspense>
          )}

          {activeTab === 'tierlist' && (
            <Suspense fallback={<TabFallback />}>
              <TierListPage
                tierList={tierList}
                onChangeTierList={handleChangeTierList}
                onNotify={notify}
              />
            </Suspense>
          )}

          {activeTab === 'heroes' && (
            <Suspense fallback={<TabFallback />}>
              <HeroSettingsPage
                overrides={pokemonOverrides}
                onChangeOverrides={handleChangeOverrides}
                onNotify={notify}
              />
            </Suspense>
          )}

          {activeTab === 'score' && (
            <Suspense fallback={<TabFallback />}>
              <ScoreCalculatorPage
                match={scoreMatch}
                onChangeMatch={handleChangeScoreMatch}
                onNotify={notify}
                activeDraftTeams={activeDraftTeams}
              />
            </Suspense>
          )}
        </main>

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-5 left-3 right-3 sm:left-auto sm:right-5 z-50 px-3.5 py-2.5 rounded bg-[#141821] text-[#f8fafc] text-xs font-medium border border-[#5c6882] shadow-lg text-center sm:text-left"
          >
            {toast}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;
