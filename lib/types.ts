export type ItemStatus = "in_stock" | "low" | "out";

export type CategoryId = "groceries" | "fridge" | "cleaning" | "bathroom" | "pet";

export interface HouseholdItem {
  id: string;
  name: string;
  category: CategoryId;
  status: ItemStatus;
  image_url: string | null;
  updated_by: string;
  updated_at: string;
}

export interface NewItemInput {
  name: string;
  category: CategoryId;
  image_url: string | null;
}

export type ItemEvent =
  | { type: "INSERT" | "UPDATE"; item: HouseholdItem }
  | { type: "DELETE"; id: string };
