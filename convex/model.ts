import { v } from "convex/values";

// Shared by the Convex schema and the Next.js UI.
export const CATEGORIES = {
  power_tools: "Power tools",
  hand_tools: "Hand tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  cleaning: "Cleaning",
  sports: "Sports",
  other: "Other",
} as const;
export type Category = keyof typeof CATEGORIES;

export const CONDITIONS = {
  new: "Like new",
  good: "Good",
  fair: "Fair",
  worn: "Well used",
} as const;
export type Condition = keyof typeof CONDITIONS;

export const LOAN_STATUSES = ["pending", "approved", "declined", "returned"] as const;
export type LoanStatus = (typeof LOAN_STATUSES)[number];

// Events that n8n is told about. One per status change, so `${event}:${loanId}` is a stable id.
export const LOAN_EVENTS = ["requested", "approved", "declined", "returned"] as const;
export type LoanEvent = (typeof LOAN_EVENTS)[number];

export const AUTOMATION_KINDS = [
  "notification_sent",
  "notification_failed",
  "reminder_sent",
  "reminder_failed",
] as const;
export type AutomationKind = (typeof AUTOMATION_KINDS)[number];

const literals = <T extends string>(values: readonly T[]) =>
  v.union(...values.map((value) => v.literal(value)));

export const vCategory = literals(Object.keys(CATEGORIES) as Category[]);
export const vCondition = literals(Object.keys(CONDITIONS) as Condition[]);
export const vLoanStatus = literals(LOAN_STATUSES);
export const vLoanEvent = literals(LOAN_EVENTS);
export const vAutomationKind = literals(AUTOMATION_KINDS);

// Where a tool can be picked up. Stored rounded (see roundLocation), never the exact address.
export const vLocation = v.object({ lat: v.number(), lng: v.number() });
export type Location = { lat: number; lng: number };

// 3 decimals is about 100 m: enough to find tools nearby without pinpointing anyone's home.
export function roundLocation({ lat, lng }: Location): Location {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new Error("Invalid location.");
  }
  return { lat: Math.round(lat * 1000) / 1000, lng: Math.round(lng * 1000) / 1000 };
}
