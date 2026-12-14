"use client";

import { CATEGORIES, STATUS_META, STATUS_ORDER } from "@/lib/categories";
import { formatUpdated } from "@/lib/format";
import type { HouseholdItem } from "@/lib/types";

interface ShoppingListProps {
  items: HouseholdItem[];
  categories: typeof CATEGORIES;
  checked: Set<string>;
  restocking: boolean;
  onToggle: (id: string) => void;
  onRestock: () => void;
  onOpen: (item: HouseholdItem) => void;
}

export default function ShoppingList({
  items,
  categories,
  checked,
  restocking,
  onToggle,
  onRestock,
  onOpen,
}: ShoppingListProps) {
  const toBuy = [...items]
    .sort((a, b) => {
      if (a.status !== b.status) return STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
      return a.name.localeCompare(b.name);
    });

  const groups = categories.map((category) => ({
    category,
    rows: toBuy.filter((item) => item.category === category.id),
  })).filter((group) => group.rows.length > 0);

  const checkedCount = toBuy.filter((item) => checked.has(item.id)).length;
  const outCount = toBuy.filter((item) => item.status === "out").length;

  return (
    <div className="pb-52">
      <header className="pt-6">
        <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-muted">
          For the big monthly shop
        </p>
        <h1 className="mt-2 font-display text-[33px] font-bold leading-tight text-ink">
          Monthly Shopping List
        </h1>
        <p className="mt-2 max-w-xl text-[17px] leading-relaxed text-muted">
          Everything marked <span className="font-semibold text-brand-redInk">OUT NOW</span> or{" "}
          <span className="font-semibold text-brand-amberInk">Running Low</span> lands here
          automatically. Tap an item in the pantry and turn on <strong>Buy every month</strong> for essentials.
          Once restocked, they return next month unless they run low sooner.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-line bg-white px-3 py-1.5 text-[15px] font-semibold">
            {toBuy.length} to buy
          </span>
          {outCount > 0 ? (
            <span className="rounded-full border border-brand-redLine bg-brand-redSoft px-3 py-1.5 text-[15px] font-semibold text-brand-redInk">
              {outCount} out now
            </span>
          ) : null}
          <span className="rounded-full border border-brand-greenLine bg-brand-greenSoft px-3 py-1.5 text-[15px] font-semibold text-brand-green">
            {checkedCount} ticked off
          </span>
        </div>
      </header>

      {groups.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-line bg-white p-8 text-center shadow-card">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-greenSoft text-[26px]">
            🧺
          </div>
          <h2 className="mt-4 font-display text-[24px] font-bold text-ink">
            Nothing to buy right now
          </h2>
          <p className="mt-2 text-[17px] text-muted">
            When something runs low or out, it will show up here by itself.
          </p>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.category.id} className="mt-7" aria-labelledby={`group-${encodeURIComponent(group.category.id)}`}>
            <div className="flex items-end justify-between gap-3">
              <h2
                id={`group-${encodeURIComponent(group.category.id)}`}
                className="flex items-center gap-2 font-display text-[22px] font-bold text-ink"
              >
                <span aria-hidden="true">{group.category.emoji}</span>
                {group.category.label}
              </h2>
              <span className="pb-0.5 text-[15px] text-muted">
                {group.rows.length} {group.rows.length === 1 ? "item" : "items"}
              </span>
            </div>

            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-card">
              {group.rows.map((item) => {
                const meta = STATUS_META[item.status];
                const isChecked = checked.has(item.id);
                return (
                  <li key={item.id} className={isChecked ? "bg-cream/70" : "bg-white"}>
                    <label className="flex min-h-[80px] cursor-pointer items-center gap-3 p-3.5">
                      <input
                        type="checkbox"
                        className="big-check"
                        checked={isChecked}
                        onChange={() => onToggle(item.id)}
                        aria-label={`Mark ${item.name} as bought`}
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image_url || "/products/placeholder.svg"}
                        alt=""
                        className={`h-14 w-14 shrink-0 rounded-xl border border-line bg-stone object-cover ${
                          isChecked ? "opacity-60" : ""
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-[18px] font-bold leading-snug ${
                            isChecked ? "text-muted line-through" : "text-ink"
                          }`}
                        >
                          {item.name}
                          {item.monthly && <span className="block text-sm text-brand-green">Monthly essential</span>}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[12px] font-bold uppercase tracking-wide ${meta.soft}`}
                          >
                            <span className={`h-2 w-2 rounded-full ${meta.dot}`} aria-hidden="true" />
                            {meta.label}
                          </span>
                          <span className="text-[13px] text-muted">
                            {formatUpdated(item.updated_at)}
                          </span>
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          onOpen(item);
                        }}
                        aria-label={`Change status for ${item.name}`}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-muted transition hover:bg-stone hover:text-ink"
                      >
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                          <path
                            d="M4 20h4l10-10-4-4L4 16v4zM13.5 6.5l4 4"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      {groups.length > 0 ? (
        <p className="mt-6 text-[15px] leading-relaxed text-muted">
          Tick items as you put them in the trolley, then tap the green button when you are home
          and everything is unpacked.
        </p>
      ) : null}

      <div className="fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-cream/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={onRestock}
            disabled={checkedCount === 0 || restocking}
            className="flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-green px-4 text-[18px] font-bold text-white transition hover:bg-[#275E36] disabled:bg-[#E2DFD9] disabled:text-[#6B655C]"
          >
            {restocking
              ? "Restocking…"
              : `Restocked All Checked Items${checkedCount > 0 ? ` (${checkedCount})` : ""}`}
          </button>
          {checkedCount === 0 ? (
            <p className="mt-1 text-center text-[14px] text-muted">
              Tick the items you have bought to enable this.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

