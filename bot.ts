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
const MINI_VER = "20"; // Mini App yangilanganda oshiring — Telegram keshini yangilaydi
const BUCKET = "elon-rasmlar";
const PUBLIC_FIELDS = "id,turi,hudud,manzil,narx,valyuta,xonalar,maydon,maydon_birlik,qavat,qavatlar_soni,tavsif,rasmlar,sharoitlar,remont,atrofida,telefon,moljal,yotoqxona,mehmonxona,umumiy_maydon,eni,uzunasi,basseyn_ochiq,basseyn_yopiq,kompyuter,video_instagram,video_youtube,isitish,nomi,platformalar,sanuzel,yaratilgan";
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

const BOT_USERNAME = "uytaklif_bot";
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
// Telefon: +998(99)-008-72-72
const ph = (p: unknown) => {
  const t = String(p ?? "").trim(); let d = t.replace(/\D/g, ""); if (t.startsWith("+998") || (d.length === 12 && d.startsWith("998"))) d = d.slice(3);
  return d.length === 9 ? `+998(${d.slice(0, 2)})-${d.slice(2, 5)}-${d.slice(5, 7)}-${d.slice(7)}` : String(p ?? "");
};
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

async function welcome(send: Send, chat: number, from: number, l: Lang) {
  await tg("setChatMenuButton", { chat_id: chat, menu_button: { type: "web_app", text: TXT[l].menuBtn, web_app: { url: miniUrl(l) } } });
  if (isAdmin(from)) {
    return send("sendMessage", {
      chat_id: chat,
      text: "👨‍💼 Admin panel.\nE'lon qo'shish va boshqarish uchun pastdagi ⚙️ Admin panel tugmasini bosing.",
      reply_markup: adminKeyboard(l),
    });
  }
  await send("sendMessage", {
    chat_id: chat,
    text: TXT[l].welcome,
    reply_markup: { inline_keyboard: [[{ text: TXT[l].open, web_app: { url: miniUrl(l) } }]] },
  });
  return send("sendMessage", { chat_id: chat, text: TXT[l].orMenu, reply_markup: clientKeyboard(l) });
}

// ---------- Toza chat: shaxsiy chatda faqat botning oxirgi javobi qoladi ----------
// Foydalanuvchiga ketgan javoblar kuzatiladi (adminga bildirishnomalar kuzatilmaydi, o'chmaydi).
type Send = (method: string, body: Record<string, unknown>) => Promise<any>;
const TRACKED = ["sendMessage", "sendPhoto", "sendContact"];
function tracker() {
  const ids: number[] = [];
  const send: Send = async (method, body) => {
    const r = await tg(method, body);
    if (r?.ok && TRACKED.includes(method) && r.result?.message_id) ids.push(r.result.message_id);
    return r;
  };
  return { ids, send };
}
async function getMsgs(user: number): Promise<number[]> {
  const { data } = await db.from("bot_foydalanuvchilar").select("xabarlar").eq("tg_id", user).maybeSingle();
  return ((data?.xabarlar as unknown[]) || []).map(Number).filter(Boolean);
}
async function setMsgs(user: number, ids: number[]) {
  await db.from("bot_foydalanuvchilar").upsert({ tg_id: user, xabarlar: ids.slice(-50) });
}
// Eski javoblar + foydalanuvchi xabarlari bitta so'rovda o'chiriladi (48 soatdan eskisi o'chmaydi — bu normal)
async function tidy(chat: number, user: number, newIds: number[], userMsgs: number[]) {
  try {
    const del = [...new Set([...(await getMsgs(user)), ...userMsgs])].filter((id) => id && !newIds.includes(id));
    if (del.length) await tg("deleteMessages", { chat_id: chat, message_ids: del.slice(-100) }).catch(() => {});
    await setMsgs(user, newIds);
  } catch (e) { console.error("tidy", e); }
}
// Mini App'dan yuborilgan xabarlar darhol o'chmaydi — keyingi qadamda o'chadi
async function remember(user: number, ids: number[]) {
  if (!ids.length) return;
  try { await setMsgs(user, [...(await getMsgs(user)), ...ids]); } catch (e) { console.error("remember", e); }
}

// ---------- Bot xabarlari ----------
async function handle(u: any, send: Send) {
  const cq = u.callback_query;
  if (cq) {
    const d = String(cq.data ?? "");
    if (d === "lang:uz" || d === "lang:ru") {
      const l = d.slice(5) as Lang;
      await setLang(cq.from.id, l);
      await tg("answerCallbackQuery", { callback_query_id: cq.id, text: l === "ru" ? "Русский ✅" : "O'zbekcha ✅" });
      if (cq.message) await tg("deleteMessage", { chat_id: cq.message.chat.id, message_id: cq.message.message_id }).catch(() => {});
      return welcome(send, cq.message?.chat.id ?? cq.from.id, cq.from.id, l);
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
    return send("sendMessage", { chat_id: chat, text: "Sizning Telegram ID: " + from });
  }

  // Ulashilgan post orqali kelgan: /start e123 -> e'lonni Mini App'da ochish tugmasi
  const sp = text.match(/^\/start e(\d+)$/);
  if (sp) {
    let l0 = await getLang(from);
    if (!l0) { l0 = m.from?.language_code === "ru" ? "ru" : "uz"; await setLang(from, l0); }
    await tg("setChatMenuButton", { chat_id: chat, menu_button: { type: "web_app", text: TXT[l0].menuBtn, web_app: { url: miniUrl(l0) } } });
    return send("sendMessage", {
      chat_id: chat,
      text: l0 === "ru" ? "🏡 Нажмите кнопку ниже, чтобы открыть объявление 👇" : "🏡 E'lonni ochish uchun pastdagi tugmani bosing 👇",
      reply_markup: { inline_keyboard: [[{ text: l0 === "ru" ? "🏠 Открыть объявление" : "🏠 E'lonni ochish", web_app: { url: miniUrl(l0, "&e=" + sp[1]) } }]] },
    });
  }

  const saved = await getLang(from);
  if (!saved || isTxt(text, "lang") || text === "/lang") {
    return send("sendMessage", { chat_id: chat, text: "Tilni tanlang / Выберите язык 👇", reply_markup: langPicker });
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
    return send("sendMessage", { chat_id: chat, text: TXT[l].thanks, reply_markup: menu });
  }

  if (isTxt(text, "contact")) {
    return send("sendMessage", { chat_id: chat, text: TXT[l].askPhone, reply_markup: contactKeyboard(l) });
  }

  return welcome(send, chat, from, l);
}


// ---------- Facebook / Instagram ----------
const GRAPH = "https://graph.facebook.com/v25.0"; // v25: Instagram postini o'chirish (DELETE) ham ishlaydi
const FB_PAGE_ID = "1383644534843450";
const IG_USER_ID = "17841432936107937"; // @uy.taklif
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const later = (p: Promise<unknown>) => {
  const er = (globalThis as any).EdgeRuntime;
  if (er?.waitUntil) er.waitUntil(p.catch((e) => console.error(e))); else p.catch((e) => console.error(e));
};

async function graph(method: string, path: string, params: Record<string, unknown> = {}) {
  const u = new URL(GRAPH + path);
  const init: RequestInit = { method };
  if (method === "GET" || method === "DELETE") {
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  } else {
    const f = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) f.set(k, typeof v === "string" ? v : JSON.stringify(v));
    init.body = f;
  }
  const r = await fetch(u, init);
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw new Error(String(d.error?.error_user_msg || d.error?.message || "Meta xatosi " + r.status).replace(/EAA[A-Za-z0-9]+/g, "EAA…"));
  return d;
}

