import { PaymentMonth } from "./payment.interface";
import { PaymentStatus } from "./payments.enum";

export interface Payment {
    id?: string;
    amount: number
    dueDate: Date;
    paidDate?: Date
    // paidMonths: PaymentMonth;
    receiptNumber: string;
    companyId: string;
    leaseId: string;
    tenantId: string;
    paymentMethodId: string;
    invoiceId: string;
    transactionId?: string;
    status: PaymentStatus;

    createdAt?: Date;
    updatedAt?: Date;
}