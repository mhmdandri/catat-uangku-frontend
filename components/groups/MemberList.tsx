"use client";
import { Check, Copy, LogOut, Mail, UserMinus, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { ScrollArea } from "../ui/scroll-area";
import type {
  GroupInvitation,
  GroupMember,
  GroupRole,
} from "@/lib/types/group";
import { toastSuccess } from "@/lib/toast";

type Props = {
  members: GroupMember[];
  currentUserId?: string;
  myRole?: GroupRole;
  pendingInvitations?: GroupInvitation[];
  onOpenInvite?: () => void;
  onRemoveMember?: (member: GroupMember) => void;
  onRevokeInvitation?: (invitationId: string) => void;
  onLeaveGroup?: () => void;
  isMutating?: boolean;
};

const ROLE_LABELS: Record<GroupRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

function canKickMember(
  myRole: GroupRole | undefined,
  targetRole: GroupRole,
  isSelf: boolean
): boolean {
  if (isSelf) return false;
  if (targetRole === "owner") return false;
  if (myRole === "owner") return true;
  if (myRole === "admin" && targetRole === "member") return true;
  return false;
}

export default function MemberList({
  members,
  currentUserId,
  myRole,
  pendingInvitations = [],
  onOpenInvite,
  onRemoveMember,
  onRevokeInvitation,
  onLeaveGroup,
  isMutating = false,
}: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const isAdmin = myRole === "owner" || myRole === "admin";

  const handleCopyInviteLink = async (inv: GroupInvitation) => {
    if (typeof window === "undefined") return;
    const link = `${window.location.origin}/dashboard/groups?accept_token=${encodeURIComponent(
      inv.token
    )}&group_id=${encodeURIComponent(inv.group_id)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(inv.id);
      toastSuccess("Link undangan disalin");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <Card className="flex flex-1 flex-col gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
        <CardHeader className="flex shrink-0 flex-row items-center justify-between gap-2 space-y-0 px-4 pb-1 sm:px-6">
          <CardTitle className="text-base">
            Anggota Grup ({members.length})
          </CardTitle>
          {isAdmin && onOpenInvite && (
            <Button
              size="sm"
              variant="outline"
              onClick={onOpenInvite}
              disabled={isMutating}
              className="gap-1.5"
            >
              <UserPlus className="h-4 w-4" />
              Undang
            </Button>
          )}
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-3 px-4 sm:px-6">
          <ScrollArea className="w-full [&_[data-slot=scroll-area-viewport]]:max-h-[420px] [&_[data-slot=scroll-area-viewport]>div]:!block">
            <div className="space-y-2.5 sm:space-y-3">
              {members.map((m) => {
                const isSelf = m.user_id === currentUserId;
                const displayName = m.user_name || m.user_email || "Anggota";
                const allowRemove = canKickMember(myRole, m.role, isSelf);

                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border/70 p-2.5 sm:p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                        {displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {displayName}
                          </p>
                          {isSelf && (
                            <span className="shrink-0 text-[11px] text-muted-foreground">
                              (Anda)
                            </span>
                          )}
                        </div>
                        {m.user_email && (
                          <p className="truncate text-xs text-muted-foreground">
                            {m.user_email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge
                        variant={m.role === "member" ? "outline" : "secondary"}
                      >
                        {ROLE_LABELS[m.role] ?? m.role}
                      </Badge>
                      {allowRemove && onRemoveMember && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-red-600"
                          onClick={() => onRemoveMember(m)}
                          disabled={isMutating}
                          title="Keluarkan anggota"
                        >
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
          {myRole && myRole !== "owner" && onLeaveGroup && (
            <div className="mt-auto border-t border-border/70 pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isMutating}
                onClick={onLeaveGroup}
                className="w-full justify-center gap-1.5 text-red-600 hover:text-red-700"
              >
                <LogOut className="h-4 w-4" />
                Keluar Grup
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {isAdmin && pendingInvitations.length > 0 && (
        <Card className="shrink-0 gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
          <CardHeader className="px-4 pb-1 sm:px-6">
            <CardTitle className="flex items-center gap-2 text-base">
              <Mail className="h-4 w-4 text-emerald-600" />
              Undangan Tertunda ({pendingInvitations.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 px-4 sm:px-6">
            {pendingInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border/70 p-2.5 sm:p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {inv.invitee_email}
                  </p>
                  <p className="text-xs text-muted-foreground capitalize">
                    Peran: {inv.role}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => void handleCopyInviteLink(inv)}
                    title="Salin link undangan"
                  >
                    {copiedId === inv.id ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  {onRevokeInvitation && (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-red-600"
                      onClick={() => onRevokeInvitation(inv.id)}
                      disabled={isMutating}
                      title="Batalkan undangan"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