// Sahifa kaliti: bir marta foydalanuvchi kalitidan olinadi va bazada saqlanadi (muddatsiz)
async function pageToken(): Promise<string | null> {
  const { data } = await db.from("bot_sozlamalar").select("qiymat").eq("kalit", "fb_page_token").maybeSingle();
  if (data?.qiymat) return data.qiymat;
  // Nusxalashda qo'shilib qolgan ortiqcha matnni kesamiz (faqat kalitning o'zi qoladi)
  const userTok = (Deno.env.get("META_USER_TOKEN") ?? "").trim().split(/\s+/)[0] || null;
  if (!userTok) return null;
  const d = await graph("GET", `/${FB_PAGE_ID}`, { fields: "access_token", access_token: userTok });
  if (!d.access_token) return null;
  await db.from("bot_sozlamalar").upsert({ kalit: "fb_page_token", qiymat: d.access_token });
  return d.access_token;
}

// ---------- Ulashilgan post rasmi to'liq chiqishi uchun: Telegram file_id ----------
// Rasm bir marta admin chatiga jim yuboriladi, file_id olinadi va xabar darhol o'chiriladi.
// file_id bazada saqlanadi (bot_sozlamalar, kalit "fid:<url>") — keyingi safar darhol olinadi.
async function photoFileId(url: string): Promise<string | null> {
  if (!url) return null;
  const key = "fid:" + url;
  const { data } = await db.from("bot_sozlamalar").select("qiymat").eq("kalit", key).maybeSingle();
  if (data?.qiymat) return data.qiymat;
  const chat = ADMIN_IDS[0];
  if (!chat) return null;
  const r = await tg("sendPhoto", { chat_id: chat, photo: url, disable_notification: true });
  if (!r?.ok) return null;
  const sizes = r.result?.photo || [];
  const fid = sizes.length ? sizes[sizes.length - 1].file_id : null;
  await tg("deleteMessage", { chat_id: chat, message_id: r.result.message_id }).catch(() => {});
  if (fid) await db.from("bot_sozlamalar").upsert({ kalit: key, qiymat: fid });
  return fid;
}
// Zaxira: rasmning haqiqiy o'lchami (JPEG/PNG boshidagi 128 KB dan)
async function imageSize(url: string): Promise<{ w: number; h: number } | null> {
  try {
    const r = await fetch(url, { headers: { Range: "bytes=0-131071" } });
    const b = new Uint8Array(await r.arrayBuffer());
    if (b[0] === 0x89 && b[1] === 0x50) { // PNG
      const v = new DataView(b.buffer);
      return { w: v.getUint32(16), h: v.getUint32(20) };
    }
    if (b[0] === 0xff && b[1] === 0xd8) { // JPEG
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        const len = (b[i + 2] << 8) | b[i + 3];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8] };
        }
        i += 2 + len;
      }
    }
  } catch (_) { /* */ }
  return null;
}

