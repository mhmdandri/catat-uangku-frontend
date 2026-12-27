"use client";

import React, { useMemo, useState } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { id as idLocale } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { normalizePeriodStartDay } from "@/lib/periodHelpers";

interface PeriodStartDayPickerProps {
  id?: string;
  value: number;
  onChange: (day: number) => void;
  disabled?: boolean;
  className?: string;
}

function getReference31DayMonth(today: Date): { year: number; month: number } {
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInCurrent = new Date(year, month + 1, 0).getDate();
  if (daysInCurrent === 31) {
    return { year, month };
  }
  // Fall back to the previous month if it has 31 days, otherwise next month (guaranteed 31 days).
  const prev = new Date(year, month - 1, 1);
  if (new Date(prev.getFullYear(), prev.getMonth() + 1, 0).getDate() === 31) {
    return { year: prev.getFullYear(), month: prev.getMonth() };
  }
  const next = new Date(year, month + 1, 1);
  return { year: next.getFullYear(), month: next.getMonth() };
}

export function PeriodStartDayPicker({
  id,
  value,
  onChange,
  disabled = false,
  className,
}: PeriodStartDayPickerProps) {
  const [open, setOpen] = useState(false);
  const normalizedDay = normalizePeriodStartDay(value);

  const selectedDate = useMemo(() => {
    const { year, month } = getReference31DayMonth(new Date());
    return new Date(year, month, normalizedDay);
  }, [normalizedDay]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-between text-left font-normal",
            className
          )}
        >
          <span className="truncate">
            Setiap tanggal{" "}
            <strong className="font-semibold text-foreground">
              {normalizedDay}
            </strong>
            {normalizedDay === 1 && (
              <span className="text-muted-foreground"> (Default)</span>
            )}
          </span>
          <CalendarIcon className="h-4 w-4 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          locale={idLocale}
          selected={selectedDate}
          defaultMonth={selectedDate}
          onSelect={(date) => {
            if (!date) return;
            onChange(normalizePeriodStartDay(date.getDate()));
            setOpen(false);
          }}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );
}
