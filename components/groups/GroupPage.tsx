"use client";

import { useMemo, useState, useCallback, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Calendar, Check, Mail, X } from "lucide-react";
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
import GroupSearchCard from "./GroupSearchCard";
import {
  getActiveGroupMembers,
  getUserGroupRole,
  searchGroups,
} from "@/lib/groupHelpers";
import { useUser } from "../providers/UserProvider";
import { useModalStore } from "@/store/useModalStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import { get, post } from "@/lib/axios";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

type GroupPageProps = {
  data: Group[];
  summary?: GroupSummary;
};

export default function GroupsPage({ data, summary }: GroupPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();
  const userId = user?.data?.id;
  const { isOpen, openModal, closeModal } = useModalStore();

  const [groupsState, setGroupsState] = useState<Group[]>(data ?? []);
  const [summaryState, setSummaryState] = useState<GroupSummary | undefined>(
    summary
  );
  const [pendingInvitations, setPendingInvitations] = useState<
    PendingInvitation[]
  >([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMutating, setIsMutating] = useState(false);

  const acceptTokenFromUrl = searchParams.get("accept_token") ?? "";
  const acceptGroupFromUrl = searchParams.get("group_id") ?? "";

  const [prevProps, setPrevProps] = useState({ data, summary });
  if (prevProps.data !== data || prevProps.summary !== summary) {
    setPrevProps({ data, summary });
    setGroupsState(data ?? []);
    setSummaryState(summary);
  }

  useEffect(() => {
    if (acceptTokenFromUrl) {
      openModal("joinGroup");
    }
  }, [acceptTokenFromUrl, openModal]);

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
    if (!userId) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void fetchPendingInvitations();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fetchPendingInvitations, userId]);

  const refreshGroups = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await get<GroupListResponse>(
        `/groups/user/${userId}`
      );
      setGroupsState(res.data ?? []);
      setSummaryState(res.summary);
    } catch {
      // keep existing state if refresh fails
    }
  }, [userId]);

  const groups = useMemo(() => groupsState ?? [], [groupsState]);
  const groupById = useMemo(
    () => new Map(groups.map((group) => [group.id, group])),
    [groups]
  );

  const getGroupMembers = useCallback(
    (groupId: string): GroupMember[] => {
      const group = groupById.get(groupId);
      return group ? getActiveGroupMembers(group) : [];
    },
    [groupById]
  );

  const getMyRole = useCallback(
    (groupId: string): GroupRole | undefined => {
      const group = groupById.get(groupId);
      return group ? getUserGroupRole(group, userId) : undefined;
    },
    [groupById, userId]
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
    return groups.reduce(
      (sum, group) => sum + getActiveGroupMembers(group).length,
      0
    );
  }, [groups, summaryState]);

  const totalGroups = summaryState?.totalGroups ?? groups.length;
  const totalTransactions = summaryState?.totalTransactions ?? 0;

  const filteredGroups = useMemo(
    () => searchGroups(groups, searchQuery),
    [groups, searchQuery]
  );
  const isSearchActive = searchQuery.trim().length > 0;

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
      toastError(
        getFriendlyErrorMessage(err, {
          context: "group",
          fallback: "Gagal membuat grup. Silakan coba lagi.",
        })
      );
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
      closeModal("joinGroup");
      if (acceptTokenFromUrl) {
        router.replace("/dashboard/groups");
      }
      await Promise.all([
        refreshGroups(),
        fetchPendingInvitations(),
        useNotificationStore.getState().fetchUnreadCount(),
      ]);
      useNotificationStore.getState().bumpSyncVersion();
    } catch (err) {
      toastError(
        getFriendlyErrorMessage(err, {
          context: "invitation",
          fallback: "Gagal menerima undangan. Silakan coba lagi.",
        })
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeclineInvitation = async (token: string) => {
    setIsMutating(true);
    try {
      await post("/invitations/decline", { token });
      toastSuccess("Undangan ditolak");
      closeModal("joinGroup");
      if (acceptTokenFromUrl) {
        router.replace("/dashboard/groups");
      }
      await Promise.all([
        fetchPendingInvitations(),
        useNotificationStore.getState().fetchUnreadCount(),
      ]);
      useNotificationStore.getState().bumpSyncVersion();
    } catch (err) {
      toastError(
        getFriendlyErrorMessage(err, {
          context: "invitation",
          fallback: "Gagal menolak undangan. Silakan coba lagi.",
        })
      );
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
        open={isOpen("joinGroup")}
        onOpenChange={(nextOpen) => {
          if (nextOpen) openModal("joinGroup");
          else closeModal("joinGroup");
        }}
        initialToken={acceptTokenFromUrl}
        initialGroupId={acceptGroupFromUrl}
        pendingInvitations={pendingInvitations}
        onSubmit={handleAcceptInvitation}
        onDecline={handleDeclineInvitation}
        isLoading={isMutating}
      />

      <div className="bg-background text-foreground space-y-4 sm:space-y-6">
        <GroupSummaryCards
          totalGroups={totalGroups}
          totalMembers={totalMembers}
          totalTransactions={totalTransactions}
        />

        <GroupSearchCard
          searchQuery={searchQuery}
          onChangeSearch={setSearchQuery}
          filteredCount={filteredGroups.length}
          totalCount={groups.length}
        />

        {pendingInvitations.length > 0 && (
          <Card className="gap-4 border-emerald-200/80 bg-emerald-50/40 py-4 shadow-sm dark:border-emerald-500/30 dark:bg-emerald-500/5 sm:gap-5 sm:py-6">
            <CardHeader className="px-4 pb-1 sm:px-6">
              <CardTitle className="flex items-center gap-2 text-base">
                <Mail className="h-4 w-4 text-emerald-600" />
                Undangan Grup Masuk ({pendingInvitations.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 px-4 sm:space-y-3 sm:px-6">
              {pendingInvitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5"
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
                    {(() => {
                      if (!inv.group_created_at) return null;
                      const parsed = new Date(inv.group_created_at);
                      if (
                        Number.isNaN(parsed.getTime()) ||
                        parsed.getUTCFullYear() <= 1900
                      ) {
                        return null;
                      }
                      return (
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Grup dibuat pada{" "}
                            {format(parsed, "dd MMM yyyy, HH:mm", {
                              locale: idLocale,
                            })}
                          </span>
                        </p>
                      );
                    })()}
                  </div>
                  <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isMutating}
                      onClick={() => void handleDeclineInvitation(inv.token)}
                      className="justify-center gap-1"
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
                      className="justify-center gap-1"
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
          groups={filteredGroups}
          getGroupMembers={getGroupMembers}
          getMyRole={getMyRole}
          isGroupAdmin={isGroupAdmin}
          onSelectGroup={(id) => router.push(`/dashboard/groups/${id}`)}
          onOpenAddGroup={() => openModal("group")}
          isSearchActive={isSearchActive}
          onResetSearch={() => setSearchQuery("")}
        />
      </div>
    </>
  );
}
