"use client";

import { useEffect, useRef, useState } from "react";
import { CATEGORY_NAME_LIMIT } from "@/lib/categories";
import { uploadItemPhoto } from "@/lib/store";
import type { CategoryId, NewItemInput, PantryCategory } from "@/lib/types";
import Sheet from "./Sheet";

interface AddItemSheetProps {
  open: boolean;
  onClose: () => void;
  onAdd: (input: NewItemInput) => Promise<void>;
  categories: PantryCategory[];
  onCreateCategory?: (label: string) => Promise<{ category: PantryCategory; created: boolean }>;
}

export default function AddItemSheet({ open, onClose, onAdd, categories, onCreateCategory }: AddItemSheetProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CategoryId>("groceries");
  const [newCategoryOpen, setNewCategoryOpen] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [categoryNote, setCategoryNote] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const categoryInputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setName("");
      setCategory("groceries");
      setNewCategoryOpen(false);
      setCategoryName("");
      setCategoryNote("");
      setPhoto(null);
      setPreview(null);
      setError(null);
      setBusy(false);
      setProgress("");
    }
  }, [open]);

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("That file is not a photo. Please choose a picture or use the default.");
      return;
    }
    setError(null);
    setPhoto(file);
  };

  useEffect(() => {
    if (newCategoryOpen) categoryInputRef.current?.focus();
  }, [newCategoryOpen]);

  const saveCategory = async () => {
    if (!onCreateCategory || busy || addingCategory) return;
    setAddingCategory(true);
    setCategoryNote("");
    try {
      const result = await onCreateCategory(categoryName);
      setCategory(result.category.id);
      setCategoryNote(result.created ? "Category saved and selected." : "That category already exists. It is now selected.");
      setCategoryName("");
      setNewCategoryOpen(false);
    } catch (categoryError) {
      setCategoryNote(categoryError instanceof Error ? categoryError.message : "Could not save the category.");
    } finally {
      setAddingCategory(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || addingCategory) return;
    if (newCategoryOpen) {
      setCategoryNote("Save the new category or cancel it before adding the item.");
      categoryInputRef.current?.focus();
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please type the item name first.");
      return;
    }

    setBusy(true);
    setError(null);
    let imageUrl: string | null = null;

    try {
      if (photo) {
        setProgress("Uploading photo…");
        imageUrl = await uploadItemPhoto(photo);
      }
      setProgress("Adding item…");
      await onAdd({ name: trimmed, category, image_url: imageUrl });
      onClose();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "That did not save. Please try again.",
      );
    } finally {
      setBusy(false);
      setProgress("");
    }
  };

  return (
    <Sheet open={open} onClose={onClose} dismissible={!busy && !addingCategory} eyebrow="New household item" title="Add New Item">
      <form onSubmit={submit}>
        <label htmlFor="item-name" className="block text-[17px] font-bold text-ink">
          What is it?
        </label>
        <input
          id="item-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Dry dog food"
          autoComplete="off"
          maxLength={80}
          className="mt-2 min-h-[56px] w-full rounded-2xl border-2 border-line bg-cream px-4 text-[18px] text-ink placeholder:text-[#9A948A] focus:border-ink focus:bg-white focus:outline-none"
        />

        <fieldset className="mt-5">
          <legend className="text-[17px] font-bold text-ink">Which section?</legend>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {categories.map((option) => {
              const selected = category === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setCategory(option.id)}
                  aria-pressed={selected}
                  disabled={busy || addingCategory}
                  className={`flex min-h-[56px] items-center gap-2 rounded-xl border-2 px-3 text-left text-[16px] font-semibold transition ${
                    selected
                      ? "border-ink bg-ink text-white"
                      : "border-line bg-white text-ink hover:bg-stone"
                  }`}
                >
                  <span className="text-[19px]" aria-hidden="true">
                    {option.emoji}
                  </span>
                  <span className="leading-snug">{option.label}</span>
                </button>
              );
            })}
          </div>
          {onCreateCategory ? (
            <>
              {newCategoryOpen ? (
                <div className="mt-3 rounded-xl border border-line bg-cream p-3">
                  <label htmlFor="new-category-name" className="block text-[15px] font-semibold">Category name</label>
                  <input id="new-category-name" ref={categoryInputRef} value={categoryName}
                    onChange={(event) => setCategoryName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        void saveCategory();
                      }
                    }}
                    disabled={addingCategory} autoComplete="off" maxLength={CATEGORY_NAME_LIMIT * 2}
                    aria-describedby="category-feedback" placeholder="e.g. Freezer"
                    className="mt-2 min-h-[48px] w-full rounded-xl border-2 border-line bg-white px-3 text-[17px] focus:border-ink focus:outline-none" />
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" disabled={addingCategory} onClick={() => void saveCategory()}
                      className="min-h-[44px] rounded-xl bg-ink px-4 font-semibold text-white disabled:opacity-50">
                      {addingCategory ? "Saving…" : "Save category"}
                    </button>
                    <button type="button" disabled={addingCategory} onClick={() => { setNewCategoryOpen(false); setCategoryNote(""); setCategoryName(""); }}
                      className="min-h-[44px] rounded-xl px-3 font-semibold text-muted hover:bg-white disabled:opacity-50">
                      Never mind
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" disabled={busy} onClick={() => { setCategoryNote(""); setNewCategoryOpen(true); }}
                  className="mt-2 min-h-[44px] rounded-xl border border-dashed border-line px-3 font-semibold text-ink hover:bg-cream disabled:opacity-50">
                  + New category
                </button>
              )}
              <p id="category-feedback" className="mt-1 text-[14px] font-semibold text-muted" role="status">{categoryNote}</p>
            </>
          ) : null}
        </fieldset>

        <div className="mt-5">
          <p className="text-[17px] font-bold text-ink">Photo</p>
          <p className="mt-0.5 text-[15px] text-muted">
            A picture helps everyone spot the right product. Optional.
          </p>

          <div className="mt-3 flex items-center gap-4">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-line bg-stone">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview ?? "/products/placeholder.svg"}
                alt={preview ? "Selected photo preview" : "Default product picture"}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                disabled={busy}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-line bg-white px-3 text-[16px] font-semibold hover:bg-stone disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                  <path
                    d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.8" />
                </svg>
                Take a photo
              </button>
              <button
                type="button"
                onClick={() => galleryRef.current?.click()}
                disabled={busy}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-line bg-white px-3 text-[16px] font-semibold hover:bg-stone disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M4 16l5-5 4 4 2-2 5 5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                  <circle cx="9" cy="9" r="1.5" fill="currentColor" />
                </svg>
                Choose from gallery
              </button>
            </div>
          </div>

          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={handleFile}
            tabIndex={-1}
            aria-hidden="true"
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFile}
            tabIndex={-1}
            aria-hidden="true"
          />

          {photo ? (
            <button
              type="button"
              onClick={() => setPhoto(null)}
              className="mt-3 min-h-[44px] rounded-xl px-2 text-[15px] font-semibold text-muted underline underline-offset-4 hover:text-ink"
            >
              Use the default picture instead
            </button>
          ) : null}
        </div>

        <p
          className={`mt-4 min-h-[24px] text-[15px] font-semibold ${
            error ? "text-brand-red" : "text-muted"
          }`}
          role="status"
          aria-live="polite"
        >
          {error ?? (busy ? progress : "")}
        </p>

        <button
          type="submit"
          disabled={busy || addingCategory}
          className="mt-1 flex min-h-[60px] w-full items-center justify-center rounded-2xl bg-ink px-4 text-[19px] font-bold text-white transition hover:bg-[#33332F] disabled:opacity-60"
        >
          {busy ? "Saving…" : "Add to Inventory"}
        </button>
        <button
          type="button"
          onClick={onClose}
          disabled={busy || addingCategory}
          className="mt-1 min-h-[52px] w-full rounded-2xl px-4 text-[17px] font-semibold text-muted hover:bg-stone"
        >
          Cancel
        </button>
      </form>
    </Sheet>
  );
}
