import { Injectable } from "@nestjs/common";
import { INvoiceRepository } from "../../modules/invoice/invoice.repository";
import { PrismaService } from "../../prisma/prisma.service";
import { Invoice } from "../../modules/invoice/invoice.entity";
import { User } from "../../modules/users/users.entity";
import { InvoiceStatus, InvoiceType } from "../../modules/invoice/invoice.enum";
import { PdfService } from "../services/pdf/pdf.service";
import { PdfData } from "../../modules/leases/leases.interface";
import { LeaseStatus } from "../../modules/leases/leases.enum";
import { CloudinaryService } from "../services/cloudinary/cloudinary.service";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { ForbiddenError } from "../../common/errors/ForbiddenError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";

type PdfJobData = {
    templateName: string;
    fileName: string;
    invoiceId: string;
    pdfData: ReturnType<InvoiceRepositoryPrisma['pdf']>;
};

@Injectable()
export class InvoiceRepositoryPrisma implements INvoiceRepository {
    constructor(
        private readonly prisma: PrismaService,
        private readonly pdfService: PdfService,
        private readonly cloudinaryService: CloudinaryService,
        @InjectQueue('invoice') private queue: Queue
    ) { }

    async create(invoice: Invoice, current: User): Promise<Invoice> {
        const createdInvoice = await this.prisma.$transaction(async (tx) => {
            // check if the tenantId or the leaseId is exists
            const tenant = invoice.tenantId ? await tx.tenant.findUnique({
                where: { id: invoice.tenantId }, include: { leases: true }
            }) : null;

            const lease = invoice.leaseId ?
                await tx.lease.findUnique({ where: { id: invoice.leaseId }, include: { unit: true } }) : null;

            if (lease && lease.status === LeaseStatus.PENDING || lease && lease.status == LeaseStatus.DRAFT) {
                throw new BadRequestError('This Lease haven\'t Started Yet, or still waiting to be approved')
            }

            for (const item of invoice.items) {
                if (item.type === InvoiceType.RENT) {
                    if (!tenant || !lease) {
                        throw new ForbiddenError('Forbidden Resource')
                    }

                    // check if the tenant's lease is same with provided lease, and make sure that lease is active
                    const tenantLease = tenant.leases.map(l => {
                        return l.id === lease.id && l.status === LeaseStatus.ACTIVE
                    });

                    if (!tenantLease) {
                        throw new BadRequestError('The Lease is not active at moment');
                    }

                    if (current.companyId !== tenant.companyId
                        || current.companyId !== lease.companyId
                        || tenant.companyId !== lease.companyId
                    ) {
                        throw new ForbiddenError('Forbidden Resource')
                    }

                    // check if the dueData is in the range of the lease
                    const due = new Date(invoice.dueDate).getTime();
                    const start = new Date(lease.startDate).getTime();
                    const end = new Date(lease.endDate).getTime();


                    if (start > due || due > end) {
                        throw new BadRequestError('Due date out of lease range');
                    }

                }
            }

            const crtInv = await tx.invoice.create({
                data: {
                    ...invoice,
                    dueDate: new Date(invoice.dueDate),
                    items: {
                        create: invoice.items.map((item) => ({
                            type: item.type,
                            totalAmount: item.totalAmount,
                            description: item.description || undefined
                        }))
                    }
                },
                include: { company: true, items: true }
            });

            return { crtInv, tenant, lease }
        });

        const tnant = {
            tenantEmail: createdInvoice.tenant && createdInvoice.tenant?.email,
            tenantPhone: createdInvoice.tenant && createdInvoice.tenant?.phone,
            fullName: createdInvoice.tenant &&
                createdInvoice.tenant.firstName + ' ' + createdInvoice.tenant.middleName,
        }
        const pdfData = this.pdf(createdInvoice.crtInv, tnant, createdInvoice.lease);
        const jobData: PdfJobData = {
            templateName: 'invoice-doc.ejs',
            fileName: `invoice-${createdInvoice.crtInv.invoiceNumber}`,
            invoiceId: createdInvoice.crtInv.id,
            pdfData,
        };

        // const pdf = await this.pdfService.generatePdf(pdfData, 'invoice-doc.ejs');
        // if (!pdf) {
        //     throw new BadRequestError('failed to generate lease document pdf')
        // }

        // const fileName = `invoice_document-${Date.now().toString()}`
        // const upload = await this.cloudinaryService.uploadBuffer(pdf, fileName);
        // if (!upload) {
        //     throw new BadRequestError('failed to upload Lease Document');
        // }

        await this.queue.add('generate-invoice', jobData)

        // await this.prisma.invoiceFile.create({
        //     data: {
        //         fileUrl: upload.secure_url,
        //         filePublicId: upload.public_id,
        //         version: upload.version,
        //         invoiceId: createdInvoice.crtInv.id
        //     }
        // });
        
        return createdInvoice.crtInv as unknown as Invoice;
    }

    async createBulk(invoices: Invoice[], current: User): Promise<{ message: string; }> {
        for (const invoice of invoices) {
            if (invoices.length !== 0) {
                await this.create(invoice, current);
            }
        }

        return { message: "inserted successfully" }
    }

