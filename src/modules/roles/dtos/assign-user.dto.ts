import { IsNotEmpty, IsString } from 'class-validator';

export class AssignUserToRoleDto {
  @IsString()
  @IsNotEmpty()
  roleId: string;

  @IsString()
  @IsNotEmpty()
  userId: string;
}
