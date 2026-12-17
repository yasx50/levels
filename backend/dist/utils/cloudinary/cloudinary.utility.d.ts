import { CloudinaryUploadResult } from './cloudinary.types.js';
export declare const MAX_AVATAR_SIZE: number;
export declare const MAX_EVIDENCE_FILE_SIZE: number;
export declare const MAX_CHAT_IMAGE_SIZE: number;
export declare const MAX_CHAT_IMAGES = 5;
export type AvatarFile = {
    mimetype: string;
    size: number;
    buffer: Buffer;
};
export type EvidenceUploadFile = AvatarFile & {
    originalname: string;
};
export type ChatImageUploadFile = EvidenceUploadFile;
export type EvidenceUploadResult = CloudinaryUploadResult & {
    resourceType: 'image' | 'raw';
};
export declare function uploadAvatar(file: AvatarFile): Promise<CloudinaryUploadResult>;
export declare function validateChatImageFile(file: ChatImageUploadFile): void;
export declare function uploadChatImage(file: ChatImageUploadFile): Promise<CloudinaryUploadResult>;
export declare function getChatImageAccessUrl(publicId: string, mimeType: string | null): string;
export declare function deleteChatImage(publicId: string): Promise<any>;
export declare function uploadEvidenceFile(file: EvidenceUploadFile): Promise<EvidenceUploadResult>;
export declare function getEvidenceFileAccessUrl(fileReference: string): string;
export declare function deleteEvidenceFile(publicId: string, resourceType: 'image' | 'raw'): Promise<any>;
