export interface Landlord {
    id?: string;
    firstName: string;
    middleName: string;
    lastName: string;
    phone: string;
    email: string;
    city: string;
    address: string;
    country: string;
    nationalID: string;
    companyId: string;
    createdAt?: Date;
    updatedAt?: Date;
}