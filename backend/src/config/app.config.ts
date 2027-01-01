import { registerAs } from '@nestjs/config';

import { corsOrigin } from './origins.js';

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  realtime: {
    corsOrigins: corsOrigin,
    pingIntervalMs: parseInt(
      process.env.REALTIME_PING_INTERVAL_MS ?? '25000',
      10,
    ),
    pingTimeoutMs: parseInt(
      process.env.REALTIME_PING_TIMEOUT_MS ?? '20000',
      10,
    ),
    connectTimeoutMs: parseInt(
      process.env.REALTIME_CONNECT_TIMEOUT_MS ?? '10000',
      10,
    ),
    maxPayloadBytes: parseInt(
      process.env.REALTIME_MAX_PAYLOAD_BYTES ?? '100000',
      10,
    ),
    sessionRevalidationMs: parseInt(
      process.env.REALTIME_SESSION_REVALIDATION_MS ?? '60000',
      10,
    ),
    typingExpirationMs: parseInt(
      process.env.REALTIME_TYPING_EXPIRATION_MS ?? '5000',
      10,
    ),
    maxMessageLength: parseInt(
      process.env.REALTIME_MAX_MESSAGE_LENGTH ?? '5000',
      10,
    ),
    rateLimits: {
      message: {
        count: parseInt(process.env.REALTIME_MESSAGE_LIMIT ?? '20', 10),
        windowMs: parseInt(
          process.env.REALTIME_MESSAGE_WINDOW_MS ?? '60000',
          10,
        ),
      },
      typing: {
        count: parseInt(process.env.REALTIME_TYPING_LIMIT ?? '30', 10),
        windowMs: parseInt(
          process.env.REALTIME_TYPING_WINDOW_MS ?? '10000',
          10,
        ),
      },
      join: {
        count: parseInt(process.env.REALTIME_JOIN_LIMIT ?? '60', 10),
        windowMs: parseInt(process.env.REALTIME_JOIN_WINDOW_MS ?? '60000', 10),
      },
      read: {
        count: parseInt(process.env.REALTIME_READ_LIMIT ?? '60', 10),
        windowMs: parseInt(process.env.REALTIME_READ_WINDOW_MS ?? '60000', 10),
      },
      presence: {
        count: parseInt(process.env.REALTIME_PRESENCE_LIMIT ?? '30', 10),
        windowMs: parseInt(
          process.env.REALTIME_PRESENCE_WINDOW_MS ?? '60000',
          10,
        ),
      },
    },
  },
  upload: { maxFileSizeMB: 10 },
}));
