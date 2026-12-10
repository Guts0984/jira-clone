export type AccessClaims = { userId: string; sessionId: string };

export interface TokenIssuer {
  issueAccessToken(claims: AccessClaims): Promise<string>;
  /** null when the token is missing, malformed, wrongly signed or expired. */
  verifyAccessToken(token: string): Promise<AccessClaims | null>;
  /** A new random refresh secret (goes to the cookie) and its hash (goes to the database). */
  newRefreshSecret(): { secret: string; hash: string };
  hashRefreshSecret(secret: string): string;
}

export const TOKEN_ISSUER = Symbol('TOKEN_ISSUER');
