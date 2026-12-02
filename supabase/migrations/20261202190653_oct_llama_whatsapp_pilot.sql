-- The website keeps its existing channel by default. WhatsApp is staff-only.
alter table public.oct_llama_conversations
  add column channel text not null default 'site' check (channel in ('site', 'whatsapp')),
  add column whatsapp_sender text,
  add column whatsapp_peer text,
  add column whatsapp_last_inbound_at timestamptz;

alter table public.oct_llama_messages
  add column whatsapp_message_id text,
  add column whatsapp_request_id uuid,
  add column whatsapp_status text check (whatsapp_status in ('sending', 'accepted', 'delivered', 'read', 'failed', 'uncertain'));

create unique index oct_whatsapp_message_once on public.oct_llama_messages(whatsapp_message_id)
  where whatsapp_message_id is not null;
create unique index oct_whatsapp_reply_once on public.oct_llama_messages(whatsapp_request_id)
  where whatsapp_request_id is not null;

create function public.oct_whatsapp_receive(
  p_peer text, p_sender text, p_external_id text, p_received_at timestamptz,
  p_name text, p_content text, p_attachment jsonb
) returns void language plpgsql security invoker set search_path = '' as $$
declare
  thread_id uuid;
  message_row bigint;
begin
  if p_peer !~ '^[1-9][0-9]{6,14}$' or p_sender !~ '^[0-9]{5,24}$' then
    raise exception 'Invalid WhatsApp number';
  end if;

  insert into public.oct_llama_conversations(token_hash, channel, whatsapp_sender, whatsapp_peer, language, status, visitor_name, visitor_phone)
  values ('whatsapp:' || p_sender || ':' || p_peer, 'whatsapp', p_sender, p_peer, 'en', 'human', p_name, '+' || p_peer)
  on conflict (token_hash) do nothing;

  select id into strict thread_id from public.oct_llama_conversations
  where token_hash = 'whatsapp:' || p_sender || ':' || p_peer and channel = 'whatsapp'
  for update;

  insert into public.oct_llama_messages(conversation_id, role, content, created_at, whatsapp_message_id,
    attachment_path, attachment_name, attachment_size, attachment_mime)
  values (thread_id, 'user', p_content, p_received_at, p_external_id, p_attachment->>'path',
    p_attachment->>'name', (p_attachment->>'size')::integer, p_attachment->>'mime')
  on conflict (whatsapp_message_id) where whatsapp_message_id is not null do nothing
  returning id into message_row;

  if message_row is not null then
    update public.oct_llama_conversations
    set whatsapp_last_inbound_at = greatest(whatsapp_last_inbound_at, p_received_at),
      visitor_name = coalesce(p_name, visitor_name), request_count = request_count + 1,
      updated_at = now(), status = 'human',
      agent_accepted_at = case when status = 'resolved' then null else agent_accepted_at end,
      ended_at = case when status = 'resolved' then null else ended_at end
    where id = thread_id;
  end if;
end;
$$;

create function public.oct_whatsapp_reserve_reply(
  p_conversation uuid, p_request uuid, p_content text, p_sender text, p_peer text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  last_inbound timestamptz;
  thread_status text;
  accepted_at timestamptz;
  message_row bigint;
  existing_content text;
  existing_status text;
begin
  select whatsapp_last_inbound_at, status, agent_accepted_at into last_inbound, thread_status, accepted_at
  from public.oct_llama_conversations
  where id = p_conversation and channel = 'whatsapp' and whatsapp_sender = p_sender and whatsapp_peer = p_peer
  for update;
  if not found then return jsonb_build_object('error', 'invalid'); end if;

  select id, content, whatsapp_status into message_row, existing_content, existing_status
  from public.oct_llama_messages where conversation_id = p_conversation and whatsapp_request_id = p_request;
  if found then
    if existing_content <> p_content then return jsonb_build_object('error', 'invalid'); end if;
    return jsonb_build_object('id', message_row::text, 'state', existing_status, 'fresh', false);
  end if;
  if thread_status <> 'human' or accepted_at is null then return jsonb_build_object('error', 'closed'); end if;
  if last_inbound is null or last_inbound + interval '24 hour' <= clock_timestamp() then
    return jsonb_build_object('error', 'window');
  end if;

  insert into public.oct_llama_messages(conversation_id, role, content, whatsapp_request_id, whatsapp_status)
  values (p_conversation, 'staff', p_content, p_request, 'sending') returning id into message_row;
  update public.oct_llama_conversations set updated_at = now() where id = p_conversation;
  return jsonb_build_object('id', message_row::text, 'state', 'sending', 'fresh', true);
end;
$$;

create function public.oct_whatsapp_update_reply(p_request uuid, p_external_id text, p_state text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  stored_state text;
begin
  update public.oct_llama_messages
  set whatsapp_message_id = coalesce(whatsapp_message_id, p_external_id),
    whatsapp_status = case
      when whatsapp_status = 'read' or p_state = 'read' then 'read'
      when whatsapp_status = 'delivered' or p_state = 'delivered' then 'delivered'
      when whatsapp_status = 'failed' or p_state = 'failed' then 'failed'
      when whatsapp_status = 'accepted' or p_state = 'accepted' then 'accepted'
      else p_state
    end
  where whatsapp_request_id is not null
    and ((p_request is not null and whatsapp_request_id = p_request)
      or (p_request is null and whatsapp_message_id = p_external_id))
    and (p_external_id is null or whatsapp_message_id is null or whatsapp_message_id = p_external_id)
  returning whatsapp_status into stored_state;
  return stored_state;
end;
$$;

revoke all on function public.oct_whatsapp_receive(text,text,text,timestamptz,text,text,jsonb) from public, anon, authenticated;
revoke all on function public.oct_whatsapp_reserve_reply(uuid,uuid,text,text,text) from public, anon, authenticated;
revoke all on function public.oct_whatsapp_update_reply(uuid,text,text) from public, anon, authenticated;
grant execute on function public.oct_whatsapp_receive(text,text,text,timestamptz,text,text,jsonb) to service_role;
grant execute on function public.oct_whatsapp_reserve_reply(uuid,uuid,text,text,text) to service_role;
grant execute on function public.oct_whatsapp_update_reply(uuid,text,text) to service_role;
