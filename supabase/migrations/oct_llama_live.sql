alter table public.oct_llama_daily add column if not exists live_count integer not null default 0;
alter table public.oct_llama_ip_daily add column if not exists live_count integer not null default 0;
create or replace function public.oct_llama_reserve_live(p_hash text,p_lang text,p_ip text)
returns boolean language plpgsql security invoker set search_path=public,pg_temp as $$
declare d date := (now() at time zone 'America/New_York')::date; g integer; n integer;
begin
 insert into public.oct_llama_daily(day) values(d) on conflict do nothing;
 select live_count into g from public.oct_llama_daily where day=d for update;
 if g>=12 then return false; end if;
 insert into public.oct_llama_ip_daily(day,ip_hash) values(d,p_ip) on conflict do nothing;
 select live_count into n from public.oct_llama_ip_daily where day=d and ip_hash=p_ip for update;
 if n>=3 then return false; end if;
 update public.oct_llama_daily set live_count=live_count+1 where day=d;
 update public.oct_llama_ip_daily set live_count=live_count+1 where day=d and ip_hash=p_ip;
 insert into public.oct_llama_conversations(token_hash,language,status,visitor_name,ended_at,voice_count)
 values(p_hash,p_lang,'resolved','Gemini Live · Anonymous voice call',now(),1);
 return true;
end $$;
revoke all on function public.oct_llama_reserve_live(text,text,text) from public,anon,authenticated;
grant execute on function public.oct_llama_reserve_live(text,text,text) to service_role;
create or replace function public.oct_llama_finish_live(p_hash text,p_duration integer,p_route text)
returns boolean language plpgsql security invoker set search_path=public,pg_temp as $$
declare c uuid;
begin
 select id into c from public.oct_llama_conversations where token_hash=p_hash and visitor_name='Gemini Live · Anonymous voice call' and voice_count=1 for update;
 if not found then return false; end if;
 update public.oct_llama_conversations set voice_count=2,ended_at=now(),updated_at=now() where id=c;
 insert into public.oct_llama_messages(conversation_id,role,content)
 values(c,'assistant','Anonymous AI voice call | Duration: '||greatest(0,least(180,p_duration))||' seconds | Outcome: '||case when p_route in ('quote','human','ended','unavailable') then p_route else 'ended' end||'. Audio and transcript not stored.');
 return true;
end $$;
revoke all on function public.oct_llama_finish_live(text,integer,text) from public,anon,authenticated;
grant execute on function public.oct_llama_finish_live(text,integer,text) to service_role;
