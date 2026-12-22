-- Lavanya Creation (Urban Store) — Update Orders Payment Check Constraints for Razorpay, UPI, and COD
ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_payment_method_check,
  ADD CONSTRAINT orders_payment_method_check
    CHECK (payment_method IN ('upi', 'cod', 'razorpay')),
  DROP CONSTRAINT IF EXISTS orders_payment_status_check,
  ADD CONSTRAINT orders_payment_status_check
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'cod_pending', 'upi_submitted'));
