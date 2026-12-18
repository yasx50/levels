import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  ParseUUIDPipe,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import type { AvatarFile } from '../../utils/cloudinary/cloudinary.utility.js';
import { MAX_AVATAR_SIZE } from '../../utils/cloudinary/cloudinary.utility.js';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateBioDto } from './dto/update-bio.dto.js';
import { UpdateProfileVisibilityDto } from './dto/update-profile-visibility.dto.js';
import { UpdateLocationDto } from './dto/update-location.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { UpdateProfessionalInfoDto } from './dto/update-professional-info.dto.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me/profile')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get my complete profile' })
  @ApiResponse({ status: 200, description: 'Complete authenticated user profile' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  getMyProfile(@Req() request: AuthenticatedRequest) {
    return this.usersService.getMyProfile(request.authUser.id);
  }

  @Patch('me/profile')
  @UseGuards(BetterAuthGuard)
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: MAX_AVATAR_SIZE } }),
  )
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update my profile' })
  @ApiBody({ type: UpdateProfileDto })
  @ApiResponse({ status: 200, description: 'Updated profile' })
  @ApiResponse({ status: 400, description: 'Invalid payload' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  updateMyProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
    @UploadedFile() image?: AvatarFile,
  ) {
    return this.usersService.updateMyProfile(request.authUser.id, dto, image);
  }

  @Patch('me/profile/bio')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update my profile bio' })
  @ApiBody({ type: UpdateBioDto })
  updateMyBio(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateBioDto,
  ) {
    return this.usersService.updateMyBio(request.authUser.id, dto);
  }

  @Patch('me/profile/visibility')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update my profile visibility' })
  @ApiBody({ type: UpdateProfileVisibilityDto })
  updateMyProfileVisibility(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileVisibilityDto,
  ) {
    return this.usersService.updateMyProfileVisibility(
      request.authUser.id,
      dto.profileVisibility,
    );
  }

  @Patch('me/profile/location')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update my location and location visibility' })
  @ApiBody({ type: UpdateLocationDto })
  updateMyLocation(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateLocationDto,
  ) {
    return this.usersService.updateMyLocation(request.authUser.id, dto);
  }

  @Patch('me/profile/availability')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update my availability' })
  @ApiBody({ type: UpdateAvailabilityDto })
  updateMyAvailability(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateAvailabilityDto,
  ) {
    return this.usersService.updateMyAvailability(
      request.authUser.id,
      dto,
    );
  }

  @Patch('me/profile/professional')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update my professional field and role' })
  @ApiBody({ type: UpdateProfessionalInfoDto })
  updateMyProfessionalInfo(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfessionalInfoDto,
  ) {
    return this.usersService.updateMyProfessionalInfo(
      request.authUser.id,
      dto,
    );
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: MAX_AVATAR_SIZE } }),
  )
  create(
    @Body() createUserDto: CreateUserDto,
    @UploadedFile() image?: AvatarFile,
  ) {
    return this.usersService.create(createUserDto, image);
  }

  @Get()
  @UseGuards(BetterAuthGuard)
  findAll(@Req() request: AuthenticatedRequest) {
    return this.usersService.findAll(request.authUser.id);
  }

  @Get(':id')
  @UseGuards(BetterAuthGuard)
  findPublicProfile(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.findPublicProfile(id, request.authUser.id);
  }

  @Get(':id/profile')
  @UseGuards(BetterAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get another user public profile' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiResponse({ status: 200, description: 'Accessible public profile' })
  @ApiResponse({ status: 403, description: 'Profile is private or connections-only' })
  @ApiResponse({ status: 404, description: 'User not found' })
  findPublicProfileById(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.usersService.findPublicProfile(id, request.authUser.id);
  }

  @Put(':id')
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: MAX_AVATAR_SIZE } }),
  )
  update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @UploadedFile() image?: AvatarFile,
  ) {
    return this.usersService.update(id, updateUserDto, image);
  }
}
