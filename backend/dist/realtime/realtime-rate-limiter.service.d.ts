import { ConfigService } from '@nestjs/config';
import type { RealtimeRateLimitName } from './realtime.types.js';
export declare class RealtimeRateLimiterService {
    private readonly config;
    private readonly buckets;
    private operations;
    constructor(config: ConfigService);
    consume(userId: string, name: RealtimeRateLimitName): boolean;
    private removeExpiredBuckets;
}
