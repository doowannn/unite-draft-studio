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

export async function pushCloudState(payload: CloudStudioState): Promise<boolean> {
  try {
    const res = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}
