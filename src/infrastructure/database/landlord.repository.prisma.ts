import { Injectable } from "@nestjs/common";
import { ILandlordRepository } from "../../modules/landlords/landlords.repository";
import { Landlord } from "../../modules/landlords/landlords.entity";
import { PrismaService } from "../../prisma/prisma.service";
import { User } from "../../modules/users/users.entity";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { ForbiddenError } from "../../common/errors/ForbiddenError";
import { BadRequestError } from "../../common/errors/BadRequestError";

@Injectable()
export class LandlordRepositoryPrisma implements ILandlordRepository {
    constructor(private readonly prisma: PrismaService) { }

    async create(landlord: Landlord, current: User): Promise<Landlord> {
        if (!current.companyId) {
            throw new ForbiddenError("Sorry, you don\'t have permission to perform this action")
        }

        const c = await this.prisma.landlord.create({
            data: {
                ...landlord,
                companyId: current.companyId
            }
        });
        if (!c) {
            throw new BadRequestError('failed to create')
        }

        return c as Landlord;
    }

    async createBulk(landlord: Landlord[], current: User): Promise<{ message: string; }> {
        if (!current.companyId) {
            throw new ForbiddenError("Sorry, you don\'t have permission to perform this action")
        }

        const c = await this.prisma.landlord.createMany({
            data: landlord,
        });

        if (!c) {
            throw new BadRequestError('failed to create')
        }

        return { message: "Successfully Added Landlords" };

    }

    async update(id: string, landlord: Landlord, current: User): Promise<Landlord> {
        if (!current || !current.id) {
            throw new NotFoundError('make login first');
        }
        
        const lnd = await this.findOne(id, current);
        if (current.companyId !== lnd.companyId) {
            throw new ForbiddenError('Sorry, you don\'t have permission to perform this action')
        }

        const upd = await this.prisma.landlord.update({
            where: { id: lnd.id},
            data: landlord
        });
        if (upd) {
            throw new BadRequestError('failed to update')   
        }

        return upd as Landlord;

    }

    async findOne(id: string, current: User): Promise<Landlord> {
        const landlord= await this.prisma.landlord.findUnique({where: { id } })

        if (landlord?.companyId !== current.companyId) {
            throw new ForbiddenError("Sorry, you don\'t have the access to this resource")
        }
        
        return landlord as Landlord;

    }

    async findAll(page: string, limit: string, current: User): Promise<{ data: Landlord[], total: number, page: number, limit: number}> {
        const p = parseInt(page) || 1;
        const l = parseInt(limit) || 10;

        if (!current || !current.companyId) {
            throw new NotFoundError("current not found")
        }

        const [data, total] = await this.prisma.$transaction([
            this.prisma.landlord.findMany({
                where: { companyId: current.companyId },
                take: l,
                skip: (p-1) * l,
            }),
            this.prisma.landlord.count({
                where: { companyId: current.companyId }
            })

        ]) 


        return {
            data: data.map(d => ({
                ...d,
                email: d.email || ''
            })),
            total,
            page: p,
            limit: l
        };
    }
    
    async remove(id: string, current: User): Promise<{ message: string; }> {
        const landlord = await this.findOne(id, current);

        if (current.companyId !== landlord.companyId) {
            throw new ForbiddenError("Sorry, you don\'t have permission to perform this action")
        }

        await this.prisma.landlord.delete({ where: { id: landlord.id } });
        return { message: "Successfully removed" }
    }

}