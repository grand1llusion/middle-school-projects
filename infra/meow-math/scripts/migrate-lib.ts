/**
 * Moves old parent-email accounts to animal-name accounts.
 * Safe to re-run: every player has a MIG#<playerId> row, and finished players are skipped.
 * Imports lambda/shared lazily so the CLI can set env first and tests can mock db/idp.
 */
import { appendFileSync, existsSync, writeFileSync } from 'fs';
import { randomInt } from 'crypto';
import { ScanCommand, GetCommand, PutCommand, QueryCommand, UpdateCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { ddb, TABLE } from '../lambda/shared/db';
import { createKid, resetPin, freeNames, NameTaken } from '../lambda/shared/kids';
import { getWeekId } from '../lambda/shared/week';
import { canonicalName } from '../lambda/shared/names';

export interface Legacy { emailOf(sub: string): Promise<string>; deleteUser(sub: string): Promise<void> }
export interface OldPlayer { oldSub: string; playerId: string; displayName: string; coat: number; wear: string[]; createdAt?: string; stars: number }
export interface PlanRow extends OldPlayer { newName: string }

const pin4 = () => String(randomInt(0, 10000)).padStart(4, '0');

export async function findOldPlayers(): Promise<OldPlayer[]> {
  const out: OldPlayer[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const r = await ddb.send(new ScanCommand({
      TableName: TABLE, ExclusiveStartKey: key,
      FilterExpression: 'begins_with(sk, :p) AND attribute_not_exists(kid) AND attribute_not_exists(deleted)',
      ExpressionAttributeValues: { ':p': 'PLAYER#' },
    }));
    for (const i of r.Items ?? []) {
      const pid = (i['sk'] as string).replace('PLAYER#', '');
      if (!(i['pk'] as string).startsWith('P#')) continue;
      const pr = await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk: `PL#${pid}`, sk: 'PROGRESS' } }));
      out.push({
        oldSub: (i['pk'] as string).slice(2), playerId: pid, displayName: i['displayName'] as string,
        coat: (i['coat'] as number) ?? 0, wear: (i['wear'] as string[]) ?? [], createdAt: i['createdAt'] as string | undefined,
        stars: (pr.Item?.['doc'] as { stars?: number } | undefined)?.stars ?? 0,
      });
    }
    key = r.LastEvaluatedKey;
  } while (key);
  return out.sort((a, b) => b.stars - a.stars || a.playerId.localeCompare(b.playerId));
}

/** Names already chosen in a previous (interrupted) run keep their name; the rest get free names. */
export async function makePlan(players: OldPlayer[], mapping: Record<string, string> = {}): Promise<PlanRow[]> {
  const free = await freeNames();
  const used = new Set<string>();
  const plan: PlanRow[] = [];
  for (const p of players) {
    const mig = await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk: `MIG#${p.playerId}`, sk: 'MIG' } }));
    const want = mapping[p.playerId] ? canonicalName(mapping[p.playerId]) : (mig.Item?.['name'] as string | undefined);
    if (mapping[p.playerId] && !want) throw new Error(`"${mapping[p.playerId]}" is not on the name list`);
    if (want) { if (used.has(want)) throw new Error(`${want} is assigned twice`); used.add(want); plan.push({ ...p, newName: want }); }
  }
  const pool = free.filter(n => !used.has(n));
  for (const p of players) {
    if (plan.some(x => x.playerId === p.playerId)) continue;
    const n = pool.shift();
    if (!n) throw new Error(`Not enough free names: ${players.length} players, only ${free.length} names free. Add names first (add-names.ts).`);
    plan.push({ ...p, newName: n });
  }
  return players.map(p => plan.find(x => x.playerId === p.playerId)!);
}

export interface RunOpts { csvPath: string; legacy: Legacy; log?: (s: string) => void }

