// Uy Taklif — Telegram bot + Mini App API (2-versiya)
import { createClient } from "jsr:@supabase/supabase-js@2";

const TOKEN = Deno.env.get("BOT_TOKEN") ?? "";
const ADMIN_IDS = (Deno.env.get("ADMIN_IDS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
let SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
if (!SERVICE_KEY) {
  try { SERVICE_KEY = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ?? ""; } catch (_) { /* */ }
}
const db = createClient(SUPABASE_URL, SERVICE_KEY);
const API = "https://api.telegram.org/bot" + TOKEN;
const MINI_URL = "https://luxdachalar-collab.github.io/sotuvgachiqdi/";
const BUCKET = "elon-rasmlar";
const PUBLIC_FIELDS = "id,turi,hudud,manzil,narx,valyuta,xonalar,maydon,maydon_birlik,qavat,qavatlar_soni,tavsif,rasmlar,sharoitlar,remont,atrofida,telefon,moljal,yotoqxona,mehmonxona,umumiy_maydon,eni,uzunasi,basseyn_ochiq,basseyn_yopiq,isitish,yaratilgan";
const STATUSES = ["faol", "sotildi", "yashirin"];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};
const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { ...CORS, "content-type": "application/json" } });

const enc = new TextEncoder();
const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
async function hmac(key: Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
async function webhookSecret(): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", enc.encode("sotuv:" + TOKEN));
  return hex(new Uint8Array(h)).slice(0, 48);
}

// Telegram Mini App initData tekshiruvi (rasmiy usul)
async function verifyInit(initData: string): Promise<any | null> {
  if (!initData) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  if (!hash) return null;
  p.delete("hash");
  const dcs = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => k + "=" + v).join("\n");
  const secret = await hmac(enc.encode("WebAppData"), TOKEN);
  if (hex(await hmac(secret, dcs)) !== hash) return null;
  const age = Date.now() / 1000 - Number(p.get("auth_date") ?? 0);
  if (age > 7 * 86400) return null;
  try { return JSON.parse(p.get("user") ?? "null"); } catch (_) { return null; }
}

async function tg(method: string, body: Record<string, unknown>) {
  const r = await fetch(API + "/" + method, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return await r.json();
}

const isAdmin = (id: number | string) => ADMIN_IDS.includes(String(id));
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const fmt = (n: unknown) => (n == null ? "—" : Number(n).toLocaleString("en-US").replace(/,/g, " "));

async function notifyAdmins(html: string) {
  for (const id of ADMIN_IDS) {
    await tg("sendMessage", { chat_id: id, text: html, parse_mode: "HTML", disable_web_page_preview: true });
  }
}

const clientKeyboard = {
  keyboard: [[{ text: "🏠 Sotuvdagi uylar", web_app: { url: MINI_URL } }], [{ text: "📞 Bog'lanish" }]],
  resize_keyboard: true,
};
const adminKeyboard = {
  keyboard: [
    [{ text: "⚙️ Admin panel", web_app: { url: MINI_URL + "?mode=admin" } }],
    [{ text: "🏠 Sotuvdagi uylar", web_app: { url: MINI_URL } }],
  ],
  resize_keyboard: true,
};
const contactKeyboard = {
  keyboard: [[{ text: "📞 Raqamni yuborish", request_contact: true }], [{ text: "⬅️ Orqaga" }]],
  resize_keyboard: true,
  one_time_keyboard: true,
};

// ---------- Bot xabarlari ----------
async function handle(u: any) {
  const m = u.message;
  if (!m) return;
  const chat = m.chat.id;
  const from = m.from?.id;
  const text: string = m.text ?? "";
  const admin = isAdmin(from);
  const menu = admin ? adminKeyboard : clientKeyboard;

  if (text === "/id") {
    return tg("sendMessage", { chat_id: chat, text: "Sizning Telegram ID: " + from });
  }

  if (m.contact) {
    const phone = m.contact.phone_number;
    const name = [m.from.first_name, m.from.last_name].filter(Boolean).join(" ");
    if (m.contact.user_id === from) {
      await db.from("qiziqishlar").update({ mijoz_tel: phone }).eq("mijoz_tg_id", from).is("mijoz_tel", null);
    }
    await notifyAdmins(
      `📞 <b>Mijoz raqamini yubordi</b>\n👤 <a href="tg://user?id=${from}">${esc(name)}</a>${m.from.username ? " @" + esc(m.from.username) : ""}\n☎️ ${esc(phone)}`,
    );
    return tg("sendMessage", {
      chat_id: chat,
      text: "✅ Rahmat! Operatorimiz tez orada siz bilan bog'lanadi.",
      reply_markup: menu,
    });
  }

  if (text === "📞 Bog'lanish") {
    return tg("sendMessage", {
      chat_id: chat,
      text: "Raqamingizni yuboring, operatorimiz o'zi qo'ng'iroq qiladi 👇",
      reply_markup: contactKeyboard,
    });
  }

  if (admin) {
    return tg("sendMessage", {
      chat_id: chat,
      text: "👨‍💼 Admin panel.\nE'lon qo'shish va boshqarish uchun pastdagi ⚙️ Admin panel tugmasini bosing.",
      reply_markup: adminKeyboard,
    });
  }

  await tg("sendMessage", {
    chat_id: chat,
    text: "Assalomu alaykum! 🏡 Uy Taklif botiga xush kelibsiz.\nSotuvdagi uy-joylarni ko'rish uchun pastdagi tugmani bosing 👇",
    reply_markup: { inline_keyboard: [[{ text: "🏠 Uylarni ko'rish", web_app: { url: MINI_URL } }]] },
  });
  return tg("sendMessage", { chat_id: chat, text: "Yoki menyudan tanlang:", reply_markup: clientKeyboard });
}

// ---------- Mini App API ----------
const num = (v: unknown) => {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace(/[^\d.]/g, ""));
  return isFinite(n) && n > 0 ? n : null;
};
const str = (v: unknown) => (v == null || String(v).trim() === "" ? null : String(v).trim().slice(0, 2000));
const arr = (v: unknown): string[] => {
  try {
    const a = JSON.parse(String(v ?? "[]"));
    return Array.isArray(a) ? a.map((x) => String(x).slice(0, 600)).slice(0, 40) : [];
  } catch (_) { return []; }
};

