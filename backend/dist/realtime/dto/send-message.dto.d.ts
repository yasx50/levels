import { SendMessageDto } from '../../modules/messages/dto/send-message.dto.js';
export declare class RealtimeSendMessageDto extends SendMessageDto {
    conversationId: string;
    clientMessageId: string;
}
