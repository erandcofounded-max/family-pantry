"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AddItemSheet from "@/components/AddItemSheet";
import BottomNav, { type TabId } from "@/components/BottomNav";
import ItemCard from "@/components/ItemCard";
import PinGate, { UNLOCK_KEY } from "@/components/PinGate";
import ShoppingList from "@/components/ShoppingList";
import Sheet from "@/components/Sheet";
import StatusSheet from "@/components/StatusSheet";
import UrgentSection from "@/components/UrgentSection";
import { categoryLabel, pantryCategories } from "@/lib/categories";
import {
  addItem,
  createCategory,
  deleteItem,
  fetchCategories,
  fetchItems,
  isSupabaseConfigured,
  restoreItem,
  subscribeToPantry,
  updateItemStatus,
} from "@/lib/store";
import type { CategoryId, HouseholdItem, ItemDeletion, ItemStatus, NewItemInput, PantryCategory } from "@/lib/types";

type Toast = { message: string; tone: "success" | "error"; deletion?: ItemDeletion };

function upsert(items: HouseholdItem[], item: HouseholdItem): HouseholdItem[] {
  const index = items.findIndex((existing) => existing.id === item.id);
  if (index === -1) return [item, ...items];
  const next = [...items];
  next[index] = item;
  return next;
}

export default function HomePage() {
  const [unlocked, setUnlocked] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      setUnlocked(window.localStorage.getItem(UNLOCK_KEY) === "yes");
    } catch {
      setUnlocked(false);
    }
  }, []);

  if (unlocked === null) {
    return <div className="min-h-dvh bg-cream" aria-hidden="true" />;
  }

  if (!unlocked) return <PinGate onUnlock={() => setUnlocked(true)} />;

  return <HouseholdApp />;
}

