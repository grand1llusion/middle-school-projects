import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { ddb, TABLE } from '../shared/db';
import { ok } from '../shared/response';

export const getSub = (event: APIGatewayProxyEventV2WithJWTAuthorizer): string =>
  event.requestContext.authorizer.jwt.claims['sub'] as string;

export const verifyPlayerOwnership = async (sub: string, pid: string): Promise<boolean> => {
  const result = await ddb.send(new GetCommand({
    TableName: TABLE,
    Key: { pk: `P#${sub}`, sk: `PLAYER#${pid}` },
  }));
  return !!(result.Item && !result.Item['deleted']);
};

/** One kid account = one player. Players are created when a name is claimed (POST /v1/auth/claim). */
export const listPlayers = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> => {
  const sub = getSub(event);
  const result = await ddb.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'pk = :pk AND begins_with(sk, :prefix)',
    ExpressionAttributeValues: { ':pk': `P#${sub}`, ':prefix': 'PLAYER#' },
  }));

  const players = (result.Items ?? []).filter(i => !i['deleted']).map(item => ({
    playerId: (item['sk'] as string).replace('PLAYER#', ''),
    displayName: item['displayName'],
    coat: item['coat'],
    wear: item['wear'],
  }));

  return ok({ players });
};
