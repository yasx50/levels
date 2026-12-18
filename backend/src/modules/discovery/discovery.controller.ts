import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { SearchPeopleDto } from './dto/search-people.dto.js';
import { DiscoveryService } from './discovery.service.js';

@Controller('discovery')
export class DiscoveryController {
  constructor(private readonly discovery: DiscoveryService) {}

  @Get('people')
  @UseGuards(BetterAuthGuard, ThrottlerGuard)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Search and discover visible member profiles' })
  searchPeople(
    @Req() request: AuthenticatedRequest,
    @Query() query: SearchPeopleDto,
  ) {
    return this.discovery.searchPeople(request.authUser.id, query);
  }
}
