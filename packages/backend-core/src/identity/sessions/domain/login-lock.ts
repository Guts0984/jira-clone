/** Temporary lock (#6, #52): `maxFailures` failed logins in a row for one email lock it for `durationMs`. */
export const LoginLock = {
  maxFailures: 5,
  durationMs: 60_000,
};
