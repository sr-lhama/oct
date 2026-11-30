alter table public.oct_llama_conversations
 add column visitor_name text check (visitor_name is null or char_length(visitor_name) between 1 and 100),
 add column visitor_email text check (visitor_email is null or char_length(visitor_email)<=254),
 add column visitor_phone text check (visitor_phone is null or char_length(visitor_phone)<=40),
 add column agent_accepted_at timestamptz,
 add column ended_at timestamptz,
 add column survey_completed_at timestamptz,
 add column rating integer check (rating between 1 and 5),
 add column transcript_requested boolean not null default false,
 add column transcript_status text not null default 'not_requested' check (transcript_status in ('not_requested','pending','sent','failed','rate_limited')),
 add column transcript_sent_at timestamptz;
grant update(agent_accepted_at,ended_at) on public.oct_llama_conversations to authenticated;
alter table public.oct_llama_daily add column profile_starts integer not null default 0;
alter table public.oct_llama_ip_daily add column profile_starts integer not null default 0;
-- Identity start is limited separately from messages. Existing session identity cannot be overwritten.
create function public.oct_llama_begin(p_hash text,p_lang text,p_ip text,p_name text,p_email text)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare d date := (now() at time zone 'America/New_York')::date; c public.oct_llama_conversations%rowtype; n integer; g integer;
begin
 insert into public.oct_llama_daily(day) values(d) on conflict do nothing;
 select profile_starts into g from public.oct_llama_daily where day=d for update;
 insert into public.oct_llama_ip_daily(day,ip_hash) values(d,p_ip) on conflict do nothing;
 select profile_starts into n from public.oct_llama_ip_daily where day=d and ip_hash=p_ip for update;
 select * into c from public.oct_llama_conversations where token_hash=p_hash for update;
 if found and c.visitor_name is not null then return jsonb_build_object('ok',true); end if;
 if g>=500 or n>=30 then return jsonb_build_object('limited',true); end if;
 insert into public.oct_llama_conversations(token_hash,language,visitor_name,visitor_email)
 values(p_hash,p_lang,p_name,p_email)
 on conflict(token_hash) do update set visitor_name=excluded.visitor_name,visitor_email=excluded.visitor_email,language=excluded.language
 where public.oct_llama_conversations.visitor_name is null;
 update public.oct_llama_daily set profile_starts=profile_starts+1 where day=d;
 update public.oct_llama_ip_daily set profile_starts=profile_starts+1 where day=d and ip_hash=p_ip;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.oct_llama_begin(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.oct_llama_begin(text,text,text,text,text) to service_role;
-- Limit unsolicited email abuse: one transcript per recipient/day, 3 per IP/day, 30 total/day.
create table public.oct_llama_transcript_limits(
 day date not null, scope text not null check(scope in ('global','ip','recipient')), key_hash text not null, sends integer not null default 0, primary key(day,scope,key_hash)
);
alter table public.oct_llama_transcript_limits enable row level security;
revoke all on public.oct_llama_transcript_limits from anon,authenticated;
grant all on public.oct_llama_transcript_limits to service_role;
create function public.oct_llama_reserve_transcript(p_ip text,p_recipient text)
returns boolean language plpgsql security invoker set search_path=public,pg_temp as $$
declare d date := (now() at time zone 'America/New_York')::date; n integer;
begin
 insert into public.oct_llama_transcript_limits(day,scope,key_hash) values(d,'global','global'),(d,'ip',p_ip),(d,'recipient',p_recipient) on conflict do nothing;
 select sends into n from public.oct_llama_transcript_limits where day=d and scope='global' and key_hash='global' for update;
 if n>=30 then return false; end if;
 select sends into n from public.oct_llama_transcript_limits where day=d and scope='ip' and key_hash=p_ip for update;
 if n>=3 then return false; end if;
 select sends into n from public.oct_llama_transcript_limits where day=d and scope='recipient' and key_hash=p_recipient for update;
 if n>=1 then return false; end if;
 update public.oct_llama_transcript_limits set sends=sends+1 where day=d and ((scope='global' and key_hash='global') or (scope='ip' and key_hash=p_ip) or(scope='recipient' and key_hash=p_recipient));
 return true;
end $$;
revoke all on function public.oct_llama_reserve_transcript(text,text) from public,anon,authenticated;
grant execute on function public.oct_llama_reserve_transcript(text,text) to service_role;