const BASE_TAGS = ["Gaz", "Svet", "Suv", "Kanalizatsiya"];
// Do'stga ulashish uchun qisqa post (Telegram rasm izohi 1024 belgigacha)
function shareCaption(e: any, l: Lang): string {
  const ru = l === "ru";
  const L: string[] = [];
  const price = e.narx != null ? (e.valyuta === "UZS" ? fmt(e.narx) + (ru ? " сум" : " so'm") : "$" + Number(e.narx).toLocaleString("en-US").replace(/,/g, " ")) : (ru ? "договорная" : "kelishiladi");
  L.push(`🏡 <b>${esc(e.nomi || e.turi || "")}</b>`);
  if (e.hudud) L.push(`📍 ${esc(e.hudud)}${e.manzil ? ", " + esc(e.manzil) : ""}`);
  L.push(`💰 <b>${esc(price)}</b>`, "");
  const row = (k: string, v: unknown) => { if (v !== null && v !== undefined && v !== "") L.push(`▫️ ${k}: ${esc(String(v))}`); };
  row(ru ? "Комнаты" : "Xonalar", e.xonalar || e.yotoqxona);
  row(ru ? "Площадь" : "Maydoni", e.maydon && `${e.maydon} ${e.maydon_birlik === "sotix" ? (ru ? "сот." : "sotix") : "m²"}`);
  row(ru ? "Жилая площадь" : "Yashash maydoni", e.umumiy_maydon && `${e.umumiy_maydon} m²`);
  row(ru ? "Этаж" : "Qavat", e.qavat && (e.qavatlar_soni ? `${e.qavat}/${e.qavatlar_soni}` : e.qavat));
  if (!e.qavat) row(ru ? "Этажность" : "Qavatlar soni", e.qavatlar_soni);
  row(ru ? "Ремонт" : "Remont", e.remont);
  const sh: string[] = e.sharoitlar || [];
  const kom = sh.filter((t) => BASE_TAGS.includes(t));
  const rest = sh.filter((t) => !BASE_TAGS.includes(t));
  if (kom.length) L.push("", "⚡️ " + esc(kom.join(", ")));
  if (rest.length) L.push("✅ " + esc(rest.map((t) => (t === "Kompyuterlar" && e.kompyuter ? `${t} (${e.kompyuter} ${ru ? "шт." : "ta"})` : t)).join(", ")));
  if (e.telefon) L.push("", `📞 ${esc(ph(e.telefon))}`);
  let out = L.join("\n");
  if (out.length > 1000) out = out.slice(0, 997) + "…";
  return out;
}
// Ruscha tarjimalar (Mini App'dagi RU lug'atidan)
const RU_W: Record<string, string> = {
  Kvartira: "Квартира", Hovli: "Дом", Dacha: "Дача", Yer: "Участок", Noturar: "Нежилое помещение",
  "Bo'stonliq tumani": "Бостанлыкский район", "Xo'jakent": "Ходжикент", Humson: "Хумсан", Chorvoq: "Чарвак", Beshtut: "Бештут",
  Qoronqul: "Каранкуль", "G'azalkent": "Газалкент", Yusufxona: "Юсуфхона", Sijjak: "Сиджак",
  Gaz: "Газ", Svet: "Свет", Suv: "Вода", Kanalizatsiya: "Канализация", Mebel: "Мебель", Parking: "Парковка", Lift: "Лифт",
  "Qo'riqlash": "Охрана", "Bolalar maydonchasi": "Детская площадка", Manzara: "Красивый вид", "Ochiq basseyn": "Открытый бассейн",
  "Yopiq basseyn": "Крытый бассейн", "Sauna: Turk": "Сауна: хаммам", "Sauna: Fin": "Сауна: финская", "Mangal / Barbeku": "Мангал / барбекю",
  Bilyard: "Бильярд", "Stol tennisi": "Настольный теннис", Karaoke: "Караоке", "Futbol uchun maydon": "Футбольное поле", "Mini golf": "Мини-гольф", Kompyuterlar: "Компьютеры",
  "Ko'mir kotel": "Угольный котёл", "Teplovoy nasos": "Тепловой насос", "Moyli kotel": "Жидкотопливный котёл",
  "Karobka holatda": "Коробка", "O'rta remont": "Средний ремонт", "Yevro remont": "Евроремонт",
  Maktab: "Школа", "Bog'cha": "Детский сад", Magazin: "Магазин", Kafe: "Кафе", Restoran: "Ресторан", Dorixona: "Аптека",
  "Aylanma yo'l": "Объездная дорога",
};
const ru = (x: unknown) => RU_W[String(x)] ?? String(x);

// Instagram / Facebook post matni: o'zbekcha + 🇷🇺 ruscha, oxirida aloqa va heshteglar (bir marta)
function socialCaption(e: any, net: "ig" | "fb" = "ig"): string {
  const turi = String(e.turi || "");
  const usd = (v: unknown) => "$" + Number(v).toLocaleString("en-US");
  const sot = e.maydon_birlik === "sotix";
  const pool = (t: string, r = false) => (r ? ru(t) : t) + (t === "Ochiq basseyn" && e.basseyn_ochiq ? ` (${e.basseyn_ochiq})` : "") + (t === "Yopiq basseyn" && e.basseyn_yopiq ? ` (${e.basseyn_yopiq})` : "") +
    (t === "Kompyuterlar" && e.kompyuter ? ` (${e.kompyuter} ${r ? "шт." : "ta"})` : "");
  const sh: string[] = e.sharoitlar || [];
  const kom = sh.filter((t) => BASE_TAGS.includes(t));
  const rest = sh.filter((t) => !BASE_TAGS.includes(t));
  const block = (r: boolean) => {
    const L: string[] = [];
    const w = (x: unknown) => (r ? ru(x) : String(x));
    L.push(r
      ? `🇷🇺 ${e.nomi ? e.nomi + " — " : ""}${ru(turi)} на продажу${e.hudud ? ", " + ru(e.hudud) : ""}`
      : `🏡 ${e.nomi ? e.nomi + " — " : ""}${turi} sotiladi${e.hudud ? ", " + e.hudud : ""}`);
    const price = e.narx != null ? (e.valyuta === "UZS" ? fmt(e.narx) + (r ? " сум" : " so'm") : usd(e.narx)) : (r ? "договорная" : "kelishiladi");
    L.push(`💰 ${r ? "Цена" : "Narxi"}: ${price}`, "");
    const row = (uz: string, rus: string, v: unknown) => { if (v !== null && v !== undefined && v !== "") L.push(`▫️ ${r ? rus : uz}: ${v}`); };
    row("Manzil", "Адрес", e.manzil);
    row("Mo'ljal", "Ориентир", e.moljal);
    row("Xonalar", "Комнаты", e.xonalar);
    row("Yotoqxonalar", "Спальни", e.yotoqxona);
    row("Mehmonxona", "Гостиная", e.mehmonxona);
    row("Sanuzellar", "Санузлы", e.sanuzel);
    row("Maydoni", "Площадь", e.maydon && `${e.maydon} ${sot ? (r ? "сот." : "sotix") : "m²"}`);
    row("Yashash maydoni", "Жилая площадь", e.umumiy_maydon && `${e.umumiy_maydon} m²`);
    row("Qavat", "Этаж", e.qavat && (e.qavatlar_soni ? `${e.qavat}/${e.qavatlar_soni}` : e.qavat));
    if (!e.qavat) row("Qavatlar soni", "Этажность", e.qavatlar_soni);
    row("Remonti", "Ремонт", e.remont && w(e.remont));
    if (e.isitish?.length) row("Isitish", "Отопление", e.isitish.map(w).join(", "));
    if (kom.length) L.push("", `⚡️ ${r ? "Коммуникации" : "Kommunikatsiya"}: ` + kom.map(w).join(", "));
    if (rest.length) L.push("", `✅ ${r ? "Удобства" : "Sharoitlari"}: ` + rest.map((t) => pool(t, r)).join(", "));
    if (e.atrofida?.length) L.push(`📍 ${r ? "Рядом" : "Atrofida"}: ` + e.atrofida.map(w).join(", "));
    return L.join("\n");
  };
  const tail: string[] = e.telefon ? [`📞 ${ph(e.telefon)}`] : [];
  if (net === "ig") tail.push("📲 Barcha e'lonlar / Все объявления: @uy.taklif");
  else tail.push(`🔎 Batafsil va barcha rasmlar / Подробнее и все фото: t.me/${BOT_USERNAME}?startapp=e${e.id}`);
  const tag = (x: string) => "#" + String(x).toLowerCase().replace(/[^a-z0-9]/g, "");
  tail.push("", ["#uytaklif", "#kochmasmulk", "#uysotiladi", tag(turi) + "sotiladi", e.hudud ? tag(e.hudud) : "", "#bostonliq", "#toshkent", "#недвижимость", "#продажа"].filter((x) => x.length > 1).join(" "));
  const uz = block(false), rus = block(true), end = tail.join("\n");
  // Tavsif (faqat o'zbekcha) — 2200 belgilik chegaraga sig'adigan qismi qo'shiladi
  const room = 2150 - (uz.length + rus.length + end.length + 4);
  const tav = e.tavsif ? String(e.tavsif).trim() : "";
  const tavFit = tav && room > 40 ? (tav.length > room ? tav.slice(0, room - 1) + "…" : tav) : "";
  return [uz + (tavFit ? "\n\n" + tavFit : ""), rus, end].join("\n\n").slice(0, 2150);
}

