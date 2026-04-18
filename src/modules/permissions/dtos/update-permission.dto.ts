import { IsOptional, IsString } from 'class-validator';
import type { action } from '../permissions.types';

export class UpdatePermissionDto {
  @IsString()
  @IsOptional()
  name: string;

  @IsString()
  @IsOptional()
  action: action;
}
