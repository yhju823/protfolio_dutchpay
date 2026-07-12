import type { RoundUnit } from "@/types/settlement";

export function ceilTo(amount: number, unit: RoundUnit): number {
  if (unit === 0) return amount;
  return Math.ceil(amount / unit) * unit;
}
