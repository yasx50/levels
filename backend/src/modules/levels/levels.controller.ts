
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BetterAuthGuard, type AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { LevelsService } from './levels.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Controller('levels')
export class LevelsController {
  constructor(
    private readonly levelsService: LevelsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  getAllLevels() {
    return this.levelsService.getAllLevels();
  }

  @Get('user/:userId')
  getUserLevel(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.levelsService.getUserLevel(userId);
  }

  @Get('me/level')
  @UseGuards(BetterAuthGuard)
  getMyLevel(@Req() request: AuthenticatedRequest) {
    return this.levelsService.getUserLevel(request.authUser.id);
  }

  @Get('me/level/progress')
  @UseGuards(BetterAuthGuard)
  getMyProgress(@Req() request: AuthenticatedRequest) {
    return this.levelsService.getProgress(request.authUser.id);
  }

  @Get('me/level/history')
  @UseGuards(BetterAuthGuard)
  getMyHistory(@Req() request: AuthenticatedRequest) {
    return this.levelsService.getHistory(request.authUser.id);
  }

  @Get('me/level/breakdown')
  @UseGuards(BetterAuthGuard)
  getMyBreakdown(@Req() request: AuthenticatedRequest) {
    return this.levelsService.getBreakdown(request.authUser.id);
  }

  @Post('admin/users/:userId/level/review')
  @UseGuards(BetterAuthGuard)
  review(@Param('userId', ParseUUIDPipe) userId: string, @Req() request: AuthenticatedRequest) {
    return this.assertAdmin(request.authUser.id).then(() =>
      this.levelsService.reviewForLevelOne(userId, request.authUser.id),
    );
  }

  @Post('admin/users/:userId/level/approve')
  @UseGuards(BetterAuthGuard)
  approve(@Param('userId', ParseUUIDPipe) userId: string, @Req() request: AuthenticatedRequest) {
    return this.assertAdmin(request.authUser.id).then(() =>
      this.levelsService.approveLevelOne(userId, request.authUser.id),
    );
  }

  @Post('admin/users/:userId/level/revoke')
  @UseGuards(BetterAuthGuard)
  revoke(@Param('userId', ParseUUIDPipe) userId: string, @Req() request: AuthenticatedRequest) {
    return this.assertAdmin(request.authUser.id).then(() =>
      this.levelsService.revokeLevelOne(userId, request.authUser.id),
    );
  }

  @Post('admin/users/:userId/level/demote')
  @UseGuards(BetterAuthGuard)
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
      select: { role: true },
    });
    if (user?.role?.trim().toUpperCase() !== 'ADMIN') {
      throw new ForbiddenException('Administrator access required');
    }
  }
}
