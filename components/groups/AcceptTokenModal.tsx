"use client";

import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  LoaderIcon,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Skeleton } from "../ui/skeleton";
import { get } from "@/lib/axios";
import type { InvitationPreview, PendingInvitation } from "@/lib/types/group";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initialToken?: string;
  initialGroupId?: string;
  pendingInvitations?: PendingInvitation[];
  onSubmit: (payload: { token: string; group_id?: string }) => Promise<void>;
  onDecline?: (token: string) => Promise<void>;
  isLoading?: boolean;
};

function parseTokenInput(raw: string): { token: string; groupId?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { token: "" };
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      const tokenParam = url.searchParams.get("accept_token");
      const groupParam = url.searchParams.get("group_id") ?? undefined;
      if (tokenParam) {
        return { token: tokenParam.trim(), groupId: groupParam?.trim() };
      }
    }
  } catch {
    // fallback to raw token
  }
  return { token: trimmed };
}

function formatRoleLabel(role: string): string {
  const normalized = role.trim().toLowerCase();
  if (normalized === "admin") return "Admin";
  if (normalized === "owner") return "Owner";
  return "Member";
}

function formatDateTime(isoDate?: string, withTime = true): string {
  if (!isoDate) return "";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime()) || parsed.getUTCFullYear() <= 1900) {
    return "";
  }
  try {
    return format(parsed, withTime ? "dd MMM yyyy, HH:mm" : "dd MMM yyyy", {
      locale: idLocale,
    });
  } catch {
    return "";
  }
}

function getInactiveStatusMessage(status: string): string | null {
  switch (status) {
    case "accepted":
      return "Undangan ini sudah Anda terima sebelumnya.";
    case "declined":
      return "Undangan ini sudah Anda tolak sebelumnya.";
    case "revoked":
      return "Undangan ini telah dibatalkan oleh admin grup.";
    case "expired":
      return "Undangan ini sudah kedaluwarsa. Minta admin grup mengirim undangan baru.";
    default:
      return status !== "pending" ? "Undangan ini sudah tidak berlaku." : null;
  }
}

function getPreviewErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 403) {
      return "Undangan ini ditujukan untuk alamat email lain, bukan akun yang sedang Anda gunakan.";
    }
    if (status === 404) {
      return "Undangan tidak ditemukan. Pastikan link atau token undangan sudah benar.";
    }
    if (status === 400) {
      return "Link atau token undangan tidak valid.";
    }
  }
  return "Tidak dapat memuat detail undangan. Periksa koneksi lalu coba lagi.";
}

type FormProps = {
  initialToken: string;
  initialGroupId: string;
  pendingInvitations: PendingInvitation[];
  isLoading: boolean;
  onSubmit: (payload: { token: string; group_id?: string }) => Promise<void>;
  onDecline?: (token: string) => Promise<void>;
};

