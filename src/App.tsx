import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { DraftBoard } from './components/DraftBoard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type ActiveTab } from './components/Navbar';
import { RivalQuickDrawer } from './components/RivalQuickDrawer';
import type { SavedDraft } from './types/draft';
import type { PokemonOverridesMap } from './types/pokemon';
import type { RivalTeam } from './types/rival';
import type { ScoreMatchState } from './types/score';
import type { CustomTierList } from './types/tierlist';
import {
  fetchCloudState,
  pushCloudState,
  type CloudStudioState,
  type CloudSyncStatus,
} from './utils/cloudSync';
import {
  loadMyTeam,
  loadPokemonOverrides,
  loadRivalTeams,
  loadSavedDrafts,
  loadScoreMatch,
  loadTierList,
  normalizeRivalTeam,
  normalizeScoreMatch,
  normalizeTierList,
  saveActiveDraft,
  saveMyTeam,
  savePokemonOverrides,
  saveRivalTeams,
  saveSavedDrafts,
  saveScoreMatch,
  saveTierList,
} from './utils/storage';

const RivalNotesPage = lazy(() =>
  import('./components/RivalNotesPage').then((m) => ({ default: m.RivalNotesPage }))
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

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('draft');
  const [myTeam, setMyTeam] = useState<RivalTeam>(() => loadMyTeam());
  const [rivalTeams, setRivalTeams] = useState<RivalTeam[]>(() => loadRivalTeams());
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => loadSavedDrafts());
  const [scoreMatch, setScoreMatch] = useState<ScoreMatchState>(() => loadScoreMatch());
  const [tierList, setTierList] = useState<CustomTierList>(() => loadTierList());
  const [pokemonOverrides, setPokemonOverrides] = useState<PokemonOverridesMap>(() =>
    loadPokemonOverrides()
  );

  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('loading');
  const [cloudConflictData, setCloudConflictData] = useState<Partial<CloudStudioState> | null>(null);

  const cloudReadyRef = useRef(false);
  const userEditedBeforeHydrateRef = useRef(false);
  const lastCloudUpdatedAtRef = useRef<string | null>(null);
  const pushTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Keep latest state in a ref for safe debounced cloud pushes without stale closures
  const latestStateRef = useRef<CloudStudioState>({
    myTeam,
    rivalTeams,
    savedDrafts,
    scoreMatch,
    tierList,
    pokemonOverrides,
  });

  const [drawerRivalId, setDrawerRivalId] = useState<string | null>(null);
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

  const applyCloudData = useCallback((data: Partial<CloudStudioState>) => {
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
    if (typeof data.updatedAt === 'string') {
      lastCloudUpdatedAtRef.current = data.updatedAt;
    }
  }, []);

  const scheduleCloudPush = useCallback((forceOverwrite = false) => {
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
        setCloudConflictData(null);
        setSyncStatus('synced');
      } else {
        setSyncStatus('local');
      }
    }, 650);
  }, []);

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
        if (pushed.ok && pushed.updatedAt) lastCloudUpdatedAtRef.current = pushed.updatedAt;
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
        if (pushed.ok && pushed.updatedAt) lastCloudUpdatedAtRef.current = pushed.updatedAt;
        setSyncStatus(pushed.ok ? 'synced' : 'local');
      }
    },
    [applyCloudData, notify]
  );

  // Initial mount hydration (safe under React StrictMode — never triggers userEditedBeforeHydrateRef!)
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
        if (pushed.ok && pushed.updatedAt) lastCloudUpdatedAtRef.current = pushed.updatedAt;
        setSyncStatus(pushed.ok ? 'synced' : 'local');
        return;
      }
      if (res.exists && res.data) {
        applyCloudData(res.data);
        setSyncStatus('synced');
      } else {
        const pushed = await pushCloudState(latestStateRef.current, { forceOverwrite: true });
        if (cancelled) return;
        if (pushed.ok && pushed.updatedAt) lastCloudUpdatedAtRef.current = pushed.updatedAt;
        setSyncStatus(pushed.ok ? 'synced' : 'local');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyCloudData]);

  // Explicit mutation handlers (no reactive useEffect ping-pong, clean oxlint!)
  const handleChangeMyTeam = useCallback(
    (next: RivalTeam) => {
      setMyTeam(next);
      latestStateRef.current.myTeam = next;
      saveMyTeam(next);
      scheduleCloudPush();
    },
    [scheduleCloudPush]
  );

  const handleChangeRivalTeams = useCallback(
    (next: RivalTeam[]) => {
      setRivalTeams(next);
      latestStateRef.current.rivalTeams = next;
      saveRivalTeams(next);
      scheduleCloudPush();
    },
    [scheduleCloudPush]
  );

  const handleChangeTierList = useCallback(
    (next: CustomTierList) => {
      setTierList(next);
      latestStateRef.current.tierList = next;
      saveTierList(next);
      scheduleCloudPush();
    },
    [scheduleCloudPush]
  );

  const handleChangeOverrides = useCallback(
    (next: PokemonOverridesMap) => {
      setPokemonOverrides(next);
      latestStateRef.current.pokemonOverrides = next;
      savePokemonOverrides(next);
      scheduleCloudPush();
    },
    [scheduleCloudPush]
  );

  const handleChangeScoreMatch = useCallback(
    (next: ScoreMatchState) => {
      setScoreMatch(next);
      latestStateRef.current.scoreMatch = next;
      saveScoreMatch(next);
      scheduleCloudPush();
    },
    [scheduleCloudPush]
  );

  const handleSaveDraft = useCallback(
    (draft: SavedDraft) => {
      setSavedDrafts((prev) => {
        const exists = prev.some((d) => d.id === draft.id);
        const next = exists ? prev.map((d) => (d.id === draft.id ? draft : d)) : [draft, ...prev];
        latestStateRef.current.savedDrafts = next;
        saveSavedDrafts(next);
        return next;
      });
      scheduleCloudPush();
    },
    [scheduleCloudPush]
  );

  const handleDeleteDraft = useCallback(
    (id: string) => {
      setSavedDrafts((prev) => {
        const next = prev.filter((d) => d.id !== id);
        latestStateRef.current.savedDrafts = next;
        saveSavedDrafts(next);
        return next;
      });
      scheduleCloudPush();
      notify('Draft tersimpan dihapus.');
    },
    [notify, scheduleCloudPush]
  );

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
      });
      setDraftSessionKey((k) => k + 1);
      setActiveTab('draft');
      notify(`Draft "${draft.draftName}" dibuka di simulator.`);
    },
    [notify]
  );

  const drawerTeam =
    drawerRivalId === myTeam.id
      ? myTeam
      : drawerRivalId
      ? rivalTeams.find((t) => t.id === drawerRivalId) || null
      : null;

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#0c0e12] text-slate-100 flex flex-col">
        <Navbar
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          rivalCount={rivalTeams.length}
          syncStatus={syncStatus}
          onRefreshCloud={() => void hydrateFromCloud(true)}
        />

        {cloudConflictData && (
          <div className="bg-amber-950/80 border-b border-amber-500/40 px-4 py-2">
            <div className="max-w-[1520px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Data Cloud diperbarui dari perangkat lain. Pilih versi yang ingin dipakai:
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    applyCloudData(cloudConflictData);
                    setCloudConflictData(null);
                    setSyncStatus('synced');
                    notify('Versi terbaru dari Cloud dimuat.');
                  }}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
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
                  className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold cursor-pointer"
                >
                  Timpa dengan Data Saya
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 pb-20 md:pb-12">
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
              onOpenRivalDrawer={(rid) => setDrawerRivalId(rid)}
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
              />
            </Suspense>
          )}
        </main>

        <RivalQuickDrawer team={drawerTeam} onClose={() => setDrawerRivalId(null)} />

        {toast && (
          <div className="fixed bottom-16 md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 z-50 px-3.5 py-2.5 rounded-lg bg-[#1a1f2b]/95 backdrop-blur-md text-white text-xs font-medium border border-[#2d3548] shadow-lg text-center sm:text-left">
            {toast}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

export default App;
