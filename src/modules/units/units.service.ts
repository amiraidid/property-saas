import { Inject, Injectable } from '@nestjs/common';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';
import type { IUnitsRepository } from './units.repository';
import { IUNITS_REPO } from './units.repository';
import { User } from '../users/users.entity';
import { Unit } from './units.entity';
import { UnitStatus, UnitType } from './units.enum';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { ForbiddenError } from '../../common/errors/ForbiddenError';

@Injectable()
export class UnitsService {
  constructor(@Inject(IUNITS_REPO) private readonly unitRepo: IUnitsRepository) { }

  create(dto: CreateUnitDto, current: User) {
    // const unitNumber = `unit-${Math.floor(Math.random()) * 1000}`
    const data: Unit = {
      unitNumber: dto.unitNumber,
      bedrooms: dto.bedrooms,
      bathrooms: dto.bathrooms,
      sizeSqFt: dto.sizeSqFt,
      comment: dto.comment,
      floor: dto.floor,
      deposit: dto.deposit,
      rentAmount: dto.rentAmount,
      companyId: current.companyId,
      propertyId: dto.propertyId,
      status: dto.status as UnitStatus,
      type: dto.type as UnitType,
    }

    return this.unitRepo.create(data, current);
  }

  createBulk(dtos: CreateUnitDto[], current: User) {
    const data: Unit[] = dtos.map(dto => ({
      unitNumber: dto.unitNumber,
      bedrooms: dto.bedrooms,
      bathrooms: dto.bathrooms,
      sizeSqFt: dto.sizeSqFt,
      comment: dto.comment,
      floor: dto.floor,
      deposit: dto.deposit,
      rentAmount: dto.rentAmount,
      companyId: current.companyId,
      propertyId: dto.propertyId,
      status: dto.status as UnitStatus,
      type: dto.type as UnitType,
    }));

    return this.unitRepo.createBulk(data, current);
  }

  findAll(page: string, limit: string, current: User) {
    return this.unitRepo.findAll(page, limit, current)
  }

  findOne(id: string, current: User) {
    return this.unitRepo.findOne(id, current)
  }

  async update(id: string, dto: UpdateUnitDto, current: User) {
    const unit = await this.findOne(id, current);
    if (!unit.id) throw new NotFoundError('provided unit id does not exist'); 

    if (current.companyId !== unit.companyId) {
      throw new ForbiddenError('Forbidden Resource')
    }

    const data: Unit = {
      unitNumber: dto.unitNumber || unit.unitNumber,
      bedrooms: dto.bedrooms || unit.bedrooms,
      bathrooms: dto.bathrooms || unit.bathrooms,
      sizeSqFt: dto.sizeSqFt || unit.sizeSqFt,
      comment: dto.comment || unit.comment,
      floor: dto.floor || unit.floor,
      deposit: dto.deposit || unit.deposit,
      rentAmount: dto.rentAmount || unit.rentAmount, 
      companyId: current.companyId,
      propertyId: dto.propertyId || unit.propertyId,
      status: (dto.status || unit.status) as UnitStatus,
      type: (dto.type || unit.type) as UnitType,
    }

    return this.unitRepo.update(unit.id, data, current)
  }

  async remove(id: string, current: User) {
    const unit = await this.findOne(id, current);
    if (!unit.id) throw new NotFoundError('provided unit id does not exist'); 

    if (current.companyId !== unit.companyId) {
      throw new ForbiddenError('Forbidden Resource')
    }

    await this.unitRepo.remove(unit.id, current);

    return { message: "Successfully Deleted" }
  }
}
