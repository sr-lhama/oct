create table private.oct_website_payment_followups (
  order_id uuid primary key references public.orders(id) on delete cascade,
  request_id uuid not null unique references public.quote_requests(id) on delete cascade,
  stage smallint not null default 0 check (stage between 0 and 5),
  due_at timestamptz not null default now(),
  lease_token uuid,
  lease_until timestamptz
);

create index oct_website_payment_followups_due
  on private.oct_website_payment_followups (due_at) where stage < 5;

alter table private.oct_website_payment_followups enable row level security;
revoke all on private.oct_website_payment_followups from public, anon, authenticated;
grant select, insert, update on private.oct_website_payment_followups to service_role;

create function private.oct_enqueue_website_payment_followup()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  insert into private.oct_website_payment_followups (order_id, request_id)
  select o.id, new.id
  from public.orders o
  where o.estimate_id = new.converted_estimate_id
    and o.status = 'awaiting_payment'
    and o.quote_review->>'approval_source' = 'website_preview'
    and o.quote_review->>'checkout_method' = new.checkout_method
  on conflict do nothing;
  return new;
end;
$$;

create trigger oct_enqueue_website_payment_followup
after update of converted_estimate_id on public.quote_requests
for each row when (
  new.converted_estimate_id is distinct from old.converted_estimate_id
  and new.checkout_method is not null and new.checkout_confirmed_at is not null
)
execute function private.oct_enqueue_website_payment_followup();

create function private.oct_checkout_followup_unpaid(p_order uuid)
returns boolean
language sql stable
set search_path = ''
as $$
  select exists (
    select 1 from public.orders o
    where o.id = p_order and o.status = 'awaiting_payment'
      and o.quote_review->>'approval_source' = 'website_preview'
      and not exists (
        select 1 from public.payments p where p.order_id = o.id
          and (p.paid_at is not null or lower(p.status) in ('paid','completed','pending','processing'))
      )
      and not exists (
        select 1 from public.oct_paypal_live_invoices i
        where i.order_id = o.id and i.verified_paid_at is not null
      )
  );
$$;

create function public.oct_claim_website_payment_followups(p_token text)
returns table (order_id uuid, request_id uuid, stage smallint, lease_token uuid)
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from private.oct_quote_followup_settings s where s.token = p_token) then
    raise exception 'Invalid job token' using errcode = '42501';
  end if;

  return query
  with due as (
    select q.order_id
    from private.oct_website_payment_followups q
    join public.orders o on o.id = q.order_id
    where q.stage < 5 and q.due_at <= now() and (q.lease_until is null or q.lease_until < now())
      and ((q.stage = 0 and o.status not in ('cancelled','not_converted'))
        or (q.stage > 0 and private.oct_checkout_followup_unpaid(q.order_id)))
    order by q.due_at, q.order_id
    limit 6 for update of q skip locked
  )
  update private.oct_website_payment_followups q
  set lease_token = gen_random_uuid(), lease_until = now() + interval '10 minutes'
  from due d where d.order_id = q.order_id
  returning q.order_id, q.request_id, q.stage, q.lease_token;
end;
$$;

create function public.oct_website_payment_followup_current(p_order uuid, p_lease uuid, p_stage smallint)
returns boolean
language sql stable
set search_path = ''
as $$
  select exists (
    select 1 from private.oct_website_payment_followups q
    join public.orders o on o.id = q.order_id
    where q.order_id = p_order and q.lease_token = p_lease
      and q.lease_until > now() and q.stage = p_stage and q.due_at <= now()
      and ((q.stage = 0 and o.status not in ('cancelled','not_converted'))
        or (q.stage between 1 and 4 and private.oct_checkout_followup_unpaid(p_order)))
  );
$$;

create function public.oct_finish_website_payment_followup(p_order uuid, p_lease uuid, p_stage smallint)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  update private.oct_website_payment_followups
  set stage = stage + 1, due_at = now() + interval '24 hours', lease_token = null, lease_until = null
  where order_id = p_order and lease_token = p_lease and stage = p_stage and stage between 0 and 3;
  return found;
end;
$$;

create function public.oct_close_website_payment_followup(p_order uuid, p_lease uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  payment_method text;
begin
  -- Use the same invoice-before-order lock sequence as the PayPal payment callback.
  perform 1 from public.oct_paypal_live_invoices where order_id = p_order for update;
  select o.quote_review->>'checkout_method' into payment_method
  from public.orders o where o.id = p_order for update;
  if not public.oct_website_payment_followup_current(p_order, p_lease, 4::smallint)
    or payment_method is null or payment_method not in ('paypal','zelle') then
    return false;
  end if;
  if payment_method = 'paypal' and not exists (
    select 1 from public.oct_paypal_live_invoices i where i.order_id = p_order
      and i.creation_lease_until > now()
      and i.paypal_status in ('DRAFT','CANCELLED')
      and i.payment_url is null
  ) then
    return false;
  end if;

  update public.orders set status = 'cancelled' where id = p_order;
  update private.oct_website_payment_followups
  set stage = 5, lease_token = null, lease_until = null
  where order_id = p_order and lease_token = p_lease and stage = 4;
  return found;
end;
$$;

revoke all on function private.oct_enqueue_website_payment_followup(),
  private.oct_checkout_followup_unpaid(uuid), public.oct_claim_website_payment_followups(text),
  public.oct_website_payment_followup_current(uuid,uuid,smallint),
  public.oct_finish_website_payment_followup(uuid,uuid,smallint),
  public.oct_close_website_payment_followup(uuid,uuid)
  from public, anon, authenticated;

grant execute on function private.oct_enqueue_website_payment_followup(),
  private.oct_checkout_followup_unpaid(uuid), public.oct_claim_website_payment_followups(text),
  public.oct_website_payment_followup_current(uuid,uuid,smallint),
  public.oct_finish_website_payment_followup(uuid,uuid,smallint),
  public.oct_close_website_payment_followup(uuid,uuid)
  to service_role;

select cron.schedule(
  'oct-website-payment-followup',
  '* * * * *',
  $job$
  select net.http_post(
    url := 'https://xemugzorxsmzmuuiidgu.supabase.co/functions/v1/oct-quote-request',
    headers := jsonb_build_object('Content-Type','application/json','x-oct-job-token',s.token),
    body := '{"action":"website-payment-followup"}'::jsonb,
    timeout_milliseconds := 55000
  ) from private.oct_quote_followup_settings s;
  $job$
);
