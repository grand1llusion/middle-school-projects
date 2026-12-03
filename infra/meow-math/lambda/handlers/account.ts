import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyResultV2 } from 'aws-lambda';
import { ok } from '../shared/response';
import { eraseKid } from '../shared/kids';
import { getSub } from './players';

/** Deletes the kid's data and Cognito user, and frees the animal name for someone else. */
export const deleteAccount = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyResultV2> => {
  await eraseKid(getSub(event));
  return ok({ ok: true });
};
