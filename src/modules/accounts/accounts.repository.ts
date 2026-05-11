import { User } from "../users/users.entity"
import { Account } from "./accounts.entity"

export interface IAccountsRepository {
    create(account: Account, current: User): Promise<Account>
    createBulk(accounts: Account[], current: User): Promise<{ message: string }>
    findOne(id: string, current: User): Promise<Account>
    findAll(page: string, limit: string, current: User): Promise<{ data: Account[], total: number, page: number, limit: number}>
    update(id: string, account: Account, current: User): Promise<Account>
    remove(id: string, current: User): Promise<{ message: string }>
}

export const IACCOUNTS_REPO = Symbol('IACCOUNTS_REPO')