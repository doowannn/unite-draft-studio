import { useEffect, useMemo, useRef, useState } from 'react';
import { POKEMON_BY_SLUG, POKEMON_LIST } from '../data/pokemonCatalog';
import {
  getGlobalCharacterConflictSlugs,
  getTeamPickConflicts,
} from '../data/synergies';
import type { BanCount, DraftMode, DraftSet, PickSetup, SavedDraft, TeamSide } from '../types/draft';
import type {
  AttackRange,
  DamageType,
  PokemonOverridesMap,
  PokemonRole,
} from '../types/pokemon';
import type { RivalTeam } from '../types/rival';
import type { CustomTierList } from '../types/tierlist';
import { getPowerSpikeProfile } from '../data/synergies';
import {
  analyzeTeam,
  computeFearlessScarcity,
  computeWinConditions,
  getBanHelperRecommendations,
  getBanStrategyGuidance,
  getDoublePickPairRecommendation,
  getDraftHelperRecommendations,
  getDraftPickPhaseInfo,
  predictEnemyRemainingPicks,
} from '../utils/analyzer';
import {
  createEmptySet,
  getActiveDraftTurnBatch,
  getFearlessLockedSlugs,
  getNextDraftTurn,
  getTakenInSet,
  getUpcomingEnemyPickCount,
} from '../utils/draftOrder';
import {
  formatDraftForDiscord,
  loadActiveDraft,
  safeCopyText,
  saveActiveDraft,
} from '../utils/storage';
import { DraftAnalysisPanel } from './DraftAnalysisPanel';
import { DraftExportCard } from './draft/DraftExportCard';
import { DraftTeamColumn } from './draft/DraftTeamColumn';
import { DraftToolbar } from './draft/DraftToolbar';
import {
  ROUTE_CYCLE,
  buildAssignedRouteMap,
  type DraftSlotTarget,
} from './draft/draftUiHelpers';
import { LiveDraftHelper } from './draft/LiveDraftHelper';
import { MobileDraftStrip } from './draft/MobileDraftStrip';
import { MobileSlotSheet } from './draft/MobileSlotSheet';
import { PokemonRosterGrid } from './draft/PokemonRosterGrid';
import { SavedDraftsModal } from './draft/SavedDraftsModal';
import { RivalQuickDrawer, type RivalDrawerDraftContext } from './RivalQuickDrawer';

interface DraftBoardProps {
  myTeam: RivalTeam;
  rivalTeams: RivalTeam[];
  tierList: CustomTierList;
  pokemonOverrides: PokemonOverridesMap;
  savedDrafts: SavedDraft[];
  onSaveDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onNotify: (msg: string) => void;
}

interface DraftSnapshot {
  sets: DraftSet[];
  myTeamSide: TeamSide;
  activeSetIdx: number;
}

