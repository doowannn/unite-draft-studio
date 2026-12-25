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
      className="fixed inset-0 z-[60] bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-t-2xl sm:rounded-xl bg-[#13161d] border-t sm:border border-[#3a4459] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-5 max-h-[90dvh] sm:max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#252b3b]">
          <div>
            <h3 className="font-display font-bold text-lg text-white">{title}</h3>
            <p className="text-xs text-slate-400">
              Urut berdasarkan Nomor Pokédex ({selected.length} dipilih)
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup pemilih Pokémon"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-[#1b202b] text-slate-200 hover:text-white border border-[#3a4459]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 my-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              aria-label="Cari nama atau nomor Pokédex"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau nomor Pokédex..."
              autoFocus
              className="w-full h-10 sm:h-auto pl-8 pr-3 py-1.5 rounded-lg bg-[#0c0e12] border border-[#3a4459] text-xs text-white"
            />
          </div>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:flex-wrap">
            {ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`min-h-[36px] sm:min-h-0 px-2.5 sm:px-2 py-1 rounded-lg text-[11px] font-medium border shrink-0 ${
                  role === r
                    ? 'bg-[#232938] border-slate-400 text-white'
                    : 'bg-[#0c0e12] border-[#252b3b] text-slate-300 hover:text-white'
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

        <div className="pt-3 mt-3 border-t border-[#252b3b] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto h-11 sm:h-auto px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-semibold text-white"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
