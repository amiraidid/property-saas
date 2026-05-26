import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ITenantRepository } from "../../modules/tenants/tenants.repository";
import { Tenants } from "../../modules/tenants/tenants.entity";
import { PrismaService } from "../../prisma/prisma.service";
import { User } from "../../modules/users/users.entity";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { ForbiddenError } from "../../common/errors/ForbiddenError";

@Injectable()
export class TenantsRepositoryPrisma implements ITenantRepository {
    constructor(private readonly prisma: PrismaService) { }

    async create(tenant: Tenants, current: User): Promise<Tenants> {

        if (!current.companyId) {
            throw new ForbiddenError("Sorry, you don\'t have the permission to access this resource")
        }

        const t = await this.prisma.tenant.create({
            data: {
                ...tenant,
                companyId: current.companyId
            }
        });

        if (!t) {
            throw new BadRequestError('failed to create')
        }

        return t as Tenants;
    }

    async createBulk(tenants: Tenants[], current: User): Promise<{ message: string }> {

        if (!current.companyId) {
            throw new ForbiddenError("Sorry, you don\'t have the permission to access this resource")
        }

       await this.prisma.tenant.createMany({
            data: tenants,
        });

        return { message: "Successfully created" };
    }

    async findOne(id: string, current: User): Promise<Tenants> {

        if (!current.companyId) {
            throw new ForbiddenError("Sorry, you don\'t have the permission to access this resource")
        }

        const tenant = await this.prisma.tenant.findUnique({
            where: { id, companyId: current.companyId },
        });
        if (!tenant) {
            throw new NotFoundError('tenant not found')
        }

        return tenant as Tenants;
    }

    async findAll(
        page: string,
        limit: string,
        current: User
    ): Promise<{ data: Tenants[]; total: number; page: number; limit: number }> {

        if (!current.companyId) {
            throw new ForbiddenError(
                "Sorry, you don't have the permission to access this resource"
            );
        }

        const p = parseInt(page) || 1;
        const l = parseInt(limit) || 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.tenant.findMany({
                where: { companyId: current.companyId },
                skip: (p - 1) * l,
                take: l,
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.tenant.count({
                where: { companyId: current.companyId },
            }),
        ]);

        return {
            data: data.map((tenant) => ({
                ...tenant,
                email: tenant.email === null ? undefined : tenant.email,
            })),
            total,
            page: p,
            limit: l,
        };
    }

    async update(id: string, tenant: Tenants, current: User): Promise<Tenants> {

        if (!current.companyId) {
            throw new ForbiddenError(
                "Sorry, you don't have the permission to access this resource"
            );
        }

        const tnt = await this.findOne(id, current);
        const updated = await this.prisma.tenant.update({
            where: { id: tnt.id, companyId: current.companyId },
            data: {
                ...tenant
            }
        });
        if (!updated) {
            throw new BadRequestError('failed to update')
        }

        return updated as Tenants;
    }

    async remove(id: string, current: User): Promise<{ message: string }> {
        if (!current.companyId) {
            throw new ForbiddenError(
                "Sorry, you don't have the permission to access this resource"
            );
        }
        const tenant = await this.findOne(id, current);
        const rvd = await this.prisma.tenant.delete({ 
            where: { id: tenant.id, companyId: current.companyId } 
        });
        if (!rvd) {
            throw new BadRequestError('failed to delete');
        }

        return { message: 'successfully deleted' }
    }

}