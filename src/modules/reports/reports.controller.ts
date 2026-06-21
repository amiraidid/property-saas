import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ReportsService } from "./reports.service";
import { JwtAuthGuard } from "../../common/guards/auth.guard";
import { RolesGuard } from "../../common/guards/role.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import type { User } from "../users/users.entity";

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class ReportsController {
    constructor(private readonly reportsService: ReportsService) {}

    @Get('rent-collection-report')
    @Roles('ADMIN')
    async rentCollectionReport(@CurrentUser() current: User) {
        return this.reportsService.rentCollectionPerCompany(current)
    }

    @Get('rent-collection-summary')
    @Roles('ADMIN')
    async rentCollectionSummary(
        @CurrentUser() current: User,
        @Query('from') from?: string,
        @Query('to') to?: string,
    ) {
        return this.reportsService.rentCollectionSummary(current, from, to);
    }

    @Get('outstanding-balances-aging')
    @Roles('ADMIN')
    async outstandingBalancesAging(@CurrentUser() current: User) {
        return this.reportsService.outstandingBalancesAging(current);
    }

    @Get('occupancy-rate')
    @Roles('ADMIN')
    async occupancyRate(@CurrentUser() current: User) {
        return this.reportsService.occupancyRate(current);
    }

    @Get('lease-expiry-forecast')
    @Roles('ADMIN')
    async leaseExpiryForecast(
        @CurrentUser() current: User,
        @Query('monthsAhead') monthsAhead?: string,
    ) {
        const months = monthsAhead ? parseInt(monthsAhead, 10) : 6;
        return this.reportsService.leaseExpiryForecast(current, months);
    }

    @Get('tenant-statement-of-account')
    @Roles('ADMIN')
    async tenantStatementOfAccount(
        @CurrentUser() current: User,
        @Query('tenantId') tenantId?: string,
        @Query('from') from?: string,
        @Query('to') to?: string,
    ) {
        return this.reportsService.tenantStatementOfAccount(current, tenantId, from, to);
    }

    @Get('landlord-payout-statement')
    @Roles('ADMIN')
    async landlordPayoutStatement(
        @CurrentUser() current: User,
        @Query('landlordId') landlordId?: string,
        @Query('from') from?: string,
        @Query('to') to?: string,
    ) {
        return this.reportsService.landlordPayoutStatement(current, landlordId, from, to);
    }

    @Get('payment-allocation-report')
    @Roles('ADMIN')
    async paymentAllocationReport(
        @CurrentUser() current: User,
        @Query('from') from?: string,
        @Query('to') to?: string,
    ) {
        return this.reportsService.paymentAllocationReport(current, from, to);
    }

    @Get('transaction-audit-trail')
    @Roles('ADMIN')
    async transactionAuditTrail(
        @CurrentUser() current: User,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
        @Query('from') from?: string,
        @Query('to') to?: string,
        @Query('reference') reference?: string,
    ) {
        return this.reportsService.transactionAuditTrail(current, page, limit, from, to, reference);
    }
}