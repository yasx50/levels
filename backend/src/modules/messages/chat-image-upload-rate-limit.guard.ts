import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { MessagesService } from './messages.service.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';

@Injectable()
export class ChatImageUploadRateLimitGuard implements CanActivate {
  constructor(private readonly messagesService: MessagesService) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    this.messagesService.assertUploadRateLimit(request.authUser.id);
    return true;
  }
}
