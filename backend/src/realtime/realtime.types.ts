import type { Socket } from 'socket.io';

import type { CorsOrigin } from '../config/origins.js';

export type RealtimeRateLimitName =
  'message' | 'typing' | 'join' | 'read' | 'presence';

export interface RealtimeRateLimit {
  count: number;
  windowMs: number;
}

export interface RealtimeConfig {
  corsOrigins: string[] | CorsOrigin;
  pingIntervalMs: number;
  pingTimeoutMs: number;
  connectTimeoutMs: number;
  maxPayloadBytes: number;
  sessionRevalidationMs: number;
  typingExpirationMs: number;
  maxMessageLength: number;
  rateLimits: Record<RealtimeRateLimitName, RealtimeRateLimit>;
}

export interface AuthenticatedSocketData {
  userId: string;
  sessionExpiresAt: number;
  sessionHeaders: Headers;
  revalidationTimer?: NodeJS.Timeout;
  isRevalidating?: boolean;
}

export interface AuthenticatedSocket extends Socket {
  data: Socket['data'] & {
    authenticated?: AuthenticatedSocketData;
  };
}
