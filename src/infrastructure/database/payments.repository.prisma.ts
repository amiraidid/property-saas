import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { User } from "../../modules/users/users.entity";
import { InvoiceStatus } from "../../modules/invoice/invoice.enum";
import { InvoiceService } from "../../modules/invoice/invoice.service";
import { IPaymentsRepository } from "../../modules/payments/payments.repository";
import { Payment } from "../../modules/payments/payments.entity";
import { LeaseStatus } from "../../modules/leases/leases.enum";
import { PaymentStatus } from "../../modules/payments/payments.enum";

import { ForbiddenError } from "../../common/errors/ForbiddenError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { BadRequestError } from "../../common/errors/BadRequestError";

@Injectable()
export class PaymentsRepositoryPrisma implements IPaymentsRepository {
    constructor(
        private readonly prisma: PrismaService,
        private readonly invoiceService: InvoiceService,
    ) { }

    async create(payment: Payment, current: User): Promise<Payment> {

        const [invoice, tenant, lease] = await this.prisma.$transaction([
            this.prisma.invoice.findUnique({
                where: { id: payment.invoiceId, companyId: current.companyId },
                include: { items: true, invoiceFiles: true }
            }),

            this.prisma.tenant.findUnique({
                where: { id: payment.tenantId, companyId: current.companyId },
                include: { invoices: true, payments: { include: { paidMonths: true } }, }
            }),

            this.prisma.lease.findUnique({
                where: { id: payment.leaseId, companyId: current.companyId },
                include: { unit: true, tenant: true }
            })
        ]);

        if (!invoice || !invoice.id) throw new NotFoundError('Invoice Not Found');
        if (!tenant || !tenant.id) throw new NotFoundError('tenant Not Found');
        if (!lease || !lease.id) throw new NotFoundError('lease Not Found');

        if (invoice.status === InvoiceStatus.PAID) throw new BadRequestError('Invoice is already paid');
        if (lease.status === LeaseStatus.PENDING || lease.status == LeaseStatus.DRAFT) {
            throw new BadRequestError('This Lease haven\'t Started Yet, or still waiting to be approved')
        }
  
        const createdPayment = await this.prisma.$transaction(async(tx) => {
            const partialInvoices: any[] = [];
            // unpaid invoices for this tenant
            const unpaidInvoices = tenant.invoices.filter(inv => inv.status !== InvoiceStatus.PAID);
            for (const unpaidInvoice of unpaidInvoices) {
                if (unpaidInvoice.status == InvoiceStatus.PARTIAL) {
                    
                }
            }
            
        });
        
        return createdPayment as unknown as Payment;
    }

    async createBulk(payments: Payment[], current: User): Promise<{ message: string; }> {
        for (const payment of payments) {
            await this.create(payment, current)
        }

        return { message: 'inserted number of payments' }
    }

    async findOne(id: string, current: User): Promise<Payment> {
        const payment = await this.prisma.payment.findUnique({
            where: { id, companyId: current.companyId }
        });

        if (!payment) {
            throw new NotFoundError('Payment not Found')
        }

        return payment as unknown as Payment;
    }

