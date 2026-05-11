import { IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";
import type { PaymentMonth } from "../payment.interface";
import { PaymentStatus } from "../payments.enum";

export class UpdatePaymantDto {
    @IsNumber()
    @IsOptional()
    amount: number;

    @IsDateString()
    @IsOptional()
    paidDate: Date;

    @IsString()
    @IsOptional()
    paymentMethodId: string;

    @IsString()
    @IsOptional()
    invoiceId: string;

    @IsDateString()
    @IsOptional()
    dueDate: Date;


    @IsString()
    @IsOptional()
    leaseId: string;

    @IsString()
    @IsOptional()
    tenantId: string;


    @IsString()
    @IsOptional()
    transactionId: string;

    @IsEnum(PaymentStatus)
    status: PaymentStatus;

    @IsDateString()
    @IsOptional()
    paidMonth: Date;
}
