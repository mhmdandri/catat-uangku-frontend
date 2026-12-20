export type NotificationType =
  | "group_invitation"
  | "invitation_accepted"
  | "invitation_declined"
  | "group_member_joined"
  | "group_transaction_created"
  | "group_transaction_updated"
  | "group_transaction_deleted"
  | "group_member_removed"
  | "group_deleted";

export type InvitationEffectiveStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "revoked"
  | "expired"
  | "deleted";

export type NotificationMetadata = {
  group_name?: string;
  from_group_name?: string;
  actor_name?: string;
  role?: string;
  invitation_id?: string;
  invitation_token?: string;
  invitation_status?: InvitationEffectiveStatus;
  expired_at?: string;
  transaction_id?: string;
  transaction_title?: string;
  old_title?: string;
  transaction_type?: string;
  amount?: number;
  old_amount?: number;
  currency?: string;
  is_transfer?: boolean;
  from_account_name?: string;
  to_account_name?: string;
  [key: string]: unknown;
};

export type NotificationItem = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  group_id?: string | null;
  actor_user_id?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  metadata?: NotificationMetadata;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
};

export type NotificationPagination = {
  page: number;
  limit: number;
  total_items: number;
  total_pages: number;
};

export type NotificationListResponse = {
  data: NotificationItem[];
  unread_count: number;
  pagination: NotificationPagination;
};

export type NotificationUnreadCountResponse = {
  unread_count: number;
};

export type NotificationMarkReadResponse = {
  data: NotificationItem;
};

export type NotificationMarkAllReadResponse = {
  message: string;
  updated_count: number;
  unread_count: number;
};
