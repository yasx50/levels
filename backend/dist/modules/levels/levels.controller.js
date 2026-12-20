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
import { Body, Controller, ForbiddenException, Get, Param, ParseUUIDPipe, Post, Req, UseGuards, } from '@nestjs/common';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import { LevelsService } from './levels.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
let LevelsController = class LevelsController {
    levelsService;
    prisma;
    constructor(levelsService, prisma) {
        this.levelsService = levelsService;
        this.prisma = prisma;
    }
    getAllLevels() {
        return this.levelsService.getAllLevels();
    }
    getUserLevel(userId) {
        return this.levelsService.getUserLevel(userId);
    }
    getMyLevel(request) {
        return this.levelsService.getUserLevel(request.authUser.id);
    }
    getMyProgress(request) {
        return this.levelsService.getProgress(request.authUser.id);
    }
    getMyHistory(request) {
        return this.levelsService.getHistory(request.authUser.id);
    }
    getMyBreakdown(request) {
        return this.levelsService.getBreakdown(request.authUser.id);
    }
    review(userId, request) {
        return this.assertAdmin(request.authUser.id).then(() => this.levelsService.reviewForLevelOne(userId, request.authUser.id));
    }
    approve(userId, request) {
        return this.assertAdmin(request.authUser.id).then(() => this.levelsService.approveLevelOne(userId, request.authUser.id));
    }
    revoke(userId, request) {
        return this.assertAdmin(request.authUser.id).then(() => this.levelsService.revokeLevelOne(userId, request.authUser.id));
    }
    demote(userId, request, body) {
        return this.assertAdmin(request.authUser.id).then(() => this.levelsService.fraudDemote(userId, request.authUser.id, body.reason ?? ''));
    }
    async assertAdmin(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
        });
        if (user?.role?.trim().toUpperCase() !== 'ADMIN') {
            throw new ForbiddenException('Administrator access required');
        }
    }
};
__decorate([
    Get(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "getAllLevels", null);
__decorate([
    Get('user/:userId'),
    __param(0, Param('userId', ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "getUserLevel", null);
__decorate([
    Get('me/level'),
    UseGuards(BetterAuthGuard),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "getMyLevel", null);
__decorate([
    Get('me/level/progress'),
    UseGuards(BetterAuthGuard),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "getMyProgress", null);
__decorate([
    Get('me/level/history'),
    UseGuards(BetterAuthGuard),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "getMyHistory", null);
__decorate([
    Get('me/level/breakdown'),
    UseGuards(BetterAuthGuard),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "getMyBreakdown", null);
__decorate([
    Post('admin/users/:userId/level/review'),
    UseGuards(BetterAuthGuard),
    __param(0, Param('userId', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "review", null);
__decorate([
    Post('admin/users/:userId/level/approve'),
    UseGuards(BetterAuthGuard),
    __param(0, Param('userId', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "approve", null);
__decorate([
    Post('admin/users/:userId/level/revoke'),
    UseGuards(BetterAuthGuard),
    __param(0, Param('userId', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "revoke", null);
__decorate([
    Post('admin/users/:userId/level/demote'),
    UseGuards(BetterAuthGuard),
    __param(0, Param('userId', ParseUUIDPipe)),
    __param(1, Req()),
    __param(2, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", void 0)
], LevelsController.prototype, "demote", null);
LevelsController = __decorate([
    Controller('levels'),
    __metadata("design:paramtypes", [LevelsService,
        PrismaService])
], LevelsController);
export { LevelsController };
//# sourceMappingURL=levels.controller.js.map