var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
let RealtimeRateLimiterService = class RealtimeRateLimiterService {
    config;
    buckets = new Map();
    operations = 0;
    constructor(config) {
        this.config = config;
    }
    consume(userId, name) {
        const settings = this.config.get('app.realtime')?.rateLimits[name];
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
    removeExpiredBuckets(now) {
        for (const [key, bucket] of this.buckets) {
            if (now - bucket.windowStart >= bucket.windowMs) {
                this.buckets.delete(key);
            }
        }
    }
};
RealtimeRateLimiterService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], RealtimeRateLimiterService);
export { RealtimeRateLimiterService };
//# sourceMappingURL=realtime-rate-limiter.service.js.map