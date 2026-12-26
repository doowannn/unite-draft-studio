import {
  ArrowLeftRight,
  Download,
  FilePlus2,
  FolderOpen,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { DraftMode, DraftSet } from '../../types/draft';

interface DraftToolbarProps {
  draftName: string;
  onDraftNameChange: (name: string) => void;
  mode: DraftMode;
  onModeChange: (mode: DraftMode) => void;
  sets: DraftSet[];
  activeSetIdx: number;
  activeSetName: string;
  onSelectSet: (idx: number) => void;
  onAddSet: () => void;
  onDeleteSet: () => void;
  historyLength: number;
  isDraftDirty: boolean;
  savedDraftsCount: number;
  showMobileActions: boolean;
  onToggleMobileActions: () => void;
  onCloseMobileActions: () => void;
  onSwapSides: () => void;
  onUndo: () => void;
  onResetSet: () => void;
  onNewDraft: () => void;
  onSaveDraft: () => void;
  onOpenHistory: () => void;
  onDownloadPng: () => void;
}

export function DraftToolbar({
  draftName,
  onDraftNameChange,
  mode,
  onModeChange,
  sets,
  activeSetIdx,
  activeSetName,
  onSelectSet,
  onAddSet,
  onDeleteSet,
  historyLength,
  isDraftDirty,
  savedDraftsCount,
  showMobileActions,
  onToggleMobileActions,
  onCloseMobileActions,
  onSwapSides,
  onUndo,
  onResetSet,
  onNewDraft,
  onSaveDraft,
  onOpenHistory,
  onDownloadPng,
}: DraftToolbarProps) {
  const btnSecondary =
    'flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141821] hover:bg-[#1b212e] text-xs text-[#d4dce8] border border-[#5c6882] shrink-0 transition-colors';

  return (
    <div className="rounded-md border border-[#1f2533] bg-[#10131a] px-2.5 sm:px-3 py-2 mb-2.5 space-y-2 md:space-y-0">
      <div className="flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-2">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <input
              type="text"
              aria-label="Nama sesi draft"
              value={draftName}
              onChange={(e) => onDraftNameChange(e.target.value)}
              placeholder="Nama draft..."
              className="flex-1 sm:flex-none h-10 md:h-auto px-2.5 py-1.5 rounded bg-[#141821] border border-[#5c6882] text-xs font-medium text-[#f8fafc] sm:w-44"
            />

            <select
              aria-label="Mode draft"
              value={mode}
              onChange={(e) => onModeChange(e.target.value as DraftMode)}
              className="h-10 md:h-auto px-2 py-1.5 rounded bg-[#141821] border border-[#5c6882] text-xs text-[#d4dce8] shrink-0"
            >
              <option value="fearless">All-Star (Fearless)</option>
              <option value="normal">Normal Draft</option>
            </select>
          </div>

          <div className="h-4 w-px bg-[#1f2533] hidden sm:block" />

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:flex-wrap">
            {sets.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSet(idx)}
                className={`flex items-center gap-1 min-h-[36px] md:min-h-0 px-2.5 py-1 rounded text-xs font-semibold shrink-0 transition-colors ${
                  idx === activeSetIdx
                    ? 'bg-[#1b212e] text-[#f8fafc] border border-[#64748b]'
                    : 'bg-[#141821] text-[#9aa5b8] border border-[#1f2533] hover:text-[#f8fafc]'
                }`}
              >
                <span>{s.name}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={onAddSet}
              className="flex items-center gap-1 min-h-[36px] md:min-h-0 px-2.5 py-1 rounded bg-[#141821] hover:bg-[#1b212e] text-xs text-[#d4dce8] border border-[#5c6882] shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Set
            </button>
            {sets.length > 1 && (
              <button
                type="button"
                onClick={onDeleteSet}
                aria-label={`Hapus ${activeSetName}`}
                className="min-h-[36px] min-w-[36px] md:min-h-0 md:min-w-0 flex items-center justify-center p-1.5 rounded bg-[#141821] hover:bg-[#c82d42]/20 text-[#9aa5b8] hover:text-[#f88996] border border-[#5c6882] shrink-0"
                title="Hapus set"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="md:hidden space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={historyLength === 0}
              className="flex items-center justify-center gap-1 h-10 px-2 rounded bg-[#141821] disabled:opacity-40 text-xs font-medium text-[#d4dce8] border border-[#5c6882]"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" /> Undo
            </button>
            <button
              type="button"
              onClick={onSaveDraft}
              title={
                isDraftDirty
                  ? 'Ada perubahan draft yang belum disimpan ke Riwayat / Cloud'
                  : 'Simpan draft'
              }
              className="relative flex items-center justify-center gap-1 h-10 px-2 rounded bg-[#6d3be8] hover:bg-[#7b4df0] text-xs font-semibold text-white"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" /> Simpan
              {isDraftDirty && (
                <span
                  aria-label="Belum disimpan"
                  className="w-2 h-2 rounded-full bg-[#f5b951] shrink-0"
                />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenHistory}
              className="flex items-center justify-center gap-1 h-10 px-2 rounded bg-[#141821] text-xs font-medium text-[#d4dce8] border border-[#5c6882]"
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" /> ({savedDraftsCount})
            </button>
            <button
              type="button"
              aria-expanded={showMobileActions}
              onClick={onToggleMobileActions}
              className={`flex items-center justify-center gap-1 h-10 px-2 rounded text-xs font-medium border ${
                showMobileActions
                  ? 'bg-[#1b212e] border-[#b794ff] text-[#f8fafc]'
                  : 'bg-[#141821] border-[#5c6882] text-[#d4dce8]'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" aria-hidden="true" /> Aksi
            </button>
          </div>

          {showMobileActions && (
            <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#1f2533]">
              <button
                type="button"
                onClick={() => {
                  onSwapSides();
                  onCloseMobileActions();
                }}
                className="flex items-center justify-center gap-1.5 h-10 px-2 rounded bg-[#141821] text-xs font-medium text-[#d4dce8] border border-[#5c6882]"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" /> Tukar Sisi
              </button>
              <button
                type="button"
                onClick={() => {
                  onNewDraft();
                  onCloseMobileActions();
                }}
                className="flex items-center justify-center gap-1.5 h-10 px-2 rounded bg-[#141821] text-xs font-medium text-[#d4dce8] border border-[#5c6882]"
              >
                <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" /> Draft Baru
              </button>
              <button
                type="button"
                onClick={() => {
                  onDownloadPng();
                  onCloseMobileActions();
                }}
                className="flex items-center justify-center gap-1.5 h-10 px-2 rounded bg-[#141821] text-xs font-medium text-[#d4dce8] border border-[#5c6882]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export PNG
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSet();
                  onCloseMobileActions();
                }}
                className="flex items-center justify-center gap-1.5 h-10 px-2 rounded bg-[#c82d42]/15 text-xs font-semibold text-[#f88996] border border-[#c82d42]/50"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Reset Set
              </button>
            </div>
          )}
        </div>

        <div className="hidden md:flex items-center gap-1.5">
          <button type="button" onClick={onSwapSides} className={btnSecondary}>
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" /> Tukar Sisi
          </button>
          <button
            type="button"
            onClick={onUndo}
            disabled={historyLength === 0}
            className={`${btnSecondary} disabled:opacity-40`}
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" /> Undo
          </button>
          <button
            type="button"
            onClick={onResetSet}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141821] hover:bg-[#c82d42]/20 hover:text-[#f88996] text-xs text-[#d4dce8] border border-[#5c6882] shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Reset
          </button>
          <button
            type="button"
            onClick={onNewDraft}
            className={btnSecondary}
            title="Mulai sesi draft baru tanpa menimpa riwayat tersimpan"
          >
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" /> Baru
          </button>
          <button
            type="button"
            onClick={onSaveDraft}
            title={
              isDraftDirty
                ? 'Ada perubahan draft yang belum disimpan ke Riwayat / Cloud'
                : 'Simpan draft'
            }
            className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#6d3be8] hover:bg-[#7b4df0] text-xs font-semibold text-white shrink-0 transition-colors"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" /> Simpan
            {isDraftDirty && (
              <span
                aria-label="Belum disimpan"
                className="w-2 h-2 rounded-full bg-[#f5b951] shrink-0"
              />
            )}
          </button>
          <button type="button" onClick={onOpenHistory} className={btnSecondary}>
            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" /> Riwayat ({savedDraftsCount})
          </button>
          <button type="button" onClick={onDownloadPng} className={btnSecondary}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> PNG
          </button>
        </div>
      </div>
    </div>
  );
}
