"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { CATEGORIES, customCategory, findCategory, normalizeCategoryLabel } from "./categories";
import { SEED_ITEMS } from "./seed-data";
import type { HouseholdItem, ItemDeletion, ItemStatus, NewItemInput, PantryCategory, PantryEvent } from "./types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const IMAGE_BUCKET = "product-images";
const TABLE = "household_items";
const CATEGORY_TABLE = "household_categories";
const CATEGORY_KEY = "family-pantry-categories-v1";
const ITEM_COLUMNS = "id,name,category,status,image_url,updated_by,updated_at";
const MIGRATION_MESSAGE = "Set up the pantry database update before using custom categories or removing items.";
const LOCAL_KEY = "family-pantry-items-v1";
const CHANNEL_NAME = "family-pantry-live";

let client: SupabaseClient | null = null;
let broadcastChannel: BroadcastChannel | null = null;

function getClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createClient(SUPABASE_URL as string, SUPABASE_ANON_KEY as string, {
      auth: { persistSession: false },
    });
  }
  return client;
}

function getChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
  if (!broadcastChannel) broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
  return broadcastChannel;
}

function broadcast(event: PantryEvent) {
  getChannel()?.postMessage(event);
}

/* ------------------------------------------------------------------ */
/* Local demo store (used until Supabase keys are configured)          */
/* ------------------------------------------------------------------ */

function readLocal(): HouseholdItem[] {
  if (typeof window === "undefined") return SEED_ITEMS;
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) {
      window.localStorage.setItem(LOCAL_KEY, JSON.stringify(SEED_ITEMS));
      return SEED_ITEMS;
    }
    const parsed = JSON.parse(raw) as HouseholdItem[];
    return Array.isArray(parsed) ? parsed : SEED_ITEMS;
  } catch {
    return SEED_ITEMS;
  }
}

function writeLocal(items: HouseholdItem[]) {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
  } catch {
    // Never pretend a change was saved when the browser refused to store it.
    throw new Error(
      "This browser is out of space for photos. Try a smaller photo, or add the item without a picture.",
    );
  }
}

function readLocalCategories(): PantryCategory[] {
  const raw = window.localStorage.getItem(CATEGORY_KEY);
  if (!raw) return [];
  const rows: unknown = JSON.parse(raw);
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row): row is { id: string; label: string } =>
      typeof row?.id === "string" && row.id.startsWith("custom-") && typeof row.label === "string"
    )
    .map((row) => customCategory(row.id, row.label));
}

function makeCategoryId(): string {
  return "custom-" + (globalThis.crypto?.randomUUID?.() ?? (
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12)
  ));
}

function missingCategoryTable(error: { code?: string } | null): boolean {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

export async function fetchCategories(): Promise<PantryCategory[] | null> {
  const supabase = getClient();
  if (!supabase) return readLocalCategories();

  const { data, error } = await supabase.from(CATEGORY_TABLE).select("id,label");
  if (missingCategoryTable(error)) return null;
  if (error) throw new Error(error.message);
  return (data ?? [])
    .filter((row) => typeof row.id === "string" && row.id.startsWith("custom-") && typeof row.label === "string")
    .map((row) => customCategory(row.id, row.label));
}

export async function createCategory(input: string): Promise<{ category: PantryCategory; created: boolean }> {
  const label = normalizeCategoryLabel(input);
  const existing = await fetchCategories();
  if (!existing) throw new Error(MIGRATION_MESSAGE);
  const found = findCategory([...CATEGORIES, ...existing], label);
  if (found) return { category: found, created: false };

  const id = makeCategoryId();
  const option = customCategory(id, label);
  const supabase = getClient();

  if (!supabase) {
    try {
      // Read again immediately before the synchronous write for changes from another tab.
      const current = readLocalCategories();
      const duplicate = findCategory(current, label);
      if (duplicate) return { category: duplicate, created: false };
      window.localStorage.setItem(CATEGORY_KEY, JSON.stringify([...current, option]));
    } catch {
      throw new Error("The category could not be saved to this browser.");
    }

    broadcast({ type: "CATEGORY", category: option });
    return { category: option, created: true };
  }

  const { data, error } = await supabase.from(CATEGORY_TABLE).insert({ id, label }).select("id,label").single();
  if (error?.code === "23505") {
    const fresh = await fetchCategories();
    const duplicate = findCategory([...CATEGORIES, ...(fresh ?? [])], label);
    if (duplicate) return { category: duplicate, created: false };
  }
  if (error) throw new Error(error.message);
  return { category: customCategory(data.id, data.label), created: true };
}

/* ------------------------------------------------------------------ */
/* Reads and writes                                                    */
/* ------------------------------------------------------------------ */

export async function fetchItems(): Promise<HouseholdItem[]> {
  const supabase = getClient();
  if (!supabase) return readLocal();

  let result = await supabase
    .from(TABLE)
    .select(ITEM_COLUMNS)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });

  // Keep existing inventory usable until the additive migration is installed.
  if (result.error?.code === "42703") {
    result = await supabase
      .from(TABLE)
      .select(ITEM_COLUMNS)
      .order("updated_at", { ascending: false });
  }
  if (result.error) throw new Error(result.error.message);
  return (result.data ?? []) as HouseholdItem[];
}

