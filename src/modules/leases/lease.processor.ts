import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { InternalServerError } from "../../common/errors/InternalServerError";
import { PrismaService } from "../../prisma/prisma.service";
import { PdfService } from "../../infrastructure/services/pdf/pdf.service";
import { CloudinaryService } from "../../infrastructure/services/cloudinary/cloudinary.service";
import { Logger } from "@nestjs/common";
import { LeaseFileStatus, LeaseFileType } from "./leases.enum";

type PdfJobData = {
    templateName: string;
    fileName: string;
    leaseId: string;
    pdfData: any;
};

@Processor('lease')
export class LeaseProcessor extends WorkerHost {
    constructor(
        private readonly pdfService: PdfService,
        private readonly cloudinaryService: CloudinaryService,
        private prisma: PrismaService
    ) {
        super();
    }
    private readonly logger = new Logger(LeaseProcessor.name);
    async process(job: Job<PdfJobData>, token?: string) {
        try {
           
            this.logger.log('worker processor started');
            const { pdfData, templateName, fileName, leaseId } = job.data;
            const pdf = await this.pdfService.generatePdf(pdfData, templateName);
            const upload = await this.cloudinaryService.uploadBuffer(pdf, fileName);
            await this.prisma.leaseFile.create({
                data: {
                    fileUrl: upload.secure_url,
                    filePublicId: upload.public_id,
                    leaseId: leaseId,
                    version: upload.version,
                    type: LeaseFileType.GENERATED,
                    status: LeaseFileStatus.DRAFT,
                }
            });
            this.logger.log('worker processor end');
            // switch (job.name) {
            //     case 'generate-lease':
            //         break;
            // }
            
        } catch (error) {
            throw new InternalServerError(error)
        }
    }
}