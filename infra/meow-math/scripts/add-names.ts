/**
 * npx tsx scripts/add-names.ts <file.json> --yes
 * file.json: { "names": ["SoftWombat", ...] } or a plain array. Appends to the Lambda copy and the
 * _src copy of animal-names.json. Then run `npx cdk deploy`. Never remove or rename a claimed name.
 */
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { parseArgs } from './_env';

const FILES = [join(__dirname, '../lambda/data/animal-names.json'), join(__dirname, '../../../_src/math-grade2/animal-names.json')];

function main() {
  const { pos, flags } = parseArgs();
  if (!pos[0]) throw new Error('Usage: add-names.ts <file.json> --yes');
  const raw = JSON.parse(readFileSync(pos[0], 'utf8'));
  const add: string[] = Array.isArray(raw) ? raw : raw.names;
  const cur = JSON.parse(readFileSync(FILES[0], 'utf8'));
  const have = new Set((cur.names as string[]).map(n => n.toLowerCase()));
  const problems: string[] = [];
  for (const n of add) {
    if (!/^[A-Z][a-z]+(?:[A-Z][a-z]+)+$/.test(n) || n.length < 3 || n.length > 20) problems.push(`${n}: must be CamelCase letters only, 3-20 characters`);
    else if (have.has(n.toLowerCase())) problems.push(`${n}: already on the list`);
    have.add(n.toLowerCase());
  }
  if (problems.length) throw new Error('Not added:\n  ' + problems.join('\n  '));
  console.log(`${add.length} new names OK: ${add.join(', ')}`);
  if (!flags['yes']) { console.log('Re-run with --yes to write them.'); return; }
  for (const f of FILES) {
    const d = JSON.parse(readFileSync(f, 'utf8'));
    d.names = [...d.names, ...add];
    writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
  }
  console.log(`Now ${cur.names.length + add.length} names. Run "npx cdk deploy" to make them live.`);
}
try { main(); } catch (e) { console.error((e as Error).message); process.exit(1); }
