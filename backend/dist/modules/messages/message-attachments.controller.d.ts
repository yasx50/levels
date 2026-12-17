import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { type ChatImageUploadFile } from '../../utils/cloudinary/cloudinary.utility.js';
import { MessagesService } from './messages.service.js';
export declare class MessageAttachmentsController {
    private readonly messagesService;
    constructor(messagesService: MessagesService);
    upload(conversationId: string, files: ChatImageUploadFile[], request: AuthenticatedRequest): Promise<{
        attachments: {
            id: string;
            fileUrl: string;
            fileType: string | null;
            fileName: string | null;
            fileSize: number | null;
            createdAt: Date;
        }[];
    }>;
}
