import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { ITenantRepository } from "./tenants.repository";
import { ITENANTS_REPO } from "./tenants.repository";
import { CreateTenantDto } from "./dtos/create-tenant.dto";
import { UpdateTenantDto } from "./dtos/update-tenant.dto";
import { Tenants } from "./tenants.entity";
import { User } from "../users/users.entity";

@Injectable() 
export class TenantsService {
    constructor(@Inject(ITENANTS_REPO) private readonly tenantRepo: ITenantRepository) {}

    async create(dto: CreateTenantDto, current: User) {
        const data: Tenants = {
            firstName: dto.firstName,
            middleName: dto.middleName,
            lastName: dto.lastName,
            city: dto.city,
            address: dto.address,
            nationality: dto.nationality,
            companyId: current.companyId,
            phone: dto.phone,
            email: dto.email,
            dues: 0,
            nationalID: dto.nationalID,

        }

        const tenant = await this.tenantRepo.create(data, current);
        if(!tenant) throw new BadRequestException('failed to create tenant')
        return tenant
    }

    async createBulk(dtos: CreateTenantDto[], current: User) {
        const data: Tenants[] = dtos.map(dto => ({
            firstName: dto.firstName,
            middleName: dto.middleName,
            lastName: dto.lastName,
            city: dto.city,
            address: dto.address,
            nationality: dto.nationality,
            companyId: current.companyId,
            phone: dto.phone,
            email: dto.email,
            dues: 0,
            nationalID: dto.nationalID,
        }));

        const tenants = await this.tenantRepo.createBulk(data, current);
        if (!tenants) throw new BadRequestException('failed to create tenants');
        return tenants;
    }

    findTenant(id: string, current: User) {
        return this.tenantRepo.findOne(id, current)
    }
    fetch(page: string, limit: string, current: User) {
        return this.tenantRepo.findAll(page, limit, current)
    }

    async update(id: string, dto: UpdateTenantDto, current: User) {
        const tenant = await this.findTenant(id, current)
        const data: Tenants = {
            firstName: dto.firstName || tenant.firstName,
            middleName: dto.middleName || tenant.middleName,
            lastName: dto.lastName || tenant.lastName,
            city: dto.city || tenant.city,
            address: dto.address || tenant.address,
            companyId: tenant.companyId,
            nationality: dto.nationality || tenant.nationality,
            phone: dto.phone || tenant.phone,
            email: dto.email || tenant.email,
            dues: tenant.dues,
            nationalID: dto.nationalID || tenant.nationalID,
        }

        if(!tenant.id) throw new NotFoundException('tenant id not found')
        const updated = await this.tenantRepo.update(tenant.id, data, current);
        if(!updated) throw new BadRequestException('Failed to update');
        return updated;
    }

    async remove(id: string, current: User) {
        const tenant = await this.findTenant(id, current);
        if(!tenant.id) throw new NotFoundException('tenant id not found')
        return this.tenantRepo.remove(tenant.id, current);
    }
}