import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { ICompanyRepository } from "./company.repository";
import { ICOMPANY_REPO } from "./company.repository";
import { CreateCompanyDto } from "./dtos/create-company.dto";
import { UpdateCompanyDto } from "./dtos/update-company.dto";
import { Company } from "./company.entity";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { BadRequestError } from "../../common/errors/BadRequestError";

@Injectable()
export class CompanyService {
    constructor(@Inject(ICOMPANY_REPO) private readonly companyRepo: ICompanyRepository) {}

    async create(dto: CreateCompanyDto) {
        const data: Company = {
            name: dto.name,
            email: dto.email,
            phone: dto.phone,
            description: dto.description,
            address: dto.address,
            city: dto.city,
            country: dto.country
        }

        const company = await this.companyRepo.create(data);
        if (!company) {
            throw new BadRequestError('failed to create company');
        }

        return company;
    }

    async findCompany(id: string): Promise<Company> {
        const company = await this.companyRepo.findOne(id);
        if (!company) {
            throw new NotFoundError('company not found');
        }

        return company
    }
    fetch(page: string, limit: string) {
        return this.companyRepo.findAll(page, limit);
    }
    async update(id: string, dto: UpdateCompanyDto) {
        const company = await this.findCompany(id)
        const data: Company = {
            name: dto.name || company.name,
            description: dto.description || company.description,
            email: dto.email || company.email,
            phone: dto.phone || company.phone,
            address: dto.address || company.address,
            city: dto.city || company.city,
            country: dto.country || company.country
        }

        const upd = await this.companyRepo.update(company.id!, data);
        if (!upd) {
            throw new BadRequestError('failed to update')
        }

        return upd;
    }

    assignUsersToCompany(companyId: string, userId: string) {
        return this.companyRepo.addUsersToCompany(companyId, userId);
    }

    removeUsersToCompany(companyId: string, userId: string) {
        return this.companyRepo.removeUsersFromCompany(companyId, userId);
    }
    async remove(id: string) {
        const company = await this.findCompany(id);
        return this.companyRepo.remove(company.id!)
    }
}