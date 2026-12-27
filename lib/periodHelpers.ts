export type PeriodInfo = {
  start_date: string;
  end_date: string;
  label: string;
  start_day?: number;
};

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const MONTH_FULL_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const PERIOD_QUICK_PRESET_DAYS = [1, 5, 10, 15, 25, 26, 28] as const;

export function normalizePeriodStartDay(day?: number | null): number {
  if (!day || !Number.isInteger(day) || day < 1 || day > 31) {
    return 1;
  }
  return day;
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function shiftYearMonth(
  year: number,
  monthIndex: number,
  deltaMonths: number
): [number, number] {
  const total = year * 12 + monthIndex + deltaMonths;
  const y = Math.floor(total / 12);
  const m = ((total % 12) + 12) % 12;
  return [y, m];
}

function clampedDate(year: number, monthIndex: number, startDay: number): Date {
  const day = Math.min(startDay, daysInMonth(year, monthIndex));
  return new Date(year, monthIndex, day);
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatPeriodLabel(start: Date, endInclusive: Date): string {
  const isFullCalendarMonth =
    start.getDate() === 1 &&
    endInclusive.getFullYear() === start.getFullYear() &&
    endInclusive.getMonth() === start.getMonth() &&
    endInclusive.getDate() ===
      daysInMonth(start.getFullYear(), start.getMonth());

  if (isFullCalendarMonth) {
    return `${MONTH_FULL_ID[start.getMonth()]} ${start.getFullYear()}`;
  }

  if (
    start.getFullYear() === endInclusive.getFullYear() &&
    start.getMonth() === endInclusive.getMonth() &&
    start.getDate() === endInclusive.getDate()
  ) {
    return `${pad2(start.getDate())} ${MONTH_SHORT_ID[start.getMonth()]} ${start.getFullYear()}`;
  }

  return `${pad2(start.getDate())} ${MONTH_SHORT_ID[start.getMonth()]} ${start.getFullYear()} - ${pad2(endInclusive.getDate())} ${MONTH_SHORT_ID[endInclusive.getMonth()]} ${endInclusive.getFullYear()}`;
}

export function computePeriodPreview(
  rawStartDay: number,
  ref: Date = new Date(),
  offset = 0
): PeriodInfo {
  const startDay = normalizePeriodStartDay(rawStartDay);
  const year = ref.getFullYear();
  const month = ref.getMonth();
  const today = new Date(year, month, ref.getDate());

  const anchor = clampedDate(year, month, startDay);
  let baseYear = year;
  let baseMonth = month;
  if (today < anchor) {
    [baseYear, baseMonth] = shiftYearMonth(year, month, -1);
  }

  const [sy, sm] = shiftYearMonth(baseYear, baseMonth, offset);
  const [ny, nm] = shiftYearMonth(sy, sm, 1);

  const start = clampedDate(sy, sm, startDay);
  const endExclusive = clampedDate(ny, nm, startDay);
  const endInclusive = new Date(
    endExclusive.getFullYear(),
    endExclusive.getMonth(),
    endExclusive.getDate() - 1
  );

  return {
    start_date: toIsoDate(start),
    end_date: toIsoDate(endInclusive),
    label: formatPeriodLabel(start, endInclusive),
    start_day: startDay,
  };
}
