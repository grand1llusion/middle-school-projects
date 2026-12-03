/** npx tsx scripts/release-name.ts <Name> --yes   Deletes a kid's account and data and frees the name. */
import { loadEnv, parseArgs } from './_env';

async function main() {
  const { pos, flags } = parseArgs();
  loadEnv();
  const { ddb, TABLE } = await import('../lambda/shared/db');
  const { GetCommand } = await import('@aws-sdk/lib-dynamodb');
  const { canonicalName } = await import('../lambda/shared/names');
  const { eraseKid } = await import('../lambda/shared/kids');
  const name = canonicalName(pos[0]);
  if (!name) throw new Error('Usage: release-name.ts <AnimalName> --yes');
  const nm = await ddb.send(new GetCommand({ TableName: TABLE, Key: { pk: `NAME#${name}`, sk: 'NAME' } }));
  const sub = nm.Item?.['sub'] as string | undefined;
  if (!sub) throw new Error(`${name} is not claimed (or has no account).`);
  if (!flags['yes']) { console.log(`Would DELETE ${name}'s account, progress and club memberships, then free the name. Re-run with --yes.`); return; }
  const n = await eraseKid(sub);
  console.log(`Deleted ${n} rows and the sign-in for ${name}. The name is free again.`);
}
main().catch(e => { console.error(e.message ?? e); process.exit(1); });
