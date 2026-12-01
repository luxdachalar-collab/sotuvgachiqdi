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
const MINI_VER = "3"; // Mini App yangilanganda oshiring — Telegram keshini yangilaydi
const BUCKET = "elon-rasmlar";
const PUBLIC_FIELDS = "id,turi,hudud,manzil,narx,valyuta,xonalar,maydon,maydon_birlik,qavat,qavatlar_soni,tavsif,rasmlar,sharoitlar,remont,atrofida,telefon,moljal,yotoqxona,mehmonxona,umumiy_maydon,eni,uzunasi,basseyn_ochiq,basseyn_yopiq,isitish,nomi,platformalar,yaratilgan";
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

// ---------- Til (UZ / RU) ----------
type Lang = "uz" | "ru";
const TXT = {
  uz: {
    homes: "🏠 Sotuvdagi uylar", contact: "📞 Bog'lanish", lang: "🌐 Tilni o'zgartirish", back: "⬅️ Orqaga",
    sendPhone: "📞 Raqamni yuborish", askPhone: "Raqamingizni yuboring, operatorimiz o'zi qo'ng'iroq qiladi 👇",
    thanks: "✅ Rahmat! Operatorimiz tez orada siz bilan bog'lanadi.",
    welcome: "Assalomu alaykum! 🏡 Uy Taklif botiga xush kelibsiz.\nSotuvdagi uy-joylarni ko'rish uchun pastdagi tugmani bosing 👇",
    open: "🏠 Uylarni ko'rish", orMenu: "Yoki menyudan tanlang:", menuBtn: "🏠 Uylar",
    interest: (n: number) => `✅ E'lon #${n} bo'yicha so'rovingiz qabul qilindi!\nTezroq bog'lanishimiz uchun raqamingizni yuboring 👇`,
  },
  ru: {
    homes: "🏠 Дома в продаже", contact: "📞 Связаться", lang: "🌐 Сменить язык", back: "⬅️ Назад",
    sendPhone: "📞 Отправить номер", askPhone: "Отправьте свой номер — оператор сам вам перезвонит 👇",
    thanks: "✅ Спасибо! Наш оператор скоро свяжется с вами.",
    welcome: "Здравствуйте! 🏡 Добро пожаловать в бот Uy Taklif.\nЧтобы посмотреть недвижимость в продаже, нажмите кнопку ниже 👇",
    open: "🏠 Смотреть дома", orMenu: "Или выберите в меню:", menuBtn: "🏠 Дома",
    interest: (n: number) => `✅ Ваша заявка по объявлению #${n} принята!\nОтправьте свой номер, чтобы мы быстрее связались с вами 👇`,
  },
};
const miniUrl = (l: Lang, extra = "") => MINI_URL + "?v=" + MINI_VER + "&lang=" + l + extra;
async function getLang(id: number): Promise<Lang | null> {
  const { data } = await db.from("bot_foydalanuvchilar").select("til").eq("tg_id", id).maybeSingle();
  return data?.til === "ru" ? "ru" : data?.til === "uz" ? "uz" : null;
}
async function setLang(id: number, til: Lang) {
  await db.from("bot_foydalanuvchilar").upsert({ tg_id: id, til });
}
const langPicker = {
  inline_keyboard: [[{ text: "🇺🇿 O'zbekcha", callback_data: "lang:uz" }, { text: "🇷🇺 Русский", callback_data: "lang:ru" }]],
};
const clientKeyboard = (l: Lang) => ({
  keyboard: [[{ text: TXT[l].homes, web_app: { url: miniUrl(l) } }], [{ text: TXT[l].contact }, { text: TXT[l].lang }]],
  resize_keyboard: true,
});
const adminKeyboard = (l: Lang) => ({
  keyboard: [
    [{ text: "⚙️ Admin panel", web_app: { url: MINI_URL + "?v=" + MINI_VER + "&mode=admin" } }],
    [{ text: TXT[l].homes, web_app: { url: miniUrl(l) } }],
    [{ text: TXT[l].lang }],
  ],
  resize_keyboard: true,
});
const contactKeyboard = (l: Lang) => ({
  keyboard: [[{ text: TXT[l].sendPhone, request_contact: true }], [{ text: TXT[l].back }]],
  resize_keyboard: true,
  one_time_keyboard: true,
});
const isTxt = (text: string, key: "contact" | "lang" | "back") => text === TXT.uz[key] || text === TXT.ru[key];

async function welcome(chat: number, from: number, l: Lang) {
  await tg("setChatMenuButton", { chat_id: chat, menu_button: { type: "web_app", text: TXT[l].menuBtn, web_app: { url: miniUrl(l) } } });
  if (isAdmin(from)) {
    return tg("sendMessage", {
      chat_id: chat,
      text: "👨‍💼 Admin panel.\nE'lon qo'shish va boshqarish uchun pastdagi ⚙️ Admin panel tugmasini bosing.",
      reply_markup: adminKeyboard(l),
    });
  }
  await tg("sendMessage", {
    chat_id: chat,
    text: TXT[l].welcome,
    reply_markup: { inline_keyboard: [[{ text: TXT[l].open, web_app: { url: miniUrl(l) } }]] },
  });
  return tg("sendMessage", { chat_id: chat, text: TXT[l].orMenu, reply_markup: clientKeyboard(l) });
}

