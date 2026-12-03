import { describe, it, expect, beforeEach, vi } from 'vitest';

const { ddb, week } = await vi.hoisted(async () => {
  const f = await import('./fakes');
  return { ddb: new f.FakeDdb(), week: { id: '2026-11-30' } };
});
vi.mock('../shared/db', () => ({ ddb: { send: (c: never) => ddb.send(c) }, TABLE: 'T' }));
vi.mock('../shared/week', () => ({ getWeekId: () => week.id }));
vi.mock('@aws-sdk/client-cloudwatch', () => ({ CloudWatchClient: class { send() { return Promise.resolve(); } }, PutMetricDataCommand: class {} }));

import { putProgress } from '../handlers/progress';
import { getLeaderboard } from '../handlers/clubs';
import { weeklyScore, rankRows } from '../shared/weekly';

const SUB = (n: number) => `sub${n}`;
const PID = (n: number) => `PLAYER${String(n).padStart(6, '0')}`;
const doc = (stars: number) => ({ stars, solved: stars, area: {}, catAreas: [], cats: [{ name: 'Mimi', coat: 0, wear: [] }], got: 0, food: 1, treats: 0, water: 50, streak: 1, day: '2026-12-01' });
const evPut = (n: number, stars: number) => ({
  requestContext: { authorizer: { jwt: { claims: { sub: SUB(n) } } } }, pathParameters: { playerId: PID(n) },
  body: JSON.stringify({ doc: doc(stars), baseRev: 0 }),
}) as never;
const evBoard = (n: number, period = 'week') => ({
  requestContext: { authorizer: { jwt: { claims: { sub: SUB(n) } } } }, pathParameters: { clubId: 'CLUB1' }, queryStringParameters: { playerId: PID(n), period },
}) as never;
const board = async (n: number, period?: string) => JSON.parse(((await getLeaderboard(evBoard(n, period))) as { body: string }).body);

function addKid(n: number, name: string, opts: { lifetime?: number; inClub?: boolean } = {}) {
  ddb.items.set(`P#${SUB(n)}\u0000PLAYER#${PID(n)}`, { pk: `P#${SUB(n)}`, sk: `PLAYER#${PID(n)}`, displayName: name, coat: n % 6, wear: [] });
  if (opts.lifetime !== undefined) {
    ddb.items.set(`PL#${PID(n)}\u0000PROGRESS`, { pk: `PL#${PID(n)}`, sk: 'PROGRESS', doc: doc(opts.lifetime), rev: 1, updatedAt: '2026-11-01T00:00:00Z', lastStars: opts.lifetime, rateWindowStart: 0, rateWindowEarned: 0 });
  }
  if (opts.inClub !== false) {
    ddb.items.set(`C#CLUB1\u0000M#${PID(n)}`, { pk: 'C#CLUB1', sk: `M#${PID(n)}`, displayName: name, coat: n % 6, wear: [], joinedAt: 'x' });
    ddb.items.set(`PL#${PID(n)}\u0000CLUB#CLUB1`, { pk: `PL#${PID(n)}`, sk: 'CLUB#CLUB1', clubId: 'CLUB1', joinedAt: 'x' });
  }
}
beforeEach(() => { ddb.items.clear(); week.id = '2026-11-30'; });

