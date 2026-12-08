"use client";

import { categoryLabel, STATUS_META } from "@/lib/categories";
import type { HouseholdItem, PantryCategory } from "@/lib/types";

interface ItemCardProps {
  item: HouseholdItem;
  onOpen: (item: HouseholdItem) => void;
  onDelete?: (item: HouseholdItem) => void;
  categories: PantryCategory[];
}

export default function ItemCard({ item, onOpen, onDelete, categories }: ItemCardProps) {
  const meta = STATUS_META[item.status];

  return (
    <article className="flex min-w-0 flex-col rounded-3xl border border-line bg-white p-3 shadow-card transition hover:border-[#CFCAC0] hover:shadow-lift">
      <button
        type="button"
        onClick={() => onOpen(item)}
        aria-label={`${item.name}, ${meta.label}. Change status`}
        className="group flex flex-1 flex-col rounded-2xl text-left active:scale-[0.99]"
      >
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-line/70 bg-stone">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image_url || "/products/placeholder.svg"}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
          {item.status === "out" ? (
            <span className="absolute left-2 top-2 rounded-lg bg-brand-red px-2 py-1 text-[12px] font-bold uppercase tracking-wide text-white shadow-card">
              Out now
            </span>
          ) : null}
        </div>

        <h3 className="mt-3 text-[18px] font-bold leading-snug text-ink">{item.name}</h3>
        <p className="mt-0.5 text-[15px] leading-snug text-muted">{categoryLabel(item.category, categories)}</p>

        <span
          className={`mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 px-2 text-center text-[16px] font-bold ${meta.soft}`}
        >
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
          {meta.label}
        </span>
      </button>
      {onDelete ? (
        <button type="button" onClick={() => onDelete(item)} aria-label={"Delete " + item.name}
          className="mt-1 flex min-h-[44px] w-full items-center justify-center rounded-xl px-2 text-[14px] font-semibold text-brand-redInk transition hover:bg-brand-redSoft">
          Delete
        </button>
      ) : null}
    </article>
  );
}
