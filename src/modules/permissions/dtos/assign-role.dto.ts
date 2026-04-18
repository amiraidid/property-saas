import { IsNotEmpty, IsString } from 'class-validator';

export class AssignRoleToPermissionsDto {
  @IsString()
  @IsNotEmpty()
  roleId: string;

  @IsString()
  @IsNotEmpty()
  permissionId: string;
}
