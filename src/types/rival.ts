export type PlayerRole =
  | 'Top Lane'
  | 'Jungle'
  | 'Bottom Lane'
  | 'Defender'
  | 'Supporter'
  | 'Flex';

export type ThreatLevel = 'High' | 'Medium' | 'Low';

export interface RivalPlayer {
  id: string;
  slotNumber: 1 | 2 | 3 | 4 | 5;
  ign: string;
  role: PlayerRole;
  uniteApiId?: string;
  priorityPicks: {
    mustBan: string[];  // Priority S / Wajib Ban (slug)
    primary: string[];  // Priority Pick Utama (slug)
    comfort: string[];  // Comfort / Flex Pick (slug)
  };
  playerNotes: string;
}

export interface RivalTeam {
  id: string;
  isMyTeam?: boolean;
  name: string;
  tag: string;
  stage: string;
  threatLevel: ThreatLevel;
  players: RivalPlayer[]; // 5 player tetap (Slot 1-5)
  targetBans: string[];
  firstPickBans: string[];
  secondPickBans: string[];
  draftHabits: string;
  inGameHabits: string;
  firstPickPlan: string;
  secondPickPlan: string;
  counterPlan: string;
  updatedAt: string;
}
