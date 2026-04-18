export interface Tenants {
    id?: string;
    firstName: string;
    middleName: string;
    lastName: string;
    city: string;
    address: string;
    nationality: string;
    companyId: string;
    phone: string;
    email?: string;
    nationalID: string;
    dues: number;
    createdAt?: Date;
    updatedAt?: Date;
}