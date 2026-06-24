import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO, differenceInCalendarDays } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format money in BDT. */
export function formatCurrency(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(n);
}

export function formatNumber(value: number | null | undefined): string {
  return new Intl.NumberFormat("en-US").format(Number(value ?? 0));
}

export function formatDate(value: string | null | undefined, fmt = "dd MMM yyyy"): string {
  if (!value) return "—";
  try {
    return format(parseISO(value), fmt);
  } catch {
    return value;
  }
}

/** Days until a date (negative if past). null when no date. */
export function daysUntil(value: string | null | undefined): number | null {
  if (!value) return null;
  try {
    return differenceInCalendarDays(parseISO(value), new Date());
  } catch {
    return null;
  }
}

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}

/** Convert an enum-style value to a Title Case label. */
export function humanize(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
