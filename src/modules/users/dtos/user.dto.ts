import { Expose } from 'class-transformer';

export class UserDto {
  @Expose()
  id: string;

  @Expose()
  email: string;

  @Expose()
  name: string;

  @Expose()
  username: string;

  @Expose()
  roleId: string;

  @Expose()
  companyId: string;

  @Expose()
  updatedAt: Date;

  @Expose()
  createdAt: Date;
}
