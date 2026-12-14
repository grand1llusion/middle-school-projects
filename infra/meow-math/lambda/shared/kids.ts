import { GetCommand, PutCommand, QueryCommand, UpdateCommand, DeleteCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { ddb, TABLE } from './db';
import { idp, getPepper, BadCredentials, type Tokens } from './idp';
import { derivePassword, MAX_FAILS, LOCK_MS, lockRemainingSec } from './pin';
import { cognitoUsername, ALL_NAMES } from './names';
import { playerId as genPlayerId } from './ids';

export class NameTaken extends Error {}
export class Locked extends Error { constructor(public retryAfterSec: number) { super('locked'); } }
export { BadCredentials };

const nameKey = (n: string) => ({ pk: `NAME#${n}`, sk: 'NAME' });
const failsKey = (n: string) => ({ pk: `NAME#${n}`, sk: 'FAILS' });

/** Names that are taken (active or being claimed right now). */
export async function takenNames(): Promise<{ active: string[]; all: string[] }> {
  const r = await ddb.send(new QueryCommand({
    TableName: TABLE, IndexName: 'gsi1',
    KeyConditionExpression: 'gsi1pk = :pk',
    ExpressionAttributeValues: { ':pk': 'NAMES' },
  }));
  const items = r.Items ?? [];
  return {
    all: items.map(i => i['gsi1sk'] as string),
    active: items.filter(i => i['status'] === 'active').map(i => i['gsi1sk'] as string),
  };
}

export async function freeNames(): Promise<string[]> {
  const { all } = await takenNames();
  const taken = new Set(all);
  return ALL_NAMES.filter(n => !taken.has(n));
}

interface NewKid { name: string; pin: string; playerId?: string; coat?: number; wear?: string[]; createdAt?: string }

/**
 * Atomically claims a name, then creates the Cognito user and the player.
 * If anything fails after the claim, the claim and the user are rolled back so the name is not lost.
 */
export async function createKid(k: NewKid): Promise<{ sub: string; playerId: string }> {
  const { name, pin } = k;
  const now = new Date().toISOString();
  try {
    await ddb.send(new PutCommand({
      TableName: TABLE,
      Item: { ...nameKey(name), gsi1pk: 'NAMES', gsi1sk: name, status: 'pending', claimedAt: now },
      ConditionExpression: 'attribute_not_exists(pk)',
    }));
  } catch (e) {
    if (e instanceof ConditionalCheckFailedException) throw new NameTaken();
    throw e;
  }

  const username = cognitoUsername(name);
  let userCreated = false;
  try {
    const pepper = await getPepper();
    const sub = await idp.createUser(username, derivePassword(pepper, name, pin));
    userCreated = true;
    const pid = k.playerId ?? genPlayerId();
    await ddb.send(new PutCommand({
      TableName: TABLE,
      Item: {
        pk: `P#${sub}`, sk: `PLAYER#${pid}`, kid: true, displayName: name,
        coat: k.coat ?? Math.floor(Math.random() * 6), wear: k.wear ?? [], createdAt: k.createdAt ?? now,
      },
    }));
    await ddb.send(new PutCommand({ TableName: TABLE, Item: { pk: `P#${sub}`, sk: 'PROFILE', createdAt: now } }));
    await ddb.send(new UpdateCommand({
      TableName: TABLE, Key: nameKey(name),
      UpdateExpression: 'SET #s = :a, #sub = :sub, playerId = :pid',
      ExpressionAttributeNames: { '#s': 'status', '#sub': 'sub' },
      ExpressionAttributeValues: { ':a': 'active', ':sub': sub, ':pid': pid },
    }));
    return { sub, playerId: pid };
  } catch (e) {
    if (userCreated) await idp.deleteUser(username).catch(() => { /* best effort */ });
    await ddb.send(new DeleteCommand({ TableName: TABLE, Key: nameKey(name) })).catch(() => { /* best effort */ });
    throw e;
  }
}

export async function playerIdOf(sub: string): Promise<string | null> {
  const r = await ddb.send(new QueryCommand({
    TableName: TABLE, KeyConditionExpression: 'pk = :pk AND begins_with(sk, :p)',
    ExpressionAttributeValues: { ':pk': `P#${sub}`, ':p': 'PLAYER#' },
  }));
  const it = (r.Items ?? []).find(i => !i['deleted']);
  return it ? (it['sk'] as string).replace('PLAYER#', '') : null;
}

/** Login with lockout: 5 wrong PINs lock the name for 15 minutes. */
export async function loginKid(name: string, pin: string, now = Date.now()): Promise<Tokens & { playerId: string; displayName: string }> {
  const fails = await ddb.send(new GetCommand({ TableName: TABLE, Key: failsKey(name) }));
  const lockedUntil = fails.Item?.['lockedUntil'] as number | undefined;
  const wait = lockRemainingSec(lockedUntil, now);
  if (wait > 0) throw new Locked(wait);
  if (lockedUntil && lockedUntil <= now) {
    await ddb.send(new DeleteCommand({ TableName: TABLE, Key: failsKey(name) })); // lock expired: start fresh
  }

  const claimed = await ddb.send(new GetCommand({ TableName: TABLE, Key: nameKey(name) }));
  if (claimed.Item?.['status'] !== 'active') throw new BadCredentials();

  try {
    const pepper = await getPepper();
    const t = await idp.authenticate(cognitoUsername(name), derivePassword(pepper, name, pin));
    await ddb.send(new DeleteCommand({ TableName: TABLE, Key: failsKey(name) })).catch(() => { /* ok */ });
    const pid = await playerIdOf(t.sub);
    if (!pid) throw new BadCredentials();
    return { ...t, playerId: pid, displayName: name };
  } catch (e) {
    if (!(e instanceof BadCredentials)) throw e;
    const u = await ddb.send(new UpdateCommand({
      TableName: TABLE, Key: failsKey(name),
      UpdateExpression: 'ADD #c :one SET expiresAt = :ttl',
      ExpressionAttributeNames: { '#c': 'count' },
      ExpressionAttributeValues: { ':one': 1, ':ttl': Math.floor(now / 1000) + 3600 },
      ReturnValues: 'ALL_NEW',
    }));
    if (((u.Attributes?.['count'] as number) ?? 0) >= MAX_FAILS) {
      const until = now + LOCK_MS;
      await ddb.send(new UpdateCommand({
        TableName: TABLE, Key: failsKey(name),
        UpdateExpression: 'SET lockedUntil = :l, #c = :z, expiresAt = :ttl',
        ExpressionAttributeNames: { '#c': 'count' },
        ExpressionAttributeValues: { ':l': until, ':z': 0, ':ttl': Math.floor(until / 1000) + 3600 },
      }));
      throw new Locked(Math.ceil(LOCK_MS / 1000));
    }
    throw e;
  }
}

/** Admin: set a new PIN and clear any lockout. */
export async function resetPin(name: string, pin: string): Promise<void> {
  const claimed = await ddb.send(new GetCommand({ TableName: TABLE, Key: nameKey(name) }));
  if (claimed.Item?.['status'] !== 'active') throw new Error('name_not_claimed');
  const pepper = await getPepper();
  await idp.setPassword(cognitoUsername(name), derivePassword(pepper, name, pin));
  await ddb.send(new DeleteCommand({ TableName: TABLE, Key: failsKey(name) }));
}

const flush = async (items: object[]) => {
  for (let i = 0; i < items.length; i += 25) {
    await ddb.send(new TransactWriteCommand({ TransactItems: items.slice(i, i + 25) as never }));
  }
};

/** Deletes a kid's data, their Cognito user and frees the name. Returns the number of rows removed. */
export async function eraseKid(sub: string): Promise<number> {
  const players = await ddb.send(new QueryCommand({
    TableName: TABLE, KeyConditionExpression: 'pk = :pk AND begins_with(sk, :p)',
    ExpressionAttributeValues: { ':pk': `P#${sub}`, ':p': 'PLAYER#' },
  }));
  const del = (pk: string, sk: string) => ({ Delete: { TableName: TABLE, Key: { pk, sk } } });
  const rows: object[] = [];
  let name: string | null = null;

  for (const p of players.Items ?? []) {
    const pid = (p['sk'] as string).replace('PLAYER#', '');
    name = (p['displayName'] as string) ?? name;
    rows.push(del(`P#${sub}`, `PLAYER#${pid}`), del(`PL#${pid}`, 'PROGRESS'), del(`PL#${pid}`, 'WEEKBASE'));
    const apps = await ddb.send(new QueryCommand({
      TableName: TABLE, KeyConditionExpression: 'pk = :pk AND begins_with(sk, :p)',
      ExpressionAttributeValues: { ':pk': `PL#${pid}`, ':p': 'APP#' },
    }));
    for (const a of apps.Items ?? []) rows.push(del(`PL#${pid}`, a['sk'] as string));
    const clubs = await ddb.send(new QueryCommand({
      TableName: TABLE, KeyConditionExpression: 'pk = :pk AND begins_with(sk, :p)',
      ExpressionAttributeValues: { ':pk': `PL#${pid}`, ':p': 'CLUB#' },
    }));
    for (const c of clubs.Items ?? []) {
      const cid = (c['sk'] as string).replace('CLUB#', '');
      rows.push(del(`C#${cid}`, `M#${pid}`), del(`PL#${pid}`, `CLUB#${cid}`));
    }
  }

  const owned = await ddb.send(new QueryCommand({
    TableName: TABLE, IndexName: 'gsi1', KeyConditionExpression: 'gsi1pk = :pk',
    ExpressionAttributeValues: { ':pk': `OWNER#${sub}` },
  }));
  for (const c of owned.Items ?? []) {
    const cid = (c['gsi1sk'] as string).replace('C#', '');
    rows.push(del(`C#${cid}`, 'META'));
    if (c['inviteCode']) rows.push(del(`INV#${c['inviteCode']}`, 'INV'));
  }
  rows.push(del(`P#${sub}`, 'PROFILE'));
  if (name) rows.push(del(`NAME#${name}`, 'NAME'), del(`NAME#${name}`, 'FAILS'));

  await flush(rows);
  if (name) await idp.deleteUser(cognitoUsername(name));
  return rows.length;
}
