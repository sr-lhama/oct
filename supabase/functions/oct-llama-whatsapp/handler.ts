const adminOrigin = "https://admin.orlandocustomtees.com";
const maxFile = 10 * 1024 * 1024;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const phone = /^[1-9]\d{6,14}$/;
const metaId = /^\d{5,24}$/;
const messageId = /^wamid\.[A-Za-z0-9+/=_-]{1,490}$/;
const graph = "https://graph.facebook.com/v26.0";
const metaStatuses = new Map<string, SendState>([
  ["sent", "accepted"],
  ["delivered", "delivered"],
  ["read", "read"],
  ["failed", "failed"],
]);
const utf8 = new TextEncoder();

export type SendState =
  | "sending"
  | "accepted"
  | "delivered"
  | "read"
  | "failed"
  | "uncertain";
type Attachment = { path: string; name: string; size: number; mime: string };
type Inbound = {
  peer: string;
  sender: string;
  externalId: string;
  receivedAt: string;
  name: string | null;
  text: string;
  attachment: Attachment | null;
};
type Reservation = { error: "closed" | "window" | "invalid" } | {
  id: string;
  state: SendState;
  fresh: boolean;
};
export type Store = {
  canRead: (bearer: string, conversation: string) => Promise<boolean>;
  seen: (externalId: string) => Promise<boolean>;
  upload: (path: string, bytes: Uint8Array) => Promise<void>;
  receive: (message: Inbound) => Promise<void>;
  reserve: (
    conversation: string,
    request: string,
    text: string,
    sender: string,
    peer: string,
  ) => Promise<Reservation>;
  update: (
    request: string | null,
    externalId: string | null,
    state: SendState,
  ) => Promise<SendState | null>;
};
export type Settings = {
  appSecret?: string;
  verifyToken?: string;
  accessToken?: string;
  sender?: string;
  testRecipient?: string;
};

class BodyTooLarge extends Error {}

async function readBounded(response: Request | Response, limit: number) {
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared > limit) throw new BodyTooLarge();
  if (!response.body) return new Uint8Array(0);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new BodyTooLarge();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of chunks) {
    bytes.set(part, offset);
    offset += part.byteLength;
  }
  return bytes;
}

function equal(left: string, right: string) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function hex(bytes: ArrayBuffer) {
  return Array.from(
    new Uint8Array(bytes),
    (byte) => byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function validSignature(
  body: Uint8Array,
  signature: string,
  secret: string,
) {
  if (!/^sha256=[a-f0-9]{64}$/.test(signature)) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    utf8.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, Uint8Array.from(body));
  return equal(signature, "sha256=" + hex(digest));
}

function value(input: unknown, limit: number) {
  return typeof input === "string"
    ? input.replaceAll("\0", "").trim().slice(0, limit)
    : "";
}

function validMedia(bytes: Uint8Array, mime: string) {
  const signatures: Record<string, number[]> = {
    "image/png": [137, 80, 78, 71, 13, 10, 26, 10],
    "image/jpeg": [255, 216, 255],
    "application/pdf": [37, 80, 68, 70, 45],
  };
  return signatures[mime]?.every((byte, index) => bytes[index] === byte) ??
    false;
}

function filename(name: unknown, extension: string) {
  const leaf = typeof name === "string"
    ? name.split(/[\\/]/).pop()?.normalize("NFC")
    : "";
  const clean = leaf?.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, "")
    .trim().replace(/\.[^.]+$/, "").slice(0, 130);
  return `${clean || "arte-whatsapp"}.${extension}`;
}

