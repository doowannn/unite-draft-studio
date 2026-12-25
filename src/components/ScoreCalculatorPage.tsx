import { useState } from 'react';
import { Copy, Lock, RotateCcw, ShieldCheck, Swords, Undo2, Zap } from 'lucide-react';
import type { GoalZoneId, ScoreMatchState } from '../types/score';
import {
  applyRegielekiPush,
  applyScoreEvent,
  createInitialScoreMatch,
  getLeftTeamAdvice,
  isGoalUnlocked,
  resolveTargetGoal,
  undoLastScoreEvent,
} from '../utils/scoreCalculator';
import { formatScoreForDiscord, safeCopyText } from '../utils/storage';
import { GoalRingIcon, RayquazaIcon, RegielekiIcon } from './BrandAssets';

interface ScoreCalculatorPageProps {
  match: ScoreMatchState;
  onChangeMatch: (next: ScoreMatchState) => void;
  onNotify: (msg: string) => void;
  activeDraftTeams?: {
    leftName: string;
    rightName: string;
  } | null;
}

const QUICK_AEOS = [2, 4, 6, 16, 20];

export function ScoreCalculatorPage({
  match,
  onChangeMatch,
  onNotify,
  activeDraftTeams,
}: ScoreCalculatorPageProps) {
  // Active target goal for each scoring team (optional override by clicking on the map)
  const [leftTargetGoal, setLeftTargetGoal] = useState<GoalZoneId>('top-t1');
  const [rightTargetGoal, setRightTargetGoal] = useState<GoalZoneId>('top-t1');

  const [leftManualInput, setLeftManualInput] = useState('');
  const [rightManualInput, setRightManualInput] = useState('');

  const leftAdvice = getLeftTeamAdvice(match);
  const leftBrokenByRight = Object.values(match.left.goals).filter((g) => g.broken).length;
  const rightBrokenByLeft = Object.values(match.right.goals).filter((g) => g.broken).length;

  const effectiveLeftTarget = resolveTargetGoal(match.right, leftTargetGoal);
  const effectiveRightTarget = resolveTargetGoal(match.left, rightTargetGoal);

  const handleTeamScore = (scoringTeam: 'left' | 'right', aeos: number) => {
    if (!Number.isFinite(aeos) || aeos <= 0 || aeos > 50) {
      onNotify('Masukkan Aeos Energy antara 1 sampai 50.');
      return;
    }
    const preferredGoal = scoringTeam === 'left' ? effectiveLeftTarget : effectiveRightTarget;
    const next = applyScoreEvent(match, {
      scoringTeam,
      targetGoalId: preferredGoal,
      aeosEnergy: aeos,
    });
    onChangeMatch(next);
    // Auto-advance target highlight if the scored goal just broke
    if (scoringTeam === 'left') {
      setLeftTargetGoal(resolveTargetGoal(next.right, preferredGoal));
    } else {
      setRightTargetGoal(resolveTargetGoal(next.left, preferredGoal));
    }
  };

  const handleManualSubmit = (scoringTeam: 'left' | 'right') => {
    const raw = scoringTeam === 'left' ? leftManualInput : rightManualInput;
    const val = parseInt(raw, 10);
    if (!Number.isFinite(val) || val <= 0 || val > 50) {
      onNotify('Masukkan angka Aeos Energy 1-50.');
      return;
    }
    handleTeamScore(scoringTeam, val);
    if (scoringTeam === 'left') setLeftManualInput('');
    else setRightManualInput('');
  };

  const handleRegieleki = (team: 'left' | 'right') => {
    onChangeMatch(applyRegielekiPush(match, team));
    onNotify(`Regieleki +20 pts untuk ${match[team].name}.`);
  };

  const handleToggleFinalStretch = () => {
    onChangeMatch({ ...match, isFinalStretch: !match.isFinalStretch });
  };

  const handleUndo = () => {
    if (match.logs.length === 0) return;
    onChangeMatch(undoLastScoreEvent(match));
  };

  const handleReset = () => {
    if (
      match.logs.length > 0 &&
      !window.confirm('Reset seluruh skor, HP goal, dan log pertandingan ini ke 0?')
    ) {
      return;
    }
    onChangeMatch(createInitialScoreMatch(match.left.name, match.right.name));
    setLeftTargetGoal('top-t1');
    setRightTargetGoal('top-t1');
    onNotify('Skor di-reset.');
  };

  const handleCopyDiscord = async () => {
    const ok = await safeCopyText(formatScoreForDiscord(match));
    onNotify(ok ? 'Ringkasan skor disalin ke clipboard.' : 'Gagal menyalin ke clipboard.');
  };

  const handleSyncTeamsFromDraft = () => {
    if (!activeDraftTeams) return;
    onChangeMatch({
      ...match,
      left: { ...match.left, name: activeDraftTeams.leftName },
      right: { ...match.right, name: activeDraftTeams.rightName },
    });
    onNotify(
      `Nama tim disinkronkan dari Draft: ${activeDraftTeams.leftName} vs ${activeDraftTeams.rightName}.`
    );
  };

  const renderGoalButton = (defendingSide: 'left' | 'right', goalId: GoalZoneId) => {
    const defendingTeam = match[defendingSide];
    const goal = defendingTeam.goals[goalId];
    const unlocked = isGoalUnlocked(defendingTeam, goalId);
    const disabled = !unlocked || goal.broken;

    const isSelected =
      !disabled &&
      ((defendingSide === 'right' && effectiveLeftTarget === goalId) ||
        (defendingSide === 'left' && effectiveRightTarget === goalId));
    const isPrimeOvercap =
      !disabled && goal.remainingHp !== null && goal.remainingHp > 0 && goal.remainingHp <= 20;
    const isLeftDef = defendingSide === 'left';
    const ringColor = isLeftDef ? '#a855f7' : '#f97316';

    return (
      <button
        key={`${defendingSide}-${goalId}`}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          if (defendingSide === 'right') setLeftTargetGoal(goalId);
          else setRightTargetGoal(goalId);
        }}
        title={
          !unlocked
            ? goalId === 'base'
              ? 'Terkunci: Hancurkan salah satu T2 terlebih dahulu'
              : 'Terkunci: Hancurkan T1 di lane ini terlebih dahulu'
            : isPrimeOvercap
            ? `Overcap Ideal: Sisa ${goal.remainingHp} HP, dunk bola besar (40-50 Aeos) untuk overcap maksimal.`
            : undefined
        }
        className={`flex items-center justify-between gap-2 min-h-[56px] px-3 sm:px-4 py-2.5 sm:py-3.5 rounded-xl border text-left transition w-full ${
          goal.broken
            ? 'bg-[#0c0e12] border-[#1d2230] opacity-40 cursor-not-allowed'
            : !unlocked
            ? 'bg-[#0c0e12]/70 border-[#1d2230] opacity-45 cursor-not-allowed'
            : isSelected
            ? isLeftDef
              ? 'bg-orange-500/12 border-orange-400 cursor-pointer'
              : 'bg-purple-500/12 border-purple-400 cursor-pointer'
            : isPrimeOvercap
            ? 'bg-amber-950/20 border-amber-500/50 hover:border-amber-400 cursor-pointer'
            : 'bg-[#0c0e12] border-[#232836] hover:border-slate-500 cursor-pointer'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {!unlocked ? (
            <Lock className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <GoalRingIcon color={ringColor} broken={goal.broken} className="w-5 h-5 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-bold text-white truncate">{goal.label}</span>
              {isPrimeOvercap && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[9px] font-bold text-amber-200">
                  Overcap · {goal.remainingHp} HP
                </span>
              )}
            </div>
            {goal.overcapTotal > 0 && (
              <div className="text-[11px] text-amber-400 font-medium">+{goal.overcapTotal} OC</div>
            )}
          </div>
        </div>
        <span className="text-base font-mono font-bold text-slate-200 shrink-0">
          {goal.broken
            ? 'PECAH'
            : !unlocked
            ? 'LOCK'
            : goal.remainingHp !== null
            ? `${goal.remainingHp}`
            : '∞'}
        </span>
      </button>
    );
  };

  const renderTeamScoreCard = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const team = match[side];
    const brokenOppGoals = isLeft ? rightBrokenByLeft : leftBrokenByRight;
    const manualVal = isLeft ? leftManualInput : rightManualInput;
    const setManualVal = isLeft ? setLeftManualInput : setRightManualInput;
    const activeTargetLabel =
      match[isLeft ? 'right' : 'left'].goals[isLeft ? effectiveLeftTarget : effectiveRightTarget]
        .label;

    const barColor = isLeft ? 'bg-purple-500' : 'bg-orange-500';
    const textAccent = isLeft ? 'text-purple-400' : 'text-orange-400';
    const btnAccent = isLeft
      ? 'bg-purple-600 hover:bg-purple-500 text-white'
      : 'bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold';

    return (
      <div className="rounded-xl border border-[#232836] bg-[#13161d] overflow-hidden">
        <div className={`h-1 w-full ${barColor}`} />
        <div className="p-4 sm:p-5 space-y-4">
          {/* Team Name & Big Total Score */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className={`text-[11px] font-bold uppercase tracking-wider ${textAccent}`}>
                {isLeft ? 'Tim Ungu (Kiri)' : 'Tim Oren (Kanan)'}
              </div>
              <input
                type="text"
                aria-label={`Nama ${isLeft ? 'Tim Ungu' : 'Tim Oren'}`}
                value={team.name}
                onChange={(e) =>
                  onChangeMatch({
                    ...match,
                    [side]: { ...team, name: e.target.value },
                  })
                }
                className="bg-transparent font-display font-bold text-xl text-white focus:outline-none border-b border-transparent focus:border-slate-500 w-full"
              />
              <div className="text-[11px] text-slate-400 mt-0.5">
                Goal lawan pecah: {brokenOppGoals}/4 · Target: {activeTargetLabel}
              </div>
            </div>

            <div className="font-display font-bold text-5xl text-white tabular-nums tracking-tight">
              {team.totalScore}
            </div>
          </div>

          {/* Direct Quick Buttons & Bigger Manual Score Input right under Total Score */}
          <div className="pt-3 border-t border-[#232836] space-y-3">
            <div className="grid grid-cols-5 gap-2">
              {QUICK_AEOS.map((aeos) => (
                <button
                  key={aeos}
                  type="button"
                  onClick={() => handleTeamScore(side, aeos)}
                  className="min-h-[44px] py-2.5 rounded-lg bg-[#0c0e12] hover:bg-[#1e2433] active:scale-[0.97] border border-[#262c3a] text-sm font-bold text-white cursor-pointer transition"
                >
                  +{aeos}
                  {match.isFinalStretch && (
                    <span className="text-[11px] text-amber-400 ml-0.5">({aeos * 2})</span>
                  )}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="numeric"
                aria-label={`Input Aeos manual untuk ${team.name}`}
                min={1}
                max={50}
                value={manualVal}
                onChange={(e) => setManualVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleManualSubmit(side);
                }}
                placeholder="Input Aeos manual (1-50)..."
                className="flex-1 h-11 px-3.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-base font-semibold text-white"
              />
              <button
                type="button"
                onClick={() => handleManualSubmit(side)}
                className={`h-11 px-6 rounded-lg text-sm font-bold transition ${btnAccent}`}
              >
                Input
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-4 py-3 sm:py-5 space-y-3.5 sm:space-y-4">
      {/* Mobile Sticky Live Scoreboard Bar */}
      <div className="md:hidden sticky top-12 z-30 -mx-3 px-3 py-2 bg-[#0c0e12] border-b border-[#252b3b] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" aria-hidden="true" />
            <span className="font-display font-bold text-xl text-white tabular-nums">
              {match.left.totalScore}
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-semibold">VS</span>
          <div className="flex items-center gap-1.5">
            <span className="font-display font-bold text-xl text-white tabular-nums">
              {match.right.totalScore}
            </span>
            <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" aria-hidden="true" />
          </div>
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums ${
              leftAdvice.diff > 0
                ? 'bg-emerald-500/20 text-emerald-300'
                : leftAdvice.diff < 0
                ? 'bg-rose-500/20 text-rose-300'
                : 'bg-[#1a1f2b] text-slate-300'
            }`}
          >
            {leftAdvice.diff > 0 ? `+${leftAdvice.diff}` : leftAdvice.diff}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleFinalStretch}
            className={`min-h-[38px] px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
              match.isFinalStretch
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-[#13161d] text-slate-200 border-[#3a4459]'
            }`}
          >
            2x {match.isFinalStretch ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            aria-label="Undo skor terakhir"
            onClick={handleUndo}
            disabled={match.logs.length === 0}
            className="min-w-[40px] min-h-[38px] flex items-center justify-center rounded-lg bg-[#13161d] disabled:opacity-40 text-slate-200 border border-[#3a4459]"
            title="Undo"
          >
            <Undo2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Compact Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-xl text-white">
            Kalkulator Score: Theia Sky Ruins
          </h1>
          <p className="text-xs text-slate-400">
            Input skor langsung di bawah total tim, atau pilih goal target pada peta Rayquaza.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {activeDraftTeams && (
            <button
              type="button"
              onClick={handleSyncTeamsFromDraft}
              title={`Sinkronkan nama tim dari Draft Aktif (${activeDraftTeams.leftName} vs ${activeDraftTeams.rightName})`}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-purple-600/20 hover:bg-purple-600/35 text-xs font-medium text-purple-200 border border-purple-500/40 cursor-pointer transition"
            >
              <Swords className="w-3.5 h-3.5" /> Ambil Tim dari Draft
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleFinalStretch}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition ${
              match.isFinalStretch
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-[#13161d] text-slate-300 border-[#262c3a] hover:border-slate-500'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Final Stretch 2x: {match.isFinalStretch ? 'AKTIF' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={match.logs.length === 0}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#13161d] hover:bg-[#1a1f2b] disabled:opacity-40 text-xs text-slate-200 border border-[#262c3a] cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" /> Undo
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#13161d] hover:bg-red-950/60 hover:text-red-300 text-xs text-slate-200 border border-[#262c3a] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={handleCopyDiscord}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#13161d] hover:bg-[#1a1f2b] text-xs text-slate-200 border border-[#262c3a] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> Salin
          </button>
        </div>
      </div>

      {/* Dual Scoreboard with Direct Quick + Manual Input Below Each Total */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderTeamScoreCard('left')}
        {renderTeamScoreCard('right')}
      </div>

      {/* Single Focused Tactical Advice Strip: ONLY for Left Team (Tim Ungu) */}
      <div className="rounded-xl border border-purple-500/35 bg-[#13161d] px-4 py-3 flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold text-purple-300">Saran {match.left.name}: </span>
            <span className="font-semibold text-white">{leftAdvice.headline}</span>{' '}
            <span className="text-slate-300">{leftAdvice.detail}</span>
          </div>
        </div>
        {leftAdvice.diff !== 0 && (
          <div className="flex items-center gap-1.5 shrink-0 text-[11px]">
            {leftAdvice.diff < 0 ? (
              <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-200 font-semibold">
                Breakpoint 2x: {Math.ceil(Math.abs(leftAdvice.diff) / 2)} Aeos ({Math.ceil(Math.abs(leftAdvice.diff) / 2) * 2} pts)
                {Math.abs(leftAdvice.diff) > 100
                  ? ` · Minimal ${Math.ceil(Math.abs(leftAdvice.diff) / 100)} Dunk x50`
                  : ''}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 font-semibold">
                Buffer 2x Lawan: {Math.ceil(leftAdvice.diff / 2)} Aeos ({Math.ceil(leftAdvice.diff / 100)}x Dunk 50 untuk terkejar)
              </span>
            )}
          </div>
        )}
      </div>

      {/* Bigger Theia Sky Ruins (Map Rayquaza) Goal Tracker */}
      <div className="rounded-xl border border-[#232836] bg-[#13161d] p-3.5 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
            Peta Theia Sky Ruins (Klik Goal Target)
          </span>
          <span className="text-[11px] text-slate-400">T1: 80 · T2: 100 · Base: ∞</span>
        </div>

        {/* Mobile Compact 2-Side Goal Map (lg:hidden) */}
        <div className="lg:hidden space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="px-2.5 py-2 rounded-lg bg-[#0c0e12] border border-[#232836] flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-300">
                <RegielekiIcon className="w-3.5 h-3.5 shrink-0" /> Eleki
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleRegieleki('left')}
                  aria-label={`Regieleki +20 untuk ${match.left.name}`}
                  className="min-h-[38px] px-3 rounded-md bg-purple-600 text-xs font-bold text-white"
                >
                  +20
                </button>
                <button
                  type="button"
                  onClick={() => handleRegieleki('right')}
                  aria-label={`Regieleki +20 untuk ${match.right.name}`}
                  className="min-h-[38px] px-3 rounded-md bg-orange-500 text-xs font-bold text-slate-950"
                >
                  +20
                </button>
              </div>
            </div>
            <div className="px-2.5 py-2 rounded-lg bg-[#0c0e12] border border-[#232836] flex items-center justify-center gap-1.5">
              <RayquazaIcon className="w-4 h-4 shrink-0" />
              <span className="font-display font-bold text-[11px] text-emerald-400">
                Rayquaza {match.isFinalStretch ? '· 2x' : ''}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-purple-400 px-1">
                Goal {match.left.name}
              </div>
              {renderGoalButton('left', 'top-t1')}
              {renderGoalButton('left', 'top-t2')}
              {renderGoalButton('left', 'bot-t1')}
              {renderGoalButton('left', 'bot-t2')}
              {renderGoalButton('left', 'base')}
            </div>
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-orange-400 px-1">
                Goal {match.right.name}
              </div>
              {renderGoalButton('right', 'top-t1')}
              {renderGoalButton('right', 'top-t2')}
              {renderGoalButton('right', 'bot-t1')}
              {renderGoalButton('right', 'bot-t2')}
              {renderGoalButton('right', 'base')}
            </div>
          </div>
        </div>

        {/* Desktop Full 3-Column Theia Sky Ruins Map (hidden lg:block) */}
        <div className="hidden lg:block space-y-3.5">
          {/* Top Lane + Regieleki */}
          <div className="grid grid-cols-[minmax(0,1fr)_180px_minmax(0,1fr)] gap-3 items-center">
            <div className="grid grid-cols-2 gap-2.5 min-w-0">
              {renderGoalButton('left', 'top-t2')}
              {renderGoalButton('left', 'top-t1')}
            </div>

            <div className="px-2.5 py-2.5 rounded-xl bg-[#0c0e12] border border-[#232836] flex flex-col items-center gap-1.5">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                <RegielekiIcon className="w-3.5 h-3.5" /> Regieleki
              </div>
              <div className="grid grid-cols-2 gap-1.5 w-full">
                <button
                  type="button"
                  onClick={() => handleRegieleki('left')}
                  className="py-1.5 rounded-md bg-purple-600/85 hover:bg-purple-500 text-[10px] font-bold text-white cursor-pointer"
                >
                  +20
                </button>
                <button
                  type="button"
                  onClick={() => handleRegieleki('right')}
                  aria-label={`Regieleki +20 untuk ${match.right.name}`}
                  className="py-1.5 rounded-md bg-orange-500 hover:bg-orange-400 text-[10px] font-bold text-slate-950"
                >
                  +20
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 min-w-0">
              {renderGoalButton('right', 'top-t1')}
              {renderGoalButton('right', 'top-t2')}
            </div>
          </div>

          {/* Center: Wide Home Bases (minmax(0,1fr)) + Compact Rayquaza Pit (180px) */}
          <div className="grid grid-cols-[minmax(0,1fr)_180px_minmax(0,1fr)] gap-3 items-center">
            {renderGoalButton('left', 'base')}

            <div className="py-3 px-2 rounded-xl bg-[#0c0e12] border border-[#232836] flex flex-col items-center justify-center gap-1 text-center">
              <RayquazaIcon className="w-5 h-5 shrink-0" />
              <span className="font-display font-bold text-xs text-emerald-400">Rayquaza Pit</span>
              <span className="text-[10px] text-slate-500">
                {match.isFinalStretch ? '2x Aktif' : 'Spawn 2:00'}
              </span>
            </div>

            {renderGoalButton('right', 'base')}
          </div>

          {/* Bottom Lane */}
          <div className="grid grid-cols-[minmax(0,1fr)_180px_minmax(0,1fr)] gap-3 items-center">
            <div className="grid grid-cols-2 gap-2.5 min-w-0">
              {renderGoalButton('left', 'bot-t2')}
              {renderGoalButton('left', 'bot-t1')}
            </div>

            <div className="py-3 px-3 rounded-xl bg-[#0c0e12] border border-[#232836] text-center text-xs text-slate-500">
              Bottom Lane
            </div>

            <div className="grid grid-cols-2 gap-2.5 min-w-0">
              {renderGoalButton('right', 'bot-t1')}
              {renderGoalButton('right', 'bot-t2')}
            </div>
          </div>
        </div>
      </div>

      {/* Compact Score Log */}
      <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-display font-bold text-sm text-white">
            Log Skor ({match.logs.length})
          </h3>
        </div>
        {match.logs.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">Belum ada skor dicatat.</p>
        ) : (
          <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
            {match.logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-md bg-[#0c0e12] border border-[#252b3b] text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-slate-400">{log.timestamp}</span>
                  <span
                    className={`font-semibold ${
                      log.scoringTeam === 'left' ? 'text-purple-400' : 'text-orange-400'
                    }`}
                  >
                    {log.scoringTeam === 'left' ? match.left.name : match.right.name}
                  </span>
                  <span className="text-slate-300">
                    +{log.pointsScored} ({log.aeosEnergy} Aeos{log.isDoublePoints ? ' x2' : ''}) di{' '}
                    {log.targetGoalLabel}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {log.brokeGoal && (
                    <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 text-[10px] font-semibold">
                      PECAH
                    </span>
                  )}
                  {log.overcap > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 text-[10px] font-semibold">
                      +{log.overcap} OC
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
