/** npx tsx scripts/reset-pin.ts <Name> [--pin 1234] --yes   Sets a new PIN and clears any lockout. */
import { loadEnv, parseArgs } from './_env';
import { randomInt } from 'crypto';

async function main() {
  const { pos, flags } = parseArgs();
  loadEnv();
  const { canonicalName } = await import('../lambda/shared/names');
  const { validPin } = await import('../lambda/shared/pin');
  const { resetPin } = await import('../lambda/shared/kids');
  const name = canonicalName(pos[0]);
  if (!name) throw new Error('Usage: reset-pin.ts <AnimalName> [--pin 1234] --yes   (name must be on the list)');
  const pin = typeof flags['pin'] === 'string' ? flags['pin'] : String(randomInt(0, 10000)).padStart(4, '0');
  if (!validPin(pin)) throw new Error('PIN must be exactly 4 digits');
  if (!flags['yes']) { console.log(`Would set a new PIN for ${name}. Re-run with --yes to do it.`); return; }
  await resetPin(name, pin);
  console.log(`\n  ${name}\n  New PIN: ${pin}\n\nWrite it on the kid's card. Their lockout (if any) is cleared.`);
}
main().catch(e => { console.error(e.message ?? e); process.exit(1); });
