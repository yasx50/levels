
import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiOperation } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';

import { EvidenceService } from './evidence.service.js';
import { CreateEvidenceDto } from './dto/create-evidence.dto.js';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import {
  MAX_EVIDENCE_FILE_SIZE,
  type EvidenceUploadFile,
} from '../../utils/cloudinary/cloudinary.utility.js';

@Controller('evidence')
export class EvidenceController {
  constructor(private readonly evidenceService: EvidenceService) {}

  @Post()
  @UseGuards(BetterAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_EVIDENCE_FILE_SIZE },
    }),
  )
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiOperation({ summary: 'Create evidence for an owned skill' })
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateEvidenceDto,
    @UploadedFile() file?: EvidenceUploadFile,
  ) {
    return this.evidenceService.create(request.authUser.id, dto, file);
  }

  @Get('discover')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  findDiscover(@Req() request: AuthenticatedRequest) {
    return this.evidenceService.findDiscover(request.authUser.id);
  }

  @Get('user/:userId')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  findByUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.evidenceService.findByUser(userId, request.authUser.id);
  }

  @Get(':id')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.evidenceService.findOne(id, request.authUser.id);
  }
}
