import { AccountType } from "./accounts.enum";

export interface Account {
    id?: string;
    name: string;
    code: string;
    type: AccountType;
    companyId: string;
    createdAt?: Date
    updatedAt?: Date
}