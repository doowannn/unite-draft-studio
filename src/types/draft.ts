import type { RouteName } from './pokemon';

export type DraftMode = 'normal' | 'fearless';
export type BanCount = 2 | 3;
export type TeamSide = 'left' | 'right';

export interface PickSetup {
  move1?: string;
  move2?: string;
  heldItems: [string, string, string];
  battleItem?: string;
  routeOverride?: RouteName;
}

export interface DraftSet {
  id: string;
  name: string;
  leftBans: (string | null)[];
  rightBans: (string | null)[];
  leftPicks: (string | null)[];
  rightPicks: (string | null)[];
  setups: Record<string, PickSetup>; // key: `${side}-${pickIndex}`
  result?: 'win' | 'loss';
  finalScore?: { left: number; right: number };
  setNote?: string;
}

export interface SavedDraft {
  id: string;
  draftName: string;
  mode: DraftMode;
  banCount: BanCount;
  myTeamSide?: TeamSide;
  leftTeamName: string;
  rightTeamName: string;
  leftRivalId?: string;
  rightRivalId?: string;
  linkedRivalId?: string;
  sessionTag?: 'prep' | 'scrim' | 'lcq';
  sets: DraftSet[];
  createdAt: string;
  updatedAt: string;
}

export interface ActiveDraftState {
  draftId: string;
  draftName: string;
  mode: DraftMode;
  banCount: BanCount;
  myTeamSide: TeamSide;
  opponentRivalId: string;
  sets: DraftSet[];
  activeSetIdx: number;
  createdAt?: string;
}

export interface DraftTurn {
  phase: 'ban' | 'pick';
  side: TeamSide;
  index: number;
  label: string;
}
