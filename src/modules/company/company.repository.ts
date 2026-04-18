import { Company } from "./company.entity";

export interface ICompanyRepository {
    create(company: Company): Promise<Company>;
    findOne(id: string): Promise<Company>;
    findAll(page: string, limit: string): Promise<{ data: Company[], total: number, page: number, limit: number }>;
    update(id: string, company: Company): Promise<Company>;
    addUsersToCompany(companyId: string, userId: string): Promise<Company>;
    removeUsersFromCompany(companyId: string, userId: string): Promise<Company>;
    remove(id: string): Promise<{ message: string}>;
}

export const ICOMPANY_REPO = Symbol("ICOMPANY_REPO");