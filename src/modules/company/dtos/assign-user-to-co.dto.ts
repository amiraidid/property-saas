import { IsNotEmpty, IsString } from "class-validator";

export class assignUsersToCompanyDto {
    @IsString()
    @IsNotEmpty()
    companyId: string;

    @IsString()
    @IsNotEmpty()
    userId: string;


}