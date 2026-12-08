
import {
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateAcknowledgementDto {
  @IsUUID()
  evidenceId: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}