function HouseholdApp() {
  const [items, setItems] = useState<HouseholdItem[]>([]);
  const [customCategories, setCustomCategories] = useState<PantryCategory[] | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HouseholdItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const categories = useMemo(() => pantryCategories(customCategories ?? []), [customCategories]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("inventory");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const [activeItem, setActiveItem] = useState<HouseholdItem | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [restocking, setRestocking] = useState(false);
  const [alertItem, setAlertItem] = useState<HouseholdItem | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const itemsRef = useRef<HouseholdItem[]>([]);
  const ownUpdates = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const addCategoryToView = useCallback((nextCategory: PantryCategory) => {
    if (!nextCategory.id.startsWith("custom-")) return;
    setCustomCategories((current) => [
      ...(current ?? []).filter((entry) => entry.id !== nextCategory.id),
      nextCategory,
    ]);
  }, []);

  const removeFromView = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
    setActiveItem((current) => current?.id === id ? null : current);
    setDeleteTarget((current) => current?.id === id ? null : current);
    setAlertItem((current) => current?.id === id ? null : current);
    setChecked((current) => {
      if (!current.has(id)) return current;
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [loadedItems, loadedCategories] = await Promise.all([
        fetchItems(),
        fetchCategories().catch(() => null),
      ]);
      setItems(loadedItems);
      setCustomCategories(loadedCategories);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Live changes from the other phones and tablets in the house.
  useEffect(() => {
    return subscribeToPantry((event) => {
      if (event.type === "CATEGORY") {
        addCategoryToView(event.category);
        return;
      }
      if (event.type === "DELETE") {
        removeFromView(event.id);
        return;
      }

      const item = event.item;
      const previous = itemsRef.current.find((existing) => existing.id === item.id);
      const isOwnChange = Date.now() - (ownUpdates.current.get(item.id) ?? 0) < 8000;

      if (item.status === "out" && previous?.status !== "out" && !isOwnChange) {
        setAlertItem(item);
      }

      setItems((current) => upsert(current, item));
    });
  }, [addCategoryToView, removeFromView]);

  useEffect(() => {
    if (!alertItem) return;
    const timer = window.setTimeout(() => setAlertItem(null), 15000);
    return () => window.clearTimeout(timer);
  }, [alertItem]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.deletion ? 30000 : 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!activeItem) return;
    const fresh = items.find((item) => item.id === activeItem.id);
    if (fresh && fresh !== activeItem) setActiveItem(fresh);
  }, [items, activeItem]);

  const sorted = useMemo(
    () =>
      [...items].sort((a, b) => {
        const aIndex = categories.findIndex((entry) => entry.id === a.category);
        const bIndex = categories.findIndex((entry) => entry.id === b.category);
        const categoryDelta =
          (aIndex === -1 ? categories.length : aIndex) -
          (bIndex === -1 ? categories.length : bIndex);
        return categoryDelta !== 0 ? categoryDelta : a.name.localeCompare(b.name);
      }),
    [items, categories],
  );

  const outItems = sorted.filter((item) => item.status === "out");
  const lowItems = sorted.filter((item) => item.status === "low");
  const filtered = category === "all" ? sorted : sorted.filter((item) => item.category === category);
  const buyCount = outItems.length + lowItems.length;

  const handleStatus = async (item: HouseholdItem, status: ItemStatus) => {
    if (saving) return;
    setSaving(true);
    ownUpdates.current.set(item.id, Date.now());
    try {
      const updated = await updateItemStatus(item.id, status);
      setItems((current) => upsert(current, updated));
      setActiveItem(null);
      setToast({
        message:
          status === "out"
            ? `${item.name} is marked OUT — it is on the urgent list for the family.`
            : status === "low"
              ? `${item.name} is on the monthly shopping list.`
              : `${item.name} is back to Plenty Left.`,
        tone: "success",
      });
    } catch (error) {
      setToast({
        message: error instanceof Error ? error.message : "Could not save that change.",
        tone: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (input: NewItemInput) => {
    const created = await addItem(input);
    setItems((current) => upsert(current, created));
    setCategory("all");
    setTab("inventory");
    setToast({ message: `${created.name} was added to the pantry.`, tone: "success" });
  };

  const handleCreateCategory = async (label: string) => {
    const result = await createCategory(label);
    addCategoryToView(result.category);
    return result;
  };

  const requestDelete = (item: HouseholdItem) => {
    setDeleteError(null);
    setDeleteTarget(item);
  };

  const handleDelete = async () => {
    if (!deleteTarget || saving) return;
    setDeleteError(null);
    setSaving(true);
    const item = deleteTarget;
    try {
      const deletion = await deleteItem(item);
      removeFromView(item.id);
      setToast({ message: `${item.name} was removed from the pantry.`, tone: "success", deletion });
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not remove the item.");
    } finally {
      setSaving(false);
    }
  };

  const handleUndo = async (deletion: ItemDeletion) => {
    if (saving) return;
    setSaving(true);
    const { item } = deletion;
    ownUpdates.current.set(item.id, Date.now());
    try {
      const restored = await restoreItem(deletion);
      setItems((current) => upsert(current, restored));
      setToast({ message: `${restored.name} was restored.`, tone: "success" });
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : "Could not restore the item.", tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  const toggleChecked = (id: string) => {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRestock = async () => {
    const ids = Array.from(checked).filter((id) => {
      const item = itemsRef.current.find((entry) => entry.id === id);
      return item ? item.status !== "in_stock" : false;
    });
    if (ids.length === 0 || restocking) return;

    setRestocking(true);
    try {
      const updated = await Promise.all(
        ids.map((id) => {
          ownUpdates.current.set(id, Date.now());
          return updateItemStatus(id, "in_stock");
        }),
      );
      setItems((current) => updated.reduce((acc, item) => upsert(acc, item), current));
      setChecked(new Set());
      setToast({
        message: `Restocked ${updated.length} ${
          updated.length === 1 ? "item" : "items"
        }. Everything checked is back to Plenty Left.`,
        tone: "success",
      });
    } catch (error) {
      setToast({
        message:
          error instanceof Error
            ? error.message
            : "Could not restock everything. Please try again.",
        tone: "error",
      });
    } finally {
      setRestocking(false);
    }
  };

  const changeTab = (nextTab: TabId) => {
    setTab(nextTab);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  return (
    <div className="min-h-dvh bg-cream">
      {alertItem ? (
        <div className="fixed inset-x-0 top-0 z-40 flex justify-center p-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <div
            role="alert"
            className="w-full max-w-lg animate-alert-in rounded-2xl border-2 border-brand-red bg-white p-4 shadow-lift"
          >
            <div className="flex items-start gap-3">
              <span className="text-[26px] leading-none" aria-hidden="true">
                🚨
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-brand-red">
                  Family alert
                </p>
                <p className="mt-0.5 text-[19px] font-bold leading-snug text-ink">
                  {alertItem.name} is OUT
                </p>
                <p className="mt-1 text-[15px] leading-snug text-muted">
                  Someone just marked it as finished. It is at the top of the urgent list.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertItem(null)}
                aria-label="Dismiss alert"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-stone text-ink hover:bg-cream"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setAlertItem(null);
                changeTab("list");
              }}
              className="mt-3 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-brand-red px-4 text-[16px] font-bold text-white"
            >
              See it on the shopping list
            </button>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(164px+env(safe-area-inset-bottom))] z-40 flex justify-center px-4">
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-auto flex w-full max-w-md animate-fade-in items-start gap-3 rounded-2xl border-2 bg-white p-4 shadow-lift ${
              toast.tone === "error" ? "border-brand-redLine" : "border-brand-greenLine"
            }`}
          >
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[15px] font-bold ${
                toast.tone === "error"
                  ? "bg-brand-redSoft text-brand-redInk"
                  : "bg-brand-greenSoft text-brand-green"
              }`}
              aria-hidden="true"
            >
              {toast.tone === "error" ? "!" : "✓"}
            </span>
            <p className="flex-1 text-[16px] font-semibold leading-snug text-ink">
              {toast.message}
            </p>
            {toast.deletion ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => { if (toast.deletion) void handleUndo(toast.deletion); }}
                className="min-h-[44px] shrink-0 rounded-xl px-2 font-bold text-ink underline hover:bg-stone disabled:opacity-50"
              >
                Undo
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss message"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-stone hover:text-ink"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-5xl px-4 pb-28 sm:px-6">
        {tab === "inventory" ? (
          <>
            <header className="pt-6">
              <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-green" aria-hidden="true" />
                Family household tracker
              </p>
              <h1 className="mt-2 font-display text-[34px] font-bold leading-[1.1] text-ink sm:text-[40px]">
                Our Family Pantry
              </h1>
              <p className="mt-2 max-w-xl text-[17px] leading-relaxed text-muted">
                Tap an item to say what is left at home. Anything that runs out shows up at the
                top for everyone.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {outItems.length > 0 ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-brand-redLine bg-brand-redSoft px-3 py-1.5 text-[15px] font-semibold text-brand-redInk">
                    <span className="h-2 w-2 rounded-full bg-brand-red" aria-hidden="true" />
                    {outItems.length} out now
                  </span>
                ) : null}
                {lowItems.length > 0 ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-brand-amberLine bg-brand-amberSoft px-3 py-1.5 text-[15px] font-semibold text-brand-amberInk">
                    <span className="h-2 w-2 rounded-full bg-brand-amber" aria-hidden="true" />
                    {lowItems.length} running low
                  </span>
                ) : null}
                {outItems.length === 0 && lowItems.length === 0 ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-brand-greenLine bg-brand-greenSoft px-3 py-1.5 text-[15px] font-semibold text-brand-green">
                    <span className="h-2 w-2 rounded-full bg-brand-green" aria-hidden="true" />
                    Everything is stocked
                  </span>
                ) : null}
              </div>
            </header>

            <UrgentSection items={outItems} categories={categories} onOpen={setActiveItem} />

            <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1">
              <button
                type="button"
                onClick={() => setCategory("all")}
                aria-pressed={category === "all"}
                className={`flex min-h-[48px] shrink-0 items-center gap-2 rounded-full border px-4 text-[16px] font-semibold transition ${
                  category === "all"
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-white text-ink hover:bg-stone"
                }`}
              >
                <span aria-hidden="true">🏠</span> All Items
              </button>
              {categories.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setCategory(entry.id)}
                  aria-pressed={category === entry.id}
                  className={`flex min-h-[48px] shrink-0 items-center gap-2 rounded-full border px-4 text-[16px] font-semibold transition ${
                    category === entry.id
                      ? "border-ink bg-ink text-white"
                      : "border-line bg-white text-ink hover:bg-stone"
                  }`}
                >
                  <span aria-hidden="true">{entry.emoji}</span> {entry.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="mt-4 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#C9C4BA] bg-white/70 px-4 text-[18px] font-bold text-ink transition hover:border-ink hover:bg-white"
            >
              <span className="text-[24px] leading-none" aria-hidden="true">
                ＋
              </span>
              Add New Item
            </button>

            <div className="mt-6 flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[24px] font-bold text-ink">
                {category === "all" ? "Everything at home" : categoryLabel(category, categories)}
              </h2>
              {!loading && !loadError ? (
                <p className="text-[15px] text-muted">
                  {filtered.length} {filtered.length === 1 ? "item" : "items"}
                </p>
              ) : null}
            </div>

            {loading ? (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    key={index}
                    className="animate-pulse rounded-3xl border border-line bg-white p-3"
                  >
                    <div className="aspect-square w-full rounded-2xl bg-stone" />
                    <div className="mt-3 h-5 w-4/5 rounded bg-stone" />
                    <div className="mt-2 h-4 w-3/5 rounded bg-stone" />
                    <div className="mt-3 h-12 w-full rounded-xl bg-stone" />
                  </div>
                ))}
              </div>
            ) : loadError ? (
              <div className="mt-3 rounded-3xl border-2 border-brand-redLine bg-white p-6 text-center">
                <p className="font-display text-[22px] font-bold text-ink">
                  We couldn&apos;t load the pantry.
                </p>
                <p className="mt-2 break-words text-[16px] text-muted">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="mt-4 min-h-[56px] w-full rounded-2xl bg-ink px-4 text-[18px] font-bold text-white"
                >
                  Try again
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="mt-3 rounded-3xl border border-line bg-white p-8 text-center shadow-card">
                <p className="font-display text-[22px] font-bold text-ink">
                  Nothing in this section yet
                </p>
                <p className="mt-2 text-[17px] text-muted">
                  Add the first item and it will appear for the whole family.
                </p>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                {filtered.map((item) => (
                  <ItemCard key={item.id} item={item} categories={categories}
                    onOpen={setActiveItem} onDelete={customCategories !== null ? requestDelete : undefined} />
                ))}
              </div>
            )}

            {isSupabaseConfigured && !loading && !loadError && customCategories === null ? (
              <p className="mt-8 rounded-2xl border border-line bg-stone/70 p-4 text-[14px] leading-relaxed text-muted">
                The pantry database update is required to add custom categories or remove items.
              </p>
            ) : null}
            {!isSupabaseConfigured ? (
              <p className="mt-8 rounded-2xl border border-line bg-stone/70 p-4 text-[14px] leading-relaxed text-muted">
                <strong className="font-bold text-ink">Demo mode.</strong> Changes are saved in
                this browser only. Add your Supabase URL and key to share the pantry with every
                phone in the family.
              </p>
            ) : null}
          </>
        ) : (
          <ShoppingList
            items={sorted}
            categories={categories}
            checked={checked}
            restocking={restocking}
            onToggle={toggleChecked}
            onRestock={() => void handleRestock()}
            onOpen={setActiveItem}
          />
        )}
      </main>

      <BottomNav tab={tab} buyCount={buyCount} onChange={changeTab} />

      <StatusSheet
        item={deleteTarget ? null : activeItem}
        categories={categories}
        busy={saving}
        onDelete={customCategories !== null ? requestDelete : undefined}
        onClose={() => setActiveItem(null)}
        onSelect={(status) => {
          if (activeItem) void handleStatus(activeItem, status);
        }}
      />

      <AddItemSheet open={addOpen} categories={categories} onClose={() => setAddOpen(false)}
        onAdd={handleAdd} onCreateCategory={customCategories !== null ? handleCreateCategory : undefined} />

      <Sheet open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)}
        dismissible={!saving} eyebrow="Pantry inventory" title="Delete item?">
        <p className="text-[17px] leading-relaxed text-muted">
          Remove <strong className="text-ink">{deleteTarget?.name}</strong> from the pantry and shopping list?
          Other items won&apos;t change.
        </p>
        {deleteError ? <p className="mt-3 font-semibold text-brand-redInk" role="alert">{deleteError}</p> : null}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button type="button" disabled={saving} onClick={() => setDeleteTarget(null)}
            className="min-h-[52px] rounded-2xl border-2 border-line bg-white px-3 font-bold hover:bg-stone disabled:opacity-50">
            Keep item
          </button>
          <button type="button" disabled={saving} onClick={() => void handleDelete()}
            className="min-h-[52px] rounded-2xl bg-brand-red px-3 font-bold text-white hover:bg-brand-redInk disabled:opacity-60">
            {saving ? "Removing…" : "Delete item"}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
