"use client";

import { categoryLabel } from "@/lib/categories";
import type { HouseholdItem, PantryCategory } from "@/lib/types";

interface UrgentSectionProps {
  items: HouseholdItem[];
  categories: PantryCategory[];
  onOpen: (item: HouseholdItem) => void;
}

export default function UrgentSection({ items, onOpen, categories }: UrgentSectionProps) {
  return (
    <section
      aria-labelledby="urgent-heading"
      className="mt-6 overflow-hidden rounded-3xl border-2 border-brand-redLine bg-brand-redSoft"
    >
      <div className="flex items-start gap-3 p-5 pb-4">
        <span className="text-[26px] leading-none" aria-hidden="true">
          🚨
        </span>
        <div className="min-w-0">
          <h2
            id="urgent-heading"
            className="font-display text-[25px] font-bold leading-tight text-brand-redInk"
          >
            Urgent: Out of Stock Now
          </h2>
          <p className="mt-1 text-[16px] leading-snug text-[#7A2E2E]">
            {items.length > 0
              ? "Tap an item once someone has bought it."
              : "Nothing has run out. Everyone is covered."}
          </p>
        </div>
      </div>

      {items.length > 0 ? (
        <ul className="grid gap-2 px-4 pb-4 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onOpen(item)}
                className="flex min-h-[76px] w-full items-center gap-3 rounded-2xl border border-brand-redLine bg-white p-2.5 pr-3 text-left transition hover:border-brand-red active:scale-[0.995]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image_url || "/products/placeholder.svg"}
                  alt=""
                  className="h-14 w-14 shrink-0 rounded-xl border border-line bg-stone object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[18px] font-bold leading-snug text-ink">
                    {item.name}
                  </span>
                  <span className="block text-[14px] text-brand-redInk">
                    {categoryLabel(item.category, categories)} · needs buying now
                  </span>
                </span>
                <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-brand-red" fill="none" aria-hidden="true">
                  <path
                    d="M9 5l7 7-7 7"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mx-4 mb-4 flex min-h-[60px] items-center gap-3 rounded-2xl border border-brand-greenLine bg-white px-4">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-greenSoft text-[16px] font-bold text-brand-green"
            aria-hidden="true"
          >
            ✓
          </span>
          <p className="text-[16px] font-semibold text-brand-green">
            All essentials are stocked right now.
          </p>
        </div>
      )}
    </section>
  );
}
