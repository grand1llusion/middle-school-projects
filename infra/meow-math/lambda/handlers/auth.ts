import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { z } from 'zod';
import { ok, err } from '../shared/response';
import { canonicalName, pickAvailable } from '../shared/names';
import { validPin } from '../shared/pin';
import { takenNames, freeNames, createKid, loginKid, NameTaken, Locked, BadCredentials } from '../shared/kids';

const Body = z.object({ name: z.string().max(40), pin: z.string().max(8) }).strict();

const parse = (event: APIGatewayProxyEventV2): { name: string; pin: string } | null => {
  let body: unknown;
  try { body = JSON.parse(event.body ?? '{}'); } catch { return null; }
  const p = Body.safeParse(body);
  if (!p.success) return null;
  const name = canonicalName(p.data.name);
  return name && validPin(p.data.pin) ? { name, pin: p.data.pin } : null;
};

export const namesAvailable = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const q = event.queryStringParameters ?? {};
  const count = Math.min(Math.max(parseInt(q['count'] ?? '5', 10) || 5, 1), 10);
  const exclude = (q['exclude'] ?? '').split(',').slice(0, 20);
  const free = await freeNames();
  if (!free.length) return ok({ names: [], full: true });
  return ok({ names: pickAvailable(free, count, exclude), full: false });
};

export const namesClaimed = async (): Promise<APIGatewayProxyResultV2> => {
  const { active } = await takenNames();
  return ok({ names: active.sort() });
};

export const claim = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const p = parse(event);
  if (!p) return err(400, 'validation_error');
  try {
    await createKid(p);
  } catch (e) {
    if (e instanceof NameTaken) return err(409, 'name_taken');
    throw e;
  }
  try {
    return ok({ ...(await loginKid(p.name, p.pin)), clientId: process.env.USER_POOL_CLIENT_ID });
  } catch (e) {
    if (e instanceof Locked || e instanceof BadCredentials) return err(500, 'internal_error');
    throw e;
  }
};

export const login = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const p = parse(event);
  if (!p) return err(401, 'bad_login');
  try {
    return ok({ ...(await loginKid(p.name, p.pin)), clientId: process.env.USER_POOL_CLIENT_ID });
  } catch (e) {
    if (e instanceof Locked) {
      return { statusCode: 429, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ error: 'locked', retryAfterSec: e.retryAfterSec }) };
    }
    if (e instanceof BadCredentials) return err(401, 'bad_login');
    throw e;
  }
};
