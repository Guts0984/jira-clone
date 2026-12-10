import { describe, expect, it } from 'vitest';
import { requestContext } from './request-context.js';

describe('requestContext', () => {
  it('is empty outside a request', () => {
    expect(requestContext.current()).toBeUndefined();
  });

  it('keeps the request id across awaits', async () => {
    const seen = await requestContext.run({ requestId: 'r-1' }, async () => {
      await Promise.resolve();
      return requestContext.current()?.requestId;
    });

    expect(seen).toBe('r-1');
  });

  it('records the actor once it is known', () => {
    requestContext.run({ requestId: 'r-2' }, () => {
      requestContext.setActor('user-7');

      expect(requestContext.current()).toEqual({ requestId: 'r-2', actorId: 'user-7' });
    });
  });

  it('refuses to set an actor outside a request', () => {
    expect(() => requestContext.setActor('user-7')).toThrow(/outside a request/);
  });
});