// ---------- Bot xabarlari ----------
async function handle(u: any) {
  const cq = u.callback_query;
  if (cq) {
    const d = String(cq.data ?? "");
    if (d === "lang:uz" || d === "lang:ru") {
      const l = d.slice(5) as Lang;
      await setLang(cq.from.id, l);
      await tg("answerCallbackQuery", { callback_query_id: cq.id, text: l === "ru" ? "Русский ✅" : "O'zbekcha ✅" });
      if (cq.message) await tg("deleteMessage", { chat_id: cq.message.chat.id, message_id: cq.message.message_id }).catch(() => {});
      return welcome(cq.message?.chat.id ?? cq.from.id, cq.from.id, l);
    }
    return tg("answerCallbackQuery", { callback_query_id: cq.id });
  }

  const m = u.message;
  if (!m) return;
  const chat = m.chat.id;
  const from = m.from?.id;
  const text: string = m.text ?? "";
  const admin = isAdmin(from);

  if (text === "/id") {
    return tg("sendMessage", { chat_id: chat, text: "Sizning Telegram ID: " + from });
  }

  const saved = await getLang(from);
  if (!saved || isTxt(text, "lang") || text === "/lang") {
    return tg("sendMessage", { chat_id: chat, text: "Tilni tanlang / Выберите язык 👇", reply_markup: langPicker });
  }
  const l: Lang = saved;
  const menu = admin ? adminKeyboard(l) : clientKeyboard(l);

  if (m.contact) {
    const phone = m.contact.phone_number;
    const name = [m.from.first_name, m.from.last_name].filter(Boolean).join(" ");
    if (m.contact.user_id === from) {
      await db.from("qiziqishlar").update({ mijoz_tel: phone }).eq("mijoz_tg_id", from).is("mijoz_tel", null);
    }
    await notifyAdmins(
      `📞 <b>Mijoz raqamini yubordi</b>${l === "ru" ? " 🇷🇺" : ""}\n👤 <a href="tg://user?id=${from}">${esc(name)}</a>${m.from.username ? " @" + esc(m.from.username) : ""}\n☎️ ${esc(phone)}`,
    );
    return tg("sendMessage", { chat_id: chat, text: TXT[l].thanks, reply_markup: menu });
  }

  if (isTxt(text, "contact")) {
    return tg("sendMessage", { chat_id: chat, text: TXT[l].askPhone, reply_markup: contactKeyboard(l) });
  }

  return welcome(chat, from, l);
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
    if (body.quiet) return json({ ok: true }); // qo'ng'iroq tugmasi: xabar yubormaymiz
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
    if (!body.quiet) {
      const l: Lang = (await getLang(user.id)) ?? (body.lang === "ru" ? "ru" : "uz");
      await tg("sendMessage", { chat_id: user.id, text: TXT[l].interest(e.id), reply_markup: contactKeyboard(l) });
    }
    return json({ ok: true });
  }

  if (name === "call") {
    // Mini App ichida tel: ishlamaydi — raqamni chatga kontakt qilib yuboramiz
    const l: Lang = (await getLang(user.id)) ?? (body.lang === "ru" ? "ru" : "uz");
    let phone = String(body.phone ?? "");
    let label = "Uy Taklif";
    const id = Number(body.id);
    if (id) {
      const { data: e } = await db.from("elonlar").select("id,turi,hudud,manzil,narx,valyuta,telefon").eq("id", id).maybeSingle();
      if (!e?.telefon) return json({ error: "notfound" }, 404);
      phone = e.telefon;
      label = "Uy Taklif #" + e.id;
      const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ");
      await db.from("qiziqishlar").insert({ elon_id: id, mijoz_tg_id: user.id, mijoz_ism: fullName });
      await notifyAdmins(
        `📞 <b>Mijoz qo'ng'iroq tugmasini bosdi</b>\n\n🏠 E'lon #${e.id}: ${esc(e.turi)}, ${esc(e.hudud)}${e.manzil ? ", " + esc(e.manzil) : ""}\n` +
          `💰 ${fmt(e.narx)} ${esc(e.valyuta)}\n☎️ E'londagi raqam: ${esc(e.telefon)}\n` +
          `\n👤 <a href="tg://user?id=${user.id}">${esc(fullName)}</a>${user.username ? " @" + esc(user.username) : ""}`,
      );
    }
    phone = phone.replace(/[^\d+]/g, "");
    if (phone.length < 7) return json({ error: "phone" }, 400);
    await tg("sendMessage", {
      chat_id: user.id,
      text: l === "ru" ? "📞 Нажмите на контакт ниже и выберите «Позвонить»:" : "📞 Quyidagi kontaktni bosing va «Qo'ng'iroq qilish»ni tanlang:",
    });
    await tg("sendContact", { chat_id: user.id, phone_number: phone, first_name: label });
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
      nomi: str(form.get("nomi")),
      platformalar: arr(form.get("platformalar")),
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
        menu_button: { type: "web_app", text: "🏠 Uylar", web_app: { url: MINI_URL + "?v=" + MINI_VER } },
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
