import type { SavedDraft } from '../types/draft';
import type { ScoutedPlayerProfile } from '../types/player';
import type { PokemonOverridesMap } from '../types/pokemon';
import type { RivalTeam } from '../types/rival';
import type { ScoreMatchState } from '../types/score';
import type { CustomTierList } from '../types/tierlist';

export type CloudModuleKey = 'notes' | 'players' | 'tierlist' | 'heroes' | 'drafts' | 'score';

export const CLOUD_MODULES: { key: CloudModuleKey; label: string }[] = [
  { key: 'notes', label: 'Notes Tim' },
  { key: 'players', label: 'Profil Pemain' },
  { key: 'tierlist', label: 'Tier List' },
  { key: 'heroes', label: 'Setting Hero' },
  { key: 'drafts', label: 'Riwayat Draft' },
  { key: 'score', label: 'Kalkulator Score' },
];

export interface CloudStudioState {
  myTeam: RivalTeam;
  rivalTeams: RivalTeam[];
  scoutedPlayers?: ScoutedPlayerProfile[];
  savedDrafts: SavedDraft[];
  scoreMatch: ScoreMatchState;
  tierList: CustomTierList;
  pokemonOverrides: PokemonOverridesMap;
  sectionUpdatedAt?: Partial<Record<CloudModuleKey, string>>;
  updatedAt?: string;
}

export interface CloudModuleDiff {
  key: CloudModuleKey;
  label: string;
  differs: boolean;
  changedLocally: boolean;
  changedRemotely: boolean;
}

export type CloudSyncStatus = 'loading' | 'synced' | 'saving' | 'local';

function serializeModule(state: Partial<CloudStudioState> | null | undefined, key: CloudModuleKey): string {
  if (!state) return '';
  switch (key) {
    case 'notes':
      return JSON.stringify({
        myTeam: state.myTeam ?? null,
        rivalTeams: state.rivalTeams ?? [],
      });
    case 'players':
      return JSON.stringify(state.scoutedPlayers ?? []);
    case 'tierlist':
      return JSON.stringify(state.tierList ?? null);
    case 'heroes':
      return JSON.stringify(state.pokemonOverrides ?? {});
    case 'drafts':
      return JSON.stringify(state.savedDrafts ?? []);
    case 'score':
      return JSON.stringify(state.scoreMatch ?? null);
  }
}

export function diffCloudModules(
  local: CloudStudioState,
  remote: Partial<CloudStudioState> | null | undefined,
  base?: Partial<CloudStudioState> | null
): CloudModuleDiff[] {
  if (!remote) return [];
  return CLOUD_MODULES.map(({ key, label }) => {
    const localStr = serializeModule(local, key);
    const remoteStr = serializeModule(remote, key);
    const baseStr = base ? serializeModule(base, key) : null;
    const differs = localStr !== remoteStr;
    const changedLocally = baseStr !== null ? localStr !== baseStr : differs;
    const changedRemotely = baseStr !== null ? remoteStr !== baseStr : differs;
    return {
      key,
      label,
      differs,
      changedLocally,
      changedRemotely,
    };
  }).filter((d) => d.differs);
}

function isNewerIso(a?: string, b?: string): boolean {
  if (!a) return false;
  if (!b) return true;
  return a > b;
}

function mergeByIdAndUpdatedAt<T extends { id: string; updatedAt?: string }>(
  localList: T[],
  remoteList: T[],
  baseList?: T[]
): T[] {
  const localMap = new Map(localList.map((item) => [item.id, item]));
  const remoteMap = new Map(remoteList.map((item) => [item.id, item]));
  const baseIds = baseList ? new Set(baseList.map((item) => item.id)) : null;

  const orderedIds: string[] = [];
  const seen = new Set<string>();
  for (const item of [...localList, ...remoteList]) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      orderedIds.push(item.id);
    }
  }

  const merged: T[] = [];
  for (const id of orderedIds) {
    const l = localMap.get(id);
    const r = remoteMap.get(id);
    if (l && r) {
      merged.push(isNewerIso(r.updatedAt, l.updatedAt) ? r : l);
    } else if (l && !r) {
      // If it existed in base and remote deleted it, honor deletion unless edited locally after base
      if (baseIds && baseIds.has(id)) {
        const baseItem = baseList?.find((b) => b.id === id);
        if (baseItem && JSON.stringify(baseItem) !== JSON.stringify(l)) {
          merged.push(l);
        }
      } else {
        merged.push(l);
      }
    } else if (!l && r) {
      // If it existed in base and local deleted it, honor local deletion unless remote updated it
      if (baseIds && baseIds.has(id)) {
        const baseItem = baseList?.find((b) => b.id === id);
        if (baseItem && JSON.stringify(baseItem) !== JSON.stringify(r)) {
          merged.push(r);
        }
      } else {
        merged.push(r);
      }
    }
  }
  return merged;
}

