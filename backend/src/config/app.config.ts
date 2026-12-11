import { registerAs } from '@nestjs/config';

const parseOrigins = (value: string | undefined) =>
  (value ?? 'http://localhost:8081,http://192.168.0.101:8081')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  realtime: {
    corsOrigins: parseOrigins(process.env.REALTIME_CORS_ORIGINS),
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
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:5500'],
    credentials: true,
  },
  upload: { maxFileSizeMB: 10 },
}));
