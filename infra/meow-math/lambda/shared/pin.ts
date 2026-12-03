import { createHmac } from 'crypto';

export const validPin = (p: unknown): p is string => typeof p === 'string' && /^\d{4}$/.test(p);

/**
 * Cognito needs a long password; a 4-digit PIN is not one. The password is derived from the
 * PIN with a server-side secret (pepper), so the PIN is never stored anywhere.
 * "Aa1!" guarantees the Cognito complexity rules are met.
 */
export function derivePassword(pepper: string, canonName: string, pin: string): string {
  return createHmac('sha256', pepper).update(`v1:${canonName}:${pin}`).digest('base64url') + 'Aa1!';
}

export const MAX_FAILS = 5;
export const LOCK_MS = 15 * 60 * 1000;

export const lockRemainingSec = (lockedUntil: number | undefined, now: number): number =>
  lockedUntil && lockedUntil > now ? Math.ceil((lockedUntil - now) / 1000) : 0;
