import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { createHandler, type Store } from "./handler.ts";

const endpoint = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const publicKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const auth = { persistSession: false, autoRefreshToken: false };
const db = createClient(endpoint, serviceKey, { auth });
const bucket = "oct-chat-attachments";

const store: Store = {
  async canRead(bearer, conversation) {
    const client = createClient(endpoint, publicKey, {
      auth,
      global: { headers: { Authorization: bearer } },
    });
    const { data, error } = await client.from("oct_llama_conversations").select(
      "id",
    ).eq("id", conversation).eq("channel", "whatsapp").maybeSingle();
    return !error && Boolean(data);
  },
  async seen(externalId) {
    const { data, error } = await db.from("oct_llama_messages").select("id").eq(
      "whatsapp_message_id",
      externalId,
    ).maybeSingle();
    if (error) throw error;
    return Boolean(data);
  },
  async upload(path, bytes) {
    const { error } = await db.storage.from(bucket).upload(
      path,
      Uint8Array.from(bytes),
      { contentType: "application/octet-stream", upsert: true },
    );
    if (error) throw error;
  },
  async receive(message) {
    const { error } = await db.rpc("oct_whatsapp_receive", {
      p_peer: message.peer,
      p_sender: message.sender,
      p_external_id: message.externalId,
      p_received_at: message.receivedAt,
      p_name: message.name,
      p_content: message.text,
      p_attachment: message.attachment,
    });
    if (error) throw error;
  },
  async reserve(conversation, request, text, sender, peer) {
    const { data, error } = await db.rpc("oct_whatsapp_reserve_reply", {
      p_conversation: conversation,
      p_request: request,
      p_content: text,
      p_sender: sender,
      p_peer: peer,
    });
    if (error) throw error;
    return data;
  },
  async update(request, externalId, state) {
    const { data, error } = await db.rpc("oct_whatsapp_update_reply", {
      p_request: request,
      p_external_id: externalId,
      p_state: state,
    });
    if (error) throw error;
    return data;
  },
};

Deno.serve(createHandler(store, {
  appSecret: Deno.env.get("OCT_WHATSAPP_APP_SECRET"),
  verifyToken: Deno.env.get("OCT_WHATSAPP_VERIFY_TOKEN"),
  accessToken: Deno.env.get("OCT_WHATSAPP_ACCESS_TOKEN"),
  sender: Deno.env.get("OCT_WHATSAPP_PHONE_NUMBER_ID"),
  testRecipient: Deno.env.get("OCT_WHATSAPP_TEST_RECIPIENT"),
}));
