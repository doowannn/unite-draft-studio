import { useRef, useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import type { SavedDraft } from '../types/draft';
import type { PlayerRole, RivalPlayer, RivalTeam, ThreatLevel } from '../types/rival';
import {
  downloadJsonFile,
  formatRivalForDiscord,
  getSeedRivalTeams,
  normalizeRivalTeam,
  safeCopyText,
} from '../utils/storage';
import { PokemonMultiPickerModal } from './PokemonMultiPickerModal';
import { RivalLinkedDrafts } from './rivals/RivalLinkedDrafts';
import { RivalPlayersEditor } from './rivals/RivalPlayersEditor';
import { RivalTargetBans } from './rivals/RivalTargetBans';
import { RivalTeamSidebar } from './rivals/RivalTeamSidebar';

interface RivalNotesPageProps {
  myTeam: RivalTeam;
  onChangeMyTeam: (next: RivalTeam) => void;
  teams: RivalTeam[];
  savedDrafts: SavedDraft[];
  onChangeTeams: (next: RivalTeam[]) => void;
  onOpenDraftInSimulator: (draft: SavedDraft) => void;
  onNotify: (msg: string) => void;
}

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
      priorityPicks: { mustBan: [], primary: [], comfort: [] },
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

  const updateSelectedTeam = (updater: (team: RivalTeam) => RivalTeam) => {
    if (!selectedTeam) return;
    if (selectedTeam.id === myTeam.id) {
      onChangeMyTeam({ ...updater(myTeam), isMyTeam: true, updatedAt: new Date().toISOString() });
      return;
    }
    onChangeTeams(
      teams.map((t) =>
        t.id === selectedTeam.id ? { ...updater(t), updatedAt: new Date().toISOString() } : t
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
          if (
            rawTeam &&
            typeof rawTeam === 'object' &&
            typeof rawTeam.name === 'string' &&
            rawTeam.name.trim()
          ) {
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
        priorityPicks: { ...pl.priorityPicks, [pickerTarget.tier]: next },
      }));
    }
  };

  return (
    <div className="max-w-[1520px] mx-auto px-3 sm:px-4 py-3 sm:py-5 grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)] gap-4 sm:gap-5 items-start">
      <RivalTeamSidebar
        myTeam={myTeam}
        teams={teams}
        selectedTeam={selectedTeam}
        search={search}
        onChangeSearch={setSearch}
        onSelectTeam={setSelectedId}
        onAddTeam={handleAddTeam}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onReloadSeed={handleReloadSeed}
        fileInputRef={fileInputRef}
      />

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
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Salin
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

            <RivalTargetBans
              team={selectedTeam}
              onOpenPicker={(kind) => setPickerTarget({ kind })}
              onRemoveBan={(kind, slug) =>
                updateSelectedTeam((t) => ({
                  ...t,
                  [kind]: (t[kind] || []).filter((s) => s !== slug),
                }))
              }
            />
          </div>

          <RivalPlayersEditor
            team={selectedTeam}
            isMyTeam={selectedTeam.id === myTeam.id}
            onUpdatePlayer={updatePlayer}
            onOpenPlayerPicker={(playerId, tier, title) =>
              setPickerTarget({ kind: 'player', playerId, tier, title })
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4">
              <label htmlFor="rival-draft-habits" className="font-display font-bold text-sm text-white block mb-2">
                Notes &amp; Habit saat Draft
              </label>
              <textarea
                id="rival-draft-habits"
                rows={4}
                value={selectedTeam.draftHabits}
                onChange={(e) => updateSelectedTeam((t) => ({ ...t, draftHabits: e.target.value }))}
                placeholder="Pola ban, first pick, kombo andalan..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-slate-500"
              />
            </div>

            <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4">
              <label htmlFor="rival-ingame-habits" className="font-display font-bold text-sm text-white block mb-2">
                Notes &amp; Habit saat In-Game
              </label>
              <textarea
                id="rival-ingame-habits"
                rows={4}
                value={selectedTeam.inGameHabits}
                onChange={(e) => updateSelectedTeam((t) => ({ ...t, inGameHabits: e.target.value }))}
                placeholder="Jungle pathing, rotasi Regi 7:00, setup Rayquaza..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-purple-500/35 bg-[#13161d] p-4">
              <label htmlFor="rival-fp-plan" className="font-display font-bold text-xs uppercase tracking-wider text-purple-400 block mb-1.5">
                Gameplan First Pick (Tim Ungu)
              </label>
              <textarea
                id="rival-fp-plan"
                rows={3}
                value={selectedTeam.firstPickPlan}
                onChange={(e) => updateSelectedTeam((t) => ({ ...t, firstPickPlan: e.target.value }))}
                placeholder="Rencana ban & pick saat First Pick..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="rounded-xl border border-orange-500/35 bg-[#13161d] p-4">
              <label htmlFor="rival-sp-plan" className="font-display font-bold text-xs uppercase tracking-wider text-orange-400 block mb-1.5">
                Gameplan Second Pick (Tim Oren)
              </label>
              <textarea
                id="rival-sp-plan"
                rows={3}
                value={selectedTeam.secondPickPlan}
                onChange={(e) => updateSelectedTeam((t) => ({ ...t, secondPickPlan: e.target.value }))}
                placeholder="Rencana ban & pick saat Second Pick..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4">
              <label htmlFor="rival-counter-plan" className="font-display font-bold text-xs uppercase tracking-wider text-slate-300 block mb-1.5">
                Rencana Counter Tim Kita
              </label>
              <textarea
                id="rival-counter-plan"
                rows={3}
                value={selectedTeam.counterPlan}
                onChange={(e) => updateSelectedTeam((t) => ({ ...t, counterPlan: e.target.value }))}
                placeholder="Kunci counter komposisi mereka..."
                className="w-full p-2.5 rounded-md bg-[#0c0e12] border border-[#232836] text-xs text-slate-200 focus:outline-none focus:border-slate-500"
              />
            </div>
          </div>

          <RivalLinkedDrafts
            selectedTeam={selectedTeam}
            isMyTeam={selectedTeam.id === myTeam.id}
            linkedDrafts={linkedDrafts}
            sessionFilter={sessionFilter}
            onChangeSessionFilter={setSessionFilter}
            onOpenDraftInSimulator={onOpenDraftInSimulator}
          />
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
