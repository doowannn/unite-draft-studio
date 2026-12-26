import { Check, ClipboardPaste, Copy, ExternalLink, RefreshCw, Shield, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import type { ScoutedPlayerProfile } from '../../types/player';
import type { RivalPlayer, RivalTeam } from '../../types/rival';
import { safeCopyText } from '../../utils/storage';
import { buildUniteApiUrl } from '../../utils/uniteApiParser';
import { PokemonAvatar } from '../PokemonAvatar';

interface PlayerProfileHeaderProps {
  profile: ScoutedPlayerProfile;
  favoriteSlug?: string;
  linkedTeam: RivalTeam | null;
  linkedPlayer: RivalPlayer | null;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenSmartPaste: () => void;
  onOpenSyncNotes: () => void;
  onDelete: () => void;
  onNotify: (msg: string) => void;
}

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return 'UN';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  return Array.from(clean).slice(0, 2).join('').toUpperCase();
}

export function PlayerProfileHeader({
  profile,
  favoriteSlug,
  linkedTeam,
  linkedPlayer,
  refreshing,
  onRefresh,
  onOpenSmartPaste,
  onOpenSyncNotes,
  onDelete,
  onNotify,
}: PlayerProfileHeaderProps) {
  const [copiedKey, setCopiedKey] = useState<'id' | 'uid' | null>(null);
  const profileUrl = profile.trainerId ? buildUniteApiUrl(profile.trainerId) : '';
  const favPokemon = favoriteSlug ? POKEMON_BY_SLUG[favoriteSlug] : undefined;

  const handleCopy = async (value: string, key: 'id' | 'uid', label: string) => {
    if (!value) return;
    const ok = await safeCopyText(value);
    if (ok) {
      setCopiedKey(key);
      onNotify(`${label} disalin ke clipboard.`);
      window.setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  return (
    <section className="relative rounded-md border border-[#1f2533] bg-[#10131a] overflow-hidden min-w-0">
      <div className="h-[3px] w-full bg-[#6d3be8]" />

      {/* Subtle watermark of favorite / #1 Pokémon anchored at bottom-right */}
      {favPokemon && (
        <img
          src={favPokemon.portraitUrl || favPokemon.thumbnailUrl}
          alt=""
          aria-hidden="true"
          width={220}
          height={220}
          className="hidden sm:block pointer-events-none select-none absolute -bottom-8 right-4 w-[200px] h-[200px] object-contain opacity-[0.07]"
        />
      )}

      <div className="relative z-10 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0">
          {/* Left block: Trainer Avatar + IGN + Guild + ID */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative w-16 h-16 rounded-md bg-[#141821] border border-[#5c6882] flex items-center justify-center shrink-0">
              <span className="font-display font-bold text-2xl text-[#f8fafc] tracking-wide">
                {getInitials(profile.ign)}
              </span>
              {profile.level !== undefined && (
                <span className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded-[3px] bg-[#6d3be8] text-white text-[10px] font-bold tabular-nums leading-none">
                  {profile.level}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#f8fafc] tracking-wide truncate leading-tight">
                  {profile.ign}
                </h2>
                {linkedTeam && linkedPlayer && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#141821] border border-[#5c6882]/60 text-[10px] font-semibold text-[#b794ff] shrink-0">
                    <Users className="w-3 h-3" aria-hidden="true" />
                    [{linkedTeam.tag}] {linkedPlayer.role}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9aa5b8]">
                {profile.guild && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[#d4dce8]">
                    <span className="text-[#9aa5b8] font-semibold uppercase tracking-wide text-[10px]">
                      GUILD
                    </span>
                    <span className="font-semibold text-[#f8fafc]">{profile.guild}</span>
                  </span>
                )}

                {profile.shortUid && (
                  <button
                    type="button"
                    onClick={() => void handleCopy(profile.shortUid || '', 'uid', 'Trainer UID')}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#f2a866] hover:text-[#f8fafc]"
                    title="Klik untuk menyalin Trainer UID"
                  >
                    <span>UID: #{profile.shortUid}</span>
                    {copiedKey === 'uid' ? (
                      <Check className="w-3 h-3 text-[#4ade80]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3 text-[#9aa5b8]" aria-hidden="true" />
                    )}
                  </button>
                )}

                {profile.trainerId ? (
                  <button
                    type="button"
                    onClick={() => void handleCopy(profile.trainerId, 'id', 'Trainer ID')}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#d4dce8] hover:text-[#f8fafc]"
                    title="Klik untuk menyalin Trainer ID"
                  >
                    <span>ID: #{profile.trainerId}</span>
                    {copiedKey === 'id' ? (
                      <Check className="w-3 h-3 text-[#4ade80]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3 text-[#9aa5b8]" aria-hidden="true" />
                    )}
                  </button>
                ) : (
                  <span className="text-[11px] text-[#9aa5b8]">Belum ada Trainer ID UniteAPI</span>
                )}

                {profile.lastFetchedAt && (
                  <span className="text-[10px] text-[#9aa5b8]">
                    Update{' '}
                    {new Date(profile.lastFetchedAt).toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right block: Rank Emblem + Subtitle/MP pills */}
          <div className="flex flex-wrap md:flex-col md:items-end gap-2 shrink-0">
            {profile.rank ? (
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded bg-[#141821] border border-[#e58632]/60 flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5 text-[#f2a866]" aria-hidden="true" />
                </div>
                <div className="md:text-right">
                  <div className="font-display font-bold text-xl text-[#f8fafc] leading-none">
                    {profile.rank}
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-[#9aa5b8] mt-0.5">
                    Rank Profil
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-[#9aa5b8]">Rank belum tersedia</div>
            )}

            {(profile.rankSubtitle || profile.masterPoints !== undefined) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {profile.rankSubtitle && (
                  <span className="px-2 py-0.5 rounded-[3px] bg-[#6d3be8]/20 border border-[#b794ff]/50 text-[#b794ff] text-[10px] font-bold uppercase tracking-wide">
                    {profile.rankSubtitle}
                  </span>
                )}
                {profile.masterPoints !== undefined && (
                  <span className="px-2 py-0.5 rounded-[3px] bg-[#f5b951]/15 border border-[#f5b951]/50 text-[#f5b951] text-[10px] font-bold tabular-nums">
                    {profile.masterPoints.toLocaleString('id-ID')} MP
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom sub-row: Favorite Pokémon badge + Action buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-[#1f2533]">
          <div className="flex items-center gap-2 min-w-0">
            {favPokemon ? (
              <>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9aa5b8] shrink-0">
                  Favorite
                </span>
                <span className="inline-flex items-center gap-1.5 pr-2.5 pl-1 py-0.5 rounded-[3px] bg-[#141821] border border-[#1f2533] text-xs font-semibold text-[#f8fafc] min-w-0">
                  <PokemonAvatar slug={favPokemon.slug} size="xs" />
                  <span className="truncate">{favPokemon.displayName}</span>
                </span>
              </>
            ) : (
              <span className="text-[11px] text-[#9aa5b8]">
                Catat match atau gunakan Smart Paste untuk menampilkan Favorite dan statistik 20 match terakhir.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {profile.trainerId && (
              <button
                type="button"
                disabled={refreshing}
                onClick={onRefresh}
                className="flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-2.5 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] disabled:opacity-50 border border-[#5c6882] text-xs font-medium text-[#d4dce8]"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {refreshing ? 'Memuat...' : 'Refresh'}
              </button>
            )}
            {profileUrl && (
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-2.5 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-medium text-[#d4dce8]"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" /> UniteAPI
              </a>
            )}
            <button
              type="button"
              onClick={onOpenSmartPaste}
              className="flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-2.5 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-semibold text-[#f8fafc]"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" /> Smart Paste
            </button>
            <button
              type="button"
              onClick={onOpenSyncNotes}
              className="flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded bg-[#6d3be8] hover:bg-[#7b4df0] text-xs font-semibold text-white"
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" /> Kirim ke Notes
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Hapus profil ${profile.ign}`}
              title="Hapus profil pemain"
              className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded bg-[#141821] hover:bg-[#c82d42]/20 hover:text-[#f88996] border border-[#5c6882] text-[#9aa5b8]"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