export function DraftBoard({
  myTeam,
  rivalTeams,
  tierList,
  pokemonOverrides,
  savedDrafts,
  onSaveDraft,
  onDeleteDraft,
  onNotify,
}: DraftBoardProps) {
  const initialActive = useMemo(() => loadActiveDraft(), []);
  const [draftId, setDraftId] = useState<string>(
    () => initialActive?.draftId || `draft-${Date.now()}`
  );
  const [draftCreatedAt, setDraftCreatedAt] = useState<string>(
    () => initialActive?.createdAt || new Date().toISOString()
  );
  const [draftName, setDraftName] = useState(
    () => initialActive?.draftName || 'Singkong Keju - LCQ Prep'
  );
  const [mode, setMode] = useState<DraftMode>(() => initialActive?.mode || 'fearless');
  const [banCount, setBanCount] = useState<BanCount>(() => initialActive?.banCount || 3);
  const [myTeamSide, setMyTeamSide] = useState<TeamSide>(() => initialActive?.myTeamSide || 'left');
  const [opponentRivalId, setOpponentRivalId] = useState<string>(
    () => initialActive?.opponentRivalId || ''
  );

  const opponentTeam = useMemo(
    () => rivalTeams.find((t) => t.id === opponentRivalId) || null,
    [rivalTeams, opponentRivalId]
  );

  const leftTeamName =
    myTeamSide === 'left'
      ? myTeam.name || 'Singkong Keju'
      : opponentTeam?.name || 'Tim Ungu';
  const rightTeamName =
    myTeamSide === 'right'
      ? myTeam.name || 'Singkong Keju'
      : opponentTeam?.name || 'Tim Oren';
  const leftRivalId = myTeamSide === 'right' ? opponentRivalId : '';
  const rightRivalId = myTeamSide === 'left' ? opponentRivalId : '';

  const [sets, setSets] = useState<DraftSet[]>(() =>
    initialActive?.sets && initialActive.sets.length > 0
      ? initialActive.sets
      : [createEmptySet(0, 3)]
  );
  const [activeSetIdx, setActiveSetIdx] = useState(() => initialActive?.activeSetIdx || 0);
  const [history, setHistory] = useState<DraftSnapshot[]>([]);
  const [manualSlot, setManualSlot] = useState<DraftSlotTarget | null>(null);
  const [openSetupKey, setOpenSetupKey] = useState<string | null>(null);

  const [roleFilter, setRoleFilter] = useState<PokemonRole | 'All'>('All');
  const [damageFilter, setDamageFilter] = useState<DamageType | 'All'>('All');
  const [rangeFilter, setRangeFilter] = useState<AttackRange | 'All'>('All');

  const [showHelper, setShowHelper] = useState(true);
  const [helperOverride, setHelperOverride] = useState<{
    turnKey: string;
    mode?: 'pick' | 'ban';
    side?: TeamSide;
  } | null>(null);
  const [previewSlug, setPreviewSlug] = useState<string | null>(null);
  const [showEnemyPredictions, setShowEnemyPredictions] = useState(false);

  const [drawerRivalId, setDrawerRivalId] = useState<string | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showMobileActions, setShowMobileActions] = useState(false);
  const [mobileStripCollapsed, setMobileStripCollapsed] = useState(false);
  const [mobileEditSlot, setMobileEditSlot] = useState<DraftSlotTarget | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);
  const exportCardRef = useRef<HTMLDivElement>(null);
  const analysisSectionRef = useRef<HTMLDivElement>(null);

  // Auto-persist working draft so switching tabs keeps unsaved progress.
  useEffect(() => {
    saveActiveDraft({
      draftId,
      draftName,
      mode,
      banCount,
      myTeamSide,
      opponentRivalId,
      sets,
      activeSetIdx,
      createdAt: draftCreatedAt,
    });
  }, [
    draftId,
    draftName,
    mode,
    banCount,
    myTeamSide,
    opponentRivalId,
    sets,
    activeSetIdx,
    draftCreatedAt,
  ]);

  useEffect(() => {
    if (!showHistoryModal && !mobileEditSlot && !showMobileActions) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowHistoryModal(false);
        setMobileEditSlot(null);
        setShowMobileActions(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHistoryModal, mobileEditSlot, showMobileActions]);

  const activeSet = sets[activeSetIdx] || sets[0];
  const nextTurn = useMemo(() => getNextDraftTurn(activeSet, banCount), [activeSet, banCount]);
  const activeTurnBatch = useMemo(
    () => getActiveDraftTurnBatch(activeSet, banCount),
    [activeSet, banCount]
  );
  const isDraftComplete = nextTurn === null;

  const activeTurnPhase = manualSlot?.phase ?? nextTurn?.phase ?? 'pick';
  const activeTurnSide = manualSlot?.side ?? nextTurn?.side ?? myTeamSide;
  const currentTurnKey = `${activeSetIdx}-${activeTurnPhase}-${activeTurnSide}-${manualSlot?.index ?? nextTurn?.index ?? 'done'}`;
  const helperMode: 'pick' | 'ban' =
    helperOverride && helperOverride.turnKey === currentTurnKey && helperOverride.mode
      ? helperOverride.mode
      : activeTurnPhase;
  const helperSide: TeamSide =
    helperOverride && helperOverride.turnKey === currentTurnKey && helperOverride.side
      ? helperOverride.side
      : activeTurnSide;

  const setHelperMode = (nextMode: 'pick' | 'ban') => {
    setPreviewSlug(null);
    setHelperOverride((prev) => ({
      turnKey: currentTurnKey,
      side: prev?.turnKey === currentTurnKey ? prev.side : undefined,
      mode: nextMode,
    }));
  };
  const setHelperSide = (nextSide: TeamSide) =>
    setHelperOverride((prev) => ({
      turnKey: currentTurnKey,
      mode: prev?.turnKey === currentTurnKey ? prev.mode : undefined,
      side: nextSide,
    }));

  const takenInSet = useMemo(() => getTakenInSet(activeSet), [activeSet]);

  // Expand fearless lockout across same-character pairs (Scyther <-> Scizor).
  const fearlessLocked = useMemo(() => {
    if (mode !== 'fearless') return new Set<string>();
    const base = getFearlessLockedSlugs(sets, activeSetIdx);
    const expanded = new Set<string>(base);
    for (const s of base) {
      for (const c of getGlobalCharacterConflictSlugs(s)) {
        expanded.add(c);
      }
    }
    return expanded;
  }, [mode, sets, activeSetIdx]);

  const activeTargetSlot = manualSlot || nextTurn;
  const activePickConflicts = useMemo(() => {
    const blocked = new Set<string>();
    if (!activeTargetSlot || activeTargetSlot.phase !== 'pick') return blocked;
    const sameTeamPicks = (
      activeTargetSlot.side === 'left' ? activeSet.leftPicks : activeSet.rightPicks
    ).filter((_, idx) => idx !== activeTargetSlot.index);
    const enemyTeamPicks =
      activeTargetSlot.side === 'left' ? activeSet.rightPicks : activeSet.leftPicks;

    for (const p of POKEMON_LIST) {
      if (getTeamPickConflicts(p.slug, sameTeamPicks, enemyTeamPicks).length > 0) {
        blocked.add(p.slug);
      }
    }
    return blocked;
  }, [activeTargetSlot, activeSet.leftPicks, activeSet.rightPicks]);

  const leftSetupsBySlug = useMemo(() => {
    const map: Record<string, PickSetup | undefined> = {};
    activeSet.leftPicks.forEach((slug, idx) => {
      if (slug) map[slug] = activeSet.setups[`left-${idx}`];
    });
    return map;
  }, [activeSet.leftPicks, activeSet.setups]);

  const rightSetupsBySlug = useMemo(() => {
    const map: Record<string, PickSetup | undefined> = {};
    activeSet.rightPicks.forEach((slug, idx) => {
      if (slug) map[slug] = activeSet.setups[`right-${idx}`];
    });
    return map;
  }, [activeSet.rightPicks, activeSet.setups]);

  const leftAnalysis = useMemo(
    () =>
      analyzeTeam(activeSet.leftPicks, {
        overrides: pokemonOverrides,
        setupsBySlug: leftSetupsBySlug,
        tierList,
      }),
    [activeSet.leftPicks, pokemonOverrides, leftSetupsBySlug, tierList]
  );
  const rightAnalysis = useMemo(
    () =>
      analyzeTeam(activeSet.rightPicks, {
        overrides: pokemonOverrides,
        setupsBySlug: rightSetupsBySlug,
        tierList,
      }),
    [activeSet.rightPicks, pokemonOverrides, rightSetupsBySlug, tierList]
  );

  const leftAssignedRoutes = useMemo(() => buildAssignedRouteMap(leftAnalysis), [leftAnalysis]);
  const rightAssignedRoutes = useMemo(() => buildAssignedRouteMap(rightAnalysis), [rightAnalysis]);

  const leftTopWinCon = useMemo(
    () => computeWinConditions(leftAnalysis, rightAnalysis, pokemonOverrides)[0] || null,
    [leftAnalysis, rightAnalysis, pokemonOverrides]
  );
  const rightTopWinCon = useMemo(
    () => computeWinConditions(rightAnalysis, leftAnalysis, pokemonOverrides)[0] || null,
    [rightAnalysis, leftAnalysis, pokemonOverrides]
  );

  const myTeamPoolSlugs = useMemo(() => {
    const pool = new Set<string>();
    for (const pl of myTeam.players) {
      for (const s of pl.priorityPicks.mustBan) pool.add(s);
      for (const s of pl.priorityPicks.primary) pool.add(s);
      for (const s of pl.priorityPicks.comfort) pool.add(s);
    }
    return pool;
  }, [myTeam.players]);

  const rivalHighlights = useMemo(() => {
    const mustBan = new Set<string>();
    const priority = new Set<string>();

    const applyTeam = (rid: string, banSource: 'first' | 'second') => {
      const team = rivalTeams.find((t) => t.id === rid);
      if (!team) return;
      const sideBans = banSource === 'first' ? team.firstPickBans || [] : team.secondPickBans || [];
      for (const b of [...(team.targetBans || []), ...sideBans]) mustBan.add(b);
      for (const pl of team.players) {
        for (const mb of pl.priorityPicks.mustBan) mustBan.add(mb);
        for (const pr of pl.priorityPicks.primary) priority.add(pr);
      }
    };

    if (rightRivalId) applyTeam(rightRivalId, 'first');
    if (leftRivalId) applyTeam(leftRivalId, 'second');

    return { mustBan, priority };
  }, [leftRivalId, rightRivalId, rivalTeams]);

  const isDraftDirty = useMemo(() => {
    const saved = savedDrafts.find((d) => d.id === draftId);
    const hasAnyPickOrBan = sets.some((s) =>
      [...s.leftBans, ...s.rightBans, ...s.leftPicks, ...s.rightPicks].some(Boolean)
    );
    if (!saved) return hasAnyPickOrBan;
    const savedOpp =
      (saved.myTeamSide ?? (saved.leftRivalId ? 'right' : 'left')) === 'left'
        ? saved.rightRivalId || ''
        : saved.leftRivalId || '';
    return (
      saved.draftName !== (draftName.trim() || 'Simulasi Draft') ||
      saved.mode !== mode ||
      saved.banCount !== banCount ||
      (saved.myTeamSide || 'left') !== myTeamSide ||
      savedOpp !== opponentRivalId ||
      JSON.stringify(saved.sets) !== JSON.stringify(sets)
    );
  }, [
    savedDrafts,
    draftId,
    sets,
    draftName,
    mode,
    banCount,
    myTeamSide,
    opponentRivalId,
  ]);

  const filteredPokemon = useMemo(() => {
    return POKEMON_LIST.filter((p) => {
      if (roleFilter !== 'All' && p.role !== roleFilter) return false;
      if (damageFilter !== 'All' && p.damageType !== damageFilter) return false;
      if (rangeFilter !== 'All' && p.range !== rangeFilter) return false;
      return true;
    });
  }, [roleFilter, damageFilter, rangeFilter]);

  const isHelperOnMySide = helperSide === myTeamSide;
  const helperActiveTeamNotes = isHelperOnMySide ? myTeam : opponentTeam;
  const helperEnemyTeamNotes = isHelperOnMySide ? opponentTeam : myTeam;

  const unavailableInSetAndFearless = useMemo(() => {
    const set = new Set([...takenInSet, ...fearlessLocked]);
    for (const s of [...activeSet.leftPicks, ...activeSet.rightPicks]) {
      if (s) {
        for (const c of getGlobalCharacterConflictSlugs(s)) set.add(c);
      }
    }
    return set;
  }, [takenInSet, fearlessLocked, activeSet.leftPicks, activeSet.rightPicks]);

  const enemyNextPickCount = useMemo(
    () => getUpcomingEnemyPickCount(activeSet, banCount, helperSide),
    [activeSet, banCount, helperSide]
  );

  const helperRecs = useMemo(() => {
    const ally = helperSide === 'left' ? activeSet.leftPicks : activeSet.rightPicks;
    const enemy = helperSide === 'left' ? activeSet.rightPicks : activeSet.leftPicks;
    return getDraftHelperRecommendations(
      ally,
      enemy,
      unavailableInSetAndFearless,
      roleFilter,
      'All',
      6,
      {
        myTeam: helperActiveTeamNotes,
        enemyRival: helperEnemyTeamNotes,
        ourSide: helperSide,
        tierList,
        pokemonOverrides,
        allySetupsBySlug: helperSide === 'left' ? leftSetupsBySlug : rightSetupsBySlug,
        enemySetupsBySlug: helperSide === 'left' ? rightSetupsBySlug : leftSetupsBySlug,
        draftMode: mode,
        activeSetIdx,
        enemyNextPickCount,
      }
    );
  }, [
    unavailableInSetAndFearless,
    helperSide,
    activeSet,
    roleFilter,
    helperActiveTeamNotes,
    helperEnemyTeamNotes,
    tierList,
    pokemonOverrides,
    leftSetupsBySlug,
    rightSetupsBySlug,
    mode,
    activeSetIdx,
    enemyNextPickCount,
  ]);

  const doublePickPair = useMemo(() => {
    const isDoubleTurn =
      activeTurnBatch.length === 2 &&
      activeTurnBatch[0].phase === 'pick' &&
      activeTurnBatch[0].side === helperSide;
    if (!isDoubleTurn) return null;
    const ally = helperSide === 'left' ? activeSet.leftPicks : activeSet.rightPicks;
    const enemy = helperSide === 'left' ? activeSet.rightPicks : activeSet.leftPicks;
    return getDoublePickPairRecommendation(ally, enemy, unavailableInSetAndFearless, {
      myTeam: helperActiveTeamNotes,
      enemyRival: helperEnemyTeamNotes,
      ourSide: helperSide,
      tierList,
      pokemonOverrides,
      allySetupsBySlug: helperSide === 'left' ? leftSetupsBySlug : rightSetupsBySlug,
      enemySetupsBySlug: helperSide === 'left' ? rightSetupsBySlug : leftSetupsBySlug,
      draftMode: mode,
      activeSetIdx,
      enemyNextPickCount,
    });
  }, [
    activeTurnBatch,
    helperSide,
    activeSet,
    unavailableInSetAndFearless,
    helperActiveTeamNotes,
    helperEnemyTeamNotes,
    tierList,
    pokemonOverrides,
    leftSetupsBySlug,
    rightSetupsBySlug,
    mode,
    activeSetIdx,
    enemyNextPickCount,
  ]);

  const fearlessScarcity = useMemo(
    () =>
      computeFearlessScarcity({
        draftMode: mode,
        activeSetIdx,
        unavailableSlugs: unavailableInSetAndFearless,
        tierList,
        pokemonOverrides,
      }),
    [mode, activeSetIdx, unavailableInSetAndFearless, tierList, pokemonOverrides]
  );

  const remainingOurBans = useMemo(() => {
    const arr = helperSide === 'left' ? activeSet.leftBans : activeSet.rightBans;
    return arr.filter((b) => !b).length;
  }, [helperSide, activeSet.leftBans, activeSet.rightBans]);

  const helperPhaseInfo = useMemo(
    () => getDraftPickPhaseInfo(helperSide === 'left' ? leftAnalysis : rightAnalysis),
    [helperSide, leftAnalysis, rightAnalysis]
  );

  const pickAdviceText = useMemo(() => {
    const targetAnalysis = helperSide === 'left' ? leftAnalysis : rightAnalysis;
    const teamLabel = helperSide === 'left' ? leftTeamName : rightTeamName;
    const poolLabel = helperActiveTeamNotes ? `Pool ${helperActiveTeamNotes.name}` : 'Pool Meta';
    if (targetAnalysis.pokemon.length <= 1) {
      return `Prioritaskan hero Meta (S+/S) & fleksibel 3 lane (sulit dibaca lawan) atau ${poolLabel} untuk membuka draft ${teamLabel}.`;
    }
    if (targetAnalysis.pokemon.length >= 5) {
      return `Draft ${teamLabel} sudah lengkap (5/5): opsi alternatif terbaik jika ingin mengganti salah satu pick.`;
    }
    if (targetAnalysis.pokemon.length === 4) {
      if (targetAnalysis.missingElements.length > 0) {
        const topGaps = targetAnalysis.missingElements.slice(0, 2).join(' & ');
        return `Last Pick ${teamLabel}: fokus balance & tutup kekurangan (${topGaps}) serta aman dari hard counter lawan.`;
      }
      return `Last Pick ${teamLabel}: komposisi sudah seimbang, pilih hero aman dari counter lawan yang memperkuat sinergi tim.`;
    }
    if (targetAnalysis.missingElements.length > 0) {
      const topGaps = targetAnalysis.missingElements.slice(0, 2).join(' & ');
      return `Fokus tutup kekurangan ${teamLabel}: ${topGaps}, sambil manfaatkan sinergi kombo & ${poolLabel}.`;
    }
    return `Komposisi ${teamLabel} sudah seimbang: prioritaskan sinergi kombo aktif, counter lawan, & ${poolLabel}.`;
  }, [helperSide, leftAnalysis, rightAnalysis, leftTeamName, rightTeamName, helperActiveTeamNotes]);

  const helperTeamLabel = helperSide === 'left' ? leftTeamName : rightTeamName;

  const banStrategy = useMemo(
    () =>
      getBanStrategyGuidance(
        helperSide,
        tierList,
        unavailableInSetAndFearless,
        remainingOurBans,
        helperTeamLabel
      ),
    [helperSide, tierList, unavailableInSetAndFearless, remainingOurBans, helperTeamLabel]
  );

  const banHelperRecs = useMemo(() => {
    const enemyPicks = helperSide === 'left' ? activeSet.rightPicks : activeSet.leftPicks;
    return getBanHelperRecommendations(
      helperEnemyTeamNotes,
      helperSide,
      unavailableInSetAndFearless,
      6,
      tierList,
      remainingOurBans,
      'All',
      pokemonOverrides,
      helperTeamLabel,
      helperActiveTeamNotes,
      {
        draftMode: mode,
        activeSetIdx,
        enemyPicks,
      }
    );
  }, [
    helperEnemyTeamNotes,
    helperSide,
    activeSet.leftPicks,
    activeSet.rightPicks,
    unavailableInSetAndFearless,
    tierList,
    remainingOurBans,
    pokemonOverrides,
    helperTeamLabel,
    helperActiveTeamNotes,
    mode,
    activeSetIdx,
  ]);

  const enemyPredictions = useMemo(() => {
    if (!opponentTeam) return [];
    const oppAnalysis = myTeamSide === 'left' ? rightAnalysis : leftAnalysis;
    if (oppAnalysis.pokemon.length >= 5) return [];
    return predictEnemyRemainingPicks(
      opponentTeam,
      oppAnalysis,
      unavailableInSetAndFearless,
      pokemonOverrides
    ).filter((ep) => ep.candidates.length > 0);
  }, [opponentTeam, myTeamSide, rightAnalysis, leftAnalysis, unavailableInSetAndFearless, pokemonOverrides]);

  const activePreviewSlug =
    previewSlug && !unavailableInSetAndFearless.has(previewSlug) ? previewSlug : null;

  const previewComparison = useMemo(() => {
    if (!activePreviewSlug || !POKEMON_BY_SLUG[activePreviewSlug]) return null;
    const basePicks = helperSide === 'left' ? activeSet.leftPicks : activeSet.rightPicks;
    const baseAnalysis = helperSide === 'left' ? leftAnalysis : rightAnalysis;
    const baseSetups = helperSide === 'left' ? leftSetupsBySlug : rightSetupsBySlug;

    const simPicks = [...basePicks];
    let targetIdx =
      manualSlot && manualSlot.phase === 'pick' && manualSlot.side === helperSide
        ? manualSlot.index
        : simPicks.findIndex((s) => !s);
    if (targetIdx < 0) targetIdx = simPicks.length - 1;
    if (targetIdx < 0) return null;
    simPicks[targetIdx] = activePreviewSlug;

    const p = POKEMON_BY_SLUG[activePreviewSlug];
    const ov = pokemonOverrides[activePreviewSlug];
    const simSetups: Record<string, PickSetup | undefined> = {
      ...baseSetups,
      [activePreviewSlug]: {
        move1: ov?.defaultMove1 || p.moves.slot1[0] || '',
        move2: ov?.defaultMove2 || p.moves.slot2[0] || '',
        heldItems: ov?.defaultHeldItems
          ? [...ov.defaultHeldItems]
          : [
              p.defaultBuild?.heldItems[0] || '',
              p.defaultBuild?.heldItems[1] || '',
              p.defaultBuild?.heldItems[2] || '',
            ],
        battleItem: ov?.defaultBattleItem || p.defaultBuild?.battleItem || 'Eject Button',
      },
    };

    const simAnalysis = analyzeTeam(simPicks, {
      overrides: pokemonOverrides,
      setupsBySlug: simSetups,
      tierList,
    });

    const baseSynergyKeys = new Set(
      baseAnalysis.activeSynergies.map((s) => `${s.fromSlug}+${s.toSlug}`)
    );
    const newSynergies = simAnalysis.activeSynergies.filter(
      (s) => !baseSynergyKeys.has(`${s.fromSlug}+${s.toSlug}`)
    );
    const recMatch = helperRecs.find((r) => r.pokemon.slug === activePreviewSlug);
    const spike = getPowerSpikeProfile(p, simSetups[activePreviewSlug], pokemonOverrides);

    return {
      pokemon: p,
      baseScore: baseAnalysis.overallScore,
      simScore: simAnalysis.overallScore,
      delta: simAnalysis.overallScore - baseAnalysis.overallScore,
      routes: simAnalysis.routes,
      newSynergies,
      reasons: recMatch?.reasons || [],
      spikeLevel: spike.spikeLevel,
      expLoad: simAnalysis.powerCurve.expLoad,
    };
  }, [
    activePreviewSlug,
    helperSide,
    activeSet.leftPicks,
    activeSet.rightPicks,
    leftAnalysis,
    rightAnalysis,
    leftSetupsBySlug,
    rightSetupsBySlug,
    manualSlot,
    pokemonOverrides,
    tierList,
    helperRecs,
  ]);

  const drawerTeam =
    drawerRivalId === myTeam.id
      ? myTeam
      : drawerRivalId
      ? rivalTeams.find((t) => t.id === drawerRivalId) || null
      : null;

  const drawerDraftContext: RivalDrawerDraftContext = {
    bannedSlugs: new Set<string>(
      [...activeSet.leftBans, ...activeSet.rightBans].filter((s): s is string => Boolean(s))
    ),
    pickedSlugs: new Set<string>(
      [...activeSet.leftPicks, ...activeSet.rightPicks].filter((s): s is string => Boolean(s))
    ),
    fearlessSlugs: fearlessLocked,
    conflictSlugs: activePickConflicts,
    activeSlotLabel: activeTargetSlot
      ? `${activeTargetSlot.side === 'left' ? leftTeamName : rightTeamName} ${
          activeTargetSlot.phase === 'ban' ? 'Ban' : 'Pick'
        } ${activeTargetSlot.index + 1}`
      : null,
    activePhase: activeTargetSlot?.phase ?? null,
    onSelectPokemon: (slug: string) => handleSelectPokemon(slug),
  };

  const pushSets = (updater: (prev: DraftSet[]) => DraftSet[]) => {
    setHistory((h) => [...h.slice(-25), { sets, myTeamSide, activeSetIdx }]);
    setSets(updater);
  };

  function handleSelectPokemon(slug: string) {
    const target = manualSlot || nextTurn;
    if (!target) {
      onNotify('Semua slot di set ini sudah terisi. Klik slot tertentu untuk mengganti.');
      return;
    }

    if (takenInSet.has(slug)) return;
    if (fearlessLocked.has(slug)) {
      onNotify('Pokemon terkunci di mode All-Star (Fearless) karena sudah dipilih di set sebelumnya.');
      return;
    }

    if (target.phase === 'pick') {
      const sameTeamPicks = (
        target.side === 'left' ? activeSet.leftPicks : activeSet.rightPicks
      ).filter((_, idx) => idx !== target.index);
      const enemyTeamPicks =
        target.side === 'left' ? activeSet.rightPicks : activeSet.leftPicks;
      const conflicts = getTeamPickConflicts(slug, sameTeamPicks, enemyTeamPicks);
      if (conflicts.length > 0) {
        const hit = conflicts[0];
        const isGlobal = getGlobalCharacterConflictSlugs(slug).includes(hit);
        const slugName = POKEMON_BY_SLUG[slug]?.displayName || slug;
        const hitName = POKEMON_BY_SLUG[hit]?.displayName || hit;
        onNotify(
          isGlobal
            ? `${slugName} dan ${hitName} adalah karakter yang sama dan tidak bisa dipakai bersamaan dalam 1 set.`
            : `${slugName} tidak bisa dipakai dalam satu tim yang sama dengan ${hitName} (masih bisa diambil lawan).`
        );
        return;
      }

      if (mode === 'fearless' && activeSetIdx < sets.length - 1) {
        const checkGroup = [slug, ...getGlobalCharacterConflictSlugs(slug)];
        const usedInLaterSet = sets
          .slice(activeSetIdx + 1)
          .some((later) =>
            [...later.leftPicks, ...later.rightPicks].some(
              (laterSlug) => Boolean(laterSlug) && checkGroup.includes(laterSlug as string)
            )
          );
        if (usedInLaterSet) {
          onNotify(
            `Perhatian: ${POKEMON_BY_SLUG[slug]?.displayName || slug} sudah dipakai di set berikutnya (Fearless).`
          );
        }
      }
    }

    pushSets((prev) =>
      prev.map((s, idx) => {
        if (idx !== activeSetIdx) return s;
        const copy: DraftSet = {
          ...s,
          leftBans: [...s.leftBans],
          rightBans: [...s.rightBans],
          leftPicks: [...s.leftPicks],
          rightPicks: [...s.rightPicks],
          setups: { ...s.setups },
        };
        if (target.phase === 'ban') {
          if (target.side === 'left') copy.leftBans[target.index] = slug;
          else copy.rightBans[target.index] = slug;
        } else {
          if (target.side === 'left') copy.leftPicks[target.index] = slug;
          else copy.rightPicks[target.index] = slug;
          const p = POKEMON_BY_SLUG[slug];
          const ov = pokemonOverrides[slug];
          const setupKey = `${target.side}-${target.index}`;
          if (p) {
            copy.setups[setupKey] = {
              move1: ov?.defaultMove1 || p.moves.slot1[0] || '',
              move2: ov?.defaultMove2 || p.moves.slot2[0] || '',
              heldItems: ov?.defaultHeldItems
                ? [...ov.defaultHeldItems]
                : [
                    p.defaultBuild?.heldItems[0] || '',
                    p.defaultBuild?.heldItems[1] || '',
                    p.defaultBuild?.heldItems[2] || '',
                  ],
              battleItem: ov?.defaultBattleItem || p.defaultBuild?.battleItem || 'Eject Button',
            };
          }
        }
        return copy;
      })
    );
    setManualSlot(null);
    setPreviewSlug(null);
  }

  const handleClearSlot = (phase: 'ban' | 'pick', side: TeamSide, index: number) => {
    pushSets((prev) =>
      prev.map((s, idx) => {
        if (idx !== activeSetIdx) return s;
        const copy: DraftSet = {
          ...s,
          leftBans: [...s.leftBans],
          rightBans: [...s.rightBans],
          leftPicks: [...s.leftPicks],
          rightPicks: [...s.rightPicks],
          setups: { ...s.setups },
        };
        if (phase === 'ban') {
          if (side === 'left') copy.leftBans[index] = null;
          else copy.rightBans[index] = null;
        } else {
          if (side === 'left') copy.leftPicks[index] = null;
          else copy.rightPicks[index] = null;
          delete copy.setups[`${side}-${index}`];
        }
        return copy;
      })
    );
  };

  const handleUpdateSetup = (key: string, partial: Partial<PickSetup>) => {
    setSets((prev) =>
      prev.map((s, idx) => {
        if (idx !== activeSetIdx) return s;
        const existing: PickSetup = s.setups[key] || {
          heldItems: ['', '', ''],
          battleItem: 'Eject Button',
        };
        return {
          ...s,
          setups: {
            ...s.setups,
            [key]: { ...existing, ...partial },
          },
        };
      })
    );
  };

  const handleCycleHeroRoute = (side: TeamSide, slug: string) => {
    const picks = side === 'left' ? activeSet.leftPicks : activeSet.rightPicks;
    const idx = picks.indexOf(slug);
    if (idx < 0) return;
    const setupKey = `${side}-${idx}`;
    const currOverride = activeSet.setups[setupKey]?.routeOverride;
    const currPos = ROUTE_CYCLE.indexOf(currOverride);
    const nextOverride = ROUTE_CYCLE[(currPos + 1) % ROUTE_CYCLE.length];
    handleUpdateSetup(setupKey, { routeOverride: nextOverride });
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setSets(last.sets);
    setMyTeamSide(last.myTeamSide);
    setActiveSetIdx(Math.min(last.activeSetIdx, Math.max(0, last.sets.length - 1)));
    setManualSlot(null);
    setMobileEditSlot(null);
  };

  const handleResetSet = () => {
    pushSets((prev) =>
      prev.map((s, idx) => (idx === activeSetIdx ? createEmptySet(idx, banCount) : s))
    );
    setManualSlot(null);
    setOpenSetupKey(null);
    setMobileEditSlot(null);
    setPreviewSlug(null);
  };

  const handleNewDraft = () => {
    setDraftId(`draft-${Date.now()}`);
    setDraftCreatedAt(new Date().toISOString());
    setDraftName('Singkong Keju - LCQ Prep');
    setSets([createEmptySet(0, banCount)]);
    setActiveSetIdx(0);
    setHistory([]);
    setManualSlot(null);
    setOpenSetupKey(null);
    setMobileEditSlot(null);
    setPreviewSlug(null);
    onNotify('Draft baru dimulai.');
  };

  const handleSwapSides = () => {
    setHistory((h) => [...h.slice(-25), { sets, myTeamSide, activeSetIdx }]);
    setMyTeamSide((prev) => (prev === 'left' ? 'right' : 'left'));
    setSets((prev) =>
      prev.map((s) => {
        const newSetups: Record<string, PickSetup> = {};
        for (const [k, v] of Object.entries(s.setups)) {
          if (k.startsWith('left-')) newSetups[k.replace('left-', 'right-')] = v;
          else if (k.startsWith('right-')) newSetups[k.replace('right-', 'left-')] = v;
        }
        return {
          ...s,
          leftBans: [...s.rightBans],
          rightBans: [...s.leftBans],
          leftPicks: [...s.rightPicks],
          rightPicks: [...s.leftPicks],
          setups: newSetups,
          finalScore: s.finalScore
            ? { left: s.finalScore.right, right: s.finalScore.left }
            : undefined,
        };
      })
    );
    setManualSlot(null);
    setMobileEditSlot(null);
  };

  const handleAddSet = () => {
    const nextIdx = sets.length;
    pushSets((prev) => [...prev, createEmptySet(nextIdx, banCount)]);
    setActiveSetIdx(nextIdx);
    setManualSlot(null);
    setOpenSetupKey(null);
    setPreviewSlug(null);
  };

  const handleDeleteSet = () => {
    if (sets.length <= 1) return;
    pushSets((prev) =>
      prev
        .filter((_, idx) => idx !== activeSetIdx)
        .map((s, idx) => ({ ...s, name: `Set ${idx + 1}` }))
    );
    setActiveSetIdx((i) => Math.max(0, Math.min(i - 1, sets.length - 2)));
    setManualSlot(null);
    setOpenSetupKey(null);
    setMobileEditSlot(null);
  };

  const handleLoadSavedDraft = (d: SavedDraft) => {
    const resolvedSide: TeamSide = d.myTeamSide ?? (d.leftRivalId ? 'right' : 'left');
    const resolvedOpponentId = resolvedSide === 'left' ? d.rightRivalId || '' : d.leftRivalId || '';
    setDraftId(d.id);
    setDraftCreatedAt(d.createdAt || new Date().toISOString());
    setDraftName(d.draftName);
    setMode(d.mode);
    setBanCount(d.banCount);
    setMyTeamSide(resolvedSide);
    setOpponentRivalId(resolvedOpponentId);
    setSets(d.sets.length > 0 ? d.sets : [createEmptySet(0, d.banCount)]);
    setActiveSetIdx(0);
    setHistory([]);
    setManualSlot(null);
    setOpenSetupKey(null);
    setMobileEditSlot(null);
    setPreviewSlug(null);
    setShowHistoryModal(false);
    onNotify(`Draft "${d.draftName}" dimuat.`);
  };

  const handleSaveCurrentDraft = () => {
    const linkedRivalId = rightRivalId || leftRivalId || undefined;
    const payload: SavedDraft = {
      id: draftId,
      draftName: draftName.trim() || 'Simulasi Draft',
      mode,
      banCount,
      myTeamSide,
      leftTeamName,
      rightTeamName,
      leftRivalId: leftRivalId || undefined,
      rightRivalId: rightRivalId || undefined,
      linkedRivalId,
      sets,
      createdAt: draftCreatedAt,
      updatedAt: new Date().toISOString(),
    };
    onSaveDraft(payload);
    onNotify(`Draft "${payload.draftName}" tersimpan.`);
  };

  const handleCopyDiscord = async () => {
    const text = formatDraftForDiscord({
      draftName,
      setName: activeSet.name,
      leftTeamName,
      rightTeamName,
      leftBans: activeSet.leftBans,
      rightBans: activeSet.rightBans,
      leftPicks: activeSet.leftPicks,
      rightPicks: activeSet.rightPicks,
      leftAnalysis,
      rightAnalysis,
      setups: activeSet.setups,
      mode,
      setResult: activeSet.result,
      finalScore: activeSet.finalScore,
      setNote: activeSet.setNote,
    });
    const ok = await safeCopyText(text);
    onNotify(ok ? 'Ringkasan draft disalin ke clipboard.' : 'Gagal menyalin ke clipboard.');
  };

  const handleDownloadPng = async () => {
    const targetNode = exportCardRef.current || boardRef.current;
    if (!targetNode) return;
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(targetNode, {
        backgroundColor: '#090b0f',
        pixelRatio: 2,
        skipFonts: true,
      });
      const a = document.createElement('a');
      a.download = `${draftName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${activeSet.name.toLowerCase().replace(/\s+/g, '')}.png`;
      a.href = dataUrl;
      a.click();
      onNotify('Gambar draft turnamen berhasil diunduh.');
    } catch {
      onNotify('Gagal export PNG. Gunakan tombol Salin.');
    }
  };

  const oppPickCount = (myTeamSide === 'left' ? rightAnalysis : leftAnalysis).pokemon.length;

  return (
    <div className="max-w-[1520px] mx-auto px-3 sm:px-4 py-2">
      <h1 className="sr-only">Simulasi Draft LCQ Singkong Keju</h1>

      <DraftToolbar
        draftName={draftName}
        onDraftNameChange={setDraftName}
        mode={mode}
        onModeChange={setMode}
        sets={sets}
        activeSetIdx={activeSetIdx}
        activeSetName={activeSet.name}
        onSelectSet={(idx) => {
          setActiveSetIdx(idx);
          setManualSlot(null);
          setPreviewSlug(null);
        }}
        onAddSet={handleAddSet}
        onDeleteSet={handleDeleteSet}
        historyLength={history.length}
        isDraftDirty={isDraftDirty}
        savedDraftsCount={savedDrafts.length}
        showMobileActions={showMobileActions}
        onToggleMobileActions={() => setShowMobileActions((v) => !v)}
        onCloseMobileActions={() => setShowMobileActions(false)}
        onSwapSides={handleSwapSides}
        onUndo={handleUndo}
        onResetSet={handleResetSet}
        onNewDraft={handleNewDraft}
        onSaveDraft={handleSaveCurrentDraft}
        onOpenHistory={() => setShowHistoryModal(true)}
        onDownloadPng={() => void handleDownloadPng()}
      />

      <MobileDraftStrip
        myTeam={myTeam}
        myTeamSide={myTeamSide}
        leftTeamName={leftTeamName}
        rightTeamName={rightTeamName}
        leftRivalId={leftRivalId}
        rightRivalId={rightRivalId}
        rivalTeams={rivalTeams}
        opponentRivalId={opponentRivalId}
        onOpponentRivalChange={setOpponentRivalId}
        banCount={banCount}
        activeSet={activeSet}
        leftAnalysis={leftAnalysis}
        rightAnalysis={rightAnalysis}
        leftAssignedRoutes={leftAssignedRoutes}
        rightAssignedRoutes={rightAssignedRoutes}
        manualSlot={manualSlot}
        nextTurn={nextTurn}
        activeTurnBatch={activeTurnBatch}
        collapsed={mobileStripCollapsed}
        onToggleCollapsed={() => setMobileStripCollapsed((v) => !v)}
        onSelectManualSlot={setManualSlot}
        onOpenMobileEdit={setMobileEditSlot}
        onOpenDrawer={setDrawerRivalId}
        onScrollToAnalysis={() =>
          analysisSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      />

      <div
        ref={boardRef}
        className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)_290px] xl:grid-cols-[310px_minmax(0,1fr)_310px] gap-4 items-stretch"
      >
        <DraftTeamColumn
          side="left"
          myTeamSide={myTeamSide}
          myTeam={myTeam}
          teamName={leftTeamName}
          rivalId={leftRivalId}
          rivalTeams={rivalTeams}
          opponentRivalId={opponentRivalId}
          onOpponentRivalChange={setOpponentRivalId}
          banCount={banCount}
          bans={activeSet.leftBans}
          picks={activeSet.leftPicks}
          setups={activeSet.setups}
          analysis={leftAnalysis}
          assignedRouteMap={leftAssignedRoutes}
          topWinCon={leftTopWinCon}
          manualSlot={manualSlot}
          nextTurn={nextTurn}
          activeTurnBatch={activeTurnBatch}
          openSetupKey={openSetupKey}
          onToggleSetupKey={setOpenSetupKey}
          onSelectSlot={setManualSlot}
          onClearSlot={handleClearSlot}
          onUpdateSetup={handleUpdateSetup}
          onCycleHeroRoute={handleCycleHeroRoute}
          onOpenDrawer={setDrawerRivalId}
        />

        <div className="flex flex-col gap-3 min-h-0 min-w-0">
          <LiveDraftHelper
            showHelper={showHelper}
            onToggleShowHelper={() => setShowHelper((v) => !v)}
            helperMode={helperMode}
            onSetHelperMode={setHelperMode}
            helperSide={helperSide}
            onSetHelperSide={setHelperSide}
            leftTeamName={leftTeamName}
            rightTeamName={rightTeamName}
            showEnemyPredictions={showEnemyPredictions}
            onToggleEnemyPredictions={() => setShowEnemyPredictions((v) => !v)}
            enemyPredictions={enemyPredictions}
            opponentTeam={opponentTeam}
            opponentPickCount={oppPickCount}
            helperPhaseInfo={helperPhaseInfo}
            pickAdviceText={pickAdviceText}
            helperActiveTeamTag={helperActiveTeamNotes?.tag || myTeam.tag}
            helperRecs={helperRecs}
            banStrategy={banStrategy}
            banHelperRecs={banHelperRecs}
            activePreviewSlug={activePreviewSlug}
            onTogglePreviewSlug={setPreviewSlug}
            previewComparison={previewComparison}
            doublePickPair={doublePickPair}
            fearlessScarcity={fearlessScarcity}
            activeSetIdx={activeSetIdx}
            onSelectPokemon={handleSelectPokemon}
          />

          <PokemonRosterGrid
            roleFilter={roleFilter}
            onRoleFilterChange={setRoleFilter}
            damageFilter={damageFilter}
            onDamageFilterChange={setDamageFilter}
            rangeFilter={rangeFilter}
            onRangeFilterChange={setRangeFilter}
            filteredPokemon={filteredPokemon}
            takenInSet={takenInSet}
            fearlessLocked={fearlessLocked}
            activePickConflicts={activePickConflicts}
            rivalHighlights={rivalHighlights}
            myTeamPoolSlugs={myTeamPoolSlugs}
            myTeamTag={myTeam.tag}
            onSelectPokemon={handleSelectPokemon}
          />
        </div>

        <DraftTeamColumn
          side="right"
          myTeamSide={myTeamSide}
          myTeam={myTeam}
          teamName={rightTeamName}
          rivalId={rightRivalId}
          rivalTeams={rivalTeams}
          opponentRivalId={opponentRivalId}
          onOpponentRivalChange={setOpponentRivalId}
          banCount={banCount}
          bans={activeSet.rightBans}
          picks={activeSet.rightPicks}
          setups={activeSet.setups}
          analysis={rightAnalysis}
          assignedRouteMap={rightAssignedRoutes}
          topWinCon={rightTopWinCon}
          manualSlot={manualSlot}
          nextTurn={nextTurn}
          activeTurnBatch={activeTurnBatch}
          openSetupKey={openSetupKey}
          onToggleSetupKey={setOpenSetupKey}
          onSelectSlot={setManualSlot}
          onClearSlot={handleClearSlot}
          onUpdateSetup={handleUpdateSetup}
          onCycleHeroRoute={handleCycleHeroRoute}
          onOpenDrawer={setDrawerRivalId}
        />
      </div>

      <div ref={analysisSectionRef} className="scroll-mt-16">
        <DraftAnalysisPanel
          leftTeamName={leftTeamName}
          rightTeamName={rightTeamName}
          leftAnalysis={leftAnalysis}
          rightAnalysis={rightAnalysis}
          leftSetupsBySlug={leftSetupsBySlug}
          rightSetupsBySlug={rightSetupsBySlug}
          pokemonOverrides={pokemonOverrides}
          isComplete={isDraftComplete}
          onCopySummary={handleCopyDiscord}
          onCycleHeroRoute={handleCycleHeroRoute}
        />
      </div>

      <DraftExportCard
        exportCardRef={exportCardRef}
        draftName={draftName}
        activeSet={activeSet}
        mode={mode}
        leftTeamName={leftTeamName}
        rightTeamName={rightTeamName}
        leftAnalysis={leftAnalysis}
        rightAnalysis={rightAnalysis}
        leftAssignedRoutes={leftAssignedRoutes}
        rightAssignedRoutes={rightAssignedRoutes}
        pokemonOverrides={pokemonOverrides}
      />

      {mobileEditSlot && (
        <MobileSlotSheet
          slot={mobileEditSlot}
          activeSet={activeSet}
          leftTeamName={leftTeamName}
          rightTeamName={rightTeamName}
          onClose={() => setMobileEditSlot(null)}
          onUpdateSetup={handleUpdateSetup}
          onReplaceSlot={setManualSlot}
          onClearSlot={handleClearSlot}
        />
      )}

      {showHistoryModal && (
        <SavedDraftsModal
          savedDrafts={savedDrafts}
          onLoadDraft={handleLoadSavedDraft}
          onDeleteDraft={onDeleteDraft}
          onClose={() => setShowHistoryModal(false)}
        />
      )}

      <RivalQuickDrawer
        team={drawerTeam}
        draftContext={drawerDraftContext}
        onClose={() => setDrawerRivalId(null)}
      />
    </div>
  );
}
