import { Type } from "class-transformer";
import { IsArray, IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, ValidateNested } from "class-validator";
import { InvoiceStatus, InvoiceType } from "../invoice.enum";

export class CreateInvoiceItemDto {
    @IsEnum(InvoiceType)
    @IsNotEmpty()
    type!: InvoiceType;

    @IsNumber()
    @IsNotEmpty()
    totalAmount!: number;

    @IsString()
    @IsOptional()
    description?: string;
}

export class CreateInvoiceDto {
    @IsDateString()
    @IsNotEmpty()
    dueDate!: Date;

    @IsEnum(InvoiceStatus)
    @IsNotEmpty()
    status!: InvoiceStatus;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateInvoiceItemDto)
    items!: CreateInvoiceItemDto[];

    @IsString()
    @IsOptional()
    leaseId?: string;

    @IsString()
    @IsOptional()
    tenantId?: string;

    @IsString()
    @IsOptional()
    transactionId?: string;
}
