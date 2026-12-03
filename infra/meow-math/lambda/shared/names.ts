import data from '../data/animal-names.json';

export const ALL_NAMES: string[] = data.names;
const BY_LOWER = new Map(ALL_NAMES.map(n => [n.toLowerCase(), n]));

/** Returns the canonical CamelCase name for any capitalisation, or null if it is not on the list. */
export function canonicalName(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  return BY_LOWER.get(input.trim().toLowerCase()) ?? null;
}

/** Cognito usernames are the lower-cased name. */
export const cognitoUsername = (canon: string): string => canon.toLowerCase();

const shuffle = <T>(a: T[], rnd = Math.random): T[] => {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
};

/** Up to `count` free names, avoiding `exclude` while enough others remain. */
export function pickAvailable(free: string[], count: number, exclude: string[] = [], rnd = Math.random): string[] {
  const ex = new Set(exclude.map(e => e.toLowerCase()));
  const fresh = shuffle(free.filter(n => !ex.has(n.toLowerCase())), rnd);
  if (fresh.length >= count) return fresh.slice(0, count);
  const rest = shuffle(free.filter(n => ex.has(n.toLowerCase())), rnd);
  return [...fresh, ...rest].slice(0, count);
}
