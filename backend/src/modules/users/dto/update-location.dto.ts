import { IsBoolean, IsString, MaxLength, ValidateIf } from 'class-validator';

export class UpdateLocationDto {
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString()
  @MaxLength(200)
  location?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  locationVisible?: boolean;
}
