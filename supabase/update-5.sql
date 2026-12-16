-- =====================================================================
--  UPDATE 5  (run after update-4.sql.  Safe to re-run.)
--  Stock is changed by an amount (+/-), never overwritten, so two devices (or an offline
--  device that comes back online) can sell the same item without losing sales.
-- =====================================================================
create or replace function adjust_stock(p_sku text, p_delta int) returns int
language sql volatile as $$
  update variants set qty = qty + p_delta where sku = p_sku returning qty
$$;
revoke all on function adjust_stock(text, int) from public, anon;
grant execute on function adjust_stock(text, int) to authenticated;
