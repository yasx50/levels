import { CanActivate, ExecutionContext } from '@nestjs/common';
import { MessagesService } from './messages.service.js';
export declare class ChatImageUploadRateLimitGuard implements CanActivate {
    private readonly messagesService;
    constructor(messagesService: MessagesService);
    canActivate(context: ExecutionContext): boolean;
}
