# Our Family Pantry

A mobile-first household tracker for groceries, cleaning supplies, toiletries and pet food.
Mark what is left with one tap, alert the family the moment something runs out, and let the
monthly shopping list build itself.

Built with Next.js (App Router), Tailwind CSS and Supabase (Postgres + Storage + Realtime).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 and enter the family PIN. The default PIN is **1234**
(change it with `NEXT_PUBLIC_FAMILY_PIN`). It is remembered in `localStorage`, so each
phone asks only once.

Without Supabase keys the app runs in **demo mode**: the eight starter items live in this
browser's `localStorage`, photos are stored as data URLs, and changes stay on that device.

## Connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `supabase/schema.sql`, then
   `supabase/migrations/20261208_categories_and_item_removal.sql`, then
   `supabase/seed.sql` if you want the example items.
3. Copy `.env.example` to `.env.local` and fill in **Project Settings → API**:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
NEXT_PUBLIC_FAMILY_PIN=1234
```

4. Restart `npm run dev`. The warning strip disappears and every status change is written to
   `household_items`, pushed to other phones through Supabase Realtime, and product photos are
   uploaded to the public `product-images` storage bucket.

## Update an existing Supabase pantry

Run only [the categories and item removal migration](supabase/migrations/20261208_categories_and_item_removal.sql)
in the Supabase SQL Editor **before enabling the new app build**. It preserves existing item rows
and category names; it does not add example items or change product photos. If the migration has
not been applied, inventory and preset categories still work but the app hides the new controls.

## What is included

- **Urgent section** at the top of the home screen listing everything marked `out`, plus a
  dismissible red alert on other family members' screens the moment an item is marked out.
- **Large product cards** with a photo, category and color-coded status button
  (green *Plenty Left*, amber *Running Low*, red *OUT NOW*).
- **One-tap status sheet** with three oversized buttons and a confirmation of the current state.
- **Category pills**: All Items, Groceries & Pantry, Fridge & Dairy, Cleaning & Laundry,
  Bathroom & Toiletries, Pet / Dog Food, and any custom categories.
- **New category** in Add New Item saves a reusable category and selects it. Names are trimmed,
  and typing a different capitalization selects the current category instead of creating a duplicate.
- **Delete** on an item card (or **Delete item** in its details) asks for confirmation before
  removing that item from inventory, urgent items and the shopping list. **Undo** is available for
  30 seconds. On Supabase this archives the item rather than permanently deleting the row or photo.
- **Add New Item** with camera capture, gallery upload (resized in the browser before upload) or
  the default illustration.
- **Monthly Shopping List** tab grouped by category, with big checkboxes and a
  *Restocked All Checked Items* button that resets the ticked items to *Plenty Left*.
- **Family PIN gate** backed by `NEXT_PUBLIC_FAMILY_PIN`.
- **Supabase Realtime** subscriptions for inventory and shared categories.

## Database

`supabase/schema.sql` creates:

- `public.household_items` (`id`, `name`, `category`, `status`, `image_url`, `updated_by`,
  `updated_at`) with check constraints, RLS and open family policies.
- Realtime publication for the table (`replica identity full`).
- The public `product-images` bucket with read/write policies for the family app.

The migration adds a shared `household_categories` table with case-insensitive unique labels and
a foreign key from the inventory, plus a nullable `deleted_at` column for reversible item removal.
It allows category reads and custom-category inserts through the existing app roles, but does
not grant direct item or category deletion. Categories persist across browsers in Supabase mode;
demo mode stores categories in the same browser, even after all items in a category are removed.

`supabase/seed.sql` inserts Dry Dog Food, Dishwashing Liquid, Laundry Pods, Fresh Milk,
Jasmine Rice, Toilet Paper, Cooking Oil and Coffee Beans.

> The browser PIN is a convenience gate, **not** database authentication. The existing single
> pantry uses unauthenticated Supabase reads/updates; the new migration does not add family
> identities or change this security model. Use real Supabase authentication and scoped row
> policies before exposing the app/data on a public or multi-family deployment.
