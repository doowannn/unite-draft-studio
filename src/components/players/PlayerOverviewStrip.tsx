import type { MatchModeFilter, ScoutedPlayerProfile } from '../../types/player';
import { formatCompactDamage, type ModeRecentSummary } from '../../utils/playerMetrics';

export type OverviewScope = 'recent20' | 'allTime';

interface PlayerOverviewStripProps {
  profile: ScoutedPlayerProfile;
  summary: ModeRecentSummary;
  scope: OverviewScope;
  activeMode: MatchModeFilter;
  onChangeScope: (scope: OverviewScope) => void;
  onChangeMode: (mode: MatchModeFilter) => void;
}

const MODE_OPTIONS: { id: MatchModeFilter; label: string }[] = [
  { id: 'All', label: 'Semua' },
  { id: 'Ranked', label: 'Ranked' },
  { id: 'Tournament', label: 'Tournament' },
  { id: 'Quick', label: 'Quick' },
  { id: 'Custom', label: 'Custom' },
  { id: 'Casual', label: 'Casual' },
];

function winRateColor(wr?: number): string {
  if (wr === undefined) return 'text-[#9aa5b8]';
  if (wr >= 55) return 'text-[#4ade80]';
  if (wr >= 50) return 'text-[#f8fafc]';
  return 'text-[#f88996]';
}

