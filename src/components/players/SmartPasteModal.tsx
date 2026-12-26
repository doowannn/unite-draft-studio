import { ClipboardPaste, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { POKEMON_BY_SLUG } from '../../data/pokemonCatalog';
import { MATCH_MODE_LIST, type MatchMode } from '../../types/player';
import { parseUniteApiSmartPaste, type SmartPasteResult } from '../../utils/uniteApiParser';
import { PokemonAvatar } from '../PokemonAvatar';

interface SmartPasteModalProps {
  playerIgn: string;
  defaultMode: MatchMode;
  onApply: (result: SmartPasteResult, mode: 'merge' | 'replace') => void;
  onClose: () => void;
}

export function SmartPasteModal({
  playerIgn,
  defaultMode,
  onApply,
  onClose,
}: SmartPasteModalProps) {
  const [rawText, setRawText] = useState('');
  const [pasteMode, setPasteMode] = useState<MatchMode>(defaultMode);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const parsed = useMemo(
    () => parseUniteApiSmartPaste(rawText, pasteMode),
    [rawText, pasteMode]
  );
  const hasContent =
    parsed.pokemonStats.length > 0 ||
    parsed.matches.length > 0 ||
    Object.keys(parsed.profilePatch).length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-t-md sm:rounded-md bg-[#10131a] border-t sm:border border-[#5c6882] p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] max-h-[90dvh] flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#1f2533]">
          <div>
            <h3 className="font-display font-bold text-lg text-[#f8fafc] flex items-center gap-2">
              <ClipboardPaste className="w-4 h-4 text-[#38bdf8]" aria-hidden="true" />
              Smart Paste dari UniteAPI ({playerIgn})
            </h3>
            <p className="text-xs text-[#9aa5b8] mt-0.5">
              Blok &amp; copy Season Pokemon atau blok Match History dari tab UniteAPI, lalu tempel di bawah.
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup Smart Paste"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded bg-[#141821] border border-[#5c6882] text-[#d4dce8] hover:text-[#f8fafc]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <label htmlFor="smart-paste-mode" className="text-[#d4dce8] font-semibold">
            Mode default untuk match yang di-paste
          </label>
          <select
            id="smart-paste-mode"
            value={pasteMode}
            onChange={(e) => setPasteMode(e.target.value as MatchMode)}
            className="h-9 px-2.5 rounded bg-[#141821] border border-[#5c6882] text-xs font-semibold text-[#f8fafc] sm:w-44"
          >
            {MATCH_MODE_LIST.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={7}
          aria-label="Teks statistik atau match history dari UniteAPI"
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={`Contoh Season Pokemon:\nZoroark\nGames Win%\n49 81.6\n\nContoh Match History:\n5 days ago\nTheia Sky Ruins\n5-stack\nGalarian Rapidash\n366 vs 627\n12 / 12 / 0\n147k 39% DMG\n86k 29% TKN\n12k 7% HEAL`}
          className="w-full p-3 rounded bg-[#141821] border border-[#5c6882] text-xs text-[#f8fafc] font-mono leading-relaxed resize-y"
        />

        {rawText.trim() && (
          <div className="p-3 rounded bg-[#141821] border border-[#1f2533] space-y-2 text-xs overflow-y-auto max-h-44">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold text-[#f8fafc]">Hasil Deteksi:</span>
              <span className="px-1.5 py-0.5 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[#4ade80]">
                {parsed.pokemonStats.length} Season Pokemon
              </span>
              <span className="px-1.5 py-0.5 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[#38bdf8]">
                {parsed.matches.length} Match
              </span>
              {parsed.profilePatch.guild && (
                <span className="px-1.5 py-0.5 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[#b794ff]">
                  Guild: {parsed.profilePatch.guild}
                </span>
              )}
              {parsed.profilePatch.masterPoints !== undefined && (
                <span className="px-1.5 py-0.5 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[#f5b951]">
                  {parsed.profilePatch.masterPoints} MP
                </span>
              )}
            </div>

            {parsed.pokemonStats.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {parsed.pokemonStats.slice(0, 8).map((s) => (
                  <span
                    key={s.slug}
                    className="inline-flex items-center gap-1 pr-2 rounded-[3px] bg-[#10131a] border border-[#1f2533] text-[10px] text-[#d4dce8]"
                  >
                    <PokemonAvatar slug={s.slug} size="xs" />
                    {POKEMON_BY_SLUG[s.slug]?.displayName} {s.games}G {s.winRate}%
                  </span>
                ))}
              </div>
            )}

            {parsed.matches.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {parsed.matches.slice(0, 8).map((m) => (
                  <span
                    key={m.id}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#10131a] border text-[10px] ${
                      m.result === 'win'
                        ? 'border-[#4ade80]/40 text-[#4ade80]'
                        : 'border-[#c82d42]/45 text-[#f88996]'
                    }`}
                  >
                    {m.result === 'win' ? 'W' : 'L'} · {POKEMON_BY_SLUG[m.pokemonSlug]?.displayName} ({m.mode})
                  </span>
                ))}
              </div>
            )}

            {parsed.warnings.map((w, i) => (
              <p key={i} className="text-[11px] text-[#f5b951]">
                {w}
              </p>
            ))}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[#1f2533]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] sm:min-h-[38px] px-3 py-1.5 rounded bg-[#141821] border border-[#5c6882] text-xs font-medium text-[#d4dce8]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!hasContent}
            onClick={() => {
              onApply(parsed, 'replace');
              onClose();
            }}
            className="min-h-[40px] sm:min-h-[38px] px-3 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] disabled:opacity-40 border border-[#5c6882] text-xs font-semibold text-[#f8fafc]"
          >
            Ganti Semua
          </button>
          <button
            type="button"
            disabled={!hasContent}
            onClick={() => {
              onApply(parsed, 'merge');
              onClose();
            }}
            className="min-h-[40px] sm:min-h-[38px] px-4 py-1.5 rounded bg-[#6d3be8] hover:bg-[#7b4df0] disabled:opacity-40 text-xs font-semibold text-white"
          >
            Terapkan (Gabung)
          </button>
        </div>
      </div>
    </div>
  );
}
