import { useCallback, useEffect, useMemo, useState } from 'react';
import { GripVertical, Plus, Search, X } from 'lucide-react';
import { POKEMON_BY_SLUG, POKEMON_LIST, ROLE_META } from '../data/pokemonCatalog';
import type { PokemonRole } from '../types/pokemon';
import { TIER_META, TIER_ORDER, type CustomTierList, type TierRank } from '../types/tierlist';
import { RoleIcon } from './BrandAssets';
import { PokemonAvatar } from './PokemonAvatar';
import { PokemonMultiPickerModal } from './PokemonMultiPickerModal';

interface TierListPageProps {
  tierList: CustomTierList;
  onChangeTierList: (next: CustomTierList) => void;
  onNotify: (msg: string) => void;
}

const ROLES: (PokemonRole | 'All')[] = [
  'All',
  'Attacker',
  'All-Rounder',
  'Speedster',
  'Defender',
  'Supporter',
];

export function TierListPage({ tierList, onChangeTierList }: TierListPageProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<PokemonRole | 'All'>('All');
  const [pickerTier, setPickerTier] = useState<TierRank | null>(null);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);

  // Drag-and-drop state
  const [draggingSlug, setDraggingSlug] = useState<string | null>(null);
  const [dragOverTier, setDragOverTier] = useState<TierRank | 'UNRANKED' | null>(null);

  useEffect(() => {
    if (!activeSlug) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveSlug(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeSlug]);

  const matchesFilter = useCallback(
    (slug: string) => {
      const p = POKEMON_BY_SLUG[slug];
      if (!p) return false;
      if (roleFilter !== 'All' && p.role !== roleFilter) return false;
      const q = search.trim().toLowerCase();
      if (q && !p.displayName.toLowerCase().includes(q) && !p.slug.includes(q)) return false;
      return true;
    },
    [roleFilter, search]
  );

  const assignedSet = useMemo(() => {
    const set = new Set<string>();
    for (const rank of TIER_ORDER) {
      for (const s of tierList[rank] || []) set.add(s);
    }
    return set;
  }, [tierList]);

  const unranked = useMemo(
    () => POKEMON_LIST.filter((p) => !assignedSet.has(p.slug) && matchesFilter(p.slug)),
    [assignedSet, matchesFilter]
  );

  const movePokemonToTier = (
    slug: string,
    targetTier: TierRank | null,
    beforeSlug?: string
  ) => {
    const next: CustomTierList = {
      'S+': tierList['S+'].filter((s) => s !== slug),
      S: tierList.S.filter((s) => s !== slug),
      'A+': tierList['A+'].filter((s) => s !== slug),
      A: tierList.A.filter((s) => s !== slug),
      B: tierList.B.filter((s) => s !== slug),
      C: tierList.C.filter((s) => s !== slug),
    };
    if (targetTier) {
      const list = [...next[targetTier]];
      if (beforeSlug && beforeSlug !== slug) {
        const idx = list.indexOf(beforeSlug);
        if (idx >= 0) {
          list.splice(idx, 0, slug);
          next[targetTier] = list;
        } else {
          next[targetTier] = [...list, slug];
        }
      } else {
        next[targetTier] = [...list, slug];
      }
    }
    onChangeTierList(next);
    setActiveSlug(null);
  };

  const setTierSelection = (rank: TierRank, selectedSlugs: string[]) => {
    const selectedSet = new Set(selectedSlugs);
    const next: CustomTierList = {
      'S+': rank === 'S+' ? selectedSlugs : tierList['S+'].filter((s) => !selectedSet.has(s)),
      S: rank === 'S' ? selectedSlugs : tierList.S.filter((s) => !selectedSet.has(s)),
      'A+': rank === 'A+' ? selectedSlugs : tierList['A+'].filter((s) => !selectedSet.has(s)),
      A: rank === 'A' ? selectedSlugs : tierList.A.filter((s) => !selectedSet.has(s)),
      B: rank === 'B' ? selectedSlugs : tierList.B.filter((s) => !selectedSet.has(s)),
      C: rank === 'C' ? selectedSlugs : tierList.C.filter((s) => !selectedSet.has(s)),
    };
    onChangeTierList(next);
  };

  const handleDragStart = (e: React.DragEvent, slug: string) => {
    setDraggingSlug(slug);
    setActiveSlug(null);
    e.dataTransfer.setData('text/plain', slug);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggingSlug(null);
    setDragOverTier(null);
  };

  const handleDropOnTier = (
    e: React.DragEvent,
    targetTier: TierRank | null,
    beforeSlug?: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const slug = e.dataTransfer.getData('text/plain') || draggingSlug;
    if (slug && POKEMON_BY_SLUG[slug]) {
      movePokemonToTier(slug, targetTier, beforeSlug);
    }
    setDraggingSlug(null);
    setDragOverTier(null);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 py-5 space-y-4">
      {/* Header & Filters */}
      <div className="rounded-xl border border-[#252b3b] bg-[#13161d] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-xl text-white">
            Tier List Meta: Acuan Umum Saran Ban &amp; Pick
          </h1>
          <p className="text-xs text-slate-400">
            Drag &amp; drop Pokémon antar baris tier (S+, S, A+, A, B, C) untuk mengubah tier atau urutan, atau ketuk Pokémon untuk pindah cepat.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full lg:w-auto">
          <div className="relative w-full sm:w-48">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              aria-label="Cari Pokémon di Tier List"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari Pokémon..."
              className="w-full h-10 sm:h-auto pl-8 pr-2.5 py-1.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:flex-wrap">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`flex items-center gap-1 min-h-[36px] sm:min-h-0 px-2.5 sm:px-2 py-1.5 rounded-lg text-[11px] font-medium border shrink-0 ${
                  roleFilter === r
                    ? 'bg-[#232938] border-slate-400 text-white'
                    : 'bg-[#0c0e12] border-[#252b3b] text-slate-300 hover:text-white'
                }`}
              >
                {r !== 'All' && <RoleIcon role={r} className="w-3 h-3" />}
                {r === 'All' ? 'Semua' : r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 6 Tier Rows: S+, S, A+, A, B, C (Drop Targets, no overflow-hidden so desktop popover is never clipped) */}
      <div className="space-y-3">
        {TIER_ORDER.map((rank) => {
          const meta = TIER_META[rank];
          const slugs = (tierList[rank] || []).filter(matchesFilter);
          const isOver = dragOverTier === rank;

          return (
            <div
              key={rank}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverTier !== rank) setDragOverTier(rank);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setDragOverTier((curr) => (curr === rank ? null : curr));
                }
              }}
              onDrop={(e) => handleDropOnTier(e, rank)}
              className={`rounded-md border transition-colors flex flex-col sm:flex-row ${
                isOver
                  ? 'border-[#b794ff] ring-2 ring-[#b794ff]/45 bg-[#1b212e]'
                  : `${meta.rowBorder} bg-[#10131a]`
              }`}
            >
              {/* Left Tier Label Column */}
              <div className="sm:w-36 shrink-0 p-3.5 bg-[#141821] rounded-t-md sm:rounded-t-none sm:rounded-l-md border-b sm:border-b-0 sm:border-r border-[#1f2533] flex sm:flex-col items-center justify-between sm:justify-center gap-2 text-center">
                <span
                  className={`px-3.5 py-1 rounded-[3px] font-display font-bold text-lg tracking-wide ${meta.badgeBg}`}
                >
                  {meta.label}
                </span>
                <div>
                  <div className="text-[11px] font-medium text-slate-300">{meta.subtitle}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                    {(tierList[rank] || []).length} Pokémon
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerTier(rank)}
                  className="flex items-center gap-1 min-h-[38px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded bg-[#10131a] hover:bg-[#1b212e] text-[11px] font-semibold text-[#f8fafc] border border-[#5c6882]"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Tambah
                </button>
              </div>

              {/* Draggable Pokemon Chips */}
              <div className="flex-1 p-3 flex flex-wrap items-start content-start gap-2 min-h-[96px]">
                {slugs.length === 0 ? (
                  <span className="text-xs text-slate-500 self-center">
                    {isOver
                      ? `Lepas di sini untuk memindahkan ke Tier ${rank}`
                      : `Seret Pokémon ke sini atau klik + Tambah untuk mengisi Tier ${rank}.`}
                  </span>
                ) : (
                  slugs.map((slug) => {
                    const p = POKEMON_BY_SLUG[slug];
                    if (!p) return null;
                    const isOpen = activeSlug === slug;
                    const isDragging = draggingSlug === slug;

                    return (
                      <div
                        key={slug}
                        className="relative"
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                        }}
                        onDrop={(e) => handleDropOnTier(e, rank, slug)}
                      >
                        <button
                          type="button"
                          draggable
                          aria-expanded={isOpen}
                          aria-label={`${p.displayName} di Tier ${rank}. Klik atau seret untuk memindahkan.`}
                          onDragStart={(e) => handleDragStart(e, slug)}
                          onDragEnd={handleDragEnd}
                          onClick={() => setActiveSlug(isOpen ? null : slug)}
                          className={`flex items-center gap-1.5 pr-2.5 pl-1 py-1.5 rounded-lg border transition select-none cursor-grab active:cursor-grabbing ${
                            isDragging
                              ? 'opacity-35 scale-95'
                              : isOpen
                              ? `${ROLE_META[p.role].tile} ring-2 ring-white/70`
                              : ROLE_META[p.role].tile
                          }`}
                        >
                          <GripVertical className="w-3 h-3 text-slate-300/60 shrink-0" />
                          <PokemonAvatar slug={slug} size="sm" showRoleBorder={false} />
                          <span className="text-xs font-semibold text-white">{p.displayName}</span>
                        </button>

                        {isOpen && (
                          <div className="hidden md:flex absolute left-0 top-full mt-1.5 z-30 p-1.5 rounded-lg bg-[#0c0e12] border border-[#2d3548] shadow-xl items-center gap-1">
                            {TIER_ORDER.map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => movePokemonToTier(slug, t)}
                                className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                                  t === rank
                                    ? TIER_META[t].badgeBg
                                    : 'bg-[#1a1f2b] text-slate-300 hover:text-white'
                                }`}
                              >
                                {t}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => movePokemonToTier(slug, null)}
                              className="p-1 rounded bg-[#1a1f2b] text-slate-400 hover:text-red-400 cursor-pointer"
                              title="Keluarkan dari tier"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Unranked Drop Zone (visible when dragging or when unranked items exist) */}
      {(unranked.length > 0 || draggingSlug) && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (dragOverTier !== 'UNRANKED') setDragOverTier('UNRANKED');
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setDragOverTier((curr) => (curr === 'UNRANKED' ? null : curr));
            }
          }}
          onDrop={(e) => handleDropOnTier(e, null)}
          className={`rounded-xl border p-4 space-y-2.5 transition-all ${
            dragOverTier === 'UNRANKED'
              ? 'border-red-400 ring-2 ring-red-400/40 bg-red-950/20'
              : 'border-[#232836] bg-[#13161d]'
          }`}
        >
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Belum Masuk Tier ({unranked.length}): seret ke sini untuk keluarkan dari tier
          </div>
          {unranked.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {unranked.map((p) => {
                const isOpen = activeSlug === p.slug;
                return (
                  <div key={p.slug} className="relative">
                    <button
                      type="button"
                      draggable
                      onDragStart={(e) => handleDragStart(e, p.slug)}
                      onDragEnd={handleDragEnd}
                      onClick={() => setActiveSlug(isOpen ? null : p.slug)}
                      className={`flex items-center gap-1.5 pr-2.5 pl-1 py-1.5 rounded-lg border select-none cursor-grab active:cursor-grabbing ${ROLE_META[p.role].tile}`}
                    >
                      <GripVertical className="w-3 h-3 text-slate-300/60 shrink-0" />
                      <PokemonAvatar slug={p.slug} size="sm" showRoleBorder={false} />
                      <span className="text-xs font-semibold text-white">{p.displayName}</span>
                    </button>
                    {isOpen && (
                      <div className="hidden md:flex absolute left-0 top-full mt-1.5 z-30 p-1.5 rounded-lg bg-[#0c0e12] border border-[#2d3548] shadow-xl items-center gap-1">
                        {TIER_ORDER.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => movePokemonToTier(p.slug, t)}
                            className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${TIER_META[t].badgeBg}`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Mobile Fixed Bottom Action Sheet for Touch Tier Assignment (md:hidden, above Bottom Nav z-50) */}
      {activeSlug && POKEMON_BY_SLUG[activeSlug] && (
        <div
          role="dialog"
          aria-modal="true"
          className="md:hidden fixed inset-0 z-[60] bg-black/60 flex items-end"
          onClick={() => setActiveSlug(null)}
        >
          <div
            className="w-full rounded-t-2xl bg-[#13161d] border-t border-[#3a4459] p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <PokemonAvatar slug={activeSlug} size="md" />
                <div className="min-w-0">
                  <div className="text-base font-display font-bold text-white truncate">
                    {POKEMON_BY_SLUG[activeSlug].displayName}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Pilih Tier untuk memindahkan hero ini
                  </div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup pilihan tier"
                onClick={() => setActiveSlug(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#1a1f2b] text-slate-200 border border-[#3a4459]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {TIER_ORDER.map((t) => {
                const isCurrent = (tierList[t] || []).includes(activeSlug);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => movePokemonToTier(activeSlug, t)}
                    className={`h-11 rounded-lg font-display font-bold text-sm cursor-pointer transition ${
                      TIER_META[t].badgeBg
                    } ${isCurrent ? 'ring-2 ring-white' : ''}`}
                  >
                    Tier {t}
                  </button>
                );
              })}
            </div>

            {assignedSet.has(activeSlug) && (
              <button
                type="button"
                onClick={() => movePokemonToTier(activeSlug, null)}
                className="w-full h-10 rounded-lg bg-red-950/60 border border-red-500/40 text-xs font-bold text-red-300 cursor-pointer"
              >
                Keluarkan dari Tier List
              </button>
            )}
          </div>
        </div>
      )}

      {pickerTier && (
        <PokemonMultiPickerModal
          title={`Pilih Pokémon untuk Tier ${pickerTier} (${TIER_META[pickerTier].subtitle})`}
          selected={tierList[pickerTier] || []}
          onChange={(next) => setTierSelection(pickerTier, next)}
          onClose={() => setPickerTier(null)}
        />
      )}
    </div>
  );
}
