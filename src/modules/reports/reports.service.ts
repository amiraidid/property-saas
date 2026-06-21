import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { User } from "../users/users.entity";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { InvoiceStatus } from "../invoice/invoice.enum";
import { LeaseStatus } from "../leases/leases.enum";
import { PaymentStatus } from "../payments/payments.enum";
import { RentCollectionReport } from "./common/interface/rent-collection.interface";
import {
    LandlordPayoutStatementReport,
    LeaseExpiryForecastReport,
    OccupancyRateReport,
    OutstandingBalancesAgingReport,
    PaymentAllocationReport,
    RentCollectionSummaryReport,
    TenantStatementReport,
    TransactionAuditTrailReport,
} from "./common/interface/expanded-reports.interface";

@Injectable()
export class ReportsService {
    constructor (private prisma: PrismaService) {}

    private normalizeAmount(amount: unknown): number {
        return Number(Number(amount ?? 0).toFixed(2));
    }

    private parseDateOrThrow(rawDate?: string, endOfDay = false): Date | null {
        if (!rawDate) return null;

        const parsed = new Date(rawDate);
        if (Number.isNaN(parsed.getTime())) {
            throw new BadRequestError(`Invalid date: ${rawDate}`);
        }

        if (endOfDay) {
            parsed.setHours(23, 59, 59, 999);
        } else {
            parsed.setHours(0, 0, 0, 0);
        }

        return parsed;
    }

