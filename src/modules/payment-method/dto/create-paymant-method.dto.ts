import { IsNotEmpty, IsNumber, IsString } from "class-validator";

export class CreatePaymentMethodDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    accountNumber: string;

    @IsString()
    @IsNotEmpty()
    accountId: string;

    @IsString()
    @IsNotEmpty()
    description: string;
}
