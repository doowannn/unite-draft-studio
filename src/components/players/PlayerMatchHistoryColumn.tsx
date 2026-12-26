import { ExternalLink, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../../data/pokemonCatalog';
import type { SavedDraft } from '../../types/draft';
import type { MatchMode, MatchResult, PlayerMatchEntry } from '../../types/player';
import type { RivalTeam } from '../../types/rival';
import { RoleIcon } from '../BrandAssets';
import { PokemonAvatar } from '../PokemonAvatar';

interface PlayerMatchHistoryColumnProps {
  matches: PlayerMatchEntry[];
  linkedTeam: RivalTeam | null;
  savedDrafts: SavedDraft[];
  onAddMatch: (match: PlayerMatchEntry) => void;
  onRemoveMatch: (id: string) => void;
  onOpenDraftInSimulator: (draft: SavedDraft) => void;
  onOpenSmartPaste: () => void;
}

function formatDamage(val?: number): string {
  if (val === undefined) return '-';
  if (val >= 1000) return `${(val / 1000).toFixed(1)}k`;
  return String(val);
}

export function PlayerMatchHistoryColumn({
  matches,
  linkedTeam,
  savedDrafts,
  onAddMatch,
  onRemoveMatch,
  onOpenDraftInSimulator,
  onOpenSmartPaste,
}: PlayerMatchHistoryColumnProps) {
  const [modeFilter, setModeFilter] = useState<'All' | 'Ranked' | 'Tournament' | 'Casual'>('All');
  const [heroFilter, setHeroFilter] = useState<string>('All');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newResult, setNewResult] = useState<MatchResult>('win');
  const [newMode, setNewMode] = useState<MatchMode>('Ranked');
  const [newSlug, setNewSlug] = useState('blaziken');
  const [newScore, setNewScore] = useState('');
  const [newKills, setNewKills] = useState('');
  const [newAssists, setNewAssists] = useState('');
  const [newDmg, setNewDmg] = useState('');
  const [newNote, setNewNote] = useState('');

  const heroOptions = useMemo(() => {
    const slugs = Array.from(new Set(matches.map((m) => m.pokemonSlug)));
    return slugs
      .map((s) => POKEMON_BY_SLUG[s])
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [matches]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (modeFilter !== 'All' && m.mode !== modeFilter) return false;
      if (heroFilter !== 'All' && m.pokemonSlug !== heroFilter) return false;
      return true;
    });
  }, [matches, modeFilter, heroFilter]);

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
    const entry: PlayerMatchEntry = {
      id: `match-${Date.now()}`,
      result: newResult,
      mode: newMode,
      pokemonSlug: newSlug,
      score: newScore ? Number(newScore) : undefined,
      kills: newKills ? Number(newKills) : undefined,
      assists: newAssists ? Number(newAssists) : undefined,
      damageDealt: newDmg ? Number(newDmg) : undefined,
      playedAt: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      note: newNote.trim() || undefined,
      source: 'manual',
    };
    onAddMatch(entry);
    setNewScore('');
    setNewKills('');
    setNewAssists('');
    setNewDmg('');
    setNewNote('');
    setShowAddForm(false);
  };

  return (
    <section className="rounded-md border border-[#1f2533] bg-[#10131a] p-3.5 space-y-3 min-w-0">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'All', label: `Semua (${matches.length})` },
              { id: 'Ranked', label: 'Ranked' },
              { id: 'Tournament', label: 'Scrim/LCQ' },
              { id: 'Casual', label: 'Casual' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setModeFilter(f.id)}
              className={`shrink-0 px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                modeFilter === f.id
                  ? 'bg-[#1b212e] border-[#64748b] text-[#f8fafc]'
                  : 'bg-[#141821] border-[#1f2533] text-[#9aa5b8] hover:text-[#f8fafc]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {heroOptions.length > 0 && (
            <select
              aria-label="Filter riwayat berdasarkan Pokemon"
              value={heroFilter}
              onChange={(e) => setHeroFilter(e.target.value)}
              className="h-8 px-2 rounded bg-[#141821] border border-[#5c6882] text-[11px] text-[#d4dce8]"
            >
              <option value="All">Semua Hero</option>
              {heroOptions.map((h) => (
                <option key={h.slug} value={h.slug}>
                  {h.displayName}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="flex items-center gap-1 h-8 px-2.5 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-[11px] font-semibold text-[#f8fafc] shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Catat Match
          </button>
        </div>
      </div>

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
                onChange={(e) => setNewMode(e.target.value as MatchMode)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              >
                <option value="Ranked">Ranked</option>
                <option value="Tournament">Tournament / Scrim</option>
                <option value="Casual">Casual</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
            <div className="col-span-2">
              <label htmlFor="m-hero" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Pokemon
              </label>
              <select
                id="m-hero"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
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
            <input
              type="number"
              aria-label="Skor"
              placeholder="Skor"
              value={newScore}
              onChange={(e) => setNewScore(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="Kills"
              placeholder="Kills"
              value={newKills}
              onChange={(e) => setNewKills(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="Assists"
              placeholder="Assists"
              value={newAssists}
              onChange={(e) => setNewAssists(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <input
              type="number"
              aria-label="Damage Dealt"
              placeholder="DMG Dealt"
              value={newDmg}
              onChange={(e) => setNewDmg(e.target.value)}
              className="h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              aria-label="Catatan match"
              placeholder="Catatan singkat (misal: Rotasi early ke Bot 7:20)..."
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              className="flex-1 h-8 px-2.5 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
            />
            <div className="flex gap-1.5 justify-end">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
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

      {filteredMatches.length === 0 ? (
        <div className="p-6 rounded bg-[#141821] border border-[#1f2533] text-center space-y-2">
          <p className="text-xs text-[#9aa5b8]">
            Belum ada match history tersimpan. Paste log dari tab UniteAPI Anda atau catat match scrim/LCQ secara manual.
          </p>
          <button
            type="button"
            onClick={onOpenSmartPaste}
            className="px-3 py-1.5 rounded bg-[#10131a] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-semibold text-[#38bdf8]"
          >
            Paste dari UniteAPI
          </button>
        </div>
      ) : (
        <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
          {filteredMatches.map((m) => {
            const p = POKEMON_BY_SLUG[m.pokemonSlug];
            if (!p) return null;
            const isWin = m.result === 'win';
            return (
              <div
                key={m.id}
                className={`rounded border bg-[#141821] overflow-hidden flex ${
                  isWin ? 'border-[#4ade80]/30' : 'border-[#c82d42]/35'
                }`}
              >
                <div
                  className={`w-[4px] shrink-0 ${isWin ? 'bg-[#4ade80]' : 'bg-[#c82d42]'}`}
                  aria-hidden="true"
                />
                <div className="flex-1 min-w-0 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PokemonAvatar slug={p.slug} size="md" />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            isWin ? 'text-[#4ade80]' : 'text-[#f88996]'
                          }`}
                        >
                          {isWin ? 'WIN' : 'LOSS'}
                        </span>
                        <span className="text-[11px] font-bold text-[#f8fafc]">{p.displayName}</span>
                        <RoleIcon role={p.role} className="w-3 h-3 shrink-0" />
                        <span className="text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[#9aa5b8]">
                          {m.mode}
                        </span>
                        {m.playedAt && (
                          <span className="text-[10px] text-[#9aa5b8]">{m.playedAt}</span>
                        )}
                      </div>
                      {(m.move1 || m.move2 || m.battleItem) && (
                        <div className="text-[10px] text-[#9aa5b8] truncate">
                          {[m.move1, m.move2, m.battleItem].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {m.note && (
                        <div className="text-[11px] text-[#d4dce8] truncate">{m.note}</div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 text-[11px] tabular-nums">
                    <div className="flex items-center gap-2.5">
                      <div className="text-center">
                        <div className="text-[9px] uppercase text-[#9aa5b8]">Skor</div>
                        <div className="font-bold text-[#f8fafc]">{m.score ?? '-'}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-[9px] uppercase text-[#9aa5b8]">K / A</div>
                        <div className="font-bold text-[#f8fafc]">
                          {m.kills !== undefined || m.assists !== undefined
                            ? `${m.kills ?? 0} / ${m.assists ?? 0}`
                            : '-'}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-[9px] uppercase text-[#9aa5b8]">DMG</div>
                        <div className="font-bold text-[#f2a866]">
                          {formatDamage(m.damageDealt)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveMatch(m.id)}
                      aria-label={`Hapus match ${p.displayName}`}
                      className="p-1 rounded-[3px] text-[#9aa5b8] hover:text-[#f88996]"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
