"use client";

export type TabId = "inventory" | "list";

interface BottomNavProps {
  tab: TabId;
  buyCount: number;
  onChange: (tab: TabId) => void;
}

function InventoryIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
      <path
        d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-5v-6H10v6H5a1 1 0 01-1-1v-9.5z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
      <path
        d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function BottomNav({ tab, buyCount, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Main sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-md">
        <button
          type="button"
          onClick={() => onChange("inventory")}
          aria-current={tab === "inventory" ? "page" : undefined}
          className={`relative flex min-h-[72px] flex-1 flex-col items-center justify-center gap-1 px-3 text-[15px] font-bold transition ${
            tab === "inventory" ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          <span
            className={`absolute inset-x-8 top-0 h-[3px] rounded-b-full ${
              tab === "inventory" ? "bg-ink" : "bg-transparent"
            }`}
            aria-hidden="true"
          />
          <InventoryIcon />
          Inventory
        </button>

        <button
          type="button"
          onClick={() => onChange("list")}
          aria-current={tab === "list" ? "page" : undefined}
          className={`relative flex min-h-[72px] flex-1 flex-col items-center justify-center gap-1 px-3 text-[15px] font-bold transition ${
            tab === "list" ? "text-ink" : "text-muted hover:text-ink"
          }`}
        >
          <span
            className={`absolute inset-x-8 top-0 h-[3px] rounded-b-full ${
              tab === "list" ? "bg-ink" : "bg-transparent"
            }`}
            aria-hidden="true"
          />
          <span className="relative">
            <ListIcon />
            {buyCount > 0 ? (
              <span className="absolute -right-3 -top-2 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-red px-1 text-[12px] font-bold text-white">
                {buyCount}
              </span>
            ) : null}
          </span>
          Monthly Shopping List
        </button>
      </div>
    </nav>
  );
}
