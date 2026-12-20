import type {
  GoalZoneId,
  GoalZoneState,
  ScoreLogEntry,
  ScoreMatchState,
  TeamScoreState,
} from '../types/score';

export const GOAL_ORDER: GoalZoneId[] = ['top-t1', 'top-t2', 'bot-t1', 'bot-t2', 'base'];

export function createInitialGoals(): Record<GoalZoneId, GoalZoneState> {
  return {
    'top-t1': {
      id: 'top-t1',
      label: 'Top T1',
      maxHp: 80,
      remainingHp: 80,
      broken: false,
      totalScored: 0,
      overcapTotal: 0,
    },
    'top-t2': {
      id: 'top-t2',
      label: 'Top T2',
      maxHp: 100,
      remainingHp: 100,
      broken: false,
      totalScored: 0,
      overcapTotal: 0,
    },
    'bot-t1': {
      id: 'bot-t1',
      label: 'Bot T1',
      maxHp: 80,
      remainingHp: 80,
      broken: false,
      totalScored: 0,
      overcapTotal: 0,
    },
    'bot-t2': {
      id: 'bot-t2',
      label: 'Bot T2',
      maxHp: 100,
      remainingHp: 100,
      broken: false,
      totalScored: 0,
      overcapTotal: 0,
    },
    base: {
      id: 'base',
      label: 'Home Base',
      maxHp: null,
      remainingHp: null,
      broken: false,
      totalScored: 0,
      overcapTotal: 0,
    },
  };
}

export function createInitialScoreMatch(leftName = 'Singkong Keju', rightName = 'Tim Oren'): ScoreMatchState {
  const makeTeam = (name: string): TeamScoreState => ({
    name,
    goals: createInitialGoals(),
    totalScore: 0,
    rayquazaSecured: false,
    regielekiPushes: 0,
    bottomRegis: 0,
  });

  return {
    left: makeTeam(leftName),
    right: makeTeam(rightName),
    isFinalStretch: false,
    logs: [],
  };
}

function cloneState(state: ScoreMatchState): ScoreMatchState {
  return JSON.parse(JSON.stringify(state)) as ScoreMatchState;
}

/**
 * Official Pokémon UNITE goal unlock rules:
 * - Top T1 & Bot T1: always unlocked (until broken)
 * - Top T2: unlocked only after Top T1 is broken
 * - Bot T2: unlocked only after Bot T1 is broken
 * - Home Base: unlocked only after either Top T2 OR Bot T2 is broken
 */
export function isGoalUnlocked(defendingTeam: TeamScoreState, goalId: GoalZoneId): boolean {
  if (goalId === 'top-t1' || goalId === 'bot-t1') return true;
  if (goalId === 'top-t2') return defendingTeam.goals['top-t1'].broken;
  if (goalId === 'bot-t2') return defendingTeam.goals['bot-t1'].broken;
  if (goalId === 'base') {
    return defendingTeam.goals['top-t2'].broken || defendingTeam.goals['bot-t2'].broken;
  }
  return false;
}

/**
 * Picks a valid unbroken & unlocked goal on the defending team: prefers `preferredGoalId` if valid,
 * otherwise falls back to the next unlocked unbroken goal.
 */
export function resolveTargetGoal(
  defendingTeam: TeamScoreState,
  preferredGoalId?: GoalZoneId
): GoalZoneId {
  if (
    preferredGoalId &&
    isGoalUnlocked(defendingTeam, preferredGoalId) &&
    !defendingTeam.goals[preferredGoalId].broken
  ) {
    return preferredGoalId;
  }
  for (const gid of GOAL_ORDER) {
    if (isGoalUnlocked(defendingTeam, gid) && !defendingTeam.goals[gid].broken) return gid;
  }
  return 'base';
}

