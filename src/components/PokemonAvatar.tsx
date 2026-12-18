import { useState } from 'react';
import { POKEMON_BY_SLUG, ROLE_META } from '../data/pokemonCatalog';

interface PokemonAvatarProps {
  slug: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showRoleBorder?: boolean;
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
}: PokemonAvatarProps) {
  const [errored, setErrored] = useState(false);
  const p = POKEMON_BY_SLUG[slug];
  if (!p) return null;

  const roleStyle = ROLE_META[p.role];

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg bg-slate-900 flex items-center justify-center ${SIZE_MAP[size]} ${
        showRoleBorder ? `border-2 ${roleStyle.border}` : 'border border-slate-700'
      } ${className}`}
      title={`${p.displayName} (${p.role} · ${p.range} · ${p.damageType})`}
    >
      {!errored ? (
        <img
          src={p.thumbnailUrl}
          alt={p.displayName}
          loading="lazy"
          onError={() => setErrored(true)}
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
