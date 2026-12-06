import { IsString, MaxLength, ValidateIf } from 'class-validator';

export class UpdateProfessionalInfoDto {
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(100)
  role?: string | null;

  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(100)
  field?: string | null;
}
