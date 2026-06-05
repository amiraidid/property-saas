import { User } from "../users/users.entity";
import { Payment } from "./payments.entity";

export interface IPaymentsRepository {
    create(payment: Payment, current: User): Promise<Payment>;
    createBulk(payments: Payment[], current: User): Promise<{ message: string }>;
    findOne(id: string, current: User): Promise<Payment>;
    findAll(page: string, limit: string, current: User): Promise<{ data: Payment[], total: number, page: number, limit: number}>;
    update(id: string, payment: Payment, current: User): Promise<Payment>;
    remove(id: string, current: User): Promise<{ message: string }>;
    generatePaymentReceiptFile(paymentId: string, current: User): Promise<Payment>;
    uploadSignedPaymentReceiptFile(paymentId: string, file: Express.Multer.File, current: User): Promise<Payment>;
    removePaymentReceiptFile(receiptId: string, current: User): Promise<{ message: string }>;
}

export const IPAYMENTS_REPO = Symbol('IPAYMENTS_REPO');