export type GoalZoneId = 'top-t1' | 'top-t2' | 'bot-t1' | 'bot-t2' | 'base';

export interface GoalZoneState {
  id: GoalZoneId;
  label: string;
  maxHp: number | null; // null = unlimited (Home Base)
  remainingHp: number | null;
  broken: boolean;
  totalScored: number;
  overcapTotal: number;
}

export interface TeamScoreState {
  name: string;
  goals: Record<GoalZoneId, GoalZoneState>;
  totalScore: number;
  rayquazaSecured: boolean;
  regielekiPushes: number;
  bottomRegis: number;
}

export interface ScoreLogEntry {
  id: string;
  timestamp: string;
  scoringTeam: 'left' | 'right'; // Tim yang mencetak skor (ke goal lawan!)
  targetGoalId: GoalZoneId;
  targetGoalLabel: string;
  aeosEnergy: number;
  isDoublePoints: boolean;
  pointsScored: number;
  overcap: number;
  brokeGoal: boolean;
  source: 'dunk' | 'regieleki' | 'rayquaza' | 'manual';
  note?: string;
}

export interface ScoreMatchState {
  left: TeamScoreState;
  right: TeamScoreState;
  isFinalStretch: boolean; // <= 2:00 (2x points)
  logs: ScoreLogEntry[];
}
