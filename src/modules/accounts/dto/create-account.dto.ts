import { IsEnum, IsNotEmpty, IsString } from "class-validator";
import { AccountType } from "../accounts.enum";

export class CreateAccountDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    code: string;

    @IsEnum(AccountType)
    @IsNotEmpty()
    type: AccountType;
}
