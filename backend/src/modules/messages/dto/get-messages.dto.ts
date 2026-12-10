import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsUUID, Max, Min } from 'class-validator';

export class GetMessagesDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Transform(({ value }) => (value === undefined ? 20 : Number(value)))
  @Min(1)
  @Max(50)
  limit?: number = 20;

  @ApiPropertyOptional({ format: 'uuid', description: 'Message ID cursor' })
  @IsOptional()
  @IsUUID()
  cursor?: string;
}
