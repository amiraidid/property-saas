import { Injectable } from "@nestjs/common";
import { IPaymentMethodRepository } from "../../modules/payment-method/payment-method.repository";
import { PrismaService } from "../../prisma/prisma.service";
import { PaymentMethod } from "../../modules/payment-method/payment-method.entity";
import { User } from "../../modules/users/users.entity";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { ForbiddenError } from "../../common/errors/ForbiddenError";
import { NotFoundError } from "../../common/errors/NotFoundError";

@Injectable()
export class PaymentMethodRepositoryPrisma implements IPaymentMethodRepository {
    constructor(private readonly prisma: PrismaService) { }

    async create(paymentMethod: PaymentMethod, current: User): Promise<PaymentMethod> {
        const createdPaymentMethod = await this.prisma.$transaction(async (tx) => {
            if (!current.companyId) {
                throw new ForbiddenError('Forbidden Resource')
            }
            const account = await tx.account.findUnique({ 
                where: { id: paymentMethod.accountId },
            });
            
            if (!account || !account.id) {
                throw new NotFoundError('account not found');
            }

            if (account.companyId !== current.companyId || paymentMethod.companyId !== current.companyId) {
                throw new ForbiddenError('Forbidden Resource');
            }

            const data = await tx.paymentMethod.findUnique({
                where: {
                    accountNumber_companyId: {
                        accountNumber: paymentMethod.accountNumber,
                        companyId: paymentMethod.companyId
                    }
                }
            });

            if (data) throw new BadRequestError('Payment Method already exist');

            return tx.paymentMethod.create({
                data: {
                    ...paymentMethod,
                    isActive: true,
                }
            });
        });

        return createdPaymentMethod as PaymentMethod;
    }

    async createBulk(paymentMethod: PaymentMethod[], current: User): Promise<{ message: string; }> {
        if (!current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        const accountIds = [...new Set(paymentMethod.map(pm => pm.accountId))];
        const ownedAccounts = await this.prisma.account.findMany({
            where: {
                id: { in: accountIds },
                companyId: current.companyId,
            },
            select: { id: true }
        });

        if (ownedAccounts.length !== accountIds.length) {
            throw new ForbiddenError('One or more payment method accounts are invalid for this company');
        }

        await this.prisma.paymentMethod.createMany({
            data: paymentMethod.map(pm => ({
                ...pm,
                isActive: true,
            }))
        });

        return { message: "successfully inserted multiple payment methods" }
    }

    async findOne(id: string, current: User): Promise<PaymentMethod> {
        
        const paymentMethod = await this.prisma.paymentMethod.findUnique({
            where: { id },
        });
        if (paymentMethod?.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        if (!paymentMethod || !paymentMethod.id) {
            throw new NotFoundError('payment method not found');
        }

        return paymentMethod as PaymentMethod;
    }

    async findAll(page: string, limit: string, current: User): Promise<{ data: PaymentMethod[]; total: number; page: number; limit: number; }> {
        const p = parseInt(page) || 1;
        const l = parseInt(limit) || 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.paymentMethod.findMany({
                where: { companyId: current.companyId }
            }),

            this.prisma.paymentMethod.count({
                where: { companyId: current.companyId }
            }),
        ]);

        return {
            data: data.map(d => ({
                ...d,
                description: d.description ?? ""
            })),
            total,
            page: p,
            limit: l
        }
    }

    async update(id: string, paymentMethod: PaymentMethod, current: User): Promise<PaymentMethod> {
        const pm = await this.prisma.paymentMethod.findUnique({
            where: { id, companyId: current.companyId }
        });

        if (!pm || !pm.id) {
            throw new NotFoundError('payment method not found');
        }

        const updatedPaymentMethod = await this.prisma.paymentMethod.update({
            where: { id: pm.id },
            data: {
                ...paymentMethod,
                isActive: paymentMethod.isActive as boolean,
            }
        });

        return updatedPaymentMethod as PaymentMethod;
    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        const pm = await this.prisma.paymentMethod.findUnique({
            where: { id, companyId: current.companyId }
        });

        if (!pm || !pm.id) {
            throw new NotFoundError('payment method not found');
        }

        await this.prisma.paymentMethod.delete({
            where: { id: pm.id }
        });

        return { message: "successfully deleted" }
    }
}