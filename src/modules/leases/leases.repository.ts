import { User } from "../users/users.entity"
import { Lease } from "./lease.entity"

export interface ILeasesRepository {
    create(lease: Lease, current: User): Promise<Lease>;
    createBulk(leases: Lease[], current: User): Promise<{message: string}>;
    findOne(id: string, current: User): Promise<Lease>;
    approveLease(data: { id: string, status: string, comment: string }, current: User): Promise<Lease>;
    disApproveLease(data: { id: string, status: string, comment: string }, current: User): Promise<Lease>;
    findAll(page: string, limit: string, current: User): Promise<{data: Lease[], total: number, page: number, limit: number}>;
    update(id: string, lease: Lease, current: User): Promise<Lease>;
    terminateLease(data: { id: string, comment: string }, current: User): Promise<Lease>;
    uploadSignedLeaseDoc(id: string, file: Express.Multer.File, current: User): Promise<{ message: string }>;
    removeLeaseDoc(id: string, fileId: string, current: User): Promise<{ message: string }>;
    remove(id: string, current: User): Promise<{ message: string }>;
}

export const ILEASES_REPO = Symbol("ILEASES_REPO")