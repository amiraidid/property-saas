import { Injectable } from "@nestjs/common";
import { ICompanyRepository } from "../../modules/company/company.repository";
import { Company } from "../../modules/company/company.entity";
import { PrismaService } from "../../prisma/prisma.service";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";

@Injectable()
export class CompanyRepositoryPrisma implements ICompanyRepository {

    constructor(private readonly prisma: PrismaService) { }

    async create(company: Company): Promise<Company> {
        const co = await this.prisma.company.findUnique({ where: { email: company.email } });
        if (co) {
            throw new BadRequestError('company with this email is already exist')
        }

        const createdCompany = await this.prisma.company.create({
            data: {
                ...company,
                users: undefined,
                tenants: undefined,
            }
        });
        if (!createdCompany) {
            throw new BadRequestError('failed to create')
        }

        return createdCompany;
    }

    async findOne(id: string): Promise<Company> {
        const company = await this.prisma.company.findUnique({
            where: { id }
        });
        if (!company) {
            throw new BadRequestError('company not found')
        }

        return company;
    }

    async findAll(page: string, limit: string): 
    Promise<{ data: Company[], total: number, page: number, limit: number}> {

        const p = parseInt(page) | 1;
        const l = parseInt(limit) | 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.company.findMany({
                take: l,
                skip: (p - 1) * l,
                orderBy: { createdAt: 'desc' }
            }),
            this.prisma.company.count()


        ]);

        return {
            data,
            total,
            page: p,
            limit: l
        };
    }
    async update(id: string, company: Company): Promise<Company> {
        const co = await this.findOne(id);
        const updated = await this.prisma.company.update({
            where: { id: co.id },
            data: {
                name: company.name || co.name,
                description: company.description || co.description,
                email: company.email || co.email,
                phone: company.phone || co.phone
            }
        });
        return updated;
    }

    async addUsersToCompany(companyId: string, userId: string): Promise<Company> {
        const [user, company] = await Promise.all([
            this.prisma.user.findUnique({ where: { id: userId } }),
            this.prisma.company.findUnique({ where: { id: companyId } })
        ]);

        if (!user) {
            throw new NotFoundError('User not found');
        }

        if (!company) {
            throw new NotFoundError('Company not found');
        }

        const alreadyMember = await this.prisma.company.findFirst({
            where: {
                id: companyId,
                users: {
                    some: { id: userId }
                }
            }
        });

        if (alreadyMember) {
            throw new BadRequestError('User already is a member');
        }

        const assigned = this.prisma.company.update({
            where: { id: companyId },
            data: {
                users: {
                    connect: { id: userId }
                }
            },
            include: {
                users: true
            }
        });

        return assigned as unknown as Company;

    }

    async removeUsersFromCompany(companyId: string, userId: string): Promise<Company> {
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            throw new NotFoundError('user not found')
        }

        const company = await this.findOne(companyId);

        // check if the user is a member of the company
        const isMember = await this.prisma.company.findFirst({
            where: {
                id: company.id,
                users: { some: { id: user.id } }
            }
        });

        if (!isMember) {
            throw new BadRequestError('user does not exist in this company');
        }

        return this.prisma.company.update({
            where: { id: company.id },
            data: {
                users: { disconnect: { id: user.id } }
            },
            include: { users: true }
        }) as unknown as Company;
    }

    async remove(id: string): Promise<{ message: string; }> {
        const company = await this.findOne(id)
        await this.prisma.company.delete({
            where: { id: company.id }
        })

        return { message: 'Successfully Removed' }
    }

}