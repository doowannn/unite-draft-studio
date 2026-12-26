import { ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../../data/pokemonCatalog';
import type { MasteryRibbon, MatchModeFilter, PlayerPokemonStat } from '../../types/player';
import type { RivalPlayer } from '../../types/rival';
import { formatCompactDamage, type ModeRecentSummary } from '../../utils/playerMetrics';
import { RoleIcon } from '../BrandAssets';
import { PokemonAvatar } from '../PokemonAvatar';

interface PlayerPokemonStatsColumnProps {
  recentSummary: ModeRecentSummary;
  activeMode: MatchModeFilter;
  allTimeStats: PlayerPokemonStat[];
  linkedPlayer: RivalPlayer | null;
  selectedHeroSlug: string | null;
  onSelectHero: (slug: string | null) => void;
  onAddStat: (stat: PlayerPokemonStat) => void;
  onRemoveStat: (slug: string) => void;
  onOpenSmartPaste: () => void;
  onOpenQuickAddMatch: () => void;
}

const PAGE_SIZE = 5;

const RIBBON_STYLE: Record<MasteryRibbon, { label: string; cls: string }> = {
  gold: { label: 'Gold', cls: 'bg-[#f5b951] text-[#090b0f]' },
  blue: { label: 'Blue', cls: 'bg-[#38bdf8] text-[#090b0f]' },
  green: { label: 'Green', cls: 'bg-[#4ade80] text-[#090b0f]' },
};

function modeLabel(mode: MatchModeFilter): string {
  return mode === 'All' ? 'Semua' : mode;
}

function wrTextClass(wr: number): string {
  if (wr >= 55) return 'text-[#4ade80]';
  if (wr >= 50) return 'text-[#d4dce8]';
  return 'text-[#f88996]';
}

export function PlayerPokemonStatsColumn({
  recentSummary,
  activeMode,
  allTimeStats,
  linkedPlayer,
  selectedHeroSlug,
  onSelectHero,
  onAddStat,
  onRemoveStat,
  onOpenSmartPaste,
  onOpenQuickAddMatch,
}: PlayerPokemonStatsColumnProps) {
  const [innerTab, setInnerTab] = useState<'recent' | 'allTime' | 'pool'>('recent');
  const [sortBy, setSortBy] = useState<'games' | 'winRate'>('games');
  const [pageState, setPageState] = useState<{ key: string; value: number }>({ key: '', value: 1 });
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSlug, setNewSlug] = useState('blaziken');
  const [newGames, setNewGames] = useState('50');
  const [newWr, setNewWr] = useState('55.0');

  const pageKey = `${activeMode}|${innerTab}|${sortBy}`;
  const page = pageState.key === pageKey ? pageState.value : 1;
  const setPage = (updater: number | ((prev: number) => number)) => {
    setPageState((prev) => {
      const current = prev.key === pageKey ? prev.value : 1;
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { key: pageKey, value: next };
    });
  };

  const sortedAllTime = useMemo(() => {
    return [...allTimeStats].sort((a, b) =>
      sortBy === 'games'
        ? b.games - a.games || b.winRate - a.winRate
        : b.winRate - a.winRate || b.games - a.games
    );
  }, [allTimeStats, sortBy]);

  const allTimeMap = useMemo(() => {
    const map = new Map<string, PlayerPokemonStat>();
    for (const s of allTimeStats) map.set(s.slug, s);
    return map;
  }, [allTimeStats]);

  const totalRecentPages = Math.max(1, Math.ceil(recentSummary.mostUsedPokemon.length / PAGE_SIZE));
  const safeRecentPage = Math.min(page, totalRecentPages);
  const recentSlice = recentSummary.mostUsedPokemon.slice(
    (safeRecentPage - 1) * PAGE_SIZE,
    safeRecentPage * PAGE_SIZE
  );

  const totalAllTimePages = Math.max(1, Math.ceil(sortedAllTime.length / PAGE_SIZE));
  const safeAllTimePage = Math.min(page, totalAllTimePages);
  const allTimeSlice = sortedAllTime.slice(
    (safeAllTimePage - 1) * PAGE_SIZE,
    safeAllTimePage * PAGE_SIZE
  );

  const handleSubmitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const games = Number(newGames);
    const winRate = Number(newWr);
    if (!POKEMON_BY_SLUG[newSlug] || !Number.isFinite(games) || games <= 0) return;
    if (!Number.isFinite(winRate) || winRate < 0 || winRate > 100) return;
    onAddStat({ slug: newSlug, games: Math.round(games), winRate: Number(winRate.toFixed(1)) });
    setShowAddForm(false);
  };

  const renderPagination = (current: number, total: number) => {
    if (total <= 1) return null;
    const nums = Array.from({ length: total }, (_, idx) => idx + 1);
    return (
      <div className="flex items-center justify-center gap-1 pt-2 border-t border-[#1f2533]">
        <button
          type="button"
          disabled={current <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          aria-label="Halaman Pokemon sebelumnya"
          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded bg-[#141821] hover:bg-[#1b212e] disabled:opacity-35 border border-[#1f2533] text-[#d4dce8]"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        {nums.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setPage(n)}
            aria-current={n === current ? 'page' : undefined}
            className={`min-w-[34px] min-h-[34px] px-2 rounded text-[11px] font-bold tabular-nums border ${
              n === current
                ? 'bg-[#1b212e] border-[#b794ff] text-[#f8fafc]'
                : 'bg-[#141821] border-[#1f2533] text-[#9aa5b8] hover:text-[#f8fafc]'
            }`}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          disabled={current >= total}
          onClick={() => setPage((p) => Math.min(total, p + 1))}
          aria-label="Halaman Pokemon berikutnya"
          className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded bg-[#141821] hover:bg-[#1b212e] disabled:opacity-35 border border-[#1f2533] text-[#d4dce8]"
        >
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  };

  return (
    <section className="rounded-md border border-[#1f2533] bg-[#10131a] p-3.5 space-y-3 min-w-0">
      {/* Column title matching UniteAPI's uppercase left heading */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#f8fafc] truncate">
          {innerTab === 'recent'
            ? 'Most Used (20 Match)'
            : innerTab === 'allTime'
            ? 'Season Pokemon'
            : 'Pool Notes'}
        </h3>
        <span className="px-1.5 py-0.5 rounded-[3px] bg-[#141821] border border-[#1f2533] text-[10px] font-semibold uppercase tracking-wide text-[#b794ff] shrink-0">
          {innerTab === 'recent' ? modeLabel(activeMode) : innerTab === 'allTime' ? `${allTimeStats.length} Hero` : 'LCQ'}
        </span>
      </div>

      {/* Compact inner switcher */}
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        <div className="flex items-center gap-1 rounded bg-[#141821] border border-[#1f2533] p-0.5">
          <button
            type="button"
            onClick={() => setInnerTab('recent')}
            className={`px-2 py-1 rounded-[3px] text-[11px] font-semibold transition-colors ${
              innerTab === 'recent'
                ? 'bg-[#1b212e] text-[#f8fafc] border border-[#5c6882]'
                : 'text-[#9aa5b8] hover:text-[#f8fafc] border border-transparent'
            }`}
          >
            20 Match
          </button>
          <button
            type="button"
            onClick={() => setInnerTab('allTime')}
            className={`px-2 py-1 rounded-[3px] text-[11px] font-semibold transition-colors ${
              innerTab === 'allTime'
                ? 'bg-[#1b212e] text-[#f8fafc] border border-[#5c6882]'
                : 'text-[#9aa5b8] hover:text-[#f8fafc] border border-transparent'
            }`}
          >
            All-Time ({allTimeStats.length})
          </button>
          {linkedPlayer && (
            <button
              type="button"
              onClick={() => setInnerTab('pool')}
              className={`px-2 py-1 rounded-[3px] text-[11px] font-semibold transition-colors ${
                innerTab === 'pool'
                  ? 'bg-[#1b212e] text-[#f8fafc] border border-[#5c6882]'
                  : 'text-[#9aa5b8] hover:text-[#f8fafc] border border-transparent'
              }`}
            >
              Pool
            </button>
          )}
        </div>

        {innerTab === 'allTime' && (
          <div className="flex items-center gap-1">
            <select
              aria-label="Urutkan statistik Pokemon"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'games' | 'winRate')}
              className="h-7 px-1.5 rounded bg-[#141821] border border-[#5c6882] text-[10px] text-[#d4dce8]"
            >
              <option value="games">Games</option>
              <option value="winRate">Win%</option>
            </select>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              aria-label="Tambah statistik Pokemon manual"
              className="h-7 px-2 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-[10px] font-semibold text-[#d4dce8] flex items-center gap-1"
            >
              <Plus className="w-3 h-3" aria-hidden="true" /> Hero
            </button>
          </div>
        )}
      </div>

      {/* Add hero form (All-Time tab) */}
      {innerTab === 'allTime' && showAddForm && (
        <form
          onSubmit={handleSubmitAdd}
          className="p-2.5 rounded bg-[#141821] border border-[#5c6882] space-y-2 text-xs"
        >
          <div>
            <label htmlFor="stat-hero-select" className="text-[10px] text-[#9aa5b8] block mb-0.5">
              Pokemon
            </label>
            <select
              id="stat-hero-select"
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
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="stat-games-input" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Games
              </label>
              <input
                id="stat-games-input"
                type="number"
                min={1}
                max={99999}
                value={newGames}
                onChange={(e) => setNewGames(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              />
            </div>
            <div>
              <label htmlFor="stat-wr-input" className="text-[10px] text-[#9aa5b8] block mb-0.5">
                Win Rate (%)
              </label>
              <input
                id="stat-wr-input"
                type="number"
                step="0.1"
                min={0}
                max={100}
                value={newWr}
                onChange={(e) => setNewWr(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#10131a] border border-[#5c6882] text-xs text-[#f8fafc]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-1.5">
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
        </form>
      )}

      {/* TAB 1: MOST USED (LAST 20 MATCHES BY MODE) */}
      {innerTab === 'recent' &&
        (recentSummary.mostUsedPokemon.length === 0 ? (
          <div className="p-5 rounded bg-[#141821] border border-[#1f2533] text-center space-y-2.5">
            <p className="text-xs text-[#9aa5b8] leading-relaxed">
              Belum ada match tercatat untuk mode <strong className="text-[#f8fafc]">{modeLabel(activeMode)}</strong>.
              Most Used 20 Match akan dihitung otomatis setelah data match ditambahkan.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={onOpenSmartPaste}
                className="px-3 py-1.5 rounded bg-[#10131a] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-semibold text-[#38bdf8]"
              >
                Smart Paste
              </button>
              <button
                type="button"
                onClick={onOpenQuickAddMatch}
                className="px-3 py-1.5 rounded bg-[#6d3be8] hover:bg-[#7b4df0] text-xs font-semibold text-white"
              >
                Catat Match
              </button>
            </div>
            {allTimeStats.length > 0 && (
              <button
                type="button"
                onClick={() => setInnerTab('allTime')}
                className="text-[11px] text-[#b794ff] hover:underline"
              >
                Lihat All-Time Stats ({allTimeStats.length} hero)
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {recentSlice.map((entry, idx) => {
              const rankNum = (safeRecentPage - 1) * PAGE_SIZE + idx + 1;
              const p = POKEMON_BY_SLUG[entry.slug];
              if (!p) return null;
              const isSelected = selectedHeroSlug === entry.slug;
              const isFeatured = rankNum === 1;
              const matchedAllTime = allTimeMap.get(entry.slug);
              const moveLabel = [entry.topMoves[0], entry.topMoves[1]].filter(Boolean).join(' · ');

              if (isFeatured) {
                return (
                  <div key={entry.slug} className="space-y-2">
                    <button
                      type="button"
                      onClick={() => onSelectHero(isSelected ? null : entry.slug)}
                      aria-pressed={isSelected}
                      className={`w-full text-left p-3 rounded border transition-colors ${
                        isSelected
                          ? 'bg-[#1b212e] border-[#38bdf8]'
                          : 'bg-[#141821] border-[#6d3be8]/55 hover:border-[#b794ff]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <PokemonAvatar slug={p.slug} size="lg" />
                          <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-[3px] bg-[#f5b951] text-[#090b0f] text-[10px] font-bold flex items-center justify-center leading-none">
                            1
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-display font-bold text-base text-[#f8fafc] truncate">
                              {p.displayName}
                            </span>
                            <RoleIcon role={p.role} className="w-3.5 h-3.5 shrink-0" />
                          </div>

                          <div className="flex items-end gap-4 tabular-nums">
                            <div>
                              <div className="text-[10px] text-[#9aa5b8]">Games</div>
                              <div className="font-display font-bold text-lg text-[#f8fafc] leading-none">
                                {entry.games}
                                <span className="text-[10px] font-sans font-normal text-[#9aa5b8] ml-0.5">
                                  ({entry.sharePct}%)
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-[#9aa5b8]">Win%</div>
                              <div
                                className={`font-display font-bold text-lg leading-none ${wrTextClass(
                                  entry.winRate
                                )}`}
                              >
                                {entry.winRate.toFixed(1)}
                              </div>
                            </div>
                          </div>

                          {(moveLabel || entry.topBattleItem) && (
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              {entry.topMoves.filter(Boolean).map((mv) => (
                                <span
                                  key={mv}
                                  className="px-1.5 py-0.5 rounded-[2px] bg-[#10131a] border border-[#1f2533] text-[10px] text-[#d4dce8] truncate max-w-[120px]"
                                >
                                  {mv}
                                </span>
                              ))}
                              {entry.topBattleItem && (
                                <span className="px-1.5 py-0.5 rounded-[2px] bg-[#10131a] border border-[#38bdf8]/40 text-[10px] text-[#38bdf8] truncate max-w-[110px]">
                                  {entry.topBattleItem}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* UniteAPI-style #1 Breakdown Box (2 rows x 4 columns) */}
                    <div className="p-2.5 rounded bg-[#141821] border border-[#1f2533] space-y-2.5 text-center tabular-nums">
                      <div>
                        <div className="text-[9px] font-bold uppercase tracking-wider text-[#b794ff] text-left mb-1">
                          20 Match · {modeLabel(activeMode)}
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          <div>
                            <div className="font-bold text-xs text-[#f8fafc]">{entry.games}</div>
                            <div className="text-[9px] text-[#9aa5b8]">BATTLES</div>
                          </div>
                          <div>
                            <div className="font-bold text-xs text-[#4ade80]">{entry.wins}</div>
                            <div className="text-[9px] text-[#9aa5b8]">WINS</div>
                          </div>
                          <div>
                            <div className="font-bold text-xs text-[#f88996]">{entry.losses}</div>
                            <div className="text-[9px] text-[#9aa5b8]">LOSSES</div>
                          </div>
                          <div>
                            <div className="font-bold text-xs text-[#f5b951]">
                              {entry.avgKills !== undefined || entry.avgAssists !== undefined
                                ? `${entry.avgKills ?? 0}/${entry.avgAssists ?? 0}`
                                : '-'}
                            </div>
                            <div className="text-[9px] text-[#9aa5b8]">AVG K/A</div>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#1f2533]">
                        {matchedAllTime ? (
                          <>
                            <div className="text-[9px] font-bold uppercase tracking-wider text-[#9aa5b8] text-left mb-1">
                              All-Time / Season
                            </div>
                            <div className="grid grid-cols-4 gap-1">
                              <div>
                                <div className="font-bold text-xs text-[#f8fafc]">
                                  {matchedAllTime.allTimeGames ?? matchedAllTime.games}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">BATTLES</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#4ade80]">
                                  {matchedAllTime.allTimeWins ?? matchedAllTime.wins ?? '-'}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">WINS</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#f88996]">
                                  {matchedAllTime.allTimeLosses ?? matchedAllTime.losses ?? '-'}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">LOSSES</div>
                              </div>
                              <div>
                                <div className={`font-bold text-xs ${wrTextClass(matchedAllTime.winRate)}`}>
                                  {matchedAllTime.winRate.toFixed(1)}%
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">WIN%</div>
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-[9px] font-bold uppercase tracking-wider text-[#9aa5b8] text-left mb-1">
                              Rata-rata 20 Match
                            </div>
                            <div className="grid grid-cols-4 gap-1">
                              <div>
                                <div className="font-bold text-xs text-[#f5b951]">
                                  {entry.avgScore !== undefined ? Math.round(entry.avgScore) : '-'}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">SCORE</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#f88996]">
                                  {formatCompactDamage(entry.avgDamageDealt)}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">DMG</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#d4dce8]">
                                  {entry.sharePct}%
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">PICK%</div>
                              </div>
                              <div>
                                <div className={`font-bold text-xs ${wrTextClass(entry.winRate)}`}>
                                  {entry.winRate.toFixed(1)}%
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">WIN%</div>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <button
                  key={entry.slug}
                  type="button"
                  onClick={() => onSelectHero(isSelected ? null : entry.slug)}
                  aria-pressed={isSelected}
                  className={`w-full text-left px-2.5 py-2 rounded border flex items-center gap-2.5 min-w-0 transition-colors ${
                    isSelected
                      ? 'bg-[#1b212e] border-[#38bdf8]'
                      : 'bg-[#141821] border-[#1f2533] hover:border-[#5c6882]'
                  }`}
                >
                  <span className="w-4 text-[11px] font-bold text-[#9aa5b8] tabular-nums text-center shrink-0">
                    {rankNum}
                  </span>
                  <PokemonAvatar slug={p.slug} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="text-xs font-bold text-[#f8fafc] truncate">
                        {p.displayName}
                      </span>
                      <RoleIcon role={p.role} className="w-3 h-3 shrink-0" />
                    </div>
                    <div className="text-[10px] text-[#9aa5b8] truncate">
                      {moveLabel || entry.topBattleItem || `${entry.wins}W - ${entry.losses}L`}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 tabular-nums text-right">
                    <div>
                      <div className="text-[9px] text-[#9aa5b8]">Games</div>
                      <div className="text-xs font-bold text-[#f8fafc] leading-tight">
                        {entry.games}
                      </div>
                    </div>
                    <div className="w-10">
                      <div className="text-[9px] text-[#9aa5b8]">Win%</div>
                      <div className={`text-xs font-bold leading-tight ${wrTextClass(entry.winRate)}`}>
                        {entry.winRate.toFixed(1)}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}

            {selectedHeroSlug && (
              <button
                type="button"
                onClick={() => onSelectHero(null)}
                className="w-full py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#38bdf8]/40 text-[11px] font-semibold text-[#38bdf8]"
              >
                Tampilkan Semua Hero di Match History
              </button>
            )}

            {renderPagination(safeRecentPage, totalRecentPages)}
          </div>
        ))}

      {/* TAB 2: ALL-TIME / SEASON POKEMON STATS */}
      {innerTab === 'allTime' &&
        (sortedAllTime.length === 0 ? (
          <div className="p-5 rounded bg-[#141821] border border-[#1f2533] text-center space-y-2">
            <p className="text-xs text-[#9aa5b8]">
              Belum ada Season Pokemon tersimpan. Paste tabel Season Pokemon dari UniteAPI atau tambah manual lewat tombol + Hero.
            </p>
            <button
              type="button"
              onClick={onOpenSmartPaste}
              className="px-3 py-1.5 rounded bg-[#10131a] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-semibold text-[#38bdf8]"
            >
              Buka Smart Paste
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {allTimeSlice.map((s, idx) => {
              const rankNum = (safeAllTimePage - 1) * PAGE_SIZE + idx + 1;
              const p = POKEMON_BY_SLUG[s.slug];
              if (!p) return null;
              const isFeatured = rankNum === 1;

              if (isFeatured) {
                return (
                  <div key={s.slug} className="space-y-2">
                    <div className="p-3 rounded bg-[#141821] border border-[#6d3be8]/55 flex items-start gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <PokemonAvatar slug={p.slug} size="lg" />
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-[3px] bg-[#f5b951] text-[#090b0f] text-[10px] font-bold flex items-center justify-center leading-none">
                          1
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="font-display font-bold text-base text-[#f8fafc] truncate">
                              {p.displayName}
                            </span>
                            <RoleIcon role={p.role} className="w-3.5 h-3.5 shrink-0" />
                            {s.ribbon && (
                              <span
                                className={`px-1 rounded-[2px] text-[8px] font-bold uppercase ${RIBBON_STYLE[s.ribbon].cls}`}
                              >
                                {RIBBON_STYLE[s.ribbon].label}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveStat(s.slug)}
                            aria-label={`Hapus ${p.displayName} dari statistik`}
                            className="p-1 text-[#9aa5b8] hover:text-[#f88996]"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="flex items-end gap-4 tabular-nums">
                          <div>
                            <div className="text-[10px] text-[#9aa5b8]">Games</div>
                            <div className="font-display font-bold text-lg text-[#f8fafc] leading-none">
                              {s.games}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-[#9aa5b8]">Win%</div>
                            <div
                              className={`font-display font-bold text-lg leading-none ${wrTextClass(
                                s.winRate
                              )}`}
                            >
                              {s.winRate.toFixed(1)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {(s.wins !== undefined || s.allTimeGames !== undefined) && (
                      <div className="p-2.5 rounded bg-[#141821] border border-[#1f2533] space-y-2 text-center tabular-nums">
                        {s.wins !== undefined && (
                          <div>
                            <div className="text-[9px] font-bold uppercase tracking-wider text-[#9aa5b8] text-left mb-1">
                              Season
                            </div>
                            <div className="grid grid-cols-4 gap-1">
                              <div>
                                <div className="font-bold text-xs text-[#f8fafc]">{s.games}</div>
                                <div className="text-[9px] text-[#9aa5b8]">BATTLES</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#4ade80]">{s.wins}</div>
                                <div className="text-[9px] text-[#9aa5b8]">WINS</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#f88996]">
                                  {s.losses ?? '-'}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">LOSSES</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#f5b951]">
                                  {s.mvps ?? '-'}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">MVP</div>
                              </div>
                            </div>
                          </div>
                        )}
                        {s.allTimeGames !== undefined && (
                          <div className={s.wins !== undefined ? 'pt-2 border-t border-[#1f2533]' : ''}>
                            <div className="text-[9px] font-bold uppercase tracking-wider text-[#9aa5b8] text-left mb-1">
                              All Time
                            </div>
                            <div className="grid grid-cols-4 gap-1">
                              <div>
                                <div className="font-bold text-xs text-[#f8fafc]">
                                  {s.allTimeGames}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">BATTLES</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#4ade80]">
                                  {s.allTimeWins ?? '-'}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">WINS</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#f88996]">
                                  {s.allTimeLosses ?? '-'}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">LOSSES</div>
                              </div>
                              <div>
                                <div className="font-bold text-xs text-[#f5b951]">
                                  {s.allTimeMvps ?? '-'}
                                </div>
                                <div className="text-[9px] text-[#9aa5b8]">MVP</div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={s.slug}
                  className="px-2.5 py-2 rounded bg-[#141821] border border-[#1f2533] flex items-center gap-2 min-w-0"
                >
                  <span className="w-4 text-[11px] font-bold text-[#9aa5b8] tabular-nums text-center shrink-0">
                    {rankNum}
                  </span>
                  <PokemonAvatar slug={p.slug} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="text-xs font-bold text-[#f8fafc] truncate">
                        {p.displayName}
                      </span>
                      {s.ribbon && (
                        <span
                          className={`px-1 rounded-[2px] text-[8px] font-bold uppercase shrink-0 ${RIBBON_STYLE[s.ribbon].cls}`}
                        >
                          {RIBBON_STYLE[s.ribbon].label}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 tabular-nums text-right">
                    <div>
                      <div className="text-[9px] text-[#9aa5b8]">Games</div>
                      <div className="text-xs font-bold text-[#f8fafc] leading-tight">
                        {s.games}
                      </div>
                    </div>
                    <div className="w-10">
                      <div className="text-[9px] text-[#9aa5b8]">Win%</div>
                      <div className={`text-xs font-bold leading-tight ${wrTextClass(s.winRate)}`}>
                        {s.winRate.toFixed(1)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveStat(s.slug)}
                      aria-label={`Hapus ${p.displayName} dari statistik`}
                      className="p-1 text-[#9aa5b8] hover:text-[#f88996]"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}

            {renderPagination(safeAllTimePage, totalAllTimePages)}
          </div>
        ))}

      {/* TAB 3: LINKED LCQ POOL NOTES */}
      {innerTab === 'pool' && linkedPlayer && (
        <div className="space-y-2.5">
          {(
            [
              { label: 'Must Ban / Main', list: linkedPlayer.priorityPicks.mustBan, cls: 'text-[#f88996]' },
              { label: 'Priority Pick', list: linkedPlayer.priorityPicks.primary, cls: 'text-[#f2a866]' },
              { label: 'Comfort / Flex', list: linkedPlayer.priorityPicks.comfort, cls: 'text-[#d4dce8]' },
            ] as const
          ).map((row) => (
            <div key={row.label} className="p-2.5 rounded bg-[#141821] border border-[#1f2533] space-y-1.5">
              <div className={`text-[10px] font-bold uppercase tracking-wider ${row.cls}`}>
                {row.label}
              </div>
              {row.list.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {row.list.map((slug) => (
                    <div
                      key={slug}
                      className="inline-flex items-center gap-1 pr-2 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[11px] text-[#d4dce8]"
                    >
                      <PokemonAvatar slug={slug} size="xs" />
                      <span>{POKEMON_BY_SLUG[slug]?.displayName || slug}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-[11px] text-[#9aa5b8]">Kosong</span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
