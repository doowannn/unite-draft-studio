import { useCallback, useEffect, useRef, useState } from 'react';
import { DraftBoard } from './components/DraftBoard';
import { HeroSettingsPage } from './components/HeroSettingsPage';
import { Navbar, type ActiveTab } from './components/Navbar';
import { RivalNotesPage } from './components/RivalNotesPage';
import { RivalQuickDrawer } from './components/RivalQuickDrawer';
import { ScoreCalculatorPage } from './components/ScoreCalculatorPage';
import { TierListPage } from './components/TierListPage';
import type { SavedDraft } from './types/draft';
import type { PokemonOverridesMap } from './types/pokemon';
import type { RivalTeam } from './types/rival';
import type { ScoreMatchState } from './types/score';
import type { CustomTierList } from './types/tierlist';
import { fetchCloudState, pushCloudState, type CloudSyncStatus } from './utils/cloudSync';
import {
  loadMyTeam,
  loadPokemonOverrides,
  loadRivalTeams,
  loadSavedDrafts,
  loadScoreMatch,
  loadTierList,
  normalizeTierList,
  saveMyTeam,
  savePokemonOverrides,
  saveRivalTeams,
  saveSavedDrafts,
  saveScoreMatch,
  saveTierList,
} from './utils/storage';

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
  const cloudReadyRef = useRef(false);
  const skipNextPushRef = useRef(false);
  const isFirstMountRef = useRef(true);
  const localDirtyBeforeHydrateRef = useRef(false);

  const [drawerRivalId, setDrawerRivalId] = useState<string | null>(null);
  const [loadedDraft, setLoadedDraft] = useState<SavedDraft | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const hydrateFromCloud = useCallback(
    async (showToast = false) => {
      setSyncStatus('loading');
      const res = await fetchCloudState();
      if (!res.available) {
        cloudReadyRef.current = false;
        setSyncStatus('local');
        if (showToast) notify('Mode lokal aktif (Cloud API berjalan di Vercel).');
        return;
      }

      cloudReadyRef.current = true;

      // Guard against overwriting rapid local edits made before initial cloud hydration resolved
      if (!showToast && localDirtyBeforeHydrateRef.current) {
        localDirtyBeforeHydrateRef.current = false;
        const ok = await pushCloudState({
          myTeam: loadMyTeam(),
          rivalTeams: loadRivalTeams(),
          savedDrafts: loadSavedDrafts(),
          scoreMatch: loadScoreMatch(),
          tierList: loadTierList(),
          pokemonOverrides: loadPokemonOverrides(),
        });
        setSyncStatus(ok ? 'synced' : 'local');
        return;
      }

      if (res.exists && res.data) {
        skipNextPushRef.current = true;
        if (res.data.myTeam && res.data.myTeam.id) {
          setMyTeam(res.data.myTeam);
          saveMyTeam(res.data.myTeam);
        }
        if (Array.isArray(res.data.rivalTeams) && res.data.rivalTeams.length > 0) {
          setRivalTeams(res.data.rivalTeams);
          saveRivalTeams(res.data.rivalTeams);
        }
        if (Array.isArray(res.data.savedDrafts)) {
          setSavedDrafts(res.data.savedDrafts);
          saveSavedDrafts(res.data.savedDrafts);
        }
        if (res.data.scoreMatch && res.data.scoreMatch.left && res.data.scoreMatch.right) {
          setScoreMatch(res.data.scoreMatch);
          saveScoreMatch(res.data.scoreMatch);
        }
        if (res.data.tierList) {
          const normalized = normalizeTierList(res.data.tierList);
          setTierList(normalized);
          saveTierList(normalized);
        }
        if (res.data.pokemonOverrides && typeof res.data.pokemonOverrides === 'object') {
          setPokemonOverrides(res.data.pokemonOverrides);
          savePokemonOverrides(res.data.pokemonOverrides);
        }
        setSyncStatus('synced');
        if (showToast) notify('Data terbaru dari Cloud berhasil dimuat.');
      } else {
        const ok = await pushCloudState({
          myTeam: loadMyTeam(),
          rivalTeams: loadRivalTeams(),
          savedDrafts: loadSavedDrafts(),
          scoreMatch: loadScoreMatch(),
          tierList: loadTierList(),
          pokemonOverrides: loadPokemonOverrides(),
        });
        setSyncStatus(ok ? 'synced' : 'local');
      }
    },
    [notify]
  );

  useEffect(() => {
    void hydrateFromCloud(false);
  }, [hydrateFromCloud]);

  useEffect(() => {
    saveMyTeam(myTeam);
  }, [myTeam]);

  useEffect(() => {
    saveRivalTeams(rivalTeams);
  }, [rivalTeams]);

  useEffect(() => {
    saveSavedDrafts(savedDrafts);
  }, [savedDrafts]);

  useEffect(() => {
    saveScoreMatch(scoreMatch);
  }, [scoreMatch]);

  useEffect(() => {
    saveTierList(tierList);
  }, [tierList]);

  useEffect(() => {
    savePokemonOverrides(pokemonOverrides);
  }, [pokemonOverrides]);

  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    if (!cloudReadyRef.current) {
      localDirtyBeforeHydrateRef.current = true;
      return;
    }
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    setSyncStatus('saving');
    const timer = window.setTimeout(async () => {
      const ok = await pushCloudState({
        myTeam,
        rivalTeams,
        savedDrafts,
        scoreMatch,
        tierList,
        pokemonOverrides,
      });
      setSyncStatus(ok ? 'synced' : 'local');
    }, 600);

    return () => window.clearTimeout(timer);
  }, [myTeam, rivalTeams, savedDrafts, scoreMatch, tierList, pokemonOverrides]);

  const handleSaveDraft = (draft: SavedDraft) => {
    setSavedDrafts((prev) => {
      const exists = prev.some((d) => d.id === draft.id);
      if (exists) return prev.map((d) => (d.id === draft.id ? draft : d));
      return [draft, ...prev];
    });
  };

  const handleDeleteDraft = (id: string) => {
    setSavedDrafts((prev) => prev.filter((d) => d.id !== id));
    notify('Draft tersimpan dihapus.');
  };

  const handleOpenDraftFromRival = (draft: SavedDraft) => {
    setLoadedDraft(draft);
    setActiveTab('draft');
    notify(`Draft "${draft.draftName}" dibuka di simulator.`);
  };

  const drawerTeam =
    drawerRivalId === myTeam.id
      ? myTeam
      : drawerRivalId
      ? rivalTeams.find((t) => t.id === drawerRivalId) || null
      : null;

  return (
    <div className="min-h-screen bg-[#0c0e12] text-slate-100 flex flex-col">
      <Navbar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        rivalCount={rivalTeams.length}
        syncStatus={syncStatus}
        onRefreshCloud={() => void hydrateFromCloud(true)}
      />

      <main className="flex-1 pb-20 md:pb-12">
        {activeTab === 'draft' && (
          <DraftBoard
            myTeam={myTeam}
            rivalTeams={rivalTeams}
            tierList={tierList}
            pokemonOverrides={pokemonOverrides}
            savedDrafts={savedDrafts}
            onSaveDraft={handleSaveDraft}
            onDeleteDraft={handleDeleteDraft}
            onOpenRivalDrawer={(rid) => setDrawerRivalId(rid)}
            loadedDraft={loadedDraft}
            onClearLoadedDraft={() => setLoadedDraft(null)}
            onNotify={notify}
          />
        )}

        {activeTab === 'rivals' && (
          <RivalNotesPage
            myTeam={myTeam}
            onChangeMyTeam={setMyTeam}
            teams={rivalTeams}
            savedDrafts={savedDrafts}
            onChangeTeams={setRivalTeams}
            onOpenDraftInSimulator={handleOpenDraftFromRival}
            onNotify={notify}
          />
        )}

        {activeTab === 'tierlist' && (
          <TierListPage
            tierList={tierList}
            onChangeTierList={setTierList}
            onNotify={notify}
          />
        )}

        {activeTab === 'heroes' && (
          <HeroSettingsPage
            overrides={pokemonOverrides}
            onChangeOverrides={setPokemonOverrides}
            onNotify={notify}
          />
        )}

        {activeTab === 'score' && (
          <ScoreCalculatorPage
            match={scoreMatch}
            onChangeMatch={setScoreMatch}
            onNotify={notify}
          />
        )}
      </main>

      <RivalQuickDrawer team={drawerTeam} onClose={() => setDrawerRivalId(null)} />

      {toast && (
        <div className="fixed bottom-16 md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 z-50 px-3.5 py-2.5 rounded-lg bg-[#1a1f2b]/95 backdrop-blur-md text-white text-xs font-medium border border-[#2d3548] shadow-lg text-center sm:text-left">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
