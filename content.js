// Uy Taklif → OLX yordamchi
// Faqat formani to'ldiradi. "Опубликовать" (Joylash) tugmasini foydalanuvchi o'zi bosadi.
(() => {
  if (window.__uyTaklifOlx) return;
  window.__uyTaklifOlx = true;

  const API = "https://kovkripuktlusenvpbej.supabase.co/functions/v1/sotuv-bot?api=list";
  const MAX_PHOTOS = 12;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- Moslashtirish jadvallari ----------
  const TURI = {
    kvartira: { uz: "Kvartira", ru: "Квартиры", title: "Kvartira" },
    hovli: { uz: "Hovli", ru: "Дома", title: "Hovli uy" },
    dacha: { uz: "Dacha", ru: "Дома", title: "Dacha" },
    yer: { uz: "Yer", ru: "Земля", title: "Yer uchastka" },
    noturar: { uz: "Noturar", ru: "Коммерческие помещения", title: "Noturar bino" },
  };
  const turiKey = (t) => String(t || "").toLowerCase().replace(/[^a-z]/g, "");

  const REMONT = {
    "karobka": ["Черновая отделка", "Предчистовая отделка"],
    "orta": ["Средний ремонт"],
    "yevro": ["Евроремонт"],
  };
  const SHAROIT = [
    [/kanaliz/i, "Канализация"],
    [/basseyn/i, "Бассейн"],
    [/sauna/i, "Сауна, баня"],
    [/qo.?riqla/i, "Охрана"],
    [/wifi/i, "Интернет"],
    [/parking/i, "Стоянка"],
  ];
  const ATROF = [
    [/maktab/i, "Школа"],
    [/bog.?cha/i, "Детский сад"],
    [/magazin/i, "Супермаркет, магазины"],
    [/kafe|restoran/i, "Рестораны, кафе"],
  ];
  // OLX ro'yxatida Bo'stonliqdan faqat shu ikki joy bor
  const HUDUD_OLX = (h) => /g.?azalkent|humson|qoronqul/i.test(h || "") ? "Газалкент" : "Чарвак";

  // ---------- React maydonlariga qiymat yozish ----------
  function setVal(el, v) {
    if (!el || v === undefined || v === null || v === "") return false;
    const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
    return true;
  }
  const byName = (n) => $(`[name="parameters.${n}"]`) || document.getElementById(`parameters.${n}`);

  function tick(groupName, labels) {
    const g = byName(groupName);
    if (!g) return 0;
    let n = 0;
    for (const l of labels) {
      const box = $$('[role=checkbox],[role=radio]', g).find((b) => (b.getAttribute("aria-label") || b.textContent).trim() === l);
      if (box && box.getAttribute("aria-checked") !== "true") { box.click(); n++; }
      else if (box) n++;
    }
    return n;
  }

  function clickChip(prefix) {
    const b = $(`[data-cy="${prefix}"]`) || $(`[data-testid^="${prefix}"]`);
    if (b && b.getAttribute("aria-pressed") !== "true") b.click();
    return !!b;
  }

  async function clickText(texts, root = document, tries = 10) {
    for (let i = 0; i < tries; i++) {
      const el = $$("button, [role=button], [role=radio], li, a", root)
        .find((e) => texts.includes(e.textContent.trim()));
      if (el) { el.click(); return true; }
      await sleep(300);
    }
    return false;
  }

  // ---------- Kategoriya ----------
  async function setCategory(ru) {
    const box = $('[data-testid=category-field-container]');
    if (box && box.innerText.includes("Продажа") && box.innerText.includes(ru)) return true;
    const btn = $('[data-testid=posting-select-category] button') || $$("button").find((b) => b.textContent.trim() === "Изменить");
    if (!btn) return false;
    btn.click();
    await sleep(800);
    if (!(await clickText(["Недвижимость"]))) return false;
    await sleep(600);
    if (!(await clickText([ru]))) return false;
    await sleep(800);
    await clickText(["Продажа", "Продажа домов", "Продажа квартир", "Продажа земли"], document, 5);
    await sleep(1500);
    const b2 = $('[data-testid=category-field-container]');
    return !!(b2 && b2.innerText.includes(ru));
  }

  // ---------- Matnlar ----------
  const fmt = (n) => Number(n || 0).toLocaleString("ru-RU").replace(/ /g, " ");

  // ---------- Ruscha lug'at ----------
  const RU = {
    Kvartira: "Квартира", Hovli: "Дом", Dacha: "Дача", Yer: "Участок", Noturar: "Коммерческое помещение",
    "Xo'jakent": "Ходжикент", Humson: "Хумсан", Chorvoq: "Чарвак", Beshtut: "Бештут", Qoronqul: "Каранкуль",
    "G'azalkent": "Газалкент", Yusufxona: "Юсуфхона", Sijjak: "Сиджак",
    Gaz: "Газ", Svet: "Свет", Suv: "Вода", Kanalizatsiya: "Канализация", Mebel: "Мебель", Parking: "Парковка", Lift: "Лифт",
    "Qo'riqlash": "Охрана", "Bolalar maydonchasi": "Детская площадка", Manzara: "Красивый вид", "Ochiq basseyn": "Открытый бассейн",
    "Yopiq basseyn": "Крытый бассейн", "Sauna: Turk": "Сауна: хаммам", "Sauna: Fin": "Сауна: финская", "Mangal / Barbeku": "Мангал / барбекю",
    PlayStation: "PlayStation", WiFi: "Wi-Fi", Bilyard: "Бильярд", "Stol tennisi": "Настольный теннис", Karaoke: "Караоке",
    "Futbol uchun maydon": "Футбольное поле", "Mini golf": "Мини-гольф",
    "Ko'mir kotel": "Угольный котёл", "Teplovoy nasos": "Тепловой насос", "Moyli kotel": "Жидкотопливный котёл",
    "Karobka holatda": "Коробка (без ремонта)", "O'rta remont": "Средний ремонт", "Yevro remont": "Евроремонт",
    Maktab: "Школа", "Bog'cha": "Детский сад", Magazin: "Магазин", Kafe: "Кафе", Restoran: "Ресторан", Dorixona: "Аптека",
    "Aylanma yo'l": "Кольцевая дорога",
  };
  const ru = (x) => RU[x] || x;
  const plural = (n, one, few, many) => {
    const a = Math.abs(Number(n)) % 100, b = a % 10;
    if (!Number.isInteger(Number(n))) return few;
    if (a > 10 && a < 20) return many;
    if (b === 1) return one;
    if (b >= 2 && b <= 4) return few;
    return many;
  };
  const sotkiRu = (n) => `${n} ${plural(n, "сотка", "сотки", "соток")}`;

  // Sarlavha ruscha — OLX'da qidiruv ko'pincha ruscha
  function buildTitle(e) {
    const tk = turiKey(e.turi);
    const parts = [];
    if (tk === "kvartira") parts.push(e.xonalar ? `${e.xonalar}-комнатная квартира` : "Квартира");
    else parts.push(ru(e.turi) || "Недвижимость");
    if (tk !== "kvartira") {
      if (e.yotoqxona) parts[0] += ` ${e.yotoqxona} ${plural(e.yotoqxona, "спальня", "спальни", "спален")}`;
      else if (e.xonalar) parts[0] += ` ${e.xonalar} ${plural(e.xonalar, "комната", "комнаты", "комнат")}`;
    }
    if (e.maydon) parts.push(e.maydon_birlik === "sotix" ? sotkiRu(e.maydon) : `${e.maydon} м²`);
    let s = parts.join(", ");
    if (e.hudud) s += " — " + ru(e.hudud);
    if (s.length < 16) s = "Продаётся " + s;
    if (s.length < 16) s += " | Uy Taklif";
    return s.slice(0, 70);
  }

  // OLX emojilarni to'g'ri ko'rsatmaydi — tavsif oddiy matnda
  const BASE = ["Gaz", "Svet", "Suv", "Kanalizatsiya"];
  const noEmoji = (t) => String(t || "").replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{25A0}-\u{25FF}]/gu, "").replace(/[ \t]{2,}/g, " ").trim();
  const poolTxt = (e, t) => t + (t === "Ochiq basseyn" && e.basseyn_ochiq ? ` (${e.basseyn_ochiq})` : "") +
    (t === "Yopiq basseyn" && e.basseyn_yopiq ? ` (${e.basseyn_yopiq})` : "");

  function buildDesc(e) {
    const L = [];
    if (e.tavsif) L.push(noEmoji(e.tavsif), "");
    const row = (k, v) => v && L.push(`${k}: ${v}`);
    row("Hudud", e.hudud);
    row("Manzil", e.manzil);
    row("Mo'ljal", e.moljal);
    row("Xonalar", e.xonalar);
    row("Yotoqxonalar", e.yotoqxona);
    row("Mehmonxona", e.mehmonxona);
    row("Sanuzellar", e.sanuzel);
    row("Maydoni", e.maydon && `${e.maydon} ${e.maydon_birlik === "sotix" ? "sotix" : "m²"}`);
    row("Yashash maydoni", e.umumiy_maydon && `${e.umumiy_maydon} m²`);
    row("Eni x uzunasi", e.eni && e.uzunasi && `${e.eni} x ${e.uzunasi} m`);
    row("Qavat", e.qavat && (e.qavatlar_soni ? `${e.qavat}/${e.qavatlar_soni}` : e.qavat));
    if (!e.qavat) row("Qavatlar soni", e.qavatlar_soni);
    row("Remonti", e.remont);
    if (e.isitish?.length) row("Isitish", e.isitish.join(", "));
    const sh = e.sharoitlar || [];
    const kom = sh.filter((t) => BASE.includes(t));
    const rest = sh.filter((t) => !BASE.includes(t));
    if (kom.length) L.push("", "Kommunikatsiya: " + kom.join(", "));
    if (rest.length) L.push("", "Sharoitlari:", ...rest.map((t) => "- " + poolTxt(e, t)));
    if (e.atrofida?.length) L.push("", "Atrofida: " + e.atrofida.join(", "));
    if (e.nomi) L.unshift(e.nomi, "");
    L.push("", "Tel: " + (e.telefon || ""));
    L.push("", "— — —", "", ...buildDescRu(e));
    L.push("", "Uy Taklif — ko'chmas mulk savdosi / продажа недвижимости. Telegram: @uytaklif_bot");
    let s = L.join("\n").trim();
    while (s.length < 40) s += "\nBatafsil ma'lumot uchun qo'ng'iroq qiling.";
    return s.slice(0, 9000);
  }

  function buildDescRu(e) {
    const L = ["ПРОДАЁТСЯ: " + (ru(e.turi) || "").toUpperCase()];
    const row = (k, v) => v && L.push(`${k}: ${v}`);
    row("Район", e.hudud && ru(e.hudud) + ", Бостанлыкский район");
    row("Адрес", e.manzil);
    row("Ориентир", e.moljal);
    row("Комнат", e.xonalar);
    row("Спальни", e.yotoqxona);
    row("Гостиная", e.mehmonxona);
    row("Санузлы", e.sanuzel);
    row("Площадь участка", e.maydon && (e.maydon_birlik === "sotix" ? sotkiRu(e.maydon) : `${e.maydon} м²`));
    row("Жилая площадь", e.umumiy_maydon && `${e.umumiy_maydon} м²`);
    row("Размер участка", e.eni && e.uzunasi && `${e.eni} x ${e.uzunasi} м`);
    row("Этаж", e.qavat && (e.qavatlar_soni ? `${e.qavat}/${e.qavatlar_soni}` : e.qavat));
    if (!e.qavat) row("Этажность", e.qavatlar_soni);
    row("Ремонт", e.remont && ru(e.remont));
    if (e.isitish?.length) row("Отопление", e.isitish.map(ru).join(", "));
    const sh = e.sharoitlar || [];
    const kom = sh.filter((t) => BASE.includes(t));
    const rest = sh.filter((t) => !BASE.includes(t));
    if (kom.length) L.push("", "Коммуникации: " + kom.map(ru).join(", "));
    if (rest.length) L.push("", "Удобства:", ...rest.map((t) => "- " + ru(t) +
      (t === "Ochiq basseyn" && e.basseyn_ochiq ? ` (${e.basseyn_ochiq})` : "") + (t === "Yopiq basseyn" && e.basseyn_yopiq ? ` (${e.basseyn_yopiq})` : "")));
    if (e.atrofida?.length) L.push("", "Рядом: " + e.atrofida.map(ru).join(", "));
    L.push("", "Тел: " + (e.telefon || ""));
    return L;
  }

  // OLX ochiladigan ro'yxatidan tanlash (focus bilan ochiladi)
  async function pickDrop(label, val) {
    const d = $$('main [data-testid=dropdown]').find((x) => x.querySelector("label")?.textContent.trim() === label);
    if (!d || !val) return false;
    const inp = d.querySelector("input");
    if (inp.value === val) return true;
    document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    inp.blur(); await sleep(200); inp.focus();
    let o = null;
    for (let i = 0; i < 8 && !o; i++) {
      await sleep(250);
      o = $$("[role=option]").filter((x) => x.getClientRects().length).find((x) => x.textContent.trim() === val);
    }
    if (!o) return false;
    for (const ev of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"])
      o.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window }));
    await sleep(400); inp.blur();
    return inp.value === val;
  }

  // ---------- Rasmlar ----------
  async function uploadPhotos(urls, log) {
    const input = $('[data-testid=attach-photos-input]');
    if (!input || !urls?.length) return 0;
    const files = [];
    for (const [i, u] of urls.slice(0, MAX_PHOTOS).entries()) {
      try {
        const r = await fetch(u);
        const b = await r.blob();
        const ext = (b.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
        files.push(new File([b], `uytaklif_${i + 1}.${ext}`, { type: b.type || "image/jpeg" }));
        log(`📷 Rasm ${i + 1}/${Math.min(urls.length, MAX_PHOTOS)} yuklandi`);
      } catch (err) { log(`⚠️ Rasm ${i + 1} yuklanmadi`); }
    }
    if (!files.length) return 0;
    const dt = new DataTransfer();
    files.forEach((f) => dt.items.add(f));
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return files.length;
  }

  // ---------- Valyuta ----------
  async function setCurrency(v) {
    const want = String(v || "USD").toUpperCase() === "UZS" ? "сум" : "у.е.";
    const inp = $('[data-cy=price-field] [data-testid=dropdown] input');
    if (!inp) return false;
    if (inp.value === want) return true;
    for (let k = 0; k < 3; k++) {
      inp.blur(); await sleep(150);
      inp.focus();
      let opt = null;
      for (let i = 0; i < 8 && !opt; i++) {
        await sleep(250);
        opt = $$('[role=radio]').find((r) => r.textContent.trim() === want);
      }
      if (opt) { opt.click(); await sleep(400); inp.blur(); if (inp.value === want) return true; }
    }
    return false;
  }

  // ---------- Asosiy to'ldirish ----------
  async function fill(e, log) {
    const t = TURI[turiKey(e.turi)];
    if (!t) { log("❌ Turi noma'lum: " + e.turi); return; }

    log(`📂 Kategoriya: Недвижимость → ${t.ru} → Продажа`);
    const catOk = await setCategory(t.ru);
    log(catOk ? "✅ Kategoriya tanlandi" : "⚠️ Kategoriyani o'zing tanla: Недвижимость → " + t.ru + " → Продажа, keyin yana \"To'ldirish\"ni bos");
    if (!catOk) return;
    await sleep(800);

    setVal($('[data-testid=posting-title]'), buildTitle(e)) && log("✅ Sarlavha");
    setVal($('[data-testid=posting-description-text-area]'), buildDesc(e)) && log("✅ Tavsif");

    if (e.narx) {
      setVal($('[data-testid=price-input]'), e.narx) && log("✅ Narx: " + fmt(e.narx));
      log((await setCurrency(e.valyuta)) ? "✅ Valyuta" : "⚠️ Valyutani o'zing tanla (у.е. / сум)");
    } else {
      const neg = $$('[data-testid=parameters-field-widget] input[type=checkbox]')[0];
      if (neg && !neg.checked) neg.click();
      log("ℹ️ Narx yo'q → «Договорная»");
    }

    clickChip("private_business_business") && log("✅ Bizness");

    const rooms = e.xonalar || (Number(e.yotoqxona || 0) + Number(e.mehmonxona || 0)) || "";
    setVal(byName("number_of_rooms"), rooms) && log("✅ Xonalar");
    const m2 = e.maydon_birlik === "sotix" ? "" : e.maydon;
    setVal(byName("total_area"), m2 || e.umumiy_maydon) && log("✅ Umumiy maydon");
    setVal(byName("total_living_area"), e.umumiy_maydon) && log("✅ Yashash maydoni");
    setVal(byName("floor"), e.qavat);
    setVal(byName("total_floors"), e.qavatlar_soni) && log("✅ Qavatlar");
    if (e.maydon_birlik === "sotix") {
      (setVal(byName("plot"), e.maydon) || setVal(byName("land_area"), e.maydon)) && log("✅ Uchastka maydoni");
    }

    const rk = String(e.remont || "").toLowerCase().replace(/[^a-z]/g, "");
    const rem = Object.entries(REMONT).find(([k]) => rk.includes(k));
    if (rem) {
      const g = byName("house_repairs") || byName("repairs") || byName("apartment_repairs");
      if (g) { const name = g.getAttribute("name").replace("parameters.", ""); tick(name, [rem[1][0]]) && log("✅ Remont"); }
    }

    const sh = (e.sharoitlar || []).join(" ");
    const shLabels = SHAROIT.filter(([re]) => re.test(sh)).map(([, l]) => l);
    for (const g of ["more_house", "more", "apartment_more"]) if (byName(g)) { tick(g, shLabels.filter((l) => l !== "Стоянка")) && log("✅ Sharoitlar"); break; }

    const at = (e.atrofida || []).join(" ") + " " + sh;
    const atLabels = ATROF.filter(([re]) => re.test(at)).map(([, l]) => l);
    if (/bolalar/i.test(sh)) atLabels.push("Детская площадка");
    if (/parking/i.test(sh)) atLabels.push("Стоянка");
    tick("near_is", atLabels) && log("✅ Atrofida");
    // Majburiy va qo'shimcha maydonlar
    const has = (re) => (e.sharoitlar || []).some((t) => re.test(t));
    const tk = turiKey(e.turi);
    if (tk === "dacha" || tk === "hovli") (await pickDrop("Тип дома", tk === "dacha" ? "Дача" : "Дом")) && log("✅ Uy turi");
    (await pickDrop("Электричество", has(/^svet/i) ? "Есть" : "Нет")) && log("✅ Elektr");
    (await pickDrop("Газ", has(/^gaz/i) ? "Магистральный" : "Нет")) && log("✅ Gaz");
    if (e.sanuzel) (await pickDrop("Санузел", Number(e.sanuzel) >= 2 ? "2 санузла и более" : "Раздельный")) && log("✅ Sanuzel");
    if (has(/^suv/i)) tick("water", ["В доме"]) && log("✅ Suv");
    const HEAT = { "Gaz": "На газе", "Svet": "Электрическое", "Teplovoy nasos": "Электрическое", "Ko'mir kotel": "На твердом топливе", "Moyli kotel": "На жидком топливе" };
    const heat = [...new Set((e.isitish || []).map((t) => HEAT[t]).filter(Boolean))];
    if (heat.length > 1) heat.push("Смешанное");
    if (heat.length) tick("heating", heat) && log("✅ Isitish: " + heat.join(", "));
    const mebel = has(/mebel/i);
    const fb = $(`[data-testid^="parameters.furnished"][data-testid*="_${mebel ? "yes" : "no"}"]`);
    if (fb && !/_active$/.test(fb.getAttribute("data-testid"))) fb.click();
    fb && log(mebel ? "✅ Mebel: bor" : "✅ Mebel: yo'q");

    const com = $('[data-testid^="parameters.comission_no"]');
    if (com && !/_active$/.test(com.getAttribute("data-testid"))) com.click();

    const ph = $('[data-testid=phone] input') || $('input[name=phone]');
    if (ph && e.telefon && ph.value.replace(/\D/g, "").length < 12) {
      ph.focus(); setVal(ph, e.telefon); await sleep(300); ph.blur();
      log("✅ Telefon");
    }

    const ta = byName("total_area");
    if (ta && !ta.value && e.maydon_birlik === "sotix" && e.maydon) {
      setVal(ta, Number(e.maydon) * 100);
      log(`ℹ️ «Общая площадь» = ${Number(e.maydon) * 100} m² (${e.maydon} sotix). Uy maydoni boshqacha bo'lsa o'zgartir`);
    } else if (ta && !ta.value) log("⚠️ «Общая площадь» bo'sh — maydonni (m²) o'zing yoz");

    tick("location", ["В предгорьях"]) && log("✅ Joylashuv turi: В предгорьях");

    const loc = $('[data-testid=autosuggest-location-search-input]');
    if (loc && loc.value === HUDUD_OLX(e.hudud)) log("✅ Shahar: " + loc.value);
    else if (loc) {
      const city = HUDUD_OLX(e.hudud);
      loc.focus();
      setVal(loc, "");
      setVal(loc, city);
      let opt = null;
      for (let i = 0; i < 15 && !opt; i++) {
        await sleep(300);
        opt = $$('[data-testid=location-list-item]').find((o) => o.textContent.includes(city) && o.textContent.includes("Ташкентская"));
      }
      if (opt) { opt.click(); log("✅ Shahar: " + city); }
      else log("⚠️ Shaharni o'zing tanla: " + city);
    }

    log("⏳ Rasmlar yuklanmoqda…");
    const n = await uploadPhotos(e.rasmlar, log);
    log(n ? `✅ ${n} ta rasm qo'shildi` : "⚠️ Rasm qo'shilmadi");

    log("🟢 TAYYOR. Hammasini tekshir va «Опубликовать»ni O'ZING bos.");
    log("Joylangandan keyin OLX havolasini botdagi e'longa qo'yib qo'y.");
  }


  // ---------- Panel ----------
  function panel() {
    const w = document.createElement("div");
    w.id = "uytaklif-olx";
    w.innerHTML = `
      <style>
        #uytaklif-olx{position:fixed;right:16px;bottom:16px;z-index:2147483647;width:340px;font:13px/1.4 system-ui,sans-serif;color:#e8f1fa}
        #uytaklif-olx .box{background:#081522;border:1px solid #26394C;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);overflow:hidden}
        #uytaklif-olx .hd{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#101E2D;cursor:pointer}
        #uytaklif-olx .hd b{flex:1} #uytaklif-olx .hd b span{color:#079EFF}
        #uytaklif-olx .bd{padding:10px 12px;max-height:60vh;overflow:auto}
        #uytaklif-olx .it{display:flex;gap:8px;align-items:center;padding:6px;border:1px solid #26394C;border-radius:10px;margin-bottom:6px;background:#142536}
        #uytaklif-olx .it img{width:48px;height:48px;object-fit:cover;border-radius:8px;background:#26394C}
        #uytaklif-olx .it div{flex:1;min-width:0} #uytaklif-olx .it small{color:#8aa3ba;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        #uytaklif-olx button{background:#079EFF;color:#fff;border:0;border-radius:8px;padding:6px 10px;font-weight:600;cursor:pointer}
        #uytaklif-olx button:disabled{opacity:.5}
        #uytaklif-olx .log{white-space:pre-wrap;font-size:12px;color:#b9cde0;margin-top:8px;border-top:1px solid #26394C;padding-top:8px}
        #uytaklif-olx.min .bd{display:none}
      </style>
      <div class="box">
        <div class="hd"><b>UY<span>TAKLIF</span> → OLX</b><button data-r>↻</button><span data-t>▾</span></div>
        <div class="bd"><div data-list>Yuklanmoqda…</div><div class="log" data-log></div></div>
      </div>`;
    document.body.appendChild(w);
    const list = $("[data-list]", w), logEl = $("[data-log]", w);
    const log = (m) => { logEl.textContent += m + "\n"; logEl.scrollTop = 1e9; };
    $(".hd", w).addEventListener("click", (ev) => { if (!ev.target.closest("[data-r]")) w.classList.toggle("min"); });
    $("[data-r]", w).addEventListener("click", load);

    async function load() {
      list.textContent = "Yuklanmoqda…";
      try {
        const j = await (await fetch(API)).json();
        // Faqat OLX belgilangan e'lonlar
        const items = (j.items || []).filter((e) => e.platformalar == null || e.platformalar.includes("OLX"));
        if (!items.length) { list.textContent = "OLX uchun belgilangan faol e'lon yo'q. Botda e'lon joylab, «Qayerga joylansin»da OLX'ni belgila."; return; }
        list.innerHTML = "";
        for (const e of items) {
          const d = document.createElement("div");
          d.className = "it";
          const price = e.narx ? `${e.valyuta === "UZS" ? "" : "$ "}${fmt(e.narx)}${e.valyuta === "UZS" ? " so'm" : ""}` : "Kelishilgan";
          d.innerHTML = `<img alt=""><div><b></b><small></small></div><button>To'ldirish</button>`;
          if (e.rasmlar?.[0]) $("img", d).src = e.rasmlar[0];
          $("b", d).textContent = (e.nomi ? e.nomi + " · " : "") + (TURI[turiKey(e.turi)]?.uz || e.turi) + " · " + price;
          $("small", d).textContent = [e.hudud, e.manzil].filter(Boolean).join(", ");
          $("button", d).addEventListener("click", async (ev) => {
            const b = ev.currentTarget;
            if (!location.pathname.startsWith("/adding")) { log("ℹ️ Avval «Подать объявление» sahifasini och"); return; }
            b.disabled = true; logEl.textContent = "";
            try { await fill(e, log); } catch (err) { log("❌ Xato: " + err.message); }
            b.disabled = false;
          });
          list.appendChild(d);
        }
      } catch (err) { list.textContent = "API bilan aloqa yo'q: " + err.message; }
    }
    load();
  }

  const start = () => { if (!$("#uytaklif-olx")) panel(); };
  if (document.body) start(); else addEventListener("DOMContentLoaded", start);
})();
