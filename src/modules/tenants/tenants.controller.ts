import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { TenantsService } from "./tenants.service";
import { CreateTenantDto } from "./dtos/create-tenant.dto";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RolesGuard } from "../../common/guards/role.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { Permissions } from "../../common/decorators/permissions.decorator";
import { UpdateTenantDto } from "./dtos/update-tenant.dto";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import type { User } from "../users/users.entity";
import { SkipThrottle } from "@nestjs/throttler";

@Controller('tenants')
@SkipThrottle()
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class TenantsController {
    constructor(private readonly tenantService: TenantsService) { }

    @Post()
    @Roles('SUPER_ADMIN', 'ADMIN')
    @Permissions('TENANT:CREATE')
    createTenant(@Body() body: CreateTenantDto, @CurrentUser() current: User) {
        return this.tenantService.create(body, current);
    }

    @Post('bulk')
    @Roles('SUPER_ADMIN', 'ADMIN')
    @Permissions('TENANT:CREATE')
    createTenants(@Body() body: CreateTenantDto[], @CurrentUser() current: User) {
        return this.tenantService.createBulk(body, current);
    }

    @Put('/:id')
    @Roles('SUPER_ADMIN', 'ADMIN')
    @Permissions('TENANT:UPDATE')
    updateTenant(
        @Param('id') id: string, 
        @Body() body: UpdateTenantDto,
        @CurrentUser() current: User
    ) {
        return this.tenantService.update(id, body, current);
    }

    @Get('/:id')
    @Roles('SUPER_ADMIN', 'ADMIN', 'USER')
    @Permissions('TENANT:READ')
    findOne(@Param('id') id: string, @CurrentUser() current: User) {
        return this.tenantService.findTenant(id, current);
    }

    @Get()
    @Roles('SUPER_ADMIN', 'ADMIN', 'USER')
    @Permissions('TENANT:READ')
    fetch(
        @Query('page') page: string, 
        @Query('limit') limit: string,
        @CurrentUser() current: User
    ) {
        return this.tenantService.fetch(page, limit, current);
    }

    @Delete('/:id')
    @Roles('SUPER_ADMIN', 'ADMIN')
    @Permissions('TENANT:DELETE')
    remove(@Param('id') id: string, @CurrentUser() current: User) {
        return this.tenantService.remove(id, current);
    }
}