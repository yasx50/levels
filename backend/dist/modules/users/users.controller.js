var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Body, Controller, Get, Param, Patch, Post, Put, ParseUUIDPipe, Req, UploadedFile, UseGuards, UseInterceptors, } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiResponse } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { MAX_AVATAR_SIZE } from '../../utils/cloudinary/cloudinary.utility.js';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateBioDto } from './dto/update-bio.dto.js';
import { UpdateProfileVisibilityDto } from './dto/update-profile-visibility.dto.js';
import { UpdateLocationDto } from './dto/update-location.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { UpdateProfessionalInfoDto } from './dto/update-professional-info.dto.js';
let UsersController = class UsersController {
    usersService;
    constructor(usersService) {
        this.usersService = usersService;
    }
    getMyProfile(request) {
        return this.usersService.getMyProfile(request.authUser.id);
    }
    updateMyProfile(request, dto, image) {
        return this.usersService.updateMyProfile(request.authUser.id, dto, image);
    }
    updateMyBio(request, dto) {
        return this.usersService.updateMyBio(request.authUser.id, dto);
    }
    updateMyProfileVisibility(request, dto) {
        return this.usersService.updateMyProfileVisibility(request.authUser.id, dto.profileVisibility);
    }
    updateMyLocation(request, dto) {
        return this.usersService.updateMyLocation(request.authUser.id, dto);
    }
    updateMyAvailability(request, dto) {
        return this.usersService.updateMyAvailability(request.authUser.id, dto);
    }
    updateMyProfessionalInfo(request, dto) {
        return this.usersService.updateMyProfessionalInfo(request.authUser.id, dto);
    }
    create(createUserDto, image) {
        return this.usersService.create(createUserDto, image);
    }
    findAll(request) {
        return this.usersService.findAll(request.authUser.id);
    }
    findPublicProfile(id, request) {
        return this.usersService.findPublicProfile(id, request.authUser.id);
    }
    findPublicProfileById(id, request) {
        return this.usersService.findPublicProfile(id, request.authUser.id);
    }
    update(id, updateUserDto, image) {
        return this.usersService.update(id, updateUserDto, image);
    }
};
__decorate([
    Get('me/profile'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Get my complete profile' }),
    ApiResponse({ status: 200, description: 'Complete authenticated user profile' }),
    ApiResponse({ status: 401, description: 'Authentication required' }),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "getMyProfile", null);
__decorate([
    Patch('me/profile'),
    UseGuards(BetterAuthGuard),
    UseInterceptors(FileInterceptor('image', { limits: { fileSize: MAX_AVATAR_SIZE } })),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Update my profile' }),
    ApiBody({ type: UpdateProfileDto }),
    ApiResponse({ status: 200, description: 'Updated profile' }),
    ApiResponse({ status: 400, description: 'Invalid payload' }),
    ApiResponse({ status: 401, description: 'Authentication required' }),
    __param(0, Req()),
    __param(1, Body()),
    __param(2, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateProfileDto, Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateMyProfile", null);
__decorate([
    Patch('me/profile/bio'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Update my profile bio' }),
    ApiBody({ type: UpdateBioDto }),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateBioDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateMyBio", null);
__decorate([
    Patch('me/profile/visibility'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Update my profile visibility' }),
    ApiBody({ type: UpdateProfileVisibilityDto }),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateProfileVisibilityDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateMyProfileVisibility", null);
__decorate([
    Patch('me/profile/location'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Update my location and location visibility' }),
    ApiBody({ type: UpdateLocationDto }),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateLocationDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateMyLocation", null);
__decorate([
    Patch('me/profile/availability'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Update my availability' }),
    ApiBody({ type: UpdateAvailabilityDto }),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateAvailabilityDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateMyAvailability", null);
__decorate([
    Patch('me/profile/professional'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Update my professional field and role' }),
    ApiBody({ type: UpdateProfessionalInfoDto }),
    __param(0, Req()),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, UpdateProfessionalInfoDto]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "updateMyProfessionalInfo", null);
__decorate([
    Post(),
    UseInterceptors(FileInterceptor('image', { limits: { fileSize: MAX_AVATAR_SIZE } })),
    __param(0, Body()),
    __param(1, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateUserDto, Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "create", null);
__decorate([
    Get(),
    UseGuards(BetterAuthGuard),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "findAll", null);
__decorate([
    Get(':id'),
    UseGuards(BetterAuthGuard),
    __param(0, Param('id', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "findPublicProfile", null);
__decorate([
    Get(':id/profile'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Get another user public profile' }),
    ApiParam({ name: 'id', description: 'User UUID' }),
    ApiResponse({ status: 200, description: 'Accessible public profile' }),
    ApiResponse({ status: 403, description: 'Profile is private or connections-only' }),
    ApiResponse({ status: 404, description: 'User not found' }),
    __param(0, Param('id', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "findPublicProfileById", null);
__decorate([
    Put(':id'),
    UseInterceptors(FileInterceptor('image', { limits: { fileSize: MAX_AVATAR_SIZE } })),
    __param(0, Param('id')),
    __param(1, Body()),
    __param(2, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, UpdateUserDto, Object]),
    __metadata("design:returntype", void 0)
], UsersController.prototype, "update", null);
UsersController = __decorate([
    Controller('users'),
    __metadata("design:paramtypes", [UsersService])
], UsersController);
export { UsersController };
//# sourceMappingURL=users.controller.js.map