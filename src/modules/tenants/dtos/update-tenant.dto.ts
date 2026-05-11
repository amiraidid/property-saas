import { IsEmail, IsIdentityCard, IsNotEmpty, IsOptional, IsPhoneNumber, IsString } from "class-validator";

export class UpdateTenantDto {

    @IsString()
    @IsOptional()
    firstName: string;

    @IsString()
    @IsOptional()
    middleName: string;

    @IsString()
    @IsOptional()
    lastName: string;

    @IsString()
    @IsOptional()
    city: string;

    @IsString()
    @IsOptional()
    address: string;

    @IsString()
    @IsOptional()
    country: string;

    @IsString()
    @IsOptional()
    @IsPhoneNumber()
    phone: string;

    @IsString()
    @IsOptional()
    @IsEmail()
    email: string;

    @IsString()
    @IsOptional()
    nationalID: string;
}