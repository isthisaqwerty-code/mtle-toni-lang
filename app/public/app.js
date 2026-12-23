/* MTLI tutor app: student tutor chat, checks with spaced review, teacher class view. No build step. */
(function () {
  "use strict";

  const I18N = window.MTLI_I18N;
  const SUBJECTS = window.MTLI_SUBJECTS;
  const STORE_KEY = "mtli:v1";
  const INTERVALS = [1, 2, 4, 7, 15, 30]; // days until next review for Leitner box 0..5
  const MAX_MSGS = 60;

  // ---------------- state ----------------

  function freshState() {
    return { lang: guessLang(), profile: null, topics: {} };
  }

  function guessLang() {
    const l = (navigator.language || "ru").slice(0, 2).toLowerCase();
    return l === "uz" || l === "en" ? l : "ru";
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (s && typeof s === "object" && s.topics) return s;
    } catch (e) { /* ignore broken storage */ }
    return freshState();
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) { /* storage full or blocked */ }
  }

  function lang() {
    return state.profile ? state.profile.lang : state.lang;
  }

  function t(key, vars) {
    let s = (I18N[lang()] && I18N[lang()][key]) || I18N.ru[key] || key;
    if (vars) for (const k in vars) s = s.split("{" + k + "}").join(String(vars[k]));
    return s;
  }

  function uid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
  }

  // ---------------- icons (24px stroke icons drawn for MTLI) ----------------

  const ICONS = {
    home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    users: "M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35M15.5 4.2a3.5 3.5 0 0 1 0 6.6",
    sliders: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4",
    math: "M5 5h14M5 19h14M7 5l6 7-6 7",
    physics: "M13 2 4 14h7l-1 8 9-12h-7z",
    chemistry: "M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7 15h10",
    biology: "M5 19c0-8 5-14 15-15-1 10-7 15-15 15zM5 19l7-7",
    english: "M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.6A8 8 0 1 1 21 12zM8.5 12h.01M12 12h.01M15.5 12h.01",
    informatics: "M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14",
    history: "M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2 10l10-6 10 6z",
    exam: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01",
    other: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z",
    compass: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
    bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z",
    help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01",
    layers: "M12 3 2 8l10 5 10-5zM2 13l10 5 10-5",
    pencil: "M15 4l5 5L9 20H4v-5zM13 6l5 5",
    check: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l2.7 2.7L16 10",
    book: "M3 5.5A1.5 1.5 0 0 1 4.5 4H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H3zM21 5.5A1.5 1.5 0 0 0 19.5 4H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z",
    volume: "M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13",
    stop: "M7 7h10v10H7z",
    flag: "M5 21V4M5 4h11l-2 4 2 4H5",
    send: "M12 19V5M5 12l7-7 7 7",
    back: "M19 12H5M11 18l-6-6 6-6",
    close: "M6 6l12 12M18 6 6 18",
    repeat: "M17 2l3 3-3 3M3 11V9a4 4 0 0 1 4-4h13M7 22l-3-3 3-3M21 13v2a4 4 0 0 1-4 4H4",
    pin: "M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
    ok: "M5 12.5l4.5 4.5L19 7.5",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
    share: "M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6",
    copy: "M9 9h11v11H9zM5 15H4V4h11v1"
  };

  function icon(name) {
    return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (ICONS[name] || ICONS.other) + '"/></svg>';
  }

  function subjIcon(s) {
    return icon(s.id);
  }

  // ---------------- dates & spaced review ----------------

  function today() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function isoDay(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function addDays(n) {
    const d = today();
    d.setDate(d.getDate() + n);
    return isoDay(d);
  }

  function daysUntil(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return Math.round((new Date(y, m - 1, d) - today()) / 86400000);
  }

  function whenText(iso) {
    const n = daysUntil(iso);
    if (n <= 0) return t("when.today");
    if (n === 1) return t("when.tomorrow");
    return t("when.days", { n });
  }

  function applyResult(topic, score, total) {
    const r = total ? score / total : 0;
    let box = topic.box || 0;
    if (r >= 0.99) box = Math.min(5, box + 1);
    else if (r >= 0.6) box = Math.max(1, box);
    else box = 0;
    topic.box = box;
    topic.due = addDays(INTERVALS[box]);
    topic.last = Math.round(r * 100);
    topic.attempts = (topic.attempts || 0) + 1;
    topic.updated = Date.now();
  }

  function isDue(topic) {
    return topic.due && daysUntil(topic.due) <= 0;
  }

  // ---------------- helpers ----------------

  const $view = document.getElementById("view");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function h(html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html.trim();
    return tpl.content;
  }

  function subjectById(id) {
    return SUBJECTS.find((s) => s.id === id) || SUBJECTS[SUBJECTS.length - 1];
  }

  function subjectName(id) {
    return subjectById(id).name[lang()];
  }

  function topicKey(subject, topic) {
    return subject + ":" + topic.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 100);
  }

  function dots(n) {
    let s = '<span class="dots" aria-hidden="true">';
    for (let i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? "on" : "") + '"></i>';
    return s + "</span>";
  }

  let toastTimer;
  function toast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2800);
  }

  // Safe, tiny markdown: escape first, then bold/italic/code, lists and paragraphs.
  function md(text) {
    const inline = (s) =>
      esc(s)
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,!?:;]|$)/g, "$1<em>$2</em>");
    const lines = String(text || "").replace(/\r/g, "").split("\n");
    let out = "";
    let list = null;
    let para = [];
    const flushPara = () => {
      if (para.length) out += "<p>" + para.map(inline).join("<br>") + "</p>";
      para = [];
    };
    const closeList = () => {
      if (list) out += "</" + list + ">";
      list = null;
    };
    for (const raw of lines) {
      const line = raw.trimEnd();
      const ul = line.match(/^\s*[-*•]\s+(.*)$/);
      const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
      const head = line.match(/^\s*#{1,4}\s+(.*)$/);
      if (ul || ol) {
        flushPara();
        const want = ul ? "ul" : "ol";
        if (list !== want) {
          closeList();
          out += "<" + want + ">";
          list = want;
        }
        out += "<li>" + inline((ul || ol)[1]) + "</li>";
      } else if (head) {
        flushPara();
        closeList();
        out += "<p><strong>" + inline(head[1]) + "</strong></p>";
      } else if (!line.trim()) {
        flushPara();
        closeList();
      } else {
        closeList();
        para.push(line);
      }
    }
    flushPara();
    closeList();
    return out;
  }

  // ---------------- API (with demo fallback) ----------------

  const api = {
    health: null,
    offline: false, // no server at all (static preview)
    demo: false, // no AI keys: canned answers

    async check() {
      try {
        const r = await fetch("/api/health", { cache: "no-store" });
        const j = await r.json();
        if (!j || j.ok !== true) throw new Error("bad");
        this.health = j;
        this.offline = false;
      } catch (e) {
        this.health = { ok: false, ai: false, classes: false };
        this.offline = true;
      }
      this.demo = !this.health.ai;
      return this.health;
    },

    async post(path, body) {
      if (this.offline) return DEMO.classApi(path, body);
      try {
        const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = await r.json().catch(() => ({}));
        return r.ok ? { ok: true, data } : { ok: false, error: data.error || "generic" };
      } catch (e) {
        return { ok: false, error: "generic" };
      }
    },

    async chat(payload, onText, signal) {
      if (this.demo) return DEMO.stream(payload, onText, signal);
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal
      });
      if (!r.ok || !r.body) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || "generic");
      }
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let full = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        full += dec.decode(value, { stream: true });
        onText(full);
      }
      full += dec.decode();
      if (!full.trim()) throw new Error("empty");
      onText(full);
      return full;
    },

    async quiz(payload) {
      if (this.demo) return DEMO.quiz(payload.kind);
      const res = await this.post("/api/quiz", payload);
      if (!res.ok || !res.data.questions) throw new Error(res.error || "generic");
      return res.data.questions;
    }
  };

  // ---------------- demo content (used when AI keys are missing) ----------------

  const DEMO = {
    replies: {
      ru: {
        start: "Представь пиццу 🍕, разрезанную на **8 равных кусков**. Ты съел 3 куска.\n\nЭто и есть **дробь**: **3/8**.\n- **Знаменатель** (внизу, 8) = на сколько равных частей разрезали целое.\n- **Числитель** (вверху, 3) = сколько частей взяли.\n\n**Проверь себя:** друг съел 5 кусков той же пиццы. Какой дробью это записать?",
        simpler: "Давай по-другому. В коробке **4 конфеты**, ты отдал другу 1.\n\nКоробку «поделили» на 4 части и взяли 1, значит это **1/4**.\n\nНижнее число отвечает на вопрос «на сколько частей делили?», верхнее: «сколько взяли?».\n\nА если ты отдал 3 конфеты из 4, какая получится дробь?",
        deeper: "Почему **2/4 = 1/2**? Если разрезать пиццу на 4 куска и взять 2, это ровно половина. Числитель и знаменатель можно делить на одно число, и дробь не изменится: 2/4 = (2÷2)/(4÷2) = 1/2.\n\n**Частая ошибка:** 1/2 + 1/3 = 2/5. Так нельзя, ведь части разного размера! Сначала делаем части одинаковыми: 1/2 = 3/6, 1/3 = 2/6, и 3/6 + 2/6 = **5/6**.\n\nПопробуй: чему равно 1/4 + 1/2?",
        hint: "Подсказка: посмотри, на сколько частей разрезана пицца. Это число пишется **внизу** дроби. А сколько кусков взял друг?",
        hint2: "Сделаем первый шаг вместе: пиццу разрезали на **8** частей, значит внизу будет 8: **?/8**.\n\nОсталось одно: сколько кусков съел друг? Это число и встанет наверх.",
        solve: "Решение по шагам:\n1. На сколько частей разрезали пиццу? На **8**. Это знаменатель (внизу).\n2. Сколько кусков съел друг? **5**. Это числитель (вверху).\n3. Записываем: **5/8**.\n\nТеперь сам: торт разрезали на 12 кусков, гости съели 7. Какая это дробь?",
        example: "Пример: в классе **30 учеников**, 2/5 из них ходят на футбол. Сколько это человек?\n1. Делим 30 на 5 равных групп: 30 ÷ 5 = 6.\n2. Берём 2 такие группы: 6 × 2 = 12.\n\nОтвет: **12 учеников**.\n\nТвоя очередь: в автобусе 40 мест, занято 3/4. Сколько мест занято?",
        chat: "Давай проверим вместе. Пиццу разрезали на **8** частей, это знаменатель. Друг взял **5** частей, это числитель.\n\nПолучается **5/8**. Совпадает с твоим ответом? Объясни своими словами, почему 8 внизу, а не вверху."
      },
      uz: {
        start: "Tasavvur qil: pitsa 🍕 **8 ta teng bo'lakka** bo'lingan. Sen 3 bo'lagini yeding.\n\nBu **kasr**: **3/8**.\n- **Maxraj** (pastda, 8) = butun nechta teng qismga bo'lingan.\n- **Surat** (tepada, 3) = nechta qism olingan.\n\n**O'zingni tekshir:** do'sting o'sha pitsaning 5 bo'lagini yedi. Buni qanday kasr bilan yozamiz?",
        simpler: "Boshqacha qilib ko'ramiz. Qutida **4 ta konfet** bor, sen do'stingga 1 tasini berding.\n\nQuti 4 qismga bo'lingan, 1 tasi olingan, demak bu **1/4**.\n\nPastdagi son «nechta qismga bo'lindi?», tepadagisi «nechtasi olindi?» degan savolga javob beradi.\n\nAgar 4 tadan 3 tasini bersang, qanday kasr bo'ladi?",
        deeper: "Nega **2/4 = 1/2**? Pitsani 4 bo'lakka bo'lib, 2 tasini olsang, aynan yarmini olasan. Surat va maxrajni bir xil songa bo'lsa, kasr o'zgarmaydi: 2/4 = (2÷2)/(4÷2) = 1/2.\n\n**Ko'p uchraydigan xato:** 1/2 + 1/3 = 2/5. Bunday qilib bo'lmaydi, qismlar har xil kattalikda! Avval qismlarni bir xil qilamiz: 1/2 = 3/6, 1/3 = 2/6, va 3/6 + 2/6 = **5/6**.\n\nSinab ko'r: 1/4 + 1/2 nechaga teng?",
        hint: "Yordam: pitsa nechta bo'lakka bo'linganiga qara. Bu son kasrning **pastiga** yoziladi. Do'sting nechta bo'lak oldi?",
        hint2: "Birinchi qadamni birga qilamiz: pitsa **8** bo'lakka bo'lingan, demak pastda 8 bo'ladi: **?/8**.\n\nFaqat bittasi qoldi: do'sting nechta bo'lak yedi? Shu son tepaga yoziladi.",
        solve: "Bosqichma-bosqich yechim:\n1. Pitsa nechta bo'lakka bo'lingan? **8** ta. Bu maxraj (pastda).\n2. Do'sting nechta bo'lak yedi? **5** ta. Bu surat (tepada).\n3. Yozamiz: **5/8**.\n\nEndi o'zing: tort 12 bo'lakka bo'lindi, mehmonlar 7 tasini yedi. Bu qanday kasr?",
        example: "Misol: sinfda **30 ta o'quvchi** bor, ularning 2/5 qismi futbolga qatnaydi. Bu necha kishi?\n1. 30 ni 5 ta teng guruhga bo'lamiz: 30 ÷ 5 = 6.\n2. Shunday 2 guruhni olamiz: 6 × 2 = 12.\n\nJavob: **12 ta o'quvchi**.\n\nEndi sen: avtobusda 40 o'rin bor, 3/4 qismi band. Nechta o'rin band?",
        chat: "Keling, birga tekshiramiz. Pitsa **8** qismga bo'lingan, bu maxraj. Do'sting **5** qism oldi, bu surat.\n\nDemak **5/8**. Javobing shunga mosmi? O'z so'zlaring bilan tushuntir: nega 8 pastda, tepada emas?"
      },
      en: {
        start: "Picture a pizza 🍕 cut into **8 equal slices**. You ate 3 slices.\n\nThat's a **fraction**: **3/8**.\n- **Denominator** (bottom, 8) = how many equal parts the whole was cut into.\n- **Numerator** (top, 3) = how many parts you took.\n\n**Check yourself:** your friend ate 5 slices of the same pizza. How do we write that as a fraction?",
        simpler: "Let's try another way. A box has **4 sweets** and you give 1 to a friend.\n\nThe box was split into 4 parts and 1 was taken, so that's **1/4**.\n\nThe bottom number answers \"how many parts?\", the top one \"how many taken?\".\n\nWhat if you gave away 3 sweets out of 4?",
        deeper: "Why is **2/4 = 1/2**? Cut a pizza into 4 and take 2: that's exactly half. You can divide the top and bottom by the same number and the fraction stays the same: 2/4 = (2÷2)/(4÷2) = 1/2.\n\n**Common mistake:** 1/2 + 1/3 = 2/5. That's wrong, because the parts are different sizes! First make the parts equal: 1/2 = 3/6, 1/3 = 2/6, and 3/6 + 2/6 = **5/6**.\n\nTry it: what is 1/4 + 1/2?",
        hint: "Hint: look at how many slices the pizza was cut into. That number goes on the **bottom**. And how many slices did your friend take?",
        hint2: "Let's do the first step together: the pizza was cut into **8** slices, so the bottom is 8: **?/8**.\n\nOne thing left: how many slices did your friend eat? That number goes on top.",
        solve: "Step-by-step solution:\n1. How many slices was the pizza cut into? **8**. That's the denominator (bottom).\n2. How many did your friend eat? **5**. That's the numerator (top).\n3. Write it: **5/8**.\n\nYour turn: a cake is cut into 12 pieces and guests ate 7. Which fraction is that?",
        example: "Example: a class has **30 students** and 2/5 of them play football. How many is that?\n1. Split 30 into 5 equal groups: 30 ÷ 5 = 6.\n2. Take 2 groups: 6 × 2 = 12.\n\nAnswer: **12 students**.\n\nYour turn: a bus has 40 seats and 3/4 are taken. How many seats are taken?",
        chat: "Let's check together. The pizza was cut into **8** parts: that's the denominator. Your friend took **5** parts: that's the numerator.\n\nSo it's **5/8**. Does that match your answer? Explain in your own words why 8 goes on the bottom."
      }
    },

    quizzes: {
      ru: [
        { q: "Пиццу разрезали на 6 равных кусков, ты взял 2. Какая это дробь?", options: ["2/6", "6/2", "2/8", "4/6"], correct: 0, why: "Внизу пишем, на сколько частей разрезали (6), вверху, сколько взяли (2)." },
        { q: "Какая дробь равна 1/2?", options: ["2/3", "3/6", "1/4", "2/2"], correct: 1, why: "3/6: делим 3 и 6 на 3 и получаем 1/2. Ровно половина." },
        { q: "Сколько будет 1/3 + 1/3?", options: ["2/6", "1/6", "2/3", "1/9"], correct: 2, why: "Части одинаковые (трети), поэтому складываем только числители: 1 + 1 = 2. Получаем 2/3, а не 2/6." }
      ],
      uz: [
        { q: "Pitsa 6 ta teng bo'lakka bo'lindi, sen 2 tasini olding. Bu qanday kasr?", options: ["2/6", "6/2", "2/8", "4/6"], correct: 0, why: "Pastga nechta qismga bo'linganini (6), tepaga nechtasi olinganini (2) yozamiz." },
        { q: "Qaysi kasr 1/2 ga teng?", options: ["2/3", "3/6", "1/4", "2/2"], correct: 1, why: "3/6: 3 va 6 ni 3 ga bo'lsak, 1/2 chiqadi. Aynan yarmi." },
        { q: "1/3 + 1/3 nechaga teng?", options: ["2/6", "1/6", "2/3", "1/9"], correct: 2, why: "Qismlar bir xil (uchdan bir), shuning uchun faqat suratlarni qo'shamiz: 1 + 1 = 2. Javob 2/3, 2/6 emas." }
      ],
      en: [
        { q: "A pizza is cut into 6 equal slices and you take 2. Which fraction is that?", options: ["2/6", "6/2", "2/8", "4/6"], correct: 0, why: "The bottom is how many parts (6), the top is how many you took (2)." },
        { q: "Which fraction equals 1/2?", options: ["2/3", "3/6", "1/4", "2/2"], correct: 1, why: "3/6: divide 3 and 6 by 3 and you get 1/2. Exactly half." },
        { q: "What is 1/3 + 1/3?", options: ["2/6", "1/6", "2/3", "1/9"], correct: 2, why: "The parts are the same size (thirds), so add only the tops: 1 + 1 = 2. It's 2/3, not 2/6." }
      ]
    },

    gaps: {
      ru: [
        { skill: "Порядок действий", q: "Сколько будет 2 + 3 × 4?", options: ["20", "14", "24", "9"], correct: 1, why: "Сначала умножение: 3 × 4 = 12, потом 2 + 12 = 14." },
        { skill: "Отрицательные числа", q: "Сколько будет −5 + 8?", options: ["−13", "3", "13", "−3"], correct: 1, why: "От −5 идём на 8 шагов вправо по числовой прямой и приходим в 3." },
        { skill: "Дроби", q: "Какая дробь больше?", options: ["1/3", "1/5", "1/8", "Они равны"], correct: 0, why: "Чем на меньшее число частей делим, тем больше каждая часть." },
        { skill: "Проценты", q: "Сколько будет 10% от 250?", options: ["2,5", "25", "10", "250"], correct: 1, why: "10% = одна десятая: 250 ÷ 10 = 25." },
        { skill: "Простые уравнения", q: "Реши: x + 7 = 12", options: ["x = 19", "x = 5", "x = 7", "x = −5"], correct: 1, why: "Убираем 7 с обеих сторон: x = 12 − 7 = 5." }
      ],
      uz: [
        { skill: "Amallar tartibi", q: "2 + 3 × 4 nechaga teng?", options: ["20", "14", "24", "9"], correct: 1, why: "Avval ko'paytirish: 3 × 4 = 12, keyin 2 + 12 = 14." },
        { skill: "Manfiy sonlar", q: "−5 + 8 nechaga teng?", options: ["−13", "3", "13", "−3"], correct: 1, why: "−5 dan son o'qida 8 qadam o'ngga yurib, 3 ga kelamiz." },
        { skill: "Kasrlar", q: "Qaysi kasr katta?", options: ["1/3", "1/5", "1/8", "Teng"], correct: 0, why: "Qancha kam qismga bo'lsak, har bir qism shuncha katta bo'ladi." },
        { skill: "Foizlar", q: "250 ning 10% i nechaga teng?", options: ["2,5", "25", "10", "250"], correct: 1, why: "10% = o'ndan bir: 250 ÷ 10 = 25." },
        { skill: "Oddiy tenglamalar", q: "Yech: x + 7 = 12", options: ["x = 19", "x = 5", "x = 7", "x = −5"], correct: 1, why: "Ikkala tomondan 7 ni ayiramiz: x = 12 − 7 = 5." }
      ],
      en: [
        { skill: "Order of operations", q: "What is 2 + 3 × 4?", options: ["20", "14", "24", "9"], correct: 1, why: "Multiply first: 3 × 4 = 12, then 2 + 12 = 14." },
        { skill: "Negative numbers", q: "What is −5 + 8?", options: ["−13", "3", "13", "−3"], correct: 1, why: "From −5 move 8 steps right on the number line and you reach 3." },
        { skill: "Fractions", q: "Which fraction is bigger?", options: ["1/3", "1/5", "1/8", "They're equal"], correct: 0, why: "The fewer parts you split into, the bigger each part is." },
        { skill: "Percentages", q: "What is 10% of 250?", options: ["2.5", "25", "10", "250"], correct: 1, why: "10% is one tenth: 250 ÷ 10 = 25." },
        { skill: "Simple equations", q: "Solve: x + 7 = 12", options: ["x = 19", "x = 5", "x = 7", "x = −5"], correct: 1, why: "Take 7 from both sides: x = 12 − 7 = 5." }
      ]
    },

    async stream(payload, onText, signal) {
      const set = this.replies[payload.lang] || this.replies.ru;
      const text = set[payload.mode] || set.chat;
      let out = "";
      const parts = text.match(/\S+\s*/g) || [text];
      for (const p of parts) {
        if (signal && signal.aborted) throw new DOMException("aborted", "AbortError");
        out += p;
        onText(out);
        await new Promise((r) => setTimeout(r, 18));
      }
      return out;
    },

    async quiz(kind) {
      await new Promise((r) => setTimeout(r, 500));
      const set = kind === "gaps" ? this.gaps : this.quizzes;
      return JSON.parse(JSON.stringify(set[lang()] || set.ru));
    },

    // Local stand-in for the class endpoints when there is no server (static preview only).
    classApi(path, body) {
      if (path === "/api/class/create") return { ok: true, data: { code: "K7M2QX", className: body.className } };
      if (path === "/api/class/join") return { ok: true, data: { ok: true, className: "8-Б" } };
      if (path === "/api/progress" || path === "/api/flag") return { ok: true, data: { ok: true } };
      if (path === "/api/class/report") {
        return {
          ok: true,
          data: {
            className: "8-Б (демо)",
            code: body.code,
            students: [
              { name: "Азиз", grade: 8, topics: [{ subject: "math", topic: "Дроби", last: 100 }, { subject: "physics", topic: "Закон Ома", last: 33 }] },
              { name: "Малика", grade: 8, topics: [{ subject: "math", topic: "Дроби", last: 67 }, { subject: "physics", topic: "Закон Ома", last: 67 }] },
              { name: "Тимур", grade: 8, topics: [{ subject: "math", topic: "Дроби", last: 33 }] }
            ],
            topics: [
              { subject: "physics", topic: "Закон Ома", students: 2, avg: 50, struggling: ["Азиз"] },
              { subject: "math", topic: "Дроби", students: 3, avg: 67, struggling: ["Тимур"] }
            ]
          }
        };
      }
      return { ok: false, error: "generic" };
    }
  };

  // ---------------- router ----------------

  let cleanup = null;
  let current = location.hash.startsWith("#/") ? location.hash : "";

  function route() {
    if (cleanup) {
      try { cleanup(); } catch (e) { /* ignore */ }
      cleanup = null;
    }
    if (window.speechSynthesis) speechSynthesis.cancel();
    document.body.classList.remove("in-lesson");
    document.documentElement.lang = lang();

    const parts = (current.replace(/^#\/?/, "") || "").split("/");
    const name = parts[0] || "home";
    const arg = parts.slice(1).join("/");

    let r = name;
    if (!state.profile && name !== "teacher") r = "welcome";

    $view.innerHTML = "";
    if (api.demo && r !== "welcome") $view.appendChild(h('<div class="banner">' + esc(t("demo")) + "</div>"));

    const views = { welcome: viewWelcome, home: viewHome, subject: viewSubject, learn: viewLearn, gaps: viewGaps, progress: viewProgress, teacher: viewTeacher, settings: viewSettings };
    (views[r] || viewHome)(arg ? decodeURIComponent(arg) : "");

    for (const a of document.querySelectorAll("#nav a")) {
      a.setAttribute("aria-current", a.dataset.route === r || ((r === "subject" || r === "gaps") && a.dataset.route === "home") ? "page" : "false");
    }
    document.getElementById("nav").classList.toggle("hidden", r === "welcome");
    paintChrome();
    window.scrollTo(0, 0);
  }

  function paintChrome() {
    for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
    for (const b of document.querySelectorAll(".lang-switch button")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang()));
  }

  // Routes live in `current`; the address bar hash follows when the page is allowed to change it.
  function go(hash) {
    current = hash;
    try {
      if (location.hash !== hash) location.hash = hash;
    } catch (e) { /* sandboxed frame */ }
    route();
  }

  // ---------------- views ----------------

  function viewWelcome() {
    let grade = 8;
    let gradeBtns = "";
    for (let g = 1; g <= 11; g++) gradeBtns += '<button type="button" data-g="' + g + '" aria-pressed="' + (g === grade) + '">' + g + "</button>";
    $view.appendChild(h(`
      <section class="hero">
        ${boardPicture()}
        <h1>${esc(t("welcome.title"))}</h1>
        <p class="lead">${esc(t("welcome.sub"))}</p>
        <ul class="features">
          <li><span class="ico">${icon("english")}</span><span>${esc(t("welcome.f1"))}</span></li>
          <li><span class="ico">${icon("bulb")}</span><span>${esc(t("welcome.f2"))}</span></li>
          <li><span class="ico">${icon("repeat")}</span><span>${esc(t("welcome.f3"))}</span></li>
        </ul>
      </section>
      <form class="card stack" id="wf" novalidate>
        <label class="field"><span>${esc(t("welcome.name"))}</span>
          <input class="input" name="sname" maxlength="40" autocomplete="given-name" placeholder="${esc(t("welcome.namePh"))}" required></label>
        <div class="field"><span style="display:block;font-weight:600;font-size:14px;margin-bottom:6px">${esc(t("welcome.grade"))}</span>
          <div class="seg" id="grades">${gradeBtns}</div></div>
        <label class="field"><span>${esc(t("welcome.code"))}</span>
          <input class="input" name="code" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="${esc(t("welcome.codePh"))}"></label>
        <p class="small" id="werr" style="color:var(--bad);margin:0" role="alert"></p>
        <button class="btn primary block" type="submit">${esc(t("welcome.start"))}</button>
      </form>`));
    const form = $view.querySelector("#wf");
    $view.querySelector("#grades").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-g]");
      if (!b) return;
      grade = Number(b.dataset.g);
      for (const x of $view.querySelectorAll("#grades button")) x.setAttribute("aria-pressed", String(x === b));
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = form.elements.sname.value.trim();
      const code = form.elements.code.value.trim().toUpperCase();
      const err = $view.querySelector("#werr");
      err.textContent = "";
      if (!name) {
        form.elements.sname.focus();
        return;
      }
      const profile = { name: name.slice(0, 40), grade, lang: state.lang, studentId: uid(), classCode: "", className: "" };
      if (code) {
        if (!/^[A-Z0-9]{6}$/.test(code)) {
          err.textContent = t("err.bad_code");
          return;
        }
        const res = await api.post("/api/class/join", { code, studentId: profile.studentId, name: profile.name, grade });
        if (!res.ok) {
          err.textContent = t("err." + res.error) !== "err." + res.error ? t("err." + res.error) : t("err.generic");
          return;
        }
        profile.classCode = code;
        profile.className = res.data.className || "";
        toast(t("joined", { name: profile.className }));
      }
      state.profile = profile;
      save();
      go("#/home");
    });
  }

  // Toni's whiteboard: a pizza cut into 8 slices with 3 taken, the first lesson in the demo.
  function boardPicture() {
    const cx = 118, cy = 112, r = 74;
    let slices = "";
    for (let i = 0; i < 8; i++) {
      const a1 = (i / 8) * Math.PI * 2 - Math.PI / 2, a2 = ((i + 1) / 8) * Math.PI * 2 - Math.PI / 2;
      const x1 = (cx + r * Math.cos(a1)).toFixed(1), y1 = (cy + r * Math.sin(a1)).toFixed(1);
      const x2 = (cx + r * Math.cos(a2)).toFixed(1), y2 = (cy + r * Math.sin(a2)).toFixed(1);
      const on = i < 3;
      slices += `<path d="M${cx} ${cy}L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z" fill="${on ? "#ea580c" : "#fde7c8"}" stroke="#0f2a5c" stroke-width="3"/>`;
      if (on) {
        const am = (a1 + a2) / 2;
        slices += `<circle cx="${(cx + r * 0.6 * Math.cos(am)).toFixed(1)}" cy="${(cy + r * 0.6 * Math.sin(am)).toFixed(1)}" r="6" fill="#fff4e6" opacity=".9"/>`;
      }
    }
    return `<svg class="board" viewBox="0 0 360 224" role="img" aria-label="3/8">
      <rect width="360" height="224" rx="22" fill="#0f2a5c"/>
      <rect x="10" y="10" width="340" height="204" rx="16" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="2"/>
      ${slices}
      <g fill="#ffffff" font-family="Onest, system-ui, sans-serif" font-weight="800">
        <text x="262" y="96" font-size="44" text-anchor="middle">3</text>
        <rect x="226" y="108" width="72" height="5" rx="2.5"/>
        <text x="262" y="160" font-size="44" text-anchor="middle">8</text>
      </g>
      <g font-family="Onest, system-ui, sans-serif" font-size="13" font-weight="600" fill="#bcd0ff">
        <text x="312" y="86">⟵ 3</text>
        <text x="312" y="152">⟵ 8</text>
      </g>
      <circle cx="326" cy="196" r="14" fill="#2563eb"/><text x="326" y="201" font-size="14" font-weight="800" fill="#fff" text-anchor="middle" font-family="Onest, system-ui, sans-serif">T</text>
      <circle cx="337" cy="185" r="5" fill="#ea580c"/>
    </svg>`;
  }

  function topicList() {
    return Object.entries(state.topics).map(([key, v]) => ({ key, ...v }));
  }

  function topicItem(tp, extra) {
    const subj = subjectById(tp.subject);
    return `<a class="item ${extra || ""}" href="#/learn/${encodeURIComponent(tp.key)}">
      <span class="emoji" style="--tint:${subj.tint}">${subjIcon(subj)}</span>
      <span class="body"><span class="title">${esc(tp.topic)}</span>
        <span class="meta">${esc(subj.name[lang()])} · ${dots(tp.box || 0)} ${tp.due ? esc(t("progress.due", { when: whenText(tp.due) })) : esc(t("progress.notChecked"))}</span></span>
      ${extra === "due" ? '<span class="badge">' + esc(t("when.today")) + "</span>" : '<span class="go">›</span>'}
    </a>`;
  }

  function viewHome() {
    const p = state.profile;
    const all = topicList();
    const due = all.filter(isDue).sort((a, b) => a.due.localeCompare(b.due));
    const recent = all.filter((x) => !isDue(x)).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 3);
    let subj = "";
    for (const s of SUBJECTS) {
      subj += `<a class="subject" href="#/subject/${s.id}" style="--tint:${s.tint}"><span class="emoji">${subjIcon(s)}</span><span>${esc(s.name[lang()])}</span></a>`;
    }
    $view.appendChild(h(`
      <h1>${esc(t("home.hi", { name: p.name }))}</h1>
      <p class="lead">${esc(t("home.sub"))}${p.className ? " · " + esc(p.className) : ""}</p>
      <a class="cta" href="#/gaps"><span class="cta-ico">${icon("compass")}</span><span class="body"><b>${esc(t("gaps.cta"))}</b><span>${esc(t("gaps.ctaSub"))}</span></span><span class="go">›</span></a>
      ${due.length ? `<h2>${icon("repeat")}${esc(t("home.review"))}</h2><div class="list">${due.map((x) => topicItem(x, "due")).join("")}</div>` : ""}
      ${recent.length ? `<h2>${esc(t("home.continue"))}</h2><div class="list">${recent.map((x) => topicItem(x)).join("")}</div>` : ""}
      <h2>${esc(t("home.subjects"))}</h2>
      <div class="subjects">${subj}</div>
      <h2>${esc(t("home.ask"))}</h2>
      <form class="row" id="askf"><input class="input" name="q" maxlength="300" placeholder="${esc(t("home.askPh"))}">
        <button class="btn primary" type="submit" aria-label="${esc(t("learn.send"))}">${icon("send")}</button></form>`));
    $view.querySelector("#askf").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = e.target.elements.q.value.trim();
      if (!q) return;
      openTopic("other", q.length > 60 ? q.slice(0, 57) + "…" : q, q);
    });
  }

  function openTopic(subject, topic, firstQuestion) {
    const key = topicKey(subject, topic);
    if (!state.topics[key]) {
      state.topics[key] = { subject, topic: topic.trim().slice(0, 100), box: 0, due: "", last: null, attempts: 0, msgs: [], created: Date.now(), updated: Date.now() };
    }
    const tp = state.topics[key];
    if (firstQuestion) {
      tp.msgs.push({ role: "user", content: firstQuestion.slice(0, 2000) });
      tp.pending = "chat";
    } else if (!tp.msgs.length) {
      tp.pending = "start";
    }
    tp.updated = Date.now();
    save();
    go("#/learn/" + encodeURIComponent(key));
  }

  function viewSubject(id) {
    const s = subjectById(id);
    const list = s.topics[lang()] || [];
    $view.appendChild(h(`
      <div class="lesson-head"><button class="back" type="button" aria-label="${esc(t("back"))}">${icon("back")}</button>
        <div class="t"><b>${esc(s.name[lang()])}</b></div></div>
      <h1>${esc(t("subject.pick"))}</h1>
      <form class="row" id="tf" style="margin:14px 0 6px">
        <input class="input" name="topic" maxlength="100" placeholder="${esc(t("subject.ph", { example: list[0] || "…" }))}" autofocus>
        <button class="btn primary" type="submit">${esc(t("subject.go"))}</button></form>
      ${list.length ? `<h2>${esc(t("subject.popular"))}</h2><div class="chips">${list.map((x) => `<button class="chip" type="button" data-topic="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : ""}`));
    $view.querySelector(".back").addEventListener("click", () => go("#/home"));
    $view.querySelector("#tf").addEventListener("submit", (e) => {
      e.preventDefault();
      const v = e.target.elements.topic.value.trim();
      if (v.length >= 2) openTopic(s.id, v);
    });
    for (const c of $view.querySelectorAll("[data-topic]")) c.addEventListener("click", () => openTopic(s.id, c.dataset.topic));
  }

  // ---------------- lesson ----------------

  function viewLearn(key) {
    const tp = state.topics[key];
    if (!tp) {
      go("#/home");
      return;
    }
    document.body.classList.add("in-lesson");
    const subj = subjectById(tp.subject);
    const banner = $view.querySelector(".banner");
    $view.appendChild(h(`
      <section class="lesson">
        <div class="lesson-head">
          <button class="back" type="button" aria-label="${esc(t("back"))}">${icon("back")}</button>
          <div class="t"><b>${esc(tp.topic)}</b><span>${esc(subj.name[lang()])} · <span id="lvl">${dots(tp.box || 0)}</span></span></div>
        </div>
        <div class="chat" id="chat" aria-live="polite"></div>
        <div class="composer">
          <div class="chips" id="acts">
            <button class="chip" data-mode="simpler">${icon("help")}${esc(t("learn.simpler"))}</button>
            <button class="chip" data-mode="hint" id="hintchip">${icon("bulb")}<span>${esc(t("learn.hint"))}</span></button>
            <button class="chip" data-mode="example">${icon("pencil")}${esc(t("learn.example"))}</button>
            <button class="chip" data-mode="deeper">${icon("layers")}${esc(t("learn.deeper"))}</button>
            <button class="chip accent" data-act="check">${icon("check")}${esc(t("learn.check"))}</button>
          </div>
          <form id="cf"><textarea class="input" name="m" rows="1" maxlength="2000" placeholder="${esc(t("learn.ph"))}"></textarea>
            <button class="btn primary send" type="submit" aria-label="${esc(t("learn.send"))}">${icon("send")}</button></form>
        </div>
      </section>`));
    if (banner) $view.querySelector(".lesson").prepend(banner);

    const chat = $view.querySelector("#chat");
    const form = $view.querySelector("#cf");
    const ta = form.elements.m;
    let busy = false;
    let ctrl = null;
    let hints = 0; // hint ladder: hint -> bigger hint -> full solution
    const hintModes = ["hint", "hint2", "solve"];
    const hintChip = () => $view.querySelector("#hintchip");
    function paintHint() {
      const mode = hintModes[Math.min(hints, 2)];
      hintChip().dataset.mode = mode;
      hintChip().innerHTML = icon(mode === "solve" ? "book" : "bulb") + "<span>" + esc(t("learn." + mode)) + "</span>";
    }

    cleanup = () => {
      if (ctrl) ctrl.abort();
      const sheet = document.querySelector(".sheet-wrap");
      if (sheet) sheet.remove();
    };

    const scroll = () => { chat.scrollTop = chat.scrollHeight; };

    function bubble(m, i) {
      if (m.role === "event") return `<div class="event ${m.low ? "low" : ""}"><span>${esc(m.content)}</span></div>`;
      if (m.role === "user") return `<div class="msg me"><div class="bubble">${md(m.content)}</div></div>`;
      return `<div class="msg ai"><div class="av">T</div><div class="bubble"><div class="txt">${md(m.content)}</div>
        <div class="tools">${window.speechSynthesis ? `<button type="button" data-say="${i}">${icon("volume")}<span>${esc(t("learn.listen"))}</span></button>` : ""}<button type="button" data-flag="${i}" ${m.flagged ? "disabled" : ""}>${icon("flag")}<span>${esc(t("learn.flag"))}</span></button></div></div></div>`;
    }

    function renderAll() {
      chat.innerHTML = tp.msgs.map(bubble).join("");
      if (isDue(tp)) chat.appendChild(h(`<div class="event low"><span>${icon("repeat")}${esc(t("learn.dueNow"))}</span></div>`));
      scroll();
    }

    chat.addEventListener("click", (e) => {
      const b = e.target.closest("[data-say]");
      if (b) speak(tp.msgs[Number(b.dataset.say)].content, b);
      const f = e.target.closest("[data-flag]");
      if (f) {
        const m = tp.msgs[Number(f.dataset.flag)];
        if (m && !m.flagged) {
          m.flagged = true;
          save();
          f.disabled = true;
          api.post("/api/flag", { lang: lang(), subject: tp.subject, topic: tp.topic, answer: m.content });
          toast(t("learn.flagged"));
        }
      }
      const r = e.target.closest("[data-retry]");
      if (r) {
        r.closest(".msg").remove();
        ask(r.dataset.retry);
      }
    });

    async function ask(mode) {
      if (busy) return;
      busy = true;
      setBusy(true);
      const node = h(`<div class="msg ai"><div class="av">T</div><div class="bubble"><div class="txt"><span class="typing"><i></i><i></i><i></i></span></div></div></div>`);
      chat.appendChild(node);
      const msgEl = chat.lastElementChild;
      const txt = msgEl.querySelector(".txt");
      scroll();
      ctrl = new AbortController();
      const history = tp.msgs.filter((m) => m.role === "user" || m.role === "assistant").slice(-14).map((m) => ({ role: m.role, content: m.content }));
      try {
        const full = await api.chat(
          { lang: lang(), grade: state.profile.grade, subject: tp.subject, topic: tp.topic, mode, messages: history },
          (s) => { txt.innerHTML = md(s); scroll(); },
          ctrl.signal
        );
        tp.msgs.push({ role: "assistant", content: full });
        if (tp.msgs.length > MAX_MSGS) tp.msgs = tp.msgs.slice(-MAX_MSGS);
        delete tp.pending;
        tp.updated = Date.now();
        save();
        msgEl.outerHTML = bubble(tp.msgs[tp.msgs.length - 1], tp.msgs.length - 1);
      } catch (e) {
        if (e && e.name === "AbortError") return;
        const msg = e && e.message === "rate_limited" ? t("err.rate_limited") : t("learn.error");
        msgEl.querySelector(".bubble").innerHTML = `<p>${esc(msg)}</p><div class="tools"><button type="button" data-retry="${esc(mode)}">${esc(t("learn.retry"))}</button></div>`;
      } finally {
        busy = false;
        ctrl = null;
        setBusy(false);
        scroll();
      }
    }

    function setBusy(on) {
      for (const b of $view.querySelectorAll("#acts button, #cf button")) b.disabled = on;
    }

    function sendUser(text, mode) {
      if (busy || !text.trim()) return;
      tp.msgs.push({ role: "user", content: text.trim().slice(0, 2000) });
      save();
      chat.appendChild(h(bubble(tp.msgs[tp.msgs.length - 1])));
      scroll();
      ask(mode || "chat");
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = ta.value;
      if (v.trim()) { hints = 0; paintHint(); }
      ta.value = "";
      ta.style.height = "";
      sendUser(v, "chat");
    });
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(hover: hover)").matches) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
    ta.addEventListener("input", () => {
      ta.style.height = "auto";
      ta.style.height = Math.min(140, ta.scrollHeight) + "px";
    });

    $view.querySelector("#acts").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || busy) return;
      if (b.dataset.act === "check") return openQuiz(tp, (mistakesText) => sendUser(mistakesText, "chat"), () => {
        $view.querySelector("#lvl").innerHTML = dots(tp.box || 0);
        renderAll();
      });
      const mode = b.dataset.mode;
      if (hintModes.includes(mode)) hints = mode === "solve" ? 0 : hints + 1;
      else hints = 0;
      sendUser(t("learn." + mode + "Msg"), mode);
      paintHint();
    });
    $view.querySelector(".back").addEventListener("click", () => go("#/home"));

    renderAll();
    if (tp.pending) ask(tp.pending);
  }

  function speak(text, btn) {
    const s = window.speechSynthesis;
    if (!s) return;
    if (s.speaking) {
      s.cancel();
      btn.innerHTML = icon("volume") + "<span>" + esc(t("learn.listen")) + "</span>";
      return;
    }
    const u = new SpeechSynthesisUtterance(text.replace(/[*_`#>]/g, "").replace(/\s+/g, " "));
    u.lang = { ru: "ru-RU", uz: "uz-UZ", en: "en-US" }[lang()];
    const voice = s.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(lang()));
    if (voice) u.voice = voice;
    u.rate = 1;
    u.onend = u.onerror = () => { btn.innerHTML = icon("volume") + "<span>" + esc(t("learn.listen")) + "</span>"; };
    btn.innerHTML = icon("stop") + "<span>" + esc(t("learn.stop")) + "</span>";
    s.speak(u);
  }

  // ---------------- quiz sheet ----------------

  // Generic one-question-at-a-time sheet. load() resolves to questions; onFinish draws the last screen.
  function runQuizSheet(opts) {
    const wrap = document.createElement("div");
    wrap.className = "sheet-wrap";
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(opts.title)}"><p class="muted">${esc(t("quiz.loading"))}</p><span class="typing"><i></i><i></i><i></i></span></div>`;
    document.body.appendChild(wrap);
    const sheet = wrap.querySelector(".sheet");
    let questions = [];
    let idx = 0;
    const answers = [];
    let finished = false;

    const close = () => {
      wrap.remove();
      if (finished && opts.onClose) opts.onClose();
    };
    wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
    const prevCleanup = cleanup;
    cleanup = () => { wrap.remove(); if (prevCleanup) prevCleanup(); };

    function showQ() {
      const q = questions[idx];
      sheet.innerHTML = `
        <div class="row"><b style="flex:1">${esc(opts.title)}</b><button class="btn ghost" type="button" data-x aria-label="×">${icon("close")}</button></div>
        <div class="progressbar"><i style="width:${(idx / questions.length) * 100}%"></i></div>
        <p class="muted small" style="margin:0 0 4px">${esc(t("quiz.q", { n: idx + 1, total: questions.length }))}</p>
        <p style="font-size:18px;font-weight:700;margin:0 0 8px">${esc(q.q)}</p>
        <div id="opts">${q.options.map((o, i) => `<button class="option" type="button" data-i="${i}">${esc(o)}</button>`).join("")}</div>
        <div id="after"></div>`;
      sheet.querySelector("[data-x]").addEventListener("click", close);
      sheet.querySelector("#opts").addEventListener("click", (e) => {
        const b = e.target.closest("[data-i]");
        if (!b || answers[idx] != null) return;
        const pick = Number(b.dataset.i);
        answers[idx] = pick;
        for (const x of sheet.querySelectorAll(".option")) {
          const i = Number(x.dataset.i);
          if (i === q.correct) x.classList.add("right");
          else if (i === pick) x.classList.add("wrong");
          x.disabled = true;
        }
        const last = idx === questions.length - 1;
        sheet.querySelector("#after").innerHTML = `${q.why ? `<div class="why">${pick === q.correct ? icon("ok") : icon("bulb")}${esc(q.why)}</div>` : ""}
          <button class="btn primary block" type="button" id="nx">${esc(last ? t("quiz.finish") : t("quiz.next"))}</button>`;
        sheet.querySelector("#nx").addEventListener("click", () => {
          if (last) {
            finished = true;
            opts.onFinish(questions, answers, sheet, close);
          } else {
            idx += 1;
            showQ();
          }
        });
        sheet.querySelector("#nx").focus();
      });
    }

    opts.load()
      .then((qs) => {
        questions = (qs || []).filter((q) => q && q.q && q.options && q.options.length >= 2);
        if (!questions.length) throw new Error("empty");
        if (document.body.contains(wrap)) showQ();
      })
      .catch((e) => {
        sheet.innerHTML = `<p>${esc(e && e.message === "rate_limited" ? t("err.rate_limited") : t("quiz.fail"))}</p><button class="btn block" type="button" id="cl">${esc(t("quiz.close"))}</button>`;
        sheet.querySelector("#cl").addEventListener("click", close);
      });
  }

  function openQuiz(tp, onMistakes, onDone) {
    runQuizSheet({
      title: t("quiz.title") + ": " + tp.topic,
      load: () => api.quiz({ lang: lang(), grade: state.profile.grade, subject: tp.subject, topic: tp.topic }),
      onClose: onDone,
      onFinish(questions, answers, sheet, close) {
        const total = questions.length;
        const score = questions.reduce((n, q, i) => n + (answers[i] === q.correct ? 1 : 0), 0);
        applyResult(tp, score, total);
        tp.msgs.push({ role: "event", content: t("quiz.event", { score, total }), low: score / total < 0.6 });
        save();
        const p = state.profile;
        if (p.classCode) {
          api.post("/api/progress", { code: p.classCode, studentId: p.studentId, name: p.name, grade: p.grade, subject: tp.subject, topic: tp.topic, score, total });
        }
        const wrong = questions.map((q, i) => ({ q, a: answers[i] })).filter((x) => x.a !== x.q.correct);
        const msg = score === total ? t("quiz.great") : score / total >= 0.6 ? t("quiz.ok") : t("quiz.low");
        sheet.innerHTML = `
          <div style="text-align:center">
            <div class="score">${esc(t("quiz.result", { score, total }))}</div>
            <p style="margin:6px 0 4px;font-weight:600">${esc(msg)}</p>
            <p class="muted small" style="margin:0 0 6px">${dots(tp.box)} ${esc(t("progress.level", { n: tp.box }))}</p>
            <p class="muted small">${esc(t("quiz.nextReview", { when: whenText(tp.due) }))}</p>
          </div>
          <div class="stack" style="margin-top:14px">
            ${wrong.length ? `<button class="btn primary block" type="button" id="mist">${esc(t("learn.mistakes"))}</button>` : ""}
            <button class="btn block" type="button" id="cl">${esc(t("quiz.close"))}</button>
          </div>`;
        sheet.querySelector("#cl").addEventListener("click", close);
        const m = sheet.querySelector("#mist");
        if (m) m.addEventListener("click", () => {
          const lines = wrong.map((x) => `- ${x.q.q} (${t("learn.myAnswer")}: ${x.q.options[x.a]}; ${t("learn.right")}: ${x.q.options[x.q.correct]})`);
          close();
          onMistakes(t("learn.mistakesMsg") + "\n" + lines.join("\n"));
        });
      }
    });
  }

  // ---------------- progress ----------------

  function viewProgress() {
    const all = topicList().sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999"));
    const checks = all.reduce((n, x) => n + (x.attempts || 0), 0);
    const dueN = all.filter(isDue).length;
    $view.appendChild(h(`
      <h1>${esc(t("progress.title"))}</h1>
      <div class="stat-row" style="margin:14px 0">
        <div class="card stat"><b>${all.length}</b><span>${esc(t("progress.topics"))}</span></div>
        <div class="card stat"><b>${checks}</b><span>${esc(t("progress.checks"))}</span></div>
        <div class="card stat"><b>${dueN}</b><span>${esc(t("progress.dueCount"))}</span></div>
      </div>
      ${all.length ? `<div class="list">${all.map((x) => topicItem(x, isDue(x) ? "due" : "")).join("")}</div>
        <button class="btn block" type="button" id="parent" style="margin-top:16px">${esc(t("progress.parent"))}</button>` : `<div class="card muted">${esc(t("progress.empty"))}</div>`}`));
    const pb = $view.querySelector("#parent");
    if (pb) pb.addEventListener("click", () => shareParentReport(all, checks, dueN));
  }

  function shareParentReport(all, checks, dueN) {
    const p = state.profile;
    const checked = all.filter((x) => x.last != null);
    const strong = checked.filter((x) => x.last >= 80).map((x) => x.topic);
    const weak = checked.filter((x) => x.last < 60).map((x) => x.topic);
    const list = (a) => (a.length ? a.slice(0, 6).join(", ") : t("parent.none"));
    const text = [
      t("parent.head", { name: p.name, grade: p.grade }),
      t("parent.topics", { n: all.length, c: checks }),
      "✅ " + t("parent.strong", { list: list(strong) }),
      "📌 " + t("parent.weak", { list: list(weak) }),
      "🔁 " + t("parent.due", { n: dueN })
    ].join("\n");
    const wrap = document.createElement("div");
    wrap.className = "sheet-wrap";
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">
      <div class="row"><b style="flex:1">${esc(t("progress.parent"))}</b><button class="btn ghost" type="button" data-x aria-label="×">${icon("close")}</button></div>
      <pre class="report" style="margin-top:10px">${esc(text)}</pre>
      <div class="stack">
        <button class="btn primary block" type="button" id="cp">${icon("copy")}${esc(t("parent.copy"))}</button>
        ${navigator.share ? `<button class="btn block" type="button" id="sh">${icon("share")}${esc(t("parent.share"))}</button>` : ""}
      </div></div>`;
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    cleanup = close;
    wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
    wrap.querySelector("[data-x]").addEventListener("click", close);
    wrap.querySelector("#cp").addEventListener("click", () => {
      const done = () => { toast(t("progress.parentCopied")); close(); };
      try {
        navigator.clipboard.writeText(text).then(done, () => selectReport(wrap));
      } catch (e) {
        selectReport(wrap);
      }
    });
    const sh = wrap.querySelector("#sh");
    if (sh) sh.addEventListener("click", () => navigator.share({ text }).then(close, () => {}));
  }

  function selectReport(wrap) {
    const pre = wrap.querySelector("pre");
    const range = document.createRange();
    range.selectNodeContents(pre);
    const sel = getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    toast(t("parent.select"));
  }

  // ---------------- gap finder ----------------

  function viewGaps() {
    const subs = SUBJECTS.filter((s) => ["math", "physics", "chemistry", "biology", "english", "informatics"].includes(s.id));
    $view.appendChild(h(`
      <div class="lesson-head"><button class="back" type="button" aria-label="${esc(t("back"))}">${icon("back")}</button>
        <div class="t"><b>${esc(t("gaps.title"))}</b></div></div>
      <h1>${esc(t("gaps.pick"))}</h1>
      <p class="lead">${esc(t("gaps.intro"))}</p>
      <div class="subjects">${subs.map((s) => `<button class="subject" type="button" data-s="${s.id}" style="--tint:${s.tint}"><span class="emoji">${subjIcon(s)}</span><span>${esc(s.name[lang()])}</span></button>`).join("")}</div>
      <div id="gapres"></div>`));
    $view.querySelector(".back").addEventListener("click", () => go("#/home"));
    $view.querySelector(".subjects").addEventListener("click", (e) => {
      const b = e.target.closest("[data-s]");
      if (b) runGaps(b.dataset.s);
    });
  }

  function runGaps(subject) {
    runQuizSheet({
      title: t("gaps.title") + ": " + subjectName(subject),
      load: () => api.quiz({ kind: "gaps", lang: lang(), grade: state.profile.grade, subject }),
      onFinish(questions, answers, sheet, close) {
        const rows = questions.map((q, i) => ({ skill: q.skill || q.q.slice(0, 40), ok: answers[i] === q.correct }));
        const weak = rows.filter((r) => !r.ok);
        sheet.innerHTML = `
          <h2 style="margin-top:0">${esc(weak.length ? t("gaps.result") : t("gaps.allGood"))}</h2>
          <div class="list">${rows.map((r) => `<div class="item"><span class="emoji ${r.ok ? "ok" : "bad"}">${icon(r.ok ? "ok" : "pin")}</span>
            <span class="body"><span class="title">${esc(r.skill)}</span><span class="meta">${r.ok ? esc(t("gaps.ok")) : ""}</span></span>
            ${r.ok ? "" : `<button class="btn primary" type="button" data-skill="${esc(r.skill)}">${esc(t("gaps.fix"))}</button>`}</div>`).join("")}</div>
          <button class="btn block" type="button" id="cl" style="margin-top:14px">${esc(t("quiz.close"))}</button>`;
        sheet.querySelector("#cl").addEventListener("click", close);
        for (const b of sheet.querySelectorAll("[data-skill]")) b.addEventListener("click", () => { close(); openTopic(subject, b.dataset.skill); });
      }
    });
  }

  // ---------------- teacher ----------------

  function viewTeacher() {
    const off = !api.offline && !api.health.classes;
    $view.appendChild(h(`
      <h1>${esc(t("teacher.title"))}</h1>
      <p class="lead">${esc(t("teacher.intro"))}</p>
      ${off ? `<div class="card muted">${esc(t("teacher.off"))}</div>` : `
      <form class="card stack" id="openf">
        <b>${esc(t("teacher.open"))}</b>
        <label class="field"><span>${esc(t("teacher.code"))}</span><input class="input" name="code" maxlength="6" autocapitalize="characters" autocomplete="off" required></label>
        <label class="field"><span>PIN</span><input class="input" name="pin" type="password" maxlength="64" autocomplete="current-password" required></label>
        <button class="btn primary block" type="submit">${esc(t("teacher.open"))}</button>
      </form>
      <div id="report"></div>
      <form class="card stack" id="createf" style="margin-top:16px">
        <b>${esc(t("teacher.create"))}</b>
        <label class="field"><span>${esc(t("teacher.className"))}</span><input class="input" name="cname" maxlength="60" placeholder="${esc(t("teacher.classNamePh"))}" required></label>
        <label class="field"><span>${esc(t("teacher.teacherName"))}</span><input class="input" name="teacherName" maxlength="60"></label>
        <label class="field"><span>${esc(t("teacher.pin"))}</span><input class="input" name="pin" type="password" minlength="6" maxlength="64" autocomplete="new-password" required></label>
        <p class="small muted" style="margin:0">${esc(t("teacher.pinHint"))}</p>
        <button class="btn block" type="submit">${esc(t("teacher.create"))}</button>
        <div id="created"></div>
      </form>`}`));
    if (off) return;

    const errText = (e) => (I18N[lang()]["err." + e] ? t("err." + e) : t("err.generic"));

    $view.querySelector("#createf").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const res = await api.post("/api/class/create", { className: f.elements.cname.value.trim(), teacherName: f.elements.teacherName.value.trim(), pin: f.elements.pin.value });
      const box = f.querySelector("#created");
      if (!res.ok) {
        box.innerHTML = `<p class="small" style="color:var(--bad)">${esc(errText(res.error))}</p>`;
        return;
      }
      box.innerHTML = `<p class="small" style="margin:6px 0">${esc(t("teacher.created"))}</p><div class="code-box">${esc(res.data.code)}</div>`;
      $view.querySelector("#openf").elements.code.value = res.data.code;
      f.elements.pin.value = "";
    });

    const openf = $view.querySelector("#openf");
    async function loadReport() {
      const code = openf.elements.code.value.trim().toUpperCase();
      const out = $view.querySelector("#report");
      if (!/^[A-Z0-9]{6}$/.test(code)) {
        out.innerHTML = `<p class="small" style="color:var(--bad)">${esc(t("err.bad_code"))}</p>`;
        return;
      }
      const res = await api.post("/api/class/report", { code, pin: openf.elements.pin.value });
      if (!res.ok) {
        out.innerHTML = `<p class="small" style="color:var(--bad)">${esc(errText(res.error))}</p>`;
        return;
      }
      out.innerHTML = renderReport(res.data);
      out.querySelector("#rf").addEventListener("click", loadReport);
    }
    openf.addEventListener("submit", (e) => { e.preventDefault(); loadReport(); });
  }

  function renderReport(d) {
    const scores = d.topics.map((x) => x.avg);
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const color = (v) => (v < 60 ? "var(--bad)" : v < 80 ? "var(--warm)" : "var(--ok)");
    const gaps = d.topics.length
      ? `<div class="list">${d.topics.map((x) => `
          <div class="card">
            <div class="row"><b style="flex:1">${esc(x.topic)}</b><b style="color:${color(x.avg)}">${x.avg}%</b></div>
            <div class="bar" style="margin:8px 0 6px"><i style="width:${x.avg}%;background:${color(x.avg)}"></i></div>
            <div class="small muted">${esc(t("teacher.students"))}: ${x.students}${x.struggling.length ? " · " + esc(t("teacher.struggling", { names: x.struggling.join(", ") })) : ""}</div>
          </div>`).join("")}</div>`
      : `<div class="card muted">${esc(t("teacher.gapsEmpty"))}</div>`;
    const students = d.students
      .map((s) => {
        const a = s.topics.length ? Math.round(s.topics.reduce((n, x) => n + x.last, 0) / s.topics.length) : 0;
        return `<div class="item"><span class="emoji">${icon("user")}</span><span class="body"><span class="title">${esc(s.name)}</span>
          <span class="meta">${esc(t("teacher.studentMeta", { grade: s.grade, n: s.topics.length, avg: a }))}</span></span></div>`;
      })
      .join("");
    return `
      <div class="row" style="margin-top:20px"><h2 style="flex:1;margin:0">${esc(d.className)} · ${esc(d.code)}</h2><button class="btn" id="rf" type="button">${esc(t("teacher.refresh"))}</button></div>
      <div class="stat-row" style="margin:12px 0">
        <div class="card stat"><b>${d.students.length}</b><span>${esc(t("teacher.students"))}</span></div>
        <div class="card stat"><b>${d.topics.length}</b><span>${esc(t("teacher.topics"))}</span></div>
        <div class="card stat"><b>${avg}%</b><span>${esc(t("teacher.avg"))}</span></div>
      </div>
      <h2>${esc(t("teacher.gaps"))}</h2>${gaps}
      ${students ? `<h2>${esc(t("teacher.studentsList"))}</h2><div class="list">${students}</div>` : ""}`;
  }

  // ---------------- settings ----------------

  function viewSettings() {
    const p = state.profile;
    let gradeOpts = "";
    for (let g = 1; g <= 11; g++) gradeOpts += `<option value="${g}" ${g === p.grade ? "selected" : ""}>${esc(t("grade", { n: g }))}</option>`;
    $view.appendChild(h(`
      <h1>${esc(t("settings.title"))}</h1>
      <form class="card stack" id="sf" style="margin-top:14px">
        <label class="field"><span>${esc(t("welcome.name"))}</span><input class="input" name="sname" maxlength="40" value="${esc(p.name)}"></label>
        <label class="field"><span>${esc(t("welcome.grade"))}</span><select class="input" name="grade">${gradeOpts}</select></label>
        <label class="field"><span>${esc(t("welcome.code"))}</span><input class="input" name="code" maxlength="6" autocapitalize="characters" value="${esc(p.classCode || "")}" placeholder="${esc(t("welcome.codePh"))}"></label>
        ${p.className ? `<p class="small muted" style="margin:0">${esc(t("joined", { name: p.className }))}</p>` : ""}
        <p class="small" id="serr" style="color:var(--bad);margin:0" role="alert"></p>
        <button class="btn primary block" type="submit">${esc(t("settings.save"))}</button>
      </form>
      <p class="small muted" style="margin:16px 4px">${esc(t("settings.about"))}</p>
      <button class="btn danger block" type="button" id="reset">${esc(t("settings.reset"))}</button>`));
    $view.querySelector("#sf").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const err = $view.querySelector("#serr");
      err.textContent = "";
      const code = f.elements.code.value.trim().toUpperCase();
      const name = f.elements.sname.value.trim().slice(0, 40) || p.name;
      const grade = Number(f.elements.grade.value);
      if (code && code !== p.classCode) {
        if (!/^[A-Z0-9]{6}$/.test(code)) {
          err.textContent = t("err.bad_code");
          return;
        }
        const res = await api.post("/api/class/join", { code, studentId: p.studentId, name, grade });
        if (!res.ok) {
          err.textContent = I18N[lang()]["err." + res.error] ? t("err." + res.error) : t("err.generic");
          return;
        }
        p.classCode = code;
        p.className = res.data.className || "";
      } else if (!code) {
        p.classCode = "";
        p.className = "";
      }
      p.name = name;
      p.grade = grade;
      save();
      toast(t("settings.saved"));
      route();
    });
    let armed = false;
    $view.querySelector("#reset").addEventListener("click", (e) => {
      if (!armed) {
        armed = true;
        e.currentTarget.textContent = t("settings.resetConfirm");
        return;
      }
      const l = lang();
      state = freshState();
      state.lang = l;
      save();
      go("#/welcome");
    });
  }

  // ---------------- boot ----------------

  document.querySelector(".lang-switch").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-lang]");
    if (!b) return;
    if (state.profile) state.profile.lang = b.dataset.lang;
    state.lang = b.dataset.lang;
    save();
    route();
  });

  window.addEventListener("hashchange", () => {
    if (location.hash.startsWith("#/") && location.hash !== current) {
      current = location.hash;
      route();
    }
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#/"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    go(a.getAttribute("href"));
  });

  api.check().then(route);

  window.MTLI_DEBUG = { api, getState: () => state, md, applyResult, DEMO };
})();
