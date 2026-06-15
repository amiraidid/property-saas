import { TransactionEntryType } from "./transaction.types";

export interface Transaction {
    id?: string;
    reference?: string;
    description?: string;
    date: Date;
    companyId: string;
    entries: TransactionEntryType[];
    createdAt?: Date;
    updatedAt?: Date;
}