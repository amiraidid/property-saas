import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { User } from "../../modules/users/users.entity";
import { InvoiceStatus } from "../../modules/invoice/invoice.enum";
import { IPaymentsRepository } from "../../modules/payments/payments.repository";
import { Payment } from "../../modules/payments/payments.entity";
import { LeaseStatus } from "../../modules/leases/leases.enum";
import { PaymentStatus } from "../../modules/payments/payments.enum";
import { ForbiddenError } from "../../common/errors/ForbiddenError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { CloudinaryService } from "../services/cloudinary/cloudinary.service";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { PdfJobData } from "../../modules/payments/payment.interface";
import { InternalServerError } from "../../common/errors/InternalServerError";
import { AppError } from "../../common/errors/AppError";
import { File } from "buffer";

@Injectable()
export class PaymentsRepositoryPrisma implements IPaymentsRepository {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService,
        @InjectQueue('receipt') private queue: Queue
    ) { }

    async create(payment: Payment, current: User): Promise<Payment> {
        const createdPayment = await this.prisma.$transaction(async (tx) => {
            await tx.$executeRaw`
                SELECT id
                FROM "Invoice"
                WHERE id = ${payment.invoiceId}
                FOR UPDATE
            `;

            if (payment.companyId !== current.companyId) {
                throw new ForbiddenError('Forbidden Resource')
            }

            if (payment.amount <= 0) {
                throw new BadRequestError('Payment amount should be greater than zero')
            }

            const invoice = await tx.invoice.findUnique({
                where: { id_companyId: { id: payment.invoiceId, companyId: current.companyId } },
                include: {
                    items: true,
                    payments: true,
                    tenant: { include: { invoices: { include: { items: true, payments: true } }, payments: true } },
                    lease: { include: { leaseFiles: true, unit: true } }
                }
            });

            if (!invoice || !invoice.id) {
                throw new NotFoundError('invoice not found')
            }

            if (invoice.companyId !== current.companyId) {
                throw new ForbiddenError('Forbidden Resource')
            }

            if (!invoice.tenantId || !invoice.leaseId || !invoice.tenant || !invoice.lease) {
                throw new NotFoundError('Invoice does not have a valid tenant or lease');
            }

            if (invoice.lease.status === LeaseStatus.PENDING || invoice.lease.status === LeaseStatus.DRAFT) {
                throw new BadRequestError('This lease has not started yet');
            }

            if (invoice.status === InvoiceStatus.PAID) {
                throw new BadRequestError('Invoice already paid');
            }

            if (invoice.tenantId !== payment.tenantId) {
                throw new BadRequestError('Invoice does not belong to tenant');
            }

            if (invoice.leaseId !== payment.leaseId) {
                throw new BadRequestError('Invoice does not belong to lease');
            }

            const {
                paymentMethodAccount,
                propertyManagementAccount,
                payableAccount
            } = await this.paymentAccounts(tx, payment, current)

            const invoiceTotal = invoice.items.reduce((sum, item) => sum + Number(item.totalAmount), 0);
            const alreadyPaid = invoice.payments.reduce((sum, p) => sum + Number(p.amount), 0);
            const remainingAmount = Number((invoiceTotal - alreadyPaid).toFixed(2));

            if (remainingAmount <= 0) {
                throw new BadRequestError('Invoice already settled')
            }

            // Keep one payment record tied to one invoice; reject any overpayment to its outstanding balance.
            if (Number(payment.amount) > remainingAmount) {
                throw new BadRequestError(
                    `Payment exceeds invoice balance of ${remainingAmount}`
                );
            }

            const appliedAmount = Number(payment.amount);
            // const appliedAmount = Number(Math.min(Number(payment.amount), remainingAmount).toFixed(2));
            const commissionRate = Number(invoice.lease.unit.commission || 10);
            const commission = Number(((appliedAmount * commissionRate) / 100).toFixed(2));
            const ownerPayableAmount = Number((appliedAmount - commission).toFixed(2));

            const entries = [
                {
                    accountId: paymentMethodAccount.id,
                    debit: appliedAmount,
                    credit: 0
                },
                {
                    accountId: propertyManagementAccount.id,
                    debit: 0,
                    credit: commission
                },
                {
                    accountId: payableAccount.id,
                    debit: 0,
                    credit: ownerPayableAmount
                },
            ]

            const transaction = await tx.transaction.create({
                data: {
                    companyId: current.companyId,
                    reference: payment.receiptNumber,
                    description: `Payment for invoice ${invoice.id}`,
                    date: new Date(),
                    entries: {
                        createMany: {
                            data: entries
                        }
                    },
                }
            });

            // update each account's balance
            for (const entry of entries) {
                const account = await tx.account.findUnique({ where: { id: entry.accountId } });
                if (!account || !account.id) {
                    throw new NotFoundError('account not found')
                }

                const balace = Number(account.balance) + Number(entry.credit + entry.debit);

                await tx.account.update({
                    where: { code_companyId: { code: account?.code, companyId: account?.companyId } },
                    data: { balance: balace }
                });
            }

            const created = await tx.payment.create({
                data: {
                    invoiceId: invoice.id,
                    paidDate: new Date().toISOString(),
                    dueDate: payment.dueDate,
                    paymentMethodId: payment.paymentMethodId,
                    receiptNumber: payment.receiptNumber,
                    status: PaymentStatus.COMPLETED,
                    amount: appliedAmount,
                    tenantId: invoice.tenantId,
                    leaseId: invoice.leaseId,
                    companyId: invoice.companyId,
                    transactionId: transaction.id
                },
                include: { company: true, transaction: { include: { entries: true } } }
            });

            const newPaidTotal = Number((alreadyPaid + appliedAmount).toFixed(2));
            const nextStatus = newPaidTotal >= invoiceTotal ? InvoiceStatus.PAID : InvoiceStatus.PARTIAL;

            await tx.invoice.update({
                where: { id: invoice.id },
                data: { status: nextStatus }
            });
            const lease = invoice.lease
            const tenant = invoice.tenant

            return { created, invoice, lease, tenant };
        });

        // add notifications
        

        // generate payment receipt file
        const pdfData = {
            company_name: createdPayment.created.company.name,
            company_email: createdPayment.created.company.email,
            company_phone: createdPayment.created.company.phone,
            company_address: createdPayment.created.company.address || "",
            company_city: createdPayment.created.company.city || "",
            company_country: createdPayment.created.company.country || "",

            amount: createdPayment.created.amount,
            paidDate: createdPayment.created.paidDate,
            receiptNumber: createdPayment.created.receiptNumber,
            status: createdPayment.created.status,

            name: `${createdPayment.tenant.firstName} ${createdPayment.tenant.lastName}`,
            email: createdPayment.tenant.email,
            phone: createdPayment.tenant.phone,
            address: createdPayment.tenant.address,
            city: createdPayment.tenant.city,

            unitNumber: createdPayment.lease.unit.unitNumber,
            propertyId: createdPayment.lease.unit.propertyId,
            unitType: createdPayment.lease.unit.type,

            transaction_reference: createdPayment.created.transaction.reference,
            description: createdPayment.created.transaction.description,
            entries: createdPayment.created.transaction.entries
        }
        const data: PdfJobData = {
            templateName: 'payment-receipt-doc.ejs',
            fileName: `payment-${createdPayment.created.receiptNumber}-${createdPayment.created.paidDate.getFullYear()}`
                .toLowerCase()
                .replace(/[^a-z0-9-_]+/g, '-')
                .replace(/-+/g, '-')
                .replace(/^-|-$/g, ''),
            paymentId: createdPayment.created.id,
            pdfData,
        }
        await this.queue.add('payment-receipt', data)
        return createdPayment.created as unknown as Payment;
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
        try {
            const payment = await this.prisma.payment.findUnique({
                where: { id },
                include: { invoice: true, receipt_files: true, transaction: { include: { entries: true } } }
            });

            if (!payment || !payment.id) {
                throw new NotFoundError(`Payment with this ID=${id} is not Found`);
            }

            if (payment.companyId !== current.companyId) {
                throw new ForbiddenError("Forbidden Resource")
            }

            await this.prisma.$transaction(async (tx) => {
                // 1. remove the entries
                const entries = await tx.entry.findMany({
                    where: { transactionId: payment.transactionId }
                });

                if (entries.length > 0) {
                    // update each account's balance
                    for (const entry of entries) {
                        const account = await tx.account.findUnique({ where: { id: entry.accountId } });
                        if (!account || !account.id) {
                            throw new NotFoundError('account not found')
                        }
                        const result = Number(entry.credit) - Number(entry.debit);
                        const balance = Number(account.balance) - Math.abs(result)

                        await tx.account.update({
                            where: { code_companyId: { code: account?.code, companyId: account?.companyId } },
                            data: { balance: balance }
                        });
                    }
                }

                const removeEntries = await tx.entry.deleteMany({
                    where: { transactionId: payment.transactionId }
                });
                if (!removeEntries) throw new BadRequestError('failed to remove entries');

                // 2. change the invoice status
                const invoice = await tx.invoice.findUnique({
                    where: { id: payment.invoiceId },
                    include: { payments: true }
                });
                if (!invoice || !invoice.id) {
                    throw new BadRequestError('invoice not found');
                }

                const remainingPayments = invoice.payments.filter((p) => p.id !== payment.id);

                if (remainingPayments.length === 0) {
                    await tx.invoice.update({
                        where: { id: invoice.id },
                        data: {
                            status: InvoiceStatus.DRAFT
                        }
                    });
                } else {
                    await tx.invoice.update({
                        where: { id: invoice.id },
                        data: {
                            status: InvoiceStatus.PARTIAL
                        }
                    })
                }


                const files = await tx.paymentReceipt.findMany({ where: { paymentId: payment.id } })
                for (const file of files) {
                    this.cloudinaryService.deleteFile(file.filePublicId);
                }
                // 4. delete payment receipts
                await tx.paymentReceipt.deleteMany({
                    where: { paymentId: payment.id }
                });

                // 5. delete payment before transaction to avoid onDelete cascade race
                const removePayment = await tx.payment.delete({
                    where: { id: payment.id }
                })

                // 6. remove the transaction
                const removeTransaction = await tx.transaction.delete({
                    where: { id: payment.transactionId }
                });
                if (!removeTransaction) throw new BadRequestError('failed to remove transaction');

                return removePayment;

            })

            return { message: 'successfully deleted' }
        } catch (error: any) {
            if (error instanceof AppError) {
                throw error;
            }
            throw new InternalServerError(error.message)
        }
    }

    async generatePaymentReceiptFile(paymentId: string, current: User): Promise<Payment> {
        const payment = await this.prisma.payment.findUnique({
            where: { id: paymentId },
            include: {
                company: true,
                transaction: { include: { entries: true } },
                invoice: true, tenant: true,
                lease: { include: { unit: true } }
            }
        });
        if (!payment || !payment.id) {
            throw new NotFoundError('payment not found');
        }

        if (payment.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        const pdfData = {
            company_name: payment.company.name,
            company_email: payment.company.email,
            company_phone: payment.company.phone,
            company_address: payment.company.address || "",
            company_city: payment.company.city || "",
            company_country: payment.company.country || "",

            amount: payment.amount,
            paidDate: payment.paidDate,
            receiptNumber: payment.receiptNumber,
            status: payment.status,

            name: `${payment.tenant.firstName} ${payment.tenant.lastName}`,
            email: payment.tenant.email,
            phone: payment.tenant.phone,
            address: payment.tenant.address,
            city: payment.tenant.city,

            unitNumber: payment.lease.unit.unitNumber,
            propertyId: payment.lease.unit.propertyId,
            unitType: payment.lease.unit.type,

            transaction_reference: payment.transaction.reference,
            description: payment.transaction.description,
            entries: payment.transaction.entries
        }
        const data: PdfJobData = {
            templateName: 'payment-receipt-doc.ejs',
            fileName: `payment-${payment.receiptNumber}-${payment.paidDate.getFullYear()}`
                .toLowerCase()
                .replace(/[^a-z0-9-_]+/g, '-')
                .replace(/-+/g, '-')
                .replace(/^-|-$/g, ''),
            paymentId: payment.id,
            pdfData,
        }
        await this.queue.add('payment-receipt', data)

        return payment as unknown as Payment;
    }

    async uploadSignedPaymentReceiptFile(paymentId: string, file: Express.Multer.File, current: User): Promise<Payment> {
        const payment = await this.prisma.payment.findUnique({
            where: { id: paymentId },
            include: {
                company: true,
                transaction: { include: { entries: true } },
                invoice: true, tenant: true,
                lease: { include: { unit: true } }
            }
        });
        if (!payment || !payment.id) {
            throw new NotFoundError('payment not found');
        }

        if (payment.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        const uploadedFile = await this.cloudinaryService.uploadFile(file)
        if (!uploadedFile) {
            throw new BadRequestError('Failed to upload file')
        }

        const payment_receipt = await this.prisma.paymentReceipt.create({
            data: {
                paymentId: payment.id,
                filePublicId: uploadedFile.public_id,
                Url: uploadedFile.secure_url,
                version: uploadedFile.version
            }
        });

        if (!payment_receipt) {
            throw new BadRequestError(`Failed to create a receipt for this ${payment.receiptNumber}`);
        }

        return payment as unknown as Payment;

    }
    async removePaymentReceiptFile(receiptId: string, current: User): Promise<{ message: string }> { 
        await this.prisma.$transaction(async(tx) => {
            const receipt = await tx.paymentReceipt.findUnique({
                where: { id: receiptId },
                include: { payment: true }
            });
            
            if (!receipt || !receipt.id) {
                throw new NotFoundError('Payment receipt not found')
            }
    
            if (receipt.payment.companyId !== current.companyId) {
                throw new ForbiddenError('Forbidden Resource');
            }
    
            const removeFile = this.cloudinaryService.deleteFile(receipt.filePublicId);
            if (!removeFile) {
                throw new BadRequestError('Failed to remove file');
            }

            await tx.paymentReceipt.delete({
                where: { id: receipt.id }
            });
        });
        return { message:  "Successfully removed the file" }
    }

    private async paymentAccounts(tx: any, payment: any, current: any) {
        const paymentMethod = await tx.paymentMethod.findUnique({
            where: { id: payment.paymentMethodId },
            include: { account: true }
        });
        if (!paymentMethod || !paymentMethod.id) throw new NotFoundError('Payment Method not Found');
        if (paymentMethod.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource');
        }
        const accounts = await tx.account.findMany({ where: { companyId: current.companyId } });
        if (!accounts || accounts.length == 0) throw new NotFoundError('Accounts not Found');

        const paymentMethodAccount = accounts.find(acc => acc.id == paymentMethod.accountId);
        if (!paymentMethodAccount) throw new NotFoundError('Payment Method Account not Found');

        const rentalAccount = accounts.find(acc => acc.code == '2200');
        if (!rentalAccount) throw new NotFoundError('Rental Account not Found');

        const propertyManagementAccount = accounts.find(acc => acc.code == '2100');
        if (!propertyManagementAccount) throw new NotFoundError('Property Management Account not Found');

        const payableAccount = accounts.find(acc => acc.code == '3200');
        if (!payableAccount) throw new NotFoundError('Owner Payable Account not Found');

        return { paymentMethodAccount, rentalAccount, propertyManagementAccount, payableAccount }
    }
}