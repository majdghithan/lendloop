import { ConvexError } from "convex/values";

const DAY_MS = 86_400_000;
export const MAX_LOAN_DAYS = 30;

// All dates are calendar days in UTC, stored as YYYY-MM-DD so they sort as strings.
export function today(nowMs = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

function isValidDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function validateRange(startDate: string, endDate: string, nowMs = Date.now()) {
  if (!isValidDay(startDate) || !isValidDay(endDate)) throw new ConvexError("Dates must be YYYY-MM-DD.");
  if (startDate < today(nowMs)) throw new ConvexError("The start date is in the past.");
  if (endDate < startDate) throw new ConvexError("The end date is before the start date.");
  if (daysBetween(startDate, endDate) + 1 > MAX_LOAN_DAYS) {
    throw new ConvexError(`Loans can be at most ${MAX_LOAN_DAYS} days.`);
  }
}

export function overlaps(a: { startDate: string; endDate: string }, b: { startDate: string; endDate: string }) {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}
