import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FakeDdb, FakeIdp } from './fakes';

const { ddb, idp } = await vi.hoisted(async () => {
  const f = await import('./fakes');
  return { ddb: new f.FakeDdb(), idp: new f.FakeIdp() };
});
vi.mock('../shared/db', () => ({ ddb: { send: (c: never) => ddb.send(c) }, TABLE: 'T' }));
vi.mock('../shared/idp', async (orig) => {
  const real = await orig<typeof import('../shared/idp')>();
  return { ...real, idp, getPepper: async () => 'test-pepper' };
});

import { createKid, loginKid, resetPin, eraseKid, freeNames, takenNames, NameTaken, Locked, BadCredentials } from '../shared/kids';
import { ALL_NAMES, canonicalName, pickAvailable } from '../shared/names';
import { derivePassword, validPin } from '../shared/pin';
import { claim, login, namesAvailable } from '../handlers/auth';
import { deleteAccount } from '../handlers/account';
import { listPlayers } from '../handlers/players';
import { readFileSync } from 'fs';
import { join } from 'path';

beforeEach(() => { ddb.items.clear(); idp.users.clear(); idp.failCreate = false; idp.authCalls = 0; });

const ev = (body: unknown, q?: Record<string, string>) => ({ body: JSON.stringify(body), queryStringParameters: q }) as never;
const jwtEv = (sub: string) => ({ requestContext: { authorizer: { jwt: { claims: { sub } } } } }) as never;
const body = (r: { body?: string }) => JSON.parse(r.body ?? '{}');

describe('names', () => {
  it('has 50 unique CamelCase names, identical in both copies', () => {
    expect(ALL_NAMES.length).toBe(50);
    expect(new Set(ALL_NAMES.map(n => n.toLowerCase())).size).toBe(50);
    for (const n of ALL_NAMES) expect(n).toMatch(/^[A-Z][a-z]+[A-Z][a-z]+$/);
    const src = JSON.parse(readFileSync(join(__dirname, '../../../../_src/math-grade2/animal-names.json'), 'utf8'));
    expect(src.names).toEqual(ALL_NAMES);
  });
  it('canonicalises any capitalisation and rejects other names', () => {
    expect(canonicalName('fluffykitten')).toBe('FluffyKitten');
    expect(canonicalName(' LOUDDOG ')).toBe('LoudDog');
    expect(canonicalName('Bob')).toBeNull();
    expect(canonicalName(5)).toBeNull();
  });
  it('picks 5 free names, avoids the excluded ones when it can, and handles few names left', () => {
    const picks = pickAvailable(ALL_NAMES, 5, ALL_NAMES.slice(0, 5));
    expect(picks.length).toBe(5);
    expect(picks.some(p => ALL_NAMES.slice(0, 5).includes(p))).toBe(false);
    expect(pickAvailable(['A', 'B'], 5)).toHaveLength(2);
    expect(pickAvailable(['A', 'B', 'C', 'D', 'E', 'F'], 5, ['A', 'B', 'C', 'D', 'E'])).toHaveLength(5);
    expect(pickAvailable([], 5)).toEqual([]);
  });
});

describe('pin', () => {
  it('accepts exactly 4 digits', () => {
    expect(validPin('1234')).toBe(true);
    for (const bad of ['123', '12345', 'abcd', '12 4', 1234, null]) expect(validPin(bad)).toBe(false);
  });
  it('derives a deterministic password that differs by name, pin and pepper', () => {
    const a = derivePassword('p', 'LoudDog', '1234');
    expect(a).toBe(derivePassword('p', 'LoudDog', '1234'));
    expect(a).not.toBe(derivePassword('p', 'LoudDog', '1235'));
    expect(a).not.toBe(derivePassword('p', 'LuckyDuck', '1234'));
    expect(a).not.toBe(derivePassword('q', 'LoudDog', '1234'));
    expect(a.length).toBeGreaterThanOrEqual(12);
    expect(a).not.toContain('1234');
  });
});

describe('claim', () => {
  it('creates the account, signs in, and the name is then taken', async () => {
    const r = await claim(ev({ name: 'loudDOG', pin: '4321' })) as { statusCode: number; body: string };
    expect(r.statusCode).toBe(200);
    const b = body(r);
    expect(b.displayName).toBe('LoudDog');
    expect(b.playerId).toHaveLength(12);
    expect(b.idToken).toBe('id');
    expect(idp.users.has('louddog')).toBe(true);
    expect((await takenNames()).active).toEqual(['LoudDog']);
    expect((await freeNames())).not.toContain('LoudDog');
    const again = await claim(ev({ name: 'LoudDog', pin: '1111' })) as { statusCode: number; body: string };
    expect(again.statusCode).toBe(409);
    expect(body(again).error).toBe('name_taken');
  });
  it('two simultaneous claims: exactly one wins', async () => {
    const rs = await Promise.all([claim(ev({ name: 'LuckyDuck', pin: '1111' })), claim(ev({ name: 'LuckyDuck', pin: '2222' }))]) as Array<{ statusCode: number }>;
    expect(rs.map(r => r.statusCode).sort()).toEqual([200, 409]);
    expect(idp.users.size).toBe(1);
  });
  it('rejects names not on the list and bad PINs', async () => {
    for (const b of [{ name: 'Bob', pin: '1234' }, { name: 'LoudDog', pin: '12' }, { name: 'LoudDog', pin: 'abcd' }, { name: 'LoudDog', pin: '1234', extra: 1 }]) {
      expect(((await claim(ev(b))) as { statusCode: number }).statusCode).toBe(400);
    }
    expect(idp.users.size).toBe(0);
  });
  it('rolls the claim back if Cognito fails, so the name is not lost', async () => {
    idp.failCreate = true;
    await expect(claim(ev({ name: 'SillyGoose', pin: '1234' }))).rejects.toThrow();
    expect(ddb.get('NAME#SillyGoose', 'NAME')).toBeUndefined();
    idp.failCreate = false;
    expect(((await claim(ev({ name: 'SillyGoose', pin: '1234' }))) as { statusCode: number }).statusCode).toBe(200);
  });
  it('lists 5 free names and reports when none are left', async () => {
    const r = body(await namesAvailable(ev({}, { count: '5' })) as never);
    expect(r.names).toHaveLength(5);
    for (const n of ALL_NAMES) ddb.items.set(`NAME#${n}\u0000NAME`, { pk: `NAME#${n}`, sk: 'NAME', gsi1pk: 'NAMES', gsi1sk: n, status: 'active' });
    expect(body(await namesAvailable(ev({}, {})) as never)).toEqual({ names: [], full: true });
  });
});

