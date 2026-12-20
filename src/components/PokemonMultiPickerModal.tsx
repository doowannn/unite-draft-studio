import { useEffect, useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { POKEMON_LIST, ROLE_META } from '../data/pokemonCatalog';
import type { PokemonRole } from '../types/pokemon';
import { PokemonAvatar } from './PokemonAvatar';

interface PokemonMultiPickerModalProps {
  title: string;
  selected: string[];
  onChange: (next: string[]) => void;
  onClose: () => void;
}

const ROLES: (PokemonRole | 'All')[] = [
  'All',
  'Attacker',
  'All-Rounder',
  'Speedster',
  'Defender',
  'Supporter',
];

export function PokemonMultiPickerModal({
  title,
  selected,
  onChange,
  onClose,
}: PokemonMultiPickerModalProps) {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<PokemonRole | 'All'>('All');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return POKEMON_LIST.filter((p) => {
      if (role !== 'All' && p.role !== role) return false;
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
  }, [search, role]);

  const toggle = (slug: string) => {
    if (selected.includes(slug)) {
      onChange(selected.filter((s) => s !== slug));
    } else {
      onChange([...selected, slug]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-[#13161d] border border-[#262c3a] p-4 sm:p-5 max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#232836]">
          <div>
            <h3 className="font-display font-bold text-base text-white">{title}</h3>
            <p className="text-xs text-slate-400">
              Urut berdasarkan Nomor Pokédex ({selected.length} dipilih)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md bg-[#1b202b] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 my-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau nomor Pokédex..."
              autoFocus
              className="w-full pl-8 pr-3 py-1.5 rounded-md bg-[#0c0e12] border border-[#262c3a] text-xs text-white focus:outline-none focus:border-slate-500"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer border ${
                  role === r
                    ? 'bg-[#232938] border-slate-500 text-white'
                    : 'bg-[#0c0e12] border-[#232836] text-slate-400 hover:text-slate-200'
                }`}
              >
                {r === 'All' ? 'Semua' : r}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Pokédex Grid: 3-col on mobile, 5-col on sm+ */}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 overflow-y-auto flex-1 pr-1">
          {filtered.map((p) => {
            const isSelected = selected.includes(p.slug);
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => toggle(p.slug)}
                className={`relative flex flex-col items-center p-2 rounded-lg border transition cursor-pointer ${
                  isSelected
                    ? `${ROLE_META[p.role].tile} ring-2 ring-white/80`
                    : ROLE_META[p.role].tile
                }`}
              >
                <span className="absolute top-1 left-1.5 text-[9px] font-mono text-slate-200/80">
                  #{String(p.pokedexNumber).padStart(3, '0')}
                </span>
                {isSelected && (
                  <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-purple-500 text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
                <div className="mt-2">
                  <PokemonAvatar slug={p.slug} size="lg" />
                </div>
                <span className="mt-1.5 text-[11px] text-slate-200 line-clamp-1 font-medium">
                  {p.displayName}
                </span>
              </button>
            );
          })}
        </div>

        <div className="pt-3 mt-3 border-t border-[#232836] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
