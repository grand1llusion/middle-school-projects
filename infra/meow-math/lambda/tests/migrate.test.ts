import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mkdtempSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const { ddb, idp } = await vi.hoisted(async () => {
  const f = await import('./fakes');
  return { ddb: new f.FakeDdb(), idp: new f.FakeIdp() };
});
vi.mock('../shared/db', () => ({ ddb: { send: (c: never) => ddb.send(c) }, TABLE: 'T' }));
vi.mock('../shared/idp', async (orig) => ({ ...(await orig<typeof import('../shared/idp')>()), idp, getPepper: async () => 'pep' }));
vi.mock('../shared/week', () => ({ getWeekId: () => '2026-11-30' }));

import { findOldPlayers, makePlan, runMigration } from '../../scripts/migrate-lib';
import { loginKid } from '../shared/kids';

const put = (it: Record<string, unknown>) => ddb.items.set(`${it['pk']}\u0000${it['sk']}`, it);
const legacyUsers = new Set<string>();
const legacy = { emailOf: async (s: string) => `${s}@example.com`, deleteUser: async (s: string) => { legacyUsers.delete(s); } };

function seed() {
  // Parent A: two kids + a club. Parent B: one kid, no progress yet.
  for (const s of ['parentA', 'parentB']) legacyUsers.add(s);
  put({ pk: 'P#parentA', sk: 'PROFILE' });
  put({ pk: 'P#parentA', sk: 'PLAYER#AAAAAAAAAAAA', displayName: 'Sparkly Otter 12', coat: 2, wear: ['hat'] });
  put({ pk: 'P#parentA', sk: 'PLAYER#BBBBBBBBBBBB', displayName: 'Fluffy Bunny 44', coat: 4, wear: [] });
  put({ pk: 'P#parentB', sk: 'PLAYER#CCCCCCCCCCCC', displayName: 'Cozy Koala 90', coat: 1, wear: [] });
  put({ pk: 'PL#AAAAAAAAAAAA', sk: 'PROGRESS', doc: { stars: 300 }, rev: 3 });
  put({ pk: 'PL#BBBBBBBBBBBB', sk: 'PROGRESS', doc: { stars: 20 }, rev: 1 });
  put({ pk: 'C#CLUB1', sk: 'META', name: 'Cousins', inviteCode: 'ABC234', ownerSub: 'parentA', gsi1pk: 'OWNER#parentA', gsi1sk: 'C#CLUB1' });
  put({ pk: 'C#CLUB1', sk: 'M#AAAAAAAAAAAA', displayName: 'Sparkly Otter 12' });
  put({ pk: 'PL#AAAAAAAAAAAA', sk: 'CLUB#CLUB1', clubId: 'CLUB1' });
  put({ pk: 'C#CLUB1#W#2026-11-30', sk: 'S#000007#AAAAAAAAAAAA', playerId: 'AAAAAAAAAAAA', displayName: 'Sparkly Otter 12', stars: 7 });
}
let dir: string;
beforeEach(() => { ddb.items.clear(); idp.users.clear(); legacyUsers.clear(); seed(); dir = mkdtempSync(join(tmpdir(), 'mig-')); });

