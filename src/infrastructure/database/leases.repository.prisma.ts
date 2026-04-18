import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ILeasesRepository } from "../../modules/leases/leases.repository";
import { PrismaService } from "../../prisma/prisma.service";
import { Lease } from "../../modules/leases/lease.entity";
import { User } from "../../modules/users/users.entity";
import { LeaseStatus } from "../../modules/leases/leases.enum";
import { UnitStatus } from "../../modules/units/units.enum";

@Injectable()
export class LeasesRepositoryPrisma implements ILeasesRepository {
    constructor(private readonly prisma: PrismaService) { }

    async create(lease: Lease, current: User): Promise<Lease> {
        const createdLease = await this.prisma.$transaction(async (tx) => {
            //1. first check the existance of tenant and unit
            const tenant = await tx.tenant.findUnique({
                where: { id: lease.tenantId }, include: { leases: true }
            });

            const unit = await tx.unit.findUnique({ where: { id: lease.unitId } });

            if (!tenant || !tenant.id) throw new NotFoundException('Tenant not found')
            if (!unit || !unit.id) throw new NotFoundException('unit not found')

            //2. check if the tenant, unit are in the same company with current user
            if (current.companyId !== (tenant.companyId || unit.companyId)) {
                throw new ForbiddenException('Forbidden Resource')
            }

            //3. check if the tenant has any active lease, and if the unit status is vacant
            const activeLease = tenant.leases.map(lease => {
                return lease.status !== LeaseStatus.ACTIVE.toString();
            });
            if (!activeLease) {
                throw new BadRequestException('Sorry, you already have an active lease')
            }

            if (unit.status !== (UnitStatus.VACANT || UnitStatus.LISTED) as unknown) {
                throw new BadRequestException('Unit is not available');
            }

            //4. now create the lease.
            const crt = await tx.lease.create({
                data: {
                    ...lease,
                    companyId: current.companyId,
                    status: lease.status as any,
                    comment: "waiting to approve"
                }
            });

            //5. update the unit status to occopied
            await tx.unit.update({
                where: { id: unit.id },
                data: {
                    ...unit,
                    status: UnitStatus.RESERVED as any,
                }
            });

            return crt
        });

        return createdLease as Lease;

    }

    async createBulk(leases: Lease[], current: User): Promise<{ message: string; }> {
        for (const lease of leases) {
            await this.create(lease, current)
        }

        return { message: 'successfully inserted multiple leases' }
    }

    async approveLease(data: { id: string, status: string; comment: string }, current: User): Promise<Lease> {
        const approvedLease = await this.prisma.$transaction(async (tx) => {

            const lease = await tx.lease.findUnique({ where: { id: data.id }, include: { unit: true } });
            if (!lease || !lease.id) throw new NotFoundException('Lease not found')
            if (current.companyId !== lease.companyId) {
                throw new ForbiddenException('Forbidden Resource')
            }

            const adminUser = await tx.user.findUnique({ where: { id: current.id }, include: { role: true } })
            if (adminUser?.role && adminUser?.role.name !== 'ADMIN') {
                throw new ForbiddenException('You don\'t have the permissions to perform this action');
            }

            await tx.unit.update({
                where: { id: lease.unit.id, status: UnitStatus.RESERVED },
                data: {
                    status: UnitStatus.OCCUPIED,
                }
            });

            await tx.lease.update({
                where: { id: lease.id, status: LeaseStatus.PENDING },
                data: {
                    status: data.status as LeaseStatus as any,
                    comment: data.comment,
                }
            })

            return lease;

        })

        return approvedLease as Lease;
    }

    async disApproveLease(data: { id: string; status: string; comment: string; }, current: User): Promise<Lease> {
        const disApprovedLease = await this.prisma.$transaction(async (tx) => {

            const lease = await tx.lease.findUnique({ where: { id: data.id }, include: { unit: true } });
            if (!lease || !lease.id) throw new NotFoundException('Lease not found')
            if (current.companyId !== lease.companyId) {
                throw new ForbiddenException('Forbidden Resource')
            }

            const adminUser = await tx.user.findUnique({ where: { id: current.id }, include: { role: true } })
            if (adminUser?.role && adminUser?.role.name !== 'ADMIN') {
                throw new ForbiddenException('You don\'t have the permissions to perform this action');
            }

            await tx.lease.update({
                where: { id: lease.id, status: LeaseStatus.PENDING },
                data: {
                    status: data.status as LeaseStatus as any,
                    comment: data.comment,
                }
            });

            await tx.unit.update({
                where: { id: lease.unit.id, status: UnitStatus.RESERVED },
                data: {
                    status: UnitStatus.VACANT,
                }
            });


            return lease;

        })

        return disApprovedLease as Lease;
    }

    async terminateLease(data: { id: string, comment: string }, current: User): Promise<Lease> {

        const terminatedLease = await this.prisma.$transaction(async (tx) => {
            const lease = await tx.lease.findUnique({
                where: { id: data.id, companyId: current.companyId }
            });
            if (!lease || !lease.id) throw new NotFoundException('lease not found');

            await tx.lease.update({
                where: { id: lease.id },
                data: {
                    status: LeaseStatus.TERMINATED,
                    comment: data.comment,
                }
            });

            await tx.unit.update({
                where: { id: lease.unitId },
                data: {
                    status: UnitStatus.VACANT
                }
            })

            return lease;
        });

        return terminatedLease as Lease;
    }

    async findOne(id: string, current: User): Promise<Lease> {
        const lease = await this.prisma.lease.findUnique({
            where: { id, companyId: current.companyId }
        });

        return lease as Lease;
    }

    async findAll(page: string, limit: string, current: User): Promise<{ data: Lease[]; total: number; page: number; limit: number; }> {
        const p = parseInt(page) || 1;
        const l = parseInt(limit) || 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.lease.findMany({
                where: { companyId: current.companyId },
                take: p,
                skip: (p - 1) * l
            }),

            this.prisma.lease.count({
                where: { companyId: current.companyId }
            })
        ])

        return {
            data: data.map((d) => {
                return d as Lease
            }),
            total,
            page: p,
            limit: l
        }
    }

    async update(id: string, lease: Lease, current: User): Promise<Lease> {
        const updatedLease = await this.prisma.$transaction(async (tx) => {
            const ls = await tx.lease.findUnique({ where: { id } });
            if (!ls || !ls.id) throw new NotFoundException('lease not found');
            if (current.companyId !== ls.companyId) {
                throw new ForbiddenException('Forbidden Resource')
            }

            await tx.lease.update({
                where: { id: ls.id, companyId: current.companyId },
                data: {
                    ...lease
                }
            });

            return ls
        });

        return updatedLease as Lease;
    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        const ls = await this.prisma.lease.findUnique({ where: { id } });
        if (!ls || !ls.id) throw new NotFoundException('lease not found');

        if (current.companyId !== ls.companyId) {
            throw new ForbiddenException('Forbidden Resource')
        }

        await this.prisma.lease.delete({
            where: { id: ls.id }
        });

        return { message: 'successfully deleted' }
    }
}