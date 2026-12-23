/* MTLI tutor app: student tutor chat, checks with spaced review, teacher class view. No build step. */
(function () {
  "use strict";

  const I18N = window.MTLI_I18N;
  const SUBJECTS = window.MTLI_SUBJECTS;
  const INTERESTS = window.MTLI_INTERESTS;
  const BOARD = window.MTLI_BOARD;
  const STORE_KEY = "mtli:v1";
  const INTERVALS = [1, 2, 4, 7, 15, 30]; // days until next review for Leitner box 0..5
  const MAX_MSGS = 60;
  const DAILY_GOAL = 30; // XP per day

  // ---------------- state ----------------

  function freshState() {
    return { lang: guessLang(), profile: null, topics: {}, stats: freshStats() };
  }

  function freshStats() {
    return { xp: 0, streak: 0, lastDay: "", dayXp: 0, goalHit: "", sound: false };
  }

  function guessLang() {
    const l = (navigator.language || "ru").slice(0, 2).toLowerCase();
    return l === "uz" || l === "en" ? l : "ru";
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (s && typeof s === "object" && s.topics) {
        s.stats = Object.assign(freshStats(), s.stats || {});
        return s;
      }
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
    copy: "M9 9h11v11H9zM5 15H4V4h11v1",
    play: "M7 4.5v15l12-7.5z",
    pause: "M8 5v14M16 5v14",
    fwd: "M5 12h14M13 6l6 6-6 6",
    mute: "M11 5 6 9H3v6h3l5 4zM16 9l6 6M22 9l-6 6",
    mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM5 11a7 7 0 0 0 14 0M12 18v3",
    camera: "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
    flame: "M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 1.6 1 2.5 2 3 0-3 .5-5.5.5-8z"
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

  // ---------------- XP, streak and daily goal ----------------

  function currentStreak() {
    const st = state.stats;
    if (!st.lastDay) return 0;
    const gap = -daysUntil(st.lastDay);
    return gap <= 1 ? st.streak : 0;
  }

  function award(n) {
    const st = state.stats;
    const day = isoDay(today());
    if (st.lastDay !== day) {
      st.streak = st.lastDay && -daysUntil(st.lastDay) === 1 ? st.streak + 1 : 1;
      st.lastDay = day;
      st.dayXp = 0;
    }
    st.dayXp += n;
    st.xp += n;
    if (st.dayXp >= DAILY_GOAL && st.goalHit !== day) {
      st.goalHit = day;
      toast(t("streak.goalDone", { n: st.streak }));
    }
    save();
    paintHud(n);
  }

  function paintHud(gain) {
    const hud = document.getElementById("hud");
    if (!hud) return;
    hud.classList.toggle("hidden", !state.profile);
    const st = state.stats;
    const dayXp = st.lastDay === isoDay(today()) ? st.dayXp : 0;
    const pct = Math.min(100, Math.round((dayXp / DAILY_GOAL) * 100));
    hud.innerHTML = `${icon("flame")}<b>${currentStreak()}</b><span class="ring" style="--p:${pct}"></span>`;
    hud.setAttribute("aria-label", t("streak.days", { n: currentStreak() }) + ". " + t("streak.goal", { x: dayXp, goal: DAILY_GOAL }));
    if (gain) {
      const g = document.createElement("span");
      g.className = "gain";
      g.textContent = "+" + gain + " XP";
      hud.appendChild(g);
      setTimeout(() => g.remove(), 1200);
    }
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
        this.health = { ok: false, ai: false, photos: false, classes: false };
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

    // One tutor reply = one board script. The page repairs whatever the model got wrong.
    async board(payload) {
      if (this.demo) return BOARD.normalize(await DEMO.board(payload));
      const res = await this.post("/api/board", payload);
      if (!res.ok) throw new Error(res.error || "generic");
      return BOARD.normalize(res.data);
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

    // Sample board scripts (fractions) so the board can be shown before keys are added.
    texts: {
      ru: {
        t_start: "Дроби на пицце", s1: "Представь пиццу, разрезанную на 8 равных кусков. Ты съел 3 из них.", s2: "Это и есть дробь: три восьмых.", s3: "Внизу знаменатель: на сколько равных частей разрезали целое.", w3: "8 = на сколько частей делили", s4: "Вверху числитель: сколько частей взяли.", w4: "3 = сколько частей взяли", q_start: "Друг съел 5 кусков этой же пиццы. Какая это дробь?", h_start: "Сначала посмотри, на сколько частей разрезана пицца.",
        t_simpler: "Ещё проще", p1: "Другой пример: в коробке 4 конфеты, ты отдал другу одну.", p2: "Коробку поделили на 4 части и взяли 1. Значит, это одна четвёртая.", p3: "Нижнее число: на сколько частей делили. Верхнее: сколько взяли.", w_p3: "низ = делили, верх = взяли", q_simpler: "Если отдать 3 конфеты из 4, какая будет дробь?",
        t_deeper: "Почему 2/4 = 1/2", d1: "2/4 и 1/2 это одно и то же: ровно половина пиццы.", d2: "Делим верх и низ на одно число, и дробь не меняется.", d3: "Частая ошибка: складывать верх с верхом, а низ с низом. Так нельзя!", d4: "Сначала делаем части одинаковыми, шестыми, и только потом складываем.", q_deeper: "Сколько будет 1/4 + 1/2?",
        t_hint: "Подсказка", k1: "Посмотри, на сколько кусков разрезана пицца. Это число пишется внизу.", q_hint: "Сколько кусков съел друг?",
        t_hint2: "Подсказка побольше", k2a: "Первый шаг сделаем вместе: пиццу разрезали на 8 кусков, значит внизу 8.", k2b: "Осталось одно: сколько кусков съел друг? Это число встанет наверх.", w_k2b: "друг съел … кусков", q_hint2: "Какое число встанет наверх?",
        t_solve: "Решение по шагам", v1: "Шаг 1: на сколько частей разрезали пиццу? На 8. Это знаменатель.", w_v1: "знаменатель = 8", v2: "Шаг 2: сколько кусков съел друг? 5. Это числитель.", w_v2: "числитель = 5", v3: "Шаг 3: записываем дробь.", q_solve: "Торт разрезали на 12 кусков, гости съели 7. Какая это дробь?",
        t_example: "Пример: доля пиццы", e1: "Каждый кусок это 1/8 пиццы. Съел x кусков, значит съел x/8 пиццы.", e2: "Нарисуем график: чем больше кусков, тем больше доля. Получается прямая.", e3: "При x = 4 получаем 4/8, то есть ровно половину.", q_example: "Сколько кусков нужно съесть, чтобы съесть 3/4 пиццы?",
        t_chat: "Проверим", c1: "Пиццу разрезали на 8 частей, друг взял 5. Значит, дробь 5/8.", c2: "Если у тебя так же, это верно! Если нет, проверь, что внизу, а что вверху.", w_c2: "8 внизу, 5 вверху", q_chat: "Объясни своими словами, почему 8 пишется внизу.",
        t_photo: "Задача с фото", f1: "Я прочитал задачу так. Проверь, всё ли верно.", w_f1: "Найди 3/4 от 20", f2: "Дано целое: 20. Берём три четверти от него.", f3: "Первый шаг: на сколько равных частей делим 20?", q_photo: "Сколько будет 20 ÷ 4?"
      },
      uz: {
        t_start: "Pitsadagi kasrlar", s1: "Tasavvur qil: pitsa 8 ta teng bo'lakka bo'lingan. Sen 3 tasini yeding.", s2: "Mana bu kasr: sakkizdan uch.", s3: "Pastda maxraj: butun nechta teng qismga bo'lingan.", w3: "8 = nechta qismga bo'lingan", s4: "Tepada surat: nechta qism olingan.", w4: "3 = nechta qism olingan", q_start: "Do'sting o'sha pitsaning 5 bo'lagini yedi. Bu qanday kasr?", h_start: "Avval pitsa nechta qismga bo'linganiga qara.",
        t_simpler: "Yanada soddaroq", p1: "Boshqa misol: qutida 4 ta konfet bor, bittasini do'stingga berding.", p2: "Quti 4 qismga bo'lingan, 1 tasi olingan. Demak, bu to'rtdan bir.", p3: "Pastdagi son: nechta qismga bo'lingan. Tepadagisi: nechtasi olingan.", w_p3: "past = bo'lingan, tepa = olingan", q_simpler: "4 tadan 3 ta konfet bersang, qanday kasr bo'ladi?",
        t_deeper: "Nega 2/4 = 1/2", d1: "2/4 va 1/2 bir xil: aynan pitsaning yarmi.", d2: "Tepa va pastni bir xil songa bo'lsak, kasr o'zgarmaydi.", d3: "Ko'p uchraydigan xato: tepani tepaga, pastni pastga qo'shish. Bunday qilib bo'lmaydi!", d4: "Avval qismlarni bir xil qilamiz, oltidan, keyin qo'shamiz.", q_deeper: "1/4 + 1/2 nechaga teng?",
        t_hint: "Yordam", k1: "Pitsa nechta bo'lakka bo'linganiga qara. Bu son pastga yoziladi.", q_hint: "Do'sting nechta bo'lak yedi?",
        t_hint2: "Kattaroq yordam", k2a: "Birinchi qadamni birga qilamiz: pitsa 8 bo'lakka bo'lingan, demak pastda 8.", k2b: "Bittasi qoldi: do'sting nechta bo'lak yedi? Shu son tepaga yoziladi.", w_k2b: "do'stim … bo'lak yedi", q_hint2: "Tepaga qaysi son yoziladi?",
        t_solve: "Bosqichma-bosqich yechim", v1: "1-qadam: pitsa nechta qismga bo'lingan? 8 ta. Bu maxraj.", w_v1: "maxraj = 8", v2: "2-qadam: do'sting nechta bo'lak yedi? 5 ta. Bu surat.", w_v2: "surat = 5", v3: "3-qadam: kasrni yozamiz.", q_solve: "Tort 12 bo'lakka bo'lindi, mehmonlar 7 tasini yedi. Bu qanday kasr?",
        t_example: "Misol: pitsa ulushi", e1: "Har bir bo'lak pitsaning 1/8 qismi. x ta bo'lak yesang, x/8 qismini yeysan.", e2: "Grafik chizamiz: bo'lak ko'paygan sari ulush ham ortadi. To'g'ri chiziq chiqadi.", e3: "x = 4 bo'lsa, 4/8 chiqadi, ya'ni aynan yarmi.", q_example: "Pitsaning 3/4 qismini yeyish uchun nechta bo'lak yeyish kerak?",
        t_chat: "Tekshiramiz", c1: "Pitsa 8 qismga bo'lingan, do'sting 5 tasini oldi. Demak, kasr 5/8.", c2: "Senda ham shunday bo'lsa, to'g'ri! Bo'lmasa, past va tepani tekshir.", w_c2: "8 pastda, 5 tepada", q_chat: "O'z so'zlaring bilan tushuntir: nega 8 pastga yoziladi?",
        t_photo: "Suratdagi masala", f1: "Masalani shunday o'qidim. Hammasi to'g'rimi, tekshir.", w_f1: "20 ning 3/4 qismini top", f2: "Butun: 20. Uning to'rtdan uchini olamiz.", f3: "Birinchi qadam: 20 ni nechta teng qismga bo'lamiz?", q_photo: "20 ÷ 4 nechaga teng?"
      },
      en: {
        t_start: "Fractions on a pizza", s1: "Picture a pizza cut into 8 equal slices. You ate 3 of them.", s2: "That's a fraction: three eighths.", s3: "The bottom is the denominator: how many equal parts the whole was cut into.", w3: "8 = how many parts", s4: "The top is the numerator: how many parts you took.", w4: "3 = how many taken", q_start: "Your friend ate 5 slices of the same pizza. Which fraction is that?", h_start: "First look at how many slices the pizza has.",
        t_simpler: "Even simpler", p1: "Another example: a box has 4 sweets and you give one to a friend.", p2: "The box is split into 4 parts and 1 is taken. So that's one quarter.", p3: "The bottom number: how many parts. The top: how many taken.", w_p3: "bottom = parts, top = taken", q_simpler: "If you give away 3 sweets out of 4, which fraction is it?",
        t_deeper: "Why 2/4 = 1/2", d1: "2/4 and 1/2 are the same: exactly half the pizza.", d2: "Divide the top and bottom by the same number and the fraction stays the same.", d3: "Common mistake: adding tops to tops and bottoms to bottoms. That's wrong!", d4: "First make the parts the same size, sixths, then add.", q_deeper: "What is 1/4 + 1/2?",
        t_hint: "Hint", k1: "Look at how many slices the pizza was cut into. That number goes on the bottom.", q_hint: "How many slices did your friend eat?",
        t_hint2: "Bigger hint", k2a: "Let's do the first step together: the pizza has 8 slices, so the bottom is 8.", k2b: "One thing left: how many slices did your friend eat? That number goes on top.", w_k2b: "friend ate … slices", q_hint2: "Which number goes on top?",
        t_solve: "Step-by-step solution", v1: "Step 1: how many parts is the pizza cut into? 8. That's the denominator.", w_v1: "denominator = 8", v2: "Step 2: how many slices did your friend eat? 5. That's the numerator.", w_v2: "numerator = 5", v3: "Step 3: write the fraction.", q_solve: "A cake is cut into 12 pieces and guests ate 7. Which fraction is that?",
        t_example: "Example: share of the pizza", e1: "Each slice is 1/8 of the pizza. Eat x slices and you've eaten x/8.", e2: "Let's draw it: more slices, bigger share. It's a straight line.", e3: "At x = 4 we get 4/8, exactly half.", q_example: "How many slices do you need to eat 3/4 of the pizza?",
        t_chat: "Let's check", c1: "The pizza has 8 parts and your friend took 5. So the fraction is 5/8.", c2: "If that's what you got, it's right! If not, check what's on the bottom and the top.", w_c2: "8 bottom, 5 top", q_chat: "Explain in your own words why 8 goes on the bottom.",
        t_photo: "Problem from the photo", f1: "Here's how I read the problem. Check that it's right.", w_f1: "Find 3/4 of 20", f2: "The whole is 20. We take three quarters of it.", f3: "First step: into how many equal parts do we split 20?", q_photo: "What is 20 ÷ 4?"
      }
    },

    script(mode, l) {
      const x = this.texts[l] || this.texts.ru;
      const W = (id, text, style, color, inline) => ({ t: "write", id, text, style: style || "note", color: color || "white", inline: Boolean(inline) });
      const S = {
        start: { title: x.t_start, steps: [
          { say: x.s1, board: [{ t: "pie", id: "p", parts: 8, filled: 3 }] },
          { say: x.s2, board: [W("f", "3/8", "formula", "yellow")] },
          { say: x.s3, board: [W("d", x.w3, "note", "blue"), { t: "arrow", from: "f", to: "d" }, { t: "underline", id: "d", color: "blue" }] },
          { say: x.s4, board: [W("n", x.w4, "note", "orange"), { t: "circle", id: "f" }] }
        ], check: { q: x.q_start, hint: x.h_start } },
        simpler: { title: x.t_simpler, steps: [
          { say: x.p1, board: [{ t: "pie", id: "p", parts: 4, filled: 1 }] },
          { say: x.p2, board: [W("a", "1/4", "formula", "yellow")] },
          { say: x.p3, board: [W("b", x.w_p3), { t: "underline", id: "b" }] }
        ], check: { q: x.q_simpler, hint: "" } },
        deeper: { title: x.t_deeper, steps: [
          { say: x.d1, board: [{ t: "pie", id: "p", parts: 4, filled: 2 }, W("a", "2/4", "formula", "yellow"), W("eq", "=", "formula", "white", true), W("b", "1/2", "formula", "yellow", true)] },
          { say: x.d2, board: [{ t: "arrow", from: "a", to: "b", label: "÷2" }] },
          { say: x.d3, board: [W("w", "1/2 + 1/3 = 2/5", "formula", "red"), { t: "strike", id: "w" }] },
          { say: x.d4, board: [W("r", "3/6 + 2/6 = 5/6", "formula", "green"), { t: "circle", id: "r", color: "green" }] }
        ], check: { q: x.q_deeper, hint: "" } },
        hint: { title: x.t_hint, steps: [
          { say: x.k1, board: [W("a", "?/8", "formula", "yellow"), { t: "underline", id: "a", color: "orange" }] }
        ], check: { q: x.q_hint, hint: "" } },
        hint2: { title: x.t_hint2, steps: [
          { say: x.k2a, board: [W("a", "□/8", "formula", "yellow")] },
          { say: x.k2b, board: [W("b", x.w_k2b, "note", "orange"), { t: "arrow", from: "b", to: "a", color: "orange" }] }
        ], check: { q: x.q_hint2, hint: "" } },
        solve: { title: x.t_solve, steps: [
          { say: x.v1, board: [W("a", x.w_v1, "note", "blue")] },
          { say: x.v2, board: [W("b", x.w_v2, "note", "orange")] },
          { say: x.v3, board: [W("c", "5/8", "formula", "yellow"), { t: "circle", id: "c", color: "green" }] }
        ], check: { q: x.q_solve, hint: "" } },
        example: { title: x.t_example, steps: [
          { say: x.e1, board: [W("a", "y = x/8", "formula", "yellow")] },
          { say: x.e2, board: [{ t: "graph", id: "g", fn: "x/8", xmin: 0, xmax: 8 }] },
          { say: x.e3, board: [W("b", "4/8 = 1/2", "formula", "green"), { t: "underline", id: "b", color: "green" }] }
        ], check: { q: x.q_example, hint: "" } },
        chat: { title: x.t_chat, steps: [
          { say: x.c1, board: [W("a", "5/8", "formula", "yellow")] },
          { say: x.c2, board: [W("b", x.w_c2), { t: "underline", id: "b" }] }
        ], check: { q: x.q_chat, hint: "" } },
        photo: { title: x.t_photo, steps: [
          { say: x.f1, board: [W("a", x.w_f1, "formula", "white")] },
          { say: x.f2, board: [{ t: "numberline", id: "n", from: 0, to: 20, step: 5, marks: [{ v: 20, label: "20" }] }] },
          { say: x.f3, board: [W("b", "20 ÷ 4 = ?", "formula", "yellow"), { t: "circle", id: "b" }] }
        ], check: { q: x.q_photo, hint: "" } }
      };
      return S[mode] || S.chat;
    },

    async board(payload) {
      await new Promise((r) => setTimeout(r, 450));
      return this.script(payload.image ? "photo" : payload.mode, payload.lang);
    },

    async quiz(kind) {
      await new Promise((r) => setTimeout(r, 500));
      const set = kind === "gaps" ? this.gaps : this.quizzes;
      return JSON.parse(JSON.stringify(set[lang()] || set.ru));
    },

    plans: {
      ru: "1. Цель\nУченики понимают тему «{topic}» и решают простые задачи без ошибок.\n\n2. Типичные ошибки\n- Путают, что пишется сверху, а что снизу.\n- Складывают знаменатели.\n\n3. План по минутам\n0-3: вопрос классу: как разделить лепёшку на 4 человек поровну?\n3-8: на доске круг из 8 частей, закрашиваем 3. Записываем 3/8 и подписываем числитель и знаменатель.\n8-13: работа в парах, задачи 1-4.\n13-15: проверка ответов, разбор одной ошибки.\n\n4. Задачи\n1) Пицца из 6 кусков, съели 2. Дробь? (2/6)\n2) Какая дробь больше: 1/3 или 1/5? (1/3)\n3) 2/4 = ?/2 (1)\n4) 1/4 + 2/4 = ? (3/4)\n5) 1/2 + 1/3 = ? (5/6)\n\n5. Вопрос на выходе\nПочему 1/2 + 1/3 не равно 2/5?",
      uz: "1. Maqsad\nO'quvchilar «{topic}» mavzusini tushunadi va oddiy masalalarni xatosiz yechadi.\n\n2. Ko'p uchraydigan xatolar\n- Tepaga va pastga nima yozilishini adashtiradi.\n- Maxrajlarni qo'shib yuboradi.\n\n3. Daqiqalar bo'yicha reja\n0-3: sinfga savol: nonni 4 kishiga qanday teng bo'lamiz?\n3-8: doskada 8 qismli doira, 3 tasini bo'yaymiz. 3/8 ni yozamiz, surat va maxrajni belgilaymiz.\n8-13: juftlikda ishlash, 1-4 masalalar.\n13-15: javoblarni tekshirish, bitta xatoni tahlil qilish.\n\n4. Masalalar\n1) 6 bo'lakli pitsadan 2 tasi yeyildi. Kasr? (2/6)\n2) Qaysi katta: 1/3 yoki 1/5? (1/3)\n3) 2/4 = ?/2 (1)\n4) 1/4 + 2/4 = ? (3/4)\n5) 1/2 + 1/3 = ? (5/6)\n\n5. Yakuniy savol\nNega 1/2 + 1/3 2/5 ga teng emas?",
      en: "1. Goal\nStudents understand \"{topic}\" and solve simple problems without mistakes.\n\n2. Typical mistakes\n- Mixing up what goes on top and bottom.\n- Adding the denominators.\n\n3. Plan by minutes\n0-3: ask the class how to share a flatbread equally among 4 people.\n3-8: draw a circle in 8 parts, shade 3. Write 3/8 and label numerator and denominator.\n8-13: pair work, tasks 1-4.\n13-15: check answers, go over one mistake.\n\n4. Tasks\n1) A pizza of 6 slices, 2 eaten. Fraction? (2/6)\n2) Which is bigger: 1/3 or 1/5? (1/3)\n3) 2/4 = ?/2 (1)\n4) 1/4 + 2/4 = ? (3/4)\n5) 1/2 + 1/3 = ? (5/6)\n\n5. Exit question\nWhy is 1/2 + 1/3 not 2/5?"
    },
    assignment: null,

    // Local stand-in for the class endpoints when there is no server (static preview only).
    classApi(path, body) {
      if (path === "/api/class/create") return { ok: true, data: { code: "K7M2QX", className: body.className } };
      if (path === "/api/class/join") return { ok: true, data: { ok: true, className: "8-Б" } };
      if (path === "/api/progress" || path === "/api/flag") return { ok: true, data: { ok: true } };
      if (path === "/api/class/info") return { ok: true, data: { className: "8-Б", assignment: this.assignment || null } };
      if (path === "/api/class/assign") {
        this.assignment = { subject: body.subject, topic: body.topic };
        return { ok: true, data: { ok: true, assignment: this.assignment } };
      }
      if (path === "/api/class/plan") return { ok: true, data: { plan: (this.plans[lang()] || this.plans.ru).replace("{topic}", body.topic) } };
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
    paintHud();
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
        ${interestsHtml([])}
        <label class="field"><span>${esc(t("welcome.code"))}</span>
          <input class="input" name="code" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="${esc(t("welcome.codePh"))}"></label>
        <p class="small" id="werr" style="color:var(--bad);margin:0" role="alert"></p>
        <button class="btn primary block" type="submit">${esc(t("welcome.start"))}</button>
      </form>`));
    const form = $view.querySelector("#wf");
    const interests = [];
    bindInterests(form, interests);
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
      const profile = { name: name.slice(0, 40), grade, lang: state.lang, studentId: uid(), classCode: "", className: "", interests: interests.slice() };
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

  function interestsHtml(selected) {
    return `<div class="field"><span class="lbl">${esc(t("interests.title"))}</span>
      <div class="chips" id="ints">${INTERESTS.map((x) => `<button type="button" class="chip" data-int="${esc(x.id)}" aria-pressed="${selected.includes(x.id)}">${esc(x.name[lang()])}</button>`).join("")}</div>
      <span class="small muted">${esc(t("interests.hint"))}</span></div>`;
  }

  function bindInterests(root, selected) {
    root.querySelector("#ints").addEventListener("click", (e) => {
      const b = e.target.closest("[data-int]");
      if (!b) return;
      const id = b.dataset.int;
      const i = selected.indexOf(id);
      if (i >= 0) selected.splice(i, 1);
      else if (selected.length < 3) selected.push(id);
      for (const x of root.querySelectorAll("[data-int]")) x.setAttribute("aria-pressed", String(selected.includes(x.dataset.int)));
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
      slices += `<path d="M${cx} ${cy}L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z" fill="${on ? "#fb923c" : "transparent"}" stroke="#f8fafc" stroke-width="3"/>`;
      if (on) {
        const am = (a1 + a2) / 2;
        slices += `<circle cx="${(cx + r * 0.6 * Math.cos(am)).toFixed(1)}" cy="${(cy + r * 0.6 * Math.sin(am)).toFixed(1)}" r="6" fill="#fff4e6" opacity=".9"/>`;
      }
    }
    return `<svg class="board-pic" viewBox="0 0 360 224" role="img" aria-label="3/8">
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
    const st = state.stats;
    const dayXp = st.lastDay === isoDay(today()) ? st.dayXp : 0;
    $view.appendChild(h(`
      <h1 class="chalk-h">${esc(t("home.hi", { name: p.name }))}</h1>
      <p class="lead">${esc(t("streak.goal", { x: dayXp, goal: DAILY_GOAL }))} · ${esc(t("streak.days", { n: currentStreak() }))}</p>
      <div class="ask-big">
        <p class="ask-title">${esc(t("home.askBig"))}</p>
        ${composerHtml("askf")}
      </div>
      <div id="assign"></div>
      <a class="cta" href="#/gaps"><span class="cta-ico">${icon("compass")}</span><span class="body"><b>${esc(t("gaps.cta"))}</b><span>${esc(t("gaps.ctaSub"))}</span></span><span class="go">›</span></a>
      ${due.length ? `<h2>${icon("repeat")}${esc(t("home.review"))}</h2><div class="list">${due.map((x) => topicItem(x, "due")).join("")}</div>` : ""}
      ${recent.length ? `<h2>${esc(t("home.continue"))}</h2><div class="list">${recent.map((x) => topicItem(x)).join("")}</div>` : ""}
      <h2>${esc(t("home.subjects"))}</h2>
      <div class="subjects">${subj}</div>`));
    const form = $view.querySelector("#askf");
    form.elements.m.placeholder = t("home.askPh");
    bindComposer(form, (text, image, thumb) => {
      const q = text.trim() || t("photo.msg");
      openTopic("other", image ? t("board.photo") + ": " + (text.trim() || new Date().toLocaleDateString()) : q.length > 60 ? q.slice(0, 57) + "…" : q, q, image ? { data: image, thumb } : null);
    });
    showAssignment(p);
  }

  function showAssignment(p) {
    const box = $view.querySelector("#assign");
    if (!box || !p.classCode) return;
    const paint = (a) => {
      if (!a || !a.topic) { box.innerHTML = ""; return; }
      const s = subjectById(a.subject);
      box.innerHTML = `<button class="item assign" type="button"><span class="emoji" style="--tint:${s.tint}">${subjIcon(s)}</span><span class="body"><span class="meta">${esc(t("home.assignment"))}</span><span class="title">${esc(a.topic)}</span></span><span class="go">›</span></button>`;
      box.querySelector("button").addEventListener("click", () => openTopic(s.id, a.topic));
    };
    paint(p.assignment);
    api.post("/api/class/info", { code: p.classCode }).then((res) => {
      if (!res.ok) return;
      p.assignment = res.data.assignment || null;
      save();
      if (document.body.contains(box)) paint(p.assignment);
    });
  }

  function openTopic(subject, topic, firstQuestion, image) {
    const key = topicKey(subject, topic);
    if (!state.topics[key]) {
      state.topics[key] = { subject, topic: topic.trim().slice(0, 100), box: 0, due: "", last: null, attempts: 0, msgs: [], created: Date.now(), updated: Date.now() };
    }
    const tp = state.topics[key];
    if (firstQuestion) {
      tp.msgs.push({ role: "user", content: firstQuestion.slice(0, 2000), thumb: image ? image.thumb : undefined });
      tp.pending = "chat";
      pendingImage = image || null;
      award(2);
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

  // ---------------- lesson: full-screen board with floating controls ----------------

  let pendingImage = null; // photo picked on the home screen, sent with the first request

  function viewLearn(key) {
    const tp = state.topics[key];
    if (!tp) {
      go("#/home");
      return;
    }
    document.body.classList.add("in-lesson");
    const subj = subjectById(tp.subject);
    $view.innerHTML = "";
    $view.appendChild(h(`
      <section class="lesson">
        <div class="board" id="board" aria-live="polite"></div>
        <div class="fl-top">
          <button class="fab" type="button" id="back" aria-label="${esc(t("back"))}">${icon("back")}</button>
          <div class="pill t-pill"><b>${esc(tp.topic)}</b><span>${esc(subj.name[lang()])} · <span id="lvl">${dots(tp.box || 0)}</span>${api.demo ? ` · <span class="demo-tag">${esc(t("demo.short"))}</span>` : ""}</span></div>
          <button class="fab" type="button" id="hist" aria-label="${esc(t("board.history"))}">${icon("book")}</button>
        </div>
        <div class="dock" id="dock">
          <div class="loader hidden" id="loader"><span class="typing"><i></i><i></i><i></i></span>${esc(t("board.preparing"))}</div>
          <div class="ask-card hidden" id="askcard"><span class="lbl">${esc(t("board.question"))}</span><p id="askq"></p></div>
          <p class="caption" id="cap"></p>
          <div class="player" id="player">
            <button class="fab sm" type="button" data-p="prev" aria-label="${esc(t("board.prev"))}">${icon("back")}</button>
            <button class="fab sm" type="button" data-p="toggle" id="pp" aria-label="${esc(t("board.pause"))}">${icon("pause")}</button>
            <button class="fab sm" type="button" data-p="replay" aria-label="${esc(t("board.replay"))}">${icon("repeat")}</button>
            <button class="fab sm" type="button" data-p="next" aria-label="${esc(t("board.next"))}">${icon("fwd")}</button>
            <span class="count" id="cnt"></span>
            <span class="spacer"></span>
            <button class="fab sm" type="button" data-p="sound" id="snd" aria-pressed="${state.stats.sound}" aria-label="${esc(t("board.sound"))}">${icon(state.stats.sound ? "volume" : "mute")}</button>
            <button class="fab sm" type="button" data-p="flag" id="flg" aria-label="${esc(t("learn.flag"))}">${icon("flag")}</button>
          </div>
          <div class="chips" id="acts">
            <button class="chip" data-mode="simpler">${icon("help")}${esc(t("learn.simpler"))}</button>
            <button class="chip" data-mode="hint" id="hintchip">${icon("bulb")}<span>${esc(t("learn.hint"))}</span></button>
            <button class="chip" data-mode="example">${icon("pencil")}${esc(t("learn.example"))}</button>
            <button class="chip" data-mode="deeper">${icon("layers")}${esc(t("learn.deeper"))}</button>
            <button class="chip accent" data-act="check">${icon("check")}${esc(t("learn.check"))}</button>
          </div>
          ${composerHtml("cf")}
        </div>
      </section>`));

    const boardEl = $view.querySelector("#board");
    const cap = $view.querySelector("#cap");
    const cnt = $view.querySelector("#cnt");
    const askcard = $view.querySelector("#askcard");
    const loader = $view.querySelector("#loader");
    const form = $view.querySelector("#cf");
    let busy = false;
    let hints = 0; // hint ladder: hint -> bigger hint -> full solution
    const hintModes = ["hint", "hint2", "solve"];
    let shownIndex = -1; // which assistant message is on the board
    const lastUser = () => {
      for (let i = shownIndex - 1; i >= 0; i--) if (tp.msgs[i].role === "user") return tp.msgs[i];
      return null;
    };

    const player = new BOARD.Player({
      board: boardEl,
      caption: cap,
      speak: (text) => (state.stats.sound ? speakText(text) : null),
      prelude: () => {
        const u = lastUser();
        if (!u) return null;
        const note = document.createElement("div");
        note.className = "sticky";
        note.innerHTML = `<span class="who">${esc(t("board.you"))}</span>${u.thumb ? `<img src="${esc(u.thumb)}" alt="${esc(t("board.photo"))}">` : ""}<span>${esc(u.content)}</span>`;
        return note;
      },
      onState: (s) => {
        cnt.textContent = s.count ? t("board.step", { k: s.k + 1, n: s.count }) : "";
        const pp = $view.querySelector("#pp");
        pp.innerHTML = icon(s.playing ? "pause" : "play");
        pp.setAttribute("aria-label", t(s.playing ? "board.pause" : "board.play"));
        const showQ = s.done && s.check && s.check.q;
        askcard.classList.toggle("hidden", !showQ);
        if (showQ) $view.querySelector("#askq").textContent = s.check.q;
        if (s.done && shownIndex === lastAssistantIndex() && !tp.msgs[shownIndex].watched) {
          tp.msgs[shownIndex].watched = true;
          award(3);
          save();
        }
      }
    });
    if (state.stats.sound && typeof speechSynthesis === "undefined") state.stats.sound = false;

    function lastAssistantIndex() {
      for (let i = tp.msgs.length - 1; i >= 0; i--) if (tp.msgs[i].role === "assistant") return i;
      return -1;
    }

    function show(i, autoplay) {
      const m = tp.msgs[i];
      if (!m || m.role !== "assistant") return;
      shownIndex = i;
      askcard.classList.add("hidden");
      player.load(BOARD.normalize(m.script), autoplay);
    }

    function empty() {
      boardEl.innerHTML = `<div class="flow"><div class="b-title">${esc(tp.topic)}</div><p class="b-w b-note">${esc(t("board.empty"))}</p></div>`;
    }

    cleanup = () => {
      player.token++;
      player.playing = false;
      if (window.speechSynthesis) speechSynthesis.cancel();
      stopVoice();
      for (const s of document.querySelectorAll(".sheet-wrap")) s.remove();
      window.removeEventListener("resize", onResize);
    };
    let rz;
    const onResize = () => { clearTimeout(rz); rz = setTimeout(() => player.redraw(), 200); };
    window.addEventListener("resize", onResize);

    function setBusy(on) {
      busy = on;
      loader.classList.toggle("hidden", !on);
      for (const b of $view.querySelectorAll("#acts button, #cf button, #player button")) b.disabled = on;
    }

    function paintHint() {
      const mode = hintModes[Math.min(hints, 2)];
      const c = $view.querySelector("#hintchip");
      c.dataset.mode = mode;
      c.innerHTML = icon(mode === "solve" ? "book" : "bulb") + "<span>" + esc(t("learn." + mode)) + "</span>";
    }

    async function ask(mode, image) {
      if (busy) return;
      setBusy(true);
      askcard.classList.add("hidden");
      const history = tp.msgs
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.role === "assistant" ? BOARD.scriptToText(BOARD.normalize(m.script)) : m.content }));
      try {
        const script = await api.board({
          lang: lang(), grade: state.profile.grade, subject: tp.subject, topic: tp.topic, mode,
          interests: state.profile.interests || [], messages: history, image: image || undefined
        });
        tp.msgs.push({ role: "assistant", script });
        if (tp.msgs.length > MAX_MSGS) tp.msgs = tp.msgs.slice(-MAX_MSGS);
        delete tp.pending;
        tp.updated = Date.now();
        save();
        setBusy(false);
        show(tp.msgs.length - 1, true);
      } catch (e) {
        setBusy(false);
        const code = e && e.message;
        cap.innerHTML = `${esc(I18N[lang()]["err." + code] ? t("err." + code) : t("learn.error"))} <button class="linkbtn" type="button" id="retry">${esc(t("learn.retry"))}</button>`;
        cap.querySelector("#retry").addEventListener("click", () => ask(mode, image));
      }
    }

    function sendUser(text, mode, image, thumb) {
      if (busy || (!text.trim() && !image)) return;
      tp.msgs.push({ role: "user", content: (text.trim() || t("photo.msg")).slice(0, 2000), thumb: thumb || undefined });
      save();
      award(2);
      ask(mode || "chat", image);
    }

    $view.querySelector("#player").addEventListener("click", (e) => {
      const b = e.target.closest("[data-p]");
      if (!b || busy) return;
      const p = b.dataset.p;
      if (p === "sound") {
        state.stats.sound = !state.stats.sound && typeof speechSynthesis !== "undefined";
        if (!state.stats.sound && window.speechSynthesis) speechSynthesis.cancel();
        save();
        b.innerHTML = icon(state.stats.sound ? "volume" : "mute");
        b.setAttribute("aria-pressed", String(state.stats.sound));
        return;
      }
      if (p === "flag") {
        const m = tp.msgs[shownIndex];
        if (m && !m.flagged) {
          m.flagged = true;
          save();
          api.post("/api/flag", { lang: lang(), subject: tp.subject, topic: tp.topic, answer: JSON.stringify(m.script).slice(0, 3000) });
        }
        toast(t("learn.flagged"));
        return;
      }
      if (!player.script) return;
      if (window.speechSynthesis) speechSynthesis.cancel();
      if (p === "toggle") player.toggle();
      else {
        player.playing = true;
        player[p]();
      }
    });

    $view.querySelector("#acts").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || busy) return;
      if (b.dataset.act === "check") {
        return openQuiz(tp, (txt) => sendUser(txt, "chat"), () => {
          $view.querySelector("#lvl").innerHTML = dots(tp.box || 0);
        });
      }
      const mode = b.dataset.mode;
      if (hintModes.includes(mode)) hints = mode === "solve" ? 0 : hints + 1;
      else hints = 0;
      sendUser(t("learn." + mode + "Msg"), mode);
      paintHint();
    });

    $view.querySelector("#askcard").addEventListener("click", () => form.elements.m.focus());
    $view.querySelector("#back").addEventListener("click", () => go("#/home"));
    $view.querySelector("#hist").addEventListener("click", () => openHistory(tp, (i) => show(i, true)));

    bindComposer(form, (text, image, thumb) => {
      hints = 0;
      paintHint();
      sendUser(text, "chat", image, thumb);
    });

    const li = lastAssistantIndex();
    if (tp.pending) {
      empty();
      const img = pendingImage;
      pendingImage = null;
      ask(tp.pending, img && img.data);
    } else if (li >= 0) show(li, false);
    else empty();
  }

  // Floating input: photo, text, voice, send. Shared by the home screen and the board.
  function composerHtml(id) {
    return `<form class="composer" id="${id}">
      <label class="fab sm cam" aria-label="${esc(t("photo.add"))}">${icon("camera")}<input type="file" accept="image/*" capture="environment" hidden></label>
      <div class="field-wrap"><div class="thumb hidden"><img alt=""><button type="button" class="x" aria-label="${esc(t("photo.remove"))}">${icon("close")}</button></div>
        <textarea class="input" name="m" rows="1" maxlength="2000" placeholder="${esc(t("learn.ph"))}"></textarea></div>
      <button class="fab sm mic" type="button" aria-label="${esc(t("voice.start"))}">${icon("mic")}</button>
      <button class="fab primary send" type="submit" aria-label="${esc(t("learn.send"))}">${icon("send")}</button>
    </form>`;
  }

  function bindComposer(form, onSend) {
    const ta = form.elements.m;
    const file = form.querySelector("input[type=file]");
    const thumbBox = form.querySelector(".thumb");
    let img = null;
    const clearImg = () => {
      img = null;
      thumbBox.classList.add("hidden");
      file.value = "";
    };
    file.addEventListener("change", async () => {
      const f = file.files && file.files[0];
      if (!f) return;
      if (!api.offline && !api.health.photos) {
        toast(t("photo.off"));
        clearImg();
        return;
      }
      try {
        img = await shrinkImage(f);
        thumbBox.querySelector("img").src = img.thumb;
        thumbBox.classList.remove("hidden");
      } catch (e) {
        clearImg();
        toast(t("err.generic"));
      }
    });
    thumbBox.querySelector(".x").addEventListener("click", clearImg);
    form.querySelector(".mic").addEventListener("click", (e) => toggleVoice(ta, e.currentTarget));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = ta.value;
      if (!v.trim() && !img) return;
      const picked = img;
      ta.value = "";
      ta.style.height = "";
      clearImg();
      stopVoice();
      onSend(v, picked && picked.data, picked && picked.thumb);
    });
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(hover: hover)").matches) {
        e.preventDefault();
        form.requestSubmit();
      }
    });
    ta.addEventListener("input", () => {
      ta.style.height = "auto";
      ta.style.height = Math.min(120, ta.scrollHeight) + "px";
    });
  }

  // Phone photos are large: scale to 1280px JPEG for the model and a 220px thumbnail for the board.
  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const im = new Image();
      im.onload = () => {
        const draw = (max, q) => {
          const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(im.naturalWidth * k));
          c.height = Math.max(1, Math.round(im.naturalHeight * k));
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
          return c.toDataURL("image/jpeg", q);
        };
        try {
          resolve({ data: draw(1280, 0.82), thumb: draw(220, 0.6) });
        } catch (e) {
          reject(e);
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
      im.src = url;
    });
  }

  let rec = null;
  function toggleVoice(ta, btn) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast(t("voice.off"));
      return;
    }
    if (rec) {
      stopVoice();
      return;
    }
    rec = new SR();
    rec.lang = { ru: "ru-RU", uz: "uz-UZ", en: "en-US" }[lang()];
    rec.interimResults = true;
    const base = ta.value ? ta.value.trim() + " " : "";
    rec.onresult = (e) => {
      let s = "";
      for (const r of e.results) s += r[0].transcript;
      ta.value = base + s;
    };
    rec.onend = () => { btn.classList.remove("rec"); rec = null; };
    rec.onerror = rec.onend;
    btn.classList.add("rec");
    try { rec.start(); } catch (e) { rec = null; btn.classList.remove("rec"); toast(t("voice.off")); }
  }

  function stopVoice() {
    if (rec) {
      try { rec.stop(); } catch (e) { /* ignore */ }
      rec = null;
    }
  }

  function speakText(text) {
    return new Promise((resolve) => {
      const s = window.speechSynthesis;
      if (!s) return resolve();
      s.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = { ru: "ru-RU", uz: "uz-UZ", en: "en-US" }[lang()];
      const voice = s.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(lang()));
      if (voice) u.voice = voice;
      u.onend = u.onerror = () => resolve();
      s.speak(u);
      setTimeout(resolve, 20000);
    });
  }

  function openHistory(tp, onPick) {
    const wrap = document.createElement("div");
    wrap.className = "sheet-wrap";
    const rows = tp.msgs
      .map((m, i) => {
        if (m.role === "user") return `<div class="h-you">${esc(m.content)}</div>`;
        if (m.role === "event") return `<div class="event ${m.low ? "low" : ""}"><span>${icon("check")}${esc(m.content)}</span></div>`;
        const s = BOARD.normalize(m.script);
        return `<button class="item h-toni" type="button" data-i="${i}"><span class="emoji">${icon("play")}</span><span class="body"><span class="title">${esc(s.title || s.steps[0].say)}</span><span class="meta">${esc(t("board.step", { k: 1, n: s.steps.length }))}</span></span></button>`;
      })
      .join("");
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="row"><b style="flex:1">${esc(t("board.history"))}</b><button class="btn ghost" type="button" data-x aria-label="×">${icon("close")}</button></div><div class="list" style="margin-top:12px">${rows || ""}</div></div>`;
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    wrap.addEventListener("click", (e) => {
      if (e.target === wrap || e.target.closest("[data-x]")) return close();
      const b = e.target.closest("[data-i]");
      if (b) {
        close();
        onPick(Number(b.dataset.i));
      }
    });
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
        award(5 * score + 2);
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
    const pre = wrap.querySelector("pre, .plan");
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
        award(10);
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
      const d = res.data;
      const pin = openf.elements.pin.value;
      out.innerHTML = renderReport(d);
      out.querySelector("#rf").addEventListener("click", loadReport);
      const grades = d.students.map((x) => x.grade).sort((a, b) => a - b);
      const grade = grades.length ? grades[Math.floor(grades.length / 2)] : 8;
      out.onclick = async (e) => {
        const pb = e.target.closest("[data-plan]");
        const ab = e.target.closest("[data-assign]");
        if (!pb && !ab) return;
        const x = d.topics[Number((pb || ab).dataset.plan || (pb || ab).dataset.assign)];
        const btn = pb || ab;
        btn.disabled = true;
        if (ab) {
          const r = await api.post("/api/class/assign", { code, pin, subject: x.subject, topic: x.topic });
          btn.disabled = false;
          toast(r.ok ? t("teacher.assigned", { topic: x.topic }) : errText(r.error));
          return;
        }
        const r = await api.post("/api/class/plan", { code, pin, subject: x.subject, topic: x.topic, grade, avg: x.avg, students: x.students, lang: lang() });
        btn.disabled = false;
        if (!r.ok) { toast(errText(r.error)); return; }
        showPlan(t("teacher.planTitle", { topic: x.topic }), r.data.plan);
      };
    }
    openf.addEventListener("submit", (e) => { e.preventDefault(); loadReport(); });
  }

  function showPlan(title, text) {
    const wrap = document.createElement("div");
    wrap.className = "sheet-wrap";
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">
      <div class="row"><b style="flex:1">${esc(title)}</b><button class="btn ghost" type="button" data-x aria-label="×">${icon("close")}</button></div>
      <div class="plan">${md(text)}</div>
      <button class="btn primary block" type="button" id="cp">${icon("copy")}${esc(t("teacher.copy"))}</button></div>`;
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    wrap.addEventListener("click", (e) => { if (e.target === wrap || e.target.closest("[data-x]")) close(); });
    wrap.querySelector("#cp").addEventListener("click", () => {
      try {
        navigator.clipboard.writeText(title + "\n\n" + text).then(() => toast(t("teacher.copied")), () => selectReport(wrap));
      } catch (e) {
        selectReport(wrap);
      }
    });
  }

  function renderReport(d) {
    const scores = d.topics.map((x) => x.avg);
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const color = (v) => (v < 60 ? "var(--bad)" : v < 80 ? "var(--warm)" : "var(--ok)");
    const gaps = d.topics.length
      ? `<div class="list">${d.topics.map((x, i) => `
          <div class="card">
            <div class="row"><b style="flex:1">${esc(x.topic)}</b><b style="color:${color(x.avg)}">${x.avg}%</b></div>
            <div class="bar" style="margin:8px 0 6px"><i style="width:${x.avg}%;background:${color(x.avg)}"></i></div>
            <div class="small muted">${esc(t("teacher.students"))}: ${x.students}${x.struggling.length ? " · " + esc(t("teacher.struggling", { names: x.struggling.join(", ") })) : ""}</div>
            <div class="row" style="margin-top:10px;flex-wrap:wrap">
              <button class="btn sm" type="button" data-plan="${i}">${icon("book")}${esc(t("teacher.plan"))}</button>
              <button class="btn sm" type="button" data-assign="${i}">${icon("send")}${esc(t("teacher.assign"))}</button>
            </div>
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
        ${interestsHtml(p.interests || [])}
        <p class="small" id="serr" style="color:var(--bad);margin:0" role="alert"></p>
        <button class="btn primary block" type="submit">${esc(t("settings.save"))}</button>
      </form>
      <p class="small muted" style="margin:16px 4px">${esc(t("settings.about"))}</p>
      <button class="btn danger block" type="button" id="reset">${esc(t("settings.reset"))}</button>`));
    const ints = (p.interests || []).slice();
    bindInterests($view.querySelector("#sf"), ints);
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
      p.interests = ints.slice();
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
