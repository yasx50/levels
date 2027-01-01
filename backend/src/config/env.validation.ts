import Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),
  DATABASE_URL: Joi.string().required(),
  CHAT_IMAGE_URL_TTL_SECONDS: Joi.number()
    .integer()
    .min(60)
    .max(86400)
    .default(3600),
  BETTER_AUTH_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .required(),
  BETTER_AUTH_SECRET: Joi.string().required(),
  GOOGLE_CLIENT_ID: Joi.string().allow(''),
  GOOGLE_CLIENT_SECRET: Joi.string().when('GOOGLE_CLIENT_ID', {
    is: Joi.string().min(1).required(),
    then: Joi.required(),
    otherwise: Joi.string().allow(''),
  }),
  APP_SCHEME: Joi.string().default('frontend'),
  ALLOWED_ORIGINS: Joi.string().allow(''),
  // Older name for ALLOWED_ORIGINS, used only when that is not set.
  REALTIME_CORS_ORIGINS: Joi.string().allow(''),
  REALTIME_PING_INTERVAL_MS: Joi.number().integer().min(1000).default(25000),
  REALTIME_PING_TIMEOUT_MS: Joi.number().integer().min(1000).default(20000),
  REALTIME_CONNECT_TIMEOUT_MS: Joi.number().integer().min(1000).default(10000),
  REALTIME_MAX_PAYLOAD_BYTES: Joi.number().integer().min(1000).default(100000),
  REALTIME_SESSION_REVALIDATION_MS: Joi.number()
    .integer()
    .min(1000)
    .default(60000),
  REALTIME_TYPING_EXPIRATION_MS: Joi.number().integer().min(1000).default(5000),
  REALTIME_MAX_MESSAGE_LENGTH: Joi.number()
    .integer()
    .min(1)
    .max(5000)
    .default(5000),
  REALTIME_MESSAGE_LIMIT: Joi.number().integer().min(1).default(20),
  REALTIME_MESSAGE_WINDOW_MS: Joi.number().integer().min(1000).default(60000),
  REALTIME_TYPING_LIMIT: Joi.number().integer().min(1).default(30),
  REALTIME_TYPING_WINDOW_MS: Joi.number().integer().min(1000).default(10000),
  REALTIME_JOIN_LIMIT: Joi.number().integer().min(1).default(60),
  REALTIME_JOIN_WINDOW_MS: Joi.number().integer().min(1000).default(60000),
  REALTIME_READ_LIMIT: Joi.number().integer().min(1).default(60),
  REALTIME_READ_WINDOW_MS: Joi.number().integer().min(1000).default(60000),
  REALTIME_PRESENCE_LIMIT: Joi.number().integer().min(1).default(30),
  REALTIME_PRESENCE_WINDOW_MS: Joi.number().integer().min(1000).default(60000),
});
