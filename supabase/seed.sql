-- ============================================================================
-- Starter inventory: 8 realistic household items.
-- Run after schema.sql. Safe to run more than once.
-- ============================================================================

insert into public.household_items (id, name, category, status, image_url, updated_by)
values
  ('00000000-0000-4000-8000-000000000001', 'Dry Dog Food',      'pet',      'out',      '/products/dog-food.svg',      'Family member'),
  ('00000000-0000-4000-8000-000000000002', 'Dishwashing Liquid','cleaning', 'low',      '/products/dish-soap.svg',     'Family member'),
  ('00000000-0000-4000-8000-000000000003', 'Laundry Pods',      'cleaning', 'in_stock', '/products/laundry-pods.svg',  'Family member'),
  ('00000000-0000-4000-8000-000000000004', 'Fresh Milk',        'fridge',   'low',      '/products/milk.svg',          'Family member'),
  ('00000000-0000-4000-8000-000000000005', 'Jasmine Rice',      'groceries','in_stock', '/products/rice.svg',          'Family member'),
  ('00000000-0000-4000-8000-000000000006', 'Toilet Paper',      'bathroom', 'in_stock', '/products/toilet-paper.svg',  'Family member'),
  ('00000000-0000-4000-8000-000000000007', 'Cooking Oil',       'groceries','in_stock', '/products/cooking-oil.svg',   'Family member'),
  ('00000000-0000-4000-8000-000000000008', 'Coffee Beans',      'groceries','in_stock', '/products/coffee.svg',        'Family member')
on conflict (id) do nothing;
