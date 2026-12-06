create table public.oct_website_checkout_settings (
  singleton boolean primary key default true check (singleton),
  paypal_enabled boolean not null default false,
  pickup_county text not null check (pickup_county = lower(pickup_county)),
  zelle_name text,
  zelle_recipient text,
  check ((zelle_name is null) = (zelle_recipient is null)),
  check (zelle_name is null or length(btrim(zelle_name)) between 2 and 120),
  check (zelle_recipient is null or length(btrim(zelle_recipient)) between 3 and 150)
);
alter table public.oct_website_checkout_settings enable row level security;
revoke all on public.oct_website_checkout_settings from public, anon, authenticated;
grant select, update on public.oct_website_checkout_settings to service_role;
insert into public.oct_website_checkout_settings (pickup_county) values ('orange');

alter table public.quote_requests
  add column checkout_method text check (checkout_method in ('paypal','zelle')),
  add column checkout_confirmed_at timestamptz,
  add constraint oct_website_checkout_has_confirmation
    check ((checkout_method is null) = (checkout_confirmed_at is null));

create function public.oct_create_website_checkout(p_request uuid)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  req public.quote_requests%rowtype;
  quote_customer uuid;
  quote_estimate uuid;
  quote_order uuid;
  breakdown jsonb;
  subtotal numeric;
  tax numeric;
  shipping numeric;
  total numeric;
begin
  select * into req from public.quote_requests where id=p_request for update;
  if not found or req.checkout_method is null or req.checkout_confirmed_at is null then
    raise exception 'Confirmed checkout request not found';
  end if;
  if req.converted_estimate_id is not null then
    select o.id into quote_order from public.orders o
    where o.estimate_id=req.converted_estimate_id and o.quote_review->>'checkout_method'=req.checkout_method;
    return quote_order;
  end if;

  breakdown:=req.website_pricing;
  subtotal:=(breakdown->>'subtotal')::numeric;
  tax:=(breakdown->>'tax')::numeric;
  shipping:=(breakdown->>'shipping')::numeric;
  total:=(breakdown->>'total')::numeric;
  if req.status <> 'new' or req.quantity not between 12 and 100 or req.needs_artwork
     or breakdown->>'source' is distinct from 'website_checkout'
     or (subtotal > 0 and tax >= 0 and shipping >= 0 and total = subtotal + tax + shipping) is distinct from true
     or (req.delivery='shipping' and (shipping=0 or req.shipping_state is distinct from 'FL')) then
    raise exception 'Checkout conditions are no longer valid';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(lower(btrim(req.email)),0));
  select c.id into quote_customer from public.customers c
    where lower(btrim(c.email))=lower(btrim(req.email)) order by c.created_at,c.id limit 1;
  if quote_customer is null then
    insert into public.customers (name,company,email,phone,address)
      values (req.customer_name,req.company,req.email,req.phone,req.shipping_address)
      returning id into quote_customer;
  end if;

  insert into public.estimates (estimate_number,customer_id,status,subtotal,tax,shipping,total,notes,legacy_payload,pricing_details)
    values ('OCT-E-'||replace(req.id::text,'-',''),quote_customer,'approved',subtotal,tax,shipping,total,req.notes,
      to_jsonb(req)-'request_key',
      breakdown||jsonb_build_object('reviewed',true,'shipping_known',true))
    returning id into quote_estimate;

  insert into public.orders (order_number,customer_id,estimate_id,status,total,quote_review,legacy_payload,fulfillment_method)
    values (replace(req.request_number,'OCT-Q-','OCT-'),quote_customer,quote_estimate,'awaiting_payment',total,
      jsonb_build_object('decision','approved','total',total,'financials',breakdown,'checkout_method',req.checkout_method,
        'approved_at',req.checkout_confirmed_at,'approval_source','website_preview','production_days',req.production_days),
      jsonb_build_object(
        'data',jsonb_build_object('name',req.customer_name,'company',req.company,'productName',req.product,
          'color',req.color,'sizes',req.sizes,'front',req.front_print,'back',req.back_print,'notes',req.notes),
        'pricing',jsonb_build_object('quantity',req.quantity,'pending',false),'quote_request_id',req.id),
      case req.delivery when 'shipping' then 'shipping' else 'pickup' end)
    returning id into quote_order;

  insert into public.order_items (order_id,product_name,color,size,quantity,unit_price,print_front,print_back)
    select quote_order,req.product,req.color,s.key,s.value::integer,(breakdown->>'unit_price')::numeric,
      coalesce(req.front_print,'None')<>'None',coalesce(req.back_print,'None')<>'None'
    from jsonb_each_text(req.sizes) s where s.value::integer>0;
  update public.quote_requests set converted_estimate_id=quote_estimate,status='converted' where id=req.id;
  return quote_order;
end;
$$;
revoke all on function public.oct_create_website_checkout(uuid) from public,anon,authenticated;
grant execute on function public.oct_create_website_checkout(uuid) to service_role;

create function public.oct_submit_website_checkout(p_request jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  draft public.quote_requests%rowtype;
  saved public.quote_requests%rowtype;
  inserted boolean;
begin
  draft:=jsonb_populate_record(null::public.quote_requests,p_request);
  if draft.request_key is null or draft.checkout_method is null then
    raise exception 'Website checkout key or payment method missing';
  end if;
  insert into public.quote_requests (
    id,request_number,request_key,customer_name,company,email,phone,product,color,sizes,quantity,
    front_print,back_print,front_dimensions,back_dimensions,delivery,shipping_address,need_by,notes,
    file_paths,shipping_street,shipping_unit,shipping_city,shipping_state,shipping_zip,needs_artwork,
    production_mode,production_days,rush_fee,website_pricing,checkout_method,checkout_confirmed_at
  ) values (
    draft.id,draft.request_number,draft.request_key,draft.customer_name,draft.company,draft.email,
    draft.phone,draft.product,draft.color,draft.sizes,draft.quantity,draft.front_print,draft.back_print,
    draft.front_dimensions,draft.back_dimensions,draft.delivery,draft.shipping_address,draft.need_by,draft.notes,
    draft.file_paths,draft.shipping_street,draft.shipping_unit,draft.shipping_city,draft.shipping_state,
    draft.shipping_zip,draft.needs_artwork,draft.production_mode,draft.production_days,draft.rush_fee,
    draft.website_pricing,draft.checkout_method,draft.checkout_confirmed_at
  ) on conflict (request_key) do nothing returning * into saved;
  inserted:=found;
  if inserted then
    perform public.oct_create_website_checkout(saved.id);
    select * into saved from public.quote_requests where id=draft.id;
  else
    select * into saved from public.quote_requests where request_key=draft.request_key;
  end if;
  return jsonb_build_object('inserted',inserted,'id',saved.id,'request_number',saved.request_number,
    'converted_estimate_id',saved.converted_estimate_id,'checkout_method',saved.checkout_method);
end;
$$;
revoke all on function public.oct_submit_website_checkout(jsonb) from public,anon,authenticated;
grant execute on function public.oct_submit_website_checkout(jsonb) to service_role;
