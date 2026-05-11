import { User } from "../users/users.entity";

export interface EventPayload {
    current: User,
    type: string;
    content: string;
    isRead: boolean;
    userId: string;
}