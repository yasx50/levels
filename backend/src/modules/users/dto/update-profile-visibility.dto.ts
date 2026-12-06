import { Visibility } from '@prisma/client';
import { IsEnum, IsNotEmpty } from 'class-validator';

export class UpdateProfileVisibilityDto {
  @IsNotEmpty()
  @IsEnum(Visibility)
  profileVisibility: Visibility;
}
