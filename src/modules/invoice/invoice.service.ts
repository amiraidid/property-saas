import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { UpdateInvoiceDto } from './dto/update-invoice.dto';
import type { INvoiceRepository } from './invoice.repository';
import { INVOICE_REPO } from './invoice.repository';
import { User } from '../users/users.entity';
import { Invoice } from './invoice.entity';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class InvoiceService {
  constructor(
    @Inject(INVOICE_REPO)
    private readonly invoiceRepo: INvoiceRepository
  ) {}

  create(dto: CreateInvoiceDto, current: User) {
    const invNumber = `Inv-${Math.floor(Math.random() * 99999)}`;
    const data: Invoice = {
      invoiceNumber: invNumber,
      dueDate: new Date(dto.dueDate),
      leaseId: dto.leaseId,
      tenantId: dto.tenantId,
      items: dto?.items?.map((d) => ({
        totalAmount: d.totalAmount,
        type: d.type,
        description: d.description
      })) as Invoice['items'],
      transactionId: dto.transactionId || undefined,
      companyId: current.companyId,
      status: dto.status,
    }

    return this.invoiceRepo.create(data, current);
  }

  createBulk(dtos: CreateInvoiceDto[], current: User) {
    const data: Invoice[] = dtos.map((dto) => ({
      invoiceNumber: `Inv-${Math.floor(Math.random() * 99999)}`,
      dueDate: dto.dueDate,
      leaseId: dto.leaseId,
      tenantId: dto.tenantId,
      items: dto.items.map((d) => ({
        totalAmount: d.totalAmount,
        type: d.type,
        description: d.description
      })) as Invoice['items'],
      transactionId: dto.transactionId || undefined,
      companyId: current.companyId,
      status: dto.status,
    }));
    return this.invoiceRepo.createBulk(data, current)
  }

  findAll(page: string, limit: string, current: User) {
    return this.findAll(page, limit, current)
  }

  findOne(id: string, current: User) {
    return this.invoiceRepo.findOne(id, current)
  }

  async update(id: string, dto: UpdateInvoiceDto, current: User) {
    const invoice = await this.findOne(id, current);
    if (!invoice || !invoice.id) {
      throw new NotFoundError('invoice not found')
    }

    const data: Invoice = {
      invoiceNumber: invoice.invoiceNumber,
      dueDate: dto.dueDate || invoice.dueDate,
      leaseId: dto.leaseId || invoice.leaseId,
      tenantId: dto.tenantId || invoice.tenantId,
      items: dto.items
        ? (dto.items.map((d) => ({
            totalAmount: d.totalAmount,
            type: d.type,
            description: d.description
          })) as Invoice['items'])
        : invoice.items, 
      transactionId: dto.transactionId || invoice.transactionId,
      companyId: invoice.companyId,
      status: dto.status || invoice.status,
    }

    return this.invoiceRepo.update(invoice.id, data, current);
  }

  async remove(id: string, current: User) {
    const invoice = await this.findOne(id, current);
    if (!invoice || !invoice.id) {
      throw new NotFoundError('invoice not found')
    }

    return this.invoiceRepo.remove(invoice.id, current)
  }

  uploadFile(id:string, file: Express.Multer.File, current: User) {
    return this.invoiceRepo.uploadInvoiceFile(id, file, current)
  }

  removeFile(id:string, fileId: string, current: User) {
    return this.invoiceRepo.removeInvoiceFile(id, fileId, current)
  }

}