export async function runMigration(plan: PlanRow[], o: RunOpts): Promise<{ migrated: number; skipped: number }> {
  const log = o.log ?? (() => {});
  if (!existsSync(o.csvPath)) writeFileSync(o.csvPath, 'name,pin,old_email,stars\n');
  let migrated = 0, skipped = 0;
  const byParent = new Map<string, PlanRow[]>();
  for (const r of plan) byParent.set(r.oldSub, [...(byParent.get(r.oldSub) ?? []), r]);

  for (const [oldSub, rows] of byParent) {
    const email = await o.legacy.emailOf(oldSub).catch(() => '');
    let firstNewSub: string | undefined;

    for (const r of rows) {
      const migKey = { pk: `MIG#${r.playerId}`, sk: 'MIG' };
      const mig = await ddb.send(new GetCommand({ TableName: TABLE, Key: migKey }));
      if (mig.Item?.['status'] === 'done') { skipped++; firstNewSub ??= mig.Item['newSub'] as string; continue; }

      await ddb.send(new PutCommand({ TableName: TABLE, Item: { ...migKey, name: r.newName, oldSub, status: 'started' } }));
      let newSub: string; let pin = pin4();
      try {
        ({ sub: newSub } = await createKid({ name: r.newName, pin, playerId: r.playerId, coat: r.coat, wear: r.wear, createdAt: r.createdAt }));
      } catch (e) {
        if (!(e instanceof NameTaken)) throw e;
        // Resume after a crash: the account exists but its PIN was never written down. Give it a new one.
        const nm = await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk: `NAME#${r.newName}`, sk: 'NAME' } }));
        if (nm.Item?.['playerId'] !== r.playerId || nm.Item['status'] !== 'active') throw new Error(`${r.newName} is taken by someone else`);
        newSub = nm.Item['sub'] as string;
        await resetPin(r.newName, pin);
      }
      appendFileSync(o.csvPath, `${r.newName},${pin},${email},${r.stars}\n`);
      firstNewSub ??= newSub;

      // Club rows and this week's score rows show the new name.
      const clubs = await ddb.send(new QueryCommand({
        TableName: TABLE, KeyConditionExpression: 'pk = :pk AND begins_with(sk, :p)',
        ExpressionAttributeValues: { ':pk': `PL#${r.playerId}`, ':p': 'CLUB#' },
      }));
      for (const c of clubs.Items ?? []) {
        const cid = (c['sk'] as string).replace('CLUB#', '');
        await ddb.send(new UpdateCommand({
          TableName: TABLE, Key: { pk: `C#${cid}`, sk: `M#${r.playerId}` },
          UpdateExpression: 'SET displayName = :n', ExpressionAttributeValues: { ':n': r.newName },
        }));
        const wk = await ddb.send(new QueryCommand({
          TableName: TABLE, KeyConditionExpression: 'pk = :pk AND begins_with(sk, :prefix)', FilterExpression: 'playerId = :pid',
          ExpressionAttributeValues: { ':pk': `C#${cid}#W#${getWeekId()}`, ':prefix': 'S#', ':pid': r.playerId },
        }));
        for (const row of wk.Items ?? []) {
          await ddb.send(new UpdateCommand({
            TableName: TABLE, Key: { pk: row['pk'], sk: row['sk'] },
            UpdateExpression: 'SET displayName = :n', ExpressionAttributeValues: { ':n': r.newName },
          }));
        }
      }

      // Verify before touching the old account: new player row and progress must be readable.
      const np = await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk: `P#${newSub}`, sk: `PLAYER#${r.playerId}` } }));
      const pr = await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk: `PL#${r.playerId}`, sk: 'PROGRESS' } }));
      const had = r.stars > 0 || !!pr.Item;
      if (!np.Item || (had && !pr.Item)) throw new Error(`Verification failed for ${r.newName}; the old account was NOT touched.`);

      await ddb.send(new DeleteCommand({ TableName: TABLE, Key: { pk: `P#${oldSub}`, sk: `PLAYER#${r.playerId}` } }));
      await ddb.send(new PutCommand({ TableName: TABLE, Item: { ...migKey, name: r.newName, oldSub, newSub, status: 'done' } }));
      migrated++;
      log(`  ${r.displayName} -> ${r.newName}  (${r.stars} stars)`);
    }

    // Clubs the parent owned go to their first kid (the owner sees the invite code).
    if (firstNewSub) {
      const owned = await ddb.send(new QueryCommand({
        TableName: TABLE, IndexName: 'gsi1', KeyConditionExpression: 'gsi1pk = :pk',
        ExpressionAttributeValues: { ':pk': `OWNER#${oldSub}` },
      }));
      for (const c of owned.Items ?? []) {
        await ddb.send(new UpdateCommand({
          TableName: TABLE, Key: { pk: c['pk'], sk: c['sk'] },
          UpdateExpression: 'SET ownerSub = :o, gsi1pk = :g', ExpressionAttributeValues: { ':o': firstNewSub, ':g': `OWNER#${firstNewSub}` },
        }));
      }
    }
    // Old parent record and sign-in go only after every kid of this parent is verified.
    const left = await ddb.send(new QueryCommand({
      TableName: TABLE, KeyConditionExpression: 'pk = :pk AND begins_with(sk, :p)',
      ExpressionAttributeValues: { ':pk': `P#${oldSub}`, ':p': 'PLAYER#' },
    }));
    if (!left.Items?.length) {
      await ddb.send(new DeleteCommand({ TableName: TABLE, Key: { pk: `P#${oldSub}`, sk: 'PROFILE' } }));
      await o.legacy.deleteUser(oldSub);
    }
  }
  return { migrated, skipped };
}