export function mergeCloudStates(
  local: CloudStudioState,
  remote: Partial<CloudStudioState>,
  base?: Partial<CloudStudioState> | null
): CloudStudioState {
  const diffs = new Map(diffCloudModules(local, remote, base).map((d) => [d.key, d]));

  const pickSection = <T>(key: CloudModuleKey, localVal: T, remoteVal: T | undefined): T => {
    if (remoteVal === undefined || remoteVal === null) return localVal;
    const diff = diffs.get(key);
    if (!diff) return localVal;
    if (diff.changedRemotely && !diff.changedLocally) return remoteVal;
    if (diff.changedLocally && !diff.changedRemotely) return localVal;
    const localTs = local.sectionUpdatedAt?.[key];
    const remoteTs = remote.sectionUpdatedAt?.[key] ?? remote.updatedAt;
    return isNewerIso(remoteTs, localTs) ? remoteVal : localVal;
  };

  // 1. Notes (myTeam + rivalTeams)
  let mergedMyTeam = local.myTeam;
  let mergedRivals = local.rivalTeams;
  const notesDiff = diffs.get('notes');
  if (notesDiff) {
    if (notesDiff.changedRemotely && !notesDiff.changedLocally) {
      if (remote.myTeam?.id) mergedMyTeam = remote.myTeam;
      if (Array.isArray(remote.rivalTeams) && remote.rivalTeams.length > 0) {
        mergedRivals = remote.rivalTeams;
      }
    } else if (notesDiff.changedLocally && !notesDiff.changedRemotely) {
      mergedMyTeam = local.myTeam;
      mergedRivals = local.rivalTeams;
    } else {
      if (remote.myTeam?.id) {
        mergedMyTeam = isNewerIso(remote.myTeam.updatedAt, local.myTeam.updatedAt)
          ? remote.myTeam
          : local.myTeam;
      }
      if (Array.isArray(remote.rivalTeams)) {
        mergedRivals = mergeByIdAndUpdatedAt(
          local.rivalTeams,
          remote.rivalTeams,
          base?.rivalTeams
        );
      }
    }
  }

  // 2. Scouted Players (record-level merge by id & updatedAt)
  let mergedPlayers = local.scoutedPlayers ?? [];
  const playersDiff = diffs.get('players');
  if (playersDiff && Array.isArray(remote.scoutedPlayers)) {
    if (playersDiff.changedRemotely && !playersDiff.changedLocally) {
      mergedPlayers = remote.scoutedPlayers;
    } else if (playersDiff.changedLocally && !playersDiff.changedRemotely) {
      mergedPlayers = local.scoutedPlayers ?? [];
    } else {
      mergedPlayers = mergeByIdAndUpdatedAt(
        local.scoutedPlayers ?? [],
        remote.scoutedPlayers,
        base?.scoutedPlayers
      );
    }
  }

  // 3. Saved Drafts (record-level merge by id & updatedAt)
  let mergedDrafts = local.savedDrafts;
  const draftsDiff = diffs.get('drafts');
  if (draftsDiff && Array.isArray(remote.savedDrafts)) {
    if (draftsDiff.changedRemotely && !draftsDiff.changedLocally) {
      mergedDrafts = remote.savedDrafts;
    } else if (draftsDiff.changedLocally && !draftsDiff.changedRemotely) {
      mergedDrafts = local.savedDrafts;
    } else {
      mergedDrafts = mergeByIdAndUpdatedAt(
        local.savedDrafts,
        remote.savedDrafts,
        base?.savedDrafts
      );
    }
  }

  // 3. Hero Overrides (slug-level 3-way dictionary merge)
  let mergedOverrides: PokemonOverridesMap = local.pokemonOverrides;
  const heroesDiff = diffs.get('heroes');
  if (
    heroesDiff &&
    remote.pokemonOverrides &&
    typeof remote.pokemonOverrides === 'object' &&
    !Array.isArray(remote.pokemonOverrides)
  ) {
    if (heroesDiff.changedRemotely && !heroesDiff.changedLocally) {
      mergedOverrides = remote.pokemonOverrides;
    } else if (heroesDiff.changedLocally && !heroesDiff.changedRemotely) {
      mergedOverrides = local.pokemonOverrides;
    } else if (base?.pokemonOverrides) {
      const next: PokemonOverridesMap = { ...remote.pokemonOverrides };
      const allSlugs = new Set([
        ...Object.keys(base.pokemonOverrides),
        ...Object.keys(local.pokemonOverrides),
        ...Object.keys(remote.pokemonOverrides),
      ]);
      for (const slug of allSlugs) {
        const bStr = JSON.stringify(base.pokemonOverrides[slug] ?? null);
        const lStr = JSON.stringify(local.pokemonOverrides[slug] ?? null);
        if (lStr !== bStr) {
          if (local.pokemonOverrides[slug]) next[slug] = local.pokemonOverrides[slug];
          else delete next[slug];
        }
      }
      mergedOverrides = next;
    } else {
      mergedOverrides = { ...remote.pokemonOverrides, ...local.pokemonOverrides };
    }
  }

  // 4. Tier List & Score Calculator
  const mergedTierList = pickSection('tierlist', local.tierList, remote.tierList);
  const mergedScoreMatch = pickSection('score', local.scoreMatch, remote.scoreMatch);

  const mergedSectionTs: Partial<Record<CloudModuleKey, string>> = {
    ...(remote.sectionUpdatedAt || {}),
    ...(local.sectionUpdatedAt || {}),
  };
  for (const k of CLOUD_MODULES.map((m) => m.key)) {
    const lTs = local.sectionUpdatedAt?.[k];
    const rTs = remote.sectionUpdatedAt?.[k];
    if (lTs && rTs) mergedSectionTs[k] = isNewerIso(rTs, lTs) ? rTs : lTs;
  }

  return {
    myTeam: mergedMyTeam,
    rivalTeams: mergedRivals,
    scoutedPlayers: mergedPlayers,
    savedDrafts: mergedDrafts,
    scoreMatch: mergedScoreMatch,
    tierList: mergedTierList,
    pokemonOverrides: mergedOverrides,
    sectionUpdatedAt: mergedSectionTs,
  };
}

