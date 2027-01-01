
import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
} from '@nestjs/swagger';
import { UserSkillsService } from './user-skills.service.js';
import { AssignSkillDto } from './dto/assign-skill.dto.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';

@Controller('user-skills')
export class UserSkillsController {
  constructor(
    private readonly userSkillsService: UserSkillsService,
  ) {}

  @Post()
  assignSkill(
    @Body() dto: AssignSkillDto,
    @Req() request: AuthenticatedRequest,
  ) {
    this.assertOwner(dto.userId, request);
    return this.userSkillsService.assignSkill(dto);
  }

  @Get(':userId')
  findUserSkills(@Param('userId') userId: string) {
    return this.userSkillsService.findUserSkills(userId);
  }

  @Get(':userId/:skillId')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get a user-specific skill by owner ID and global skill ID',
  })
  @ApiParam({ name: 'userId', description: 'Owner user UUID' })
  @ApiParam({ name: 'skillId', description: 'Global Skill UUID, not UserSkill ID' })
  @ApiResponse({ status: 200, description: 'User skill and accessible evidence' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Profile or evidence is not accessible' })
  @ApiResponse({ status: 404, description: 'User or assigned skill not found' })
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
    @Req() request: AuthenticatedRequest,
  ) {
    this.assertOwner(userId, request);
    return this.userSkillsService.removeSkill(userId, skillId);
  }

  private assertOwner(userId: string, request: AuthenticatedRequest) {
    if (userId !== request.authUser.id) {
      throw new ForbiddenException('You can only change your own skills');
    }
  }
}
