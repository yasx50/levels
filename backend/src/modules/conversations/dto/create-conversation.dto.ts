import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateConversationDto {
  @ApiProperty({ format: 'uuid', description: 'Recipient user ID' })
  @IsUUID()
  recipientId: string;
}
