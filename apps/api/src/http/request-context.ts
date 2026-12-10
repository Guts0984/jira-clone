import { AsyncLocalStorage } from 'node:async_hooks';

export type RequestContext = {
  readonly requestId: string;
  actorId?: string;
};

const storage = new AsyncLocalStorage<RequestContext>();

export const requestContext = {
  run<T>(context: RequestContext, callback: () => T): T {
    return storage.run(context, callback);
  },

  current(): RequestContext | undefined {
    return storage.getStore();
  },

  setActor(actorId: string): void {
    const context = storage.getStore();
    if (context === undefined) {
      throw new Error('setActor called outside a request context');
    }
    context.actorId = actorId;
  },
};
