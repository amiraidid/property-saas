export interface PaymentMethod {
    id?: string;
    name: string;
    accountNumber: string;
    accountId: string;
    description: string;
    isActive: Boolean;
    companyId: string;
    createdAt?: Date;
    updatedAt?: Date;
}
