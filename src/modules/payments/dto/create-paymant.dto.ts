import { IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";
import type { PaymentMonth } from "../payment.interface";
import { PaymentStatus } from "../payments.enum";

export class CreatePaymantDto {
    @IsNumber()
    @IsNotEmpty()
    amount: number;

    @IsDateString()
    @IsNotEmpty()
    paidDate: Date;

    @IsString()
    @IsNotEmpty()
    paymentMethodId: string;

    @IsString()
    @IsNotEmpty()
    invoiceId: string;

    @IsDateString()
    @IsNotEmpty()
    paidMonth: Date;

    @IsEnum(PaymentStatus)
    status: PaymentStatus;

    // @IsDateString()
    // @IsOptional()
    // dueDate: Date;


    // @IsString()
    // @IsNotEmpty()
    // leaseId: string;

    // @IsString()
    // @IsNotEmpty()
    // tenantId: string;
}
