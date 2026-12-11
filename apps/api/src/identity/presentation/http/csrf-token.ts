import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export function createCsrfToken(secret: string, sessionId: string): string {
  const random = randomBytes(16).toString('base64url');
  return `${random}.${sign(secret, sessionId, random)}`;
}

export function isValidCsrfToken(secret: string, sessionId: string, token: string): boolean {
  const [random, signature, extra] = token.split('.');
  if (random === undefined || signature === undefined || extra !== undefined) {
    return false;
  }
  const expected = Buffer.from(sign(secret, sessionId, random));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

function sign(secret: string, sessionId: string, random: string): string {
  return createHmac('sha256', secret)
    .update(`${sessionId.length}:${sessionId}${random}`)
    .digest('base64url');
}
