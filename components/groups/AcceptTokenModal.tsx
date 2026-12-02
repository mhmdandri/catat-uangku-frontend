"use client";
import { useState } from "react";
import { LoaderIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Button } from "../ui/button";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initialToken?: string;
  initialGroupId?: string;
  onSubmit: (payload: { token: string; group_id?: string }) => Promise<void>;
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

type FormProps = {
  initialToken: string;
  initialGroupId: string;
  isLoading: boolean;
  onCancel: () => void;
  onSubmit: (payload: { token: string; group_id?: string }) => Promise<void>;
};

function AcceptTokenForm({
  initialToken,
  initialGroupId,
  isLoading,
  onCancel,
  onSubmit,
}: FormProps) {
  const [tokenInput, setTokenInput] = useState(initialToken);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseTokenInput(tokenInput);
    if (!parsed.token) return;
    await onSubmit({
      token: parsed.token,
      group_id: parsed.groupId || initialGroupId.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm text-muted-foreground">
          Link atau Token Undangan
        </label>
        <Input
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

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
        >
          Batal
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading && <LoaderIcon className="h-4 w-4 animate-spin" />}
          Gabung Grup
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
  onSubmit,
  isLoading = false,
}: Props) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isLoading) onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gabung Grup via Undangan</DialogTitle>
        </DialogHeader>

        {open && (
          <AcceptTokenForm
            key={`${initialToken}-${initialGroupId}`}
            initialToken={initialToken}
            initialGroupId={initialGroupId}
            isLoading={isLoading}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
