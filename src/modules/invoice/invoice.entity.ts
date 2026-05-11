import { InvoiceStatus, InvoiceType } from "./invoice.enum";


export interface Invoice {
    id?: string;
    invoiceNumber: string;
    dueDate: Date;
    status: InvoiceStatus;
    items: [
        {
            id?: string;
            description?: string,
            totalAmount: number,
            type: InvoiceType,
            createdAt?: Date,
            updatedAt?: Date,
        }
    ]
    companyId: string;
    leaseId?: string;
    tenantId?: string;
    transactionId?: string;
    createdAt?: Date;
    updatedAt?: Date;
}