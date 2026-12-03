/**
 * npx tsx scripts/migrate-to-animal-names.ts [--map map.json] [--out migration-pins.csv] [--yes]
 * Dry run unless --yes. map.json: { "<playerId>": "FluffyKitten" } to choose names yourself.
 * The CSV with PINs is written locally (gitignored). Hand the PINs out, then delete the file.
 */
import { readFileSync } from 'fs';
import { loadEnv, parseArgs } from './_env';

async function main() {
  const { flags } = parseArgs();
  loadEnv();
  const { CognitoIdentityProviderClient, ListUsersCommand, AdminDeleteUserCommand } = await import('@aws-sdk/client-cognito-identity-provider');
  const lib = await import('./migrate-lib');
  const legacyPool = process.env.LEGACY_USER_POOL_ID;
  if (!legacyPool) throw new Error('Set LEGACY_USER_POOL_ID (a stack output).');
  const cog = new CognitoIdentityProviderClient({ region: process.env.REGION });
  const find = async (sub: string) => {
    const r = await cog.send(new ListUsersCommand({ UserPoolId: legacyPool, Filter: `sub = "${sub}"`, Limit: 1 }));
    const u = r.Users?.[0];
    return { username: u?.Username, email: u?.Attributes?.find(a => a.Name === 'email')?.Value ?? '' };
  };
  const legacy: import('./migrate-lib').Legacy = {
    emailOf: async sub => (await find(sub)).email,
    deleteUser: async sub => {
      const { username } = await find(sub);
      if (username) await cog.send(new AdminDeleteUserCommand({ UserPoolId: legacyPool, Username: username }));
    },
  };

  const players = await lib.findOldPlayers();
  const mapping = typeof flags['map'] === 'string' ? JSON.parse(readFileSync(flags['map'], 'utf8')) : {};
  const plan = await lib.makePlan(players, mapping);
  console.log(`\n${plan.length} player(s) to move:\n`);
  for (const r of plan) console.log(`  ${r.displayName.padEnd(26)} ${String(r.stars).padStart(5)} stars  ->  ${r.newName}   (parent ${r.oldSub.slice(0, 8)}…)`);
  if (!flags['yes']) { console.log('\nDRY RUN. Nothing was changed. Re-run with --yes after you have looked at this.'); return; }
  const csvPath = typeof flags['out'] === 'string' ? flags['out'] : 'migration-pins.csv';
  const res = await lib.runMigration(plan, { csvPath, legacy, log: console.log });
  console.log(`\nMigrated ${res.migrated}, already done ${res.skipped}. PINs are in ${csvPath}. Hand them out, then delete the file.`);
}
main().catch(e => { console.error(e.message ?? e); process.exit(1); });
