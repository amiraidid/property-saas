import { IsNotEmpty, IsString } from "class-validator";

export class removeUsersFromCompanyDto {
    @IsString()
    @IsNotEmpty()
    companyId: string;

    @IsString()
    @IsNotEmpty()
    userId: string;


}