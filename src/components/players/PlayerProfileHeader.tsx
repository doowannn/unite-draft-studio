import { Check, ClipboardPaste, Copy, ExternalLink, RefreshCw, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import type { ScoutedPlayerProfile } from '../../types/player';
import type { RivalPlayer, RivalTeam } from '../../types/rival';
import { safeCopyText } from '../../utils/storage';
import { buildUniteApiUrl } from '../../utils/uniteApiParser';

interface PlayerProfileHeaderProps {
  profile: ScoutedPlayerProfile;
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
  linkedTeam,
  linkedPlayer,
  refreshing,
  onRefresh,
  onOpenSmartPaste,
  onOpenSyncNotes,
  onDelete,
  onNotify,
}: PlayerProfileHeaderProps) {
  const [copiedId, setCopiedId] = useState(false);
  const profileUrl = profile.trainerId ? buildUniteApiUrl(profile.trainerId) : '';
  const losses =
    profile.battles !== undefined && profile.wins !== undefined
      ? Math.max(0, profile.battles - profile.wins)
      : undefined;
  const winBarPct =
    profile.winRate !== undefined
      ? Math.max(0, Math.min(100, profile.winRate))
      : profile.battles && profile.wins !== undefined && profile.battles > 0
      ? Math.round((profile.wins / profile.battles) * 1000) / 10
      : undefined;

  const handleCopyId = async () => {
    if (!profile.trainerId) return;
    const ok = await safeCopyText(profile.trainerId);
    if (ok) {
      setCopiedId(true);
      onNotify('Trainer ID disalin ke clipboard.');
      window.setTimeout(() => setCopiedId(false), 1800);
    }
  };

  return (
    <section className="rounded-md border border-[#1f2533] bg-[#10131a] overflow-hidden min-w-0">
      <div className="h-[3px] w-full bg-[#6d3be8]" />
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 min-w-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative w-16 h-16 rounded-md bg-[#141821] border border-[#5c6882] flex items-center justify-center shrink-0">
              <span className="font-display font-bold text-2xl text-[#f8fafc] tracking-wide">
                {getInitials(profile.ign)}
              </span>
              {profile.level !== undefined && (
                <span className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 rounded-[3px] bg-[#6d3be8] text-white text-[10px] font-bold tabular-nums leading-none">
                  Lv.{profile.level}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h2 className="font-display font-bold text-2xl text-[#f8fafc] tracking-wide truncate">
                  {profile.ign}
                </h2>
                {profile.rank && (
                  <span className="px-2 py-0.5 rounded-[3px] bg-[#e58632] text-[#090b0f] text-[11px] font-bold uppercase tracking-wide shrink-0">
                    {profile.rank}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9aa5b8]">
                {profile.trainerId ? (
                  <button
                    type="button"
                    onClick={() => void handleCopyId()}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#d4dce8] hover:text-[#f8fafc]"
                    title="Klik untuk menyalin Trainer ID"
                  >
                    <span>ID: {profile.trainerId}</span>
                    {copiedId ? (
                      <Check className="w-3 h-3 text-[#4ade80]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3 text-[#9aa5b8]" aria-hidden="true" />
                    )}
                  </button>
                ) : (
                  <span className="text-[11px] text-[#9aa5b8]">Belum ada Trainer ID UniteAPI</span>
                )}

                {linkedTeam && linkedPlayer && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#141821] border border-[#1f2533] text-[11px] text-[#b794ff]">
                    <Users className="w-3 h-3" aria-hidden="true" />
                    [{linkedTeam.tag}] {linkedTeam.name} · {linkedPlayer.role}
                  </span>
                )}

                {profile.lastFetchedAt && (
                  <span className="text-[10px] text-[#9aa5b8]">
                    Update:{' '}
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

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {profile.trainerId && (
              <button
                type="button"
                disabled={refreshing}
                onClick={onRefresh}
                className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] disabled:opacity-50 border border-[#5c6882] text-xs font-medium text-[#d4dce8]"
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
                className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-medium text-[#d4dce8]"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" /> UniteAPI
              </a>
            )}
            <button
              type="button"
              onClick={onOpenSmartPaste}
              className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] border border-[#5c6882] text-xs font-semibold text-[#f8fafc]"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" /> Smart Paste
            </button>
            <button
              type="button"
              onClick={onOpenSyncNotes}
              className="flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded bg-[#6d3be8] hover:bg-[#7b4df0] text-xs font-semibold text-white"
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" /> Kirim ke Notes Tim LCQ
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Hapus profil ${profile.ign}`}
              title="Hapus profil pemain"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded bg-[#141821] hover:bg-[#c82d42]/20 hover:text-[#f88996] border border-[#5c6882] text-[#9aa5b8]"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* UniteAPI-style 3-KPI strip */}
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)] gap-2.5 pt-3 border-t border-[#1f2533]">
          <div className="px-3.5 py-2.5 rounded bg-[#141821] border border-[#1f2533]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9aa5b8]">
              Battles
            </div>
            <div className="font-display font-bold text-2xl text-[#f8fafc] tabular-nums leading-tight">
              {profile.battles !== undefined ? profile.battles.toLocaleString('id-ID') : '-'}
            </div>
          </div>

          <div className="px-3.5 py-2.5 rounded bg-[#141821] border border-[#1f2533]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#9aa5b8]">
              Wins {losses !== undefined ? `/ Losses` : ''}
            </div>
            <div className="font-display font-bold text-2xl text-[#f8fafc] tabular-nums leading-tight">
              {profile.wins !== undefined ? profile.wins.toLocaleString('id-ID') : '-'}
              {losses !== undefined && (
                <span className="text-base text-[#9aa5b8] font-semibold">
                  {' '}
                  / {losses.toLocaleString('id-ID')}
                </span>
              )}
            </div>
          </div>

          <div className="px-3.5 py-2.5 rounded bg-[#141821] border border-[#1f2533] flex flex-col justify-between gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9aa5b8]">
                Win Rate
              </span>
              <span
                className={`font-display font-bold text-2xl tabular-nums leading-tight ${
                  winBarPct === undefined
                    ? 'text-[#9aa5b8]'
                    : winBarPct >= 58
                    ? 'text-[#4ade80]'
                    : winBarPct >= 50
                    ? 'text-[#d4dce8]'
                    : 'text-[#f88996]'
                }`}
              >
                {winBarPct !== undefined ? `${winBarPct.toFixed(1)}%` : '-'}
              </span>
            </div>
            <div className="h-2 rounded-[2px] bg-[#10131a] overflow-hidden">
              {winBarPct !== undefined && (
                <div
                  className={`h-full rounded-[2px] ${
                    winBarPct >= 58
                      ? 'bg-[#4ade80]'
                      : winBarPct >= 50
                      ? 'bg-[#6d3be8]'
                      : 'bg-[#c82d42]'
                  }`}
                  style={{ width: `${winBarPct}%` }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
