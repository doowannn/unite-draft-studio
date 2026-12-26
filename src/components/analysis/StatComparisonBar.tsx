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

      {(leftAnalysis.pokemon.length > 0 || rightAnalysis.pokemon.length > 0) && (
        <div className="mt-4 pt-3 border-t border-[#1f2533] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#9aa5b8]">
            <span>Power Curve &amp; Beban EXP</span>
            <div className="flex flex-wrap items-center gap-2 font-medium normal-case tracking-normal">
              <span className="text-[#b794ff] tabular-nums">
                {leftTeamName}:{' '}
                <strong
                  className={
                    leftAnalysis.powerCurve.expLoad === 'Berat'
                      ? 'text-[#f5b951]'
                      : 'text-[#d4dce8]'
                  }
                >
                  EXP {leftAnalysis.powerCurve.expLoad}
                </strong>{' '}
                ({leftAnalysis.powerCurve.profileLabel})
              </span>
              <span className="text-[#5c6882]">|</span>
              <span className="text-[#f2a866] tabular-nums">
                {rightTeamName}:{' '}
                <strong
                  className={
                    rightAnalysis.powerCurve.expLoad === 'Berat'
                      ? 'text-[#f5b951]'
                      : 'text-[#d4dce8]'
                  }
                >
                  EXP {rightAnalysis.powerCurve.expLoad}
                </strong>{' '}
                ({rightAnalysis.powerCurve.profileLabel})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(
              [
                { key: 'early', label: 'Early (10:00-7:00)' },
                { key: 'mid', label: 'Mid (7:00-2:00)' },
                { key: 'late', label: 'Rayquaza (2:00)' },
              ] as const
            ).map((phase) => {
              const lv = leftAnalysis.powerCurve[phase.key];
              const rv = rightAnalysis.powerCurve[phase.key];
              return (
                <div
                  key={phase.key}
                  className="px-2.5 py-2 rounded bg-[#10131a] border border-[#1f2533] space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-[#b794ff] tabular-nums">{lv}</span>
                    <span className="text-[#9aa5b8] font-medium">{phase.label}</span>
                    <span className="font-semibold text-[#f2a866] tabular-nums">{rv}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <div className="h-1.5 rounded-[2px] bg-[#141821] overflow-hidden flex justify-end">
                      <div
                        className="h-full bg-[#6d3be8] rounded-[2px]"
                        style={{ width: `${lv}%` }}
                      />
                    </div>
                    <div className="h-1.5 rounded-[2px] bg-[#141821] overflow-hidden">
                      <div
                        className="h-full bg-[#e58632] rounded-[2px]"
                        style={{ width: `${rv}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
