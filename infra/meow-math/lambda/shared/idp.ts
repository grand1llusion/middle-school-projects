import {
  CognitoIdentityProviderClient, AdminCreateUserCommand, AdminSetUserPasswordCommand,
  AdminInitiateAuthCommand, AdminDeleteUserCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

export interface Tokens { idToken: string; accessToken: string; refreshToken: string; expiresIn: number; sub: string }
export class BadCredentials extends Error {}

const region = process.env.REGION ?? 'us-west-2';
const cognito = new CognitoIdentityProviderClient({ region });
const secrets = new SecretsManagerClient({ region });
const poolId = () => process.env.USER_POOL_ID!;
const clientId = () => process.env.USER_POOL_CLIENT_ID!;

const subOfJwt = (jwt: string): string =>
  JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8')).sub;

/** The Cognito calls the app needs, kept behind one object so tests can swap it. */
export const idp = {
  /** Creates a user with a permanent password and returns its sub. */
  async createUser(username: string, password: string): Promise<string> {
    const r = await cognito.send(new AdminCreateUserCommand({
      UserPoolId: poolId(), Username: username, MessageAction: 'SUPPRESS',
    }));
    const sub = r.User?.Attributes?.find(a => a.Name === 'sub')?.Value;
    if (!sub) throw new Error('no_sub');
    await cognito.send(new AdminSetUserPasswordCommand({
      UserPoolId: poolId(), Username: username, Password: password, Permanent: true,
    }));
    return sub;
  },

  async setPassword(username: string, password: string): Promise<void> {
    await cognito.send(new AdminSetUserPasswordCommand({
      UserPoolId: poolId(), Username: username, Password: password, Permanent: true,
    }));
  },

  async authenticate(username: string, password: string): Promise<Tokens> {
    try {
      const r = await cognito.send(new AdminInitiateAuthCommand({
        UserPoolId: poolId(), ClientId: clientId(), AuthFlow: 'ADMIN_USER_PASSWORD_AUTH',
        AuthParameters: { USERNAME: username, PASSWORD: password },
      }));
      const a = r.AuthenticationResult;
      if (!a?.IdToken || !a.AccessToken || !a.RefreshToken) throw new BadCredentials();
      return { idToken: a.IdToken, accessToken: a.AccessToken, refreshToken: a.RefreshToken, expiresIn: a.ExpiresIn ?? 3600, sub: subOfJwt(a.IdToken) };
    } catch (e) {
      const n = (e as { name?: string }).name;
      if (e instanceof BadCredentials || n === 'NotAuthorizedException' || n === 'UserNotFoundException') throw new BadCredentials();
      throw e;
    }
  },

  async deleteUser(username: string): Promise<void> {
    try {
      await cognito.send(new AdminDeleteUserCommand({ UserPoolId: poolId(), Username: username }));
    } catch (e) {
      if ((e as { name?: string }).name !== 'UserNotFoundException') throw e;
    }
  },
};

let pepperCache: string | undefined;
export async function getPepper(): Promise<string> {
  if (pepperCache) return pepperCache;
  const r = await secrets.send(new GetSecretValueCommand({ SecretId: process.env.PEPPER_SECRET_ID! }));
  if (!r.SecretString) throw new Error('no_pepper');
  pepperCache = r.SecretString;
  return pepperCache;
}
