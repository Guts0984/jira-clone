export interface LoginThrottle {
  isLocked(email: string, now: Date): Promise<boolean>;
  recordFailure(email: string, now: Date): Promise<void>;
  reset(email: string): Promise<void>;
}

export const LOGIN_THROTTLE = Symbol('LOGIN_THROTTLE');
