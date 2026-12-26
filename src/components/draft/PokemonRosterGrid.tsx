import { ROLE_META } from '../../data/pokemonCatalog';
import type {
  AttackRange,
  DamageType,
  PokemonData,
  PokemonRole,
} from '../../types/pokemon';
import { RoleIcon } from '../BrandAssets';
import { PokemonAvatar } from '../PokemonAvatar';
import { ROLES } from './draftUiHelpers';

interface PokemonRosterGridProps {
  roleFilter: PokemonRole | 'All';
  onRoleFilterChange: (role: PokemonRole | 'All') => void;
  damageFilter: DamageType | 'All';
  onDamageFilterChange: (damage: DamageType | 'All') => void;
  rangeFilter: AttackRange | 'All';
  onRangeFilterChange: (range: AttackRange | 'All') => void;
  filteredPokemon: PokemonData[];
  takenInSet: Set<string>;
  fearlessLocked: Set<string>;
  activePickConflicts: Set<string>;
  rivalHighlights: { mustBan: Set<string>; priority: Set<string> };
  myTeamPoolSlugs: Set<string>;
  myTeamTag: string;
  onSelectPokemon: (slug: string) => void;
}

export function PokemonRosterGrid({
  roleFilter,
  onRoleFilterChange,
  damageFilter,
  onDamageFilterChange,
  rangeFilter,
  onRangeFilterChange,
  filteredPokemon,
  takenInSet,
  fearlessLocked,
  activePickConflicts,
  rivalHighlights,
  myTeamPoolSlugs,
  myTeamTag,
  onSelectPokemon,
}: PokemonRosterGridProps) {
  return (
    <div className="rounded-md border border-[#1f2533] bg-[#10131a] p-2.5 sm:p-3 flex-1 flex flex-col min-h-0 min-w-0">
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar sm:flex-wrap">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRoleFilterChange(r)}
              className={`flex items-center gap-1 min-h-[36px] sm:min-h-0 px-2 py-1 rounded text-[11px] font-medium border shrink-0 transition-colors ${
                roleFilter === r
                  ? 'bg-[#1b212e] border-[#64748b] text-[#f8fafc]'
                  : 'bg-[#141821] border-[#1f2533] text-[#9aa5b8] hover:text-[#f8fafc]'
              }`}
            >
              {r !== 'All' && <RoleIcon role={r} className="w-3 h-3" />}
              {r === 'All' ? 'Semua' : r}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto">
          <select
            aria-label="Filter tipe damage"
            value={damageFilter}
            onChange={(e) => onDamageFilterChange(e.target.value as DamageType | 'All')}
            className="h-9 sm:h-auto px-2 py-1 rounded bg-[#141821] border border-[#5c6882] text-[11px] text-[#d4dce8]"
          >
            <option value="All">Damage: Semua</option>
            <option value="Physical">Physical</option>
            <option value="Special">Special</option>
          </select>

          <select
            aria-label="Filter jarak serang"
            value={rangeFilter}
            onChange={(e) => onRangeFilterChange(e.target.value as AttackRange | 'All')}
            className="h-9 sm:h-auto px-2 py-1 rounded bg-[#141821] border border-[#5c6882] text-[11px] text-[#d4dce8]"
          >
            <option value="All">Jarak: Semua</option>
            <option value="Melee">Melee</option>
            <option value="Ranged">Ranged</option>
          </select>
        </div>
      </div>

      {/* Desktop pins the grid inside the remaining column height so the board stays locked to 1 viewport. */}
      <div className="relative flex-1 lg:min-h-[280px]">
        <div className="lg:absolute lg:inset-0 grid grid-cols-4 sm:grid-cols-5 gap-1.5 sm:gap-2 overflow-y-visible lg:overflow-y-auto lg:pr-1 content-start">
          {filteredPokemon.map((p) => {
            const isTaken = takenInSet.has(p.slug);
            const isFearless = fearlessLocked.has(p.slug);
            const isConflict = activePickConflicts.has(p.slug);
            const isMustBan = rivalHighlights.mustBan.has(p.slug);
            const isPriority = rivalHighlights.priority.has(p.slug);
            const isMyPool = myTeamPoolSlugs.has(p.slug);
            const disabled = isTaken || isFearless || isConflict;

            return (
              <button
                key={p.slug}
                type="button"
                disabled={disabled}
                onClick={() => onSelectPokemon(p.slug)}
                className={`relative flex flex-col items-center px-1 sm:px-1.5 pt-2 sm:pt-1.5 pb-1 rounded border transition text-center ${
                  disabled
                    ? 'opacity-30 grayscale cursor-not-allowed border-[#1f2533] bg-[#090b0f]'
                    : ROLE_META[p.role].tile
                }`}
              >
                <span className="absolute top-0.5 left-1 text-[8px] leading-none font-mono text-slate-100/90">
                  #{String(p.pokedexNumber).padStart(3, '0')}
                </span>
                {isMustBan && !disabled && (
                  <span className="absolute top-0.5 right-1 px-1 py-0.5 rounded-[3px] text-[8px] leading-none font-bold bg-[#c82d42] text-white">
                    BAN
                  </span>
                )}
                {!isMustBan && isPriority && !disabled && (
                  <span className="absolute top-0.5 right-1 px-1 py-0.5 rounded-[3px] text-[8px] leading-none font-bold bg-[#e58632] text-[#090b0f]">
                    PRIO
                  </span>
                )}
                {!isMustBan && !isPriority && isMyPool && !disabled && (
                  <span className="absolute top-0.5 right-1 px-1 py-0.5 rounded-[3px] text-[8px] leading-none font-bold bg-[#6d3be8] text-white">
                    {myTeamTag || 'SKJ'}
                  </span>
                )}
                {isFearless && !isTaken && (
                  <span className="absolute top-0.5 right-1 px-1 py-0.5 rounded-[3px] text-[7px] leading-none font-bold bg-[#f5b951]/25 text-[#f5b951]">
                    FL
                  </span>
                )}
                <div className="mt-0.5">
                  <PokemonAvatar slug={p.slug} size="lg" />
                </div>
                <span className="mt-1 text-[10px] sm:text-[11px] font-medium text-[#f8fafc] leading-tight line-clamp-1">
                  {p.displayName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
