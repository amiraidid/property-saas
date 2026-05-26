import { Inject, Injectable } from '@nestjs/common';
import { CreateLeaseDto } from './dto/create-lease.dto';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import type { ILeasesRepository } from './leases.repository';
import { ILEASES_REPO } from './leases.repository';
import { User } from '../users/users.entity';
import { Lease } from './lease.entity';
import { LeaseStatus } from './leases.enum';
import { LeaseApproveDto } from './dto/lease-approve.dto';
import { TerminateLeaseDto } from './dto/terminate-lease.dto';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class LeasesService {
  constructor(@Inject(ILEASES_REPO) private readonly leasesRepo: ILeasesRepository) { }

  create(dto: CreateLeaseDto, current: User) {
    const data: Lease = {
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
      companyId: current.companyId,
      status: LeaseStatus.PENDING,
      comment: dto.comment,
      tenantId: dto.tenantId,
      unitId: dto.unitId,
    }

    return this.leasesRepo.create(data, current);
  }

  createBulk(dtos: CreateLeaseDto[], current: User) {
    const data: Lease[] = dtos.map((dto) => ({
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
      companyId: current.companyId,
      status: LeaseStatus.PENDING,
      comment: dto.comment,
      tenantId: dto.tenantId,
      unitId: dto.unitId,
    }));

    return this.leasesRepo.createBulk(data, current);
  }

  findAll(page: string, limit: string, current: User) {
    return this.leasesRepo.findAll(page, limit, current);
  }

  findOne(id: string, current: User) {
    return this.leasesRepo.findOne(id, current)
  }

  approve(dto: LeaseApproveDto, current: User) {
    return this.leasesRepo.approveLease(dto, current)
  }

  disApprove(dto: LeaseApproveDto, current: User) {
    return this.leasesRepo.disApproveLease(dto, current)
  }

  terminate(dto: TerminateLeaseDto, current: User) {
    return this.leasesRepo.terminateLease(dto, current)
  }

  async update(id: string, dto: UpdateLeaseDto, current: User) {
    const lease = await this.findOne(id, current);
    if(!lease || !lease.id) throw new NotFoundError('Lease not found')
    
    const data: Lease = {
      startDate: dto.startDate ? new Date(dto.startDate) : lease.startDate,
      endDate: dto.endDate ? new Date(dto.endDate) : lease.endDate,
      companyId: current.companyId,
      status: lease.status,
      comment: dto.comment || lease.comment,
      tenantId: dto.tenantId || lease.tenantId,
      unitId: dto.unitId || lease.unitId,
    }

    return this.leasesRepo.update(lease.id, data, current)
  }

  async remove(id: string, current: User) {
    const lease = await this.findOne(id, current);
    if(!lease || !lease.id) throw new NotFoundError('Lease not found')
    return this.leasesRepo.remove(lease.id, current)
  }

  uploadDoc(id: string, file: Express.Multer.File, current: User) {
    return this.leasesRepo.uploadSignedLeaseDoc(id, file, current);
  }

  removeDocument(id: string, fileId: string, current: User) {
    return this.leasesRepo.removeLeaseDoc(id, fileId, current);
  }

  // write a function that notifies the company if a lease's endDate is approaching, 
  // like when it has only 10 days, send a notification to the company, then repeat that note after 5days
  


}
