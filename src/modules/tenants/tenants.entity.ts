export interface Tenants {
    id?: string;
    firstName: string;
    middleName: string;
    lastName: string;
    city: string;
    address: string;
    country: string;
    companyId: string;
    phone: string;
    email?: string;
    nationalID: string;
    createdAt?: Date;
    updatedAt?: Date;
}