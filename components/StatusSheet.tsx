"use client";

import { categoryLabel, STATUS_META } from "@/lib/categories";
import { formatUpdated } from "@/lib/format";
import type { HouseholdItem, ItemStatus, PantryCategory } from "@/lib/types";
import Sheet from "./Sheet";

const OPTIONS: {
  status: ItemStatus;
  title: string;
  hint: string;
  glyph: string;
}[] = [
  {
    status: "in_stock",
    title: "We Have Plenty",
    hint: "Enough at home for now",
    glyph: "✓",
  },
  {
    status: "low",
    title: "Running Low — Add to Month-End List",
    hint: "Goes on the shopping list",
    glyph: "!",
  },
  {
    status: "out",
    title: "COMPLETELY OUT — Alert Family Now!",
    hint: "Pops up for everyone right away",
    glyph: "!!",
  },
];

interface StatusSheetProps {
  item: HouseholdItem | null;
  busy: boolean;
  onClose: () => void;
  onSelect: (status: ItemStatus) => void;
  onDelete?: (item: HouseholdItem) => void;
  categories: PantryCategory[];
}

export default function StatusSheet({ item, busy, onClose, onSelect, onDelete, categories }: StatusSheetProps) {
  if (!item) return null;
  const current = STATUS_META[item.status];

  return (
    <Sheet open onClose={onClose} dismissible={!busy} eyebrow={categoryLabel(item.category, categories)} title={item.name}>
      <div className="flex items-center gap-4 rounded-2xl border border-line bg-cream p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.image_url || "/products/placeholder.svg"}
          alt=""
          className="h-20 w-20 shrink-0 rounded-xl border border-line bg-stone object-cover"
        />
        <div className="min-w-0">
          <p className="text-[15px] text-muted">Right now</p>
          <p className="flex items-center gap-2 text-[19px] font-bold">
            <span className={`h-2.5 w-2.5 rounded-full ${current.dot}`} aria-hidden="true" />
            {current.label}
          </p>
          <p className="mt-0.5 text-[14px] text-muted">
            Updated {formatUpdated(item.updated_at)}
          </p>
        </div>
      </div>

      <p className="mt-5 text-[17px] font-bold text-ink">What&apos;s the situation?</p>

      <div className="mt-3 space-y-3">
        {OPTIONS.map((option) => {
          const meta = STATUS_META[option.status];
          const isCurrent = item.status === option.status;
          const isDarkText = option.status === "low";
          return (
            <button
              key={option.status}
              type="button"
              onClick={() => onSelect(option.status)}
              disabled={busy}
              className={`flex min-h-[84px] w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition active:scale-[0.995] disabled:opacity-60 ${meta.solid} ${
                isCurrent ? "ring-4 ring-ink/15 ring-offset-2" : ""
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[20px] font-bold ${
                  isDarkText ? "bg-ink/10 text-ink" : "bg-white/20 text-white"
                }`}
                aria-hidden="true"
              >
                {option.glyph}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[19px] font-bold leading-snug">{option.title}</span>
                <span
                  className={`mt-0.5 block text-[15px] ${
                    isDarkText ? "text-ink/75" : "text-white/85"
                  }`}
                >
                  {option.hint}
                </span>
              </span>
              {isCurrent ? (
                <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[12px] font-bold uppercase tracking-wide text-ink">
                  Now
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <p className="mt-3 min-h-[24px] text-center text-[15px] font-semibold text-muted" role="status">
        {busy ? "Saving for the whole family…" : ""}
      </p>

      {onDelete ? (
        <button type="button" onClick={() => onDelete(item)} disabled={busy}
          className="mt-2 min-h-[44px] w-full rounded-2xl px-4 font-semibold text-brand-redInk hover:bg-brand-redSoft disabled:opacity-50">
          Delete item
        </button>
      ) : null}
      <button
        type="button"
        onClick={onClose}
        disabled={busy}
        className="mt-1 min-h-[52px] w-full rounded-2xl px-4 text-[17px] font-semibold text-muted transition hover:bg-stone"
      >
        Cancel
      </button>
    </Sheet>
  );
}
