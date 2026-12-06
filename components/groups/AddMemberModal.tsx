"use client";
import { useState } from "react";
import { Check, Copy, LoaderIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import type { GroupInvitation } from "@/lib/types/group";
import { toastSuccess } from "@/lib/toast";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (data: {
    invitee_email: string;
    role: "admin" | "member";
  }) => Promise<GroupInvitation | null>;
  isLoading?: boolean;
};

export default function AddMemberModal({
  open,
  onOpenChange,
  onSubmit,
  isLoading = false,
}: Props) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "member">("member");
  const [createdInvitation, setCreatedInvitation] =
    useState<GroupInvitation | null>(null);
  const [copiedKey, setCopiedKey] = useState<"link" | "token" | null>(null);

  const resetAndClose = () => {
    setEmail("");
    setRole("member");
    setCreatedInvitation(null);
    setCopiedKey(null);
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    const inv = await onSubmit({ invitee_email: trimmed, role });
    if (inv) {
      setCreatedInvitation(inv);
    }
  };

  const inviteLink =
    createdInvitation && typeof window !== "undefined"
      ? `${window.location.origin}/dashboard/groups?accept_token=${encodeURIComponent(
          createdInvitation.token
        )}&group_id=${encodeURIComponent(createdInvitation.group_id)}`
      : "";

  const handleCopy = async (text: string, type: "link" | "token") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(type);
      toastSuccess(
        type === "link"
          ? "Link undangan disalin"
          : "Token undangan disalin"
      );
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (isLoading) return;
        if (!nextOpen) {
          resetAndClose();
          return;
        }
        onOpenChange(true);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {createdInvitation ? "Undangan Berhasil Dibuat" : "Undang Anggota"}
          </DialogTitle>
        </DialogHeader>

        {createdInvitation ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Undangan untuk{" "}
              <span className="font-medium text-foreground">
                {createdInvitation.invitee_email}
              </span>{" "}
              telah dibuat. Penerima dapat langsung menerimanya di menu{" "}
              <strong>Grup</strong> saat login, atau melalui link/token di bawah:
            </p>

            <div className="space-y-2">
              <label className="text-xs text-muted-foreground">
                Link Undangan
              </label>
              <div className="flex gap-2">
                <Input readOnly value={inviteLink} className="text-xs" />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => void handleCopy(inviteLink, "link")}
                  title="Salin Link"
                >
                  {copiedKey === "link" ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-muted-foreground">
                Token Undangan
              </label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={createdInvitation.token}
                  className="font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() =>
                    void handleCopy(createdInvitation.token, "token")
                  }
                  title="Salin Token"
                >
                  {copiedKey === "token" ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="button" onClick={resetAndClose}>
                Selesai
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">
                Email Anggota
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@email.com"
                disabled={isLoading}
                required
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="member-role"
                className="text-sm text-muted-foreground"
              >
                Peran
              </label>
              <Select
                name="role"
                value={role}
                onValueChange={(value) => setRole(value as "admin" | "member")}
                disabled={isLoading}
              >
                <SelectTrigger id="member-role" className="w-full h-10">
                  <SelectValue placeholder="Pilih peran" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">
                    Member (catat &amp; lihat transaksi)
                  </SelectItem>
                  <SelectItem value="admin">
                    Admin (kelola grup &amp; undang anggota)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={resetAndClose}
                disabled={isLoading}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading && <LoaderIcon className="h-4 w-4 animate-spin" />}
                Kirim Undangan
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
