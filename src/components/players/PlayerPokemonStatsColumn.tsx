import { Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../../data/pokemonCatalog';
import type { MasteryRibbon, PlayerPokemonStat } from '../../types/player';
import type { RivalPlayer } from '../../types/rival';
import { RoleIcon } from '../BrandAssets';
import { PokemonAvatar } from '../PokemonAvatar';

interface PlayerPokemonStatsColumnProps {
  stats: PlayerPokemonStat[];
  linkedPlayer: RivalPlayer | null;
  onAddStat: (stat: PlayerPokemonStat) => void;
  onRemoveStat: (slug: string) => void;
  onOpenSmartPaste: () => void;
}

const RIBBON_STYLE: Record<MasteryRibbon, { label: string; cls: string }> = {
  gold: { label: 'Gold', cls: 'bg-[#f5b951] text-[#090b0f]' },
  blue: { label: 'Blue', cls: 'bg-[#38bdf8] text-[#090b0f]' },
  green: { label: 'Green', cls: 'bg-[#4ade80] text-[#090b0f]' },
};

export function PlayerPokemonStatsColumn({
  stats,
  linkedPlayer,
  onAddStat,
  onRemoveStat,
  onOpenSmartPaste,
}: PlayerPokemonStatsColumnProps) {
  const [innerTab, setInnerTab] = useState<'stats' | 'pool'>('stats');
  const [sortBy, setSortBy] = useState<'games' | 'winRate'>('games');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSlug, setNewSlug] = useState('blaziken');
  const [newGames, setNewGames] = useState('50');
  const [newWr, setNewWr] = useState('55.0');

  const sortedStats = useMemo(() => {
    return [...stats].sort((a, b) =>
      sortBy === 'games'
        ? b.games - a.games || b.winRate - a.winRate
        : b.winRate - a.winRate || b.games - a.games
    );
  }, [stats, sortBy]);

  const maxGames = useMemo(
    () => Math.max(1, ...stats.map((s) => s.games)),
    [stats]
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

  return (
    <section className="rounded-md border border-[#1f2533] bg-[#10131a] p-3.5 space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded bg-[#141821] border border-[#1f2533] p-0.5">
          <button
            type="button"
            onClick={() => setInnerTab('stats')}
            className={`px-2.5 py-1 rounded-[3px] text-[11px] font-semibold transition-colors ${
              innerTab === 'stats'
                ? 'bg-[#1b212e] text-[#f8fafc] border border-[#5c6882]'
                : 'text-[#9aa5b8] hover:text-[#f8fafc] border border-transparent'
            }`}
          >
            Pokemon Stats ({stats.length})
          </button>
          {linkedPlayer && (
            <button
              type="button"
              onClick={() => setInnerTab('pool')}
              className={`px-2.5 py-1 rounded-[3px] text-[11px] font-semibold transition-colors ${
                innerTab === 'pool'
                  ? 'bg-[#1b212e] text-[#f8fafc] border border-[#5c6882]'
                  : 'text-[#9aa5b8] hover:text-[#f8fafc] border border-transparent'
              }`}
            >
              Pool Notes
            </button>
          )}
        </div>

        {innerTab === 'stats' && (
          <div className="flex items-center gap-1">
            <select
              aria-label="Urutkan statistik Pokemon"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'games' | 'winRate')}
              className="h-7 px-2 rounded bg-[#141821] border border-[#5c6882] text-[10px] text-[#d4dce8]"
            >
              <option value="games">Urut: Games</option>
              <option value="winRate">Urut: Win%</option>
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

      {innerTab === 'stats' && showAddForm && (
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

      {innerTab === 'stats' ? (
        sortedStats.length === 0 ? (
          <div className="p-5 rounded bg-[#141821] border border-[#1f2533] text-center space-y-2">
            <p className="text-xs text-[#9aa5b8]">
              Belum ada statistik per Pokemon. UniteAPI mengenkripsi tabel detail, gunakan Smart Paste dari tab UniteAPI Anda atau tambah manual.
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
          <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-0.5">
            {sortedStats.map((s) => {
              const p = POKEMON_BY_SLUG[s.slug];
              if (!p) return null;
              const usagePct = Math.max(8, Math.round((s.games / maxGames) * 100));
              const wrColor =
                s.winRate >= 58
                  ? 'text-[#4ade80]'
                  : s.winRate >= 50
                  ? 'text-[#d4dce8]'
                  : 'text-[#f88996]';
              const barColor =
                s.winRate >= 58
                  ? 'bg-[#4ade80]'
                  : s.winRate >= 50
                  ? 'bg-[#6d3be8]'
                  : 'bg-[#c82d42]';

              return (
                <div
                  key={s.slug}
                  className="p-2 rounded bg-[#141821] border border-[#1f2533] hover:border-[#5c6882] transition-colors space-y-1.5"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PokemonAvatar slug={p.slug} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-xs font-bold text-[#f8fafc] truncate">
                            {p.displayName}
                          </span>
                          <RoleIcon role={p.role} className="w-3 h-3 shrink-0" />
                          {s.ribbon && (
                            <span
                              className={`px-1 rounded-[2px] text-[8px] font-bold uppercase shrink-0 ${RIBBON_STYLE[s.ribbon].cls}`}
                            >
                              {RIBBON_STYLE[s.ribbon].label}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-[#d4dce8] tabular-nums shrink-0">
                          {s.games}G
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 h-1.5 rounded-[2px] bg-[#10131a] overflow-hidden">
                          <div
                            className={`h-full rounded-[2px] ${barColor}`}
                            style={{ width: `${Math.min(100, s.winRate)}%` }}
                          />
                        </div>
                        <span className={`text-[10px] font-bold tabular-nums w-10 text-right ${wrColor}`}>
                          {s.winRate.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-[2px] mt-1 bg-[#10131a] rounded-[1px] overflow-hidden">
                        <div className="h-full bg-[#5c6882]" style={{ width: `${usagePct}%` }} />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveStat(s.slug)}
                      aria-label={`Hapus ${p.displayName} dari statistik`}
                      className="p-1 rounded-[3px] text-[#9aa5b8] hover:text-[#f88996] shrink-0"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        linkedPlayer && (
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
        )
      )}
    </section>
  );
}
