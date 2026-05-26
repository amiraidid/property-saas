import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { INotificationRepository } from "../../modules/notifications/notification.repository";
import { PrismaService } from "../../prisma/prisma.service";
import { Notification } from "../../modules/notifications/notifications.entity";
import { User } from "../../modules/users/users.entity";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { ForbiddenError } from "../../common/errors/ForbiddenError";
import { NotFoundError } from "../../common/errors/NotFoundError";

@Injectable()
export class NotificationRepositoryPrisma implements INotificationRepository {
    constructor(private readonly prisma: PrismaService) { }

    async create(notification: Notification, current: User): Promise<Notification> {
        if (!current.companyId) {
            throw new ForbiddenError('Forbidden Resource');
        }

        const createdNotification = await this.prisma.notification.create({
            data: notification
        });
        if (!createdNotification) {
            throw new BadRequestError('Failed to create notification')
        }

        return createdNotification
    }

    async update(id: string, notification: Notification, current: User): Promise<Notification> {
        const ntf = await this.prisma.notification.findUnique({ where: { id } });
        if (!ntf || !ntf.id) throw new NotFoundError('notification not found');
        if (ntf.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        const updateNotification = await this.prisma.notification.update({
            where: { id: ntf.id },
            data: {
                ...notification
            }
        });

        return updateNotification
    }

    async findOne(id: string, current: User): Promise<Notification> {
        const ntf = await this.prisma.notification.findUnique({ where: { id } });

        if (!ntf || !ntf.id) throw new NotFoundError('notification not found');
        if (ntf.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        return ntf;
    }

    async findAll(page: string, limit: string, current: User): Promise<{ data: Notification[]; total: number; page: number; limit: number; }> {
        const p = parseInt(page) || 1;
        const l = parseInt(limit) || 10;

        const [data, total] = await this.prisma.$transaction([
            this.prisma.notification.findMany({
                where: { companyId: current.companyId },
            }),

            this.prisma.notification.count({
                where: { companyId: current.companyId }
            })
        ]);

        return {
            data,
            total,
            page: p,
            limit: l
        }
    }

    async remove(id: string, current: User): Promise<{ message: string; }> {
        const ntf = await this.prisma.notification.findUnique({ where: { id } });
        if(!ntf || !ntf.id) throw new NotFoundError('notification not found');
        if (ntf.companyId !== current.companyId) {
            throw new ForbiddenError('Forbidden Resource')
        }

        await this.prisma.notification.delete({
            where: { id: ntf.id, companyId: current.companyId }
        });

        return { message: "successfully removed" }
    }


}