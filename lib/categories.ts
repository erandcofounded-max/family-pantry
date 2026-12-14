import type { CategoryId, ItemStatus } from "./types";

export const CATEGORIES: {
  id: CategoryId;
  label: string;
  emoji: string;
  placeholder: string;
}[] = [
  {
    id: "groceries",
    label: "Groceries & Pantry",
    emoji: "🥫",
    placeholder: "Dry goods, rice, oil, coffee",
  },
  {
    id: "fridge",
    label: "Fridge & Dairy",
    emoji: "🥛",
    placeholder: "Milk, eggs, butter, cheese",
  },
  {
    id: "cleaning",
    label: "Cleaning & Laundry",
    emoji: "🧽",
    placeholder: "Dish soap, laundry pods, spray",
  },
  {
    id: "bathroom",
    label: "Bathroom & Toiletries",
    emoji: "🧻",
    placeholder: "Toilet paper, soap, toothpaste",
  },
  {
    id: "pet",
    label: "Pet / Dog Food",
    emoji: "🐕",
    placeholder: "Dog food, treats, litter",
  },
];

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map((category) => [category.id, category]),
) as Record<CategoryId, (typeof CATEGORIES)[number]>;

export function categoryLabel(id: CategoryId): string {
  if (id.startsWith("custom:")) return id.slice(7);
  return CATEGORY_MAP[id]?.label ?? "Other";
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
