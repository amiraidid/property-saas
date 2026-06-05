export interface PaymentMonth {
    id?: string;
    monthDate: Date;
    paidAmount: number;
    paymentId: string;
    createdAt?: Date;
    updatedAt?: Date;
}

export type PdfJobData = {
    templateName: string,
    fileName: string,
    paymentId: string,
    pdfData: any,
}