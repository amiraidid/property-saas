export interface Company {
  id?: string;
  name: string
  description: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  country: string;

  createdAt?: Date;
  updatedAt?: Date;
}