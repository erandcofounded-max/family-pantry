import type { HouseholdItem } from "./types";

/**
 * Demo inventory used when Supabase is not configured yet.
 * The same eight products are inserted by supabase/seed.sql.
 */
export const SEED_ITEMS: HouseholdItem[] = [
  {
    id: "demo-dog-food",
    name: "Dry Dog Food",
    category: "pet",
    status: "out",
    image_url: "/products/dog-food.svg",
    updated_by: "Family member",
    updated_at: "2026-11-29T18:20:00.000Z",
  },
  {
    id: "demo-dish-soap",
    name: "Dishwashing Liquid",
    category: "cleaning",
    status: "low",
    image_url: "/products/dish-soap.svg",
    updated_by: "Family member",
    updated_at: "2026-11-30T08:05:00.000Z",
  },
  {
    id: "demo-laundry-pods",
    name: "Laundry Pods",
    category: "cleaning",
    status: "in_stock",
    image_url: "/products/laundry-pods.svg",
    updated_by: "Family member",
    updated_at: "2026-11-24T11:40:00.000Z",
  },
  {
    id: "demo-milk",
    name: "Fresh Milk",
    category: "fridge",
    status: "low",
    image_url: "/products/milk.svg",
    updated_by: "Family member",
    updated_at: "2026-12-01T07:15:00.000Z",
  },
  {
    id: "demo-rice",
    name: "Jasmine Rice",
    category: "groceries",
    status: "in_stock",
    image_url: "/products/rice.svg",
    updated_by: "Family member",
    updated_at: "2026-11-21T16:30:00.000Z",
  },
  {
    id: "demo-toilet-paper",
    name: "Toilet Paper",
    category: "bathroom",
    status: "in_stock",
    image_url: "/products/toilet-paper.svg",
    updated_by: "Family member",
    updated_at: "2026-11-26T09:00:00.000Z",
  },
  {
    id: "demo-cooking-oil",
    name: "Cooking Oil",
    category: "groceries",
    status: "in_stock",
    image_url: "/products/cooking-oil.svg",
    updated_by: "Family member",
    updated_at: "2026-11-18T14:10:00.000Z",
  },
  {
    id: "demo-coffee",
    name: "Coffee Beans",
    category: "groceries",
    status: "in_stock",
    image_url: "/products/coffee.svg",
    updated_by: "Family member",
    updated_at: "2026-11-27T06:45:00.000Z",
  },
];
