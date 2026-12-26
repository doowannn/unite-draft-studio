import type { ScoreBreakdown } from '../../utils/analyzer';

interface ScoreGaugeProps {
  score: number;
  breakdown: ScoreBreakdown;
  label: string;
  teamName: string;
  side: 'left' | 'right';
  count: number;
}

export function ScoreGauge({
  score,
  breakdown,
  label,
  teamName,
  side,
  count,
}: ScoreGaugeProps) {
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const stroke = side === 'left' ? '#a855f7' : '#f97316';

  return (
    <div className="flex items-center gap-4 p-4 rounded-xl border border-[#232836] bg-[#0c0e12]">
      <div className="relative w-18 h-18 shrink-0">
        <svg className="w-18 h-18 -rotate-90" viewBox="0 0 76 76">
          <circle
            cx="38"
            cy="38"
            r={radius}
            stroke="#232836"
            strokeWidth="6"
            fill="none"
          />
          <circle
            cx="38"
            cy="38"
            r={radius}
            stroke={stroke}
            strokeWidth="6"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-display font-bold text-white tabular-nums">{score}</span>
          <span className="text-[10px] text-slate-400">/100</span>
        </div>
      </div>

      <div className="min-w-0">
        <div
          className={`text-[11px] font-bold uppercase tracking-wider ${
            side === 'left' ? 'text-purple-400' : 'text-orange-400'
          }`}
        >
          {side === 'left' ? 'Tim Ungu · First Pick' : 'Tim Oren · Second Pick'}
        </div>
        <div className="text-base font-display font-bold text-white truncate">{teamName}</div>
        <div className="text-xs text-slate-400 mt-0.5">
          {label} · {count}/5 Pick
        </div>
        {count > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5 text-[10px]">
            <span className="px-1.5 py-0.5 rounded bg-[#13161d] border border-[#232836] text-slate-300">
              Meta <strong className="text-white">{breakdown.meta}</strong>/40
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#13161d] border border-[#232836] text-slate-300">
              Comp <strong className="text-white">{breakdown.comp}</strong>/30
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#13161d] border border-[#232836] text-slate-300">
              Stat <strong className="text-white">{breakdown.stats}</strong>/20
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#13161d] border border-[#232836] text-slate-300">
              Sinergi <strong className="text-white">{breakdown.synergy}</strong>/10
            </span>
            {breakdown.penalty > 0 && (
              <span
                title="Penalti komposisi (over-stacking role atau ketimpangan lane)"
                className="px-1.5 py-0.5 rounded bg-rose-950/35 border border-rose-500/40 text-rose-300 font-semibold"
              >
                Penalti <strong className="text-rose-200">-{breakdown.penalty}</strong>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