async function api(req: Request, name: string) {
  if (name === "list") {
    const { data, error } = await db.from("elonlar").select(PUBLIC_FIELDS).eq("holat", "faol")
      .order("id", { ascending: false }).limit(500);
    if (error) return json({ error: error.message }, 500);
    return json({ items: data });
  }

  const ct = req.headers.get("content-type") ?? "";
  let body: any = {};
  let form: FormData | null = null;
  if (ct.includes("multipart/form-data")) {
    form = await req.formData();
    body.initData = form.get("initData");
  } else {
    body = await req.json().catch(() => ({}));
  }
  const user = await verifyInit(String(body.initData ?? ""));
  if (!user) return json({ error: "auth" }, 401);
  const admin = isAdmin(user.id);

  if (name === "me") return json({ admin, first_name: user.first_name ?? "" });

  if (name === "interest") {
    const id = Number(body.id);
    const { data: e } = await db.from("elonlar").select("id,turi,hudud,manzil,narx,valyuta,telefon").eq("id", id).maybeSingle();
    if (!e) return json({ error: "notfound" }, 404);
    const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ");
    await db.from("qiziqishlar").insert({ elon_id: id, mijoz_tg_id: user.id, mijoz_ism: fullName });
    await notifyAdmins(
      (body.quiet ? `📞 <b>Mijoz raqamni bosdi (qo'ng'iroq qilmoqchi)</b>` : `🔔 <b>Yangi mijoz qiziqdi!</b>`) + `\n\n🏠 E'lon #${e.id}: ${esc(e.turi)}, ${esc(e.hudud)}${e.manzil ? ", " + esc(e.manzil) : ""}\n` +
        `💰 ${fmt(e.narx)} ${esc(e.valyuta)}\n` + (e.telefon ? `☎️ E'londagi raqam: ${esc(e.telefon)}\n` : "") +
        `\n👤 <a href="tg://user?id=${user.id}">${esc(fullName)}</a>${user.username ? " @" + esc(user.username) : ""}`,
    );
    if (!body.quiet) await tg("sendMessage", {
      chat_id: user.id,
      text: `✅ E'lon #${e.id} bo'yicha so'rovingiz qabul qilindi!\nTezroq bog'lanishimiz uchun raqamingizni yuboring 👇`,
      reply_markup: contactKeyboard,
    });
    return json({ ok: true });
  }

  if (!admin) return json({ error: "forbidden" }, 403);

  if (name === "admin_list") {
    const { data, error } = await db.from("elonlar").select("*").order("id", { ascending: false }).limit(500);
    if (error) return json({ error: error.message }, 500);
    return json({ items: data });
  }

  if (name === "status") {
    const holat = String(body.holat);
    if (!STATUSES.includes(holat)) return json({ error: "holat" }, 400);
    const { error } = await db.from("elonlar").update({ holat }).eq("id", Number(body.id));
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  if ((name === "create" || name === "update") && form) {
    // Rasmlar tartibi: "r:<eski url>" yoki "n:<yangi fayl raqami>"
    const files = form.getAll("photos").filter((x) => x instanceof File) as File[];
    const order = arr(form.get("order"));
    const newUrls: string[] = [];
    for (const file of files.slice(0, 20)) {
      const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.jpg`;
      const { error } = await db.storage.from(BUCKET).upload(path, file, { contentType: file.type || "image/jpeg" });
      if (error) return json({ error: "Rasm yuklanmadi: " + error.message }, 500);
      newUrls.push(db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
    }
    const prefix = SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/";
    let urls: string[] = order.length
      ? order.map((o) => (o.startsWith("n:") ? newUrls[Number(o.slice(2))] : o.startsWith("r:") ? o.slice(2) : ""))
        .filter((u) => u && u.startsWith(prefix))
      : newUrls;
    urls = urls.slice(0, 20);
    if (!urls.length) return json({ error: "Kamida bitta rasm kerak" }, 400);
    const row: Record<string, unknown> = {
      turi: str(form.get("turi")) ?? "Kvartira",
      hudud: str(form.get("hudud")),
      manzil: str(form.get("manzil")),
      narx: num(form.get("narx")),
      valyuta: str(form.get("valyuta")) ?? "USD",
      xonalar: num(form.get("xonalar")),
      maydon: num(form.get("maydon")),
      maydon_birlik: str(form.get("maydon_birlik")) ?? "m2",
      qavat: str(form.get("qavat")),
      qavatlar_soni: num(form.get("qavatlar_soni")),
      moljal: str(form.get("moljal")),
      yotoqxona: num(form.get("yotoqxona")),
      mehmonxona: num(form.get("mehmonxona")),
      umumiy_maydon: num(form.get("umumiy_maydon")),
      eni: num(form.get("eni")),
      uzunasi: num(form.get("uzunasi")),
      basseyn_ochiq: str(form.get("basseyn_ochiq")),
      basseyn_yopiq: str(form.get("basseyn_yopiq")),
      tavsif: str(form.get("tavsif")),
      telefon: str(form.get("telefon")),
      sharoitlar: arr(form.get("sharoitlar")),
      remont: str(form.get("remont")),
      atrofida: arr(form.get("atrofida")),
      isitish: arr(form.get("isitish")),
      rasmlar: urls,
    };
    if (name === "create") {
      row.holat = "faol";
      const { data, error } = await db.from("elonlar").insert(row).select("id").single();
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true, id: data.id });
    }
    const id = Number(form.get("id"));
    const { data: old } = await db.from("elonlar").select("rasmlar").eq("id", id).maybeSingle();
    if (!old) return json({ error: "E'lon topilmadi" }, 404);
    const { error } = await db.from("elonlar").update(row).eq("id", id);
    if (error) return json({ error: error.message }, 500);
    const removed = (old.rasmlar || []).filter((u: string) => !urls.includes(u) && u.startsWith(prefix));
    if (removed.length) await db.storage.from(BUCKET).remove(removed.map((u: string) => decodeURIComponent(u.slice(prefix.length))));
    return json({ ok: true, id });
  }

  if (name === "delete") {
    const id = Number(body.id);
    const { data: old } = await db.from("elonlar").select("rasmlar").eq("id", id).maybeSingle();
    if (!old) return json({ error: "E'lon topilmadi" }, 404);
    await db.from("qiziqishlar").delete().eq("elon_id", id);
    const { error } = await db.from("elonlar").delete().eq("id", id);
    if (error) return json({ error: error.message }, 500);
    const prefix = SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/";
    const paths = (old.rasmlar || []).filter((u: string) => u.startsWith(prefix)).map((u: string) => decodeURIComponent(u.slice(prefix.length)));
    if (paths.length) await db.storage.from(BUCKET).remove(paths);
    return json({ ok: true });
  }

  return json({ error: "unknown" }, 404);
}

// ---------- Kirish nuqtasi ----------
Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const apiName = url.searchParams.get("api");
  if (apiName) {
    try {
      return await api(req, apiName);
    } catch (e) {
      console.error(e);
      return json({ error: String(e) }, 500);
    }
  }

  if (req.method === "GET") {
    if (url.searchParams.has("setup")) {
      const hook = SUPABASE_URL + "/functions/v1/sotuv-bot";
      const res = await tg("setWebhook", {
        url: hook,
        secret_token: await webhookSecret(),
        allowed_updates: ["message", "callback_query"],
      });
      const menu = await tg("setChatMenuButton", {
        menu_button: { type: "web_app", text: "🏠 Uylar", web_app: { url: MINI_URL } },
      });
      const me = await tg("getMe", {});
      return Response.json({ bot: me?.result?.username ?? null, admins: ADMIN_IDS.length, webhook: res, menu });
    }
    return new Response("ok");
  }

  if (req.headers.get("x-telegram-bot-api-secret-token") !== (await webhookSecret())) {
    return new Response("forbidden", { status: 403 });
  }
  try {
    await handle(await req.json());
  } catch (e) {
    console.error(e);
  }
  return new Response("ok");
});
