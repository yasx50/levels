import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type {
  RealtimeConfig,
  RealtimeRateLimitName,
} from './realtime.types.js';

interface RateLimitBucket {
  windowStart: number;
  count: number;
  windowMs: number;
}

@Injectable()
export class RealtimeRateLimiterService {
  private readonly buckets = new Map<string, RateLimitBucket>();
  private operations = 0;

  constructor(private readonly config: ConfigService) {}

  consume(userId: string, name: RealtimeRateLimitName): boolean {
    const settings =
      this.config.get<RealtimeConfig>('app.realtime')?.rateLimits[name];

    if (!settings || settings.count < 1 || settings.windowMs < 1) {
      return false;
    }

    const now = Date.now();
    const key = `${userId}:${name}`;
    let bucket = this.buckets.get(key);

    if (!bucket || now - bucket.windowStart >= bucket.windowMs) {
      bucket = { windowStart: now, count: 0, windowMs: settings.windowMs };
      this.buckets.set(key, bucket);
    }

    if (bucket.count >= settings.count) {
      return false;
    }

    bucket.count += 1;
    this.operations += 1;
    if (this.operations % 256 === 0) {
      this.removeExpiredBuckets(now);
    }

    return true;
  }

  private removeExpiredBuckets(now: number) {
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.windowStart >= bucket.windowMs) {
        this.buckets.delete(key);
      }
    }
  }
}
