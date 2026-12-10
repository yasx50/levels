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
import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards, } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags, } from '@nestjs/swagger';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import { ConversationsService } from './conversations.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
let ConversationsController = class ConversationsController {
    conversationsService;
    constructor(conversationsService) {
        this.conversationsService = conversationsService;
    }
    createOrGet(dto, request) {
        return this.conversationsService.createOrGetConversation(request.authUser.id, dto.recipientId);
    }
    getMyConversations(request) {
        return this.conversationsService.getConversations(request.authUser.id);
    }
    getConversation(id, request) {
        return this.conversationsService.getConversation(request.authUser.id, id);
    }
};
__decorate([
    Post(),
    ApiOperation({ summary: 'Create or retrieve a conversation' }),
    ApiResponse({ status: 200, description: 'Conversation returned' }),
    ApiResponse({ status: 400, description: 'Invalid conversation request' }),
    ApiResponse({ status: 403, description: 'Messaging is not allowed' }),
    ApiResponse({ status: 404, description: 'Recipient not found' }),
    __param(0, Body()),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateConversationDto, Object]),
    __metadata("design:returntype", void 0)
], ConversationsController.prototype, "createOrGet", null);
__decorate([
    Get(),
    ApiOperation({ summary: 'List my conversations' }),
    __param(0, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ConversationsController.prototype, "getMyConversations", null);
__decorate([
    Get(':id'),
    ApiOperation({ summary: 'Retrieve one conversation' }),
    ApiParam({ name: 'id', format: 'uuid' }),
    ApiResponse({ status: 403, description: 'Conversation access denied' }),
    ApiResponse({ status: 404, description: 'Conversation not found' }),
    __param(0, Param('id', ParseUUIDPipe)),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ConversationsController.prototype, "getConversation", null);
ConversationsController = __decorate([
    ApiTags('Conversations'),
    ApiBearerAuth(),
    Controller('conversations'),
    UseGuards(BetterAuthGuard),
    __metadata("design:paramtypes", [ConversationsService])
], ConversationsController);
export { ConversationsController };
//# sourceMappingURL=conversations.controller.js.map