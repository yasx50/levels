declare const _default: (() => {
    port: number;
    realtime: {
        corsOrigins: string[];
        pingIntervalMs: number;
        pingTimeoutMs: number;
        connectTimeoutMs: number;
        maxPayloadBytes: number;
        sessionRevalidationMs: number;
        typingExpirationMs: number;
        maxMessageLength: number;
        rateLimits: {
            message: {
                count: number;
                windowMs: number;
            };
            typing: {
                count: number;
                windowMs: number;
            };
            join: {
                count: number;
                windowMs: number;
            };
            read: {
                count: number;
                windowMs: number;
            };
            presence: {
                count: number;
                windowMs: number;
            };
        };
    };
    jwt: {
        secret: string | undefined;
        expiresIn: string;
    };
    cors: {
        origin: string[];
        credentials: boolean;
    };
    upload: {
        maxFileSizeMB: number;
    };
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    port: number;
    realtime: {
        corsOrigins: string[];
        pingIntervalMs: number;
        pingTimeoutMs: number;
        connectTimeoutMs: number;
        maxPayloadBytes: number;
        sessionRevalidationMs: number;
        typingExpirationMs: number;
        maxMessageLength: number;
        rateLimits: {
            message: {
                count: number;
                windowMs: number;
            };
            typing: {
                count: number;
                windowMs: number;
            };
            join: {
                count: number;
                windowMs: number;
            };
            read: {
                count: number;
                windowMs: number;
            };
            presence: {
                count: number;
                windowMs: number;
            };
        };
    };
    jwt: {
        secret: string | undefined;
        expiresIn: string;
    };
    cors: {
        origin: string[];
        credentials: boolean;
    };
    upload: {
        maxFileSizeMB: number;
    };
}>;
export default _default;
