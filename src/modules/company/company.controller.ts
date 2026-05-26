import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { CompanyService } from "./company.service";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RolesGuard } from "../../common/guards/role.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { CreateCompanyDto } from "./dtos/create-company.dto";
import { Roles } from "../../common/decorators/roles.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { UpdateCompanyDto } from "./dtos/update-company.dto";
import { assignUsersToCompanyDto } from "./dtos/assign-user-to-co.dto";
import { removeUsersFromCompanyDto } from "./dtos/remove-user-from-co.dto";
import { SkipThrottle } from "@nestjs/throttler";

@Controller('company')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class CompanyController {
    constructor (private readonly companyService: CompanyService) {}

    @Post()
    @SkipThrottle({ default: false })
    @Roles('SUPER_ADMIN')
    @Permissions('COMPANY:CREATE')
    create(@Body() body: CreateCompanyDto) {
        return this.companyService.create(body)
    }

    @Put('/:id')
    @Roles('SUPER_ADMIN')
    @Permissions('COMPANY:UPDATE')
    update(@Body() body: UpdateCompanyDto, @Param('id') id: string) {
        return this.companyService.update(id, body)
    }

    @Get('/:id')
    @Permissions('COMPANY:READ')
    findOne(@Param('id') id: string) {
        return this.companyService.findCompany(id)
    }

    @Get()
    @Roles('SUPER_ADMIN')
    @Permissions('COMPANY:READ')
    fetch(@Query('page') page: string, @Query('limit') limit: string) {
        return this.companyService.fetch(page, limit)
    }

    @Post('/assign-user-to-company')
    @Roles('SUPER_ADMIN')
    @Permissions('COMPANY:ASSIGN')
    assignUserToCompany(@Body() body: assignUsersToCompanyDto) {
        return this.companyService.assignUsersToCompany(body.companyId, body.userId);
    }

    @Post('/remove-user-from-company')
    @Roles('SUPER_ADMIN')
    @Permissions('COMPANY:UPDATE')
    removeUserfromCompany(@Body() body: removeUsersFromCompanyDto) {
        return this.companyService.removeUsersToCompany(body.companyId, body.userId);
    }

    @Delete('/:id')
    @Roles('SUPER_ADMIN')
    @Permissions('COMPANY:DELETE')
    remove(@Param('id') id: string) {
        return this.companyService.remove(id);
    }
}