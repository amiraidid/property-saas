import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdatePaymentMethodDto {
    @IsString()
    @IsOptional()
    name: string;

    @IsBoolean()
    @IsOptional()
    isActive: Boolean;

    @IsString()
    @IsOptional()
    accountNumber: string;

    @IsString()
    @IsOptional()
    accountId: string;

    @IsString()
    @IsOptional()
    description: string;

}
