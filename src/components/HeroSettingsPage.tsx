import { useMemo, useState } from 'react';
import { Check, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { BATTLE_ITEMS, HELD_ITEMS } from '../data/items';
import { ALL_TRAITS, POKEMON_LIST, ROLE_META } from '../data/pokemonCatalog';
import { ALL_ARCHETYPES, getEffectiveArchetypes } from '../data/synergies';
import type {
  ArchetypeTag,
  PokemonOverride,
  PokemonOverridesMap,
  PokemonRole,
  PokemonTrait,
  RouteName,
} from '../types/pokemon';
import { RoleIcon } from './BrandAssets';
import { PokemonAvatar } from './PokemonAvatar';

interface HeroSettingsPageProps {
  overrides: PokemonOverridesMap;
  onChangeOverrides: (next: PokemonOverridesMap) => void;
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

const ROUTES: RouteName[] = ['Upper Route', 'Jungle', 'Lower Route'];

export function HeroSettingsPage({
  overrides,
  onChangeOverrides,
  onNotify,
}: HeroSettingsPageProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(() => POKEMON_LIST[0]?.slug || 'pikachu');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<PokemonRole | 'All'>('All');
  const [onlyEdited, setOnlyEdited] = useState(false);
  const [activeArchKey, setActiveArchKey] = useState<ArchetypeTag | null>(null);
  const [activeTraitKey, setActiveTraitKey] = useState<PokemonTrait | null>(null);

  const editedCount = Object.keys(overrides).length;

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return POKEMON_LIST.filter((p) => {
      if (onlyEdited && !overrides[p.slug]) return false;
      if (roleFilter !== 'All' && p.role !== roleFilter) return false;
      if (
        q &&
        !p.displayName.toLowerCase().includes(q) &&
        !p.slug.includes(q) &&
        !String(p.pokedexNumber).includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [search, roleFilter, onlyEdited, overrides]);

  const selectedPokemon =
    POKEMON_LIST.find((p) => p.slug === selectedSlug) || filteredList[0] || POKEMON_LIST[0];

  const currentOverride = overrides[selectedPokemon.slug] || {};
  const isCustomized = Boolean(overrides[selectedPokemon.slug]);

  const effectiveRoutes: RouteName[] =
    currentOverride.routes && currentOverride.routes.length > 0
      ? currentOverride.routes
      : selectedPokemon.routes;

  const effectiveTraits: PokemonTrait[] =
    currentOverride.traits && currentOverride.traits.length > 0
      ? currentOverride.traits
      : selectedPokemon.traits;

  const effectiveArchetypes: ArchetypeTag[] = getEffectiveArchetypes(selectedPokemon, overrides);

  const effectiveMove1 = currentOverride.defaultMove1 ?? selectedPokemon.moves.slot1[0] ?? '';
  const effectiveMove2 = currentOverride.defaultMove2 ?? selectedPokemon.moves.slot2[0] ?? '';
  const effectiveHeldItems: [string, string, string] = currentOverride.defaultHeldItems || [
    selectedPokemon.defaultBuild?.heldItems[0] || '',
    selectedPokemon.defaultBuild?.heldItems[1] || '',
    selectedPokemon.defaultBuild?.heldItems[2] || '',
  ];
  const effectiveBattleItem =
    currentOverride.defaultBattleItem ?? selectedPokemon.defaultBuild?.battleItem ?? 'Eject Button';

  const updateHeroOverride = (patch: Partial<PokemonOverride>) => {
    onChangeOverrides({
      ...overrides,
      [selectedPokemon.slug]: {
        ...currentOverride,
        ...patch,
      },
    });
  };

  const toggleRoute = (route: RouteName) => {
    const exists = effectiveRoutes.includes(route);
    const next = exists
      ? effectiveRoutes.filter((r) => r !== route)
      : [...effectiveRoutes, route];
    if (next.length === 0) {
      onNotify('Minimal 1 route harus aktif.');
      return;
    }
    updateHeroOverride({ routes: next });
  };

  const toggleArchetype = (arch: ArchetypeTag) => {
    const exists = effectiveArchetypes.includes(arch);
    const next = exists
      ? effectiveArchetypes.filter((a) => a !== arch)
      : [...effectiveArchetypes, arch];
    if (next.length === 0) {
      onNotify('Minimal 1 archetype sinergi harus aktif.');
      return;
    }
    updateHeroOverride({ archetypes: next });
  };

  const toggleTrait = (trait: PokemonTrait) => {
    const exists = effectiveTraits.includes(trait);
    const next = exists
      ? effectiveTraits.filter((t) => t !== trait)
      : [...effectiveTraits, trait];
    if (next.length === 0) {
      onNotify('Minimal 1 trait harus aktif.');
      return;
    }
    updateHeroOverride({ traits: next });
  };

  const handleResetHero = () => {
    const next = { ...overrides };
    delete next[selectedPokemon.slug];
    onChangeOverrides(next);
    onNotify(`Setting ${selectedPokemon.displayName} dikembalikan ke bawaan Unite-DB.`);
  };

  return (
    <div className="max-w-[1520px] mx-auto px-3 sm:px-4 py-3 sm:py-5 grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] gap-4 sm:gap-5 items-start">
      {/* Left Sidebar (Desktop) / Compact Top Selector (Mobile) */}
      <aside className="min-w-0 rounded-md border border-[#1f2533] bg-[#10131a] p-3 sm:p-3.5 space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h1 className="flex items-center gap-2 font-display font-bold text-base text-[#f8fafc]">
            <SlidersHorizontal className="w-4 h-4 text-[#b794ff]" aria-hidden="true" /> Setting Hero
          </h1>
          <button
            type="button"
            onClick={() => setOnlyEdited((v) => !v)}
            className={`min-h-[32px] px-2.5 py-0.5 rounded text-[10px] font-semibold border ${
              onlyEdited
                ? 'bg-[#6d3be8]/25 border-[#b794ff] text-[#b794ff]'
                : 'bg-[#141821] border-[#5c6882] text-[#d4dce8] hover:text-[#f8fafc]'
            }`}
          >
            Diedit ({editedCount})
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            aria-label="Cari hero atau nomor Pokedex"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari hero atau No. Pokedex..."
            className="w-full h-10 lg:h-auto pl-8 pr-2.5 py-1.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar lg:flex-wrap">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`flex items-center gap-1 min-h-[36px] lg:min-h-0 px-2.5 lg:px-2 py-1 rounded-lg text-[10px] font-medium border shrink-0 ${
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

        {/* Mobile Horizontal Hero Chip Strip (lg:hidden) */}
        <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {filteredList.length === 0 ? (
            <span className="text-xs text-slate-400 py-1">Tidak ada hero yang cocok.</span>
          ) : (
            filteredList.map((p) => {
            const active = selectedPokemon.slug === p.slug;
            const hasOv = Boolean(overrides[p.slug]);
            return (
              <button
                key={`m-hero-${p.slug}`}
                type="button"
                onClick={() => setSelectedSlug(p.slug)}
                className={`shrink-0 flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-lg border text-left transition ${
                  active
                    ? 'bg-[#1c212e] border-purple-400 text-white'
                    : 'bg-[#0c0e12] border-[#252b3b] text-slate-300'
                }`}
              >
                <PokemonAvatar slug={p.slug} size="xs" />
                <span className="text-[11px] font-semibold whitespace-nowrap">
                  {p.displayName}
                </span>
                {hasOv && <span className="w-1.5 h-1.5 rounded-full bg-purple-400 shrink-0" />}
              </button>
            );
          })
          )}
        </div>

        {/* Desktop Vertical Hero List (hidden lg:block) */}
        <div className="hidden lg:block space-y-1 max-h-[540px] overflow-y-auto pr-1">
          {filteredList.length === 0 && (
            <p className="text-xs text-slate-500 text-center py-6">
              Tidak ada hero yang cocok dengan filter.
            </p>
          )}
          {filteredList.map((p) => {
            const active = selectedPokemon.slug === p.slug;
            const hasOv = Boolean(overrides[p.slug]);
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => setSelectedSlug(p.slug)}
                className={`w-full flex items-center gap-2.5 p-2 rounded-lg border text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#1c212e] border-purple-500/70'
                    : 'bg-[#0c0e12] border-[#232836] hover:border-slate-600'
                }`}
              >
                <PokemonAvatar slug={p.slug} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-white truncate">
                      {p.displayName}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      #{String(p.pokedexNumber).padStart(3, '0')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <RoleIcon role={p.role} className="w-3 h-3" />
                    <span className="text-[10px] text-slate-400">{p.role}</span>
                    {hasOv && (
                      <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-semibold">
                        Custom
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Panel: Selected Hero Configuration */}
      <div className="space-y-4 min-w-0">
        {/* Hero Header */}
        <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <PokemonAvatar slug={selectedPokemon.slug} size="lg" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-lg text-white">
                  {selectedPokemon.displayName}
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  #{String(selectedPokemon.pokedexNumber).padStart(3, '0')}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-semibold ${ROLE_META[selectedPokemon.role].badge}`}
                >
                  {selectedPokemon.role}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {selectedPokemon.range} · {selectedPokemon.damageType} · Semua perubahan otomatis tersimpan ke Cloud &amp; langsung berlaku di Draft Simulator.
              </p>
            </div>
          </div>

          {isCustomized && (
            <button
              type="button"
              onClick={handleResetHero}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1a1f2b] hover:bg-red-950/60 hover:text-red-300 text-xs text-slate-200 border border-[#2a3142] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Hero Ini
            </button>
          )}
        </div>

        {/* 1. Rekomendasi Route */}
        <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4 space-y-2.5">
          <div>
            <h3 className="font-display font-bold text-sm text-white">Rekomendasi Route</h3>
            <p className="text-xs text-slate-400">
              Menentukan penempatan otomatis di Analisis Draft dan filter Route di Live Draft Helper.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {ROUTES.map((route) => {
              const active = effectiveRoutes.includes(route);
              return (
                <button
                  key={route}
                  type="button"
                  onClick={() => toggleRoute(route)}
                  className={`flex items-center justify-center gap-1.5 min-h-[44px] py-2 px-2 rounded-lg border text-xs font-semibold leading-tight text-center transition ${
                    active
                      ? 'bg-purple-600/20 border-purple-400 text-white'
                      : 'bg-[#0c0e12] border-[#3a4459] text-slate-300 hover:text-white'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 text-purple-300" />}
                  {route}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Default Skill & Build */}
        <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4 space-y-3">
          <div>
            <h3 className="font-display font-bold text-sm text-white">
              Default Skill &amp; Build (Otomatis Terisi Saat Pick)
            </h3>
            <p className="text-xs text-slate-400">
              Skill 1, Skill 2, Held Items, dan Battle Item ini akan langsung terpilih otomatis saat {selectedPokemon.displayName} di-pick di papan draft.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="hero-default-move1" className="text-[11px] font-semibold text-slate-300 block mb-1">
                Default Skill 1
              </label>
              <select
                id="hero-default-move1"
                value={effectiveMove1}
                onChange={(e) => updateHeroOverride({ defaultMove1: e.target.value })}
                className="w-full h-11 sm:h-9 px-3 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
              >
                <option value="">-- Pilih Skill 1 --</option>
                {selectedPokemon.moves.slot1.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="hero-default-move2" className="text-[11px] font-semibold text-slate-300 block mb-1">
                Default Skill 2
              </label>
              <select
                id="hero-default-move2"
                value={effectiveMove2}
                onChange={(e) => updateHeroOverride({ defaultMove2: e.target.value })}
                className="w-full h-11 sm:h-9 px-3 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
              >
                <option value="">-- Pilih Skill 2 --</option>
                {selectedPokemon.moves.slot2.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            {[0, 1, 2].map((idx) => (
              <div key={idx}>
                <label htmlFor={`hero-held-item-${idx}`} className="text-[11px] font-semibold text-slate-300 block mb-1">
                  Held Item {idx + 1}
                </label>
                <select
                  id={`hero-held-item-${idx}`}
                  value={effectiveHeldItems[idx] || ''}
                  onChange={(e) => {
                    const nextItems: [string, string, string] = [
                      effectiveHeldItems[0] || '',
                      effectiveHeldItems[1] || '',
                      effectiveHeldItems[2] || '',
                    ];
                    nextItems[idx] = e.target.value;
                    updateHeroOverride({ defaultHeldItems: nextItems });
                  }}
                  className="w-full h-11 sm:h-9 px-2.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
                >
                  <option value="">-- Item {idx + 1} --</option>
                  {HELD_ITEMS.map((it) => (
                    <option key={it} value={it}>
                      {it}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            <div>
              <label htmlFor="hero-battle-item" className="text-[11px] font-semibold text-slate-300 block mb-1">
                Battle Item
              </label>
              <select
                id="hero-battle-item"
                value={effectiveBattleItem}
                onChange={(e) => updateHeroOverride({ defaultBattleItem: e.target.value })}
                className="w-full h-11 sm:h-9 px-2.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
              >
                {BATTLE_ITEMS.map((bi) => (
                  <option key={bi} value={bi}>
                    {bi}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3. Archetype Sinergi */}
        <div className="rounded-xl border border-[#232836] bg-[#13161d] p-4 space-y-2.5">
          <div>
            <h3 className="font-display font-bold text-sm text-white">
              Archetype Sinergi &amp; Kombo
            </h3>
            <p className="text-xs text-slate-400">
              Menentukan kecocokan kombo di Live Draft Helper (misal Blissey bersinergi dengan Bruiser &amp; Auto-Attacker).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_ARCHETYPES.map((a) => {
              const active = effectiveArchetypes.includes(a.key);
              return (
                <button
                  key={a.key}
                  type="button"
                  title={a.desc}
                  onClick={() => {
                    setActiveArchKey(a.key);
                    toggleArchetype(a.key);
                  }}
                  className={`flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium transition ${
                    active
                      ? 'bg-emerald-500/15 border-emerald-400 text-emerald-200'
                      : 'bg-[#0c0e12] border-[#3a4459] text-slate-300 hover:text-white'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />}
                  {a.label}
                </button>
              );
            })}
          </div>
          {activeArchKey && (() => {
            const meta = ALL_ARCHETYPES.find((a) => a.key === activeArchKey);
            return meta ? (
              <p className="text-[11px] text-slate-300 bg-[#0c0e12] border border-[#252b3b] rounded-lg px-3 py-2">
                <strong className="text-emerald-300">{meta.label}:</strong> {meta.desc}
              </p>
            ) : null;
          })()}
        </div>

        {/* 4. 14 Trait Analisis */}
        <div className="rounded-xl border border-[#252b3b] bg-[#13161d] p-4 space-y-2.5">
          <div>
            <h3 className="font-display font-bold text-sm text-white">
              {ALL_TRAITS.length} Trait Analisis Tim ({effectiveTraits.length} aktif)
            </h3>
            <p className="text-xs text-slate-400">
              Digunakan untuk menghitung kekuatan, kelemahan, dan rekomendasi di Analisis Draft.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_TRAITS.map((tr) => {
              const active = effectiveTraits.includes(tr.key);
              return (
                <button
                  key={tr.key}
                  type="button"
                  title={tr.desc}
                  onClick={() => {
                    setActiveTraitKey(tr.key);
                    toggleTrait(tr.key);
                  }}
                  className={`flex items-center gap-1.5 min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium transition ${
                    active
                      ? 'bg-[#1f2636] border-slate-300 text-white'
                      : 'bg-[#0c0e12] border-[#3a4459] text-slate-300 hover:text-white'
                  }`}
                >
                  {active && <Check className="w-3 h-3 text-purple-400" aria-hidden="true" />}
                  {tr.label}
                </button>
              );
            })}
          </div>
          {activeTraitKey && (() => {
            const meta = ALL_TRAITS.find((t) => t.key === activeTraitKey);
            return meta ? (
              <p className="text-[11px] text-slate-300 bg-[#0c0e12] border border-[#252b3b] rounded-lg px-3 py-2">
                <strong className="text-purple-300">{meta.label}:</strong> {meta.desc}
              </p>
            ) : null;
          })()}
        </div>
      </div>
    </div>
  );
}
