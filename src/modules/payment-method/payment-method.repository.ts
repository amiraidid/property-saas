import { User } from "../users/users.entity";
import { PaymentMethod } from "./payment-method.entity"

export interface IPaymentMethodRepository {
    create(paymentMethod: PaymentMethod, current: User): Promise<PaymentMethod>;
    createBulk(paymentMethod: PaymentMethod[], current: User): Promise<{ message: string }>;
    findOne(id: string, current: User): Promise<PaymentMethod>;
    findAll(page: string, limit: string, current: User): Promise<{ data: PaymentMethod[], total: number, page: number, limit: number}>;
    update(id: string, paymentMethod: PaymentMethod, current: User): Promise<PaymentMethod>;
    remove(id: string, current: User): Promise<{ message: string }>;
}

export const IPAYMENTMETHOD_REPO = Symbol('IPAYMENTMETHOD_REPO')