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
import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UploadedFile, UseGuards, UseInterceptors, } from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiOperation } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { EvidenceService } from './evidence.service.js';
import { CreateEvidenceDto } from './dto/create-evidence.dto.js';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import { MAX_EVIDENCE_FILE_SIZE, } from '../../utils/cloudinary/cloudinary.utility.js';
let EvidenceController = class EvidenceController {
    evidenceService;
    constructor(evidenceService) {
        this.evidenceService = evidenceService;
    }
    create(request, dto, file) {
        return this.evidenceService.create(request.authUser.id, dto, file);
    }
    findDiscover(request) {
        return this.evidenceService.findDiscover(request.authUser.id);
    }
    findByUser(userId, request) {
        return this.evidenceService.findByUser(userId, request.authUser.id);
    }
    findOne(id, request) {
        return this.evidenceService.findOne(id, request.authUser.id);
    }
};
__decorate([
    Post(),
    UseGuards(BetterAuthGuard),
    UseInterceptors(FileInterceptor('file', {
        limits: { fileSize: MAX_EVIDENCE_FILE_SIZE },
    })),
    ApiBearerAuth(),
    ApiConsumes('multipart/form-data', 'application/json'),
    ApiOperation({ summary: 'Create evidence for an owned skill' }),
    __param(0, Req()),
    __param(1, Body()),
    __param(2, UploadedFile()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, CreateEvidenceDto, Object]),
    __metadata("design:returntype", void 0)
], EvidenceController.prototype, "create", null);
__decorate([
    Get('discover'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], EvidenceController.prototype, "findDiscover", null);
__decorate([
    Get('user/:userId'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    __param(0, Param('userId', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], EvidenceController.prototype, "findByUser", null);
__decorate([
    Get(':id'),
    UseGuards(BetterAuthGuard),
    ApiBearerAuth(),
    __param(0, Param('id', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], EvidenceController.prototype, "findOne", null);
EvidenceController = __decorate([
    Controller('evidence'),
    __metadata("design:paramtypes", [EvidenceService])
], EvidenceController);
export { EvidenceController };
//# sourceMappingURL=evidence.controller.js.map