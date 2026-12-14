"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SEED_ITEMS } from "./seed-data";
import type { HouseholdItem, ItemEvent, ItemStatus, NewItemInput } from "./types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const IMAGE_BUCKET = "product-images";
const TABLE = "household_items";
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

function broadcast(event: ItemEvent) {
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

/* ------------------------------------------------------------------ */
/* Reads and writes                                                    */
/* ------------------------------------------------------------------ */

export async function fetchItems(): Promise<HouseholdItem[]> {
  const supabase = getClient();
  if (!supabase) return readLocal();

  const { data, error } = await supabase
    .from(TABLE)
    .select("*")
    .eq("archived", false)
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as HouseholdItem[];
}

const CATEGORY_KEY = "family-pantry-categories-v1";
const CATEGORY_TABLE = "pantry_categories";

export async function fetchCategories(): Promise<string[]> {
  const supabase = getClient();
  if (!supabase) return JSON.parse(localStorage.getItem(CATEGORY_KEY) ?? "[]");
  const { data, error } = await supabase.from(CATEGORY_TABLE).select("name");
  if (error) throw new Error(error.message);
  return data.map(row => row.name);
}

export async function addCategory(name: string) {
  const supabase = getClient();
  if (!supabase) {
    const names = await fetchCategories();
    localStorage.setItem(CATEGORY_KEY, JSON.stringify([...names, name]));
    broadcast({ type: "CATEGORY", name });
    return;
  }
  const { error } = await supabase.from(CATEGORY_TABLE).insert({ name });
  if (error) throw new Error(error.code === "23505" ? "Category already exists." : error.message);
}

export async function updateItem(id: string, patch: Partial<Pick<HouseholdItem,
  "status" | "monthly" | "bought_month" | "archived"
>>): Promise<HouseholdItem> {
  const supabase = getClient();
  const changes = {
    ...patch,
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
    if (patch.archived) {
      next.splice(index, 1);
      writeLocal(next);
      broadcast({ type: "DELETE", id });
    } else {
      writeLocal(next);
      broadcast({ type: "UPDATE", item: updated });
    }
    return updated;
  }

  const { data, error } = await supabase
    .from(TABLE)
    .update(changes)
    .eq("id", id)
    .eq("archived", false)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as HouseholdItem;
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

export function subscribeToItems(onEvent: (event: ItemEvent) => void): () => void {
  const supabase = getClient();

  if (!supabase) {
    const channel = getChannel();
    if (!channel) return () => {};
    const handler = (message: MessageEvent<ItemEvent>) => {
      if (message.data && typeof message.data === "object") onEvent(message.data);
    };
    channel.addEventListener("message", handler);
    return () => channel.removeEventListener("message", handler);
  }

  const channel = supabase
    .channel("household-items-feed")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: CATEGORY_TABLE },
      ({ new: row }) => onEvent({ type: "CATEGORY", name: row.name }))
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
        if (item.archived) return onEvent({ type: "DELETE", id: item.id });
        onEvent({ type: payload.eventType === "INSERT" ? "INSERT" : "UPDATE", item });
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
