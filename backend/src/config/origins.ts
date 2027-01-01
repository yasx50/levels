// The one list of web origins used by the API, Better Auth and Socket.IO.

// Loopback and private network addresses, so the app keeps working in
// development when the computer's LAN address changes.
const LOCAL_ORIGIN =
  /^http:\/\/(localhost|127\.0\.0\.1|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2})(:\d{1,5})?$/;

export const isDevelopment = () =>
  (process.env.NODE_ENV ?? 'development') !== 'production' &&
  !process.env.BETTER_AUTH_URL?.startsWith('https://');

export const getAllowedOrigins = () =>
  (process.env.ALLOWED_ORIGINS ?? process.env.REALTIME_CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

export const isAllowedOrigin = (origin: string) =>
  getAllowedOrigins().includes(origin) ||
  (isDevelopment() && LOCAL_ORIGIN.test(origin));

export type CorsOrigin = (
  origin: string | undefined,
  callback: (error: Error | null, allow?: boolean) => void,
) => void;

// Requests without an Origin header do not come from a web page.
export const corsOrigin: CorsOrigin = (origin, callback) =>
  callback(null, !origin || isAllowedOrigin(origin));
