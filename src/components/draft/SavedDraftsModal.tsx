import { Trash2, X } from 'lucide-react';
import type { SavedDraft } from '../../types/draft';

interface SavedDraftsModalProps {
  savedDrafts: SavedDraft[];
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
  onClose: () => void;
}

export function SavedDraftsModal({
  savedDrafts,
  onLoadDraft,
  onDeleteDraft,
  onClose,
}: SavedDraftsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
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
            aria-label="Tutup riwayat draft"
            onClick={onClose}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white bg-[#1a1f2b] border border-[#3a4459]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-y-auto mt-3 space-y-2 flex-1">
          {savedDrafts.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Belum ada draft tersimpan.
            </p>
          ) : (
            savedDrafts.map((d) => {
              const tag = d.sessionTag || 'prep';
              const wins = d.sets.filter((s) => s.result === 'win').length;
              const losses = d.sets.filter((s) => s.result === 'loss').length;
              return (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#0c0e12] border border-[#232836]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#1a1f2b] border border-[#2d3548] text-slate-300 uppercase">
                        {tag === 'lcq' ? 'LCQ MATCH' : tag}
                      </span>
                      {(wins > 0 || losses > 0) && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            wins >= losses
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {wins}W-{losses}L
                        </span>
                      )}
                      <span className="text-sm font-bold text-white truncate">
                        {d.draftName}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {d.leftTeamName} vs {d.rightTeamName} · {d.sets.length} Set ·{' '}
                      {d.mode === 'fearless' ? 'All-Star Fearless' : 'Normal'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadDraft(d)}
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
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
