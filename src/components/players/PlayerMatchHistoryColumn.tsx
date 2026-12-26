import { ChevronLeft, ChevronRight, ExternalLink, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BATTLE_ITEMS } from '../../data/items';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../../data/pokemonCatalog';
import type { SavedDraft } from '../../types/draft';
import {
  MATCH_MODE_LIST,
  type MatchMode,
  type MatchModeFilter,
  type MatchResult,
  type PlayerMatchEntry,
} from '../../types/player';
import type { RivalTeam } from '../../types/rival';
import { formatCompactDamage } from '../../utils/playerMetrics';
import { RoleIcon } from '../BrandAssets';
import { PokemonAvatar } from '../PokemonAvatar';

interface PlayerMatchHistoryColumnProps {
  profileKey: string;
  matches: PlayerMatchEntry[];
  activeMode: MatchModeFilter;
  onChangeMode: (mode: MatchModeFilter) => void;
  selectedHeroSlug: string | null;
  onClearHeroFilter: () => void;
  linkedTeam: RivalTeam | null;
  savedDrafts: SavedDraft[];
  showAddForm: boolean;
  onSetShowAddForm: (open: boolean) => void;
  onAddMatch: (match: PlayerMatchEntry) => void;
  onToggleMatchResult: (id: string) => void;
  onRemoveMatch: (id: string) => void;
  onOpenDraftInSimulator: (draft: SavedDraft) => void;
  onOpenSmartPaste: () => void;
}

const MATCHES_PER_PAGE = 5;

