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
    REALTIME_CORS_ORIGINS: Joi.string().default('http://localhost:8081,http://192.168.0.101:8081'),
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
    JWT_EXPIRES_IN: Joi.string().default('7d'),
});
//# sourceMappingURL=env.validation.js.map