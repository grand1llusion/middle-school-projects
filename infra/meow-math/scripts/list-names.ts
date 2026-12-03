/** npx tsx scripts/list-names.ts   Shows every name as free or claimed, with last sync and total stars. */
import { loadEnv } from './_env';

async function main() {
  loadEnv();
  const { ddb, TABLE } = await import('../lambda/shared/db');
  const { GetCommand } = await import('@aws-sdk/lib-dynamodb');
  const { ALL_NAMES } = await import('../lambda/shared/names');
  const { takenNames } = await import('../lambda/shared/kids');
  const { all, active } = await takenNames();
  let free = 0;
  for (const n of ALL_NAMES) {
    if (!all.includes(n)) { free++; console.log(`${n.padEnd(18)} free`); continue; }
    const nm = await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk: `NAME#${n}`, sk: 'NAME' } }));
    const pid = nm.Item?.['playerId'] as string | undefined;
    const pr = pid ? await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk: `PL#${pid}`, sk: 'PROGRESS' } })) : undefined;
    const stars = (pr?.Item?.['doc'] as { stars?: number } | undefined)?.stars ?? 0;
    const sync = (pr?.Item?.['updatedAt'] as string | undefined)?.slice(0, 10) ?? 'never';
    console.log(`${n.padEnd(18)} ${active.includes(n) ? 'claimed' : 'pending'}  joined ${String(nm.Item?.['claimedAt']).slice(0, 10)}  last sync ${sync}  stars ${stars}`);
  }
  console.log(`\n${active.length} claimed, ${free} free of ${ALL_NAMES.length}. PINs are never stored; use reset-pin.ts.`);
}
main().catch(e => { console.error(e.message ?? e); process.exit(1); });