export async function updateItemStatus(id: string, status: ItemStatus): Promise<HouseholdItem> {
  const supabase = getClient();
  const changes = {
    status,
    updated_at: new Date().toISOString(),
    updated_by: "Family member",
  };

  if (!supabase) {
    const items = readLocal();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) throw new Error("That item is no longer in the list.");
    const updated = { ...items[index], ...changes };
    const next = [...items];
    next[index] = updated;
    writeLocal(next);
    broadcast({ type: "UPDATE", item: updated });
    return updated;
  }

  let result = await supabase
    .from(TABLE)
    .update(changes)
    .eq("id", id)
    .is("deleted_at", null)
    .select(ITEM_COLUMNS)
    .maybeSingle();

  if (result.error?.code === "42703") {
    result = await supabase
      .from(TABLE)
      .update(changes)
      .eq("id", id)
      .select(ITEM_COLUMNS)
      .maybeSingle();
  }
  if (result.error) throw new Error(result.error.message);
  if (!result.data) throw new Error("That item is no longer in the list.");
  return result.data as HouseholdItem;
}

export async function addItem(input: NewItemInput): Promise<HouseholdItem> {
  const supabase = getClient();
  const row = {
    name: input.name.trim(),
    category: input.category,
    status: "in_stock" as ItemStatus,
    image_url: input.image_url,
    updated_by: "Family member",
    updated_at: new Date().toISOString(),
  };

  if (!supabase) {
    const created: HouseholdItem = {
      ...row,
      id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `item-${Date.now()}`,
    };
    const items = readLocal();
    writeLocal([created, ...items]);
    broadcast({ type: "INSERT", item: created });
    return created;
  }

  const { data, error } = await supabase.from(TABLE).insert(row).select().single();
  if (error) throw new Error(error.message);
  return data as HouseholdItem;
}

export async function deleteItem(item: HouseholdItem): Promise<ItemDeletion> {
  const supabase = getClient();
  const deletedAt = new Date().toISOString();

  if (!supabase) {
    const items = readLocal();
    const original = items.find((entry) => entry.id === item.id);
    if (!original) throw new Error("That item is no longer in the list.");
    // This is browser-only demo data. Keep the original in memory for Undo,
    // but free any space its saved photo occupied in localStorage.
    writeLocal(items.filter((entry) => entry.id !== item.id));
    broadcast({ type: "DELETE", id: item.id });
    return { item: original, deletedAt };
  }

  // Archive instead of granting anonymous SQL DELETE or dropping the photo.
  const { data, error } = await supabase
    .from(TABLE)
    .update({ deleted_at: deletedAt })
    .eq("id", item.id)
    .is("deleted_at", null)
    .select("id,deleted_at")
    .maybeSingle();

  if (error?.code === "42703" || error?.code === "PGRST204") throw new Error(MIGRATION_MESSAGE);
  if (error) throw new Error(error.message);
  if (!data?.deleted_at) throw new Error("That item is no longer in the list.");
  return { item, deletedAt: data.deleted_at };
}

export async function restoreItem(deletion: ItemDeletion): Promise<HouseholdItem> {
  const supabase = getClient();
  const { item, deletedAt } = deletion;
  if (!supabase) {
    const items = readLocal();
    const existing = items.find((entry) => entry.id === item.id);
    if (existing) return existing;
    const restored = { ...item, deleted_at: null };
    writeLocal([restored, ...items]);
    broadcast({ type: "INSERT", item: restored });
    return restored;
  }

  const { data, error } = await supabase
    .from(TABLE)
    .update({ deleted_at: null })
    .eq("id", item.id)
    .eq("deleted_at", deletedAt)
    .select(ITEM_COLUMNS)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("The item changed on another device and could not be restored.");
  return data as HouseholdItem;
}

/* ------------------------------------------------------------------ */
/* Photos                                                              */
/* ------------------------------------------------------------------ */

async function shrinkPhoto(file: File, maxEdge = 1000, quality = 0.82): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please choose a photo file.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bitmap = await createImageBitmap(file);
  }

  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the photo.");

  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!blob) throw new Error("This browser could not prepare the photo.");
  return blob;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the photo."));
    reader.readAsDataURL(blob);
  });
}

export async function uploadItemPhoto(file: File): Promise<string> {
  const supabase = getClient();

  // Demo mode keeps the picture inside this browser, so it has to stay small
  // enough for the whole inventory to fit in a few megabytes of storage.
  const blob = await shrinkPhoto(file, supabase ? 1000 : 420, supabase ? 0.82 : 0.7);
  if (!supabase) return blobToDataUrl(blob);

  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, blob, {
    contentType: "image/jpeg",
    upsert: false,
  });
  if (error) throw new Error(`Photo upload failed: ${error.message}`);

  const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/* ------------------------------------------------------------------ */
/* Realtime                                                            */
/* ------------------------------------------------------------------ */

export function subscribeToPantry(onEvent: (event: PantryEvent) => void): () => void {
  const supabase = getClient();

  if (!supabase) {
    const channel = getChannel();
    if (!channel) return () => {};
    const handler = (message: MessageEvent<PantryEvent>) => {
      if (message.data && typeof message.data === "object") onEvent(message.data);
    };
    channel.addEventListener("message", handler);
    return () => channel.removeEventListener("message", handler);
  }

  const channel = supabase
    .channel("household-items-feed")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: TABLE },
      (payload) => {
        if (payload.eventType === "DELETE") {
          onEvent({ type: "DELETE", id: String((payload.old as { id?: string })?.id ?? "") });
          return;
        }
        const item = payload.new as HouseholdItem;
        if (!item?.id) return;
        if (item.deleted_at) {
          onEvent({ type: "DELETE", id: item.id });
          return;
        }
        onEvent({ type: payload.eventType === "INSERT" ? "INSERT" : "UPDATE", item });
      },
    )
    .subscribe();
  const categoryChannel = supabase
    .channel("household-categories-feed")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: CATEGORY_TABLE },
      (payload) => {
        const row = payload.new as { id?: string; label?: string };
        if (row.id?.startsWith("custom-") && typeof row.label === "string") {
          onEvent({ type: "CATEGORY", category: customCategory(row.id, row.label) });
        }
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
    void supabase.removeChannel(categoryChannel);
  };
}
