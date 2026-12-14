export type InboxNotificationStatus =
  | "scheduled"
  | "delivered"
  | "cancelled"
  | "missed";

export type InboxNotification = {
  id: string;
  notificationId: string | null;
  type: string;
  title: string;
  body: string;
  data: string | null;
  scheduledFor: string;
  status: InboxNotificationStatus;
  createdAt: string;
  deliveredAt: string | null;
  readAt: string | null;
};

export type CreateInboxNotificationInput = {
  notificationId: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  scheduledFor: Date;
};
