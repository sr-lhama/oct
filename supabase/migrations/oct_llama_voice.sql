-- Only counters are stored; audio is never written to a database or bucket.
alter table public.oct_llama_daily add column if not exists voice_count integer not null default 0;
alter table public.oct_llama_ip_daily add column if not exists voice_count integer not null default 0;
alter table public.oct_llama_conversations add column if not exists voice_count integer not null default 0;
create or replace function public.oct_llama_reserve_voice(p_hash text,p_ip text,p_seconds double precision)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare d date := (now() at time zone 'UTC')::date; c public.oct_llama_conversations%rowtype; g public.oct_llama_daily%rowtype; i public.oct_llama_ip_daily%rowtype;
begin
 if p_seconds<0.25 or p_seconds>26 or p_hash is null or p_ip is null then return jsonb_build_object('error','invalid'); end if;
 insert into public.oct_llama_daily(day) values(d) on conflict do nothing;
 select * into g from public.oct_llama_daily where day=d for update;
 insert into public.oct_llama_ip_daily(day,ip_hash) values(d,p_ip) on conflict do nothing;
 select * into i from public.oct_llama_ip_daily where day=d and ip_hash=p_ip for update;
 select * into c from public.oct_llama_conversations where token_hash=p_hash for update;
 if not found or c.visitor_name is null or c.status='resolved' then return jsonb_build_object('error','session'); end if;
 if g.voice_count>=80 or i.voice_count>=30 or c.voice_count>=20 or c.request_count>=40 then return jsonb_build_object('error','limit'); end if;
 update public.oct_llama_daily set voice_count=voice_count+1 where day=d;
 update public.oct_llama_ip_daily set voice_count=voice_count+1 where day=d and ip_hash=p_ip;
 update public.oct_llama_conversations set voice_count=voice_count+1 where id=c.id;
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.oct_llama_reserve_voice(text,text,double precision) from public,anon,authenticated;
grant execute on function public.oct_llama_reserve_voice(text,text,double precision) to service_role;
