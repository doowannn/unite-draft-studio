import type { PokemonRole } from '../types/pokemon';

export function UniteStudioLogo({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Split stadium ring: Purple (left) & Orange (right) */}
      <path
        d="M16 3C8.82 3 3 8.82 3 16C3 23.18 8.82 29 16 29V24.5C11.31 24.5 7.5 20.69 7.5 16C7.5 11.31 11.31 7.5 16 7.5V3Z"
        fill="#A855F7"
      />
      <path
        d="M16 3C23.18 3 29 8.82 29 16C29 23.18 23.18 29 16 29V24.5C20.69 24.5 24.5 20.69 24.5 16C24.5 11.31 20.69 7.5 16 7.5V3Z"
        fill="#F97316"
      />
      {/* Center Pokeball arena node */}
      <circle cx="16" cy="16" r="4.2" fill="#0C0E12" stroke="#E2E8F0" strokeWidth="1.8" />
      <circle cx="16" cy="16" r="1.4" fill="#E2E8F0" />
    </svg>
  );
}

export function RoleIcon({
  role,
  className = 'w-3.5 h-3.5',
}: {
  role: PokemonRole;
  className?: string;
}) {
  switch (role) {
    case 'Attacker':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M10 2L12.5 7.5L18 10L12.5 12.5L10 18L7.5 12.5L2 10L7.5 7.5L10 2Z" fill="#F16C38" />
        </svg>
      );
    case 'All-Rounder':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="4" width="12" height="12" rx="2" transform="rotate(45 10 10)" fill="#CE5FD3" />
        </svg>
      );
    case 'Defender':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M10 2.5L16.5 5.2V10.4C16.5 14.3 13.7 16.9 10 18C6.3 16.9 3.5 14.3 3.5 10.4V5.2L10 2.5Z" fill="#86C93A" />
        </svg>
      );
    case 'Speedster':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M11.5 2L4 11H10L8.5 18L16 9H10L11.5 2Z" fill="#29A5E3" />
        </svg>
      );
    case 'Supporter':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M8 3H12V8H17V12H12V17H8V12H3V8H8V3Z" fill="#EAB308" />
        </svg>
      );
  }
}

export function RayquazaIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="#10B981" strokeWidth="1.6" strokeDasharray="3 2" />
      <path
        d="M7 14.5C7 11 9.5 7.5 12 6C14.5 7.5 17 11 17 14.5C15.2 13.2 13.6 13.2 12 15C10.4 13.2 8.8 13.2 7 14.5Z"
        fill="#10B981"
      />
      <circle cx="12" cy="10.5" r="1.2" fill="#0C0E12" />
    </svg>
  );
}

export function RegielekiIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M11 2L4.5 10.5H9.5L8.5 18L15.5 9.5H10.5L11 2Z" fill="#F59E0B" />
    </svg>
  );
}

export function GoalRingIcon({
  color = '#A855F7',
  broken = false,
  className = 'w-4 h-4',
}: {
  color?: string;
  broken?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle
        cx="10"
        cy="10"
        r="7"
        stroke={broken ? '#475569' : color}
        strokeWidth="2"
        strokeDasharray={broken ? '3 3' : undefined}
      />
      {!broken && <circle cx="10" cy="10" r="2.5" fill={color} />}
    </svg>
  );
}
