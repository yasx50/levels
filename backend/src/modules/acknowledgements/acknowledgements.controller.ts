
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';

import { AcknowledgementsService } from './acknowledgements.service.js';
import { CreateAcknowledgementDto } from './dto/create-acknowledgement.dto.js';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';

@Controller('acknowledgements')
export class AcknowledgementsController {
  constructor(
    private readonly acknowledgementsService: AcknowledgementsService,
  ) {}

  @Post()
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  create(
    @Body() dto: CreateAcknowledgementDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.acknowledgementsService.create(request.authUser.id, dto);
  }

  @Get('evidence/:evidenceId')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  findByEvidence(
    @Param('evidenceId', ParseUUIDPipe) evidenceId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.acknowledgementsService.findByEvidence(
      evidenceId,
      request.authUser.id,
    );
  }

  @Get('received/:userId')
  findReceived(
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.acknowledgementsService.findReceived(userId);
  }

  @Get('given/:userId')
  findGiven(
    @Param('userId', ParseUUIDPipe) userId: string,
  ) {
    return this.acknowledgementsService.findGiven(userId);
  }
}
