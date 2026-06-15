import { IsArray, IsDateString, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { TransactionEntryType } from "../transaction.types";

export class CreateTransactionDto {
    @IsString()
    @IsOptional()
    description?: string;

    @IsDateString()
    @IsNotEmpty()
    date: Date;

    @IsArray()
    @IsNotEmpty()
    entries: TransactionEntryType[];
}
