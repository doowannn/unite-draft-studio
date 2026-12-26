import type { SynergyMatch, TeamPowerCurve } from '../../data/synergies';
import type { DraftMode, PickSetup } from '../../types/draft';
import type {
  PokemonData,
  PokemonOverridesMap,
  PokemonRole,
  PokemonStats,
  PokemonTrait,
  RouteName,
} from '../../types/pokemon';
import type { RivalTeam } from '../../types/rival';
import { TIER_ORDER, type CustomTierList, type TierRank } from '../../types/tierlist';

export interface RouteAssignment {
  'Upper Route': PokemonData[];
  Jungle: PokemonData[];
  'Lower Route': PokemonData[];
}

export interface TraitSummary {
  key: PokemonTrait;
  label: string;
  desc: string;
  count: number;
  strongCount: number;
}

export interface WeaknessItem {
  title: string;
  explanation: string;
  suggestion: string;
}

export interface ScoreBreakdown {
  meta: number;
  comp: number;
  stats: number;
  synergy: number;
  penalty: number;
}

export interface ItemAuditSuggestion {
  item: string;
  reason: string;
  severity: 'must' | 'recommended';
  status?: 'missing' | 'equipped' | 'conflict';
  equippedOn?: string[];
}

export interface LaneMatchupSummary {
  route: RouteName;
  leftHeroes: PokemonData[];
  rightHeroes: PokemonData[];
  advantage: 'left' | 'right' | 'even';
  edgeLabel: string;
  detail: string;
}

export interface EnemyRolePrediction {
  playerSlot: number;
  ign: string;
  role: string;
  candidates: { slug: string; tier: 'mustBan' | 'primary' | 'comfort' }[];
}

export interface TeamAnalysis {
  pokemon: PokemonData[];
  overallScore: number;
  scoreBreakdown: ScoreBreakdown;
  ratingLabel: string;
  stats: PokemonStats;
  routes: RouteAssignment;
  roleCounts: Record<PokemonRole, number>;
  meleeCount: number;
  rangedCount: number;
  physicalCount: number;
  specialCount: number;
  traits: TraitSummary[];
  strengths: string[];
  weaknesses: WeaknessItem[];
  missingElements: string[];
  activeSynergies: SynergyMatch[];
  hasTeamHealer: boolean;
  powerCurve: TeamPowerCurve;
}

export interface MatchupInsight {
  title: string;
  detail: string;
  recommendedTraits: PokemonTrait[];
  severity: 'info' | 'warning';
}

export interface WinConditionItem {
  key:
    | 'kiting'
    | 'hard-engage'
    | 'brawl-sustain'
    | 'dive-pickoff'
    | 'pick-off'
    | 'big-unite'
    | 'rip-objective'
    | 'flip-secure'
    | 'protect-carry'
    | 'early-snowball';
  title: string;
  plan: string;
  isMatchupEdge: boolean;
}

export interface HelperRecommendation {
  pokemon: PokemonData;
  score: number;
  reasons: string[];
  tags: (
    | 'my-pool'
    | 'deny'
    | 'target-ban'
    | 'comp-gap'
    | 'counter'
    | 'hard-counter'
    | 'tier-meta'
    | 'synergy'
    | 'blind-safe'
    | 'flex-3lane'
    | 'slot-fill'
    | 'pair-combo'
    | 'steal-enemy'
    | 'pool-scarce'
    | 'choke-pool'
  )[];
  customTier?: TierRank;
  slotHint?: string;
}

export interface DoublePickPairRecommendation {
  first: PokemonData;
  second: PokemonData;
  combinedScore: number;
  synergyReason: string;
}

export interface DraftPickPhaseInfo {
  phase: 'early' | 'mid' | 'last';
  phaseLabel: string;
  jungleFilled: boolean;
  topCarryFilled: boolean;
  botCarryFilled: boolean;
  upperSupportFilled: boolean;
  lowerTankFilled: boolean;
  frontlineFilled: boolean;
  openSlots: string[];
}

export interface BanStrategyGuidance {
  mode:
    | 'full-deny'
    | 'leave-two-open'
    | 'trade-splus'
    | 'first-pick-secure'
    | 'first-pick-trim-splus'
    | 'normal';
  headline: string;
  detail: string;
  warning?: string;
  openSPlusSlugs: string[];
}

export interface DraftHelperContext {
  myTeam?: RivalTeam | null;
  enemyRival?: RivalTeam | null;
  ourSide?: 'left' | 'right';
  tierList?: CustomTierList | null;
  pokemonOverrides?: PokemonOverridesMap | null;
  allySetupsBySlug?: Record<string, PickSetup | undefined>;
  enemySetupsBySlug?: Record<string, PickSetup | undefined>;
  draftMode?: DraftMode;
  activeSetIdx?: number;
  enemyNextPickCount?: number;
}

export function buildTierLookup(tierList?: CustomTierList | null): Map<string, TierRank> {
  const map = new Map<string, TierRank>();
  if (!tierList) return map;
  for (const rank of TIER_ORDER) {
    for (const slug of tierList[rank] || []) {
      map.set(slug, rank);
    }
  }
  return map;
}
