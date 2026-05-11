import { User } from "../users/users.entity";
import { Notification } from "./notifications.entity";

export interface INotificationRepository {
    create(notification: Notification, current: User): Promise<Notification>;
    update(id: string, notification: Notification, current: User): Promise<Notification>;
    findOne(id: string, current: User): Promise<Notification>;
    findAll(page: string, limit: string, current: User): Promise<{ data: Notification[], total: number, page: number, limit: number }>;
    remove(id: string, current: User): Promise<{ message: string }>;
}

export const INOTIFICATION_REPO = Symbol('INOTIFICATION_REPO');