export function applyScoreEvent(
  state: ScoreMatchState,
  params: {
    scoringTeam: 'left' | 'right';
    targetGoalId?: GoalZoneId;
    aeosEnergy: number;
    source?: ScoreLogEntry['source'];
    note?: string;
    overrideDouble?: boolean;
    preserveId?: string;
    preserveTimestamp?: string;
  }
): ScoreMatchState {
  const {
    scoringTeam,
    source = 'dunk',
    note,
    overrideDouble,
    preserveId,
    preserveTimestamp,
  } = params;
  const rawAeos = Number(params.aeosEnergy);
  if (!Number.isFinite(rawAeos) || rawAeos <= 0) return state;
  // Cap manual player dunks at official UNITE max carried Aeos Energy (50)
  const aeosEnergy = source === 'dunk' ? Math.min(50, Math.round(rawAeos)) : Math.round(rawAeos);

  const next = cloneState(state);
  const defendingSide: 'left' | 'right' = scoringTeam === 'left' ? 'right' : 'left';
  const resolvedGoalId = resolveTargetGoal(next[defendingSide], params.targetGoalId);
  const targetGoal = next[defendingSide].goals[resolvedGoalId];

  const isDouble = overrideDouble !== undefined ? overrideDouble : next.isFinalStretch;
  const pointsScored = aeosEnergy * (isDouble ? 2 : 1);

  let overcap = 0;
  let brokeGoal = false;

  if (targetGoal.remainingHp !== null) {
    if (pointsScored >= targetGoal.remainingHp) {
      overcap = pointsScored - targetGoal.remainingHp;
      targetGoal.remainingHp = 0;
      targetGoal.broken = true;
      brokeGoal = true;
    } else {
      targetGoal.remainingHp -= pointsScored;
    }
  }

  targetGoal.totalScored += pointsScored;
  targetGoal.overcapTotal += overcap;
  next[scoringTeam].totalScore += pointsScored;

  if (source === 'regieleki') {
    next[scoringTeam].regielekiPushes += 1;
  }

  const entry: ScoreLogEntry = {
    id: preserveId || `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp:
      preserveTimestamp ||
      new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    scoringTeam,
    targetGoalId: resolvedGoalId,
    targetGoalLabel: targetGoal.label,
    aeosEnergy,
    isDoublePoints: isDouble,
    pointsScored,
    overcap,
    brokeGoal,
    source,
    note,
  };

  next.logs = [entry, ...next.logs];
  return next;
}

export function getActiveTopGoal(defendingTeam: TeamScoreState): GoalZoneId {
  if (!defendingTeam.goals['top-t1'].broken) return 'top-t1';
  if (!defendingTeam.goals['top-t2'].broken) return 'top-t2';
  return 'base';
}

export function applyRegielekiPush(state: ScoreMatchState, scoringTeam: 'left' | 'right'): ScoreMatchState {
  const defendingSide: 'left' | 'right' = scoringTeam === 'left' ? 'right' : 'left';
  const targetGoalId = getActiveTopGoal(state[defendingSide]);
  return applyScoreEvent(state, {
    scoringTeam,
    targetGoalId,
    aeosEnergy: 20,
    source: 'regieleki',
    note: 'Regieleki masuk goal',
    overrideDouble: false,
  });
}

export function undoLastScoreEvent(state: ScoreMatchState): ScoreMatchState {
  if (state.logs.length === 0) return state;
  const remainingLogs = [...state.logs].slice(1).reverse();
  let rebuilt = createInitialScoreMatch(state.left.name, state.right.name);
  rebuilt.isFinalStretch = state.isFinalStretch;
  rebuilt.left.bottomRegis = state.left.bottomRegis;
  rebuilt.right.bottomRegis = state.right.bottomRegis;
  rebuilt.left.rayquazaSecured = state.left.rayquazaSecured;
  rebuilt.right.rayquazaSecured = state.right.rayquazaSecured;
  // Ensure regielekiPushes & broken/overcap goal stats are derived strictly from remaining logs
  rebuilt.left.regielekiPushes = 0;
  rebuilt.right.regielekiPushes = 0;

  for (const log of remainingLogs) {
    rebuilt = applyScoreEvent(rebuilt, {
      scoringTeam: log.scoringTeam,
      targetGoalId: log.targetGoalId,
      aeosEnergy: log.aeosEnergy,
      source: log.source,
      note: log.note,
      overrideDouble: log.isDoublePoints,
      preserveId: log.id,
      preserveTimestamp: log.timestamp,
    });
  }
  return rebuilt;
}

export interface LeftTeamAdvice {
  status: 'leading' | 'trailing' | 'tied';
  diff: number;
  headline: string;
  detail: string;
}

/**
 * Tactical advice exclusively for the Left Team (Tim Ungu).
 */
export function getLeftTeamAdvice(state: ScoreMatchState): LeftTeamAdvice {
  const diff = state.left.totalScore - state.right.totalScore;
  const name = state.left.name || 'Tim Ungu';

  if (diff === 0) {
    return {
      status: 'tied',
      diff: 0,
      headline: `${name} imbang (0 poin).`,
      detail: 'Butuh minimal 1 dunk sekecil apa pun untuk mengambil keunggulan.',
    };
  }

  if (diff > 0) {
    const maxSingleDunk = state.isFinalStretch ? 100 : 50;
    const safeFromMaxDunks = Math.floor((diff - 1) / maxSingleDunk);
    return {
      status: 'leading',
      diff,
      headline: `${name} unggul +${diff} poin.`,
      detail: state.isFinalStretch
        ? safeFromMaxDunks >= 1
          ? `Aman dari ${safeFromMaxDunks} dunk @100 (2x); jaga goal agar tidak kebobolan ${safeFromMaxDunks + 1} dunk @100.`
          : 'Keunggulan tipis — belum aman dari 1 dunk @100 di fase 2x Final Stretch.'
        : safeFromMaxDunks >= 1
        ? `Unggul stabil (${safeFromMaxDunks} dunk @50 di 1x); tetap jaga lead menjelang Final Stretch 2x.`
        : 'Keunggulan tipis — jaga T1/T2 agar tidak tersalip 1 dunk @50 sebelum 2:00.',
    };
  }

  const deficit = Math.abs(diff);
  const pointsNeededToLead = deficit + 1;

  if (!state.isFinalStretch) {
    const full50Dunks = Math.floor(pointsNeededToLead / 50);
    const rem1x = pointsNeededToLead % 50;
    const parts1x: string[] = [];
    if (full50Dunks > 0) parts1x.push(`${full50Dunks} dunk @50`);
    if (rem1x > 0 || full50Dunks === 0) parts1x.push(`1 dunk @${rem1x}`);
    const singleDunk2xAeos = Math.ceil(pointsNeededToLead / 2);
    const finalStretchHint =
      singleDunk2xAeos <= 50
        ? `1 dunk @${singleDunk2xAeos} (2x = ${singleDunk2xAeos * 2})`
        : `${Math.floor(pointsNeededToLead / 100)} dunk @50 (2x)${
            pointsNeededToLead % 100 > 0
              ? ` + 1 dunk @${Math.ceil((pointsNeededToLead % 100) / 2)} (2x)`
              : ''
          }`;
    return {
      status: 'trailing',
      diff,
      headline: `${name} tertinggal ${deficit} poin.`,
      detail: `Fase 1x (Pre-2:00): butuh ${parts1x.join(' + ')} (atau ${finalStretchHint} saat Final Stretch) untuk unggul.`,
    };
  }

  const full100Dunks = Math.floor(pointsNeededToLead / 100);
  const remainderPts = pointsNeededToLead % 100;
  const remainderAeos2x = Math.ceil(remainderPts / 2);

  const parts: string[] = [];
  if (full100Dunks > 0) parts.push(`${full100Dunks} dunk @50 (2x)`);
  if (remainderPts > 0 || full100Dunks === 0) {
    parts.push(`1 dunk @${Math.min(50, remainderAeos2x)} (2x)`);
  }

  const tieAeos2x = Math.ceil(deficit / 2);
  const tieHint =
    deficit <= 100 && tieAeos2x <= 50
      ? ` (seri tepat butuh 1 dunk @${tieAeos2x} = ${tieAeos2x * 2})`
      : '';

  return {
    status: 'trailing',
    diff,
    headline: `${name} tertinggal ${deficit} poin.`,
    detail: `Di 2x Final Stretch butuh minimal ${parts.join(' + ')} untuk membalikkan skor${tieHint}.`,
  };
}
