import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsUUID,
} from 'class-validator';

import { ConversationRoomDto } from './conversation-room.dto.js';

export class ReadMessagesDto extends ConversationRoomDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  messageIds!: string[];
}
