import { describe, expect, it } from 'vitest';
import {
  applyRegielekiPush,
  applyScoreEvent,
  createInitialScoreMatch,
  getLeftTeamAdvice,
  isGoalUnlocked,
  undoLastScoreEvent,
} from './scoreCalculator';

describe('Rayquaza Map Score Calculator', () => {
  it('locks T2 until T1 breaks and locks Home Base until either T2 breaks', () => {
    let m = createInitialScoreMatch('Tim Ungu', 'Tim Oren');
    expect(isGoalUnlocked(m.right, 'top-t1')).toBe(true);
    expect(isGoalUnlocked(m.right, 'top-t2')).toBe(false);
    expect(isGoalUnlocked(m.right, 'bot-t2')).toBe(false);
    expect(isGoalUnlocked(m.right, 'base')).toBe(false);

    // Break Top T1 (80)
    m = applyScoreEvent(m, { scoringTeam: 'left', targetGoalId: 'top-t1', aeosEnergy: 50 });
    m = applyScoreEvent(m, { scoringTeam: 'left', targetGoalId: 'top-t1', aeosEnergy: 30 });
    expect(m.right.goals['top-t1'].broken).toBe(true);
    expect(isGoalUnlocked(m.right, 'top-t2')).toBe(true);
    expect(isGoalUnlocked(m.right, 'bot-t2')).toBe(false);
    expect(isGoalUnlocked(m.right, 'base')).toBe(false);

    // Break Top T2 (100) -> unlocks Home Base
    m = applyScoreEvent(m, { scoringTeam: 'left', targetGoalId: 'top-t2', aeosEnergy: 50 });
    m = applyScoreEvent(m, { scoringTeam: 'left', targetGoalId: 'top-t2', aeosEnergy: 50 });
    expect(m.right.goals['top-t2'].broken).toBe(true);
    expect(isGoalUnlocked(m.right, 'base')).toBe(true);
  });
  it('calculates overcap and breaks T1 (80) correctly', () => {
    let m = createInitialScoreMatch('Tim Ungu', 'Tim Oren');
    m = applyScoreEvent(m, { scoringTeam: 'left', targetGoalId: 'top-t1', aeosEnergy: 50 });
    expect(m.left.totalScore).toBe(50);
    expect(m.right.goals['top-t1'].remainingHp).toBe(30);
    expect(m.right.goals['top-t1'].broken).toBe(false);

    m = applyScoreEvent(m, { scoringTeam: 'left', targetGoalId: 'top-t1', aeosEnergy: 45 });
    expect(m.left.totalScore).toBe(95);
    expect(m.right.goals['top-t1'].broken).toBe(true);
    expect(m.right.goals['top-t1'].overcapTotal).toBe(15);
  });

  it('handles 2x Final Stretch, Regieleki push, Undo, and Left/Purple team advice', () => {
    let m = createInitialScoreMatch('Tim Ungu', 'Tim Oren');
    m = applyRegielekiPush(m, 'left');
    expect(m.left.totalScore).toBe(20);

    m = { ...m, isFinalStretch: true };
    m = applyScoreEvent(m, { scoringTeam: 'right', targetGoalId: 'top-t1', aeosEnergy: 50 });
    expect(m.right.totalScore).toBe(100);
    expect(m.left.goals['top-t1'].overcapTotal).toBe(20);

    const advice = getLeftTeamAdvice(m);
    expect(advice.status).toBe('trailing');
    expect(advice.diff).toBe(-80);
    expect(advice.headline).toContain('Tim Ungu');

    m = undoLastScoreEvent(m);
    expect(m.right.totalScore).toBe(0);
    expect(m.left.goals['top-t1'].broken).toBe(false);
  });

  it('requires 1 dunk @50 + 1 dunk @1 (not just 1 dunk @50) when trailing by exact 100 pts, and Regieleki always scores +20 even in Final Stretch', () => {
    let m = createInitialScoreMatch('Singkong Keju', 'Tim Oren');
    m = { ...m, isFinalStretch: true };
    m = applyScoreEvent(m, { scoringTeam: 'right', targetGoalId: 'top-t1', aeosEnergy: 50 });
    expect(m.right.totalScore).toBe(100);

    const advice = getLeftTeamAdvice(m);
    expect(advice.diff).toBe(-100);
    expect(advice.detail).toContain('1 dunk @50 (2x) + 1 dunk @1 (2x)');

    // Regieleki in Final Stretch still adds exactly +20 pts (not doubled to 40)
    m = applyRegielekiPush(m, 'left');
    expect(m.left.totalScore).toBe(20);
  });

  it('preserves historical log id/timestamp on undo and gives pre-2:00 (1x) advice when Final Stretch is off', () => {
    let m = createInitialScoreMatch('Singkong Keju', 'Tim Oren');
    m = applyScoreEvent(m, {
      scoringTeam: 'right',
      targetGoalId: 'top-t1',
      aeosEnergy: 40,
      preserveId: 'log-first',
      preserveTimestamp: '12:00:00',
    });
    const advice1x = getLeftTeamAdvice(m);
    expect(advice1x.detail).toContain('Fase 1x');

    m = applyScoreEvent(m, { scoringTeam: 'left', targetGoalId: 'top-t1', aeosEnergy: 20 });
    m = undoLastScoreEvent(m);
    expect(m.logs).toHaveLength(1);
    expect(m.logs[0].id).toBe('log-first');
    expect(m.logs[0].timestamp).toBe('12:00:00');
  });

  it('caps manual dunks at 50 Aeos Energy and surfaces exact 2x tie/lead breakpoints', () => {
    let m = createInitialScoreMatch('Singkong Keju', 'Tim Oren');
    m = applyScoreEvent(m, { scoringTeam: 'right', targetGoalId: 'top-t1', aeosEnergy: 99 });
    expect(m.right.totalScore).toBe(50);

    // Pre-2:00 trailing by 54 -> pointsNeededToLead=55 -> 1 dunk @28 (2x = 56) in Final Stretch
    let m2 = createInitialScoreMatch('Singkong Keju', 'Tim Oren');
    m2 = applyScoreEvent(m2, { scoringTeam: 'right', targetGoalId: 'top-t1', aeosEnergy: 50 });
    m2 = applyScoreEvent(m2, { scoringTeam: 'right', targetGoalId: 'bot-t1', aeosEnergy: 4 });
    const advicePre = getLeftTeamAdvice(m2);
    expect(advicePre.detail).toContain('1 dunk @28 (2x = 56)');

    // Final Stretch trailing by 54 -> also shows tie hint @27 = 54
    m2 = { ...m2, isFinalStretch: true };
    const advice2x = getLeftTeamAdvice(m2);
    expect(advice2x.detail).toContain('1 dunk @28 (2x)');
    expect(advice2x.detail).toContain('seri tepat butuh 1 dunk @27 = 54');
  });
});
