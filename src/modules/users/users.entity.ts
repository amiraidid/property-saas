export interface User {
  id?: string;
  roleId: string;
  companyId: string;
  refreshToken?: string;
  name: string;
  username: string;
  email: string;
  password: string
  createdAt?: Date;
  updatedAt?: Date;
}
