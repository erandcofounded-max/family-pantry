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
2. Open **SQL Editor**, paste and run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Copy `.env.example` to `.env.local` and fill in **Project Settings → API**:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
NEXT_PUBLIC_FAMILY_PIN=1234
```

4. Restart `npm run dev`. The warning strip disappears and every status change is written to
   `household_items`, pushed to other phones through Supabase Realtime, and product photos are
   uploaded to the public `product-images` storage bucket.

## What is included

- **Urgent section** at the top of the home screen listing everything marked `out`, plus a
  dismissible red alert on other family members' screens the moment an item is marked out.
- **Large product cards** with a photo, category and color-coded status button
  (green *Plenty Left*, amber *Running Low*, red *OUT NOW*).
- **One-tap status sheet** with three oversized buttons and a confirmation of the current state.
- **Category pills**: All Items, Groceries & Pantry, Fridge & Dairy, Cleaning & Laundry,
  Bathroom & Toiletries, Pet / Dog Food.
- **Add New Item** with camera capture, gallery upload (resized in the browser before upload) or
  the default illustration.
- **Monthly Shopping List** tab grouped by category, with big checkboxes and a
  *Restocked All Checked Items* button that resets the ticked items to *Plenty Left*.
- **Family PIN gate** backed by `NEXT_PUBLIC_FAMILY_PIN`.
- **Supabase Realtime** subscription on `public.household_items`.

## Database

`supabase/schema.sql` creates:

- `public.household_items` (`id`, `name`, `category`, `status`, `image_url`, `updated_by`,
  `updated_at`) with check constraints, RLS and open family policies.
- Realtime publication for the table (`replica identity full`).
- The public `product-images` bucket with read/write policies for the family app.

`supabase/seed.sql` inserts Dry Dog Food, Dishwashing Liquid, Laundry Pods, Fresh Milk,
Jasmine Rice, Toilet Paper, Cooking Oil and Coffee Beans.

> The policies are intentionally open for a private household app with no accounts. They are
> not suitable for a public multi-tenant product.

## Month-end groceries and upgrades

For an existing Supabase pantry, run `supabase/schema.sql` in the SQL Editor
before deploying this version. It preserves the existing items. Skip the seed file.
Browser-only pantries keep the original inventory key and need no setup.

- Use **Add Category** to create a section. Select it before adding an item to
  preselect that section in the form.
- Open an item and turn on **Buy every month**. It appears once in **Month-end groceries**
  even when stocked. Check it and tap **Restocked All Checked Items** to finish
  this month's purchase. It returns next calendar month (device local time).
  Low and out items always appear, including after a monthly purchase.
- **Delete item** asks for confirmation. It removes local demo items or sets
  `archived = true` in Supabase. A database administrator can restore a shared
  item by setting that flag to false. Uploaded photos are retained.
