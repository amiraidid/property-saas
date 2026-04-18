import { IsNotEmpty, IsString } from 'class-validator';
import type { action } from '../permissions.types';

export class CreatePermissionDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  action: action;
}
