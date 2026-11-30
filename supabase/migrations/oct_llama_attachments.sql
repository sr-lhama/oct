-- Private, bounded artwork uploads. Existing chat/admin RLS continues to protect messages.
alter table public.oct_llama_messages
 add column attachment_name text check (attachment_name is null or char_length(attachment_name) between 1 and 140),
 add column attachment_path text,
 add column attachment_size integer check (attachment_size is null or attachment_size between 1 and 10485760),
 add column attachment_mime text;
alter table public.oct_llama_conversations add column upload_count integer not null default 0, add column upload_bytes integer not null default 0;
alter table public.oct_llama_daily add column upload_count integer not null default 0, add column upload_bytes integer not null default 0;
alter table public.oct_llama_ip_daily add column upload_count integer not null default 0, add column upload_bytes integer not null default 0;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('oct-chat-attachments','oct-chat-attachments',false,10485760,array['application/octet-stream'])
on conflict(id) do nothing;
create policy oct_chat_attachments_admin_read on storage.objects for select to authenticated
using (bucket_id='oct-chat-attachments' and (select private.is_oct_admin()));
-- Reservation limits: 50 uploads/150 MiB globally, 5/30 MiB per IP/day, 4/30 MiB per conversation.
create function public.oct_llama_reserve_upload(p_hash text,p_ip text,p_bytes integer)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare d date := (now() at time zone 'America/New_York')::date; c public.oct_llama_conversations%rowtype; g public.oct_llama_daily%rowtype; i public.oct_llama_ip_daily%rowtype;
begin
 if p_bytes<1 or p_bytes>10485760 then return jsonb_build_object('error','size'); end if;
 insert into public.oct_llama_daily(day) values(d) on conflict do nothing;
 select * into g from public.oct_llama_daily where day=d for update;
 insert into public.oct_llama_ip_daily(day,ip_hash) values(d,p_ip) on conflict do nothing;
 select * into i from public.oct_llama_ip_daily where day=d and ip_hash=p_ip for update;
 select * into c from public.oct_llama_conversations where token_hash=p_hash for update;
 if not found or c.visitor_name is null or c.status='resolved' then return jsonb_build_object('error','session'); end if;
 if (select coalesce(sum(upload_bytes),0) from public.oct_llama_conversations)+p_bytes>314572800 or g.upload_count>=50 or g.upload_bytes+p_bytes>157286400 or i.upload_count>=5 or i.upload_bytes+p_bytes>31457280 or c.upload_count>=4 or c.upload_bytes+p_bytes>31457280 or c.request_count>=40 then return jsonb_build_object('error','limit'); end if;
 update public.oct_llama_daily set upload_count=upload_count+1,upload_bytes=upload_bytes+p_bytes where day=d;
 update public.oct_llama_ip_daily set upload_count=upload_count+1,upload_bytes=upload_bytes+p_bytes where day=d and ip_hash=p_ip;
 update public.oct_llama_conversations set upload_count=upload_count+1,upload_bytes=upload_bytes+p_bytes where id=c.id;
 return jsonb_build_object('id',c.id);
end $$;
revoke all on function public.oct_llama_reserve_upload(text,text,integer) from public,anon,authenticated;
grant execute on function public.oct_llama_reserve_upload(text,text,integer) to service_role;
create function public.oct_llama_record_upload(p_conversation uuid,p_path text,p_name text,p_size integer,p_mime text,p_content text)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare c public.oct_llama_conversations%rowtype; m bigint;
begin
 select * into c from public.oct_llama_conversations where id=p_conversation for update;
 if not found or c.status='resolved' or c.request_count>=40 then return jsonb_build_object('error','closed'); end if;
 insert into public.oct_llama_messages(conversation_id,role,content,attachment_name,attachment_path,attachment_size,attachment_mime) values(c.id,'user',p_content,p_name,p_path,p_size,p_mime) returning id into m;
 update public.oct_llama_conversations set request_count=request_count+1,updated_at=now(),status='human',agent_accepted_at=case when c.status='human' then c.agent_accepted_at else null end where id=c.id;
 return jsonb_build_object('id',m,'status','human');
end $$;
revoke all on function public.oct_llama_record_upload(uuid,text,text,integer,text,text) from public,anon,authenticated;
grant execute on function public.oct_llama_record_upload(uuid,text,text,integer,text,text) to service_role;