export function PlayerMatchHistoryColumn({
  profileKey,
  matches,
  activeMode,
  onChangeMode,
  selectedHeroSlug,
  onClearHeroFilter,
  linkedTeam,
  savedDrafts,
  showAddForm,
  onSetShowAddForm,
  onAddMatch,
  onToggleMatchResult,
  onRemoveMatch,
  onOpenDraftInSimulator,
  onOpenSmartPaste,
}: PlayerMatchHistoryColumnProps) {
  const [pageState, setPageState] = useState<{ key: string; value: number }>({ key: '', value: 1 });
  const [newModeOverride, setNewModeOverride] = useState<MatchMode | null>(null);

  const [newResult, setNewResult] = useState<MatchResult>('win');
  const [newSlug, setNewSlug] = useState('blaziken');
  const [newMove1, setNewMove1] = useState('');
  const [newMove2, setNewMove2] = useState('');
  const [newBattleItem, setNewBattleItem] = useState('Eject Button');
  const [newEndLevel, setNewEndLevel] = useState('');
  const [newQueue, setNewQueue] = useState('5-stack');
  const [newSurrendered, setNewSurrendered] = useState(false);
  const [newAllyScore, setNewAllyScore] = useState('');
  const [newEnemyScore, setNewEnemyScore] = useState('');
  const [newKills, setNewKills] = useState('');
  const [newAssists, setNewAssists] = useState('');
  const [newInterrupts, setNewInterrupts] = useState('');
  const [newDmg, setNewDmg] = useState('');
  const [newTkn, setNewTkn] = useState('');
  const [newHeal, setNewHeal] = useState('');
  const [newNote, setNewNote] = useState('');

  const pageKey = `${activeMode}|${selectedHeroSlug || ''}|${profileKey}`;
  const page = pageState.key === pageKey ? pageState.value : 1;
  const setPage = (updater: number | ((prev: number) => number)) => {
    setPageState((prev) => {
      const current = prev.key === pageKey ? prev.value : 1;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { key: pageKey, value: next };
    });
  };
  const newMode: MatchMode = newModeOverride ?? (activeMode === 'All' ? 'Ranked' : activeMode);

  const selectedPokemon = POKEMON_BY_SLUG[newSlug];
  const slot1Options = selectedPokemon?.moves.slot1 || [];
  const slot2Options = selectedPokemon?.moves.slot2 || [];

  const handleChangeHero = (slug: string) => {
    setNewSlug(slug);
    const p = POKEMON_BY_SLUG[slug];
    setNewMove1(p?.moves.slot1[0] || '');
    setNewMove2(p?.moves.slot2[0] || '');
    setNewBattleItem(p?.defaultBuild?.battleItem || 'Eject Button');
  };

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (activeMode !== 'All' && m.mode !== activeMode) return false;
      if (selectedHeroSlug && m.pokemonSlug !== selectedHeroSlug) return false;
      return true;
    });
  }, [matches, activeMode, selectedHeroSlug]);

  const totalPages = Math.max(1, Math.ceil(filteredMatches.length / MATCHES_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * MATCHES_PER_PAGE;
  const pageMatches = filteredMatches.slice(startIdx, startIdx + MATCHES_PER_PAGE);

  const linkedDrafts = useMemo(() => {
    if (!linkedTeam) return [];
    return savedDrafts.filter(
      (d) =>
        d.linkedRivalId === linkedTeam.id ||
        d.leftRivalId === linkedTeam.id ||
        d.rightRivalId === linkedTeam.id
    );
  }, [linkedTeam, savedDrafts]);

  const handleSubmitMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!POKEMON_BY_SLUG[newSlug]) return;
    const allyScore = newAllyScore !== '' ? Number(newAllyScore) : undefined;
    const enemyScore = newEnemyScore !== '' ? Number(newEnemyScore) : undefined;
    const entry: PlayerMatchEntry = {
      id: `match-${Date.now()}`,
      result: newResult,
      mode: newMode,
      pokemonSlug: newSlug,
      endLevel: newEndLevel !== '' ? Number(newEndLevel) : undefined,
      arena: 'Theia Sky Ruins',
      queueType: newQueue || undefined,
      surrendered: newSurrendered || undefined,
      allyScore,
      enemyScore,
      score: allyScore,
      move1: newMove1 || undefined,
      move2: newMove2 || undefined,
      battleItem: newBattleItem || undefined,
      kills: newKills !== '' ? Number(newKills) : undefined,
      assists: newAssists !== '' ? Number(newAssists) : undefined,
      interrupts: newInterrupts !== '' ? Number(newInterrupts) : undefined,
      damageDealt: newDmg !== '' ? Number(newDmg) : undefined,
      damageTaken: newTkn !== '' ? Number(newTkn) : undefined,
      healing: newHeal !== '' ? Number(newHeal) : undefined,
      playedAt: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      note: newNote.trim() || undefined,
      source: 'manual',
    };
    onAddMatch(entry);
    setNewAllyScore('');
    setNewEnemyScore('');
    setNewKills('');
    setNewAssists('');
    setNewInterrupts('');
    setNewDmg('');
    setNewTkn('');
    setNewHeal('');
    setNewNote('');
    setNewSurrendered(false);
    setNewModeOverride(null);
    onSetShowAddForm(false);
  };

  return (
    <section className="rounded-md border border-[#1f2533] bg-[#10131a] p-3.5 space-y-3 min-w-0">
      {/* UniteAPI-style Top Bar: Mode Dropdown + Hero Filter Chip + Add Match */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <select
            aria-label="Mode Match History"
            value={activeMode}
            onChange={(e) => {
              setNewModeOverride(null);
              onChangeMode(e.target.value as MatchModeFilter);
            }}
            className="h-9 px-3 rounded bg-[#141821] border border-[#5c6882] text-xs font-semibold text-[#f8fafc] w-[150px]"
          >
            <option value="All">Semua Mode</option>
            {MATCH_MODE_LIST.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          {selectedHeroSlug && POKEMON_BY_SLUG[selectedHeroSlug] && (
            <button
              type="button"
              onClick={onClearHeroFilter}
              className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded bg-[#38bdf8]/15 border border-[#38bdf8]/50 text-xs font-semibold text-[#38bdf8]"
            >
              <span>Filter: {POKEMON_BY_SLUG[selectedHeroSlug].displayName}</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSetShowAddForm(!showAddForm)}
          className="flex items-center gap-1 min-h-[38px] px-3 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-semibold text-[#f8fafc] shrink-0"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Catat Match
        </button>
      </div>

      {/* Add Match Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmitMatch}
          className="p-3 rounded bg-[#141821] border border-[#5c6882] space-y-2.5 text-xs"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label htmlFor="m-result" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Hasil
              </label>
              <select
                id="m-result"
                value={newResult}
                onChange={(e) => setNewResult(e.target.value as MatchResult)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              >
                <option value="win">Win</option>
                <option value="loss">Loss</option>
              </select>
            </div>
            <div>
              <label htmlFor="m-mode" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Mode
              </label>
              <select
                id="m-mode"
                value={newMode}
                onChange={(e) => setNewModeOverride(e.target.value as MatchMode)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              >
                {MATCH_MODE_LIST.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label htmlFor="m-hero" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Pokemon
              </label>
              <select
                id="m-hero"
                value={newSlug}
                onChange={(e) => handleChangeHero(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              >
                {POKEMON_LIST.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.displayName} ({p.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label htmlFor="m-move1" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Move 1
              </label>
              <select
                id="m-move1"
                value={newMove1}
                onChange={(e) => setNewMove1(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              >
                <option value="">-</option>
                {slot1Options.map((mv) => (
                  <option key={mv} value={mv}>
                    {mv}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-move2" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Move 2
              </label>
              <select
                id="m-move2"
                value={newMove2}
                onChange={(e) => setNewMove2(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              >
                <option value="">-</option>
                {slot2Options.map((mv) => (
                  <option key={mv} value={mv}>
                    {mv}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-item" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Battle Item
              </label>
              <select
                id="m-item"
                value={newBattleItem}
                onChange={(e) => setNewBattleItem(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              >
                <option value="">-</option>
                {BATTLE_ITEMS.map((it) => (
                  <option key={it} value={it}>
                    {it}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-queue" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Queue
              </label>
              <select
                id="m-queue"
                value={newQueue}
                onChange={(e) => setNewQueue(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              >
                <option value="5-stack">5-stack</option>
                <option value="Trio">Trio</option>
                <option value="Duo">Duo</option>
                <option value="Solo">Solo</option>
                <option value="Scrim">Scrim</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            <input
              type="number"
              aria-label="Skor Tim"
              placeholder="Skor Tim"
              value={newAllyScore}
              onChange={(e) => setNewAllyScore(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="Skor Lawan"
              placeholder="Skor Lawan"
              value={newEnemyScore}
              onChange={(e) => setNewEnemyScore(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="Level Akhir"
              placeholder="End Lv"
              min={1}
              max={15}
              value={newEndLevel}
              onChange={(e) => setNewEndLevel(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="KO"
              placeholder="KO"
              value={newKills}
              onChange={(e) => setNewKills(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="Assist"
              placeholder="AST"
              value={newAssists}
              onChange={(e) => setNewAssists(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="Interrupt"
              placeholder="INT"
              value={newInterrupts}
              onChange={(e) => setNewInterrupts(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              aria-label="Damage Dealt"
              placeholder="DMG (mis. 95000)"
              value={newDmg}
              onChange={(e) => setNewDmg(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="Damage Taken"
              placeholder="TKN (mis. 42000)"
              value={newTkn}
              onChange={(e) => setNewTkn(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="Healing"
              placeholder="HEAL (mis. 12000)"
              value={newHeal}
              onChange={(e) => setNewHeal(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              type="text"
              aria-label="Catatan match"
              placeholder="Catatan singkat (misal: Rotasi early ke Bot 7:20)..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="flex-1 h-8 px-2.5 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[#d4dce8] shrink-0">
              <input
                type="checkbox"
                checked={newSurrendered}
                onChange={(e) => setNewSurrendered(e.target.checked)}
                className="accent-[#f5b951]"
              />
              Surrendered
            </label>
            <div className="flex gap-1.5 justify-end shrink-0">
              <button
                type="button"
                onClick={() => onSetShowAddForm(false)}
                className="px-2.5 py-1 rounded bg-[#10131a] border border-[#5c6882] text-[11px] text-[#d4dce8]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded bg-[#6d3be8] hover:bg-[#7b4df0] text-[11px] font-semibold text-white"
              >
                Simpan
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Match History Rows */}
      {pageMatches.length === 0 ? (
        <div className="p-6 rounded bg-[#141821] border border-[#1f2533] text-center space-y-2">
          <p className="text-xs text-[#9aa5b8]">
            {filteredMatches.length === 0 && matches.length > 0
              ? 'Tidak ada match pada filter mode atau hero ini.'
              : 'Belum ada match history tersimpan. Paste blok match dari tab UniteAPI atau catat match manual.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {selectedHeroSlug && (
              <button
                type="button"
                onClick={onClearHeroFilter}
                className="px-3 py-1.5 rounded bg-[#10131a] border border-[#5c6882] text-xs font-semibold text-[#d4dce8]"
              >
                Hapus Filter Hero
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSmartPaste}
              className="px-3 py-1.5 rounded bg-[#10131a] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-semibold text-[#38bdf8]"
            >
              Paste dari UniteAPI
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {pageMatches.map((m) => {
            const p = POKEMON_BY_SLUG[m.pokemonSlug];
            if (!p) return null;
            const isWin = m.result === 'win';
            const hasTeamScore = m.allyScore !== undefined && m.enemyScore !== undefined;

            return (
              <article
                key={m.id}
                className={`rounded border bg-[#141821] overflow-hidden flex ${
                  isWin ? 'border-[#4ade80]/30' : 'border-[#c82d42]/35'
                }`}
              >
                {/* Left-edge vertical result stripe matching UniteAPI */}
                <div
                  className={`w-[4px] shrink-0 ${isWin ? 'bg-[#4ade80]' : 'bg-[#c82d42]'}`}
                  aria-hidden="true"
                />

                {/* Desktop 5-column UniteAPI layout + clean mobile stack */}
                <div className="flex-1 min-w-0 p-2.5 md:px-3 md:py-2.5 flex flex-col md:grid md:grid-cols-[126px_minmax(0,1.25fr)_78px_102px_148px_24px] md:items-center gap-2.5">
                  {/* Col 1: Meta */}
                  <div className="flex md:flex-col items-center md:items-start justify-between gap-1.5 min-w-0">
                    <div className="flex flex-wrap items-center md:flex-col md:items-start gap-1 min-w-0">
                      <span className="text-xs font-bold text-[#f8fafc] truncate">
                        {m.playedAt || m.mode}
                      </span>
                      <span className="text-[10px] text-[#9aa5b8] truncate">
                        {m.arena || m.mode}
                      </span>
                      <div className="flex flex-wrap items-center gap-1">
                        {m.queueType && (
                          <span className="text-[10px] text-[#d4dce8]">{m.queueType}</span>
                        )}
                        {m.queueType && (
                          <span className="text-[10px] text-[#5c6882]">·</span>
                        )}
                        <span className="text-[10px] text-[#b794ff] font-medium">{m.mode}</span>
                      </div>
                      {m.surrendered && (
                        <span className="px-1.5 py-0.5 rounded-[2px] bg-[#f5b951]/20 border border-[#f5b951]/50 text-[#f5b951] text-[9px] font-bold uppercase leading-none">
                          Surrendered
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 md:hidden shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleMatchResult(m.id)}
                        title="Klik untuk ubah Win/Loss"
                        className={`px-2 py-0.5 rounded-[3px] text-[10px] font-bold uppercase border ${
                          isWin
                            ? 'bg-[#4ade80]/15 border-[#4ade80]/50 text-[#4ade80]'
                            : 'bg-[#c82d42]/15 border-[#f88996]/50 text-[#f88996]'
                        }`}
                      >
                        {isWin ? 'WIN' : 'LOSS'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveMatch(m.id)}
                        aria-label={`Hapus match ${p.displayName}`}
                        className="p-1 text-[#9aa5b8] hover:text-[#f88996]"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Col 2: Pokémon + Level + Moves */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="relative shrink-0">
                      <PokemonAvatar slug={p.slug} size="md" />
                      {m.endLevel !== undefined && (
                        <span className="absolute -bottom-1 -right-1 px-1 rounded-[2px] bg-[#090b0f] border border-[#5c6882] text-[9px] font-bold text-[#f8fafc] tabular-nums leading-tight">
                          {m.endLevel}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-bold text-[#f8fafc] truncate">
                          {p.displayName}
                        </span>
                        <RoleIcon role={p.role} className="w-3 h-3 shrink-0" />
                        <button
                          type="button"
                          onClick={() => onToggleMatchResult(m.id)}
                          title="Klik untuk ubah Win/Loss"
                          className={`hidden md:inline-flex px-1.5 py-0.2 rounded-[2px] text-[9px] font-bold uppercase border shrink-0 ${
                            isWin
                              ? 'bg-[#4ade80]/10 border-[#4ade80]/40 text-[#4ade80]'
                              : 'bg-[#c82d42]/15 border-[#f88996]/40 text-[#f88996]'
                          }`}
                        >
                          {isWin ? 'W' : 'L'}
                        </button>
                      </div>
                      {(m.move1 || m.move2) && (
                        <div className="text-[10px] text-[#d4dce8] truncate">
                          {[m.move1, m.move2].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {(m.battleItem || m.note) && (
                        <div className="text-[10px] text-[#9aa5b8] truncate">
                          {[m.battleItem, m.note].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Mobile 3-block stat grid; Desktop individual columns */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1f2533] md:contents">
                    {/* Col 3: Match Score */}
                    <div className="text-center tabular-nums">
                      {hasTeamScore ? (
                        <div className="leading-tight">
                          <div className="font-display font-bold text-sm text-[#b794ff]">
                            {m.allyScore}
                          </div>
                          <div className="text-[9px] uppercase text-[#9aa5b8]">vs</div>
                          <div className="font-display font-bold text-sm text-[#f2a866]">
                            {m.enemyScore}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="font-display font-bold text-sm text-[#f8fafc]">
                            {m.score ?? '-'}
                          </div>
                          <div className="text-[9px] uppercase text-[#9aa5b8]">Score</div>
                        </div>
                      )}
                    </div>

                    {/* Col 4: KO / AST / INT */}
                    <div className="text-center tabular-nums">
                      <div className="text-xs font-bold text-[#f8fafc] whitespace-nowrap">
                        {m.kills ?? '-'} <span className="text-[#5c6882]">/</span>{' '}
                        {m.assists ?? '-'} <span className="text-[#5c6882]">/</span>{' '}
                        {m.interrupts ?? '-'}
                      </div>
                      <div className="text-[9px] uppercase tracking-wide text-[#9aa5b8]">
                        KO · AST · INT
                      </div>
                    </div>

                    {/* Col 5: DMG / TKN / HEAL */}
                    <div className="grid grid-cols-3 gap-1 text-center tabular-nums">
                      <div>
                        <div className="text-[11px] font-bold text-[#f88996]">
                          {formatCompactDamage(m.damageDealt)}
                        </div>
                        {m.damageDealtPct !== undefined && (
                          <div className="text-[9px] text-[#9aa5b8]">{m.damageDealtPct}%</div>
                        )}
                        <div className="text-[9px] uppercase text-[#9aa5b8]">DMG</div>
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-[#b794ff]">
                          {formatCompactDamage(m.damageTaken)}
                        </div>
                        {m.damageTakenPct !== undefined && (
                          <div className="text-[9px] text-[#9aa5b8]">{m.damageTakenPct}%</div>
                        )}
                        <div className="text-[9px] uppercase text-[#9aa5b8]">TKN</div>
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-[#4ade80]">
                          {formatCompactDamage(m.healing)}
                        </div>
                        {m.healingPct !== undefined && (
                          <div className="text-[9px] text-[#9aa5b8]">{m.healingPct}%</div>
                        )}
                        <div className="text-[9px] uppercase text-[#9aa5b8]">HEAL</div>
                      </div>
                    </div>
                  </div>

                  {/* Col 6: Delete (desktop) */}
                  <button
                    type="button"
                    onClick={() => onRemoveMatch(m.id)}
                    aria-label={`Hapus match ${p.displayName}`}
                    className="hidden md:flex items-center justify-center p-1 rounded-[3px] text-[#9aa5b8] hover:text-[#f88996]"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Bar + Range Info */}
      {filteredMatches.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#1f2533]">
          <span className="text-[11px] text-[#9aa5b8] tabular-nums">
            Menampilkan {startIdx + 1}-{Math.min(startIdx + MATCHES_PER_PAGE, filteredMatches.length)} dari{' '}
            {filteredMatches.length} match (maks 20 terbaru dipakai untuk Most Used)
          </span>

          {totalPages > 1 && (
            <div className="flex items-center gap-1 justify-end">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Halaman Match History sebelumnya"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded bg-[#141821] hover:bg-[#1b212e] disabled:opacity-35 border border-[#1f2533] text-[#d4dce8]"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                .slice(0, 7)
                .map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    aria-current={n === safePage ? 'page' : undefined}
                    className={`min-w-[36px] min-h-[36px] px-2 rounded text-xs font-bold tabular-nums border ${
                      n === safePage
                        ? 'bg-[#1b212e] border-[#b794ff] text-[#f8fafc]'
                        : 'bg-[#141821] border-[#1f2533] text-[#9aa5b8] hover:text-[#f8fafc]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Halaman Match History berikutnya"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded bg-[#141821] hover:bg-[#1b212e] disabled:opacity-35 border border-[#1f2533] text-[#d4dce8]"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Linked Team Scrim / Draft History */}
      {linkedTeam && linkedDrafts.length > 0 && (
        <div className="pt-3 border-t border-[#1f2533] space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#b794ff]">
            Riwayat Draft &amp; Scrim Studio ({linkedTeam.name})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {linkedDrafts.slice(0, 6).map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded bg-[#141821] border border-[#1f2533] text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#f8fafc] truncate">{d.draftName}</div>
                  <div className="text-[10px] text-[#9aa5b8] truncate">
                    {d.leftTeamName} vs {d.rightTeamName} · {d.sets.length} Set
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDraftInSimulator(d)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] bg-[#10131a] hover:bg-[#1b212e] border border-[#5c6882] text-[10px] text-[#d4dce8] shrink-0"
                >
                  <ExternalLink className="w-3 h-3" aria-hidden="true" /> Buka
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
