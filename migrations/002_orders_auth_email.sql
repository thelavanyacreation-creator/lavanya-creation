-- Lavanya Creation (Urban Store) — Ensure public.orders stores verified Neon Auth user_id & user_email

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS user_id UUID NULL,
  ADD COLUMN IF NOT EXISTS user_email TEXT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_email ON public.orders (user_email);
