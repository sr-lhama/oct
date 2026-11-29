create table public.oct_llama_settings (
 id integer primary key check (id=1), ai_enabled boolean not null default false,
 daily_ai_limit integer not null default 30 check (daily_ai_limit between 1 and 100)
);
insert into public.oct_llama_settings(id) values(1);
create table public.oct_llama_conversations (
 id uuid primary key default gen_random_uuid(), token_hash text not null unique,
 language text not null check(language in ('en','pt','es')), status text not null default 'open' check(status in ('open','human','resolved')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 request_count integer not null default 0, ai_count integer not null default 0
);
create table public.oct_llama_messages (
 id bigint generated always as identity primary key,
 conversation_id uuid not null references public.oct_llama_conversations(id) on delete cascade,
 role text not null check(role in ('user','assistant','staff')),
 content text not null check(char_length(content) between 1 and 2500),
 action text not null default 'none' check(action in ('none','quote','catalog','portal','contact','design')),
 product text,
 created_at timestamptz not null default now()
);
create index oct_llama_messages_conversation on public.oct_llama_messages(conversation_id,id);
create index oct_llama_recent on public.oct_llama_conversations(updated_at desc);
create table public.oct_llama_daily (
 day date primary key, requests integer not null default 0, ai_calls integer not null default 0
);
create table public.oct_llama_ip_daily (
 day date not null, ip_hash text not null, requests integer not null default 0, primary key(day,ip_hash)
);
alter table public.oct_llama_settings enable row level security;
alter table public.oct_llama_conversations enable row level security;
alter table public.oct_llama_messages enable row level security;
alter table public.oct_llama_daily enable row level security;
alter table public.oct_llama_ip_daily enable row level security;
revoke all on public.oct_llama_settings, public.oct_llama_conversations, public.oct_llama_messages, public.oct_llama_daily, public.oct_llama_ip_daily from anon, authenticated;
grant select, update(ai_enabled,daily_ai_limit) on public.oct_llama_settings to authenticated;
grant select, update(status) on public.oct_llama_conversations to authenticated;
grant select, insert(conversation_id,role,content) on public.oct_llama_messages to authenticated;
grant select on public.oct_llama_daily to authenticated;
grant usage,select on sequence public.oct_llama_messages_id_seq to authenticated;
grant all on public.oct_llama_settings, public.oct_llama_conversations, public.oct_llama_messages, public.oct_llama_daily, public.oct_llama_ip_daily to service_role;
grant usage,select on sequence public.oct_llama_messages_id_seq to service_role;
create policy llama_settings_read on public.oct_llama_settings for select to authenticated using ((select private.is_oct_admin()));
create policy llama_settings_update on public.oct_llama_settings for update to authenticated using ((select private.is_oct_admin())) with check ((select private.is_oct_admin()));
create policy llama_conversation_read on public.oct_llama_conversations for select to authenticated using ((select private.is_oct_admin()));
create policy llama_conversation_update on public.oct_llama_conversations for update to authenticated using ((select private.is_oct_admin())) with check ((select private.is_oct_admin()));
create policy llama_message_read on public.oct_llama_messages for select to authenticated using ((select private.is_oct_admin()));
create policy llama_staff_reply on public.oct_llama_messages for insert to authenticated with check ((select private.is_oct_admin()) and role='staff');
create policy llama_daily_read on public.oct_llama_daily for select to authenticated using ((select private.is_oct_admin()));
create function public.oct_llama_reserve(p_hash text,p_lang text,p_ip text,p_ai_ready boolean)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare d date := (now() at time zone 'America/New_York')::date;
 s public.oct_llama_settings%rowtype; c public.oct_llama_conversations%rowtype; u public.oct_llama_daily%rowtype; n integer; use_ai boolean;
begin
 select * into s from public.oct_llama_settings where id=1;
 insert into public.oct_llama_daily(day) values(d) on conflict do nothing;
 select * into u from public.oct_llama_daily where day=d for update;
 if u.requests>=500 then return jsonb_build_object('limited',true); end if;
 insert into public.oct_llama_ip_daily(day,ip_hash) values(d,p_ip) on conflict do nothing;
 select requests into n from public.oct_llama_ip_daily where day=d and ip_hash=p_ip for update;
 if n>=60 then return jsonb_build_object('limited',true); end if;
 insert into public.oct_llama_conversations(token_hash,language) values(p_hash,p_lang) on conflict(token_hash) do nothing;
 select * into c from public.oct_llama_conversations where token_hash=p_hash for update;
 if c.request_count>=40 then return jsonb_build_object('limited',true); end if;
 use_ai := s.ai_enabled and p_ai_ready and u.ai_calls<s.daily_ai_limit and c.status<>'human';
 update public.oct_llama_daily set requests=requests+1,ai_calls=ai_calls+case when use_ai then 1 else 0 end where day=d;
 update public.oct_llama_ip_daily set requests=requests+1 where day=d and ip_hash=p_ip;
 update public.oct_llama_conversations set language=p_lang,updated_at=now(),request_count=request_count+1,ai_count=ai_count+case when use_ai then 1 else 0 end,status=case when status='resolved' then 'open' else status end where id=c.id;
 return jsonb_build_object('id',c.id,'ai',use_ai,'status',case when c.status='resolved' then 'open' else c.status end);
end $$;
revoke all on function public.oct_llama_reserve(text,text,text,boolean) from public, anon, authenticated;
grant execute on function public.oct_llama_reserve(text,text,text,boolean) to service_role;
