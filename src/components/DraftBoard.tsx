import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Ban,
  BookOpen,
  Check,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  Lightbulb,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { BATTLE_ITEMS, HELD_ITEMS } from '../data/items';
import { POKEMON_BY_SLUG, POKEMON_LIST, ROLE_META } from '../data/pokemonCatalog';
import { getConflictingSpeciesSlugs } from '../data/synergies';
import type { BanCount, DraftMode, DraftSet, PickSetup, SavedDraft, TeamSide } from '../types/draft';
import type {
  AttackRange,
  DamageType,
  PokemonOverridesMap,
  PokemonRole,
  RouteName,
} from '../types/pokemon';
import type { RivalTeam } from '../types/rival';
import { TIER_META, type CustomTierList } from '../types/tierlist';
import {
  analyzeTeam,
  computeWinConditions,
  getBanHelperRecommendations,
  getBanStrategyGuidance,
  getDraftHelperRecommendations,
  getDraftPickPhaseInfo,
} from '../utils/analyzer';
import {
  createEmptySet,
  getActiveDraftTurnBatch,
  getFearlessLockedSlugs,
  getNextDraftTurn,
  getTakenInSet,
} from '../utils/draftOrder';
import {
  formatDraftForDiscord,
  loadActiveDraft,
  safeCopyText,
  saveActiveDraft,
} from '../utils/storage';
import { RoleIcon } from './BrandAssets';
import { DraftAnalysisPanel } from './DraftAnalysisPanel';
import { PokemonAvatar } from './PokemonAvatar';

interface DraftBoardProps {
  myTeam: RivalTeam;
  rivalTeams: RivalTeam[];
  tierList: CustomTierList;
  pokemonOverrides: PokemonOverridesMap;
  savedDrafts: SavedDraft[];
  onSaveDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onOpenRivalDrawer: (rivalId: string) => void;
  onNotify: (msg: string) => void;
}

interface DraftSnapshot {
  sets: DraftSet[];
  myTeamSide: TeamSide;
  activeSetIdx: number;
}

const ROLES: (PokemonRole | 'All')[] = [
  'All',
  'Attacker',
  'All-Rounder',
  'Speedster',
  'Defender',
  'Supporter',
];