    async findAll(page: string, limit: string, current: User):
        Promise<{ data: Payment[]; total: number; page: number; limit: number; }> {

        const p = parseInt(page) || 1;
        const l = parseInt(limit) || 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.payment.findMany({
                where: { companyId: current.companyId }
            }),
            this.prisma.payment.count({
                where: { companyId: current.companyId }
            })
        ]);

        if (data.length === 0) {
            throw new NotFoundError('Not found any payments');
        }

        return {
            data: data.map(d => ({
                ...d,
                amount: d.amount.toNumber(),
                status: d.status as PaymentStatus
            })),
            total,
            page: p,
            limit: l
        }
    }

    async update(id: string, payment: Payment, current: User): Promise<Payment> {
        const py = await this.prisma.payment.findUnique({
            where: { id }
        });

        if (!py || !py.id) {
            throw new NotFoundError('Payment not Found')
        }
        if (py.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        const updatedPayment = await this.prisma.payment.update({
            where: { id: py.id },
            data: {
                ...payment
            }
        });

        if (!updatedPayment) {
            throw new BadRequestError('Failed to update this payment')
        }

        return updatedPayment as unknown as Payment;
    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        const payment = await this.prisma.payment.findUnique({
            where: { id, companyId: current.companyId },
            include: { invoice: true, transaction: { include: { entries: true } } }
        });

        if (!payment || !payment.id) {
            throw new NotFoundError(`Payment with this ID=${id} is not Found`);
        }



        const deletedPayment = await this.prisma.$transaction(async (tx) => {
            // 1. remove the entries
            const removeEntries = await tx.entry.deleteMany({
                where: { transactionId: payment.transactionId }
            });
            if (!removeEntries) throw new BadRequestError('failed to remove entries');
            // 2. remove the transaction
            const removeTransaction = await tx.transaction.delete({
                where: { id: payment.transactionId }
            });
            if (!removeTransaction) throw new BadRequestError('failed to remove transaction');

            // 3. change the invoice status
            const updateInvoice = await tx.invoice.update({
                where: { id: payment.invoiceId },
                data: {
                    status: InvoiceStatus.DRAFT
                }
            });
            if (!updateInvoice) throw new BadRequestError('failed to update the invoice\'s status');

            return tx.payment.delete({
                where: { id: payment.id }
            })

        })

        if (!deletedPayment) {
            throw new BadRequestError('Failed to remove this payment')
        }

        return { message: 'successfully deleted' }
    }

    private async findUnpaidMonths(lease, tenant) {
        const start = lease.startDate;
        const now = new Date();

        const payments = tenant.payments || []

        // 1. Create a Set of "Year-Month" strings from existing payments for easy comparison
        const paidKeys = new Set(payments.map(p => {
            const d = new Date(p.paidMonth);
            return `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
        }));

        const unpaidMonths: any[] = [];

        // 2. Initialize cursor based on the start date
        let cursor = new Date(start);
        // Optional: Normalize to the 1st of the month if you want consistent "due dates"
        cursor.setUTCDate(1);

        while (cursor <= now) {
            const year = cursor.getUTCFullYear();
            const month = cursor.getUTCMonth();
            const key = `${year}-${month}`;

            // 3. If this month isn't in our paid list, push the full Date object/string
            if (!paidKeys.has(key)) {
                // We push a NEW date object so they don't all point to the same reference
                unpaidMonths.push(new Date(cursor).toISOString());
            }

            // 4. Increment the month
            cursor.setUTCMonth(cursor.getUTCMonth() + 1);
        }

        return unpaidMonths
    }

    private async paymentAccounts(tx, payment, current) {
        const paymentMethod = await tx.paymentMethod.findUnique({
            where: { id: payment.paymentMethodId }
        });
        if (!paymentMethod || !paymentMethod.id) throw new NotFoundError('Payment Method not Found');
        const accounts = await tx.account.findMany({ where: { companyId: current.companyId } });
        if (!accounts || accounts.length == 0) throw new NotFoundError('Accounts not Found');

        const paymentMethodAccount = accounts.find(acc => acc.id == paymentMethod.accountId);
        if (!paymentMethodAccount) throw new NotFoundError('Payment Method Account not Found');

        const rentalAccount = accounts.find(acc => acc.code == '2200');
        if (!rentalAccount) throw new NotFoundError('Rental Account not Found');

        const propertyManagementAccount = accounts.find(acc => acc.code == '2100');
        if (!propertyManagementAccount) throw new NotFoundError('Property Management Account not Found');

        const payableAccount = accounts.find(acc => acc.code == '2100');
        if (!payableAccount) throw new NotFoundError('Property Management Account not Found');

        return { paymentMethodAccount, rentalAccount, propertyManagementAccount, payableAccount }
    }
}