import { LeaseStatus } from "./leases.enum";

export interface Lease {
    id?: string;
    startDate: Date;
    endDate: Date;
    status: LeaseStatus;
    comment?: string;

    companyId: string
    unitId: string
    tenantId: string

    createdAt?: Date;
    updatedAt?: Date;
}
