import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { z } from 'zod';
import { ddb, TABLE } from '../shared/db';
import { ok, err } from '../shared/response';
import { getSub, verifyPlayerOwnership } from './players';

/**
 * A private save slot per kid per app, for apps that keep their own state shape (Flock Quest).
 * The server never looks inside `data`; the app decides how to merge. Add an id here to allow a new app.
 */
export const APP_IDS = ['flock-quest'];
export const MAX_DATA_CHARS = 300_000; // a DynamoDB item may be 400 KB

const PutBody = z.object({
  data: z.string().min(2).max(MAX_DATA_CHARS),
  baseRev: z.number().int().min(0),
}).strict();

const keyOf = (pid: string, appId: string) => ({ pk: `PL#${pid}`, sk: `APP#${appId}` });

const check = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<{ pid: string; appId: string } | { res: APIGatewayProxyResultV2 }> => {
  const pid = event.pathParameters?.['playerId'];
  const appId = event.pathParameters?.['appId'];
  if (!pid || !appId) return { res: err(400, 'missing_id') };
  if (!APP_IDS.includes(appId)) return { res: err(404, 'unknown_app') };
  if (!await verifyPlayerOwnership(getSub(event), pid)) return { res: err(404, 'not_found') };
  return { pid, appId };
};

export const getApp = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> => {
  const c = await check(event);
  if ('res' in c) return c.res;
  const r = await ddb.send(new GetCommand({ TableName: TABLE, Key: keyOf(c.pid, c.appId) }));
  if (!r.Item) return ok({ data: null, rev: 0, updatedAt: null });
  return ok({ data: r.Item['data'], rev: r.Item['rev'], updatedAt: r.Item['updatedAt'] });
};

/** Writes only when baseRev is the stored revision. A stale writer gets 409 and the current revision and data. */
export const putApp = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> => {
  const c = await check(event);
  if ('res' in c) return c.res;
  let body: unknown;
  try { body = JSON.parse(event.body ?? '{}'); } catch { return err(400, 'invalid_json'); }
  const p = PutBody.safeParse(body);
  if (!p.success) return err(400, 'validation_error');
  try { JSON.parse(p.data.data); } catch { return err(400, 'validation_error'); }

  const updatedAt = new Date().toISOString();
  const rev = p.data.baseRev + 1;
  try {
    await ddb.send(new PutCommand({
      TableName: TABLE,
      Item: { ...keyOf(c.pid, c.appId), data: p.data.data, rev, updatedAt },
      ConditionExpression: p.data.baseRev === 0 ? 'attribute_not_exists(pk)' : '#rev = :base',
      ...(p.data.baseRev === 0 ? {} : { ExpressionAttributeNames: { '#rev': 'rev' }, ExpressionAttributeValues: { ':base': p.data.baseRev } }),
    }));
  } catch (e) {
    if (e instanceof ConditionalCheckFailedException) {
      const cur = await ddb.send(new GetCommand({ TableName: TABLE, Key: keyOf(c.pid, c.appId) }));
      return { statusCode: 409, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ error: 'conflict', rev: cur.Item?.['rev'] ?? 0, updatedAt: cur.Item?.['updatedAt'] ?? null, data: cur.Item?.['data'] ?? null }) };
    }
    throw e;
  }
  return ok({ rev, updatedAt });
};
