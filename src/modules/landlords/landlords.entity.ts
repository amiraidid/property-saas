export interface Landlord {
    id?: string;
    firstName: string;
    middleName: string;
    lastName: string;
    phone: string;
    email: string;
    city: string;
    address: string;
    nationality: string;
    nationalID: string;
    profit: number;
    companyId: string;
    createdAt?: Date;
    updatedAt?: Date;
}