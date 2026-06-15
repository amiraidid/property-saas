import { User } from "../users/users.entity"
import { Transaction } from "./transaction.entity"

export interface ITransactionRepository {
    createTransaction(transaction: Transaction, current: User): Promise<Transaction>;
    findTransaction(id: string, current: User): Promise<Transaction>;
    fetchTransactions(page: number, limit: number, current: User): Promise<{data: Transaction[], total: number, page: number, limit: number}>;
    updateTransaction(id: string, transaction: Transaction, current: User): Promise<Transaction>;
    removeTransaction(id: string, current: User): Promise<{ message: string }>;
}

export const TRANSACTION_REPO = Symbol('TRANSACTION_REPO')