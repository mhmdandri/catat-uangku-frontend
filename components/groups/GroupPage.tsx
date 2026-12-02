"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { Check, Link2, Mail, Plus, X } from "lucide-react";
import type {
  Group,
  GroupDetailResponse,
  GroupListResponse,
  GroupMember,
  GroupPayload,
  GroupRole,
  GroupSummary,
  PendingInvitation,
} from "@/lib/types/group";
import GroupListView from "./GroupListView";
import AddGroupModal from "./AddGroupModal";
import AcceptTokenModal from "./AcceptTokenModal";
import GroupSummaryCards from "./GroupSummaryCard";
import { useUser } from "../providers/UserProvider";
import { useModalStore } from "@/store/useModalStore";
import { get, post } from "@/lib/axios";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { toastError, toastSuccess } from "@/lib/toast";

type GroupPageProps = {
  data: Group[];
  summary?: GroupSummary;
};

function extractApiError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { error?: string; message?: string }
      | string
      | undefined;
    return (
      (typeof data === "object" && (data?.error || data?.message)) ||
      (typeof data === "string" ? data : null) ||
      err.message ||
      fallback
    );
  }
  return fallback;
}

export default function GroupsPage({ data, summary }: GroupPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();
  const { isOpen, openModal, closeModal } = useModalStore();

  const [groupsState, setGroupsState] = useState<Group[]>(data ?? []);
  const [summaryState, setSummaryState] = useState<GroupSummary | undefined>(
    summary
  );
  const [pendingInvitations, setPendingInvitations] = useState<
    PendingInvitation[]
  >([]);
  const [isMutating, setIsMutating] = useState(false);

  const acceptTokenFromUrl = searchParams.get("accept_token") ?? "";
  const acceptGroupFromUrl = searchParams.get("group_id") ?? "";
  const [openAcceptTokenModal, setOpenAcceptTokenModal] = useState(false);

  useEffect(() => {
    setGroupsState(data ?? []);
    setSummaryState(summary);
  }, [data, summary]);

  useEffect(() => {
    if (acceptTokenFromUrl) {
      setOpenAcceptTokenModal(true);
    }
  }, [acceptTokenFromUrl]);

  const fetchPendingInvitations = useCallback(async () => {
    try {
      const res = await get<{ data: PendingInvitation[] }>(
        "/invitations/pending"
      );
      setPendingInvitations(res.data ?? []);
    } catch {
      // ignore silent invitation fetch error
    }
  }, []);

  useEffect(() => {
    if (user?.data?.id) {
      void fetchPendingInvitations();
    }
  }, [fetchPendingInvitations, user?.data?.id]);

  const refreshGroups = useCallback(async () => {
    if (!user?.data?.id) return;
    try {
      const res = await get<GroupListResponse>(
        `/groups/user/${user.data.id}`
      );
      setGroupsState(res.data ?? []);
      setSummaryState(res.summary);
    } catch {
      // keep existing state if refresh fails
    }
  }, [user?.data?.id]);

  const groups = useMemo(() => groupsState ?? [], [groupsState]);

  const getGroupMembers = useCallback(
    (groupId: string): GroupMember[] => {
      const group = groups.find((item) => item.id === groupId);
      if (!group?.members?.length) return [];
      return group.members.filter((member) => member.is_active);
    },
    [groups]
  );

  const getMyRole = useCallback(
    (groupId: string): GroupRole | undefined => {
      if (!user?.data?.id) return undefined;
      return getGroupMembers(groupId).find(
        (member) => member.user_id === user.data.id
      )?.role;
    },
    [getGroupMembers, user?.data?.id]
  );

  const isGroupAdmin = useCallback(
    (groupId: string) => {
      const role = getMyRole(groupId);
      return role === "admin" || role === "owner";
    },
    [getMyRole]
  );

  const totalMembers = useMemo(() => {
    if (summaryState) return summaryState.totalMembers;
    return groups.reduce((sum, group) => {
      const activeMembers =
        group.members?.filter((member) => member.is_active) ?? [];
      return sum + activeMembers.length;
    }, 0);
  }, [groups, summaryState]);

  const totalGroups = summaryState?.totalGroups ?? groups.length;
  const totalTransactions = summaryState?.totalTransactions ?? 0;

  const handleCreateGroup = async (payload: GroupPayload) => {
    setIsMutating(true);
    try {
      const res = await post<GroupDetailResponse, GroupPayload>(
        "/groups",
        payload
      );
      toastSuccess("Grup berhasil dibuat");
      closeModal("group");
      await refreshGroups();
      if (res.data?.id) {
        router.push(`/dashboard/groups/${res.data.id}`);
      }
      return true;
    } catch (err) {
      toastError(extractApiError(err, "Gagal membuat grup"));
      return false;
    } finally {
      setIsMutating(false);
    }
  };

  const handleAcceptInvitation = async (payload: {
    token: string;
    group_id?: string;
  }) => {
    setIsMutating(true);
    try {
      await post("/invitations/accept", payload);
      toastSuccess("Berhasil bergabung dengan grup");
      setOpenAcceptTokenModal(false);
      if (acceptTokenFromUrl) {
        router.replace("/dashboard/groups");
      }
      await Promise.all([refreshGroups(), fetchPendingInvitations()]);
    } catch (err) {
      toastError(extractApiError(err, "Gagal menerima undangan"));
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeclineInvitation = async (token: string) => {
    setIsMutating(true);
    try {
      await post("/invitations/decline", { token });
      toastSuccess("Undangan ditolak");
      await fetchPendingInvitations();
    } catch (err) {
      toastError(extractApiError(err, "Gagal menolak undangan"));
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <>
      <AddGroupModal
        open={isOpen("group")}
        onOpenChange={(nextOpen) => {
          if (nextOpen) openModal("group");
          else closeModal("group");
        }}
        onSubmit={handleCreateGroup}
        isLoading={isMutating}
      />

      <AcceptTokenModal
        open={openAcceptTokenModal}
        onOpenChange={setOpenAcceptTokenModal}
        initialToken={acceptTokenFromUrl}
        initialGroupId={acceptGroupFromUrl}
        onSubmit={handleAcceptInvitation}
        isLoading={isMutating}
      />

      <div className="bg-background text-foreground space-y-4 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpenAcceptTokenModal(true)}
            className="gap-1.5"
          >
            <Link2 className="h-4 w-4" />
            Gabung via Kode
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => openModal("group")}
            className="gap-1.5 lg:hidden"
          >
            <Plus className="h-4 w-4" />
            Buat Grup
          </Button>
        </div>

        <GroupSummaryCards
          totalGroups={totalGroups}
          totalMembers={totalMembers}
          totalTransactions={totalTransactions}
        />

        {pendingInvitations.length > 0 && (
          <Card className="border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/5 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Mail className="h-4 w-4 text-emerald-600" />
                Undangan Grup Masuk ({pendingInvitations.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingInvitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        {inv.group_name}
                      </p>
                      <Badge variant="outline">{inv.group_type}</Badge>
                      <Badge variant="secondary" className="capitalize">
                        {inv.role}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Diundang oleh {inv.inviter_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isMutating}
                      onClick={() => void handleDeclineInvitation(inv.token)}
                      className="gap-1"
                    >
                      <X className="h-4 w-4" />
                      Tolak
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isMutating}
                      onClick={() =>
                        void handleAcceptInvitation({
                          token: inv.token,
                          group_id: inv.group_id,
                        })
                      }
                      className="gap-1"
                    >
                      <Check className="h-4 w-4" />
                      Terima
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <GroupListView
          groups={groups}
          getGroupMembers={getGroupMembers}
          getMyRole={getMyRole}
          isGroupAdmin={isGroupAdmin}
          onSelectGroup={(id) => router.push(`/dashboard/groups/${id}`)}
          onOpenAddGroup={() => openModal("group")}
        />
      </div>
    </>
  );
}