async function attachmentFor(
  media: { id?: string; filename?: string },
  externalId: string,
  token: string,
  request: typeof fetch,
  store: Store,
): Promise<Attachment | null> {
  if (!metaId.test(media.id ?? "")) return null;
  const headers = { Authorization: `Bearer ${token}` };
  const metadata = await request(`${graph}/${media.id}`, {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(7000),
  });
  if ([400, 404, 410].includes(metadata.status)) return null;
  if (!metadata.ok) throw new Error("media_metadata");
  const details = await metadata.json();
  const mime = value(details.mime_type, 40);
  const extension = ({
    "image/png": "png",
    "image/jpeg": "jpg",
    "application/pdf": "pdf",
  } as Record<string, string>)[mime];
  const size = Number(details.file_size);
  if (!extension || !Number.isSafeInteger(size) || size < 1 || size > maxFile) {
    return null;
  }
  const url = new URL(details.url);
  if (
    url.origin !== "https://lookaside.fbsbx.com" || url.username || url.password
  ) return null;
  const remote = await request(url, {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if ([404, 410].includes(remote.status)) return null;
  if (!remote.ok) throw new Error("media_download");
  let bytes;
  try {
    bytes = await readBounded(remote, maxFile);
  } catch (error) {
    if (error instanceof BodyTooLarge) return null;
    throw error;
  }
  if (bytes.byteLength !== size || !validMedia(bytes, mime)) return null;
  const path = "whatsapp/" +
    hex(await crypto.subtle.digest("SHA-256", utf8.encode(externalId)));
  await store.upload(path, bytes);
  return { path, name: filename(media.filename, extension), size, mime };
}

function list(input: unknown): Record<string, any>[] {
  return Array.isArray(input)
    ? input.filter((item) => item && typeof item === "object")
    : [];
}

export function createHandler(
  store: Store,
  settings: Settings,
  request: typeof fetch = fetch,
) {
  const { appSecret, verifyToken, accessToken, sender, testRecipient } =
    settings;
  const ready = Boolean(
    appSecret && verifyToken && accessToken && metaId.test(sender ?? "") &&
      phone.test(testRecipient ?? ""),
  );
  const cors = {
    "Access-Control-Allow-Origin": adminOrigin,
    "Access-Control-Allow-Headers":
      "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  const out = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: cors });

  async function webhook(body: Record<string, any>) {
    if (body?.object !== "whatsapp_business_account") return;
    for (const entry of list(body.entry)) {
      for (const change of list(entry.changes)) {
        const data = change.value;
        if (
          change.field !== "messages" ||
          data?.metadata?.phone_number_id !== sender
        ) continue;
        for (const message of list(data.messages)) {
          if (
            message.from !== testRecipient ||
            !messageId.test(message.id ?? "") || await store.seen(message.id)
          ) continue;
          const timestamp = Number(message.timestamp) * 1000;
          if (
            !Number.isSafeInteger(timestamp) || timestamp < 1 ||
            timestamp > Date.now() + 60000
          ) continue;
          const contact = list(data.contacts).find((row) =>
            row.wa_id === testRecipient
          );
          const media = message.type === "image"
            ? message.image
            : message.type === "document"
            ? message.document
            : null;
          const attachment = media
            ? await attachmentFor(
              media,
              message.id,
              accessToken!,
              request,
              store,
            )
            : null;
          const text = value(message.text?.body ?? media?.caption, 2500) ||
            (attachment
              ? "Arte enviada pelo WhatsApp."
              : "Conteúdo recebido pelo WhatsApp. Peça texto, imagem JPG/PNG ou PDF de até 10 MB.");
          await store.receive({
            peer: testRecipient!,
            sender: sender!,
            externalId: message.id,
            receivedAt: new Date(Math.min(timestamp, Date.now())).toISOString(),
            name: value(contact?.profile?.name, 100) || null,
            text,
            attachment,
          });
        }
        for (const status of list(data.statuses)) {
          if (
            status.recipient_id !== testRecipient ||
            !messageId.test(status.id ?? "")
          ) continue;
          const state = metaStatuses.get(status.status);
          if (!state) continue;
          const callback = value(status.biz_opaque_callback_data, 100);
          await store.update(
            uuid.test(callback) ? callback : null,
            status.id,
            state,
          );
        }
      }
    }
  }

  async function send(req: Request) {
    if (!ready) return out({ error: "not_configured" }, 503);
    const bearer = req.headers.get("Authorization") ?? "";
    if (!/^Bearer \S+$/i.test(bearer)) {
      return out({ error: "unauthorized" }, 401);
    }
    const body = JSON.parse(
      new TextDecoder().decode(await readBounded(req, 16384)),
    );
    const conversation = value(body?.conversation_id, 100),
      requestId = value(body?.request_id, 100);
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (
      !uuid.test(conversation) || !uuid.test(requestId) || !text ||
      text.length > 2500 || text.includes("\0")
    ) {
      return out({ error: "invalid" }, 400);
    }
    if (!await store.canRead(bearer, conversation)) {
      return out({ error: "unauthorized" }, 403);
    }
    const reservation = await store.reserve(
      conversation,
      requestId,
      text,
      sender!,
      testRecipient!,
    );
    if ("error" in reservation) return out({ error: reservation.error }, 409);
    if (!reservation.fresh) return out({ ok: true, status: reservation.state });

    let state: SendState = "uncertain";
    let externalId: string | null = null;
    try {
      const response = await request(`${graph}/${sender}/messages`, {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: testRecipient,
          type: "text",
          text: { body: text, preview_url: false },
          biz_opaque_callback_data: requestId,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (response.ok) {
        const result = await response.json();
        const id = result.messages?.[0]?.id;
        if (typeof id === "string" && messageId.test(id)) {
          state = "accepted";
          externalId = id;
        }
      } else if (
        response.status >= 400 && response.status < 500 &&
        response.status !== 408
      ) {
        state = "failed";
      }
    } catch {
      /* A transport failure can happen after Meta accepts the message. */
    }
    const saved = await store.update(requestId, externalId, state);
    return out({ ok: true, status: saved ?? state });
  }

  return async (req: Request) => {
    const url = new URL(req.url);
    const operator = req.headers.get("Origin") === adminOrigin;
    if (req.method === "OPTIONS") {
      return operator
        ? new Response(null, { status: 204, headers: cors })
        : out({ error: "origin" }, 403);
    }
    if (req.method === "GET") {
      const challenge = url.searchParams.get("hub.challenge") ?? "";
      const candidate = url.searchParams.get("hub.verify_token") ?? "";
      if (
        verifyToken && url.searchParams.get("hub.mode") === "subscribe" &&
        /^\d{1,128}$/.test(challenge) && equal(candidate, verifyToken)
      ) {
        return new Response(challenge, {
          headers: { "Content-Type": "text/plain" },
        });
      }
      return out({ error: "verification" }, 403);
    }
    if (req.method !== "POST") return out({ error: "method" }, 405);
    try {
      if (operator) return await send(req);
      if (!ready) return out({ error: "not_configured" }, 503);
      const signature = req.headers.get("X-Hub-Signature-256") ?? "";
      if (!/^sha256=[a-f0-9]{64}$/.test(signature)) {
        return out({ error: "signature" }, 401);
      }
      const bytes = await readBounded(req, 262144);
      if (!await validSignature(bytes, signature, appSecret!)) {
        return out({ error: "signature" }, 401);
      }
      await webhook(JSON.parse(new TextDecoder().decode(bytes)));
      return out({ ok: true });
    } catch (error) {
      if (error instanceof BodyTooLarge) {
        return out({ error: "too_large" }, 413);
      }
      if (error instanceof SyntaxError) {
        return out({ error: "invalid_json" }, 400);
      }
      console.warn("OCT WhatsApp request temporarily unavailable");
      return out({ error: "unavailable" }, 503);
    }
  };
}
