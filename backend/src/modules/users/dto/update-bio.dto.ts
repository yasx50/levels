import { IsString, MaxLength, ValidateIf } from 'class-validator';

export class UpdateBioDto {
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(300)
  bio?: string | null;
}
