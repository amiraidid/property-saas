import { Inject, Injectable } from '@nestjs/common';
import { CreatePaymantDto } from './dto/create-paymant.dto';
import { UpdatePaymantDto } from './dto/update-paymant.dto';
import { IPAYMENTS_REPO } from './payments.repository';
import type { IPaymentsRepository } from './payments.repository';
import { User } from '../users/users.entity';
import { Payment } from './payments.entity';
import { InvoiceService } from '../invoice/invoice.service';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { PaymentStatus } from './payments.enum';

@Injectable()
export class PaymantsService {
  constructor(
    @Inject(IPAYMENTS_REPO)
    private readonly paymentRepo: IPaymentsRepository,
    private readonly invoiceService: InvoiceService
  ) { }

  async create(dto: CreatePaymantDto, current: User) {
    const invoice = await this.invoiceService.findOne(dto.invoiceId, current);
    if (!invoice || !invoice.id) throw new NotFoundError('Invoice not found');
    if (!invoice.tenantId || !invoice.leaseId) throw new NotFoundError('Invoice doesn\'t have Tenant or Lease ids');

    const receipt = `reciept-#${Math.floor(Math.random() * 9999)}`;

    if (dto.amount <= 0) {
      throw new BadRequestError('the amount is not sufficient')
    }

    const data: Payment = {
      amount: dto.amount,
      dueDate: invoice.dueDate,
      leaseId: invoice.leaseId,
      paymentMethodId: dto.paymentMethodId,
      receiptNumber: receipt,
      status: PaymentStatus.COMPLETED,
      tenantId: invoice.tenantId,
      companyId: current.companyId,
      invoiceId: dto.invoiceId
    }

    return this.paymentRepo.create(data, current)
  }

  async createBulk(dtos: CreatePaymantDto[], current: User) {
    const data: Payment[] = [];
    for (const dto of dtos) {
      const invoice = await this.invoiceService.findOne(dto.invoiceId, current);
      if (!invoice || !invoice.id) throw new NotFoundError('Invoice not found');
      if (!invoice.tenantId || !invoice.leaseId) throw new NotFoundError('Invoice doesn\'t have Tenant or Lease ids');

      data.push({
        amount: dto.amount,
        dueDate: invoice.dueDate,
        leaseId: invoice.leaseId,
        paymentMethodId: dto.paymentMethodId,
        status: PaymentStatus.COMPLETED,
        receiptNumber: `reciept-#${Math.floor(Math.random() * 999)}`,
        tenantId: invoice.tenantId,
        companyId: current.companyId,
        invoiceId: dto.invoiceId
      });
    }
    return this.paymentRepo.createBulk(data, current);
  }

  findAll(page: string, limit: string, current: User) {
    return this.paymentRepo.findAll(page, limit, current)
  }

  findOne(id: string, current: User) {
    return this.paymentRepo.findOne(id, current)
  }

  async update(id: string, dto: UpdatePaymantDto, current: User) {
    const payment = await this.findOne(id, current);
    if (!payment || !payment.id) throw new NotFoundError('payment not found');

    const data: Payment = {
      amount: dto.amount || payment.amount,
      dueDate: dto.dueDate || payment.dueDate,
      // paidMonth: payment.paidMonth || new Date(dto.paidMonth),
      leaseId: dto.leaseId || payment.leaseId,
      paymentMethodId: dto.paymentMethodId || payment.paymentMethodId,
      receiptNumber: payment.receiptNumber,
      status: payment.status || dto.status,
      tenantId: dto.tenantId || payment.tenantId,
      companyId: current.companyId,
      invoiceId: dto.invoiceId
    }

    return this.paymentRepo.update(payment.id, data, current)
  }

  async remove(id: string, current: User) {
    const payment = await this.findOne(id, current);
    if (!payment || !payment.id) throw new NotFoundError('payment not found');

    return this.paymentRepo.remove(payment.id, current)
  }

  async generatePaymentFile(paymentId: string, current: User) {
    return this.paymentRepo.generatePaymentReceiptFile(paymentId, current)
  }

  async uploadFile(paymentId: string, file: Express.Multer.File, current: User) {
    return this.paymentRepo.uploadSignedPaymentReceiptFile(paymentId, file, current)
  }

  async removePaymentFile(receiptId: string, current: User) {
    return this.paymentRepo.removePaymentReceiptFile(receiptId, current);
  }
}
