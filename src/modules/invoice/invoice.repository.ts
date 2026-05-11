import { User } from "../users/users.entity";
import { Invoice } from "./invoice.entity"

export interface INvoiceRepository {
    create(invoice: Invoice, current: User): Promise<Invoice>;
    createBulk(invoices: Invoice[], current: User): Promise<{ message: string }>;
    findOne(id: string, current: User): Promise<Invoice>;
    findAll(page: string, limit: string, current: User): Promise<{data: Invoice[], total: number, page: number, limit: number}>;
    update(id: string, invoice: Invoice, current: User): Promise<Invoice>;
    remove(id: string, current: User): Promise<{ message: string }>;
    uploadInvoiceFile(invoiceId: string, file: Express.Multer.File, current: User): Promise<Invoice>
    removeInvoiceFile(invoiceId: string, fileId: string, current: User): Promise<Invoice>
}

export const INVOICE_REPO = Symbol('INVOICE_REPO')