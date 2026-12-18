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
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import { SearchPeopleDto } from './dto/search-people.dto.js';
import { DiscoveryService } from './discovery.service.js';
let DiscoveryController = class DiscoveryController {
    discovery;
    constructor(discovery) {
        this.discovery = discovery;
    }
    searchPeople(request, query) {
        return this.discovery.searchPeople(request.authUser.id, query);
    }
};
__decorate([
    Get('people'),
    UseGuards(BetterAuthGuard, ThrottlerGuard),
    Throttle({ default: { limit: 30, ttl: 60_000 } }),
    ApiBearerAuth(),
    ApiOperation({ summary: 'Search and discover visible member profiles' }),
    __param(0, Req()),
    __param(1, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, SearchPeopleDto]),
    __metadata("design:returntype", void 0)
], DiscoveryController.prototype, "searchPeople", null);
DiscoveryController = __decorate([
    Controller('discovery'),
    __metadata("design:paramtypes", [DiscoveryService])
], DiscoveryController);
export { DiscoveryController };
//# sourceMappingURL=discovery.controller.js.map