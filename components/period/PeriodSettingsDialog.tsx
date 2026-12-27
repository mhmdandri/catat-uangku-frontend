"use client";

import React, { useMemo, useState } from "react";
import { CalendarRange, LoaderIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PeriodStartDayPicker } from "@/components/period/PeriodStartDayPicker";
import {
  computePeriodPreview,
  normalizePeriodStartDay,
} from "@/lib/periodHelpers";

interface PeriodSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  initialStartDay?: number | null;
  isSaving?: boolean;
  onSave: (startDay: number) => Promise<boolean | void> | void;
}

function PeriodSettingsForm({
  initialStartDay,
  isSaving,
  onCancel,
  onSave,
}: {
  initialStartDay: number;
  isSaving: boolean;
  onCancel: () => void;
  onSave: (startDay: number) => Promise<boolean | void> | void;
}) {
  const [startDay, setStartDay] = useState<number>(initialStartDay);

  const currentPreview = useMemo(
    () => computePeriodPreview(startDay, new Date(), 0),
    [startDay],
  );
  const prevPreview = useMemo(
    () => computePeriodPreview(startDay, new Date(), -1),
    [startDay],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(startDay);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="period-start-day-picker">Tanggal Mulai</Label>
        <PeriodStartDayPicker
          id="period-start-day-picker"
          value={startDay}
          onChange={setStartDay}
          disabled={isSaving}
        />
      </div>

      <div className="rounded-lg border border-border/80 bg-muted/40 p-3.5 text-xs space-y-1.5">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <CalendarRange className="h-3.5 w-3.5 text-emerald-600" />
          Pratinjau Siklus
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Periode aktif</span>
          <span className="font-semibold text-foreground">
            {currentPreview.label}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Periode sebelumnya</span>
          <span className="text-muted-foreground">{prevPreview.label}</span>
        </div>
        {startDay >= 29 && (
          <p className="pt-1 text-[11px] text-muted-foreground">
            Untuk bulan lebih pendek (mis. Februari), tanggal mulai otomatis
            menyesuaikan hari terakhir bulan tersebut agar tidak tumpang tindih.
          </p>
        )}
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSaving}
        >
          Batal
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <LoaderIcon className="h-4 w-4 animate-spin" />}
          Simpan Periode
        </Button>
      </DialogFooter>
    </form>
  );
}

export function PeriodSettingsDialog({
  open,
  onOpenChange,
  title = "Atur Periode Bulanan",
  description = "Pilih tanggal mulai siklus bulanan Anda (mis. tanggal gajian 25 atau 26).",
  initialStartDay = 1,
  isSaving = false,
  onSave,
}: PeriodSettingsDialogProps) {
  const normalized = normalizePeriodStartDay(initialStartDay);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSaving) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>

        {open && (
          <PeriodSettingsForm
            key={normalized}
            initialStartDay={normalized}
            isSaving={isSaving}
            onCancel={() => onOpenChange(false)}
            onSave={onSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
