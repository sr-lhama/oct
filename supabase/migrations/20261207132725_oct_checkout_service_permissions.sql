-- The website checkout and PayPal RPCs run with the backend service role.
grant insert (name, company, email, phone, address)
  on public.customers to service_role;
grant insert (estimate_number, customer_id, status, subtotal, tax, shipping, total,
  notes, legacy_payload, pricing_details)
  on public.estimates to service_role;
grant insert (order_id, product_name, color, size, quantity, unit_price, print_front, print_back)
  on public.order_items to service_role;

-- These columns support checkout status and the verified PayPal payment callback.
grant select (id, order_id, provider, provider_reference, amount, status, paid_at),
  insert (order_id, provider, provider_reference, amount, status, paid_at)
  on public.payments to service_role;
