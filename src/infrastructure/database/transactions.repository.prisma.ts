import { Injectable } from "@nestjs/common";
import { ITransactionRepository } from "../../modules/transactions/transaction.repository";
import { PrismaService } from "../../prisma/prisma.service";
import { Transaction } from "../../modules/transactions/transaction.entity";
import { User } from "../../modules/users/users.entity";
import { ForbiddenError } from "../../common/errors/ForbiddenError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { AccountType } from "../../modules/accounts/accounts.enum";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { EntryType } from "../../modules/transactions/transaction.enum";

@Injectable()
export class TransactionRepositoryPrisma implements ITransactionRepository {
    constructor(private readonly prisma: PrismaService) { }


    async createTransaction(transaction: Transaction, current: User): Promise<Transaction> {
        const entries = transaction.entries;
        // Double-entry validation
        const debits = entries.filter((e) => e.type === EntryType.DEBIT);
        const credits = entries.filter((e) => e.type === EntryType.CREDIT);
        const totalDebits = debits.reduce((sum, e) => sum + Number(e.amount), 0);
        const totalCredits = credits.reduce((sum, e) => sum + Number(e.amount), 0);
        if (debits.length === 0 || credits.length === 0) {
            throw new Error(
                'A transaction must have at least one debit and one credit entry.',
            );
        }
        if (totalDebits !== totalCredits) {
            throw new Error('Total debits must equal total credits.');
        }

        const createdTransaction = await this.prisma.$transaction(async (tx) => {
            const accountsId = [...new Set(entries.map(e => e.accountId))]
            const accounts = await tx.account.findMany({
                where: { id: { in: accountsId } }
            });

            const accountMap = new Map(
                accounts.map(a => [a.id, a])
            );


            for (const entry of entries) {
                const account = accountMap.get(entry.accountId);

                if (!account || !account.id) throw new NotFoundError('account is not found');
                if (account?.companyId !== current.companyId) throw new ForbiddenError('Forbidden Resource');
                const withdrawalAmount = Number(entry.amount);
                const accountBalance = Number(account.balance);
                const isDecreasingEntry =
                    ((account.type === AccountType.ASSET || account.type === AccountType.EXPENSE) && entry.type === EntryType.CREDIT) ||
                    ((account.type === AccountType.LIABILITY || account.type === AccountType.EQUITY || account.type === AccountType.INCOME) && entry.type === EntryType.DEBIT);

                if (isDecreasingEntry && accountBalance < withdrawalAmount) {
                    throw new BadRequestError('not sufficient amount available');
                }
            }

            const entriesArr = entries.map((entry) => ({
                accountId: entry.accountId,
                debit: entry.debit,
                credit: entry.credit
            }));

            const createTransaction = await tx.transaction.create({
                data: {
                    companyId: current.companyId,
                    description: transaction.description ?? '',
                    reference: transaction.reference ?? '',
                    date: transaction.date,
                    entries: {
                        createMany: {
                            data: entriesArr,
                        }
                    }
                },
                include: { entries: true }
            });

            for (const entry of entries) {
                const account = accountMap.get(entry.accountId)
                if (!account || !account.id) throw new NotFoundError('account is not found');

                let newBalance = Number(account.balance);
                if ((account.type === AccountType.ASSET || account.type === AccountType.EXPENSE) && entry.type === EntryType.DEBIT) {
                    newBalance += Number(entry.amount);
                } else if ((account.type == AccountType.ASSET || account.type === AccountType.EXPENSE) && entry.type == EntryType.CREDIT) {
                    newBalance -= Number(entry.amount);
                } else if ((account.type === AccountType.LIABILITY || account.type === AccountType.EQUITY || account.type === AccountType.INCOME) && entry.type == EntryType.CREDIT) {
                    newBalance += Number(entry.amount);
                } else if ((account.type === AccountType.LIABILITY || account.type === AccountType.EQUITY || account.type === AccountType.INCOME) && entry.type == EntryType.DEBIT) {
                    newBalance -= Number(entry.amount);
                }
                await tx.account.update({
                    where: { id: account.id },
                    data: { balance: newBalance }
                });
            }

            return createTransaction

        });

        return createdTransaction as unknown as Transaction;
    }

    async findTransaction(id: string, current: User): Promise<Transaction> {
        const transaction = await this.prisma.transaction.findUnique({
            where: { id },
            include: { entries: true }
        });
        if (!transaction || !transaction.id) {
            throw new NotFoundError('transaction not found');
        }

        if (transaction.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        return transaction as unknown as Transaction;
    }

    async fetchTransactions(page: number, limit: number, current: User): Promise<{ data: Transaction[]; total: number; page: number; limit: number; }> {
        const [data, total] = await this.prisma.$transaction([
            this.prisma.transaction.findMany({
                where: { companyId: current.companyId },
                include: { entries: true }
            }),
            this.prisma.transaction.count({
                where: { companyId: current.companyId }
            })
        ]);

        if (data.length === 0) {
            throw new NotFoundError('transactions are not found')
        }

        return {
            data: data.map(t => ({ ...t, description: t.description ?? undefined })) as unknown as Transaction[],
            total,
            page: page || 1,
            limit: limit || 10
        }

    }

    async updateTransaction(id: string, transaction: Transaction, current: User): Promise<Transaction> {
        if (current.companyId !== transaction.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        const ts = await this.findTransaction(id, current);
        const updatedTransaction = await this.prisma.transaction.update({
            where: { id: ts.id },
            data: {
                companyId: transaction.companyId,
                date: transaction.date,
                description: transaction.description,
                entries: {
                    deleteMany: {},
                    createMany: {
                        data: transaction.entries.map((e) => ({
                            credit: e.credit,
                            debit: e.debit,
                            accountId: e.accountId
                        }))
                    }
                }
            },
            include: { entries: true }
        });

        if (!updatedTransaction) {
            throw new BadRequestError('Failed to update this transaction')
        }

        return updatedTransaction as unknown as Transaction;
    }

    async removeTransaction(id: string, current: User): Promise<{ message: string; }> {
        const ts = await this.findTransaction(id, current);
        await this.prisma.transaction.delete({
            where: { id: ts.id }
        });

        return { message: 'successfully removed transaction' }
    }
}