import type { PokemonStats } from '../../types/pokemon';
import type { TeamAnalysis } from '../../utils/analyzer';

const STAT_META: { key: keyof PokemonStats; label: string }[] = [
  { key: 'attack', label: 'Attack Power' },
  { key: 'durability', label: 'Durability' },
  { key: 'cc', label: 'CC (Hindrance)' },
  { key: 'mobility', label: 'Mobility' },
  { key: 'objectives', label: 'Objectives' },
  { key: 'teamfight', label: 'Teamfight' },
];

interface StatComparisonBarProps {
  leftTeamName: string;
  rightTeamName: string;
  leftAnalysis: TeamAnalysis;
  rightAnalysis: TeamAnalysis;
}

export function StatComparisonBar({
  leftTeamName,
  rightTeamName,
  leftAnalysis,
  rightAnalysis,
}: StatComparisonBarProps) {
  return (
    <div className="p-4 rounded-md bg-[#141821] border border-[#1f2533] mb-4">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#9aa5b8] mb-3">
        <span className="text-[#b794ff]">{leftTeamName}</span>
        <span>6 Metrik Utama</span>
        <span className="text-[#f2a866]">{rightTeamName}</span>
      </div>

      <div className="space-y-3 sm:space-y-2.5">
        {STAT_META.map(({ key, label }) => {
          const lv = leftAnalysis.stats[key];
          const rv = rightAnalysis.stats[key];
          return (
            <div key={key}>
              <div className="sm:hidden space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`font-semibold tabular-nums ${
                      lv >= rv && lv > 0 ? 'text-purple-300' : 'text-slate-400'
                    }`}
                  >
                    {lv}
                  </span>
                  <span className="text-slate-200 font-medium">{label}</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      rv >= lv && rv > 0 ? 'text-orange-300' : 'text-slate-400'
                    }`}
                  >
                    {rv}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="h-2 rounded-[2px] bg-[#10131a] overflow-hidden flex justify-end">
                    <div
                      className="h-full bg-[#6d3be8] rounded-[2px] transition-all duration-300"
                      style={{ width: `${lv}%` }}
                    />
                  </div>
                  <div className="h-2 rounded-[2px] bg-[#10131a] overflow-hidden">
                    <div
                      className="h-full bg-[#e58632] rounded-[2px] transition-all duration-300"
                      style={{ width: `${rv}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="hidden sm:grid sm:grid-cols-[minmax(0,1fr)_150px_minmax(0,1fr)] items-center gap-3">
                <div className="flex items-center gap-2 justify-end">
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      lv >= rv && lv > 0 ? 'text-purple-300' : 'text-slate-400'
                    }`}
                  >
                    {lv}
                  </span>
                  <div className="w-full h-2 rounded-[2px] bg-[#10131a] overflow-hidden flex justify-end">
                    <div
                      className="h-full bg-[#6d3be8] rounded-[2px] transition-all duration-300"
                      style={{ width: `${lv}%` }}
                    />
                  </div>
                </div>

                <div className="text-center text-xs text-[#d4dce8] truncate">{label}</div>

                <div className="flex items-center gap-2">
                  <div className="w-full h-2 rounded-[2px] bg-[#10131a] overflow-hidden">
                    <div
                      className="h-full bg-[#e58632] rounded-[2px] transition-all duration-300"
                      style={{ width: `${rv}%` }}
                    />
                  </div>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      rv >= lv && rv > 0 ? 'text-orange-300' : 'text-slate-400'
                    }`}
                  >
                    {rv}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