describe('migration', () => {
  it('finds only old accounts, biggest first, and plans unique free names', async () => {
    const p = await findOldPlayers();
    expect(p.map(x => x.playerId)).toEqual(['AAAAAAAAAAAA', 'BBBBBBBBBBBB', 'CCCCCCCCCCCC']);
    const plan = await makePlan(p);
    expect(new Set(plan.map(r => r.newName)).size).toBe(3);
  });
  it('honours a name map and rejects names off the list', async () => {
    const p = await findOldPlayers();
    expect((await makePlan(p, { AAAAAAAAAAAA: 'fluffykitten' }))[0].newName).toBe('FluffyKitten');
    await expect(makePlan(p, { AAAAAAAAAAAA: 'Bob' })).rejects.toThrow(/not on the name list/);
  });
  it('moves progress and clubs, writes PINs that work, and removes the old parents', async () => {
    const plan = await makePlan(await findOldPlayers(), { AAAAAAAAAAAA: 'FluffyKitten' });
    const csv = join(dir, 'pins.csv');
    const r = await runMigration(plan, { csvPath: csv, legacy });
    expect(r.migrated).toBe(3);

    const rows = readFileSync(csv, 'utf8').trim().split('\n').slice(1).map(l => l.split(','));
    expect(rows).toHaveLength(3);
    const fk = rows.find(x => x[0] === 'FluffyKitten')!;
    expect(fk[2]).toBe('parentA@example.com');
    expect(fk[3]).toBe('300');

    const t = await loginKid('FluffyKitten', fk[1]);
    expect(t.playerId).toBe('AAAAAAAAAAAA');
    expect(ddb.get('PL#AAAAAAAAAAAA', 'PROGRESS')).toBeTruthy();      // progress untouched, same playerId
    expect(ddb.get(`P#${t.sub}`, 'PLAYER#AAAAAAAAAAAA')).toMatchObject({ displayName: 'FluffyKitten', coat: 2, wear: ['hat'], kid: true });
    expect(ddb.get('C#CLUB1', 'M#AAAAAAAAAAAA')?.['displayName']).toBe('FluffyKitten');
    expect(ddb.get('C#CLUB1#W#2026-11-30', 'S#000007#AAAAAAAAAAAA')?.['displayName']).toBe('FluffyKitten');
    expect(ddb.get('C#CLUB1', 'META')).toMatchObject({ ownerSub: t.sub, gsi1pk: `OWNER#${t.sub}` });
    expect(ddb.get('P#parentA', 'PLAYER#AAAAAAAAAAAA')).toBeUndefined();
    expect(ddb.get('P#parentA', 'PROFILE')).toBeUndefined();
    expect([...legacyUsers]).toEqual([]);
  });
  it('is safe to run twice: finished players are skipped and PINs are not changed', async () => {
    const csv = join(dir, 'pins.csv');
    await runMigration(await makePlan(await findOldPlayers()), { csvPath: csv, legacy });
    const before = readFileSync(csv, 'utf8');
    const again = await runMigration(await makePlan(await findOldPlayers()), { csvPath: csv, legacy });
    expect(again.migrated).toBe(0);
    expect(readFileSync(csv, 'utf8')).toBe(before);
  });
  it('resumes after a crash between creating the sign-in and writing the PIN', async () => {
    const plan = await makePlan(await findOldPlayers());
    const bPlan = plan.filter(p => p.playerId === 'CCCCCCCCCCCC');
    // simulate a crash: kid created, no CSV line, MIG row left 'started'
    const { createKid } = await import('../shared/kids');
    await createKid({ name: bPlan[0].newName, pin: '9999', playerId: 'CCCCCCCCCCCC' });
    put({ pk: 'MIG#CCCCCCCCCCCC', sk: 'MIG', name: bPlan[0].newName, oldSub: 'parentB', status: 'started' });
    const csv = join(dir, 'pins.csv');
    await runMigration(bPlan, { csvPath: csv, legacy });
    const row = readFileSync(csv, 'utf8').trim().split('\n')[1].split(',');
    await expect(loginKid(bPlan[0].newName, row[1])).resolves.toBeTruthy();
    expect(ddb.get('P#parentB', 'PLAYER#CCCCCCCCCCCC')).toBeUndefined();
  });
  it('refuses when there are more players than free names', async () => {
    const { ALL_NAMES } = await import('../shared/names');
    for (const n of ALL_NAMES.slice(0, 49)) put({ pk: `NAME#${n}`, sk: 'NAME', gsi1pk: 'NAMES', gsi1sk: n, status: 'active' });
    await expect(makePlan(await findOldPlayers())).rejects.toThrow(/Not enough free names/);
  });
});
