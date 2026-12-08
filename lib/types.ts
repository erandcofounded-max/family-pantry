export type ItemStatus = "in_stock" | "low" | "out";

export type CategoryId = string;

export interface PantryCategory {
  id: CategoryId;
  label: string;
  emoji: string;
}

export interface HouseholdItem {
  id: string;
  name: string;
  category: CategoryId;
  status: ItemStatus;
  image_url: string | null;
  updated_by: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface NewItemInput {
  name: string;
  category: CategoryId;
  image_url: string | null;
}

export type ItemEvent =
  | { type: "INSERT" | "UPDATE"; item: HouseholdItem }
  | { type: "DELETE"; id: string };


export type PantryEvent = ItemEvent | { type: "CATEGORY"; category: PantryCategory };
export type ItemDeletion = { item: HouseholdItem; deletedAt: string };