// Tarmoqlarga: 1-rasm o'rniga yozuvli muqova (bo'lsa)
const socialPhotos = (e: any): string[] => { const r: string[] = e.rasmlar || []; return e.muqova && r.length ? [e.muqova, ...r.slice(1)] : r; };
const FB_MAX = 20, IG_MAX = 20; // Instagram: 20 tagacha (sinovda tasdiqlandi); xato bersa 10 ta bilan qayta urinadi
async function fbPublish(e: any, tok: string) {
  const photos: string[] = socialPhotos(e).slice(0, FB_MAX);
  const message = socialCaption(e, "fb");
  if (photos.length <= 1) {
    const d = await graph("POST", `/${FB_PAGE_ID}/photos`, { url: photos[0], caption: message, access_token: tok });
    return { post_id: d.post_id || d.id };
  }
  // Rasmlar parallel yuklanadi (tartib saqlanadi) — server vaqt chegarasiga sig'ishi uchun
  const ids: string[] = await Promise.all(photos.map((url) =>
    graph("POST", `/${FB_PAGE_ID}/photos`, { url, published: "false", access_token: tok }).then((d) => d.id)));
  const d = await graph("POST", `/${FB_PAGE_ID}/feed`, {
    message, attached_media: ids.map((id) => ({ media_fbid: id })), access_token: tok,
  });
  return { post_id: d.id };
}

async function igWait(id: string, tok: string) {
  for (let i = 0; i < 20; i++) {
    const d = await graph("GET", `/${id}`, { fields: "status_code", access_token: tok });
    if (d.status_code === "FINISHED") return;
    if (d.status_code === "ERROR" || d.status_code === "EXPIRED") throw new Error("Instagram rasmni qabul qilmadi (" + d.status_code + ")");
    await sleep(1500);
  }
  throw new Error("Instagram javob bermadi");
}

async function igPublish(e: any, tok: string) {
  try {
    return await igPublishN(e, tok, IG_MAX);
  } catch (err) {
    if ((e.rasmlar || []).length <= 10) throw err;
    const r = await igPublishN(e, tok, 10); // Instagram 10 tadan ko'pini qabul qilmasa
    await notifyAdmins(`⚠️ E'lon #${e.id}: Instagram ${Math.min((e.rasmlar || []).length, IG_MAX)} ta rasmni qabul qilmadi, 10 ta rasm bilan chiqdi.\nInstagram javobi: ${esc(String((err as Error)?.message || err))}`).catch(() => {});
    return r;
  }
}
async function igPublishN(e: any, tok: string, max: number) {
  const photos: string[] = socialPhotos(e).slice(0, max);
  const caption = socialCaption(e, "ig");
  let creation: string;
  if (photos.length === 1) {
    creation = (await graph("POST", `/${IG_USER_ID}/media`, { image_url: photos[0], caption, access_token: tok })).id;
  } else {
    // Karusel bo'laklari parallel yaratiladi va parallel kutiladi (tartib saqlanadi)
    const kids: string[] = await Promise.all(photos.map((url) =>
      graph("POST", `/${IG_USER_ID}/media`, { image_url: url, is_carousel_item: "true", access_token: tok }).then((d) => d.id)));
    await Promise.all(kids.map((k) => igWait(k, tok)));
    creation = (await graph("POST", `/${IG_USER_ID}/media`, { media_type: "CAROUSEL", children: kids.join(","), caption, access_token: tok })).id;
  }
  await igWait(creation, tok);
  const pub = await graph("POST", `/${IG_USER_ID}/media_publish`, { creation_id: creation, access_token: tok });
  let permalink = "";
  try { permalink = (await graph("GET", `/${pub.id}`, { fields: "permalink", access_token: tok })).permalink || ""; } catch (_) { /* */ }
  return { media_id: pub.id, permalink };
}

