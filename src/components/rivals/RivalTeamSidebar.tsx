import { Download, Plus, RefreshCw, Search, Star, Upload, Users } from 'lucide-react';
import type { RefObject } from 'react';
import type { RivalTeam } from '../../types/rival';
import { PokemonAvatar } from '../PokemonAvatar';

interface RivalTeamSidebarProps {
  myTeam: RivalTeam;
  teams: RivalTeam[];
  selectedTeam: RivalTeam | undefined;
  search: string;
  onChangeSearch: (next: string) => void;
  onSelectTeam: (id: string) => void;
  onAddTeam: () => void;
  onExportJson: () => void;
  onImportJson: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onReloadSeed: () => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
}

export function RivalTeamSidebar({
  myTeam,
  teams,
  selectedTeam,
  search,
  onChangeSearch,
  onSelectTeam,
  onAddTeam,
  onExportJson,
  onImportJson,
  onReloadSeed,
  fileInputRef,
}: RivalTeamSidebarProps) {
  const filteredTeams = teams.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.tag.toLowerCase().includes(q) ||
      t.stage.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <div className="lg:hidden min-w-0 rounded-xl border border-[#252b3b] bg-[#13161d] p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-sm font-display font-bold text-slate-100 uppercase tracking-wider">
            Notes Tim LCQ ({teams.length + 1})
          </h1>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onReloadSeed}
              aria-label="Sinkron rivalTeams.json"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-[#1a1f2b] border border-[#3a4459] text-slate-200"
              title="Sinkron rivalTeams.json"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Import data tim JSON"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-[#1a1f2b] border border-[#3a4459] text-slate-200"
              title="Import JSON"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onExportJson}
              aria-label="Export data tim JSON"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-[#1a1f2b] border border-[#3a4459] text-slate-200"
              title="Export JSON"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onAddTeam}
              className="flex items-center gap-1 min-h-[38px] px-3 py-1 rounded-lg bg-purple-600 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Tambah Tim
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => onSelectTeam(myTeam.id)}
            className={`shrink-0 flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-bold ${
              selectedTeam?.id === myTeam.id
                ? 'bg-purple-600/25 border-purple-400 text-white'
                : 'bg-[#0c0e12] border-purple-500/35 text-purple-200'
            }`}
          >
            <Star className="w-3 h-3 fill-purple-400 text-purple-400" aria-hidden="true" />
            {myTeam.name}
          </button>
          {teams.map((t) => {
            const active = selectedTeam?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTeam(t.id)}
                className={`shrink-0 min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                  active
                    ? 'bg-[#1f2636] border-orange-400 text-white'
                    : 'bg-[#0c0e12] border-[#252b3b] text-slate-300'
                }`}
              >
                [{t.tag}] {t.name}
              </button>
            );
          })}
        </div>
      </div>

      <aside className="hidden lg:block min-w-0 rounded-xl border border-[#232836] bg-[#13161d] p-3.5 space-y-3">
        <div className="space-y-1.5 pb-3 border-b border-[#232836]">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-400">
            <Star className="w-3 h-3 fill-purple-400" aria-hidden="true" /> Tim Saya (Dipakai Live Draft Helper)
          </div>
          <button
            type="button"
            onClick={() => onSelectTeam(myTeam.id)}
            className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer ${
              selectedTeam?.id === myTeam.id
                ? 'bg-purple-500/15 border-purple-400'
                : 'bg-[#0c0e12] border-purple-500/35 hover:border-purple-400'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-xs text-white truncate">
                [{myTeam.tag}] {myTeam.name}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-600/30 text-purple-200 font-semibold">
                MY TEAM
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">5 Player Pool &amp; Strategi Tim</div>
          </button>
        </div>

        <div className="flex items-center justify-between">
          <h1 className="flex items-center gap-2 font-display font-bold text-base text-white">
            <Users className="w-4 h-4 text-slate-300" aria-hidden="true" /> Tim LCQ ({teams.length})
          </h1>
          <button
            type="button"
            onClick={onAddTeam}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Tambah
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            aria-label="Cari tim LCQ"
            value={search}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Cari tim..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-white focus:outline-none focus:border-slate-500"
          />
        </div>

        <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-0.5">
          {filteredTeams.map((t) => {
            const active = selectedTeam?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTeam(t.id)}
                className={`w-full text-left p-2.5 rounded-lg border transition cursor-pointer ${
                  active
                    ? 'bg-[#1c212e] border-purple-500/60'
                    : 'bg-[#0c0e12] border-[#232836] hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-xs text-white truncate">
                    [{t.tag}] {t.name}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1a1f2b] text-slate-300">
                    {t.threatLevel}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">{t.stage}</div>
                {((t.firstPickBans?.length || 0) > 0 || (t.secondPickBans?.length || 0) > 0) && (
                  <div className="mt-2 pt-1.5 border-t border-[#1e2330] space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="w-7 text-[10px] font-bold text-purple-400 shrink-0">1st</span>
                      <div className="flex items-center gap-1">
                        {[0, 1, 2].map((i) => {
                          const slug = t.firstPickBans?.[i];
                          return slug ? (
                            <PokemonAvatar key={slug} slug={slug} size="xs" />
                          ) : (
                            <span
                              key={i}
                              className="w-6 h-6 rounded-md border border-dashed border-[#262c3a] bg-[#0c0e12]"
                            />
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-7 text-[10px] font-bold text-orange-400 shrink-0">2nd</span>
                      <div className="flex items-center gap-1">
                        {[0, 1, 2].map((i) => {
                          const slug = t.secondPickBans?.[i];
                          return slug ? (
                            <PokemonAvatar key={slug} slug={slug} size="xs" />
                          ) : (
                            <span
                              key={i}
                              className="w-6 h-6 rounded-md border border-dashed border-[#262c3a] bg-[#0c0e12]"
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-[#232836] space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs text-slate-200 border border-[#2a3142] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" /> Import
            </button>
            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs text-slate-200 border border-[#2a3142] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export
            </button>
          </div>
          <button
            type="button"
            onClick={onReloadSeed}
            className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-[#0c0e12] hover:bg-[#1a1f2b] text-[11px] text-slate-400 hover:text-slate-200 border border-[#232836] cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" /> Sinkron rivalTeams.json
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={onImportJson}
            className="hidden"
          />
        </div>
      </aside>
    </>
  );
}
