import { Inject, Injectable } from '@nestjs/common';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { IPROPERTY_REPO } from './properties.repository';
import type { IPropertyRepository } from './properties.repository';
import { User } from '../users/users.entity';
import { Property } from './properties.entity';
import { PropertyType } from './properties.enum';
import { NotFoundError } from '../../common/errors/NotFoundError';

@Injectable()
export class PropertiesService {
  constructor(
    @Inject(IPROPERTY_REPO)
    private readonly propertyRepo: IPropertyRepository
  ) { }

  create(dto: CreatePropertyDto, current: User) {
    const data: Property = {
      name: dto.name,
      description: dto.description,
      city: dto.city,
      address: dto.address,
      state: dto.state,
      amenities: dto.amenities,
      companyId: current.companyId,
      landLordId: dto.landLordId,
      propertyType: dto.propertyType as PropertyType,
      yearBuilt: dto.yearBuilt
    }

    return this.propertyRepo.create(data, current);
  }

  createBulk(dtos: CreatePropertyDto[], current: User) {
    const data: Property[] = dtos.map(dto => ({
      name: dto.name,
      description: dto.description,
      city: dto.city,
      address: dto.address,
      state: dto.state,
      amenities: dto.amenities,
      companyId: current.companyId,
      landLordId: dto.landLordId,
      propertyType: dto.propertyType as PropertyType,
      yearBuilt: dto.yearBuilt
    }));

    return this.propertyRepo.createBulk(data, current);
  }

  findAll(page: string, limit: string, current: User) {
    return this.propertyRepo.findAll(page, limit, current);
  }

  findOne(id: string, current: User) {
    return this.propertyRepo.findOne(id, current);
  }

  async update(id: string, dto: UpdatePropertyDto, current: User) {
    const property = await this.findOne(id, current);
    if (!property || !property.id) throw new NotFoundError('property not found')
    const data: Property = {
      name: dto.name || property.name,
      description: dto.description || property.description,
      city: dto.city || property.city,
      address: dto.address || property.address,
      state: dto.state || property.state,
      amenities: dto.amenities || property.amenities,
      companyId: property.companyId,
      landLordId: dto.landLordId || property.landLordId,
      propertyType: dto.propertyType || property.propertyType,
      yearBuilt: dto.yearBuilt || property.yearBuilt
    }

    return this.propertyRepo.update(property.id, data, current)
  }

  async remove(id: string, current: User) {
    const property = await this.findOne(id, current);
    if (!property || !property.id) throw new NotFoundError('property not found')
    return this.propertyRepo.remove(property.id, current);
  }
}