describe('login and lockout', () => {
  beforeEach(async () => { await createKid({ name: 'LoudDog', pin: '1234' }); });
  const T0 = 1_700_000_000_000;

  it('signs in with the right PIN', async () => {
    const t = await loginKid('LoudDog', '1234', T0);
    expect(t.displayName).toBe('LoudDog');
  });
  it('wrong name and wrong PIN give the same 401', async () => {
    const a = await login(ev({ name: 'LoudDog', pin: '0000' })) as { statusCode: number; body: string };
    const b = await login(ev({ name: 'LuckyDuck', pin: '0000' })) as { statusCode: number; body: string };
    const c = await login(ev({ name: 'nobody', pin: '0000' })) as { statusCode: number; body: string };
    for (const r of [a, b, c]) { expect(r.statusCode).toBe(401); expect(body(r)).toEqual({ error: 'bad_login' }); }
  });
  it('locks for 15 minutes after 5 wrong PINs, even for the right PIN, then recovers', async () => {
    for (let i = 0; i < 4; i++) await expect(loginKid('LoudDog', '0000', T0 + i)).rejects.toBeInstanceOf(BadCredentials);
    await expect(loginKid('LoudDog', '0000', T0 + 5)).rejects.toBeInstanceOf(Locked);
    await expect(loginKid('LoudDog', '1234', T0 + 60_000)).rejects.toBeInstanceOf(Locked);
    const calls = idp.authCalls;
    await expect(loginKid('LoudDog', '1234', T0 + 60_000)).rejects.toBeInstanceOf(Locked);
    expect(idp.authCalls).toBe(calls); // lock stops guesses before they reach Cognito
    vi.useFakeTimers(); vi.setSystemTime(T0 + 60_000);
    const r = await login(ev({ name: 'LoudDog', pin: '1234' })) as { statusCode: number; body: string };
    vi.useRealTimers();
    expect(r.statusCode).toBe(429);
    expect(body(r).retryAfterSec).toBeGreaterThan(0);
    await expect(loginKid('LoudDog', '1234', T0 + 15 * 60_000 + 10)).resolves.toBeTruthy();
  });
  it('a correct login clears earlier failures', async () => {
    for (let i = 0; i < 3; i++) await expect(loginKid('LoudDog', '0000', T0)).rejects.toBeInstanceOf(BadCredentials);
    await loginKid('LoudDog', '1234', T0);
    for (let i = 0; i < 4; i++) await expect(loginKid('LoudDog', '0000', T0)).rejects.toBeInstanceOf(BadCredentials);
  });
  it('reset-pin sets a new PIN and clears the lock', async () => {
    for (let i = 0; i < 5; i++) await loginKid('LoudDog', '0000', T0).catch(() => {});
    await resetPin('LoudDog', '7777');
    await expect(loginKid('LoudDog', '1234', T0 + 1)).rejects.toBeInstanceOf(BadCredentials);
    await expect(loginKid('LoudDog', '7777', T0 + 2)).resolves.toBeTruthy();
  });
});

describe('players and erase', () => {
  it('one kid account has exactly one player, and delete frees the name', async () => {
    const { sub, playerId } = await createKid({ name: 'BraveLion', pin: '1111' });
    const r = body(await listPlayers(jwtEv(sub)) as never);
    expect(r.players).toHaveLength(1);
    expect(r.players[0]).toMatchObject({ playerId, displayName: 'BraveLion' });
    ddb.items.set(`PL#${playerId}\u0000PROGRESS`, { pk: `PL#${playerId}`, sk: 'PROGRESS', doc: {} });
    await deleteAccount(jwtEv(sub));
    expect(idp.users.size).toBe(0);
    expect(ddb.all().filter(i => String(i['pk']).includes(playerId))).toHaveLength(0);
    expect(await freeNames()).toContain('BraveLion');
    await expect(createKid({ name: 'BraveLion', pin: '2222' })).resolves.toBeTruthy();
  });
  it('createKid throws NameTaken on a repeat', async () => {
    await createKid({ name: 'SnugglyBear', pin: '1111' });
    await expect(createKid({ name: 'SnugglyBear', pin: '2222' })).rejects.toBeInstanceOf(NameTaken);
  });
});