async function setJoy(id: number, j: Record<string, unknown>) {
  await db.from("elonlar").update({ joylangan: j }).eq("id", id);
}

// ---------- Ijtimoiy tarmoqlar: joylash / o'chirish ----------
// joylangan = { ig?: {media_id, permalink}, fb?: {post_id}, tarix?: {ig?: vaqt, fb?: vaqt}, lock?: vaqt, xato?: son }
// "tarix" — platformaga qachondir chiqqanini eslab qoladi (post o'chirilsa ham), shunda avtomatik qayta chiqmaydi.
const SOCIAL = ["Instagram", "Facebook"];
const KEY: Record<string, "ig" | "fb"> = { Instagram: "ig", Facebook: "fb" };
const LABEL: Record<string, string> = { Instagram: "📸 Instagram", Facebook: "📘 Facebook" };
const wasPosted = (j: any, p: string) => !!(j?.tarix?.[KEY[p]] || j?.[KEY[p]]);
// Belgilangan, lekin hali hech qachon chiqmagan platformalar
const pending = (e: any) => (e.platformalar || []).filter((p: string) => SOCIAL.includes(p) && !wasPosted(e.joylangan, p));
const locked = (j: any) => !!(j?.lock && Date.now() - Date.parse(j.lock) < 10 * 60 * 1000);

async function publishTo(id: number, plats: string[]) {
  const { data: e } = await db.from("elonlar").select("*").eq("id", id).maybeSingle();
  if (!e) return;
  const tok = await pageToken().catch(() => null);
  if (!tok) return;
  const joy: any = { ...(e.joylangan || {}) };
  joy.tarix = { ...(joy.tarix || {}) };
  const report: string[] = [];
  for (const p of plats) {
    const k = KEY[p];
    try {
      joy[k] = p === "Instagram" ? await igPublish(e, tok) : await fbPublish(e, tok);
      joy.tarix[k] = new Date().toISOString();
      delete joy.xato; delete joy.oxirgi_xato;
      await setJoy(id, joy); // har bir platformadan keyin darhol saqlanadi — uzilsa ham takror chiqmaydi
      const link = p === "Instagram" ? joy.ig.permalink : `https://facebook.com/${joy.fb.post_id}`;
      report.push(`${LABEL[p]}'ga joylandi${link ? ": " + link : ""}`);
    } catch (err) {
      joy.xato = (joy.xato || 0) + 1;
      joy.oxirgi_xato = `${p}: ${(err as Error).message}`.slice(0, 300);
      report.push(`⚠️ ${LABEL[p]}: ${(err as Error).message}`);
    }
  }
  delete joy.lock;
  await setJoy(id, joy);
  if (report.length) await notifyAdmins(`🌐 <b>E'lon #${id}${e.nomi ? " " + esc(e.nomi) : ""}</b>\n` + report.map(esc).join("\n"));
}

// Postlarni tarmoqlardan o'chirish ("tarix" saqlanadi). Natija: o'chganlar va xatolar ro'yxati
// tozala=true — bot orqali ataylab o'chirilgan: tarix ham o'chadi, qayta belgilansa savolsiz chiqadi
async function removeFrom(id: number, plats: string[], tozala = false) {
  const { data: e } = await db.from("elonlar").select("joylangan").eq("id", id).maybeSingle();
  const joy: any = { ...(e?.joylangan || {}) };
  const done: string[] = [], fail: string[] = [], errs: string[] = [];
  const tok = await pageToken().catch(() => null);
  for (const p of plats) {
    const k = KEY[p], post = joy[k];
    if (!post) continue;
    if (!tok) { fail.push(p); continue; }
    try {
      await graph("DELETE", "/" + (k === "ig" ? post.media_id : post.post_id), { access_token: tok });
      delete joy[k]; done.push(p);
      if (tozala && joy.tarix) delete joy.tarix[k];
    } catch (err) {
      // Post qo'lda o'chirilgan bo'lsa — baribir yo'q deb hisoblaymiz
      if (/does not exist|cannot be loaded/i.test((err as Error).message)) { delete joy[k]; done.push(p); if (tozala && joy.tarix) delete joy.tarix[k]; }
      else { fail.push(p); errs.push(`${LABEL[p]}: ${(err as Error).message}`); }
    }
  }
  if (errs.length) await notifyAdmins(`⚠️ E'lon #${id}: o'chirib bo'lmadi\n${esc(errs.join("\n"))}`).catch(() => {});
  if (e) await setJoy(id, joy);
  return { done, fail };
}

