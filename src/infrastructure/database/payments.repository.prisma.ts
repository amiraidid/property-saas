import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { User } from "../../modules/users/users.entity";
import { InvoiceStatus, InvoiceType } from "../../modules/invoice/invoice.enum";
import { InvoiceService } from "../../modules/invoice/invoice.service";
import { IPaymentsRepository } from "../../modules/payments/payments.repository";
import { Payment } from "../../modules/payments/payments.entity";
import { LeaseStatus } from "../../modules/leases/leases.enum";
import { PaymentStatus } from "../../modules/payments/payments.enum";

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
                include: { invoices: true, payments: true }
            }),

            this.prisma.lease.findUnique({
                where: { id: payment.leaseId, companyId: current.companyId },
                include: { unit: true, tenant: true }
            })
        ]);

        if (!invoice || !invoice.id) throw new NotFoundException('Invoice Not Found');
        if (!tenant || !tenant.id) throw new NotFoundException('tenant Not Found');
        if (!lease || !lease.id) throw new NotFoundException('lease Not Found');
        if (invoice.status === InvoiceStatus.PAID) throw new BadRequestException('Invoice is already paid');
        if (lease.status === (LeaseStatus.PENDING || LeaseStatus.DRAFT)) {
            throw new BadRequestException('This Lease is not Started Yet')
        }

        // check if the dueDate's date is a paid date
        const payingMonth = new Date(invoice.dueDate);
        for (const py of tenant.payments) {
            if (py.paidMonth.getMonth() == payingMonth.getMonth()
                || py.paidMonth.getMonth() == payment.paidMonth.getMonth()) {
                throw new BadRequestException('This Month which is Invoice\'s due date is paid')
            }
        }

        // find if the tenant has unpaid months,
        // if these unpaid months exist and then start paying from first month which is unpaid.
        const unpaidMonths = await this.findUnpaidMonths(lease, tenant);
        // make paid month to that month
        if (payment.amount == lease.unit.rentAmount.toNumber() || payment.amount < lease.unit.rentAmount.toNumber()) {
            payment.paidMonth = unpaidMonths[0]
        } else if (payment.amount > lease.unit.rentAmount.toNumber()) {
            // if the paying amount is larger than the actual rent of the month, 
            // then pass remaining amount into next unpaid month.
            
        }
        


        const createdPayment = await this.prisma.$transaction(async (tx) => {
            const { paymentMethodAccount, propertyManagementAccount, payableAccount, rentalAccount } = 
            await this.paymentAccounts(tx, payment, current)
            // create transaction
            const wq = Number(payment.amount) * Number(lease.unit.commission || 10);
            const unitCommission = wq / 100;
            const payableToOwners = payment.amount - unitCommission;

            const transaction = await tx.transaction.create({
                data: {
                    companyId: current.companyId,
                    date: new Date(),
                    description: 'Rental transaction payment',
                    entries: {
                        createMany: {
                            data: [
                                {
                                    accountId: paymentMethodAccount.id,
                                    debit: payment.amount,
                                    credit: 0,
                                },
                                {
                                    accountId: rentalAccount.id,
                                    debit: 0,
                                    credit: payment.amount,
                                },
                                {
                                    accountId: propertyManagementAccount.id,
                                    debit: unitCommission,
                                    credit: 0,
                                },
                                {
                                    accountId: payableAccount.id,
                                    debit: 0,
                                    credit: payableToOwners,
                                },
                            ]
                        }
                    }
                }
            });
            if (!transaction) {
                throw new BadRequestException('failed to create a transaction')
            }
            // create new Payment
            const py = await tx.payment.create({
                data: {
                    amount: payment.amount,
                    dueDate: payment.dueDate,
                    paidDate: payment.paidDate || new Date(),
                    paidMonth: payment.paidMonth,
                    receiptNumber: payment.receiptNumber,
                    companyId: payment.companyId,
                    leaseId: payment.leaseId,
                    tenantId: payment.tenantId,
                    paymentMethodId: payment.paymentMethodId,
                    invoiceId: payment.invoiceId,
                    status: payment.status,
                    transactionId: transaction.id,
                },
                include: { transaction: true }
            });

            // invoice status updated
            await tx.invoice.update({
                where: { id: invoice.id },
                data: { status: InvoiceStatus.PAID }
            });

            return py;
        });


        // generate a new pdf invoice, 
        // You dont need to create a new invoice rather we will create a new invoiceFile 


        // return {} as unknown as Payment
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
            where: { id }
        });

        if (!payment) {
            throw new NotFoundException('Payment not Found')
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
            throw new NotFoundException('Payment not Found')
        }
        if (py.companyId !== current.companyId) {
            throw new ForbiddenException('Forbidden Resource')
        }

        const updatedPayment = await this.prisma.payment.update({
            where: { id: py.id },
            data: {
                ...payment
            }
        });

        if (!updatedPayment) {
            throw new BadRequestException('Failed to update this payment')
        }

        return updatedPayment as unknown as Payment;
    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        const deletedPayment = await this.prisma.$transaction(async (tx) => {
            const payment = await tx.payment.findUnique({
                where: { id }
            });
            if (!payment || !payment.id) {
                throw new NotFoundException(`Payment with this ID=${id} is not Found`);
            }

            // check if this payment has any transactions
            const deletedTransaction = await tx.transaction.delete({
                where: { id: payment.transactionId }
            });
            if (!deletedTransaction) {
                throw new BadRequestException('Failed to transactions associated with this payment')
            }

            return tx.payment.delete({
                where: { id: payment.id }
            });
        })

        if (!deletedPayment) {
            throw new BadRequestException('Failed to remove this payment')
        }

        return { message: '' }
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
        if (!paymentMethod || !paymentMethod.id) throw new NotFoundException('Payment Method not Found');
        const accounts = await tx.account.findMany({ where: { companyId: current.companyId } });
        if (!accounts || accounts.length == 0) throw new NotFoundException('Accounts not Found');

        const paymentMethodAccount = accounts.find(acc => acc.id == paymentMethod.accountId);
        if (!paymentMethodAccount) throw new NotFoundException('Payment Method Account not Found');

        const rentalAccount = accounts.find(acc => acc.code == '2200');
        if (!rentalAccount) throw new NotFoundException('Rental Account not Found');

        const propertyManagementAccount = accounts.find(acc => acc.code == '2100');
        if (!propertyManagementAccount) throw new NotFoundException('Property Management Account not Found');

        const payableAccount = accounts.find(acc => acc.code == '2100');
        if (!payableAccount) throw new NotFoundException('Property Management Account not Found');

        return { paymentMethodAccount, rentalAccount, propertyManagementAccount, payableAccount }
    }
}