export async function fetchCloudState(): Promise<{
  available: boolean;
  exists: boolean;
  data: Partial<CloudStudioState> | null;
}> {
  try {
    const res = await fetch('/api/state', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return { available: false, exists: false, data: null };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { available: false, exists: false, data: null };
    }
    const json = await res.json();
    return {
      available: true,
      exists: Boolean(json.exists),
      data: json.data ?? null,
    };
  } catch {
    return { available: false, exists: false, data: null };
  }
}

export interface PushCloudResult {
  ok: boolean;
  conflict?: boolean;
  updatedAt?: string;
  serverData?: Partial<CloudStudioState> | null;
}

export async function pushCloudState(
  payload: CloudStudioState,
  options?: { expectedUpdatedAt?: string | null; forceOverwrite?: boolean }
): Promise<PushCloudResult> {
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        expectedUpdatedAt: options?.expectedUpdatedAt ?? undefined,
        forceOverwrite: options?.forceOverwrite ?? undefined,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    const json = contentType.includes('application/json') ? await res.json() : null;
    if (res.status === 409 && json?.conflict) {
      return {
        ok: false,
        conflict: true,
        updatedAt: typeof json.updatedAt === 'string' ? json.updatedAt : undefined,
        serverData: json.data ?? null,
      };
    }
    return {
      ok: res.ok,
      updatedAt: typeof json?.updatedAt === 'string' ? json.updatedAt : undefined,
    };
  } catch {
    return { ok: false };
  }
}
