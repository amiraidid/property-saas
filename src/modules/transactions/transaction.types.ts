import { EntryType } from "./transaction.enum";

export type TransactionEntryType =  {
    debit: string;
    credit: string;
    accountId: string;
    amount: number;
    type: EntryType;
}