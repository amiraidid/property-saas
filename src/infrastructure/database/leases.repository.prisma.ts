import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ILeasesRepository } from "../../modules/leases/leases.repository";
import { PrismaService } from "../../prisma/prisma.service";
import { Lease } from "../../modules/leases/lease.entity";
import { User } from "../../modules/users/users.entity";
import { LeaseFileStatus, LeaseFileType, LeaseStatus } from "../../modules/leases/leases.enum";
import { UnitStatus, UnitType } from "../../modules/units/units.enum";
import { CloudinaryService } from "../services/cloudinary/cloudinary.service";
import { PdfService } from "../services/pdf/pdf.service";
import { PdfData } from "../../modules/leases/leases.interface";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { ForbiddenError } from "../../common/errors/ForbiddenError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";

type PdfJobData = {
    templateName: string;
    fileName: string;
    leaseId: string;
    pdfData: any;
};

@Injectable()
export class LeasesRepositoryPrisma implements ILeasesRepository {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinary: CloudinaryService,
        private readonly pdfService: PdfService,
        private eventEmitter: EventEmitter2,
        @InjectQueue('lease') private queue: Queue
    ) { }

    async create(lease: Lease, current: User): Promise<Lease> {
        const leaseContext = await this.prisma.$transaction(async (tx) => {
            //1. first check the existance of tenant and unit
            const tenant = await tx.tenant.findUnique({
                where: { id: lease.tenantId }, include: { leases: true }
            });

            const unit = await tx.unit.findUnique({ where: { id: lease.unitId }, include: { company: true } });

            if (!tenant || !tenant.id) throw new NotFoundError('Tenant not found')
            if (!unit || !unit.id) throw new NotFoundError('unit not found')

            //2. check if the tenant, unit are in the same company with current user
            if (current.companyId !== (tenant.companyId || unit.companyId)) {
                throw new ForbiddenError('Forbidden Resource')
            }

            //3. check if the tenant has any active lease, and if the unit status is vacant
            const activeLease = tenant.leases.map(lease => {
                return lease.status !== LeaseStatus.ACTIVE.toString();
            });
            if (!activeLease) {
                throw new BadRequestError('Sorry, you already have an active lease')
            }

            if (unit.status !== (UnitStatus.VACANT || UnitStatus.LISTED) as unknown) {
                throw new BadRequestError('Unit is not available');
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

            //5. update the unit status to reserved before the approve
            await tx.unit.update({
                where: { id: unit.id },
                data: {
                    status: UnitStatus.RESERVED,
                    type: unit.type as UnitType
                }
            });

            return { crt, tenant, unit }
        });

        const data = this.PdfData(leaseContext);

        // const pdf = await this.pdfService.generatePdf(data, 'lease-doc.ejs');
        // if (!pdf) {
        //     throw new BadRequestError('failed to generate lease document pdf')
        // }

        // const fileName = `Lease_doc-${Date.now().toString()}`
        // const upload = await this.cloudinary.uploadBuffer(pdf, fileName);
        // if (!upload) {
        //     throw new BadRequestError('failed to upload Lease Document');
        // }

        // await this.prisma.leaseFile.create({
        //     data: {
        //         fileUrl: upload.secure_url,
        //         filePublicId: upload.public_id,
        //         leaseId: leaseContext.crt.id,
        //         version: upload.version,
        //         type: LeaseFileType.GENERATED,
        //         status: LeaseFileStatus.DRAFT,
        //     }
        // });

        const jobData: PdfJobData = {
            templateName: 'lease-doc.ejs',
            fileName: `Lease_doc-${Date.now().toString()}`,
            leaseId: leaseContext.crt.id ?? null,
            pdfData: data,
        };

        // const start = performance.now()
        // const end = performance.now()
        // console.log(`Execution time: ${end - start} milliseconds`);
        await this.queue.add('generate-lease', jobData);
        const companyAdmins = await this.prisma.user.findMany({
            where: { companyId: lease.companyId, role: { name: 'ADMIN' } }
        });

        if (!companyAdmins) {
            throw new NotFoundError('Not found any admins for the company')
        }

        for (const admin of companyAdmins) {
            this.eventEmitter.emit('lease.created', {
                current,
                content: `A Lease is been created for the ${leaseContext.tenant.firstName} ${leaseContext.tenant.middleName} \
                for this unit ${leaseContext.unit.unitNumber}`,
                userId: admin.id,
                companyId: lease.companyId,
                isRead: false,
                type: 'Lease Creation'
            });
        }

        return leaseContext.crt as Lease;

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
            if (!lease || !lease.id) throw new NotFoundError('Lease not found')
            if (current.companyId !== lease.companyId) {
                throw new ForbiddenError('Forbidden Resource')
            }

            const adminUser = await tx.user.findUnique({ where: { id: current.id }, include: { role: true } })
            if (adminUser?.role && adminUser?.role.name !== 'ADMIN') {
                throw new ForbiddenError('You don\'t have the permissions to perform this action');
            }

            await tx.unit.update({
                where: { id: lease.unit.id, status: UnitStatus.RESERVED },
                data: {
                    status: UnitStatus.OCCUPIED,
                }
            });

            return await tx.lease.update({
                where: { id: lease.id, status: LeaseStatus.PENDING },
                data: {
                    status: data.status as LeaseStatus as any,
                    comment: data.comment,
                }
            });

        });

        const companyAdmins = await this.prisma.user.findMany({
            where: { companyId: approvedLease.companyId, role: { name: 'ADMIN' } }
        })

        if (!companyAdmins) {
            throw new NotFoundError('Not found any admins for the company')
        }

        for (const admin of companyAdmins) {
            this.eventEmitter.emit('lease.approve', {
                current,
                content: `A Lease is with this ID=${approvedLease.id} is been Approve`,
                userId: admin.id,
                companyId: approvedLease.companyId,
                isRead: false,
                type: 'Lease approve'
            });
        }

        return approvedLease as Lease;
    }

    async disApproveLease(data: { id: string; status: string; comment: string; }, current: User): Promise<Lease> {
        const disApprovedLease = await this.prisma.$transaction(async (tx) => {

            const lease = await tx.lease.findUnique({ where: { id: data.id }, include: { unit: true } });
            if (!lease || !lease.id) throw new NotFoundError('Lease not found')
            if (current.companyId !== lease.companyId) {
                throw new ForbiddenError('Forbidden Resource')
            }

            const adminUser = await tx.user.findUnique({ where: { id: current.id }, include: { role: true } })
            if (adminUser?.role && adminUser?.role.name !== 'ADMIN') {
                throw new ForbiddenError('You don\'t have the permissions to perform this action');
            }


            await tx.unit.update({
                where: { id: lease.unit.id, status: UnitStatus.RESERVED },
                data: {
                    status: UnitStatus.VACANT,
                }
            });

            return await tx.lease.update({
                where: { id: lease.id, status: LeaseStatus.PENDING },
                data: {
                    status: data.status as LeaseStatus as any,
                    comment: data.comment,
                }
            });
        })

        return disApprovedLease as Lease;
    }

    async terminateLease(data: { id: string, comment: string }, current: User): Promise<Lease> {

        const terminatedLease = await this.prisma.$transaction(async (tx) => {
            const lease = await tx.lease.findUnique({
                where: { id: data.id, companyId: current.companyId }
            });
            if (!lease || !lease.id) throw new NotFoundError('lease not found');


            await tx.unit.update({
                where: { id: lease.unitId },
                data: {
                    status: UnitStatus.VACANT
                }
            });

            return await tx.lease.update({
                where: { id: lease.id },
                data: {
                    status: LeaseStatus.TERMINATED,
                    comment: data.comment,
                }
            });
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
            if (!ls || !ls.id) throw new NotFoundError('lease not found');
            if (current.companyId !== ls.companyId) {
                throw new ForbiddenError('Forbidden Resource')
            }

            await tx.lease.update({
                where: { id: ls.id, companyId: current.companyId },
                data: {
                    ...lease
                }
            });

            return ls
        });

        const companyAdmins = await this.prisma.user.findMany({
            where: { companyId: lease.companyId, role: { name: 'ADMIN' } }
        })

        for (const admin of companyAdmins) {
            this.eventEmitter.emit('lease.updated', {
                current,
                content: `A Lease is with this ID=${updatedLease.id} is been updated`,
                userId: admin.id,
                companyId: lease.companyId,
                isRead: false,
                type: 'Lease updated'
            });
        }

        return updatedLease as Lease;
    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        await this.prisma.$transaction(async (tx) => {
            const lease = await tx.lease.findUnique({ where: { id }, include: { leaseFiles: true } });
            if (!lease || !lease.id) throw new NotFoundError('lease not found');

            if (current.companyId !== lease.companyId) {
                throw new ForbiddenError('Forbidden Resource')
            }

            await tx.unit.update({
                where: { id: lease.unitId },
                data: {
                    status: UnitStatus.VACANT,
                }
            });

            // delete the leaseFiles,
            for (const file of lease.leaseFiles) {
                await this.cloudinary.deleteFile(file.filePublicId)
            }

            await tx.lease.delete({
                where: { id: lease.id }
            });
        })

        return { message: 'successfully deleted' }
    }

    async uploadSignedLeaseDoc(id: string, file: Express.Multer.File, current: User): Promise<{ message: string; }> {
        if (!id || !file) throw new NotFoundError('id or file fields are required');
        const lease = await this.prisma.lease.findUnique({
            where: { id }
        });

        if (lease?.companyId !== current.companyId) {
            throw new ForbiddenError("Forbidden Resource")
        }

        const fileString = await this.cloudinary.uploadFile(file);
        if (!fileString) {
            throw new BadRequestError("failed to upload");
        }

        await this.prisma.leaseFile.create({
            data: {
                fileUrl: fileString.secure_url,
                filePublicId: fileString.public_id,
                leaseId: lease.id,
                version: fileString.version,
                type: LeaseFileType.SIGNED,
                status: LeaseFileStatus.SIGNED,
            }
        });

        return { message: "successfully uploaded" }
    }

    async removeLeaseDoc(id: string, fileId: string, current: User): Promise<{ message: string; }> {
        if (!id) throw new NotFoundError('id field is required');

        const leasef = await this.prisma.leaseFile.findUnique({
            where: { id: fileId },
            include: { lease: true }
        })

        if (leasef?.lease.companyId !== current.companyId) {
            throw new ForbiddenError("Forbidden Resource")
        }

        const deleted = await this.cloudinary.deleteFile(leasef.filePublicId);
        if (!deleted) {
            throw new BadRequestError('Failed to deleted this Document')
        }

        await this.prisma.leaseFile.delete({ where: { id: leasef.id } });

        return { message: "successfully removed" }

    }

    private PdfData(leaseContext: any) {
        const pdfData: PdfData = {
            companyName: leaseContext.unit.company.name,
            companyEmail: leaseContext.unit.company.email,
            companyPhone: leaseContext.unit.company.phone,
            companyAddress: leaseContext.unit.company.address || "",
            companyCity: leaseContext.unit.company.city || "",
            companyCountry: leaseContext.unit.company.country || "",

            leaseStartDate: leaseContext.crt.startDate,
            leaseEndDate: leaseContext.crt.endDate,
            leaseStatus: leaseContext.crt.status as LeaseStatus,
            leaseCreatedAt: leaseContext.crt.createdAt,
            leaseUpdatedAt: leaseContext.crt.updatedAt,

            tenantFirstName: leaseContext.tenant.firstName,
            tenantMiddleName: leaseContext.tenant.middleName,
            tenantLastName: leaseContext.tenant.lastName,
            tenantEmail: leaseContext.tenant.email || "",
            tenantPhone: leaseContext.tenant.phone,
            tenantAddress: leaseContext.tenant.address,
            tenantCity: leaseContext.tenant.city,
            tenantNationality: leaseContext.tenant.country,

            unitUnitNumber: leaseContext.unit.unitNumber,
            unitDeposit: leaseContext.unit.deposit as any,
            unitRentAmount: leaseContext.unit.rentAmount as any,
            Unittype: leaseContext.unit.type as UnitType,
        }

        return pdfData;
    }
}