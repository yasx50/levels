
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserSkillsService } from './user-skills.service.js';
import { AssignSkillDto } from './dto/assign-skill.dto.js';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';

@Controller('user-skills')
export class UserSkillsController {
  constructor(
    private readonly userSkillsService: UserSkillsService,
  ) {}

  @Post()
  assignSkill(@Body() dto: AssignSkillDto) {
    return this.userSkillsService.assignSkill(dto);
  }

  @Get(':userId')
  findUserSkills(@Param('userId') userId: string) {
    return this.userSkillsService.findUserSkills(userId);
  }

  @Get(':userId/:skillId')
  @UseGuards(BetterAuthGuard)
  findUserSkill(
    @Param('userId') userId: string,
    @Param('skillId') skillId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.userSkillsService.findUserSkill(
      userId,
      skillId,
      request.authUser.id,
    );
  }

  @Delete(':userId/:skillId')
  removeSkill(
    @Param('userId') userId: string,
    @Param('skillId') skillId: string,
  ) {
    return this.userSkillsService.removeSkill(userId, skillId);
  }
}
