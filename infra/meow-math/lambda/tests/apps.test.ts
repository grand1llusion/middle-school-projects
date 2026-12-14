import { describe, it, expect, beforeEach, vi } from 'vitest';

const { ddb, idp } = await vi.hoisted(async () => {
  const f = await import('./fakes');
  return { ddb: new f.FakeDdb(), idp: new f.FakeIdp() };
});
vi.mock('../shared/db', () => ({ ddb: { send: (c: never) => ddb.send(c) }, TABLE: 'T' }));
vi.mock('../shared/idp', async (orig) => {
  const real = await orig<typeof import('../shared/idp')>();
  return { ...real, idp, getPepper: async () => 'test-pepper' };
});

import { createKid, eraseKid } from '../shared/kids';
import { getApp, putApp, MAX_DATA_CHARS } from '../handlers/apps';
import { handler } from '../index';

beforeEach(() => { ddb.items.clear(); idp.users.clear(); });

const ev = (sub: string, pid: string, appId: string, body?: unknown) => ({
  requestContext: { authorizer: { jwt: { claims: { sub } } } },
  pathParameters: { playerId: pid, appId },
  body: body === undefined ? undefined : JSON.stringify(body),
}) as never;
const j = (r: { body?: string }) => JSON.parse(r.body ?? '{}');
const doc = (xp: number) => JSON.stringify({ xp, m: {} });

describe('app save slot', () => {
  it('starts empty, saves, reads back, and bumps the revision', async () => {
    const a = await createKid({ name: 'LoudDog', pin: '1234' });
    expect(j(await getApp(ev(a.sub, a.playerId, 'flock-quest')) as never)).toEqual({ data: null, rev: 0, updatedAt: null });
    const w1 = await putApp(ev(a.sub, a.playerId, 'flock-quest', { data: doc(5), baseRev: 0 })) as { statusCode: number; body: string };
    expect(w1.statusCode).toBe(200); expect(j(w1).rev).toBe(1);
    const w2 = await putApp(ev(a.sub, a.playerId, 'flock-quest', { data: doc(9), baseRev: 1 })) as { body: string };
    expect(j(w2).rev).toBe(2);
    const r = j(await getApp(ev(a.sub, a.playerId, 'flock-quest')) as never);
    expect(JSON.parse(r.data).xp).toBe(9); expect(r.rev).toBe(2);
  });

  it('refuses a stale writer with 409 and hands back the current copy', async () => {
    const a = await createKid({ name: 'LoudDog', pin: '1234' });
    await putApp(ev(a.sub, a.playerId, 'flock-quest', { data: doc(5), baseRev: 0 }));
    await putApp(ev(a.sub, a.playerId, 'flock-quest', { data: doc(7), baseRev: 1 }));
    const stale = await putApp(ev(a.sub, a.playerId, 'flock-quest', { data: doc(6), baseRev: 1 })) as { statusCode: number; body: string };
    expect(stale.statusCode).toBe(409);
    expect(j(stale).rev).toBe(2); expect(JSON.parse(j(stale).data).xp).toBe(7);
    const first = await putApp(ev(a.sub, a.playerId, 'flock-quest', { data: doc(1), baseRev: 0 })) as { statusCode: number };
    expect(first.statusCode).toBe(409);       // baseRev 0 may only create
  });

  it('keeps one kid out of another kid\'s slot', async () => {
    const a = await createKid({ name: 'LoudDog', pin: '1234' });
    const b = await createKid({ name: 'ShyCat', pin: '4321' });
    await putApp(ev(a.sub, a.playerId, 'flock-quest', { data: doc(5), baseRev: 0 }));
    const peek = await getApp(ev(b.sub, a.playerId, 'flock-quest')) as { statusCode: number };
    const poke = await putApp(ev(b.sub, a.playerId, 'flock-quest', { data: doc(99), baseRev: 1 })) as { statusCode: number };
    expect(peek.statusCode).toBe(404); expect(poke.statusCode).toBe(404);
    expect(JSON.parse(ddb.get(`PL#${a.playerId}`, 'APP#flock-quest')!['data'] as string).xp).toBe(5);
  });

  it('rejects unknown apps, bad bodies, non-JSON data and oversize data', async () => {
    const a = await createKid({ name: 'LoudDog', pin: '1234' });
    const st = async (e: never) => ((await (putApp(e) as Promise<{ statusCode: number }>)).statusCode);
    expect(await st(ev(a.sub, a.playerId, 'other-app', { data: doc(1), baseRev: 0 }))).toBe(404);
    expect(await st(ev(a.sub, a.playerId, 'flock-quest', { data: 'not json{', baseRev: 0 }))).toBe(400);
    expect(await st(ev(a.sub, a.playerId, 'flock-quest', { data: doc(1) }))).toBe(400);
    expect(await st(ev(a.sub, a.playerId, 'flock-quest', { data: doc(1), baseRev: 0, extra: 1 }))).toBe(400);
    expect(await st(ev(a.sub, a.playerId, 'flock-quest', { data: JSON.stringify({ pad: 'x'.repeat(MAX_DATA_CHARS) }), baseRev: 0 }))).toBe(400);
    const e = { ...(ev(a.sub, a.playerId, 'flock-quest') as object), body: '{bad' } as never;
    expect(await st(e)).toBe(400);
  });

  it('is routed by the Lambda entry point and erased with the account', async () => {
    const a = await createKid({ name: 'LoudDog', pin: '1234' });
    const routed = await handler({ ...(ev(a.sub, a.playerId, 'flock-quest', { data: doc(3), baseRev: 0 }) as object), routeKey: 'PUT /v1/players/{playerId}/apps/{appId}' } as never) as { statusCode: number };
    expect(routed.statusCode).toBe(200);
    expect(ddb.get(`PL#${a.playerId}`, 'APP#flock-quest')).toBeTruthy();
    await eraseKid(a.sub);
    expect(ddb.get(`PL#${a.playerId}`, 'APP#flock-quest')).toBeUndefined();
  });
});
