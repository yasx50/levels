import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { FeedService } from './feed.service.js';

@Controller('feed')
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the authenticated user network activity feed' })
  getFeed(
    @Req() request: AuthenticatedRequest,
    @Query('scope') scope?: string,
    @Query('type') type?: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: string,
  ) {
    return this.feedService.getFeed(
      request.authUser.id,
      scope,
      type,
      cursor,
      Number(limit) || 20,
    );
  }
}
