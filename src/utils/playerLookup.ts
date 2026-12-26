import type { PublicPlayerMeta } from '../types/player';
import { buildUniteApiUrl, extractUniteApiId } from './uniteApiParser';

export type PlayerLookupResult =
  | { ok: true; profile: PublicPlayerMeta }
  | {
      ok: false;
      reason: 'invalid_id' | 'not_found' | 'rate_limited' | 'offline';
      message: string;
      trainerId?: string;
      profileUrl?: string;
    };

export async function lookupUniteApiPlayer(rawQuery: string): Promise<PlayerLookupResult> {
  const trainerId = extractUniteApiId(rawQuery);
  if (!trainerId) {
    return {
      ok: false,
      reason: 'invalid_id',
      message: 'Masukkan Trainer ID angka (misal 10144190353600969420) atau URL uniteapi.dev/en/p/{id}.',
    };
  }

  const profileUrl = buildUniteApiUrl(trainerId);
  try {
    const res = await fetch(`/api/player?q=${encodeURIComponent(trainerId)}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        reason: 'offline',
        trainerId,
        profileUrl,
        message: 'Lookup otomatis belum tersedia di lingkungan ini. Buka UniteAPI lalu gunakan Smart Paste.',
      };
    }

    const json = (await res.json()) as {
      ok?: boolean;
      profile?: PublicPlayerMeta;
      reason?: 'invalid_id' | 'not_found' | 'rate_limited' | 'offline';
      message?: string;
    };

    if (json.ok && json.profile) {
      return { ok: true, profile: json.profile };
    }

    return {
      ok: false,
      reason: json.reason || 'rate_limited',
      trainerId,
      profileUrl,
      message:
        json.message ||
        'Gagal mengambil metadata publik UniteAPI. Buka profil di tab baru lalu gunakan Smart Paste.',
    };
  } catch {
    return {
      ok: false,
      reason: 'offline',
      trainerId,
      profileUrl,
      message: 'Koneksi ke endpoint /api/player gagal. Buka profil di tab baru lalu gunakan Smart Paste.',
    };
  }
}
