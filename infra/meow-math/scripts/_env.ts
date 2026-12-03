/**
 * Loads TABLE_NAME, USER_POOL_ID, USER_POOL_CLIENT_ID, PEPPER_SECRET_ID, LEGACY_USER_POOL_ID, REGION
 * from the environment, or from the deployed MeowMathStack outputs (needs the AWS CLI and your profile).
 * MUST run before anything from ../lambda/shared is imported, because those modules read env at import time.
 */
import { execSync } from 'child_process';

export function loadEnv(): void {
  process.env.REGION ??= 'us-west-2';
  const need = ['TABLE_NAME', 'USER_POOL_ID', 'USER_POOL_CLIENT_ID', 'PEPPER_SECRET_ID'];
  if (need.every(k => process.env[k])) return;
  const out = JSON.parse(execSync(
    `aws cloudformation describe-stacks --stack-name MeowMathStack --region ${process.env.REGION} --query "Stacks[0].Outputs" --output json`,
    { encoding: 'utf8' })) as Array<{ OutputKey: string; OutputValue: string }>;
  const o = Object.fromEntries(out.map(x => [x.OutputKey, x.OutputValue]));
  process.env.TABLE_NAME ??= o['TableName'];
  process.env.USER_POOL_ID ??= o['UserPoolId'];
  process.env.USER_POOL_CLIENT_ID ??= o['ClientId'];
  process.env.PEPPER_SECRET_ID ??= o['PepperSecretId'];
  process.env.LEGACY_USER_POOL_ID ??= o['LegacyUserPoolId'];
  for (const k of need) if (!process.env[k]) throw new Error(`Missing ${k}. Deploy the stack first, or set it in the environment.`);
}

export interface Args { pos: string[]; flags: Record<string, string | true> }
export function parseArgs(argv = process.argv.slice(2)): Args {
  const pos: string[] = []; const flags: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const next = argv[i + 1];
      if (next && !next.startsWith('--') && ['pin', 'map', 'out'].includes(a.slice(2))) { flags[a.slice(2)] = next; i++; } else flags[a.slice(2)] = true;
    } else pos.push(a);
  }
  return { pos, flags };
}
