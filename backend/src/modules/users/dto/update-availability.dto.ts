import { IsString, MaxLength, ValidateIf } from 'class-validator';

export class UpdateAvailabilityDto {
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(100)
  availability?: string | null;
}
