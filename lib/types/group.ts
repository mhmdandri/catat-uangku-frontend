export type GroupRole = "admin" | "member" | "owner";

export type GroupMember = {
  id: string;
  user_id: string;
  group_id: string;
  role: GroupRole;
  user_name?: string;
  user_email?: string;
  joined_at: string;
  is_active: boolean;
};

export type Group = {
  id: string;
  name: string;
  type: string;
  period_start_day?: number;
  members?: GroupMember[];
};

export type GroupPayload = {
  name: string;
  type: string;
  period_start_day?: number;
};

export type GroupSummary = {
  totalGroups: number;
  totalMembers: number;
  totalTransactions: number;
};

export type GroupListResponse = {
  summary: GroupSummary;
  data: Group[];
};

export type GroupDetailResponse = {
  data: Group;
};

export type GroupInvitation = {
  id: string;
  group_id: string;
  inviter_user_id: string;
  invitee_email: string;
  token: string;
  role: "admin" | "member";
  status: string;
  expired_at: string;
  created_at: string;
};

export type PendingInvitation = GroupInvitation & {
  group_name: string;
  group_type: string;
  group_created_at?: string;
  inviter_name: string;
};

export type InvitationPreview = {
  id: string;
  group_id: string;
  group_name: string;
  group_type: string;
  group_created_at?: string;
  member_count: number;
  inviter_user_id: string;
  inviter_name: string;
  invitee_email: string;
  role: "admin" | "member" | string;
  status: "pending" | "accepted" | "declined" | "revoked" | "expired" | string;
  expired_at: string;
  created_at: string;
};
