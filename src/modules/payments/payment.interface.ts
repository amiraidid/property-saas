export interface PaymentMonth {
    id?: string;
    monthDate: Date;
    paidAmount: number;
    paymentId: string;
    createdAt?: Date;
    updatedAt?: Date;
}