// ---------- Avto-post navbati (kuniga 5 mahal: 08, 15, 18, 21, 00 — Toshkent) ----------
async function queueList() {
  const { data } = await db.from("elonlar").select("id,nomi,turi,platformalar,joylangan").eq("holat", "faol").order("id", { ascending: true });
  return (data || []).filter((e: any) => pending(e).length && !locked(e.joylangan) && (e.joylangan?.xato || 0) < 3);
}
// SINOV REJIMI: true bo'lsa e'lon jadvalni kutmasdan darhol chiqadi.
// Jadvalga qaytish: false qiling va cron'ni qayta yoqing (08:00, 15:00, 18:00, 21:00, 00:00).
const INSTANT = true;
// onlyId — aniq bir e'lon; extra — "Qaytadan qo'yaymi? → Ha" deyilgan platformalar
async function autopost(onlyId?: number, extra: string[] = []) {
  if (!(await pageToken().catch(() => null))) return; // Meta ulanmagan — navbatga tegmaymiz
  let e: any;
  if (onlyId) {
    const { data } = await db.from("elonlar").select("id,nomi,turi,platformalar,joylangan,holat").eq("id", onlyId).maybeSingle();
    if (!data || data.holat !== "faol") return;
    e = data;
  } else {
    e = (await queueList())[0];
    if (!e) return; // navbat bo'sh — yangi e'lon kutiladi
  }
  const plats = [...new Set([...pending(e), ...extra.filter((p) => SOCIAL.includes(p) && (e.platformalar || []).includes(p))])];
  if (!plats.length || locked(e.joylangan)) return;
  await setJoy(e.id, { ...(e.joylangan || {}), lock: new Date().toISOString() }); // ikki marta chiqib ketmasligi uchun
  await publishTo(e.id, plats);
  if (!onlyId && !(await queueList()).length) await notifyAdmins("📭 Avto-post navbati bo'shadi. Yangi e'lon qo'shilsa, keyingi mahalda chiqadi.");
}
async function cronKey(): Promise<string | null> {
  const { data } = await db.from("bot_sozlamalar").select("qiymat").eq("kalit", "cron_key").maybeSingle();
  return data?.qiymat || null;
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

// ---------- E'lonlar ro'yxati keshi (15 soniya) ----------
// Bir vaqtda kelgan so'rovlar bitta baza so'rovini kutadi (listBusy). Admin yozsa kesh darhol tozalanadi.
let listCache: { at: number; body: string } | null = null;
let listBusy: Promise<string> | null = null;
const LIST_TTL = 15_000;
function clearListCache() { listCache = null; }
async function listBody(force = false): Promise<string> {
  if (!force && listCache && Date.now() - listCache.at < LIST_TTL) return listCache.body;
  if (listBusy) return listBusy;
  listBusy = (async () => {
    const { data, error } = await db.from("elonlar").select(PUBLIC_FIELDS).eq("holat", "faol")
      .order("id", { ascending: false }).limit(500);
    if (error) throw new Error(error.message);
    const body = JSON.stringify({ items: data });
    listCache = { at: Date.now(), body };
    return body;
  })();
  try { return await listBusy; } finally { listBusy = null; }
}

async function api(req: Request, name: string) {
  if (name === "list") {
    try {
      return new Response(await listBody(), { headers: { ...CORS, "content-type": "application/json" } });
    } catch (e) {
      return json({ error: (e as Error).message }, 500);
    }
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
        `💰 ${fmt(e.narx)} ${esc(e.valyuta)}\n` + (e.telefon ? `☎️ E'londagi raqam: ${esc(ph(e.telefon))}\n` : "") +
        `\n👤 <a href="tg://user?id=${user.id}">${esc(fullName)}</a>${user.username ? " @" + esc(user.username) : ""}`,
    );
    if (!body.quiet) {
      const l: Lang = (await getLang(user.id)) ?? (body.lang === "ru" ? "ru" : "uz");
      const t = tracker();
      await t.send("sendMessage", { chat_id: user.id, text: TXT[l].interest(e.id), reply_markup: contactKeyboard(l) });
      await remember(user.id, t.ids);
    }
    return json({ ok: true });
  }

  if (name === "share") {
    // E'lonni do'stga POST ko'rinishida ulashish (rasm + izoh + tugma) — Telegram shareMessage
    const l: Lang = (await getLang(user.id)) ?? (body.lang === "ru" ? "ru" : "uz");
    const id = Number(body.id);
    const { data: e } = await db.from("elonlar").select("*").eq("id", id).eq("holat", "faol").maybeSingle();
    if (!e) return json({ error: "notfound" }, 404);
    const photo = (e.rasmlar || [])[0];
    const btn = { inline_keyboard: [[{ text: l === "ru" ? "🏠 Подробнее" : "🏠 Batafsil ko'rish", url: `https://t.me/${BOT_USERNAME}?startapp=e${e.id}` }]] };
    const caption = shareCaption(e, l);
    const rid = "e" + e.id + "_" + Date.now();
    let result: Record<string, unknown>;
    const fid = photo ? await photoFileId(photo).catch(() => null) : null;
    if (fid) result = { type: "photo", id: rid, photo_file_id: fid, caption, parse_mode: "HTML", reply_markup: btn };
    else if (photo) {
      const sz = await imageSize(photo);
      result = { type: "photo", id: rid, photo_url: photo, thumbnail_url: photo, caption, parse_mode: "HTML", reply_markup: btn,
        ...(sz ? { photo_width: sz.w, photo_height: sz.h } : {}) };
    } else result = { type: "article", id: "e" + e.id + "_" + Date.now(), title: e.nomi || e.turi, input_message_content: { message_text: caption, parse_mode: "HTML" }, reply_markup: btn };
    const r = await tg("savePreparedInlineMessage", { user_id: user.id, result, allow_user_chats: true, allow_bot_chats: true, allow_group_chats: true, allow_channel_chats: true });
    if (!r?.ok) return json({ error: r?.description || "share" }, 500);
    return json({ ok: true, id: r.result.id });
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
          `💰 ${fmt(e.narx)} ${esc(e.valyuta)}\n☎️ E'londagi raqam: ${esc(ph(e.telefon))}\n` +
          `\n👤 <a href="tg://user?id=${user.id}">${esc(fullName)}</a>${user.username ? " @" + esc(user.username) : ""}`,
      );
    }
    phone = phone.replace(/[^\d+]/g, "");
    if (phone.length < 7) return json({ error: "phone" }, 400);
    const t = tracker();
    await t.send("sendMessage", {
      chat_id: user.id,
      text: l === "ru" ? "📞 Нажмите на контакт ниже и выберите «Позвонить»:" : "📞 Quyidagi kontaktni bosing va «Qo'ng'iroq qilish»ni tanlang:",
    });
    await t.send("sendContact", { chat_id: user.id, phone_number: phone, first_name: label });
    await remember(user.id, t.ids);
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
    clearListCache();
    if (error) return json({ error: error.message }, 500);
    // Sotildi / yashirildi — postlar tarmoqlardan olinadi; qayta faol bo'lsa avtomatik qayta chiqmaydi
    later(holat !== "faol" ? removeFrom(Number(body.id), SOCIAL).then(() => undefined) : INSTANT ? autopost(Number(body.id)) : Promise.resolve());
    return json({ ok: true });
  }

  if ((name === "create" || name === "update") && form) {
    // Rasmlar tartibi: "r:<eski url>" yoki "n:<yangi fayl raqami>"
    const files = form.getAll("photos").filter((x) => x instanceof File) as File[];
    const order = arr(form.get("order"));
    // Rasmlar bir vaqtda (parallel) yuklanadi — tartib saqlanadi
    const day = new Date().toISOString().slice(0, 10);
    const up = await Promise.all(files.slice(0, 20).map(async (file) => {
      const path = `${day}/${crypto.randomUUID()}.jpg`;
      const { error } = await db.storage.from(BUCKET).upload(path, file, { contentType: file.type || "image/jpeg" });
      return error ? { error: error.message } : { url: db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
    }));
    const upErr = up.find((x) => "error" in x);
    if (upErr) return json({ error: "Rasm yuklanmadi: " + (upErr as { error: string }).error }, 500);
    const newUrls: string[] = up.map((x) => (x as { url: string }).url);
    const prefix = SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/";
    let urls: string[] = order.length
      ? order.map((o) => (o.startsWith("n:") ? newUrls[Number(o.slice(2))] : o.startsWith("r:") ? o.slice(2) : ""))
        .filter((u) => u && u.startsWith(prefix))
      : newUrls;
    urls = urls.slice(0, 20);
    if (!urls.length) return json({ error: "Kamida bitta rasm kerak" }, 400);
    // Instagram/Facebook muqovasi (Mini App chizib yuboradi)
    let muqova: string | null = null;
    const cov = form.get("muqova");
    if (cov instanceof File && cov.size) {
      const path = `${new Date().toISOString().slice(0, 10)}/muqova-${crypto.randomUUID()}.jpg`;
      const { error } = await db.storage.from(BUCKET).upload(path, cov, { contentType: "image/jpeg" });
      if (!error) muqova = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    }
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
      sanuzel: num(form.get("sanuzel")),
      umumiy_maydon: num(form.get("umumiy_maydon")),
      eni: num(form.get("eni")),
      uzunasi: num(form.get("uzunasi")),
      basseyn_ochiq: str(form.get("basseyn_ochiq")),
      basseyn_yopiq: str(form.get("basseyn_yopiq")),
      kompyuter: num(form.get("kompyuter")),
      tavsif: str(form.get("tavsif")),
      telefon: str(form.get("telefon")),
      sharoitlar: arr(form.get("sharoitlar")),
      remont: str(form.get("remont")),
      atrofida: arr(form.get("atrofida")),
      isitish: arr(form.get("isitish")),
      nomi: str(form.get("nomi")),
      // Video havolasi: faqat https:// bilan boshlansa saqlanadi
      video_instagram: /^https:\/\//i.test(String(form.get("video") ?? "").trim()) ? String(form.get("video")).trim().slice(0, 600) : null,
      video_youtube: null, // eski ustun: endi bitta maydon (video_instagram) ishlatiladi
      platformalar: arr(form.get("platformalar")),
      rasmlar: urls,
      muqova,
    };
    if (name === "create") {
      row.holat = "faol";
      // Eng kichik bo'sh raqam beriladi (#1, #2 ... o'chirilganlar qayta ishlatiladi)
      const { data: ids } = await db.from("elonlar").select("id").order("id", { ascending: true });
      let free = 1;
      for (const r of ids || []) { if (r.id === free) free++; else if (r.id > free) break; }
      row.id = free;
      const { data, error } = await db.from("elonlar").insert(row).select("id").single();
      clearListCache();
      if (error) return json({ error: error.message }, 500);
      later(photoFileId(urls[0]).then(() => undefined)); // ulashish uchun rasm oldindan tayyorlanadi
      if (INSTANT) later(autopost(data.id));
      else if ((row.platformalar as string[]).some((p) => SOCIAL.includes(p))) {
        later(queueList().then((q) => notifyAdmins(`📋 E'lon #${data.id} Instagram/Facebook navbatiga qo'shildi (navbatda ${q.length} ta). Kuniga 5 mahal chiqadi: 08:00, 15:00, 18:00, 21:00, 00:00.`)));
      }
      return json({ ok: true, id: data.id });
    }
    const id = Number(form.get("id"));
    const { data: old } = await db.from("elonlar").select("rasmlar,muqova").eq("id", id).maybeSingle();
    if (!old) return json({ error: "E'lon topilmadi" }, 404);
    const { error } = await db.from("elonlar").update(row).eq("id", id);
    clearListCache();
    if (error) return json({ error: error.message }, 500);
    later(photoFileId(urls[0]).then(() => undefined));
    const removed = [...(old.rasmlar || []), old.muqova].filter((u: string) => u && !urls.includes(u) && u !== muqova && u.startsWith(prefix));
    if (removed.length) await db.storage.from(BUCKET).remove(removed.map((u: string) => decodeURIComponent(u.slice(prefix.length))));
    // "Qaytadan qo'yaymi? → Ha" deyilgan platformalar darhol qayta chiqadi (eski post ham qoladi)
    const qayta = arr(form.get("qayta")).filter((p) => SOCIAL.includes(p));
    if (qayta.length || INSTANT) later(autopost(id, qayta));
    return json({ ok: true, id });
  }

  if (name === "delete") {
    // joylar: ["instagram"] | ["facebook"] | ["bot"] | ["all"] (eski ilova uchun — bo'sh bo'lsa "all")
    const id = Number(body.id);
    const joylar: string[] = Array.isArray(body.joylar) && body.joylar.length ? body.joylar.map(String) : ["all"];
    const all = joylar.includes("all");
    const { data: old } = await db.from("elonlar").select("rasmlar,platformalar,muqova").eq("id", id).maybeSingle();
    if (!old) return json({ error: "E'lon topilmadi" }, 404);
    const plats = all ? SOCIAL : SOCIAL.filter((p) => joylar.includes(p.toLowerCase()));
    const { done, fail } = plats.length ? await removeFrom(id, plats, true) : { done: [], fail: [] };
    if (!all && !joylar.includes("bot")) {
      // Faqat tarmoqdan: "Qayerga joylansin"dagi shu belgi ham olib tashlanadi (muvaffaqiyatli o'chganlari)
      const left = (old.platformalar || []).filter((p: string) => !done.includes(p) && !(plats.includes(p) && !fail.includes(p)));
      await db.from("elonlar").update({ platformalar: left }).eq("id", id);
      clearListCache();
      if (done.length) await notifyAdmins(`🗑 E'lon #${id}: ${done.map((p) => LABEL[p]).join(", ")}'dan o'chirildi`);
      return json({ ok: true, done, fail });
    }
    if (done.length) await notifyAdmins(`🗑 E'lon #${id}: ${done.map((p) => LABEL[p]).join(", ")}'dan o'chirildi`);
    await db.from("qiziqishlar").delete().eq("elon_id", id);
    const { error } = await db.from("elonlar").delete().eq("id", id);
    clearListCache();
    if (error) return json({ error: error.message }, 500);
    const prefix = SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/";
    const paths = [...(old.rasmlar || []), old.muqova].filter((u: string) => u && u.startsWith(prefix)).map((u: string) => decodeURIComponent(u.slice(prefix.length)));
    if (paths.length) await db.storage.from(BUCKET).remove(paths);
    return json({ ok: true, done, fail });
  }

  return json({ error: "unknown" }, 404);
}

