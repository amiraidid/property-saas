import { Module } from '@nestjs/common';
import { PaymantsService } from './payments.service';
import { PaymantsController } from './payments.controller';
import { PrismaModule } from '../../prisma/prisma.module';
import { IPAYMENTS_REPO } from './payments.repository';
import { PaymentsRepositoryPrisma } from '../../infrastructure/database/payments.repository.prisma';
import { InvoiceModule } from '../invoice/invoice.module';
import { BullModule } from '@nestjs/bullmq';
import { CloudinaryModule } from '../../infrastructure/services/cloudinary/cloudinary.module';
import { PdfModule } from '../../infrastructure/services/pdf/pdf.module';
import { PaymentProcessor } from './payment.processor';

@Module({
  imports: [
    PrismaModule, 
    CloudinaryModule, 
    PdfModule, 
    InvoiceModule, 
    BullModule.registerQueue({ name: 'receipt' }),
  ],
  controllers: [PaymantsController],
  providers: [
    PaymantsService,
    PaymentProcessor,
    {
      provide: IPAYMENTS_REPO,
      useClass: PaymentsRepositoryPrisma
    }
  ],
})
export class PaymantsModule {}
