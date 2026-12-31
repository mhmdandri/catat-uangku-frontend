"use client";
import { useMemo, useState } from "react";
import { CalendarRange, LoaderIcon } from "lucide-react";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { PeriodStartDayPicker } from "../period/PeriodStartDayPicker";
import { GROUP_PRESET_TYPES } from "@/lib/groupHelpers";
import {
  computePeriodPreview,
  normalizePeriodStartDay,
} from "@/lib/periodHelpers";
import type { GroupPayload } from "@/lib/types/group";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (data: GroupPayload) => Promise<boolean | void> | void;
  initialData?: GroupPayload | null;
  mode?: "create" | "edit";
  isLoading?: boolean;
};

type FormProps = {
  initialData?: GroupPayload | null;
  mode: "create" | "edit";
  isLoading: boolean;
  onCancel: () => void;
  onSubmit: (data: GroupPayload) => Promise<boolean | void> | void;
};

function AddGroupForm({
  initialData,
  mode,
  isLoading,
  onCancel,
  onSubmit,
}: FormProps) {
  const [name, setName] = useState(initialData?.name ?? "");
  const [type, setType] = useState(initialData?.type ?? "Keluarga");
  const [periodStartDay, setPeriodStartDay] = useState<number>(
    normalizePeriodStartDay(initialData?.period_start_day)
  );
  const periodPreview = useMemo(
    () => computePeriodPreview(periodStartDay),
    [periodStartDay]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedType = type.trim();
    if (!trimmedName || !trimmedType) return;
    await onSubmit({
      name: trimmedName,
      type: trimmedType,
      period_start_day: periodStartDay,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div data-guide-target="group-fields" className="space-y-2">
        <label className="text-sm text-muted-foreground">Nama Grup</label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Liburan Bali 2026"
          disabled={isLoading}
          required
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm text-muted-foreground">Tipe Grup</label>
        <Input
          value={type}
          onChange={(e) => setType(e.target.value)}
          placeholder="Contoh: Keluarga, Liburan, Proyek"
          disabled={isLoading}
          required
        />
        <div className="flex flex-wrap gap-1.5 pt-1">
          {GROUP_PRESET_TYPES.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={isLoading}
              onClick={() => setType(preset)}
              className={`rounded-full border px-2.5 py-0.5 text-xs transition ${
                type === preset
                  ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "border-border text-muted-foreground hover:bg-muted"
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm text-muted-foreground">
          Tanggal Mulai Periode Bulanan
        </label>
        <PeriodStartDayPicker
          value={periodStartDay}
          onChange={setPeriodStartDay}
          disabled={isLoading}
        />
        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarRange className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          Periode aktif: <strong className="font-medium text-foreground">{periodPreview.label}</strong>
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
        <Button type="submit" data-guide-target="group-save" disabled={isLoading}>
          {isLoading && <LoaderIcon className="h-4 w-4 animate-spin" />}
          {mode === "edit" ? "Simpan Perubahan" : "Buat Grup"}
        </Button>
      </div>
    </form>
  );
}

export default function AddGroupModal({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  mode = "create",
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
          <DialogTitle>
            {mode === "edit" ? "Edit Grup" : "Buat Grup Baru"}
          </DialogTitle>
        </DialogHeader>

        {open && (
          <AddGroupForm
            key={`${mode}-${initialData?.name ?? ""}-${initialData?.type ?? ""}-${initialData?.period_start_day ?? 1}`}
            initialData={initialData}
            mode={mode}
            isLoading={isLoading}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
