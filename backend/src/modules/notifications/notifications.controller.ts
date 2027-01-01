import { Controller, Get, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { NotificationsService } from './notifications.service.js';

@Controller('notifications')
@ApiBearerAuth()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get recent notifications with visible actor profiles' })
  getNotifications(@Req() request: AuthenticatedRequest) {
    return this.notifications.getNotifications(request.authUser.id);
  }
}
