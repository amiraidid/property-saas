import { Module } from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { InvoiceController } from './invoice.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { INVOICE_REPO } from './invoice.repository';
import { InvoiceRepositoryPrisma } from '../../infrastructure/database/invoice.repository.prisma';
import { PdfModule } from '../../infrastructure/services/pdf/pdf.module';
import { CloudinaryModule } from '../../infrastructure/services/cloudinary/cloudinary.module';
import { BullModule } from '@nestjs/bullmq';
import { InvoiceProcessor } from './invoice.processor';

@Module({
  imports: [
    PrismaModule, 
    PdfModule, 
    CloudinaryModule, 
    BullModule.registerQueue({ name: 'invoice' })
  ],
  controllers: [InvoiceController],
  providers: [
    InvoiceService,
    {
      provide: INVOICE_REPO,
      useClass: InvoiceRepositoryPrisma
    },
    InvoiceProcessor
  ],
  exports: [InvoiceService]
})
export class InvoiceModule {}