    private buildDateFilter(field: string, from?: string, to?: string): Record<string, unknown> {
        const fromDate = this.parseDateOrThrow(from);
        const toDate = this.parseDateOrThrow(to, true);

        if (fromDate && toDate && fromDate > toDate) {
            throw new BadRequestError('from date must be earlier than to date');
        }

        if (!fromDate && !toDate) return {};

        return {
            [field]: {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {}),
            },
        };
    }

    private async resolveCompany(current: User) {
        if (!current?.companyId) throw new NotFoundError('company not found');

        const company = await this.prisma.company.findUnique({
            where: { id: current.companyId },
            select: {
                id: true,
                name: true,
                email: true,
                description: true,
                phone: true,
                address: true,
                city: true,
                country: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        if (!company?.id) throw new NotFoundError('company not found');

        return company;
    }

    private getAgingBucket(daysPastDue: number): "CURRENT" | "1_30" | "31_60" | "61_90" | "90_PLUS" {
        if (daysPastDue <= 0) return "CURRENT";
        if (daysPastDue <= 30) return "1_30";
        if (daysPastDue <= 60) return "31_60";
        if (daysPastDue <= 90) return "61_90";
        return "90_PLUS";
    }

    async rentCollectionPerCompany (current: User): Promise<RentCollectionReport> {
        const company = await this.resolveCompany(current);

        // Aggregate in the database instead of loading every payment row.
        const paymentsSummary = await this.prisma.payment.aggregate({
            where: {
                companyId: company.id,
                status: PaymentStatus.COMPLETED,
            },
            _sum: {
                amount: true,
            },
        });

        const totalPaidRent = Number(paymentsSummary._sum.amount ?? 0);
        const result =  { ...company, collectedRent: totalPaidRent };
        
        return result;
    }

    async rentCollectionSummary(current: User, from?: string, to?: string): Promise<RentCollectionSummaryReport> {
        const company = await this.resolveCompany(current);
        const paymentDateFilter = this.buildDateFilter('paidDate', from, to);
        const invoiceDateFilter = this.buildDateFilter('dueDate', from, to);

        const [paymentStatuses, rentInvoices] = await this.prisma.$transaction([
            this.prisma.payment.groupBy({
                by: ['status'],
                orderBy: {
                    status: 'asc',
                },
                where: {
                    companyId: company.id,
                    ...paymentDateFilter,
                },
                _count: { _all: true },
                _sum: { amount: true },
            }),
            this.prisma.invoice.findMany({
                where: {
                    companyId: company.id,
                    ...invoiceDateFilter,
                    status: { not: InvoiceStatus.VOID },
                },
                select: {
                    items: {
                        select: {
                            totalAmount: true,
                            type: true,
                        },
                    },
                    payments: {
                        where: { status: PaymentStatus.COMPLETED },
                        select: { amount: true },
                    },
                },
            }),
        ]);

        const expectedRent = this.normalizeAmount(
            rentInvoices.reduce((acc, invoice) => {
                const rentItems = invoice.items.filter((item) => item.type === 'RENT');
                const total = rentItems.reduce((sum, item) => sum + Number(item.totalAmount), 0);
                return acc + total;
            }, 0)
        );

        const collectedRent = this.normalizeAmount(
            paymentStatuses
                .filter((p) => p.status === PaymentStatus.COMPLETED)
                .reduce((sum, p) => sum + Number(p._sum?.amount ?? 0), 0)
        );

        const outstandingRent = this.normalizeAmount(Math.max(expectedRent - collectedRent, 0));
        const collectionRate = expectedRent > 0
            ? this.normalizeAmount((collectedRent / expectedRent) * 100)
            : 0;

        return {
            companyId: company.id,
            companyName: company.name,
            period: {
                from: this.parseDateOrThrow(from),
                to: this.parseDateOrThrow(to, true),
            },
            expectedRent,
            collectedRent,
            outstandingRent,
            collectionRate,
            paymentsByStatus: paymentStatuses.map((status) => ({
                status: status.status,
                count: typeof status._count === 'object' ? (status._count._all ?? 0) : 0,
                amount: this.normalizeAmount(status._sum?.amount),
            })),
        };
    }

    async outstandingBalancesAging(current: User): Promise<OutstandingBalancesAgingReport> {
        const company = await this.resolveCompany(current);
        const now = new Date();

        const invoices = await this.prisma.invoice.findMany({
            where: {
                companyId: company.id,
                status: { in: [InvoiceStatus.PENDING, InvoiceStatus.PARTIAL, InvoiceStatus.OVERDUE] },
            },
            select: {
                id: true,
                invoiceNumber: true,
                dueDate: true,
                status: true,
                tenantId: true,
                tenant: {
                    select: {
                        firstName: true,
                        middleName: true,
                        lastName: true,
                    },
                },
                items: {
                    select: {
                        totalAmount: true,
                    },
                },
                payments: {
                    where: { status: PaymentStatus.COMPLETED },
                    select: { amount: true },
                },
            },
        });

        const rows = invoices
            .map((invoice) => {
                const invoiceTotal = invoice.items.reduce((sum, i) => sum + Number(i.totalAmount), 0);
                const paidTotal = invoice.payments.reduce((sum, p) => sum + Number(p.amount), 0);
                const outstandingAmount = this.normalizeAmount(Math.max(invoiceTotal - paidTotal, 0));
                const diffMs = now.getTime() - new Date(invoice.dueDate).getTime();
                const daysPastDue = Math.max(Math.floor(diffMs / (1000 * 60 * 60 * 24)), 0);
                const bucket = this.getAgingBucket(daysPastDue);

                const tenantName = [
                    invoice.tenant?.firstName,
                    invoice.tenant?.middleName,
                    invoice.tenant?.lastName,
                ].filter(Boolean).join(' ') || 'N/A';

                return {
                    invoiceId: invoice.id,
                    invoiceNumber: invoice.invoiceNumber,
                    tenantId: invoice.tenantId,
                    tenantName,
                    dueDate: invoice.dueDate,
                    status: invoice.status,
                    outstandingAmount,
                    daysPastDue,
                    bucket,
                };
            })
            .filter((row) => row.outstandingAmount > 0);

        const base = { count: 0, amount: 0 };
        const buckets = {
            current: { ...base },
            oneToThirty: { ...base },
            thirtyOneToSixty: { ...base },
            sixtyOneToNinety: { ...base },
            ninetyPlus: { ...base },
        };

        for (const row of rows) {
            if (row.bucket === 'CURRENT') {
                buckets.current.count += 1;
                buckets.current.amount = this.normalizeAmount(buckets.current.amount + row.outstandingAmount);
                continue;
            }

            if (row.bucket === '1_30') {
                buckets.oneToThirty.count += 1;
                buckets.oneToThirty.amount = this.normalizeAmount(buckets.oneToThirty.amount + row.outstandingAmount);
                continue;
            }

            if (row.bucket === '31_60') {
                buckets.thirtyOneToSixty.count += 1;
                buckets.thirtyOneToSixty.amount = this.normalizeAmount(buckets.thirtyOneToSixty.amount + row.outstandingAmount);
                continue;
            }

            if (row.bucket === '61_90') {
                buckets.sixtyOneToNinety.count += 1;
                buckets.sixtyOneToNinety.amount = this.normalizeAmount(buckets.sixtyOneToNinety.amount + row.outstandingAmount);
                continue;
            }

            buckets.ninetyPlus.count += 1;
            buckets.ninetyPlus.amount = this.normalizeAmount(buckets.ninetyPlus.amount + row.outstandingAmount);
        }

        return {
            companyId: company.id,
            generatedAt: now,
            totalOutstanding: this.normalizeAmount(rows.reduce((sum, row) => sum + row.outstandingAmount, 0)),
            buckets,
            rows,
        };
    }

    async occupancyRate(current: User): Promise<OccupancyRateReport> {
        const company = await this.resolveCompany(current);

        const units = await this.prisma.unit.findMany({
            where: { companyId: company.id },
            select: {
                id: true,
                propertyId: true,
                status: true,
                property: { select: { name: true } },
            },
        });

        const activeLeases = await this.prisma.lease.findMany({
            where: {
                companyId: company.id,
                status: LeaseStatus.ACTIVE,
                endDate: { gte: new Date() },
            },
            select: { unitId: true },
        });

        const activeUnitIds = new Set(activeLeases.map((lease) => lease.unitId));
        const occupiedUnits = units.filter((unit) => activeUnitIds.has(unit.id)).length;
        const totalUnits = units.length;
        const vacantUnits = Math.max(totalUnits - occupiedUnits, 0);
        const occupancyRate = totalUnits > 0
            ? this.normalizeAmount((occupiedUnits / totalUnits) * 100)
            : 0;

        const propertiesMap = new Map<string, {
            propertyId: string;
            propertyName: string;
            totalUnits: number;
            occupiedUnits: number;
        }>();

        for (const unit of units) {
            const currentProperty = propertiesMap.get(unit.propertyId) ?? {
                propertyId: unit.propertyId,
                propertyName: unit.property.name,
                totalUnits: 0,
                occupiedUnits: 0,
            };

            currentProperty.totalUnits += 1;
            if (activeUnitIds.has(unit.id)) {
                currentProperty.occupiedUnits += 1;
            }

            propertiesMap.set(unit.propertyId, currentProperty);
        }

        return {
            companyId: company.id,
            asOf: new Date(),
            totalUnits,
            occupiedUnits,
            vacantUnits,
            occupancyRate,
            properties: Array.from(propertiesMap.values()).map((property) => ({
                ...property,
                occupancyRate: property.totalUnits > 0
                    ? this.normalizeAmount((property.occupiedUnits / property.totalUnits) * 100)
                    : 0,
            })),
        };
    }

    async leaseExpiryForecast(current: User, monthsAhead = 6): Promise<LeaseExpiryForecastReport> {
        const company = await this.resolveCompany(current);
        const months = Number.isFinite(monthsAhead) ? monthsAhead : 6;
        const boundedMonths = Math.min(Math.max(months, 1), 36);

        const from = new Date();
        from.setHours(0, 0, 0, 0);
        const to = new Date(from);
        to.setMonth(to.getMonth() + boundedMonths);
        to.setHours(23, 59, 59, 999);

        const leases = await this.prisma.lease.findMany({
            where: {
                companyId: company.id,
                status: LeaseStatus.ACTIVE,
                endDate: {
                    gte: from,
                    lte: to,
                },
            },
            select: {
                id: true,
                endDate: true,
                tenant: {
                    select: {
                        firstName: true,
                        middleName: true,
                        lastName: true,
                    },
                },
                unit: {
                    select: {
                        unitNumber: true,
                        property: {
                            select: {
                                name: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                endDate: 'asc',
            },
        });

        const byMonthMap = new Map<string, number>();

        const rows = leases.map((lease) => {
            const monthKey = `${lease.endDate.getFullYear()}-${String(lease.endDate.getMonth() + 1).padStart(2, '0')}`;
            byMonthMap.set(monthKey, (byMonthMap.get(monthKey) ?? 0) + 1);

            const daysRemaining = Math.max(
                Math.ceil((lease.endDate.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)),
                0,
            );

            return {
                leaseId: lease.id,
                endDate: lease.endDate,
                daysRemaining,
                tenantName: [lease.tenant.firstName, lease.tenant.middleName, lease.tenant.lastName].filter(Boolean).join(' '),
                unitNumber: lease.unit.unitNumber,
                propertyName: lease.unit.property.name,
            };
        });

        return {
            companyId: company.id,
            from,
            to,
            monthsAhead: boundedMonths,
            totalExpiringLeases: rows.length,
            byMonth: Array.from(byMonthMap.entries())
                .map(([month, count]) => ({ month, count }))
                .sort((a, b) => a.month.localeCompare(b.month)),
            leases: rows,
        };
    }

    async tenantStatementOfAccount(current: User, tenantId?: string, from?: string, to?: string): Promise<TenantStatementReport> {
        const company = await this.resolveCompany(current);
        const fromDate = this.parseDateOrThrow(from);
        const toDate = this.parseDateOrThrow(to, true);

        if (fromDate && toDate && fromDate > toDate) {
            throw new BadRequestError('from date must be earlier than to date');
        }

        const tenants = await this.prisma.tenant.findMany({
            where: {
                companyId: company.id,
                ...(tenantId ? { id: tenantId } : {}),
            },
            select: {
                id: true,
                firstName: true,
                middleName: true,
                lastName: true,
                invoices: {
                    select: {
                        invoiceNumber: true,
                        issueDate: true,
                        items: {
                            select: {
                                totalAmount: true,
                            },
                        },
                        payments: {
                            where: { status: PaymentStatus.COMPLETED },
                            select: {
                                amount: true,
                                paidDate: true,
                                receiptNumber: true,
                            },
                        },
                    },
                },
            },
        });

        if (tenantId && tenants.length === 0) {
            throw new NotFoundError('tenant not found');
        }

        const statements = tenants.map((tenant) => {
            const tenantName = [tenant.firstName, tenant.middleName, tenant.lastName].filter(Boolean).join(' ');

            const ledgerSeed = tenant.invoices.flatMap((invoice) => {
                const invoiceAmount = this.normalizeAmount(invoice.items.reduce((sum, item) => sum + Number(item.totalAmount), 0));
                const events: Array<{ date: Date; type: 'INVOICE' | 'PAYMENT'; reference: string; debit: number; credit: number }> = [
                    {
                        date: invoice.issueDate,
                        type: 'INVOICE',
                        reference: invoice.invoiceNumber,
                        debit: invoiceAmount,
                        credit: 0,
                    },
                ];

                for (const payment of invoice.payments) {
                    events.push({
                        date: payment.paidDate,
                        type: 'PAYMENT',
                        reference: payment.receiptNumber,
                        debit: 0,
                        credit: this.normalizeAmount(payment.amount),
                    });
                }

                return events;
            });

            const openingBalance = this.normalizeAmount(
                ledgerSeed
                    .filter((row) => (fromDate ? row.date < fromDate : false))
                    .reduce((sum, row) => sum + row.debit - row.credit, 0)
            );

            const periodRows = ledgerSeed
                .filter((row) => {
                    if (fromDate && row.date < fromDate) return false;
                    if (toDate && row.date > toDate) return false;
                    return true;
                })
                .sort((a, b) => a.date.getTime() - b.date.getTime());

            let runningBalance = openingBalance;
            const ledger = periodRows.map((row) => {
                runningBalance = this.normalizeAmount(runningBalance + row.debit - row.credit);
                return {
                    ...row,
                    runningBalance,
                };
            });

            const totalInvoiced = this.normalizeAmount(periodRows.reduce((sum, row) => sum + row.debit, 0));
            const totalPaid = this.normalizeAmount(periodRows.reduce((sum, row) => sum + row.credit, 0));

            return {
                tenantId: tenant.id,
                tenantName,
                openingBalance,
                totalInvoiced,
                totalPaid,
                closingBalance: this.normalizeAmount(openingBalance + totalInvoiced - totalPaid),
                ledger,
            };
        });

        return {
            companyId: company.id,
            period: {
                from: fromDate,
                to: toDate,
            },
            tenants: statements,
        };
    }

    async landlordPayoutStatement(current: User, landlordId?: string, from?: string, to?: string): Promise<LandlordPayoutStatementReport> {
        const company = await this.resolveCompany(current);
        const paymentDateFilter = this.buildDateFilter('paidDate', from, to);

        const payments = await this.prisma.payment.findMany({
            where: {
                companyId: company.id,
                status: PaymentStatus.COMPLETED,
                ...(landlordId
                    ? {
                        lease: {
                            unit: {
                                property: {
                                    landLordId: landlordId,
                                },
                            },
                        },
                    }
                    : {}),
                ...paymentDateFilter,
            },
            select: {
                amount: true,
                lease: {
                    select: {
                        unit: {
                            select: {
                                commission: true,
                                property: {
                                    select: {
                                        landlord: {
                                            select: {
                                                id: true,
                                                firstName: true,
                                                middleName: true,
                                                lastName: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        const landlordMap = new Map<string, {
            landlordId: string;
            landlordName: string;
            paymentsCount: number;
            grossCollected: number;
            managementFee: number;
            netPayout: number;
        }>();

        for (const payment of payments) {
            const landlord = payment.lease.unit.property.landlord;
            const key = landlord.id;
            const amount = this.normalizeAmount(payment.amount);
            const commissionRate = Number(payment.lease.unit.commission ?? 10);
            const fee = this.normalizeAmount((amount * commissionRate) / 100);
            const net = this.normalizeAmount(amount - fee);

            const existing = landlordMap.get(key) ?? {
                landlordId: landlord.id,
                landlordName: [landlord.firstName, landlord.middleName, landlord.lastName].filter(Boolean).join(' '),
                paymentsCount: 0,
                grossCollected: 0,
                managementFee: 0,
                netPayout: 0,
            };

            existing.paymentsCount += 1;
            existing.grossCollected = this.normalizeAmount(existing.grossCollected + amount);
            existing.managementFee = this.normalizeAmount(existing.managementFee + fee);
            existing.netPayout = this.normalizeAmount(existing.netPayout + net);

            landlordMap.set(key, existing);
        }

        const landlords = Array.from(landlordMap.values()).sort((a, b) => b.netPayout - a.netPayout);

        return {
            companyId: company.id,
            period: {
                from: this.parseDateOrThrow(from),
                to: this.parseDateOrThrow(to, true),
            },
            totals: {
                grossCollected: this.normalizeAmount(landlords.reduce((sum, row) => sum + row.grossCollected, 0)),
                managementFee: this.normalizeAmount(landlords.reduce((sum, row) => sum + row.managementFee, 0)),
                netPayout: this.normalizeAmount(landlords.reduce((sum, row) => sum + row.netPayout, 0)),
            },
            landlords,
        };
    }

    async paymentAllocationReport(current: User, from?: string, to?: string): Promise<PaymentAllocationReport> {
        const company = await this.resolveCompany(current);
        const paymentDateFilter = this.buildDateFilter('paidDate', from, to);

        const payments = await this.prisma.payment.findMany({
            where: {
                companyId: company.id,
                status: PaymentStatus.COMPLETED,
                ...paymentDateFilter,
            },
            select: {
                id: true,
                amount: true,
                paidDate: true,
                receiptNumber: true,
                tenant: {
                    select: {
                        firstName: true,
                        middleName: true,
                        lastName: true,
                    },
                },
                invoice: {
                    select: {
                        invoiceNumber: true,
                        items: {
                            select: {
                                type: true,
                                totalAmount: true,
                            },
                        },
                    },
                },
            },
            orderBy: {
                paidDate: 'desc',
            },
        });

        const totalsByType = new Map<string, number>();

        const rows = payments.map((payment) => {
            const paymentAmount = this.normalizeAmount(payment.amount);
            const invoiceTotal = payment.invoice.items.reduce((sum, item) => sum + Number(item.totalAmount), 0);

            let remaining = paymentAmount;
            const allocations = payment.invoice.items.map((item, index, arr) => {
                if (index === arr.length - 1) {
                    const finalAmount = this.normalizeAmount(remaining);
                    totalsByType.set(item.type, this.normalizeAmount((totalsByType.get(item.type) ?? 0) + finalAmount));
                    return {
                        type: item.type,
                        allocatedAmount: finalAmount,
                    };
                }

                const ratio = invoiceTotal > 0 ? Number(item.totalAmount) / invoiceTotal : 0;
                const allocatedAmount = this.normalizeAmount(paymentAmount * ratio);
                remaining = this.normalizeAmount(remaining - allocatedAmount);
                totalsByType.set(item.type, this.normalizeAmount((totalsByType.get(item.type) ?? 0) + allocatedAmount));

                return {
                    type: item.type,
                    allocatedAmount,
                };
            });

            return {
                paymentId: payment.id,
                receiptNumber: payment.receiptNumber,
                paidDate: payment.paidDate,
                tenantName: [payment.tenant.firstName, payment.tenant.middleName, payment.tenant.lastName].filter(Boolean).join(' '),
                invoiceNumber: payment.invoice.invoiceNumber,
                paymentAmount,
                allocations,
            };
        });

        return {
            companyId: company.id,
            period: {
                from: this.parseDateOrThrow(from),
                to: this.parseDateOrThrow(to, true),
            },
            totalsByType: Array.from(totalsByType.entries())
                .map(([type, amount]) => ({ type, amount }))
                .sort((a, b) => a.type.localeCompare(b.type)),
            payments: rows,
        };
    }

    async transactionAuditTrail(
        current: User,
        page = '1',
        limit = '20',
        from?: string,
        to?: string,
        reference?: string,
    ): Promise<TransactionAuditTrailReport> {
        const company = await this.resolveCompany(current);
        const p = Math.max(parseInt(page, 10) || 1, 1);
        const l = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
        const dateFilter = this.buildDateFilter('date', from, to);

        const where = {
            companyId: company.id,
            ...dateFilter,
            ...(reference
                ? {
                    reference: {
                        contains: reference,
                        mode: 'insensitive' as const,
                    },
                }
                : {}),
        };

        const [total, transactions] = await this.prisma.$transaction([
            this.prisma.transaction.count({ where }),
            this.prisma.transaction.findMany({
                where,
                skip: (p - 1) * l,
                take: l,
                orderBy: [
                    { date: 'desc' },
                    { createdAt: 'desc' },
                ],
                select: {
                    id: true,
                    date: true,
                    reference: true,
                    description: true,
                    payment: {
                        select: {
                            id: true,
                            receiptNumber: true,
                            amount: true,
                            status: true,
                            paidDate: true,
                        },
                    },
                    entries: {
                        select: {
                            id: true,
                            debit: true,
                            credit: true,
                            account: {
                                select: {
                                    id: true,
                                    code: true,
                                    name: true,
                                    type: true,
                                },
                            },
                        },
                    },
                },
            }),
        ]);

        return {
            companyId: company.id,
            period: {
                from: this.parseDateOrThrow(from),
                to: this.parseDateOrThrow(to, true),
            },
            total,
            page: p,
            limit: l,
            data: transactions.map((transaction) => ({
                transactionId: transaction.id,
                date: transaction.date,
                reference: transaction.reference,
                description: transaction.description,
                linkedPayment: transaction.payment
                    ? {
                        paymentId: transaction.payment.id,
                        receiptNumber: transaction.payment.receiptNumber,
                        amount: this.normalizeAmount(transaction.payment.amount),
                        status: transaction.payment.status,
                        paidDate: transaction.payment.paidDate,
                    }
                    : null,
                entries: transaction.entries.map((entry) => ({
                    entryId: entry.id,
                    accountId: entry.account.id,
                    accountCode: entry.account.code,
                    accountName: entry.account.name,
                    accountType: entry.account.type,
                    debit: this.normalizeAmount(entry.debit),
                    credit: this.normalizeAmount(entry.credit),
                })),
            })),
        };
    }

    // rent-collection per property
    async rentCollectionPerProperty(propertyId: string, current: User) {}

}