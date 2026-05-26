import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { IPropertyRepository } from "../../modules/properties/properties.repository";
import { Property } from "../../modules/properties/properties.entity";
import { User } from "../../modules/users/users.entity";
import { ForbiddenError } from "../../common/errors/ForbiddenError";

@Injectable()
export class PropertyRepositoryPrisma implements IPropertyRepository {
    constructor (private readonly prisma: PrismaService) {}
    async create(property: Property, current: User): Promise<Property> {
        if (!current.companyId) {
            throw new ForbiddenError('Sorry, you don\'t have permission to access this resource')
        }

        const p = await this.prisma.property.create({
            data: {
                ...property,
                companyId: current.companyId,
                units: undefined
            },
        });

        return p as Property;
    }

    async createBulk(properties: Property[], current: User): Promise<{ message: string; }> {
        if (!current.companyId) {
            throw new ForbiddenError('Sorry, you don\'t have permission to access this resource')
        }

        await this.prisma.property.createMany({
            data: properties
        });

        return { message: "Successfully inserted multiple properties" }
    }

    async findOne(id: string, current: User): Promise<Property> {
        if (!current.companyId) {
            throw new ForbiddenError('Sorry, you don\'t have permission to access this resource')
        }

        const property = await this.prisma.property.findUnique({
            where: { id }
        });

        if (property?.companyId !== current.companyId) {
            throw new ForbiddenError('Sorry, you don\'t have permission to access this resource')
        }

        return property as Property;
    }

    async findAll(page: string, limit: string, current: User): Promise<{ data: Property[]; total: number; page: number; limit: number; }> {
        if (!current.companyId) {
            throw new ForbiddenError('Sorry, you don\'t have permission to access this resource')
        }

        const p = parseInt(page) || 1;
        const l = parseInt(limit) || 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.property.findMany({
                where: { companyId: current.companyId },
                take: l,
                skip: (p - 1) * l,
            }),

            this.prisma.property.count({
                where: { companyId: current.companyId }
            })
        ]);

        return {
            data: data.map((item) => ({
                ...item,
                description: item.description ?? ""
            })) as Property[],
            total,
            page: p,
            limit: l
        }
    }

    async update(id: string, property: Property, current: User): Promise<Property> {
        const p = await this.prisma.property.findUnique({ where: {id} });
        if (p?.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        const updatedProperty = await this.prisma.property.update({
            where: { id: p.id},
            data: property
        });

        return updatedProperty as Property;
    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        const p = await this.prisma.property.findUnique({ where: {id} });
        if (p?.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        await this.prisma.property.delete({
            where: { id: p.id }
        });

        return { message: "Successfully Deleted" }
    }
}