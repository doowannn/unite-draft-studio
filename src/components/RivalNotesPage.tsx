import { useRef, useState } from 'react';
import {
  Copy,
  Download,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { POKEMON_BY_SLUG } from '../data/pokemonCatalog';
import type { SavedDraft } from '../types/draft';
import type { PlayerRole, RivalPlayer, RivalTeam, ThreatLevel } from '../types/rival';
import {
  downloadJsonFile,
  formatRivalForDiscord,
  getSeedRivalTeams,
  normalizeRivalTeam,
  safeCopyText,
} from '../utils/storage';
import { PokemonAvatar } from './PokemonAvatar';
import { PokemonMultiPickerModal } from './PokemonMultiPickerModal';

interface RivalNotesPageProps {
  myTeam: RivalTeam;
  onChangeMyTeam: (next: RivalTeam) => void;
  teams: RivalTeam[];
  savedDrafts: SavedDraft[];
  onChangeTeams: (next: RivalTeam[]) => void;
  onOpenDraftInSimulator: (draft: SavedDraft) => void;
  onNotify: (msg: string) => void;
}

const PLAYER_ROLES: PlayerRole[] = [
  'Supporter',
  'Top Lane',
  'Jungle',
  'Bottom Lane',
  'Defender',
  'Flex',
];

function createEmptyRivalTeam(): RivalTeam {
  const defaultRoles: PlayerRole[] = ['Supporter', 'Top Lane', 'Jungle', 'Bottom Lane', 'Defender'];
  return {
    id: `rival-${Date.now()}`,
    name: 'Tim Baru',
    tag: 'NEW',
    stage: 'LCQ',
    threatLevel: 'Medium',
    players: ([1, 2, 3, 4, 5] as const).map((slotNumber, idx) => ({
      id: `p-${Date.now()}-${slotNumber}`,
      slotNumber,
      ign: `Player ${slotNumber}`,
      role: defaultRoles[idx],
      priorityPicks: {
        mustBan: [],
        primary: [],
        comfort: [],
      },
      playerNotes: '',
    })),
    targetBans: [],
    firstPickBans: [],
    secondPickBans: [],
    draftHabits: '',
    inGameHabits: '',
    firstPickPlan: '',
    secondPickPlan: '',
    counterPlan: '',
    updatedAt: new Date().toISOString(),
  };
}

type PickerTarget =
  | { kind: 'firstPickBans' }
  | { kind: 'secondPickBans' }
  | { kind: 'player'; playerId: string; tier: 'mustBan' | 'primary' | 'comfort'; title: string };

export function RivalNotesPage({
  myTeam,
  onChangeMyTeam,
  teams,
  savedDrafts,
  onChangeTeams,
  onOpenDraftInSimulator,
  onNotify,
}: RivalNotesPageProps) {
  const [selectedId, setSelectedId] = useState<string>(() => myTeam.id);
  const [search, setSearch] = useState('');
  const [sessionFilter, setSessionFilter] = useState<'all' | 'prep' | 'scrim' | 'lcq'>('all');
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isMyTeamSelected = selectedId === myTeam.id;
  const selectedTeam = isMyTeamSelected
    ? myTeam
    : teams.find((t) => t.id === selectedId) || teams[0] || myTeam;

  const filteredTeams = teams.filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.tag.toLowerCase().includes(q) ||
      t.stage.toLowerCase().includes(q)
    );
  });

  const updateSelectedTeam = (updater: (team: RivalTeam) => RivalTeam) => {
    if (!selectedTeam) return;
    if (selectedTeam.id === myTeam.id) {
      onChangeMyTeam({ ...updater(myTeam), isMyTeam: true, updatedAt: new Date().toISOString() });
      return;
    }
    onChangeTeams(
      teams.map((t) =>
        t.id === selectedTeam.id
          ? { ...updater(t), updatedAt: new Date().toISOString() }
          : t
      )
    );
  };

  const updatePlayer = (playerId: string, updater: (p: RivalPlayer) => RivalPlayer) => {
    updateSelectedTeam((team) => ({
      ...team,
      players: team.players.map((pl) => (pl.id === playerId ? updater(pl) : pl)),
    }));
  };

  const handleAddTeam = () => {
    const created = createEmptyRivalTeam();
    onChangeTeams([created, ...teams]);
    setSelectedId(created.id);
    onNotify('Tim LCQ baru ditambahkan.');
  };

  const handleDeleteTeam = (id: string) => {
    const target = teams.find((t) => t.id === id);
    if (!window.confirm(`Hapus catatan tim "${target?.name || id}" secara permanen?`)) return;
    const next = teams.filter((t) => t.id !== id);
    onChangeTeams(next);
    if (selectedId === id) setSelectedId(next[0]?.id || myTeam.id);
    onNotify('Tim LCQ dihapus.');
  };

  const handleExportJson = () => {
    downloadJsonFile('lcq-rival-teams.json', teams);
    onNotify('Data Tim LCQ diekspor ke JSON.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error('Invalid JSON');
        const map = new Map<string, RivalTeam>();
        for (const t of teams) map.set(t.id, t);
        let validCount = 0;
        let firstImportedId = '';
        for (const rawTeam of parsed) {
          if (rawTeam && typeof rawTeam === 'object' && typeof rawTeam.name === 'string' && rawTeam.name.trim()) {
            const normalized = normalizeRivalTeam(rawTeam as Partial<RivalTeam>);
            map.set(normalized.id, normalized);
            if (!firstImportedId) firstImportedId = normalized.id;
            validCount++;
          }
        }
        if (validCount === 0) throw new Error('No valid teams');
        onChangeTeams(Array.from(map.values()));
        if (firstImportedId) setSelectedId(firstImportedId);
        onNotify(`Berhasil mengimpor ${validCount} tim.`);
      } catch {
        onNotify('Format file JSON tidak valid.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReloadSeed = () => {
    if (
      !window.confirm(
        'Sinkronkan ulang dari rivalTeams.json? Catatan tim bawaan (Bocchi & Markgods) yang sudah diedit akan ditimpa ke versi seed.'
      )
    ) {
      return;
    }
    const seeded = getSeedRivalTeams();
    const map = new Map<string, RivalTeam>();
    for (const t of teams) map.set(t.id, t);
    for (const s of seeded) map.set(s.id, s);
    onChangeTeams(Array.from(map.values()));
    if (seeded[0]?.id) setSelectedId(seeded[0].id);
    onNotify('Data dari rivalTeams.json berhasil disinkronkan.');
  };

  const handleCopyDiscord = async () => {
    if (!selectedTeam) return;
    const ok = await safeCopyText(formatRivalForDiscord(selectedTeam));
    onNotify(ok ? 'Ringkasan scouting disalin ke clipboard.' : 'Gagal menyalin ke clipboard.');
  };

  const linkedDrafts = selectedTeam
    ? savedDrafts.filter(
        (d) =>
          selectedTeam.id === myTeam.id ||
          d.linkedRivalId === selectedTeam.id ||
          d.leftRivalId === selectedTeam.id ||
          d.rightRivalId === selectedTeam.id
      )
    : [];

  const filteredLinkedDrafts = linkedDrafts.filter((d) => {
    if (sessionFilter === 'all') return true;
    const tag = d.sessionTag || 'prep';
    return tag === sessionFilter;
  });

  const getPickerSelected = (): string[] => {
    if (!selectedTeam || !pickerTarget) return [];
    if (pickerTarget.kind === 'firstPickBans') return selectedTeam.firstPickBans || [];
    if (pickerTarget.kind === 'secondPickBans') return selectedTeam.secondPickBans || [];
    const pl = selectedTeam.players.find((p) => p.id === pickerTarget.playerId);
    return pl ? pl.priorityPicks[pickerTarget.tier] : [];
  };

  const setPickerSelected = (next: string[]) => {
    if (!pickerTarget) return;
    if (pickerTarget.kind === 'firstPickBans') {
      updateSelectedTeam((t) => ({ ...t, firstPickBans: next }));
    } else if (pickerTarget.kind === 'secondPickBans') {
      updateSelectedTeam((t) => ({ ...t, secondPickBans: next }));
    } else {
      updatePlayer(pickerTarget.playerId, (pl) => ({
        ...pl,
        priorityPicks: {
          ...pl.priorityPicks,
          [pickerTarget.tier]: next,
        },
      }));
    }
  };

  return (
    <div className="max-w-[1520px] mx-auto px-3 sm:px-4 py-3 sm:py-5 grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-4 sm:gap-5 items-start">
      {/* Mobile Horizontal Team Selector Strip (lg:hidden) */}
      <div className="lg:hidden min-w-0 rounded-xl border border-[#252b3b] bg-[#13161d] p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-sm font-display font-bold text-slate-100 uppercase tracking-wider">
            Notes Tim LCQ ({teams.length + 1})
          </h1>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleReloadSeed}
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
              onClick={handleExportJson}
              aria-label="Export data tim JSON"
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-[#1a1f2b] border border-[#3a4459] text-slate-200"
              title="Export JSON"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleAddTeam}
              className="flex items-center gap-1 min-h-[38px] px-3 py-1 rounded-lg bg-purple-600 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Tambah Tim
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedId(myTeam.id)}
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
                onClick={() => setSelectedId(t.id)}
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

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block min-w-0 rounded-xl border border-[#232836] bg-[#13161d] p-3.5 space-y-3">
        {/* Pinned My Team: Singkong Keju */}
        <div className="space-y-1.5 pb-3 border-b border-[#232836]">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-400">
            <Star className="w-3 h-3 fill-purple-400" /> Tim Saya (Dipakai Live Draft Helper)
          </div>
          <button
            type="button"
            onClick={() => setSelectedId(myTeam.id)}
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
            <div className="text-[11px] text-slate-400 mt-0.5">
              5 Player Pool & Strategi Tim
            </div>
          </button>
        </div>

        <div className="flex items-center justify-between">
          <h1 className="flex items-center gap-2 font-display font-bold text-base text-white">
            <Users className="w-4 h-4 text-slate-300" aria-hidden="true" /> Tim LCQ ({teams.length})
          </h1>
          <button
            type="button"
            onClick={handleAddTeam}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
                onClick={() => setSelectedId(t.id)}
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
              <Upload className="w-3.5 h-3.5" /> Import
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs text-slate-200 border border-[#2a3142] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export
            </button>
          </div>
          <button
            type="button"
            onClick={handleReloadSeed}
            className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-md bg-[#0c0e12] hover:bg-[#1a1f2b] text-[11px] text-slate-400 hover:text-slate-200 border border-[#232836] cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" /> Sinkron rivalTeams.json
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />
        </div>
      </aside>

      {/* Main Editor */}
      {selectedTeam ? (
        <div className="space-y-4 min-w-0">
          <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 flex-1">
                <div className="sm:col-span-2">
                  <label htmlFor="rival-team-name" className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                    Nama Tim
                  </label>
                  <input
                    id="rival-team-name"
                    type="text"
                    value={selectedTeam.name}
                    onChange={(e) => updateSelectedTeam((t) => ({ ...t, name: e.target.value }))}
                    className="w-full h-10 sm:h-auto px-3 py-1.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-sm font-display font-bold text-white"
                  />
                </div>
                <div>
                  <label htmlFor="rival-team-tag" className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                    Tag
                  </label>
                  <input
                    id="rival-team-tag"
                    type="text"
                    value={selectedTeam.tag}
                    onChange={(e) =>
                      updateSelectedTeam((t) => ({ ...t, tag: e.target.value.toUpperCase() }))
                    }
                    className="w-full h-10 sm:h-auto px-3 py-1.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-sm font-bold text-white uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="rival-team-stage" className="text-[10px] uppercase tracking-wider text-slate-400 block mb-1">
                    Stage / Threat
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="rival-team-stage"
                      type="text"
                      value={selectedTeam.stage}
                      onChange={(e) => updateSelectedTeam((t) => ({ ...t, stage: e.target.value }))}
                      className="w-full h-10 sm:h-auto px-2 py-1.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-slate-200"
                    />
                    <select
                      aria-label="Tingkat ancaman tim"
                      value={selectedTeam.threatLevel}
                      onChange={(e) =>
                        updateSelectedTeam((t) => ({
                          ...t,
                          threatLevel: e.target.value as ThreatLevel,
                        }))
                      }
                      className="h-10 sm:h-auto px-2 py-1.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-slate-200"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyDiscord}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-[#232938] text-xs font-medium text-slate-200 border border-[#2a3142] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Salin
                </button>
                {selectedTeam.id !== myTeam.id && (
                  <button
                    type="button"
                    aria-label={`Hapus tim ${selectedTeam.name}`}
                    onClick={() => handleDeleteTeam(selectedTeam.id)}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#1a1f2b] hover:bg-red-950/60 text-slate-300 hover:text-red-300 border border-[#3a4459]"
                    title="Hapus tim"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#252b3b] space-y-3">
              {(
                [
                  {
                    kind: 'firstPickBans' as const,
                    label: 'Target Bans: First Pick (Tim Ungu)',
                    border: 'border-purple-500/35',
                    text: 'text-purple-400',
                    btn: 'bg-purple-600 hover:bg-purple-500 text-white',
                    list: selectedTeam.firstPickBans || [],
                  },
                  {
                    kind: 'secondPickBans' as const,
                    label: 'Target Bans: Second Pick (Tim Oren)',
                    border: 'border-orange-500/35',
                    text: 'text-orange-400',
                    btn: 'bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold',
                    list: selectedTeam.secondPickBans || [],
                  },
                ]
              ).map((row) => (
                <div
                  key={row.kind}
                  className={`p-3 rounded-lg bg-[#0c0e12] border ${row.border} space-y-2.5`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`flex items-center gap-1.5 text-xs font-semibold ${row.text}`}>
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> {row.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPickerTarget({ kind: row.kind })}
                      className={`flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${row.btn}`}
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Pilih Ban
                    </button>
                  </div>

                  {/* Responsive Ban Slots: 1-col on phone, strictly 3-col on sm+ */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[0, 1, 2].map((slotIdx) => {
                      const slug = row.list[slotIdx];
                      const p = slug ? POKEMON_BY_SLUG[slug] : null;
                      return (
                        <div
                          key={slotIdx}
                          className="relative flex items-center gap-2 rounded-lg bg-[#13161d] border border-[#252b3b] hover:border-slate-500 transition min-h-[56px]"
                        >
                          <button
                            type="button"
                            onClick={() => setPickerTarget({ kind: row.kind })}
                            className="flex-1 flex items-center gap-2.5 px-3 py-2 text-left min-w-0"
                          >
                            {p ? (
                              <>
                                <PokemonAvatar slug={p.slug} size="md" />
                                <div className="min-w-0 flex-1">
                                  <div className="text-[10px] text-slate-400 font-semibold uppercase">
                                    Ban {slotIdx + 1}
                                  </div>
                                  <div className="text-xs font-bold text-white truncate">
                                    {p.displayName}
                                  </div>
                                </div>
                              </>
                            ) : (
                              <div className="w-full flex items-center justify-center gap-1.5 text-xs text-slate-400 py-1.5">
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Ban {slotIdx + 1}
                              </div>
                            )}
                          </button>
                          {p && (
                            <button
                              type="button"
                              aria-label={`Hapus ban ${p.displayName}`}
                              onClick={() =>
                                updateSelectedTeam((t) => ({
                                  ...t,
                                  [row.kind]: (t[row.kind] || []).filter((s) => s !== slug),
                                }))
                              }
                              className="mr-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-md bg-[#0c0e12] text-slate-300 hover:text-red-400 border border-[#252b3b]"
                              title="Hapus ban"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5 Players & Priority Pick: Mobile Stacked Cards (lg:hidden) + Desktop 3-Column Table (hidden lg:block) */}
          <div className="rounded-xl border border-[#252b3b] bg-[#13161d] p-3.5 sm:p-4">
            <h3 className="font-display font-bold text-base text-white mb-3">
              Daftar 5 Player &amp; Tabel Priority Pick (Supp · Top · Jungle · Bottom · Defender)
            </h3>

            {/* Mobile Stacked Player Cards (zero horizontal scroll) */}
            <div className="lg:hidden space-y-3">
              {selectedTeam.players.map((pl) => {
                const tiers =
                  selectedTeam.id === myTeam.id
                    ? ([
                        { key: 'mustBan', short: 'MAIN', full: 'Signature / Main Pick', color: 'text-purple-400' },
                        { key: 'primary', short: 'PRIO', full: 'Priority Pick', color: 'text-orange-400' },
                        { key: 'comfort', short: 'FLEX', full: 'Comfort / Flex', color: 'text-slate-300' },
                      ] as const)
                    : ([
                        { key: 'mustBan', short: 'BAN', full: 'Must Ban', color: 'text-red-400' },
                        { key: 'primary', short: 'PRIO', full: 'Priority Pick', color: 'text-orange-400' },
                        { key: 'comfort', short: 'FLEX', full: 'Comfort / Flex', color: 'text-slate-300' },
                      ] as const);

                return (
                  <div
                    key={`m-${pl.id}`}
                    className="p-3 rounded-lg bg-[#0c0e12] border border-[#252b3b] space-y-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-[#1a1f2b] text-[11px] font-bold text-slate-300 flex items-center justify-center shrink-0">
                        {pl.slotNumber}
                      </span>
                      <input
                        type="text"
                        aria-label={`IGN Player ${pl.slotNumber}`}
                        value={pl.ign}
                        onChange={(e) =>
                          updatePlayer(pl.id, (p) => ({ ...p, ign: e.target.value }))
                        }
                        placeholder={`IGN Player ${pl.slotNumber}`}
                        className="flex-1 min-w-0 h-10 px-2.5 rounded-lg bg-[#13161d] border border-[#3a4459] text-sm font-semibold text-white"
                      />
                      <select
                        aria-label={`Role Player ${pl.slotNumber}`}
                        value={pl.role}
                        onChange={(e) =>
                          updatePlayer(pl.id, (p) => ({
                            ...p,
                            role: e.target.value as PlayerRole,
                          }))
                        }
                        className="h-10 px-2 rounded-lg bg-[#13161d] border border-[#3a4459] text-xs font-medium text-slate-100 shrink-0"
                      >
                        {PLAYER_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      {tiers.map(({ key, short, full, color }) => {
                        const list = pl.priorityPicks[key];
                        return (
                          <div key={key} className="flex items-start gap-2">
                            <span
                              className={`w-10 pt-3 text-[10px] font-bold uppercase tracking-wider shrink-0 ${color}`}
                            >
                              {short}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5 flex-1">
                              {list.map((slug) => (
                                <div key={slug} className="relative">
                                  <PokemonAvatar slug={slug} size="md" />
                                  <button
                                    type="button"
                                    aria-label={`Hapus ${POKEMON_BY_SLUG[slug]?.displayName || slug} dari ${full}`}
                                    onClick={() =>
                                      updatePlayer(pl.id, (p) => ({
                                        ...p,
                                        priorityPicks: {
                                          ...p.priorityPicks,
                                          [key]: p.priorityPicks[key].filter((s) => s !== slug),
                                        },
                                      }))
                                    }
                                    className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#13161d] border border-slate-400 text-slate-100 flex items-center justify-center"
                                  >
                                    <X className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                aria-label={`Tambah ${full} untuk ${pl.ign || `Player ${pl.slotNumber}`}`}
                                onClick={() =>
                                  setPickerTarget({
                                    kind: 'player',
                                    playerId: pl.id,
                                    tier: key,
                                    title: `${pl.ign || `Player ${pl.slotNumber}`}: ${full}`,
                                  })
                                }
                                className="w-11 h-11 rounded-lg border border-dashed border-[#4b566e] text-slate-300 flex items-center justify-center"
                              >
                                <Plus className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <textarea
                      rows={3}
                      aria-label={`Catatan Player ${pl.slotNumber}`}
                      value={pl.playerNotes}
                      onChange={(e) =>
                        updatePlayer(pl.id, (p) => ({ ...p, playerNotes: e.target.value }))
                      }
                      placeholder="Catat kebiasaan lane, item favorit, timing rotasi, posisi teamfight..."
                      className="w-full px-3 py-2 rounded-lg bg-[#13161d] border border-[#3a4459] text-sm text-slate-200 leading-relaxed resize-y"
                    />
                  </div>
                );
              })}
            </div>

            {/* Desktop 3-Column Table (hidden lg:block) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-[#232836] text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3 w-44">Player & Role</th>
                    <th className="py-2 px-3 w-[360px]">Priority Pick Pool</th>
                    <th className="py-2 pl-3">Catatan Player</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232836] text-xs">
                  {selectedTeam.players.map((pl) => (
                    <tr key={pl.id} className="align-top">
                      {/* Column 1: Player & Role */}
                      <td className="py-3 pr-3 space-y-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded bg-[#1a1f2b] text-[10px] font-bold text-slate-400 flex items-center justify-center shrink-0">
                            {pl.slotNumber}
                          </span>
                          <input
                            type="text"
                            value={pl.ign}
                            onChange={(e) =>
                              updatePlayer(pl.id, (p) => ({ ...p, ign: e.target.value }))
                            }
                            placeholder={`IGN Player ${pl.slotNumber}`}
                            className="w-full px-2.5 py-1.5 rounded bg-[#0c0e12] border border-[#232836] text-xs font-semibold text-white focus:outline-none focus:border-slate-500"
                          />
                        </div>
                        <select
                          value={pl.role}
                          onChange={(e) =>
                            updatePlayer(pl.id, (p) => ({
                              ...p,
                              role: e.target.value as PlayerRole,
                            }))
                          }
                          className="w-full px-2.5 py-1.5 rounded bg-[#0c0e12] border border-[#232836] text-xs font-medium text-slate-200"
                        >
                          {PLAYER_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Column 2: Compact & Bigger Priority Pick Pool */}
                      <td className="py-3 px-3">
                        <div className="space-y-1.5">
                          {(selectedTeam.id === myTeam.id
                            ? ([
                                { key: 'mustBan', short: 'MAIN', full: 'Signature / Main Pick', color: 'text-purple-400' },
                                { key: 'primary', short: 'PRIO', full: 'Priority Pick', color: 'text-orange-400' },
                                { key: 'comfort', short: 'FLEX', full: 'Comfort / Flex', color: 'text-slate-400' },
                              ] as const)
                            : ([
                                { key: 'mustBan', short: 'BAN', full: 'Must Ban', color: 'text-red-400' },
                                { key: 'primary', short: 'PRIO', full: 'Priority Pick', color: 'text-orange-400' },
                                { key: 'comfort', short: 'FLEX', full: 'Comfort / Flex', color: 'text-slate-400' },
                              ] as const)
                          ).map(({ key, short, full, color }) => {
                            const list = pl.priorityPicks[key];
                            return (
                              <div key={key} className="flex items-center gap-1.5">
                                <span
                                  className={`w-9 text-[10px] font-bold uppercase tracking-wider shrink-0 ${color}`}
                                >
                                  {short}
                                </span>
                                <div className="flex flex-wrap items-center gap-1">
                                  {list.map((slug) => (
                                    <div key={slug} className="relative group">
                                      <PokemonAvatar slug={slug} size="md" />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updatePlayer(pl.id, (p) => ({
                                            ...p,
                                            priorityPicks: {
                                              ...p.priorityPicks,
                                              [key]: p.priorityPicks[key].filter((s) => s !== slug),
                                            },
                                          }))
                                        }
                                        className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0c0e12] border border-slate-600 text-slate-300 hover:text-red-400 flex sm:hidden sm:group-hover:flex items-center justify-center cursor-pointer"
                                      >
                                        <X className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPickerTarget({
                                        kind: 'player',
                                        playerId: pl.id,
                                        tier: key,
                                        title: `${pl.ign || `Player ${pl.slotNumber}`}: ${full}`,
                                      })
                                    }
                                    className="w-10 h-10 rounded-lg border border-dashed border-[#2d3548] hover:border-slate-400 text-slate-500 hover:text-slate-200 flex items-center justify-center cursor-pointer"
                                    title={`Tambah ${full}`}
                                  >
                                    <Plus className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </td>

                      {/* Column 3: Wide & Comfortable Player Notes */}
                      <td className="py-3 pl-3">
                        <textarea
                          rows={5}
                          value={pl.playerNotes}
                          onChange={(e) =>
                            updatePlayer(pl.id, (p) => ({ ...p, playerNotes: e.target.value }))
                          }
                          placeholder="Catat kebiasaan lane, item favorit, timing rotasi, posisi teamfight..."
                          className="w-full px-3 py-2 rounded-lg bg-[#0c0e12] border border-[#232836] text-sm text-slate-200 leading-relaxed focus:outline-none focus:border-slate-500 resize-y"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Draft Habits & In-Game Habits */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4">
              <label className="font-display font-bold text-sm text-white block mb-2">
                Notes & Habit saat Draft
              </label>
              <textarea
                rows={4}
                value={selectedTeam.draftHabits}
                onChange={(e) =>
                  updateSelectedTeam((t) => ({ ...t, draftHabits: e.target.value }))
                }
                placeholder="Pola ban, first pick, kombo andalan..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-slate-500"
              />
            </div>

            <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4">
              <label className="font-display font-bold text-sm text-white block mb-2">
                Notes & Habit saat In-Game
              </label>
              <textarea
                rows={4}
                value={selectedTeam.inGameHabits}
                onChange={(e) =>
                  updateSelectedTeam((t) => ({ ...t, inGameHabits: e.target.value }))
                }
                placeholder="Jungle pathing, rotasi Regi 7:00, setup Rayquaza..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-slate-500"
              />
            </div>
          </div>

          {/* Gameplan First Pick (Purple) / Second Pick (Orange) / Counter Plan */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-purple-500/35 bg-[#13161d] p-4">
              <label className="font-display font-bold text-xs uppercase tracking-wider text-purple-400 block mb-1.5">
                Gameplan First Pick (Tim Ungu)
              </label>
              <textarea
                rows={3}
                value={selectedTeam.firstPickPlan}
                onChange={(e) =>
                  updateSelectedTeam((t) => ({ ...t, firstPickPlan: e.target.value }))
                }
                placeholder="Rencana ban & pick saat First Pick..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="rounded-xl border border-orange-500/35 bg-[#13161d] p-4">
              <label className="font-display font-bold text-xs uppercase tracking-wider text-orange-400 block mb-1.5">
                Gameplan Second Pick (Tim Oren)
              </label>
              <textarea
                rows={3}
                value={selectedTeam.secondPickPlan}
                onChange={(e) =>
                  updateSelectedTeam((t) => ({ ...t, secondPickPlan: e.target.value }))
                }
                placeholder="Rencana ban & pick saat Second Pick..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4">
              <label className="font-display font-bold text-xs uppercase tracking-wider text-slate-300 block mb-1.5">
                Rencana Counter Tim Kita
              </label>
              <textarea
                rows={3}
                value={selectedTeam.counterPlan}
                onChange={(e) =>
                  updateSelectedTeam((t) => ({ ...t, counterPlan: e.target.value }))
                }
                placeholder="Kunci counter komposisi mereka..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 focus:outline-none focus:border-slate-500"
              />
            </div>
          </div>

          {/* Linked Drafts & Post-Match Series Log */}
          <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-sm text-white">
                {selectedTeam.id === myTeam.id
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
                      onClick={() => setSessionFilter(f.id)}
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
                    <div
                      key={d.id}
                      className="p-3 rounded-lg bg-[#0c0e12] border border-[#232836] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${tagMeta.cls}`}
                            >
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
                            <span className="text-xs font-bold text-white truncate">
                              {d.draftName}
                            </span>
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
                          <ExternalLink className="w-3 h-3" /> Buka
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
                                      {s.finalScore
                                        ? ` ${s.finalScore.left}-${s.finalScore.right}`
                                        : ''}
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
                                <p className="text-[10px] text-slate-400 truncate">
                                  Catatan: {s.setNote}
                                </p>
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
        </div>
      ) : (
        <div className="rounded-xl border border-[#232836] bg-[#13161d] p-10 text-center text-sm text-slate-400">
          Pilih atau tambahkan Tim LCQ di sebelah kiri.
        </div>
      )}

      {pickerTarget && (
        <PokemonMultiPickerModal
          title={
            pickerTarget.kind === 'firstPickBans'
              ? 'Target Bans: First Pick (Tim Ungu)'
              : pickerTarget.kind === 'secondPickBans'
              ? 'Target Bans: Second Pick (Tim Oren)'
              : pickerTarget.title
          }
          selected={getPickerSelected()}
          onChange={setPickerSelected}
          onClose={() => setPickerTarget(null)}
        />
      )}
    </div>
  );
}
