import { useState } from 'react';
import { BarChart3, Copy } from 'lucide-react';
import type { PickSetup, TeamSide } from '../types/draft';
import type { PokemonOverridesMap } from '../types/pokemon';
import { analyzeLaneMatchups, type TeamAnalysis } from '../utils/analyzer';
import { LaneMatchupMatrix } from './analysis/LaneMatchupMatrix';
import { ScoreGauge } from './analysis/ScoreGauge';
import { StatComparisonBar } from './analysis/StatComparisonBar';
import { TeamDetailColumn } from './analysis/TeamDetailColumn';

interface DraftAnalysisPanelProps {
  leftTeamName: string;
  rightTeamName: string;
  leftAnalysis: TeamAnalysis;
  rightAnalysis: TeamAnalysis;
  leftSetupsBySlug?: Record<string, PickSetup | undefined>;
  rightSetupsBySlug?: Record<string, PickSetup | undefined>;
  pokemonOverrides?: PokemonOverridesMap | null;
  isComplete: boolean;
  onCopySummary: () => void;
  onCycleHeroRoute?: (side: TeamSide, slug: string) => void;
}

export function DraftAnalysisPanel({
  leftTeamName,
  rightTeamName,
  leftAnalysis,
  rightAnalysis,
  leftSetupsBySlug,
  rightSetupsBySlug,
  pokemonOverrides,
  isComplete,
  onCopySummary,
  onCycleHeroRoute,
}: DraftAnalysisPanelProps) {
  const [mobileDetailSide, setMobileDetailSide] = useState<TeamSide>('left');
  const laneMatchups =
    leftAnalysis.pokemon.length > 0 && rightAnalysis.pokemon.length > 0
      ? analyzeLaneMatchups(leftAnalysis, rightAnalysis, {
          leftSetupsBySlug,
          rightSetupsBySlug,
          overrides: pokemonOverrides,
        })
      : [];

  return (
    <section
      id="draft-analysis-section"
      className="mt-5 rounded-xl border border-[#252b3b] bg-[#13161d] p-3.5 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-slate-300 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-white">
              Analisis Draft: {leftTeamName} vs {rightTeamName}
            </h2>
            <p className="text-xs text-slate-400">
              {isComplete
                ? 'Draft selesai. Perbandingan skor, 6 metrik, head-to-head lane, 14 trait, win condition, dan audit item.'
                : 'Analisis live terupdate otomatis setiap pick.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCopySummary}
          className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1a1f2b] hover:bg-[#232938] text-xs font-medium text-slate-100 border border-[#3a4459]"
        >
          <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Salin Ringkasan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <ScoreGauge
          score={leftAnalysis.overallScore}
          breakdown={leftAnalysis.scoreBreakdown}
          label={leftAnalysis.ratingLabel}
          teamName={leftTeamName}
          side="left"
          count={leftAnalysis.pokemon.length}
        />
        <ScoreGauge
          score={rightAnalysis.overallScore}
          breakdown={rightAnalysis.scoreBreakdown}
          label={rightAnalysis.ratingLabel}
          teamName={rightTeamName}
          side="right"
          count={rightAnalysis.pokemon.length}
        />
      </div>

      <StatComparisonBar
        leftTeamName={leftTeamName}
        rightTeamName={rightTeamName}
        leftAnalysis={leftAnalysis}
        rightAnalysis={rightAnalysis}
      />

      <LaneMatchupMatrix
        leftTeamName={leftTeamName}
        rightTeamName={rightTeamName}
        laneMatchups={laneMatchups}
        leftSetupsBySlug={leftSetupsBySlug}
        rightSetupsBySlug={rightSetupsBySlug}
        onCycleHeroRoute={onCycleHeroRoute}
      />

      <div
        role="tablist"
        aria-label="Pilih detail analisis tim"
        className="xl:hidden grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0c0e12] border border-[#252b3b] mb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileDetailSide === 'left'}
          onClick={() => setMobileDetailSide('left')}
          className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-semibold transition truncate ${
            mobileDetailSide === 'left'
              ? 'bg-purple-600 text-white'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          {leftTeamName} ({leftAnalysis.overallScore})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileDetailSide === 'right'}
          onClick={() => setMobileDetailSide('right')}
          className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-semibold transition truncate ${
            mobileDetailSide === 'right'
              ? 'bg-orange-500 text-slate-950 font-bold'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          {rightTeamName} ({rightAnalysis.overallScore})
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className={`min-w-0 ${mobileDetailSide === 'left' ? 'block' : 'hidden xl:block'}`}>
          <TeamDetailColumn
            teamName={leftTeamName}
            side="left"
            analysis={leftAnalysis}
            enemyAnalysis={rightAnalysis}
            allySetupsBySlug={leftSetupsBySlug}
            enemySetupsBySlug={rightSetupsBySlug}
            pokemonOverrides={pokemonOverrides}
            onCycleHeroRoute={onCycleHeroRoute}
          />
        </div>
        <div className={`min-w-0 ${mobileDetailSide === 'right' ? 'block' : 'hidden xl:block'}`}>
          <TeamDetailColumn
            teamName={rightTeamName}
            side="right"
            analysis={rightAnalysis}
            enemyAnalysis={leftAnalysis}
            allySetupsBySlug={rightSetupsBySlug}
            enemySetupsBySlug={leftSetupsBySlug}
            pokemonOverrides={pokemonOverrides}
            onCycleHeroRoute={onCycleHeroRoute}
          />
        </div>
      </div>
    </section>
  );
}
