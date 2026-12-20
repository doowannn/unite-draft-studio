import type { SavedDraft } from '../types/draft';
import type { PokemonOverridesMap } from '../types/pokemon';
import type { RivalTeam } from '../types/rival';
import type { ScoreMatchState } from '../types/score';
import type { CustomTierList } from '../types/tierlist';

export interface CloudStudioState {
  myTeam: RivalTeam;
  rivalTeams: RivalTeam[];
  savedDrafts: SavedDraft[];
  scoreMatch: ScoreMatchState;
  tierList: CustomTierList;
  pokemonOverrides: PokemonOverridesMap;
  updatedAt?: string;
}

export type CloudSyncStatus = 'loading' | 'synced' | 'saving' | 'local';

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
