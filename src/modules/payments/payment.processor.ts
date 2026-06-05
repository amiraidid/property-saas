import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { PdfJobData } from "./payment.interface";
import { InternalServerError } from "../../common/errors/InternalServerError";
import { PrismaService } from "../../prisma/prisma.service";
import { CloudinaryService } from "../../infrastructure/services/cloudinary/cloudinary.service";
import { PdfService } from "../../infrastructure/services/pdf/pdf.service";
import { Logger } from "@nestjs/common";

@Processor('receipt')
export class PaymentProcessor extends WorkerHost {
    constructor(
        private prisma: PrismaService,
        private readonly pdfService: PdfService,
        private readonly cloudinaryService: CloudinaryService,
    ) {
        super()
    }
    private logger = new Logger(PaymentProcessor.name);
    async process(job: Job<PdfJobData>) {
        try {
            switch(job.name) {
                case 'payment-receipt': {
                    this.logger.log(`worker processor started for job ${job.id}`);
                    const { templateName, fileName, paymentId, pdfData } = job.data;
                    const safeFileName = fileName
                        .toLowerCase()
                        .replace(/[^a-z0-9-_]+/g, '-')
                        .replace(/-+/g, '-')
                        .replace(/^-|-$/g, '');

                    const payment = await this.prisma.payment.findUnique({
                        where: { id: paymentId },
                        select: { id: true }
                    });

                    if (!payment) {
                        this.logger.warn(`payment ${paymentId} not found; skipping receipt job ${job.id}`);
                        return;
                    }

                    const existingReceipt = await this.prisma.paymentReceipt.findFirst({
                        where: { paymentId },
                        select: { id: true }
                    });

                    if (existingReceipt) {
                        this.logger.log(`receipt already exists for payment ${paymentId}; skipping job ${job.id}`);
                        return;
                    }

                    const pdf = await this.pdfService.generatePdf(pdfData, templateName);
                    const upload = await this.cloudinaryService.uploadBuffer(pdf, safeFileName);
                    await this.prisma.paymentReceipt.create({
                        data: {
                            Url: upload.secure_url,
                            filePublicId: upload.public_id,
                            version: upload.version,
                            paymentId: paymentId,
                        }
                    });
                    this.logger.log(`worker processor ended for job ${job.id}`);
                    return;
                }

                default:
                    this.logger.warn(`unknown job name ${job.name} on queue receipt`);
                    return;
            }
        } catch (error:any) {
            // const message = error instanceof Error ? error.message : String(error);
            // const stack = error instanceof Error ? error.stack : undefined;
            this.logger.error(`payment receipt job ${job.id} failed: ${error.message}`);
            throw new InternalServerError(error)
        }
    }
}