import { IsUUID } from 'class-validator';
import { SendMessageDto } from '../../modules/messages/dto/send-message.dto.js';

export class RealtimeSendMessageDto extends SendMessageDto {
  @IsUUID()
  conversationId!: string;

  @IsUUID()
  clientMessageId: string = '';
}
