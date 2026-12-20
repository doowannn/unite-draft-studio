import { useState } from 'react';
import { POKEMON_BY_SLUG, ROLE_META } from '../data/pokemonCatalog';

interface PokemonAvatarProps {
  slug: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showRoleBorder?: boolean;
  eager?: boolean;
}

const SIZE_MAP = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-[10px]',
  md: 'w-11 h-11 text-xs',
  lg: 'w-14 h-14 text-sm',
};

export function PokemonAvatar({
  slug,
  size = 'md',
  className = '',
  showRoleBorder = true,
  eager = false,
}: PokemonAvatarProps) {
  // Track failed slug + stage so error state resets automatically whenever `slug` changes
  const [failState, setFailState] = useState<{ slug: string; stage: 0 | 1 | 2 }>({
    slug,
    stage: 0,
  });
  const p = POKEMON_BY_SLUG[slug];
  if (!p) return null;

  const stage = failState.slug === slug ? failState.stage : 0;
  const src = stage === 0 ? `/pokemon/${slug}.webp` : p.thumbnailUrl;
  const roleStyle = ROLE_META[p.role];

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg bg-slate-900 flex items-center justify-center ${SIZE_MAP[size]} ${
        showRoleBorder ? `border-2 ${roleStyle.border}` : 'border border-slate-700'
      } ${className}`}
      title={`${p.displayName} (${p.role} · ${p.range} · ${p.damageType})`}
    >
      {stage < 2 ? (
        <img
          src={src}
          alt={p.displayName}
          loading={eager ? 'eager' : 'lazy'}
          onError={() =>
            setFailState((prev) => ({
              slug,
              stage: prev.slug === slug && prev.stage === 0 ? 1 : 2,
            }))
          }
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="font-bold text-slate-300 uppercase">
          {p.displayName.slice(0, 2)}
        </span>
      )}
    </div>
  );
}
