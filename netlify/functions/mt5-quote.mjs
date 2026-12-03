import { getStore } from "@netlify/blobs";
import { timingSafeEqual } from "node:crypto";
import validation from "../../mt5-bridge-validation.js";

const headers = { "Cache-Control":"no-store, max-age=0", "Content-Type":"application/json; charset=utf-8" };
function reply(status, body) {
  return new Response(JSON.stringify(body), { status, headers });
}
function authorized(request) {
  const expected = process.env.LUNA_BRIDGE_TOKEN || "";
  const supplied = (request.headers.get("authorization") || "").replace(/^Bearer\\s+/i, "");
  if (expected.length < 32 || supplied.length !== expected.length) return false;
  try { return timingSafeEqual(Buffer.from(expected), Buffer.from(supplied)); }
  catch { return false; }
}

export default async function handler(request) {
  if (request.method !== "GET" && request.method !== "POST") {
    return reply(405, { error:"Method not allowed." });
  }
  if (!authorized(request)) return reply(401, { error:"Bridge authentication failed." });

  const store = getStore("luna-mt5-bridge");
  if (request.method === "POST") {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 1024) return reply(413, { error:"Quote payload is too large." });
    let body;
    try {
      const raw = await request.text();
      if (raw.length > 1024) return reply(413, { error:"Quote payload is too large." });
      body = JSON.parse(raw);
    } catch {
      return reply(400, { error:"A valid JSON quote is required." });
    }
    const checked = validation.validateQuote(body);
    if (!checked.ok) return reply(400, { error:checked.error });
    const quote = { ...checked.value, receivedAt:Date.now() };
    try {
      await store.setJSON("eurusd/latest", quote);
      return reply(200, { status:"accepted", receivedAt:quote.receivedAt });
    } catch {
      return reply(503, { error:"Quote storage is temporarily unavailable." });
    }
  }

  try {
    const quote = await store.get("eurusd/latest", { consistency:"strong", type:"json" });
    const serverNow = Date.now();
    if (!quote) return reply(200, { status:"waiting", quote:null, serverNow });
    if (!Number.isFinite(quote.receivedAt) || serverNow - quote.receivedAt > 15000) {
      return reply(200, { status:"stale", quote:null, serverNow });
    }
    return reply(200, { status:"ok", quote, serverNow });
  } catch {
    return reply(503, { error:"Quote storage is temporarily unavailable." });
  }
}
