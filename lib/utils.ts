import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...args: ClassValue[]) {
  return twMerge(clsx(args));
}
export const statuses = [
  "Matched",
  "Partial",
  "Missing",
  "Unverified",
  "Needs review",
] as const;
export const colors = ["#10b981", "#f6ad24", "#f45372", "#64748b", "#7c3aed"];
export const date = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
