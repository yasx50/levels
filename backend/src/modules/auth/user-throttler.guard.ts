import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { AuthenticatedRequest } from './better-auth.guard.js';

/** Counts per signed-in user. Behind a proxy, users can share one address. */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(request: AuthenticatedRequest) {
    return request.authUser.id;
  }
}
