export { getBanHelperRecommendations, getBanStrategyGuidance } from './engine/banHelper';
export {
  getDoublePickPairRecommendation,
  getDraftHelperRecommendations,
  getDraftPickPhaseInfo,
} from './engine/draftHelper';
export { predictEnemyRemainingPicks } from './engine/enemyPredictor';
export {
  computeFearlessScarcity,
  type FearlessScarcitySummary,
  type ScarcityBucket,
  type ScarcityBucketKey,
} from './engine/fearlessScarcity';
export { analyzeLaneMatchups, analyzeMatchupAgainst, getMatchupItemAudit } from './engine/matchupAudit';
export { assignRoutes } from './engine/routes';
export { analyzeTeam } from './engine/teamScoring';
export type {
  BanStrategyGuidance,
  DoublePickPairRecommendation,
  DraftHelperContext,
  DraftPickPhaseInfo,
  EnemyRolePrediction,
  HelperRecommendation,
  ItemAuditSuggestion,
  LaneMatchupSummary,
  MatchupInsight,
  RouteAssignment,
  ScoreBreakdown,
  TeamAnalysis,
  TraitSummary,
  WeaknessItem,
  WinConditionItem,
} from './engine/types';
export { computeWinConditions } from './engine/winConditions';
