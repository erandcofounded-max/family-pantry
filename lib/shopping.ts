import type { HouseholdItem } from "./types";

export function currentMonth(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function needsPurchase(item: HouseholdItem, month: string) {
  return item.status !== "in_stock" || (item.monthly && item.bought_month !== month);
}
