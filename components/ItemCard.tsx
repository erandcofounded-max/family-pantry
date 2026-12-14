"use client";

import { categoryLabel, STATUS_META } from "@/lib/categories";
import type { HouseholdItem } from "@/lib/types";

interface ItemCardProps {
  item: HouseholdItem;
  onOpen: (item: HouseholdItem) => void;
}

export default function ItemCard({ item, onOpen }: ItemCardProps) {
  const meta = STATUS_META[item.status];

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      aria-label={`${item.name}, ${meta.label}. Change status`}
      className="group flex flex-col rounded-3xl border border-line bg-white p-3 text-left shadow-card transition hover:border-[#CFCAC0] hover:shadow-lift active:scale-[0.99]"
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
      <p className="mt-0.5 text-[15px] leading-snug text-muted">{categoryLabel(item.category)}</p>

      <span
        className={`mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 px-2 text-center text-[16px] font-bold ${meta.soft}`}
      >
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`} aria-hidden="true" />
        {meta.label}
      </span>
      {item.monthly && <span className="mt-2 text-sm font-bold text-brand-green">Every month</span>}
    </button>
  );
}
