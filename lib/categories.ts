import type { CategoryId, ItemStatus, PantryCategory } from "./types";

export const CATEGORIES: PantryCategory[] = [
  { id: "groceries", label: "Groceries & Pantry", emoji: "🥫" },
  { id: "fridge", label: "Fridge & Dairy", emoji: "🥛" },
  { id: "cleaning", label: "Cleaning & Laundry", emoji: "🧽" },
  { id: "bathroom", label: "Bathroom & Toiletries", emoji: "🧻" },
  { id: "pet", label: "Pet / Dog Food", emoji: "🐕" },
];

export const CATEGORY_NAME_LIMIT = 48;
const CATEGORY_CONTROL = /[\p{Cc}\p{Cf}]/u;

export function normalizeCategoryLabel(input: string): string {
  if (CATEGORY_CONTROL.test(input)) {
    throw new Error("Use a single line for the category name.");
  }
  const label = input.trim().replace(/\s+/g, " ");
  if (!label) throw new Error("Type a name for the new category.");
  if (Array.from(label).length > CATEGORY_NAME_LIMIT) {
    throw new Error("Category names can be up to 48 characters.");
  }
  if (label.toLowerCase() === "all items") {
    throw new Error("All Items is reserved for the inventory filter.");
  }
  return label;
}

export function findCategory(categories: PantryCategory[], label: string): PantryCategory | undefined {
  return categories.find((category) => category.label.toLowerCase() === label.toLowerCase());
}

export function customCategory(id: CategoryId, label: string): PantryCategory {
  return { id, label, emoji: "📦" };
}

export function pantryCategories(custom: PantryCategory[]): PantryCategory[] {
  return [
    ...CATEGORIES,
    ...[...custom].sort((a, b) => a.label.localeCompare(b.label)),
  ];
}

export function categoryLabel(id: CategoryId, categories: PantryCategory[] = CATEGORIES): string {
  return categories.find((category) => category.id === id)?.label ?? "Other";
}

export const STATUS_META: Record<
  ItemStatus,
  {
    label: string;
    action: string;
    hint: string;
    dot: string;
    /** soft badge treatment used on cards */
    soft: string;
    /** solid treatment used on big buttons */
    solid: string;
  }
> = {
  in_stock: {
    label: "Plenty Left",
    action: "We Have Plenty",
    hint: "Enough at home for now",
    dot: "bg-brand-green",
    soft: "border-brand-greenLine bg-brand-greenSoft text-brand-green",
    solid: "bg-brand-green text-white border-brand-green",
  },
  low: {
    label: "Running Low",
    action: "Running Low",
    hint: "Add it to the month-end list",
    dot: "bg-brand-amber",
    soft: "border-brand-amberLine bg-brand-amberSoft text-brand-amberInk",
    solid: "bg-brand-amber text-ink border-brand-amber",
  },
  out: {
    label: "OUT NOW",
    action: "COMPLETELY OUT",
    hint: "Alert the family right away",
    dot: "bg-brand-red",
    soft: "border-brand-redLine bg-brand-redSoft text-brand-redInk",
    solid: "bg-brand-red text-white border-brand-red",
  },
};

export const STATUS_ORDER: ItemStatus[] = ["out", "low", "in_stock"];

export const FALLBACK_IMAGE = "/products/placeholder.svg";

export function itemImage(item: { image_url: string | null }): string {
  return item.image_url?.trim() ? item.image_url : FALLBACK_IMAGE;
}