describe('weeklyScore (pure)', () => {
  it('starts a new week at the stars held before this sync', () => {
    expect(weeklyScore({ weekId: '2026-11-23', baseStars: 40 }, '2026-11-30', 100, 112)).toEqual({ base: { weekId: '2026-11-30', baseStars: 100 }, score: 12 });
  });
  it('keeps the baseline within a week and never goes negative', () => {
    expect(weeklyScore({ weekId: '2026-11-30', baseStars: 100 }, '2026-11-30', 130, 140).score).toBe(40);
    expect(weeklyScore({ weekId: '2026-11-30', baseStars: 100 }, '2026-11-30', 90, 90).score).toBe(0);
  });
  it('a brand-new player starts at 0', () => {
    expect(weeklyScore(undefined, '2026-11-30', 0, 8).score).toBe(8);
  });
  it('breaks ties by who got there first, then by name', () => {
    const r = rankRows([
      { playerId: 'a', stars: 5, reachedAt: '2026-12-01T10:00:00Z', displayName: 'Z' },
      { playerId: 'b', stars: 5, reachedAt: '2026-12-01T09:00:00Z', displayName: 'Y' },
      { playerId: 'c', stars: 9, reachedAt: '2026-12-01T12:00:00Z', displayName: 'X' },
      { playerId: 'd', stars: 0, displayName: 'B' }, { playerId: 'e', stars: 0, displayName: 'A' },
    ]);
    expect(r.map(x => x.playerId)).toEqual(['c', 'b', 'a', 'e', 'd']);
    expect(r.map(x => x.rank)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('weekly board', () => {
  it('shows stars earned this week, not lifetime stars', async () => {
    addKid(1, 'LoudDog', { lifetime: 500 });
    await putProgress(evPut(1, 512));
    const b = await board(1);
    expect(b.rows[0]).toMatchObject({ displayName: 'LoudDog', stars: 12, rank: 1 });
    expect(b.ownRow.stars).toBe(12);
  });
  it('lists quiet members at 0 and ranks the player correctly', async () => {
    addKid(1, 'LoudDog', { lifetime: 10 }); addKid(2, 'LuckyDuck', { lifetime: 80 }); addKid(3, 'SleepyPanda', { lifetime: 0 });
    await putProgress(evPut(1, 15));
    const b = await board(3);
    expect(b.rows.map((r: { displayName: string; stars: number }) => [r.displayName, r.stars])).toEqual([['LoudDog', 5], ['LuckyDuck', 0], ['SleepyPanda', 0]]);
    expect(b.ownRow).toMatchObject({ displayName: 'SleepyPanda', rank: 3, stars: 0 });
    expect(b.total).toBe(3);
  });
  it('resets on a new week: the first sync of the week counts only that week', async () => {
    addKid(1, 'LoudDog', { lifetime: 100 });
    await putProgress(evPut(1, 110));
    expect((await board(1)).ownRow.stars).toBe(10);
    week.id = '2026-12-07';
    expect((await board(1)).ownRow.stars).toBe(0);
    await putProgress(evPut(1, 118));
    expect((await board(1)).ownRow.stars).toBe(8);
  });
  it('after days offline, one sync catches the server up (within the rate limit)', async () => {
    addKid(1, 'LoudDog', { lifetime: 100 });
    await putProgress(evPut(1, 125));
    expect((await board(1)).ownRow.stars).toBe(25);
    await putProgress(evPut(1, 125)); // repeated sync: nothing doubles
    expect((await board(1)).ownRow.stars).toBe(25);
  });
  it('the star rate limit still caps a sudden jump', async () => {
    addKid(1, 'LoudDog', { lifetime: 100 });
    await putProgress(evPut(1, 400));
    expect((await board(1)).ownRow.stars).toBe(30);
  });
  it('shows the player their own rank even outside the top 10', async () => {
    for (let n = 1; n <= 14; n++) addKid(n, `Kid${n}`, { lifetime: 0 });
    for (let n = 1; n <= 13; n++) await putProgress(evPut(n, 20 - n));
    const b = await board(14);
    expect(b.rows).toHaveLength(10);
    expect(b.ownRow).toMatchObject({ rank: 14, stars: 0 });
  });
  it('a player who left the club is not listed', async () => {
    addKid(1, 'LoudDog', { lifetime: 0 }); addKid(2, 'LuckyDuck', { lifetime: 0 });
    await putProgress(evPut(2, 5));
    ddb.items.delete(`C#CLUB1\u0000M#${PID(2)}`);
    const b = await board(1);
    expect(b.rows.map((r: { displayName: string }) => r.displayName)).toEqual(['LoudDog']);
  });
  it('all-time board still works', async () => {
    addKid(1, 'LoudDog', { lifetime: 50 });
    await putProgress(evPut(1, 60));
    const b = await board(1, 'all');
    expect(b.rows[0].stars).toBe(60);
  });
});