function AcceptTokenForm({
  initialToken,
  initialGroupId,
  pendingInvitations,
  isLoading,
  onSubmit,
  onDecline,
}: FormProps) {
  const cameFromLink = Boolean(initialToken.trim());
  const [tokenInput, setTokenInput] = useState(initialToken);
  const [fetchedPreview, setFetchedPreview] = useState<{
    token: string;
    data: InvitationPreview | null;
    error: string | null;
  } | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(cameFromLink);
  const [activeAction, setActiveAction] = useState<"accept" | "decline" | null>(
    null
  );

  const parsed = useMemo(() => parseTokenInput(tokenInput), [tokenInput]);
  const effectiveGroupId = parsed.groupId || initialGroupId.trim() || undefined;

  // Instant local match from pending invitations while API preview loads member_count & status
  const localMatch = useMemo<InvitationPreview | null>(() => {
    if (!parsed.token) return null;
    const found = pendingInvitations.find((inv) => inv.token === parsed.token);
    if (!found) return null;
    return {
      id: found.id,
      group_id: found.group_id,
      group_name: found.group_name,
      group_type: found.group_type,
      group_created_at: found.group_created_at,
      member_count: 0,
      inviter_user_id: found.inviter_user_id,
      inviter_name: found.inviter_name,
      invitee_email: found.invitee_email,
      role: found.role,
      status: found.status,
      expired_at: found.expired_at,
      created_at: found.created_at,
    };
  }, [parsed.token, pendingInvitations]);

  const previewKey = `${parsed.token}:${effectiveGroupId ?? ""}`;
  const [prevPreviewKey, setPrevPreviewKey] = useState(previewKey);
  if (prevPreviewKey !== previewKey) {
    setPrevPreviewKey(previewKey);
    if (!parsed.token || parsed.token.length < 8) {
      setFetchedPreview(null);
      setIsPreviewLoading(false);
    } else {
      setIsPreviewLoading(true);
    }
  }

  useEffect(() => {
    const token = parsed.token;
    if (!token || token.length < 8) {
      return;
    }

    let cancelled = false;
    const delayMs = token === initialToken.trim() ? 0 : 300;

    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ token });
        if (effectiveGroupId) {
          params.set("group_id", effectiveGroupId);
        }
        const res = await get<{ data: InvitationPreview }>(
          `/invitations/preview?${params.toString()}`
        );
        if (!cancelled) {
          setFetchedPreview({
            token,
            data: res?.data ?? null,
            error: null,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setFetchedPreview({
            token,
            data: null,
            error: getPreviewErrorMessage(err),
          });
        }
      } finally {
        if (!cancelled) {
          setIsPreviewLoading(false);
        }
      }
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [parsed.token, effectiveGroupId, initialToken]);

  const preview: InvitationPreview | null =
    fetchedPreview?.token === parsed.token && fetchedPreview.data
      ? {
          ...fetchedPreview.data,
          group_created_at:
            fetchedPreview.data.group_created_at || localMatch?.group_created_at,
        }
      : localMatch;

  const previewError =
    fetchedPreview?.token === parsed.token ? fetchedPreview.error : null;

  const inactiveMessage = preview
    ? getInactiveStatusMessage(preview.status)
    : null;

  const canAccept =
    Boolean(parsed.token) &&
    !isLoading &&
    !isPreviewLoading &&
    !previewError &&
    !inactiveMessage;

  const canDecline =
    Boolean(onDecline) &&
    Boolean(parsed.token) &&
    !isLoading &&
    !isPreviewLoading &&
    !previewError &&
    !inactiveMessage;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAccept) return;
    setActiveAction("accept");
    try {
      await onSubmit({
        token: parsed.token,
        group_id: preview?.group_id || effectiveGroupId,
      });
    } finally {
      setActiveAction(null);
    }
  };

  const handleDeclineClick = async () => {
    if (!canDecline || !onDecline) return;
    setActiveAction("decline");
    try {
      await onDecline(parsed.token);
    } finally {
      setActiveAction(null);
    }
  };

  const groupCreatedText = formatDateTime(preview?.group_created_at, true);
  const expiryText = formatDateTime(preview?.expired_at, true);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!cameFromLink && (
        <div className="space-y-2">
          <label
            htmlFor="invitation-token-input"
            className="text-sm text-muted-foreground"
          >
            Link atau Token Undangan
          </label>
          <Input
            id="invitation-token-input"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Tempel link undangan atau token UUID..."
            disabled={isLoading}
            required
          />
          <p className="text-xs text-muted-foreground">
            Email akun Anda harus sesuai dengan email tujuan undangan.
          </p>
        </div>
      )}

      {isPreviewLoading && !preview && (
        <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
          <div className="flex items-start gap-3">
            <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40" />
              <div className="flex gap-2">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            </div>
          </div>
          <Skeleton className="h-3.5 w-48" />
          <Skeleton className="h-3.5 w-44" />
          <Skeleton className="h-3.5 w-36" />
        </div>
      )}

      {preview && (
        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 dark:border-emerald-500/30 dark:bg-emerald-950/20 space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-base font-semibold leading-snug text-foreground break-words">
                {preview.group_name}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {preview.group_type && (
                  <Badge variant="outline" className="text-[11px] font-normal">
                    {preview.group_type}
                  </Badge>
                )}
                <Badge
                  variant="secondary"
                  className="inline-flex items-center gap-1 text-[11px] font-medium"
                >
                  <Shield className="h-3 w-3" />
                  {formatRoleLabel(preview.role)}
                </Badge>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-emerald-200/60 pt-2.5 text-xs text-muted-foreground dark:border-emerald-500/20">
            <div className="flex items-center gap-2">
              <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                Diundang oleh{" "}
                <strong className="font-medium text-foreground">
                  {preview.inviter_name}
                </strong>
              </span>
            </div>
            {groupCreatedText && (
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span>Grup dibuat pada {groupCreatedText}</span>
              </div>
            )}
            {preview.member_count > 0 && (
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span>{preview.member_count} anggota aktif saat ini</span>
              </div>
            )}
            {expiryText && preview.status === "pending" && (
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span>Undangan berlaku hingga {expiryText}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {inactiveMessage && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-300/80 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>{inactiveMessage}</p>
        </div>
      )}

      {previewError && !preview && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <p>{previewError}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:items-center sm:justify-end">
        {onDecline && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleDeclineClick()}
            disabled={!canDecline}
            className="gap-1.5"
          >
            {isLoading && activeAction === "decline" ? (
              <LoaderIcon className="h-4 w-4 animate-spin" />
            ) : (
              <X className="h-4 w-4" />
            )}
            Tolak
          </Button>
        )}
        <Button
          type="submit"
          disabled={!canAccept}
          className={`gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700 ${
            !onDecline ? "col-span-2 sm:col-auto" : ""
          }`}
        >
          {isLoading && activeAction === "accept" ? (
            <LoaderIcon className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          Terima
        </Button>
      </div>
    </form>
  );
}

export default function AcceptTokenModal({
  open,
  onOpenChange,
  initialToken = "",
  initialGroupId = "",
  pendingInvitations = [],
  onSubmit,
  onDecline,
  isLoading = false,
}: Props) {
  const isFromLink = Boolean(initialToken.trim());

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isLoading) onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isFromLink ? "Konfirmasi Undangan Grup" : "Gabung Grup via Undangan"}
          </DialogTitle>
          <DialogDescription>
            {isFromLink
              ? "Tinjau detail grup yang mengundang Anda sebelum bergabung."
              : "Tempel link atau kode token undangan untuk melihat detail grup."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <AcceptTokenForm
            key={`${initialToken}-${initialGroupId}`}
            initialToken={initialToken}
            initialGroupId={initialGroupId}
            pendingInvitations={pendingInvitations}
            isLoading={isLoading}
            onSubmit={onSubmit}
            onDecline={onDecline}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
