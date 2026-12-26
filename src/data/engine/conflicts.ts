export const GLOBAL_SAME_CHARACTER_GROUPS: string[][] = [
  ['scyther', 'scizor'],
];

// Different Mega/X/Y licenses may appear on opposite teams, only blocked on the same team.
export const SAME_TEAM_ONLY_EXCLUSION_GROUPS: string[][] = [
  ['mewtwox', 'mewtwoy'],
  ['charizard', 'mega-charizard-x', 'mega-charizard-y'],
  ['lucario', 'mega-lucario'],
  ['gyarados', 'mega-gyarados'],
];

export const SPECIES_EXCLUSION_GROUPS: string[][] = [
  ...SAME_TEAM_ONLY_EXCLUSION_GROUPS,
  ...GLOBAL_SAME_CHARACTER_GROUPS,
];

export function getConflictingSpeciesSlugs(slug: string): string[] {
  const conflicts = new Set<string>();
  for (const group of SPECIES_EXCLUSION_GROUPS) {
    if (group.includes(slug)) {
      for (const s of group) {
        if (s !== slug) conflicts.add(s);
      }
    }
  }
  return Array.from(conflicts);
}

export function getGlobalCharacterConflictSlugs(slug: string): string[] {
  const conflicts = new Set<string>();
  for (const group of GLOBAL_SAME_CHARACTER_GROUPS) {
    if (group.includes(slug)) {
      for (const s of group) {
        if (s !== slug) conflicts.add(s);
      }
    }
  }
  return Array.from(conflicts);
}

export function getTeamPickConflicts(
  slug: string,
  sameTeamSlugs: (string | null)[],
  enemyTeamSlugs: (string | null)[]
): string[] {
  const hits = new Set<string>();
  const sameTeamBlocked = new Set(getConflictingSpeciesSlugs(slug));
  const globalBlocked = new Set(getGlobalCharacterConflictSlugs(slug));
  for (const s of sameTeamSlugs) {
    if (s && sameTeamBlocked.has(s)) hits.add(s);
  }
  for (const s of enemyTeamSlugs) {
    if (s && globalBlocked.has(s)) hits.add(s);
  }
  return Array.from(hits);
}
