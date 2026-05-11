import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { NotificationsService } from "../notifications.service";
import { Notification } from "../notifications.entity";
import type { EventPayload } from "../notifications.interface";


@Injectable()
export class LeaseApproveEvent {
    constructor(
        private readonly notificationService: NotificationsService,
    ) { }

    @OnEvent('lease.approve', { async: true })
    async handleLeaseCreation(payload: EventPayload) {
        const { current, type, content, isRead, userId } = payload
        const data: Notification = {
            content: content,
            userId: userId,
            companyId: current.companyId,
            isRead: isRead,
            type: type
        }
        const notification = await this.notificationService.create(data, current);
        return notification;
    }
}