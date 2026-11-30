-- Preserve operator-only translations without altering visitor-facing message content.
alter table public.oct_llama_messages
  add column if not exists translation_pt text,
  add column if not exists translation_language text check (translation_language in ('en','es','pt')),
  add column if not exists translation_checked_at timestamptz,
  add column if not exists translation_request_id uuid;
create unique index if not exists oct_llama_staff_translation_request
  on public.oct_llama_messages(conversation_id,translation_request_id) where translation_request_id is not null;
alter table public.oct_llama_daily add column if not exists translation_calls integer not null default 0 check (translation_calls >= 0);

create or replace function public.oct_llama_reserve_translation()
returns boolean language plpgsql security invoker set search_path=public,pg_temp as $$
declare d date := (now() at time zone 'America/New_York')::date; reserved integer;
begin
  insert into public.oct_llama_daily(day) values(d) on conflict do nothing;
  update public.oct_llama_daily set translation_calls=translation_calls+1
   where day=d and translation_calls<100 returning translation_calls into reserved;
  return reserved is not null;
end;
$$;
revoke all on function public.oct_llama_reserve_translation() from public,anon,authenticated;
grant execute on function public.oct_llama_reserve_translation() to service_role;

create or replace function public.oct_llama_send_translated_staff(p_conversation uuid,p_request uuid,p_content text,p_portuguese text,p_language text)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare c public.oct_llama_conversations%rowtype; existing bigint;
begin
 select * into c from public.oct_llama_conversations where id=p_conversation for update;
 if not found then return jsonb_build_object('error','not_found'); end if;
 select id into existing from public.oct_llama_messages where conversation_id=p_conversation and translation_request_id=p_request;
 if existing is not null then return jsonb_build_object('id',existing); end if;
 if c.status<>'human' or c.agent_accepted_at is null then return jsonb_build_object('error','closed'); end if;
 if p_language not in ('en','es','pt') or char_length(p_content) not between 1 and 2500 or char_length(p_portuguese) not between 1 and 2500 then
  return jsonb_build_object('error','invalid');
 end if;
 insert into public.oct_llama_messages(conversation_id,role,content,translation_pt,translation_language,translation_checked_at,translation_request_id)
 values(p_conversation,'staff',p_content,p_portuguese,p_language,now(),p_request) returning id into existing;
 return jsonb_build_object('id',existing);
end;
$$;
revoke all on function public.oct_llama_send_translated_staff(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.oct_llama_send_translated_staff(uuid,uuid,text,text,text) to service_role;
