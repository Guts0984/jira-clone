export type AccessClaims = { userId: string; sessionId: string };

export interface TokenIssuer {
  issueAccessToken(claims: AccessClaims): Promise<string>;
  verifyAccessToken(token: string): Promise<AccessClaims | null>;
  newRefreshSecret(): { secret: string; hash: string };
  hashRefreshSecret(secret: string): string;
}

export const TOKEN_ISSUER = Symbol('TOKEN_ISSUER');
