import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { IAccountsRepository } from "../../modules/accounts/accounts.repository";
import { PrismaService } from "../../prisma/prisma.service";
import { Account } from "../../modules/accounts/accounts.entity";
import { User } from "../../modules/users/users.entity";

@Injectable()
export class AccountsRepositoryPrisma implements IAccountsRepository {
    constructor(private readonly prisma: PrismaService) { }

    async create(account: Account, current: User): Promise<Account> {
        const createdAccount = await this.prisma.$transaction(async (tx) => {
            const cc = await tx.account.findUnique({
                where: { code_companyId: { code: account.code, companyId: current.companyId } }
            });
            if (cc) {
                throw new BadRequestException('account with that code is already exist')
            }

            return tx.account.create({
                data: {
                    ...account,
                    type: account.type as any
                }
            });
        })

        return createdAccount as Account;
    }

    async createBulk(accounts: Account[], current: User): Promise<{ message: string; }> {
        if (!current.companyId) {
            throw new ForbiddenException('Forbidden Resource')
        }

        await this.prisma.account.createMany({
            data: accounts.map((account) => ({
                ...account,
                type: account.type as any
            }))
        });

        return { message: 'successfully inserted' }
    }

    async findOne(id: string, current: User): Promise<Account> {
        const account = await this.prisma.account.findUnique({
            where: { id, companyId: current.companyId }
        });

        return account as Account;
    }

    async findAll(page: string, limit: string, current: User): Promise<{ data: Account[]; total: number; page: number; limit: number; }> {
        const p = parseInt(page) | 1;
        const l = parseInt(limit) | 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.account.findMany({
                where: { companyId: current.companyId }
            }),

            this.prisma.account.count({
                where: { companyId: current.companyId }
            })
        ]);

        return {
            data: data.map((d) => ({
                ...d,
                type: d.type as any,
            })),
            total,
            page: p,
            limit: l
        }
    }

    async update(id: string, account: Account, current: User): Promise<Account> {
        const cc = await this.prisma.account.findUnique({
            where: { id }
        });

        if(cc?.companyId !== current.companyId) {
            throw new ForbiddenException('Forbidden Resource')
        }

        const updatedAccount = await this.prisma.account.update({
            where: { id: cc.id },
            data: {
                ...account,
                type: account.type as any
            }
        });

        return updatedAccount as Account;

    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        const account = await this.prisma.account.findUnique({
            where: { id }
        });

        if(account?.companyId !== current.companyId) {
            throw new ForbiddenException('Forbidden Resource')
        }

        await this.prisma.account.delete({
            where: { id: account.id }
        });

        return { message: 'Successfully Deleted' }
    }


}