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
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import { FeedService } from './feed.service.js';
let FeedController = class FeedController {
    feedService;
    constructor(feedService) {
        this.feedService = feedService;
    }
    getFeed(request, scope, type, cursor, limit) {
        return this.feedService.getFeed(request.authUser.id, scope, type, cursor, Number(limit) || 20);
    }
};
__decorate([
    Get(),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Get the authenticated user network activity feed' }),
    __param(0, Req()),
    __param(1, Query('scope')),
    __param(2, Query('type')),
    __param(3, Query('cursor')),
    __param(4, Query('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String]),
    __metadata("design:returntype", void 0)
], FeedController.prototype, "getFeed", null);
FeedController = __decorate([
    Controller('feed'),
    __metadata("design:paramtypes", [FeedService])
], FeedController);
export { FeedController };
//# sourceMappingURL=feed.controller.js.map