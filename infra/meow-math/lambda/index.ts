import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { health } from './handlers/health';
import { listPlayers } from './handlers/players';
import { namesAvailable, namesClaimed, claim, login } from './handlers/auth';
import { getProgress, putProgress } from './handlers/progress';
import { createClub, joinClub, removeMember, listPlayerClubs, getLeaderboard } from './handlers/clubs';
import { getApp, putApp } from './handlers/apps';
import { coach } from './handlers/coach';
import { deleteAccount } from './handlers/account';
import { err } from './shared/response';

type Handler = (event: APIGatewayProxyEventV2WithJWTAuthorizer) => Promise<APIGatewayProxyResultV2>;

const routes: Record<string, Handler> = {
  'GET /v1/health':                                     health,
  'GET /v1/names/available':                            namesAvailable as Handler,
  'GET /v1/names/claimed':                              namesClaimed as Handler,
  'POST /v1/auth/claim':                                claim as Handler,
  'POST /v1/auth/login':                                login as Handler,
  'GET /v1/players':                                    listPlayers,
  'GET /v1/players/{playerId}/progress':                getProgress,
  'PUT /v1/players/{playerId}/progress':                putProgress,
  'GET /v1/players/{playerId}/apps/{appId}':            getApp,
  'PUT /v1/players/{playerId}/apps/{appId}':            putApp,
  'POST /v1/players/{playerId}/coach':                  coach,
  'GET /v1/players/{playerId}/clubs':                   listPlayerClubs,
  'POST /v1/clubs':                                     createClub,
  'POST /v1/clubs/join':                                joinClub,
  'DELETE /v1/clubs/{clubId}/members/{playerId}':       removeMember,
  'GET /v1/clubs/{clubId}/leaderboard':                 getLeaderboard,
  'DELETE /v1/account':                                 deleteAccount,
};

export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> => {
  const h = routes[event.routeKey];
  if (!h) return err(404, 'not_found');
  try {
    return await h(event);
  } catch (e) {
    console.error('unhandled error', e);
    return err(500, 'internal_error');
  }
};
