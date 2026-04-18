export interface Company {
  id?: string;
  name: string
  description: string;
  phone: string;
  email: string;

  tenants?: string[]
  users?: string[]

  createdAt?: Date;
  updatedAt?: Date;

}