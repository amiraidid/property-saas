export interface Notification {
  id?: string;
  type: string;
  content: string;
  isRead: boolean;
  userId: string;
  companyId: string;
}