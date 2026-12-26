import type { PlayerSearchCandidate, PublicPlayerMeta } from '../types/player';
import {
  buildUniteApiSearchUrl,
  buildUniteApiUrl,
  classifyPlayerQuery,
} from './uniteApiParser';

export type PlayerLookupResult =
  | { ok: true; mode: 'profile'; profile: PublicPlayerMeta }
  | {
      ok: true;
      mode: 'candidates';
      query: string;
      searchUrl: string;
      candidates: PlayerSearchCandidate[];
    }
  | {
      ok: false;
      reason: 'invalid_id' | 'not_found' | 'rate_limited' | 'offline';
      message: string;
      trainerId?: string;
      profileUrl?: string;
      searchUrl?: string;
    };

export async function lookupUniteApiPlayer(rawQuery: string): Promise<PlayerLookupResult> {
  const classified = classifyPlayerQuery(rawQuery);
  if (classified.kind === 'invalid') {
    return {
      ok: false,
      reason: 'invalid_id',
      message: classified.message,
    };
  }

  const queryParam = classified.kind === 'direct_id' ? classified.trainerId : classified.query;
  const fallbackProfileUrl =
    classified.kind === 'direct_id' ? buildUniteApiUrl(classified.trainerId) : undefined;
  const fallbackSearchUrl =
    classified.kind === 'search' ? buildUniteApiSearchUrl(classified.query) : undefined;

  try {
    const res = await fetch(`/api/player?q=${encodeURIComponent(queryParam)}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        reason: 'offline',
        trainerId: classified.kind === 'direct_id' ? classified.trainerId : undefined,
        profileUrl: fallbackProfileUrl,
        searchUrl: fallbackSearchUrl,
        message: 'Lookup otomatis belum tersedia di lingkungan ini. Buka UniteAPI lalu gunakan Smart Paste.',
      };
    }

    const json = (await res.json()) as {
      ok?: boolean;
      mode?: 'profile' | 'candidates';
      profile?: PublicPlayerMeta;
      query?: string;
      searchUrl?: string;
      candidates?: PlayerSearchCandidate[];
      reason?: 'invalid_id' | 'not_found' | 'rate_limited' | 'offline';
      profileUrl?: string;
      message?: string;
    };

    if (json.ok && json.mode === 'candidates' && Array.isArray(json.candidates)) {
      return {
        ok: true,
        mode: 'candidates',
        query: json.query || queryParam,
        searchUrl: json.searchUrl || fallbackSearchUrl || buildUniteApiSearchUrl(queryParam),
        candidates: json.candidates,
      };
    }

    if (json.ok && json.profile) {
      return { ok: true, mode: 'profile', profile: json.profile };
    }

    return {
      ok: false,
      reason: json.reason || 'rate_limited',
      trainerId: classified.kind === 'direct_id' ? classified.trainerId : undefined,
      profileUrl: json.profileUrl || fallbackProfileUrl,
      searchUrl: json.searchUrl || fallbackSearchUrl,
      message:
        json.message ||
        'Gagal mengambil metadata publik UniteAPI. Buka profil di tab baru lalu gunakan Smart Paste.',
    };
  } catch {
    return {
      ok: false,
      reason: 'offline',
      trainerId: classified.kind === 'direct_id' ? classified.trainerId : undefined,
      profileUrl: fallbackProfileUrl,
      searchUrl: fallbackSearchUrl,
      message: 'Koneksi ke endpoint /api/player gagal. Buka profil di tab baru lalu gunakan Smart Paste.',
    };
  }
}
