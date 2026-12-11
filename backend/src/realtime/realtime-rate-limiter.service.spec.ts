import type { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';

import { RealtimeRateLimiterService } from './realtime-rate-limiter.service.js';
import type { RealtimeConfig } from './realtime.types.js';

describe('RealtimeRateLimiterService', () => {
  it('limits each authenticated user and event independently', () => {
    const config = {
      get: () =>
        ({
          rateLimits: {
            message: { count: 1, windowMs: 60_000 },
            typing: { count: 1, windowMs: 60_000 },
            join: { count: 1, windowMs: 60_000 },
            read: { count: 1, windowMs: 60_000 },
            presence: { count: 1, windowMs: 60_000 },
          },
        }) satisfies Partial<RealtimeConfig>,
    } as unknown as ConfigService;
    const limiter = new RealtimeRateLimiterService(config);

    expect(limiter.consume('alex-id', 'message')).toBe(true);
    expect(limiter.consume('alex-id', 'message')).toBe(false);
    expect(limiter.consume('yash-id', 'message')).toBe(true);
    expect(limiter.consume('alex-id', 'typing')).toBe(true);
  });
});
