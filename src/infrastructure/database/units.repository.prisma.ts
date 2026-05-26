import { Injectable } from "@nestjs/common";
import { IUnitsRepository } from "../../modules/units/units.repository";
import { PrismaService } from "../../prisma/prisma.service";
import { Unit } from "../../modules/units/units.entity";
import { User } from "../../modules/users/users.entity";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { ForbiddenError } from "../../common/errors/ForbiddenError";

@Injectable()
export class UnitsRepositoryPrisma implements IUnitsRepository {
    constructor(private readonly prisma: PrismaService) {}

    async create(unit: Unit, current: User): Promise<Unit> {
        const property = await this.prisma.property.findUnique({
            where: { id: unit.propertyId }
        });
        
        if (!property) throw new NotFoundError("Property with this Id is not found")
        if (property.companyId !== current.companyId) {
            throw new ForbiddenError("Forbidden Resource")
        }

        const u = await this.prisma.unit.create({
            data: {
                ...unit,
                status: unit.status as any,
                type: unit.type as any,
                rentAmount: unit.rentAmount,
                companyId: current.companyId,
            }
        });

        return u as unknown as Unit;

        
    }

    async createBulk(units: Unit[], current: User): Promise<{ message: string; }> {
        if (!current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        await this.prisma.unit.createMany({
            data: units.map(unit => ({
                ...unit,
                status: unit.status as any,
                type: unit.type as any,
                companyId: current.companyId,
            }))
        });

        return { message: "Successfully inserted units" }
    }

    async findOne(id: string, current: User): Promise<Unit> {

        const unit = await this.prisma.unit.findUnique({
            where: { id }
        });
        if (unit?.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        return unit as unknown as Unit;
    }

    async findAll(page: string, limit: string, current: User): Promise<{ data: Unit[]; total: number; page: number; limit: number; }> {
        const p = parseInt(page) || 1;
        const l = parseInt(limit) || 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.unit.findMany({
                where: { companyId: current.companyId },
                take: l,
                skip: (p - 1) * l,
            }),

            this.prisma.unit.count({
                where: { companyId: current.companyId }
            })
        ]);

        return {
            data: data.map(d => ({
                ...d as unknown as Unit
            })),
            total,
            page: p,
            limit: l
        }
    }

    async update(id: string, unit: Unit, current: User): Promise<Unit> {
        const u = await this.prisma.unit.findUnique({ where: { id } });
        if(!u) throw new NotFoundError("unit not found");
        if (u.companyId !== current.companyId) {
            throw new ForbiddenError("Forbidden Resource")
        }

        const updatedUnit = await this.prisma.unit.update({
            where: { id: unit.id, companyId: current.companyId },
            data: {
                ...unit,
                status: unit.status as any,
                type: unit.type as any,
            }
        });

        return updatedUnit as unknown as Unit;
    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        const unit = await this.prisma.unit.findUnique({ where: { id } });
        if(!unit) throw new NotFoundError("unit not found");
        if (unit.companyId !== current.companyId) {
            throw new ForbiddenError("Forbidden Resource")
        }

        await this.prisma.unit.delete({ where: { id: unit.id } });
        return { message: "successfully removed" }
    }

    
}