export function DraftBoard({
  myTeam,
  rivalTeams,
  tierList,
  pokemonOverrides,
  savedDrafts,
  onSaveDraft,
  onDeleteDraft,
  onOpenRivalDrawer,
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
  const [manualSlot, setManualSlot] = useState<{
    phase: 'ban' | 'pick';
    side: TeamSide;
    index: number;
  } | null>(null);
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
  const [helperRoute, setHelperRoute] = useState<RouteName | 'All'>('All');

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [mobileEditSlot, setMobileEditSlot] = useState<{
    phase: 'ban' | 'pick';
    side: TeamSide;
    index: number;
  } | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const exportCardRef = useRef<HTMLDivElement>(null);
  const analysisSectionRef = useRef<HTMLDivElement>(null);

  // Auto-persist working draft so switching tabs never wipes unsaved progress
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
  }, [draftId, draftName, mode, banCount, myTeamSide, opponentRivalId, sets, activeSetIdx, draftCreatedAt]);

  // Escape key closes History Modal or Mobile Edit Sheet
  useEffect(() => {
    if (!showHistoryModal && !mobileEditSlot) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowHistoryModal(false);
        setMobileEditSlot(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHistoryModal, mobileEditSlot]);

  const activeSet = sets[activeSetIdx] || sets[0];
  const nextTurn = useMemo(() => getNextDraftTurn(activeSet, banCount), [activeSet, banCount]);
  const activeTurnBatch = useMemo(
    () => getActiveDraftTurnBatch(activeSet, banCount),
    [activeSet, banCount]
  );
  const isDraftComplete = nextTurn === null;

  // Automatically derive Live Draft Helper tab (Ban/Pick) & active side from current turn (zero useEffect ping-pong!)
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

  const setHelperMode = (nextMode: 'pick' | 'ban') =>
    setHelperOverride((prev) => ({
      turnKey: currentTurnKey,
      side: prev?.turnKey === currentTurnKey ? prev.side : undefined,
      mode: nextMode,
    }));
  const setHelperSide = (nextSide: TeamSide) =>
    setHelperOverride((prev) => ({
      turnKey: currentTurnKey,
      mode: prev?.turnKey === currentTurnKey ? prev.mode : undefined,
      side: nextSide,
    }));

  const takenInSet = useMemo(() => getTakenInSet(activeSet), [activeSet]);
  const fearlessLocked = useMemo(
    () => (mode === 'fearless' ? getFearlessLockedSlugs(sets, activeSetIdx) : new Set<string>()),
    [mode, sets, activeSetIdx]
  );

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

    // If rival is on Right (Oren), we are First Pick (Ungu) -> highlight firstPickBans
    if (rightRivalId) applyTeam(rightRivalId, 'first');
    // If rival is on Left (Ungu), we are Second Pick (Oren) -> highlight secondPickBans
    if (leftRivalId) applyTeam(leftRivalId, 'second');

    return { mustBan, priority };
  }, [leftRivalId, rightRivalId, rivalTeams]);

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

  const unavailableInSetAndFearless = useMemo(
    () => new Set([...takenInSet, ...fearlessLocked]),
    [takenInSet, fearlessLocked]
  );

  const helperRecs = useMemo(() => {
    const ally = helperSide === 'left' ? activeSet.leftPicks : activeSet.rightPicks;
    const enemy = helperSide === 'left' ? activeSet.rightPicks : activeSet.leftPicks;
    return getDraftHelperRecommendations(
      ally,
      enemy,
      unavailableInSetAndFearless,
      roleFilter,
      helperRoute,
      6,
      {
        myTeam: helperActiveTeamNotes,
        enemyRival: helperEnemyTeamNotes,
        ourSide: helperSide,
        tierList,
        pokemonOverrides,
        allySetupsBySlug: helperSide === 'left' ? leftSetupsBySlug : rightSetupsBySlug,
        enemySetupsBySlug: helperSide === 'left' ? rightSetupsBySlug : leftSetupsBySlug,
      }
    );
  }, [
    unavailableInSetAndFearless,
    helperSide,
    activeSet,
    roleFilter,
    helperRoute,
    helperActiveTeamNotes,
    helperEnemyTeamNotes,
    tierList,
    pokemonOverrides,
    leftSetupsBySlug,
    rightSetupsBySlug,
  ]);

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
    if (targetAnalysis.pokemon.length >= 4) {
      if (targetAnalysis.missingElements.length > 0) {
        const topGaps = targetAnalysis.missingElements.slice(0, 2).join(' & ');
        return `Last Pick ${teamLabel}: fokus balance & tutup kekurangan (${topGaps}) serta aman dari hard counter lawan.`;
      }
      return `Last Pick ${teamLabel}: komposisi sudah seimbang — pilih hero aman dari counter lawan yang memperkuat sinergi tim.`;
    }
    if (targetAnalysis.missingElements.length > 0) {
      const topGaps = targetAnalysis.missingElements.slice(0, 2).join(' & ');
      return `Fokus tutup kekurangan ${teamLabel}: ${topGaps} — sambil manfaatkan sinergi kombo & ${poolLabel}.`;
    }
    return `Komposisi ${teamLabel} sudah seimbang — prioritaskan sinergi kombo aktif, counter lawan, & ${poolLabel}.`;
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
    return getBanHelperRecommendations(
      helperEnemyTeamNotes,
      helperSide,
      unavailableInSetAndFearless,
      6,
      tierList,
      remainingOurBans,
      helperRoute,
      pokemonOverrides,
      helperTeamLabel
    );
  }, [
    helperEnemyTeamNotes,
    helperSide,
    unavailableInSetAndFearless,
    tierList,
    remainingOurBans,
    helperRoute,
    pokemonOverrides,
    helperTeamLabel,
  ]);

  const pushSets = (updater: (prev: DraftSet[]) => DraftSet[]) => {
    setHistory((h) => [...h.slice(-25), { sets, myTeamSide, activeSetIdx }]);
    setSets(updater);
  };

  const handleSelectPokemon = (slug: string) => {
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

    // Species / Mega mutual-exclusion guard within the same set
    const conflicts = getConflictingSpeciesSlugs(slug);
    const activePickSlugs = [...activeSet.leftPicks, ...activeSet.rightPicks].filter(
      (s): s is string => Boolean(s)
    );
    if (target.phase === 'pick') {
      const hit = conflicts.find((c) => activePickSlugs.includes(c));
      if (hit) {
        onNotify(
          `${POKEMON_BY_SLUG[slug]?.displayName || slug} tidak bisa dipakai bersamaan dengan ${POKEMON_BY_SLUG[hit]?.displayName || hit} dalam 1 set.`
        );
        return;
      }
      if (mode === 'fearless' && activeSetIdx < sets.length - 1) {
        const usedInLaterSet = sets.slice(activeSetIdx + 1).some((later) =>
          [...later.leftPicks, ...later.rightPicks].includes(slug)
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
  };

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
        backgroundColor: '#0c0e12',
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

  const renderTeamColumn = (side: TeamSide) => {
    const isLeft = side === 'left';
    const isMySide = side === myTeamSide;
    const teamName = isLeft ? leftTeamName : rightTeamName;
    const rivalId = isLeft ? leftRivalId : rightRivalId;
    const bans = isLeft ? activeSet.leftBans : activeSet.rightBans;
    const picks = isLeft ? activeSet.leftPicks : activeSet.rightPicks;
    const analysis = isLeft ? leftAnalysis : rightAnalysis;

    const topBar = isLeft ? 'bg-purple-500' : 'bg-orange-500';
    const labelColor = isLeft ? 'text-purple-400' : 'text-orange-400';
    const activeBorder = isLeft
      ? 'border-purple-400 bg-purple-500/20'
      : 'border-orange-400 bg-orange-500/20';

    return (
      <div className="hidden lg:flex rounded-xl border border-[#232836] bg-[#13161d] overflow-hidden flex-col">
        <div className={`h-1 w-full ${topBar}`} />
        <div className="p-2.5 flex flex-col gap-2">
          {/* Header: Fixed Singkong Keju vs Dropdown Tim LCQ (no manual text input) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${labelColor}`}>
                {isLeft ? 'Tim Ungu · First Pick' : 'Tim Oren · Second Pick'}
              </span>
              {isMySide ? (
                <button
                  type="button"
                  onClick={() => onOpenRivalDrawer(myTeam.id)}
                  className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-purple-600/25 text-purple-200 hover:bg-purple-600/35 border border-purple-500/40 cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" /> Notes Tim
                </button>
              ) : (
                rivalId && (
                  <button
                    type="button"
                    onClick={() => onOpenRivalDrawer(rivalId)}
                    className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-[#1a1f2b] text-slate-200 hover:bg-[#232938] border border-[#2a3142] cursor-pointer"
                  >
                    <BookOpen className="w-3 h-3" /> Notes
                  </button>
                )
              )}
            </div>

            {isMySide ? (
              <div className="h-8 px-2.5 rounded-md bg-[#0c0e12] border border-purple-500/40 flex items-center justify-between gap-2">
                <span className="text-xs font-display font-bold text-white truncate">
                  {teamName}
                </span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-600/30 text-purple-200 font-semibold shrink-0">
                  {myTeam.tag}
                </span>
              </div>
            ) : (
              <select
                value={opponentRivalId}
                onChange={(e) => setOpponentRivalId(e.target.value)}
                className="w-full h-8 px-2.5 rounded-md bg-[#0c0e12] border border-[#262c3a] text-xs font-display font-bold text-white focus:outline-none focus:border-slate-500"
              >
                <option value="">{isLeft ? 'Tim Ungu (Pilih Tim LCQ...)' : 'Tim Oren (Pilih Tim LCQ...)'}</option>
                {rivalTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.tag}] {t.name}
                  </option>
                ))}
              </select>
            )}

            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="px-1.5 py-0.5 rounded bg-[#0c0e12] border border-[#232836] text-slate-300">
                M:{analysis.meleeCount} R:{analysis.rangedCount}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#0c0e12] border border-[#232836] text-slate-300">
                Phys:{analysis.physicalCount} Sp:{analysis.specialCount}
              </span>
              {analysis.pokemon.length >= 2 &&
                (analysis.traits.find((t) => t.key === 'Frontline durability')?.count || 0) === 0 && (
                <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                  <AlertCircle className="w-3 h-3" /> No Frontline
                </span>
              )}
            </div>
          </div>

          {/* Bans */}
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
              <Ban className="w-3 h-3 text-slate-400" /> Bans ({bans.filter(Boolean).length}/{banCount})
            </div>
            <div className={`grid gap-1.5 ${banCount === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {bans.map((slug, idx) => {
                const isTargeted =
                  (manualSlot?.phase === 'ban' &&
                    manualSlot.side === side &&
                    manualSlot.index === idx) ||
                  (!manualSlot &&
                    nextTurn?.phase === 'ban' &&
                    nextTurn.side === side &&
                    nextTurn.index === idx);
                const p = slug ? POKEMON_BY_SLUG[slug] : null;
                return (
                  <div
                    key={idx}
                    onClick={() => setManualSlot({ phase: 'ban', side, index: idx })}
                    className={`relative h-14 rounded-lg border flex flex-col items-center justify-center p-1 cursor-pointer transition ${
                      isTargeted
                        ? activeBorder
                        : 'border-[#232836] bg-[#0c0e12] hover:border-slate-600'
                    }`}
                  >
                    {p ? (
                      <>
                        <PokemonAvatar slug={p.slug} size="sm" className="grayscale opacity-75" />
                        <span className="text-[10px] text-slate-300 truncate max-w-full mt-0.5">
                          {p.displayName}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearSlot('ban', side, idx);
                          }}
                          className="absolute top-1 right-1 p-0.5 rounded bg-[#0c0e12]/90 text-slate-400 hover:text-red-400 cursor-pointer"
                          title="Hapus ban"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <span className="text-[10px] text-slate-500">Ban {idx + 1}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Picks */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Check className="w-3 h-3 text-slate-400" /> Picks ({picks.filter(Boolean).length}/5)
            </div>
            {picks.map((slug, idx) => {
              const isTargeted =
                (manualSlot?.phase === 'pick' &&
                  manualSlot.side === side &&
                  manualSlot.index === idx) ||
                (!manualSlot &&
                  activeTurnBatch.some(
                    (t) => t.phase === 'pick' && t.side === side && t.index === idx
                  ));
              const p = slug ? POKEMON_BY_SLUG[slug] : null;
              const setupKey = `${side}-${idx}`;
              const setup = activeSet.setups[setupKey];
              const isSetupOpen = openSetupKey === setupKey;

              return (
                <div key={idx} className="space-y-1.5">
                  <div
                    onClick={() => setManualSlot({ phase: 'pick', side, index: idx })}
                    className={`relative h-[78px] flex items-center gap-2.5 px-2.5 rounded-lg border cursor-pointer transition ${
                      isTargeted
                        ? activeBorder
                        : 'border-[#232836] bg-[#0c0e12] hover:border-slate-600'
                    }`}
                  >
                    {p ? (
                      <div className="w-full flex items-center gap-2.5">
                        <PokemonAvatar slug={p.slug} size="lg" />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold text-white truncate">
                                {p.displayName}
                              </span>
                              <RoleIcon role={p.role} className="w-3.5 h-3.5 shrink-0" />
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenSetupKey(isSetupOpen ? null : setupKey);
                                }}
                                className={`p-1 rounded-md border cursor-pointer ${
                                  isSetupOpen
                                    ? 'bg-[#232938] border-slate-500 text-white'
                                    : 'bg-[#13161d] border-[#262c3a] text-slate-400 hover:text-white'
                                }`}
                                title="Atur Held & Battle Items"
                              >
                                <Settings className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleClearSlot('pick', side, idx);
                                }}
                                className="p-1 rounded-md bg-[#13161d] border border-[#262c3a] text-slate-400 hover:text-red-400 cursor-pointer"
                                title="Hapus pick"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {/* Inline Skill (Move 1 & Move 2) Dropdowns BESIDE the Hero Avatar */}
                          <div
                            className="grid grid-cols-2 gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              value={setup?.move1 || ''}
                              onChange={(e) => handleUpdateSetup(setupKey, { move1: e.target.value })}
                              className="w-full px-1.5 py-1 rounded bg-[#13161d] border border-[#262c3a] text-[10px] text-slate-200 focus:outline-none focus:border-slate-500"
                              title="Pilih Skill 1"
                            >
                              <option value="">Skill 1...</option>
                              {p.moves.slot1.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                            <select
                              value={setup?.move2 || ''}
                              onChange={(e) => handleUpdateSetup(setupKey, { move2: e.target.value })}
                              className="w-full px-1.5 py-1 rounded bg-[#13161d] border border-[#262c3a] text-[10px] text-slate-200 focus:outline-none focus:border-slate-500"
                              title="Pilih Skill 2"
                            >
                              <option value="">Skill 2...</option>
                              {p.moves.slot2.map((m) => (
                                <option key={m} value={m}>
                                  {m}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full flex items-center justify-between px-2 text-xs text-slate-500">
                        <span>Pick {idx + 1}</span>
                        {isTargeted && (
                          <span className={`text-[10px] font-semibold ${labelColor}`}>
                            Giliran Pilih
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {p && isSetupOpen && (
                    <div className="p-2.5 rounded-lg bg-[#0c0e12] border border-[#2d3548] space-y-2 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-0.5">Move 1</label>
                          <select
                            value={setup?.move1 || ''}
                            onChange={(e) => handleUpdateSetup(setupKey, { move1: e.target.value })}
                            className="w-full px-2 py-1 rounded bg-[#13161d] border border-[#262c3a] text-slate-200 text-[11px]"
                          >
                            <option value="">Move 1</option>
                            {p.moves.slot1.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-0.5">Move 2</label>
                          <select
                            value={setup?.move2 || ''}
                            onChange={(e) => handleUpdateSetup(setupKey, { move2: e.target.value })}
                            className="w-full px-2 py-1 rounded bg-[#13161d] border border-[#262c3a] text-slate-200 text-[11px]"
                          >
                            <option value="">Move 2</option>
                            {p.moves.slot2.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Held Items</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[0, 1, 2].map((itemIdx) => (
                            <select
                              key={itemIdx}
                              value={setup?.heldItems[itemIdx] || ''}
                              onChange={(e) => {
                                const nextItems: [string, string, string] = [
                                  setup?.heldItems[0] || '',
                                  setup?.heldItems[1] || '',
                                  setup?.heldItems[2] || '',
                                ];
                                nextItems[itemIdx] = e.target.value;
                                handleUpdateSetup(setupKey, { heldItems: nextItems });
                              }}
                              className="w-full px-1.5 py-1 rounded bg-[#13161d] border border-[#262c3a] text-slate-200 text-[10px]"
                            >
                              <option value="">Item {itemIdx + 1}</option>
                              {HELD_ITEMS.map((it) => (
                                <option key={it} value={it}>
                                  {it}
                                </option>
                              ))}
                            </select>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400 block mb-0.5">Battle Item</label>
                        <select
                          value={setup?.battleItem || ''}
                          onChange={(e) => handleUpdateSetup(setupKey, { battleItem: e.target.value })}
                          className="w-full px-2 py-1 rounded bg-[#13161d] border border-[#262c3a] text-slate-200 text-[11px]"
                        >
                          <option value="">Battle Item</option>
                          {BATTLE_ITEMS.map((bi) => (
                            <option key={bi} value={bi}>
                              {bi}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderMobileDualStrip = () => {
    const renderMiniSide = (side: TeamSide) => {
      const isLeft = side === 'left';
      const isMySide = side === myTeamSide;
      const teamName = isLeft ? leftTeamName : rightTeamName;
      const rivalId = isLeft ? leftRivalId : rightRivalId;
      const bans = isLeft ? activeSet.leftBans : activeSet.rightBans;
      const picks = isLeft ? activeSet.leftPicks : activeSet.rightPicks;
      const activeRing = isLeft
        ? 'border-purple-400 bg-purple-500/20 ring-1 ring-purple-400/60'
        : 'border-orange-400 bg-orange-500/20 ring-1 ring-orange-400/60';

      return (
        <div
          className={`p-2 rounded-lg bg-[#0c0e12] border-t-2 border-x border-b border-x-[#232836] border-b-[#232836] space-y-1.5 min-w-0 ${
            isLeft ? 'border-t-purple-500' : 'border-t-orange-500'
          }`}
        >
          <div className="flex items-center justify-between gap-1 min-w-0">
            {isMySide ? (
              <>
                <span className="text-[11px] font-display font-bold text-white truncate">
                  {teamName}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenRivalDrawer(myTeam.id)}
                  className="p-1 rounded bg-purple-600/25 text-purple-200 border border-purple-500/40 shrink-0 cursor-pointer"
                  title="Lihat Notes Singkong Keju"
                >
                  <BookOpen className="w-3 h-3" />
                </button>
              </>
            ) : (
              <>
                <select
                  value={opponentRivalId}
                  onChange={(e) => setOpponentRivalId(e.target.value)}
                  className="w-full h-6 px-1 rounded bg-[#13161d] border border-[#2a3142] text-[10px] font-semibold text-white truncate focus:outline-none min-w-0"
                >
                  <option value="">{isLeft ? 'Tim Ungu...' : 'Tim Oren...'}</option>
                  {rivalTeams.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.tag}] {t.name}
                    </option>
                  ))}
                </select>
                {rivalId && (
                  <button
                    type="button"
                    onClick={() => onOpenRivalDrawer(rivalId)}
                    className="p-1 rounded bg-[#1a1f2b] text-slate-200 border border-[#2a3142] shrink-0 cursor-pointer"
                    title="Lihat Notes Tim Lawan"
                  >
                    <BookOpen className="w-3 h-3" />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Mini Bans (dynamic 2/3 cols, tap opens confirm sheet) */}
          <div className={`grid gap-1 ${banCount === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
            {bans.map((slug, idx) => {
              const isTargeted =
                manualSlot?.phase === 'ban' &&
                manualSlot.side === side &&
                manualSlot.index === idx;
              const isAuto =
                !manualSlot &&
                activeTurnBatch.some(
                  (t) => t.phase === 'ban' && t.side === side && t.index === idx
                );
              return (
                <button
                  key={`m-ban-${side}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (slug) setMobileEditSlot({ phase: 'ban', side, index: idx });
                    else setManualSlot({ phase: 'ban', side, index: idx });
                  }}
                  className={`h-8 rounded border flex items-center justify-center relative overflow-hidden cursor-pointer ${
                    isTargeted || isAuto
                      ? activeRing
                      : slug
                      ? 'border-[#2c3345] bg-[#13161d]'
                      : 'border-[#1d2230] bg-[#101319]'
                  }`}
                >
                  {slug ? (
                    <PokemonAvatar slug={slug} size="xs" className="opacity-75 grayscale-[30%]" />
                  ) : (
                    <span className="text-[8px] text-slate-600 font-semibold">B{idx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* 5 Mini Picks */}
          <div className="grid grid-cols-5 gap-1">
            {picks.map((slug, idx) => {
              const isTargeted =
                manualSlot?.phase === 'pick' &&
                manualSlot.side === side &&
                manualSlot.index === idx;
              const isAuto =
                !manualSlot &&
                activeTurnBatch.some(
                  (t) => t.phase === 'pick' && t.side === side && t.index === idx
                );
              return (
                <button
                  key={`m-pick-${side}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (slug) setMobileEditSlot({ phase: 'pick', side, index: idx });
                    else setManualSlot({ phase: 'pick', side, index: idx });
                  }}
                  className={`aspect-square rounded border flex items-center justify-center relative overflow-hidden cursor-pointer ${
                    isTargeted || isAuto
                      ? activeRing
                      : slug
                      ? 'border-[#2c3345] bg-[#13161d]'
                      : 'border-[#1d2230] bg-[#101319]'
                  }`}
                >
                  {slug ? (
                    <PokemonAvatar slug={slug} size="xs" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[9px] text-slate-600 font-semibold">{idx + 1}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    };

    const currentTurnSide = manualSlot?.side ?? nextTurn?.side ?? null;
    const currentTurnPhase = manualSlot?.phase ?? nextTurn?.phase ?? null;
    const currentTurnIdx = manualSlot?.index ?? nextTurn?.index ?? 0;
    const turnTeamLabel = currentTurnSide === 'left' ? leftTeamName : rightTeamName;

    return (
      <div className="lg:hidden sticky top-12 z-30 -mx-3 px-3 py-2 bg-[#0c0e12]/96 backdrop-blur-md border-b border-[#232836] mb-2.5 space-y-1.5">
        <div className="grid grid-cols-2 gap-2">
          {renderMiniSide('left')}
          {renderMiniSide('right')}
        </div>
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span className="text-slate-300 truncate">
            {currentTurnSide && currentTurnPhase ? (
              <>
                Aktif:{' '}
                <strong className={currentTurnSide === 'left' ? 'text-purple-300' : 'text-orange-300'}>
                  {turnTeamLabel} {currentTurnPhase === 'ban' ? 'Ban' : 'Pick'} {currentTurnIdx + 1}
                </strong>
              </>
            ) : (
              <strong className="text-emerald-400">Draft Selesai (10/10)</strong>
            )}
          </span>
          <button
            type="button"
            onClick={() =>
              analysisSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
            className="px-2 py-0.5 rounded bg-[#1a1f2b] border border-[#2d3548] text-slate-200 font-semibold shrink-0 cursor-pointer"
          >
            Lihat Analisis ↓
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[1520px] mx-auto px-3 sm:px-4 py-2">
      {/* Single-Row Clean Toolbar (Desktop) / Compact Wrap Toolbar (Mobile) */}
      <div className="rounded-xl border border-[#232836] bg-[#13161d] px-2.5 sm:px-3 py-2 mb-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="Nama draft..."
              className="px-2.5 py-1.5 rounded-md bg-[#0c0e12] border border-[#262c3a] text-xs font-medium text-white w-36 sm:w-48 focus:outline-none focus:border-slate-500"
            />

            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as DraftMode)}
              className="px-2.5 py-1.5 rounded-md bg-[#0c0e12] border border-[#262c3a] text-xs text-slate-200"
            >
              <option value="fearless">All-Star (Fearless)</option>
              <option value="normal">Normal Draft</option>
            </select>

            <div className="h-4 w-px bg-[#232836] hidden sm:block" />

            <div className="flex flex-wrap items-center gap-1">
              {sets.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveSetIdx(idx);
                    setManualSlot(null);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    idx === activeSetIdx
                      ? 'bg-[#232938] text-white border border-slate-500'
                      : 'bg-[#0c0e12] text-slate-400 border border-[#232836] hover:text-white'
                  }`}
                >
                  {s.name}
                </button>
              ))}
              <button
                type="button"
                onClick={handleAddSet}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#0c0e12] hover:bg-[#1a1f2b] text-xs text-slate-300 border border-[#232836] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Set
              </button>
              {sets.length > 1 && (
                <button
                  type="button"
                  onClick={handleDeleteSet}
                  className="p-1 rounded-md bg-[#0c0e12] hover:bg-red-950/60 text-slate-400 hover:text-red-300 border border-[#232836] cursor-pointer"
                  title="Hapus set"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-0.5 sm:pb-0">
            <button
              type="button"
              onClick={handleSwapSides}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs text-slate-200 border border-[#2a3142] cursor-pointer shrink-0 transition"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> Tukar Sisi
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] disabled:opacity-40 text-xs text-slate-200 border border-[#2a3142] cursor-pointer shrink-0 transition"
            >
              <Undo2 className="w-3.5 h-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={handleResetSet}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-red-950/60 hover:text-red-300 text-xs text-slate-200 border border-[#2a3142] cursor-pointer shrink-0 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              type="button"
              onClick={handleNewDraft}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs text-slate-200 border border-[#2a3142] cursor-pointer shrink-0 transition"
              title="Mulai sesi draft baru tanpa menimpa riwayat tersimpan"
            >
              <FilePlus2 className="w-3.5 h-3.5" /> Baru
            </button>
            <button
              type="button"
              onClick={handleSaveCurrentDraft}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white cursor-pointer shrink-0 transition"
            >
              <Save className="w-3.5 h-3.5" /> Simpan
            </button>
            <button
              type="button"
              onClick={() => setShowHistoryModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs text-slate-200 border border-[#2a3142] cursor-pointer shrink-0 transition"
            >
              <FolderOpen className="w-3.5 h-3.5" /> Riwayat ({savedDrafts.length})
            </button>
            <button
              type="button"
              onClick={handleCopyDiscord}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs text-slate-200 border border-[#2a3142] cursor-pointer shrink-0 transition"
            >
              <Copy className="w-3.5 h-3.5" /> Salin
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs text-slate-200 border border-[#2a3142] cursor-pointer shrink-0 transition"
            >
              <Download className="w-3.5 h-3.5" /> PNG
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Dual-Team Draft Strip (Hidden on Desktop lg+) */}
      {renderMobileDualStrip()}

      {/* Main 3-Column Draft Board */}
      <div
        ref={boardRef}
        className="grid grid-cols-1 lg:grid-cols-[290px_1fr_290px] xl:grid-cols-[310px_1fr_310px] gap-4 items-stretch"
      >
        {renderTeamColumn('left')}

        {/* Center Column: Live Draft Helper ON TOP + 5-Column Pokédex Roster stretched to match side columns */}
        <div className="flex flex-col gap-3 min-h-0">
          {/* Smart Live Draft Helper (Notes Singkong Keju + Notes Tim LCQ + Tier List) */}
          <div className="rounded-xl border border-[#232836] bg-[#13161d] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowHelper((v) => !v)}
                className="flex items-center gap-2 text-xs font-display font-bold text-slate-100 cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                Live Draft Helper
                <span className="text-[11px] text-slate-500 font-normal">
                  {showHelper ? '(Sembunyikan)' : '(Tampilkan)'}
                </span>
              </button>

              {showHelper && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <div className="flex items-center rounded bg-[#0c0e12] border border-[#232836] p-0.5">
                    <button
                      type="button"
                      onClick={() => setHelperMode('pick')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                        helperMode === 'pick'
                          ? 'bg-[#232938] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Saran Pick
                    </button>
                    <button
                      type="button"
                      onClick={() => setHelperMode('ban')}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
                        helperMode === 'ban'
                          ? 'bg-red-600/80 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Saran Ban
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setHelperSide('left')}
                    className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                      helperSide === 'left'
                        ? 'bg-purple-600 text-white'
                        : 'bg-[#0c0e12] text-slate-400 border border-[#232836]'
                    }`}
                  >
                    {leftTeamName}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHelperSide('right')}
                    className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                      helperSide === 'right'
                        ? 'bg-orange-600 text-white'
                        : 'bg-[#0c0e12] text-slate-400 border border-[#232836]'
                    }`}
                  >
                    {rightTeamName}
                  </button>

                  <select
                    value={helperRoute}
                    onChange={(e) => setHelperRoute(e.target.value as RouteName | 'All')}
                    className="px-2 py-0.5 rounded bg-[#0c0e12] border border-[#232836] text-[11px] text-slate-300"
                  >
                    <option value="All">Semua Route</option>
                    <option value="Upper Route">Upper Route</option>
                    <option value="Jungle">Jungle</option>
                    <option value="Lower Route">Lower Route</option>
                  </select>
                </div>
              )}
            </div>

            {showHelper && helperMode === 'pick' && (
              <div className="mt-2.5 space-y-2">
                <div
                  className={`px-2.5 py-1.5 rounded-lg border text-xs ${
                    helperSide === 'left'
                      ? 'bg-purple-950/25 border-purple-500/35'
                      : 'bg-orange-950/25 border-orange-500/35'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-white text-[11px]">
                        Saran Pick — {helperSide === 'left' ? leftTeamName : rightTeamName}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-semibold text-slate-200">
                        {helperPhaseInfo.phaseLabel}
                      </span>
                    </div>
                    {helperPhaseInfo.openSlots.length > 0 && (
                      <span className="text-[9px] text-slate-300">
                        Slot: <strong className="text-slate-100">{helperPhaseInfo.openSlots.slice(0, 3).join(', ')}</strong>
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">{pickAdviceText}</div>
                </div>

                <div className="grid grid-cols-2 xl:grid-cols-3 gap-1.5">
                  {helperRecs.map((rec) => (
                    <button
                      key={rec.pokemon.slug}
                      type="button"
                      title={rec.reasons.join(' · ')}
                      onClick={() => handleSelectPokemon(rec.pokemon.slug)}
                      className="flex items-center gap-2 p-1.5 rounded-lg bg-[#0c0e12] border border-[#232836] hover:border-slate-500 text-left cursor-pointer"
                    >
                      <PokemonAvatar slug={rec.pokemon.slug} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-white truncate">
                            {rec.pokemon.displayName}
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-400">
                            +{rec.score}
                          </span>
                        </div>
                        {(rec.tags.length > 0 || rec.customTier) && (
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {rec.customTier && (
                              <span
                                className={`text-[9px] px-1 rounded font-bold ${TIER_META[rec.customTier].badgeBg}`}
                              >
                                {rec.customTier}
                              </span>
                            )}
                            {rec.tags.includes('hard-counter') && (
                              <span className="text-[9px] px-1 rounded bg-rose-500/25 text-rose-200 font-bold">
                                Hard Counter
                              </span>
                            )}
                            {rec.tags.includes('slot-fill') && rec.slotHint && (
                              <span className="text-[9px] px-1 rounded bg-cyan-500/20 text-cyan-300 font-semibold">
                                Slot {rec.slotHint}
                              </span>
                            )}
                            {rec.tags.includes('flex-3lane') && (
                              <span className="text-[9px] px-1 rounded bg-indigo-500/25 text-indigo-200 font-semibold">
                                Flex 3 Lane
                              </span>
                            )}
                            {rec.tags.includes('blind-safe') && !rec.tags.includes('flex-3lane') && (
                              <span className="text-[9px] px-1 rounded bg-sky-500/20 text-sky-300 font-semibold">
                                Blind Safe
                              </span>
                            )}
                            {rec.tags.includes('synergy') && (
                              <span className="text-[9px] px-1 rounded bg-teal-500/20 text-teal-300 font-semibold">
                                Sinergi
                              </span>
                            )}
                            {rec.tags.includes('my-pool') && (
                              <span className="text-[9px] px-1 rounded bg-purple-500/20 text-purple-300 font-semibold">
                                Pool {helperActiveTeamNotes?.tag || myTeam.tag}
                              </span>
                            )}
                            {rec.tags.includes('deny') && (
                              <span className="text-[9px] px-1 rounded bg-orange-500/20 text-orange-300 font-semibold">
                                Deny
                              </span>
                            )}
                            {rec.tags.includes('counter') && !rec.tags.includes('hard-counter') && (
                              <span className="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                                Counter
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showHelper && helperMode === 'ban' && (
              <div className="mt-2.5 space-y-2">
                <div
                  className={`px-2.5 py-1.5 rounded-lg border text-xs space-y-0.5 ${
                    banStrategy.mode === 'full-deny'
                      ? 'bg-rose-950/25 border-rose-500/40'
                      : banStrategy.mode === 'trade-splus'
                      ? 'bg-orange-950/25 border-orange-500/40'
                      : 'bg-[#0c0e12] border-[#232836]'
                  }`}
                >
                  <div className="font-bold text-white text-[11px]">{banStrategy.headline}</div>
                  <div className="text-[10px] text-slate-300">{banStrategy.detail}</div>
                </div>

                {banHelperRecs.length === 0 ? (
                  <p className="text-xs text-slate-400 py-1">
                    Belum ada rekomendasi Ban tersedia. Atur Target Ban di Notes Tim LCQ atau isi Tier S+/S di menu <strong>Tier List</strong>.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 xl:grid-cols-3 gap-1.5">
                    {banHelperRecs.map((rec) => (
                      <button
                        key={rec.pokemon.slug}
                        type="button"
                        title={rec.reasons.join(' · ')}
                        onClick={() => handleSelectPokemon(rec.pokemon.slug)}
                        className="flex items-center gap-2 p-1.5 rounded-lg bg-[#0c0e12] border border-red-500/30 hover:border-red-400 text-left cursor-pointer"
                      >
                        <PokemonAvatar slug={rec.pokemon.slug} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-white truncate">
                              {rec.pokemon.displayName}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {rec.customTier && (
                                <span
                                  className={`text-[9px] px-1 rounded font-bold ${TIER_META[rec.customTier].badgeBg}`}
                                >
                                  {rec.customTier}
                                </span>
                              )}
                              <span className="text-[10px] font-bold text-red-400">BAN</span>
                            </div>
                          </div>
                          <div className="text-[9px] text-slate-500 mt-0.5 truncate">
                            {rec.pokemon.routes.join(' / ')}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 5-Column Pokédex Roster — stretches to match Left & Right Pick columns */}
          <div className="rounded-xl border border-[#232836] bg-[#13161d] p-3 flex-1 flex flex-col min-h-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex flex-wrap items-center gap-1">
                {ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer border ${
                      roleFilter === r
                        ? 'bg-[#232938] border-slate-500 text-white'
                        : 'bg-[#0c0e12] border-[#232836] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {r !== 'All' && <RoleIcon role={r} className="w-3 h-3" />}
                    {r === 'All' ? 'Semua' : r}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  value={damageFilter}
                  onChange={(e) => setDamageFilter(e.target.value as DamageType | 'All')}
                  className="px-2 py-1 rounded-md bg-[#0c0e12] border border-[#262c3a] text-[11px] text-slate-300"
                >
                  <option value="All">Damage: Semua</option>
                  <option value="Physical">Physical</option>
                  <option value="Special">Special</option>
                </select>

                <select
                  value={rangeFilter}
                  onChange={(e) => setRangeFilter(e.target.value as AttackRange | 'All')}
                  className="px-2 py-1 rounded-md bg-[#0c0e12] border border-[#262c3a] text-[11px] text-slate-300"
                >
                  <option value="All">Jarak: Semua</option>
                  <option value="Melee">Melee</option>
                  <option value="Ranged">Ranged</option>
                </select>
              </div>
            </div>

            {/* Compact All-Star Fearless Lockout Strip (Set 2+) */}
            {fearlessLocked.size > 0 && (
              <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-amber-950/25 border border-amber-500/30 flex items-center gap-2 overflow-x-auto no-scrollbar">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
                  Terkunci Fearless ({fearlessLocked.size}):
                </span>
                <div className="flex items-center gap-1">
                  {Array.from(fearlessLocked).map((slug) => (
                    <PokemonAvatar key={`fl-${slug}`} slug={slug} size="xs" className="opacity-75" />
                  ))}
                </div>
              </div>
            )}

            {/* Responsive 4-col (Mobile) / Strictly 5-col (sm+/Desktop) Pokédex Grid */}
            <div className="relative flex-1 min-h-[280px]">
              <div className="lg:absolute lg:inset-0 grid grid-cols-4 sm:grid-cols-5 gap-1.5 sm:gap-2 overflow-y-auto pr-1 content-start max-h-[46vh] lg:max-h-none">
                {filteredPokemon.map((p) => {
                  const isTaken = takenInSet.has(p.slug);
                  const isFearless = fearlessLocked.has(p.slug);
                  const isMustBan = rivalHighlights.mustBan.has(p.slug);
                  const isPriority = rivalHighlights.priority.has(p.slug);
                  const disabled = isTaken || isFearless;

                  return (
                    <button
                      key={p.slug}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSelectPokemon(p.slug)}
                      className={`relative flex flex-col items-center p-2 rounded-lg border transition text-center ${
                        disabled
                          ? 'opacity-30 grayscale cursor-not-allowed border-[#1e2330] bg-[#0c0e12]'
                          : `cursor-pointer ${ROLE_META[p.role].tile}`
                      }`}
                    >
                      <span className="absolute top-1 left-1.5 text-[9px] font-mono text-slate-200/80">
                        #{String(p.pokedexNumber).padStart(3, '0')}
                      </span>
                      {isMustBan && !disabled && (
                        <span className="absolute top-1 right-1 px-1 rounded text-[8px] font-bold bg-red-600 text-white">
                          BAN
                        </span>
                      )}
                      {!isMustBan && isPriority && !disabled && (
                        <span className="absolute top-1 right-1 px-1 rounded text-[8px] font-bold bg-orange-500 text-slate-950">
                          PRIO
                        </span>
                      )}
                      <div className="mt-2.5">
                        <PokemonAvatar slug={p.slug} size="lg" />
                      </div>
                      <span className="mt-1.5 text-[11px] font-medium text-slate-200 leading-tight line-clamp-1">
                        {p.displayName}
                      </span>
                      {isFearless && !isTaken && (
                        <span className="text-[8px] text-amber-400 font-semibold">Fearless</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {renderTeamColumn('right')}
      </div>

      {/* Post-Draft Analysis Section */}
      <div ref={analysisSectionRef} className="scroll-mt-16">
        <DraftAnalysisPanel
          leftTeamName={leftTeamName}
          rightTeamName={rightTeamName}
          leftAnalysis={leftAnalysis}
          rightAnalysis={rightAnalysis}
          pokemonOverrides={pokemonOverrides}
          isComplete={isDraftComplete}
          onCopySummary={handleCopyDiscord}
        />
      </div>

      {/* Dedicated Off-Screen Esports Match Card for Reliable Same-Origin PNG Export (Desktop & Mobile) */}
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] top-0 pointer-events-none select-none"
      >
        <div
          ref={exportCardRef}
          className="w-[1080px] p-6 bg-[#0c0e12] text-slate-100 space-y-5 font-sans"
        >
          <div className="flex items-center justify-between border-b border-[#232836] pb-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-purple-400">
                Singkong Keju · LCQ Draft Studio
              </div>
              <div className="text-xl font-display font-bold text-white">
                {draftName} — {activeSet.name} ({mode === 'fearless' ? 'All-Star Fearless' : 'Normal'})
              </div>
            </div>
            <div className="text-right text-xs text-slate-400">
              {leftTeamName} ({leftAnalysis.overallScore}/100) vs {rightTeamName} ({rightAnalysis.overallScore}/100)
            </div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            {(['left', 'right'] as const).map((side) => {
              const isLeft = side === 'left';
              const tName = isLeft ? leftTeamName : rightTeamName;
              const tBans = isLeft ? activeSet.leftBans : activeSet.rightBans;
              const tPicks = isLeft ? activeSet.leftPicks : activeSet.rightPicks;
              const tAnalysis = isLeft ? leftAnalysis : rightAnalysis;
              const eAnalysis = isLeft ? rightAnalysis : leftAnalysis;
              const winCons = computeWinConditions(tAnalysis, eAnalysis, pokemonOverrides);
              return (
                <div
                  key={`exp-${side}`}
                  className={`rounded-xl border bg-[#13161d] overflow-hidden ${
                    isLeft ? 'border-purple-500/50' : 'border-orange-500/50'
                  }`}
                >
                  <div className={`h-1.5 ${isLeft ? 'bg-purple-500' : 'bg-orange-500'}`} />
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            isLeft ? 'text-purple-400' : 'text-orange-400'
                          }`}
                        >
                          {isLeft ? 'Tim Ungu · First Pick' : 'Tim Oren · Second Pick'}
                        </div>
                        <div className="text-lg font-display font-bold text-white">{tName}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-display font-bold text-white">
                          {tAnalysis.overallScore}
                          <span className="text-xs text-slate-500">/100</span>
                        </div>
                        <div className="text-[10px] text-slate-400">{tAnalysis.ratingLabel}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase text-slate-400 w-10">Bans</span>
                      <div className="flex items-center gap-2">
                        {tBans.map((slug, idx) => (
                          <div
                            key={`exp-ban-${side}-${idx}`}
                            className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#0c0e12] border border-[#232836]"
                          >
                            {slug ? (
                              <>
                                <PokemonAvatar slug={slug} size="xs" eager className="grayscale-[30%]" />
                                <span className="text-[11px] text-slate-300">
                                  {POKEMON_BY_SLUG[slug]?.displayName}
                                </span>
                              </>
                            ) : (
                              <span className="text-[11px] text-slate-600">-</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {tPicks.map((slug, idx) => {
                        const setup = activeSet.setups[`${side}-${idx}`];
                        const p = slug ? POKEMON_BY_SLUG[slug] : null;
                        return (
                          <div
                            key={`exp-pick-${side}-${idx}`}
                            className="flex items-center gap-3 p-2 rounded-lg bg-[#0c0e12] border border-[#232836]"
                          >
                            {slug && p ? (
                              <>
                                <PokemonAvatar slug={slug} size="md" eager />
                                <div className="min-w-0 flex-1">
                                  <div className="text-sm font-bold text-white">{p.displayName}</div>
                                  <div className="text-[11px] text-slate-400">
                                    {[setup?.move1 || p.moves.slot1[0], setup?.move2 || p.moves.slot2[0]]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </div>
                                </div>
                                <span className="text-[10px] font-semibold text-slate-400">
                                  {p.role}
                                </span>
                              </>
                            ) : (
                              <span className="text-xs text-slate-600 py-2">Pick {idx + 1} kosong</span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {winCons.length > 0 && (
                      <div className="pt-2 border-t border-[#232836] space-y-1">
                        <div className="text-[10px] font-bold uppercase text-emerald-400">
                          Win Condition
                        </div>
                        {winCons.map((wc) => (
                          <div key={wc.key} className="text-[11px] text-slate-300">
                            <strong className="text-emerald-300">{wc.title}:</strong> {wc.plan}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile Pick / Ban Action Sheet (Edit Skill/Items or Clear/Replace Slot) */}
      {mobileEditSlot && (() => {
        const { phase, side, index } = mobileEditSlot;
        const slug =
          phase === 'ban'
            ? side === 'left'
              ? activeSet.leftBans[index]
              : activeSet.rightBans[index]
            : side === 'left'
            ? activeSet.leftPicks[index]
            : activeSet.rightPicks[index];
        const p = slug ? POKEMON_BY_SLUG[slug] : null;
        if (!slug || !p) return null;
        const setupKey = `${side}-${index}`;
        const setup = activeSet.setups[setupKey] || {
          move1: p.moves.slot1[0] || '',
          move2: p.moves.slot2[0] || '',
          heldItems: ['', '', ''] as [string, string, string],
          battleItem: p.defaultBuild?.battleItem || 'Eject Button',
        };
        return (
          <div
            role="dialog"
            aria-modal="true"
            className="lg:hidden fixed inset-0 z-[60] bg-black/70 flex items-end"
            onClick={() => setMobileEditSlot(null)}
          >
            <div
              className="w-full rounded-t-2xl bg-[#13161d] border-t border-[#2d3548] p-4 pb-20 space-y-3 max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PokemonAvatar slug={slug} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-display font-bold text-white truncate">
                      {p.displayName}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {side === 'left' ? leftTeamName : rightTeamName} ·{' '}
                      {phase === 'ban' ? `Ban ${index + 1}` : `Pick ${index + 1}`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileEditSlot(null)}
                  className="p-1.5 rounded-lg bg-[#1a1f2b] text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {phase === 'pick' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold uppercase text-slate-400">
                        Skill 1
                      </label>
                      <select
                        value={setup.move1 || ''}
                        onChange={(e) => handleUpdateSetup(setupKey, { move1: e.target.value })}
                        className="w-full h-9 px-2 rounded-lg bg-[#0c0e12] border border-[#2a3142] text-xs text-white"
                      >
                        {p.moves.slot1.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold uppercase text-slate-400">
                        Skill 2
                      </label>
                      <select
                        value={setup.move2 || ''}
                        onChange={(e) => handleUpdateSetup(setupKey, { move2: e.target.value })}
                        className="w-full h-9 px-2 rounded-lg bg-[#0c0e12] border border-[#2a3142] text-xs text-white"
                      >
                        {p.moves.slot2.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold uppercase text-slate-400">
                      Held Items (3 Slot)
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((hiIdx) => (
                        <select
                          key={hiIdx}
                          value={setup.heldItems?.[hiIdx] || ''}
                          onChange={(e) => {
                            const nextItems: [string, string, string] = [
                              setup.heldItems?.[0] || '',
                              setup.heldItems?.[1] || '',
                              setup.heldItems?.[2] || '',
                            ];
                            nextItems[hiIdx] = e.target.value;
                            handleUpdateSetup(setupKey, { heldItems: nextItems });
                          }}
                          className="w-full h-9 px-1.5 rounded-lg bg-[#0c0e12] border border-[#2a3142] text-[11px] text-white"
                        >
                          <option value="">Item {hiIdx + 1}...</option>
                          {HELD_ITEMS.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold uppercase text-slate-400">
                      Battle Item
                    </label>
                    <select
                      value={setup.battleItem || 'Eject Button'}
                      onChange={(e) => handleUpdateSetup(setupKey, { battleItem: e.target.value })}
                      className="w-full h-9 px-2 rounded-lg bg-[#0c0e12] border border-[#2a3142] text-xs text-white"
                    >
                      {BATTLE_ITEMS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setManualSlot({ phase, side, index });
                    setMobileEditSlot(null);
                  }}
                  className="h-10 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white cursor-pointer"
                >
                  {phase === 'ban' ? 'Ganti Ban' : 'Ganti Hero'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleClearSlot(phase, side, index);
                    setMobileEditSlot(null);
                  }}
                  className="h-10 rounded-lg bg-red-950/60 border border-red-500/40 text-xs font-bold text-red-300 cursor-pointer"
                >
                  {phase === 'ban' ? 'Hapus Ban' : 'Hapus Pick'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Saved Drafts Modal */}
      {showHistoryModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShowHistoryModal(false)}
        >
          <div
            className="w-full max-w-2xl rounded-xl bg-[#13161d] border border-[#262c3a] p-5 max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#232836]">
              <h3 className="font-display font-bold text-base text-white">
                Riwayat Draft Tersimpan ({savedDrafts.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto mt-3 space-y-2 flex-1">
              {savedDrafts.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  Belum ada draft tersimpan.
                </p>
              ) : (
                savedDrafts.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0c0e12] border border-[#232836]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{d.draftName}</div>
                      <div className="text-xs text-slate-400">
                        {d.leftTeamName} vs {d.rightTeamName} · {d.sets.length} Set ·{' '}
                        {d.mode === 'fearless' ? 'All-Star Fearless' : 'Normal'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadSavedDraft(d)}
                        className="px-3 py-1 rounded-md bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white cursor-pointer"
                      >
                        Muat
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDraft(d.id)}
                        className="p-1.5 rounded-md bg-[#1a1f2b] hover:bg-red-950/60 text-slate-400 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
