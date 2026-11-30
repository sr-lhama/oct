-- Persistent read receipts, protected by existing admin-only RLS.
alter table public.oct_llama_conversations
  add column agent_read_count integer not null default 0
  check (agent_read_count >= 0 and agent_read_count <= request_count);
grant update(agent_read_count) on public.oct_llama_conversations to authenticated;
-- Realtime notifications are restricted by the existing admin SELECT policies.
do $$
begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='oct_llama_conversations') then
      alter publication supabase_realtime add table public.oct_llama_conversations;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='oct_llama_messages') then
      alter publication supabase_realtime add table public.oct_llama_messages;
    end if;
  end if;
end $$;