export function PlayerOverviewStrip({
  profile,
  summary,
  scope,
  activeMode,
  onChangeScope,
  onChangeMode,
}: PlayerOverviewStripProps) {
  const allTimeLosses =
    profile.battles !== undefined && profile.wins !== undefined
      ? Math.max(0, profile.battles - profile.wins)
      : undefined;
  const allTimeWr =
    profile.winRate !== undefined
      ? profile.winRate
      : profile.battles && profile.wins !== undefined && profile.battles > 0
      ? Number(((profile.wins / profile.battles) * 100).toFixed(1))
      : undefined;
  const heroPoolCount = profile.pokemonStats.length || summary.mostUsedPokemon.length;

  const kpis: { label: string; value: string; cls: string }[] =
    scope === 'recent20'
      ? [
          {
            label: 'WIN%',
            value: summary.winRate !== undefined ? `${summary.winRate.toFixed(1)}%` : '-',
            cls: winRateColor(summary.winRate),
          },
          {
            label: 'BATTLES',
            value: summary.totalMatches > 0 ? `${summary.totalMatches}/20` : '-',
            cls: 'text-[#f8fafc]',
          },
          {
            label: 'WINS',
            value: summary.totalMatches > 0 ? String(summary.wins) : '-',
            cls: summary.totalMatches > 0 ? 'text-[#4ade80]' : 'text-[#9aa5b8]',
          },
          {
            label: 'LOSSES',
            value: summary.totalMatches > 0 ? String(summary.losses) : '-',
            cls: summary.totalMatches > 0 ? 'text-[#f88996]' : 'text-[#9aa5b8]',
          },
          {
            label: 'AVG KO',
            value: summary.avgKills !== undefined ? summary.avgKills.toFixed(1) : '-',
            cls: 'text-[#f8fafc]',
          },
          {
            label: 'AVG AST',
            value: summary.avgAssists !== undefined ? summary.avgAssists.toFixed(1) : '-',
            cls: 'text-[#f8fafc]',
          },
          {
            label: 'AVG SCORE',
            value: summary.avgScore !== undefined ? String(Math.round(summary.avgScore)) : '-',
            cls: summary.avgScore !== undefined ? 'text-[#f5b951]' : 'text-[#9aa5b8]',
          },
          {
            label: 'AVG DMG',
            value: formatCompactDamage(summary.avgDamageDealt),
            cls: summary.avgDamageDealt !== undefined ? 'text-[#f88996]' : 'text-[#9aa5b8]',
          },
        ]
      : [
          {
            label: 'WIN%',
            value: allTimeWr !== undefined ? `${allTimeWr.toFixed(1)}%` : '-',
            cls: winRateColor(allTimeWr),
          },
          {
            label: 'BATTLES',
            value: profile.battles !== undefined ? profile.battles.toLocaleString('id-ID') : '-',
            cls: 'text-[#f8fafc]',
          },
          {
            label: 'WINS',
            value: profile.wins !== undefined ? profile.wins.toLocaleString('id-ID') : '-',
            cls: profile.wins !== undefined ? 'text-[#4ade80]' : 'text-[#9aa5b8]',
          },
          {
            label: 'LOSSES',
            value: allTimeLosses !== undefined ? allTimeLosses.toLocaleString('id-ID') : '-',
            cls: allTimeLosses !== undefined ? 'text-[#f88996]' : 'text-[#9aa5b8]',
          },
          {
            label: '20M WIN%',
            value: summary.winRate !== undefined ? `${summary.winRate.toFixed(1)}%` : '-',
            cls: winRateColor(summary.winRate),
          },
          {
            label: '20M MATCH',
            value: summary.totalMatches > 0 ? `${summary.totalMatches}/20` : '-',
            cls: 'text-[#f8fafc]',
          },
          {
            label: 'HERO POOL',
            value: heroPoolCount > 0 ? String(heroPoolCount) : '-',
            cls: heroPoolCount > 0 ? 'text-[#b794ff]' : 'text-[#9aa5b8]',
          },
          {
            label: 'RANK',
            value: profile.rank || '-',
            cls: profile.rank ? 'text-[#f2a866]' : 'text-[#9aa5b8]',
          },
        ];

  return (
    <section className="space-y-2.5 min-w-0">
      {/* UniteAPI-style Filter Row: Scope Select + Mode Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
        <select
          aria-label="Cakupan statistik"
          value={scope}
          onChange={(e) => onChangeScope(e.target.value as OverviewScope)}
          className="h-10 sm:h-9 px-3 rounded bg-[#141821] border border-[#5c6882] text-xs font-semibold text-[#f8fafc] sm:w-[190px] shrink-0"
        >
          <option value="recent20">20 Match Terakhir</option>
          <option value="allTime">All-Time (Profil)</option>
        </select>

        <div
          role="tablist"
          aria-label="Filter mode permainan"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1"
        >
          {MODE_OPTIONS.map((opt) => {
            const active = activeMode === opt.id;
            const count = summary.modeCounts[opt.id] || 0;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeMode(opt.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 rounded text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#1b212e] border-[#b794ff] text-[#f8fafc]'
                    : 'bg-[#10131a] border-[#1f2533] text-[#9aa5b8] hover:text-[#f8fafc] hover:border-[#5c6882]'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`text-[10px] font-bold tabular-nums px-1 py-0.5 rounded-[2px] leading-none ${
                    active ? 'bg-[#6d3be8]/30 text-[#d4dce8]' : 'bg-[#141821] text-[#9aa5b8]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* UniteAPI-style 8-Column Overview Card + Streaks Sub-Row */}
      <div className="rounded-md border border-[#1f2533] bg-[#10131a] overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 border-b border-[#1f2533]">
          {kpis.map((item, idx) => (
            <div
              key={item.label}
              className={`px-3 py-3 text-center flex flex-col justify-center gap-0.5 min-w-0 ${
                idx > 0 ? 'lg:border-l lg:border-[#1f2533]' : ''
              } ${idx % 2 === 1 ? 'border-l border-[#1f2533] sm:border-l-0' : ''} ${
                idx % 4 !== 0 ? 'sm:border-l sm:border-[#1f2533]' : ''
              } ${idx < 6 ? 'border-b border-[#1f2533] sm:border-b-0' : ''} ${
                idx < 4 ? 'sm:border-b sm:border-[#1f2533] lg:border-b-0' : ''
              }`}
            >
              <div
                className={`font-display font-bold text-xl sm:text-2xl tabular-nums leading-tight truncate ${item.cls}`}
              >
                {item.value}
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9aa5b8]">
                {item.label}
              </div>
            </div>
          ))}
        </div>

        {/* Streaks & Last-20 Form Sub-Row */}
        <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-[#10131a]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
            <span className="font-bold uppercase tracking-wider text-[#d4dce8]">Streaks</span>
            <span className="inline-flex items-center gap-1.5 text-[#9aa5b8]">
              CURRENT
              <strong
                className={`tabular-nums ${
                  summary.totalMatches === 0
                    ? 'text-[#9aa5b8]'
                    : summary.streaks.currentWin > 0
                    ? 'text-[#4ade80]'
                    : 'text-[#d4dce8]'
                }`}
              >
                {summary.totalMatches > 0 ? summary.streaks.currentWin : '-'}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#9aa5b8]">
              LOSS
              <strong
                className={`tabular-nums ${
                  summary.totalMatches === 0
                    ? 'text-[#9aa5b8]'
                    : summary.streaks.currentLoss > 0
                    ? 'text-[#f88996]'
                    : 'text-[#d4dce8]'
                }`}
              >
                {summary.totalMatches > 0 ? summary.streaks.currentLoss : '-'}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#9aa5b8]">
              BEST
              <strong
                className={`tabular-nums ${
                  summary.totalMatches === 0 ? 'text-[#9aa5b8]' : 'text-[#f5b951]'
                }`}
              >
                {summary.totalMatches > 0 ? summary.streaks.bestWin : '-'}
              </strong>
            </span>
          </div>

          {summary.form.length > 0 && (
            <div
              className="flex items-center gap-1 flex-wrap"
              aria-label={`Performa ${summary.form.length} match terakhir: ${summary.wins} menang, ${summary.losses} kalah`}
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9aa5b8] mr-1">
                Form {summary.form.length}M
              </span>
              {summary.form.map((res, idx) => (
                <span
                  key={idx}
                  title={`Match #${idx + 1}: ${res === 'win' ? 'Win' : 'Loss'}`}
                  className={`w-2.5 h-2.5 rounded-[2px] ${
                    res === 'win' ? 'bg-[#4ade80]' : 'bg-[#c82d42]'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
