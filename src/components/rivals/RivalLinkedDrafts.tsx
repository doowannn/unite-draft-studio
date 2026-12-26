import { ExternalLink } from 'lucide-react';
import type { SavedDraft } from '../../types/draft';
import type { RivalTeam } from '../../types/rival';
import { PokemonAvatar } from '../PokemonAvatar';

interface RivalLinkedDraftsProps {
  selectedTeam: RivalTeam;
  isMyTeam: boolean;
  linkedDrafts: SavedDraft[];
  sessionFilter: 'all' | 'prep' | 'scrim' | 'lcq';
  onChangeSessionFilter: (next: 'all' | 'prep' | 'scrim' | 'lcq') => void;
  onOpenDraftInSimulator: (draft: SavedDraft) => void;
}

export function RivalLinkedDrafts({
  selectedTeam,
  isMyTeam,
  linkedDrafts,
  sessionFilter,
  onChangeSessionFilter,
  onOpenDraftInSimulator,
}: RivalLinkedDraftsProps) {
  const filteredLinkedDrafts = linkedDrafts.filter((d) => {
    if (sessionFilter === 'all') return true;
    const tag = d.sessionTag || 'prep';
    return tag === sessionFilter;
  });

  return (
    <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display font-bold text-sm text-white">
          {isMyTeam
            ? `Semua Riwayat Draft & Match Log Singkong Keju (${linkedDrafts.length})`
            : `Riwayat Simulasi & Match Log vs ${selectedTeam.name} (${linkedDrafts.length})`}
        </h3>
        {linkedDrafts.length > 0 && (
          <div className="flex items-center gap-1 text-[11px]">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'prep', label: 'Prep' },
                { id: 'scrim', label: 'Scrim' },
                { id: 'lcq', label: 'LCQ Match' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onChangeSessionFilter(f.id)}
                className={`px-2 py-0.5 rounded border cursor-pointer ${
                  sessionFilter === f.id
                    ? 'bg-[#232938] border-slate-500 text-white font-semibold'
                    : 'bg-[#0c0e12] border-[#232836] text-slate-400 hover:text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {filteredLinkedDrafts.length === 0 ? (
        <p className="text-xs text-slate-400">
          {linkedDrafts.length === 0
            ? `Belum ada draft yang ditautkan ke ${selectedTeam.name}.`
            : 'Tidak ada draft pada kategori filter ini.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filteredLinkedDrafts.map((d) => {
            const tag = d.sessionTag || 'prep';
            const tagMeta =
              tag === 'lcq'
                ? { label: 'LCQ MATCH', cls: 'bg-purple-500/20 text-purple-200 border-purple-500/40' }
                : tag === 'scrim'
                ? { label: 'SCRIM', cls: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40' }
                : { label: 'PREP', cls: 'bg-[#1a1f2b] text-slate-300 border-[#2d3548]' };
            const wins = d.sets.filter((s) => s.result === 'win').length;
            const losses = d.sets.filter((s) => s.result === 'loss').length;
            const hasRecord = wins > 0 || losses > 0;
            const resolvedMySide = d.myTeamSide ?? (d.leftRivalId ? 'right' : 'left');

            return (
              <div key={d.id} className="p-3 rounded-lg bg-[#0c0e12] border border-[#232836] space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${tagMeta.cls}`}>
                        {tagMeta.label}
                      </span>
                      {hasRecord && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            wins > losses
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : losses > wins
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {wins}W - {losses}L
                        </span>
                      )}
                      <span className="text-xs font-bold text-white truncate">{d.draftName}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {d.leftTeamName} vs {d.rightTeamName} · {d.sets.length} Set ·{' '}
                      {d.mode === 'fearless' ? 'Fearless' : 'Normal'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDraftInSimulator(d)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs text-white border border-[#2a3142] cursor-pointer shrink-0"
                  >
                    <ExternalLink className="w-3 h-3" aria-hidden="true" /> Buka
                  </button>
                </div>

                <div className="space-y-1 pt-1.5 border-t border-[#1c2130]">
                  {d.sets.map((s) => {
                    const ourPicks = (
                      resolvedMySide === 'left' ? s.leftPicks : s.rightPicks
                    ).filter((slug): slug is string => Boolean(slug));
                    return (
                      <div key={s.id} className="text-[10px] space-y-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-300">{s.name}</span>
                            {s.result && (
                              <span
                                className={`px-1 py-0.5 rounded text-[9px] font-bold ${
                                  s.result === 'win'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-rose-500/20 text-rose-300'
                                }`}
                              >
                                {s.result === 'win' ? 'WIN' : 'LOSS'}
                                {s.finalScore ? ` ${s.finalScore.left}-${s.finalScore.right}` : ''}
                              </span>
                            )}
                          </div>
                          {ourPicks.length > 0 && (
                            <div className="flex items-center gap-0.5">
                              {ourPicks.map((slug) => (
                                <PokemonAvatar key={slug} slug={slug} size="xs" />
                              ))}
                            </div>
                          )}
                        </div>
                        {s.setNote && (
                          <p className="text-[10px] text-slate-400 truncate">Catatan: {s.setNote}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
