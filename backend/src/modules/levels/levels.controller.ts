
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { Public } from '../auth/public.decorator.js';
import { LevelsService } from './levels.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Controller('levels')
export class LevelsController {
  constructor(
    private readonly levelsService: LevelsService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get()
  getAllLevels() {
    return this.levelsService.getAllLevels();
  }

  @Get('user/:userId')
  getUserLevel(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.levelsService.getUserLevel(userId);
  }

  @Get('me/level')
  getMyLevel(@Req() request: AuthenticatedRequest) {
    return this.levelsService.getUserLevel(request.authUser.id);
  }

  @Get('me/level/progress')
  getMyProgress(@Req() request: AuthenticatedRequest) {
    return this.levelsService.getProgress(request.authUser.id);
  }

  @Get('me/level/history')
  getMyHistory(@Req() request: AuthenticatedRequest) {
    return this.levelsService.getHistory(request.authUser.id);
  }

  @Get('me/level/breakdown')
  getMyBreakdown(@Req() request: AuthenticatedRequest) {
    return this.levelsService.getBreakdown(request.authUser.id);
  }

  @Post('admin/users/:userId/level/review')
  review(@Param('userId', ParseUUIDPipe) userId: string, @Req() request: AuthenticatedRequest) {
    return this.assertAdmin(request.authUser.id).then(() =>
      this.levelsService.reviewForLevelOne(userId, request.authUser.id),
    );
  }

  @Post('admin/users/:userId/level/approve')
  approve(@Param('userId', ParseUUIDPipe) userId: string, @Req() request: AuthenticatedRequest) {
    return this.assertAdmin(request.authUser.id).then(() =>
      this.levelsService.approveLevelOne(userId, request.authUser.id),
    );
  }

  @Post('admin/users/:userId/level/revoke')
  revoke(@Param('userId', ParseUUIDPipe) userId: string, @Req() request: AuthenticatedRequest) {
    return this.assertAdmin(request.authUser.id).then(() =>
      this.levelsService.revokeLevelOne(userId, request.authUser.id),
    );
  }

  @Post('admin/users/:userId/level/demote')
  demote(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Req() request: AuthenticatedRequest,
    @Body() body: { reason?: string },
  ) {
    return this.assertAdmin(request.authUser.id).then(() =>
      this.levelsService.fraudDemote(userId, request.authUser.id, body.reason ?? ''),
    );
  }

  private async assertAdmin(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { isAdmin: true },
    });
    if (!user?.isAdmin) {
      throw new ForbiddenException('Administrator access required');
    }
  }
}