    async findOne(id: string, current: User): Promise<Invoice> {
        const invoice = await this.prisma.invoice.findUnique({
            where: { id, companyId: current.companyId },
            include: { invoiceFiles: true, items: true }
        });

        if (!invoice) {
            throw new NotFoundError('Invoice is not found')
        }

        return invoice as unknown as Invoice;
    }

    async findAll(page: string, limit: string, current: User): Promise<{ data: Invoice[]; total: number; page: number; limit: number; }> {
        const p = parseInt(page) | 1;
        const l = parseInt(limit) | 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.invoice.findMany({
                where: { companyId: current.companyId },
                include: { invoiceFiles: true, items: true }
            }),

            this.prisma.invoice.count({
                where: { companyId: current.companyId }
            })
        ]);

        const normalizedData = data.map((d) => ({
            ...d,
            status: d.status as InvoiceStatus,
            items: d.items.map((item) => ({
                type: item.type,
                totalAmount: Number(item.totalAmount),
                description: item.description || undefined
            }))
        }));

        return {
            data: normalizedData as unknown as Invoice[],
            total,
            page: p,
            limit: l
        }
    }

    async update(id: string, invoice: Invoice, current: User): Promise<Invoice> {
        const inv = await this.findOne(id, current);

        const updatedInvoice = await this.prisma.invoice.update({
            where: { id: inv.id, companyId: current.companyId },
            data: {
                ...invoice,
                dueDate: new Date(invoice.dueDate),
                status: invoice.status as InvoiceStatus,
                items: {
                    update: invoice.items.map(item => ({
                        where: { id: item.id },
                        data: {
                            type: item.type,
                            totalAmount: item.totalAmount,
                            description: item.description
                        }
                    }))
                },
            },
            include: { items: true, invoiceFiles: true }
        });

        if (!updatedInvoice) {
            throw new BadRequestError('Failed to update Invoice')
        }

        return updatedInvoice as unknown as Invoice;

    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        const inv = await this.prisma.invoice.findUnique({
            where: { id, companyId: current.companyId },
            include: { items: true, invoiceFiles: true }
        });

        if (!inv || !inv.id) {
            throw new NotFoundError('Invoice is not found')
        }

        const files = inv?.invoiceFiles || []

        for (const file of files) {
            if (file) {
                await this.cloudinaryService.deleteFile(file.filePublicId);
            }
        }

        const removedInvoice = await this.prisma.invoice.delete({
            where: { id: inv.id }
        });

        if (!removedInvoice) {
            throw new BadRequestError('Failed to remove the invoice')
        }

        return { message: "successfully deleted" }
    }

    async uploadInvoiceFile(invoiceId: string, file: Express.Multer.File, current: User): Promise<Invoice> {
        const invoice = await this.prisma.invoice.findUnique({
            where: { id: invoiceId, companyId: current.companyId },
            include: { invoiceFiles: true }
        });

        if (!invoice || !invoice.id) throw new NotFoundError('invoice not found');
        const upload = await this.cloudinaryService.uploadFile(file);
        if (!upload) {
            throw new BadRequestError('failed to upload Lease Document');
        }

        const invFile = await this.prisma.invoiceFile.create({
            data: {
                fileUrl: upload.secure_url,
                filePublicId: upload.public_id,
                version: upload.version,
                invoiceId: invoice.id
            }
        });

        if (!invFile) {
            throw new BadRequestError('Failed to upload')
        }

        return this.prisma.invoice.findUnique({
            where: { id: invoice.id, companyId: current.companyId }
        }) as unknown as Invoice;
    }
    async removeInvoiceFile(invoiceId: string, fileId: string, current: User): Promise<Invoice> {
        const invoice = await this.prisma.invoice.findUnique({
            where: { id: invoiceId, companyId: current.companyId },
            include: { invoiceFiles: true }
        });

        if (!invoice || !invoice.id) throw new NotFoundError('invoice not found');

        const files = invoice.invoiceFiles || [];
        for (const file of files) {
            if (file.filePublicId === fileId) {
                await this.cloudinaryService.deleteFile(file.filePublicId);
                await this.prisma.invoiceFile.delete({
                    where: { id: file.id }
                })
            }
        }

        return this.prisma.invoice.findUnique({
            where: { id: invoice.id, companyId: current.companyId }
        }) as unknown as Invoice;
    }

    private pdf(invoice: any, tenant: any, lease: any) {
        return {
            companyName: invoice.company.name,
            companyEmail: invoice.company.email,
            companyPhone: invoice.company.phone,
            companyAddress: invoice.company.address || "",
            companyCity: invoice.company.city || "",
            companyCountry: invoice.company.country || "",

            invoiceNumber: invoice.invoiceNumber,
            issueDate: invoice.issueDate,
            dueDate: invoice.dueDate,
            status: invoice.status,
            items: invoice.items.map(item => ({
                type: item.type,
                totalAmount: item.totalAmount,
                description: item.description || undefined
            })),

            tenantName: tenant.fullName || null,
            tenantEmail: tenant?.tenantEmail || null,
            tenantPhone: tenant?.tenantPhone || null,
            unitNumber: lease?.unit.unitNumber || null,
            leaseId: lease?.id || null
        }
    }


    // cron jobs to automatically generate invoices for unpaid leases
}