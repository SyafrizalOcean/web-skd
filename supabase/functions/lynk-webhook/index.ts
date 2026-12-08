// Supabase Edge Function: lynk-webhook
// Menerima notifikasi pembayaran sukses dari Lynk.id, lalu otomatis memberi akses premium 1 tahun
// kepada akun yang emailnya sama dengan email pembeli. Jika akunnya belum ada / belum verifikasi,
// pesanan disimpan sebagai "pending" dan otomatis diklaim saat pembeli masuk dengan email itu.
//
// PENTING: saat membuat fungsi ini di dashboard, MATIKAN "Verify JWT" (Lynk.id tidak mengirim JWT).
// Secret yang dibutuhkan (Project Settings → Edge Functions → Secrets):
//   LYNK_MERCHANT_KEY : Merchant Key dari dashboard Lynk.id (muncul setelah URL webhook disimpan)
//   LYNK_PRODUCT_KEYWORD : (opsional) kata yang harus ada di judul produk, default "Premium"
// SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY sudah tersedia otomatis di Edge Functions.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const KEY = Deno.env.get("LYNK_MERCHANT_KEY") ?? "";
const KEYWORD = (Deno.env.get("LYNK_PRODUCT_KEYWORD") ?? "Premium").toLowerCase();

const res = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const sha256 = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");
const log = (ok: boolean, note: string, raw: unknown, ref?: string) =>
  db.from("lynk_logs").insert({ ok, note, ref_id: ref ?? null, raw }).then(() => {}, () => {});

Deno.serve(async (req) => {
  if (req.method !== "POST") return res({ ok: true, info: "lynk-webhook aktif" });
  let body: any;
  try { body = await req.json(); } catch { await log(false, "body bukan JSON", null); return res({ error: "invalid json" }, 400); }

  const md = body?.data?.message_data ?? {};
  const refId = String(md.refId ?? body?.refId ?? "");
  const total = md.totals?.grandTotal ?? md.grandTotal ?? body?.grandTotal ?? body?.amount;
  // message_id dapat berada di beberapa tempat tergantung versi payload; coba semuanya
  const ids = [body?.message_id, body?.data?.message_id, md.message_id, body?.data?.messageId, body?.messageId].filter((v) => v != null).map(String);

  // ---- verifikasi tanda tangan: sha256(grandTotal + refId + message_id + merchantKey) ----
  const sig = (req.headers.get("x-lynk-signature") ?? "").toLowerCase();
  if (!KEY) { await log(false, "LYNK_MERCHANT_KEY belum diisi", body, refId); return res({ error: "not configured" }, 500); }
  let valid = false;
  for (const id of ids.length ? ids : [""]) if (sig && (await sha256(`${total}${refId}${id}${KEY}`)) === sig) { valid = true; break; }
  if (!valid) { await log(false, "tanda tangan tidak valid", body, refId); return res({ error: "invalid signature" }, 401); }

  // ---- hanya pembayaran sukses ----
  const action = String(body?.data?.message_action ?? "SUCCESS").toUpperCase();
  if ((body?.event && body.event !== "payment.received") || action !== "SUCCESS") {
    await log(true, `diabaikan: event ${body?.event} / ${action}`, body, refId); return res({ ok: true, ignored: true });
  }
  const items: any[] = Array.isArray(md.items) ? md.items : [];
  const item = items.find((i) => String(i?.title ?? "").toLowerCase().includes(KEYWORD));
  if (!item) { await log(true, "diabaikan: bukan produk premium", body, refId); return res({ ok: true, ignored: true }); }

  const email = String(md.customer?.email ?? "").trim().toLowerCase();
  const years = Math.max(1, Number(item.qty) || 1);
  const { data, error } = await db.rpc("lynk_record_order", {
    p_ref: refId, p_email: email, p_name: md.customer?.name ?? null, p_phone: md.customer?.phone ?? null,
    p_product: String(item.title), p_amount: Number(total) || null, p_years: years, p_raw: body,
  });
  if (error) { await log(false, "gagal menyimpan: " + error.message, body, refId); return res({ error: "db" }, 500); }
  await log(true, `pesanan ${data}`, body, refId);
  return res({ ok: true, status: data });
});
