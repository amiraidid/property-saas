import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { InternalServerError } from "../../common/errors/InternalServerError";
import { PrismaService } from "../../prisma/prisma.service";
import { PdfService } from "../../infrastructure/services/pdf/pdf.service";
import { CloudinaryService } from "../../infrastructure/services/cloudinary/cloudinary.service";
import { Logger } from "@nestjs/common";

type PdfJobData = {
    templateName: string;
    fileName: string;
    invoiceId: string;
    pdfData: Record<string, unknown>;
};

@Processor('invoice')
export class InvoiceProcessor extends WorkerHost {
    constructor(
        private readonly pdfService: PdfService,
        private readonly cloudinaryService: CloudinaryService,
        private prisma: PrismaService
    ) {
        super();
    }
    private readonly logger = new Logger(InvoiceProcessor.name);
    async process(job: Job<PdfJobData>, token?: string) {
        try {
            this.logger.log('worker processor started');
            switch (job.name) {
                case 'generate-invoice':
                    const { pdfData, templateName, fileName, invoiceId } = job.data;
                    const pdf = await this.pdfService.generatePdf(pdfData, templateName);
                    const upload = await this.cloudinaryService.uploadBuffer(pdf, fileName);
                    await this.prisma.invoiceFile.create({
                        data: {
                            fileUrl: upload.secure_url,
                            filePublicId: upload.public_id,
                            version: upload.version,
                            invoiceId: invoiceId
                        }
                    });
                    this.logger.log('worker processor end');
                    break;
            }
        } catch (error) {
            throw new InternalServerError(error)
        }
    }
}