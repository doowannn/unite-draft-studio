import { useEffect, useState } from 'react';
import { DraftBoard } from './components/DraftBoard';
import { Navbar, type ActiveTab } from './components/Navbar';
import { RivalNotesPage } from './components/RivalNotesPage';
import { RivalQuickDrawer } from './components/RivalQuickDrawer';
import { ScoreCalculatorPage } from './components/ScoreCalculatorPage';
import type { SavedDraft } from './types/draft';
import type { RivalTeam } from './types/rival';
import type { ScoreMatchState } from './types/score';
import {
  loadRivalTeams,
  loadSavedDrafts,
  loadScoreMatch,
  saveRivalTeams,
  saveSavedDrafts,
  saveScoreMatch,
} from './utils/storage';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('draft');
  const [rivalTeams, setRivalTeams] = useState<RivalTeam[]>(() => loadRivalTeams());
  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => loadSavedDrafts());
  const [scoreMatch, setScoreMatch] = useState<ScoreMatchState>(() => loadScoreMatch());

  const [drawerRivalId, setDrawerRivalId] = useState<string | null>(null);
  const [loadedDraft, setLoadedDraft] = useState<SavedDraft | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveRivalTeams(rivalTeams);
  }, [rivalTeams]);

  useEffect(() => {
    saveSavedDrafts(savedDrafts);
  }, [savedDrafts]);

  useEffect(() => {
    saveScoreMatch(scoreMatch);
  }, [scoreMatch]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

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

  const drawerTeam = drawerRivalId ? rivalTeams.find((t) => t.id === drawerRivalId) || null : null;

  return (
    <div className="min-h-screen bg-[#0c0e12] text-slate-100 flex flex-col">
      <Navbar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        rivalCount={rivalTeams.length}
      />

      <main className="flex-1 pb-12">
        {activeTab === 'draft' && (
          <DraftBoard
            rivalTeams={rivalTeams}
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
            teams={rivalTeams}
            savedDrafts={savedDrafts}
            onChangeTeams={setRivalTeams}
            onOpenDraftInSimulator={handleOpenDraftFromRival}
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
        <div className="fixed bottom-5 right-5 z-50 px-3.5 py-2 rounded-lg bg-[#1a1f2b] text-white text-xs font-medium border border-[#2d3548]">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