// ---------- Kirish nuqtasi ----------
Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  // Funksiyani "issiq" saqlash: pg_cron har 5 daqiqada ?ping=1 chaqiradi; fonda ro'yxat keshi yangilanadi
  if (url.searchParams.has("ping")) {
    later(listBody(true).then(() => undefined));
    return new Response("pong", { headers: CORS });
  }

  const apiName = url.searchParams.get("api");
  if (apiName) {
    try {
      return await api(req, apiName);
    } catch (e) {
      console.error(e);
      return json({ error: String(e) }, 500);
    }
  }

  if (url.searchParams.has("autopost")) {
    const key = await cronKey();
    if (!key || req.headers.get("x-cron-key") !== key) return new Response("forbidden", { status: 403 });
    const only = Number(url.searchParams.get("id")) || undefined;
    later(autopost(only));
    return new Response("ok");
  }
  if (url.searchParams.has("navbat")) {
    // Navbat holatini ko'rish (faqat sonlar)
    const q = await queueList();
    return Response.json({ navbatda: q.length, keyingi: q[0] ? { id: q[0].id, nomi: q[0].nomi || q[0].turi } : null });
  }

  if (req.method === "GET") {
    if (url.searchParams.has("meta")) {
      // Facebook/Instagram ulanishini tekshirish (kalitlarni ko'rsatmaydi)
      try {
        const tok = await pageToken();
        if (!tok) return Response.json({ ok: false, error: "META_USER_TOKEN topilmadi" });
        const pg = await graph("GET", `/${FB_PAGE_ID}`, { fields: "name", access_token: tok });
        const ig = await graph("GET", `/${IG_USER_ID}`, { fields: "username", access_token: tok });
        let perms: string[] = [];
        try {
          const ut = (Deno.env.get("META_USER_TOKEN") ?? "").trim().split(/\s+/)[0];
          const p = await graph("GET", "/me/permissions", { access_token: ut });
          perms = (p.data || []).filter((x: any) => x.status === "granted").map((x: any) => x.permission);
        } catch (_) { /* */ }
        return Response.json({ ok: true, page: pg.name, instagram: ig.username, perms });
      } catch (e) {
        return Response.json({ ok: false, error: (e as Error).message.replace(/EAA[A-Za-z0-9]+/g, "EAA…") });
      }
    }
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
      // Bo'sh chatdagi salomlashish — hamma uchun bitta matn, ikki tilda
      const desc = "🇺🇿 Sotiladigan dacha, hovli, kvartira va yerlar bir joyda.\n\n" +
        "🇷🇺 Дачи, дома, квартиры и участки на продажу — в одном месте.\n\n" +
        "👇 Boshlash uchun bosing / Нажмите, чтобы начать";
      const descOk = [
        await tg("setMyDescription", { description: desc }),
        await tg("setMyDescription", { description: "", language_code: "ru" }), // ruscha alohida matnni o'chirish
        await tg("setMyShortDescription", { short_description: "🏡 Sotiladigan dacha, hovli, kvartira va yerlar / Дачи, дома, квартиры и участки на продажу" }),
        await tg("setMyShortDescription", { short_description: "", language_code: "ru" }),
      ].map((r) => r?.ok);
      const me = await tg("getMe", {});
      return Response.json({ bot: me?.result?.username ?? null, admins: ADMIN_IDS.length, webhook: res, menu, desc: descOk });
    }
    return new Response("ok");
  }

  if (req.headers.get("x-telegram-bot-api-secret-token") !== (await webhookSecret())) {
    return new Response("forbidden", { status: 403 });
  }
  try {
    const u = await req.json();
    const t = tracker();
    await handle(u, t.send); // AVVAL yangi javob, KEYIN eskisini o'chirish — chat bo'sh qolmaydi
    const msg = u.message ?? u.callback_query?.message;
    const chat = msg?.chat;
    const from = (u.message ?? u.callback_query)?.from?.id;
    if (chat?.type === "private" && from && t.ids.length) {
      await tidy(chat.id, from, t.ids, u.message?.message_id ? [u.message.message_id] : []);
    }
  } catch (e) {
    console.error(e);
  }
  return new Response("ok");
});
