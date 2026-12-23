/* MTLI tutor app: student tutor chat, checks with spaced review, teacher class view. No build step. */
(function () {
  "use strict";

  const I18N = window.MTLI_I18N;
  const SUBJECTS = window.MTLI_SUBJECTS;
  const INTERESTS = window.MTLI_INTERESTS;
  const RIDDLES = window.MTLI_RIDDLES || [];
  const VERSION = "2026.12.23-2"; // bump when any file in public/ changes: it renames cached files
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
    let s = (I18N[lang()] && I18N[lang()][key]) || (I18N.ru && I18N.ru[key]) || key;
    if (vars) for (const k in vars) s = s.split("{" + k + "}").join(String(vars[k]));
    return s;
  }

  // ---------------- lazy files ----------------
  // The first screen needs only i18n.js, one language file, styles.css and this file.
  // The board engine, the mascot, the voice call and demo answers load when they are first needed.
  const LAZY = {
    board: ["board.js", () => window.MTLI_BOARD],
    mascot: ["mascot.js", () => window.MTLI_MASCOT],
    call: ["call.js", () => window.MTLI_CALL],
    demo: ["demo.js", () => window.MTLI_DEMO],
    ru: ["lang/ru.js", () => I18N.ru],
    uz: ["lang/uz.js", () => I18N.uz],
    en: ["lang/en.js", () => I18N.en]
  };
  const loading = {};

  function need(name) {
    const [file, ready] = LAZY[name];
    if (ready()) return Promise.resolve(ready());
    if (!loading[name]) {
      loading[name] = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = file + "?v=" + VERSION;
        s.async = true;
        s.onload = () => (ready() ? resolve(ready()) : reject(new Error("load")));
        s.onerror = () => { delete loading[name]; reject(new Error("load")); };
        document.head.appendChild(s);
      });
    }
    return loading[name];
  }

  // Warm the cache for the lesson screen once the first screen is shown and the phone is idle.
  function prefetch(names) {
    const run = () => names.forEach((n) => need(n).catch(() => {}));
    if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 4000 });
    else setTimeout(run, 1500);
  }

  let DEMO = null;
  async function demo() {
    if (!DEMO) DEMO = (await need("demo"))(lang);
    return DEMO;
  }

  const B = () => window.MTLI_BOARD;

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

  // Streak shield: one missed day per week doesn't break the streak, so a sick day isn't a punishment.
  function weekOf(iso) {
    const d = new Date(iso + "T00:00:00");
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return isoDay(d);
  }

  function shieldFree() {
    return state.stats.shieldWeek !== weekOf(isoDay(today()));
  }

  function currentStreak() {
    const st = state.stats;
    if (!st.lastDay) return 0;
    const gap = -daysUntil(st.lastDay);
    return gap <= 1 || (gap === 2 && shieldFree()) ? st.streak : 0;
  }

  function award(n) {
    const st = state.stats;
    const day = isoDay(today());
    if (st.lastDay !== day) {
      const gap = st.lastDay ? -daysUntil(st.lastDay) : 99;
      if (gap === 2 && shieldFree()) {
        st.shieldWeek = weekOf(day);
        toast(t("streak.shield"));
      }
      st.streak = gap === 1 || (gap === 2 && st.shieldWeek === weekOf(day)) ? st.streak + 1 : 1;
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
      if (this.offline) return (await demo()).classApi(path, body);
      try {
        const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = await r.json().catch(() => ({}));
        return r.ok ? { ok: true, data } : { ok: false, error: data.error || "generic" };
      } catch (e) {
        return { ok: false, error: "generic" };
      }
    },

    // One tutor reply = one board script. The page repairs whatever the model got wrong.
    // The answer streams in: onPartial gets the steps finished so far, so the board starts
    // drawing step 1 while the model is still writing step 3.
    async board(payload, onPartial) {
      const BOARD = await need("board");
      if (this.demo) {
        const full = BOARD.normalize(await (await demo()).board(payload));
        if (onPartial && full.steps.length > 1) {
          onPartial({ title: full.title, steps: full.steps.slice(0, 1) });
          await new Promise((r) => setTimeout(r, 250));
        }
        return full;
      }
      if (this.offline) throw new Error("generic");
      let r;
      try {
        r = await fetch("/api/board", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, stream: Boolean(onPartial) }) });
      } catch (e) {
        throw new Error("generic");
      }
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || "generic");
      }
      if ((r.headers.get("Content-Type") || "").includes("application/json") || !r.body || !onPartial) return BOARD.normalize(await r.json());
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let text = "";
      let shown = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        const part = BOARD.partial(text);
        if (part.steps.length > shown) {
          shown = part.steps.length;
          onPartial(BOARD.normalize(part));
        }
      }
      const parsed = BOARD.extractJson(text);
      if (parsed && Array.isArray(parsed.steps) && parsed.steps.length) return BOARD.normalize(parsed);
      if (shown) return BOARD.normalize(BOARD.partial(text));
      // The stream was unusable: ask again without streaming, so the server can try the next model.
      const res = await this.post("/api/board", payload);
      if (!res.ok) throw new Error(res.error || "generic");
      return BOARD.normalize(res.data);
    },

    async quiz(payload) {
      if (this.demo) return (await demo()).quiz(payload.kind);
      const res = await this.post("/api/quiz", payload);
      if (!res.ok || !res.data.questions) throw new Error(res.error || "generic");
      return res.data.questions;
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
    const noNet = typeof navigator !== "undefined" && navigator.onLine === false;
    if (api.demo && r !== "welcome") $view.appendChild(h('<div class="banner">' + esc(t(noNet ? "offline" : "demo")) + "</div>"));

    document.body.classList.toggle("in-call", r === "call");
    const views = { welcome: viewWelcome, home: viewHome, subject: viewSubject, learn: viewLearn, gaps: viewGaps, progress: viewProgress, teacher: viewTeacher, settings: viewSettings, call: viewCall };
    (views[r] || viewHome)(arg ? decodeURIComponent(arg) : "");

    for (const a of document.querySelectorAll("#nav a")) {
      a.setAttribute("aria-current", a.dataset.route === r || ((r === "subject" || r === "gaps") && a.dataset.route === "home") ? "page" : "false");
    }
    document.getElementById("nav").classList.toggle("hidden", r === "welcome" || r === "call");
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
    const hour = new Date().getHours();
    const greet = hour < 12 ? "greet.morning" : hour < 18 ? "greet.day" : "greet.evening";
    const last = all.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0))[0];
    const riddle = riddleOfDay();
    const best = st.best;
    const goalDone = st.goalHit === isoDay(today());
    $view.appendChild(h(`
      <div class="home-hero">
        <div id="hm" class="hm-slot" role="button" tabindex="0" aria-label="${esc(t("call.card"))}"></div>
        <div class="t">
          <h1 class="chalk-h">${esc(t(greet, { name: p.name }))}</h1>
          <p>${esc(last ? t("greet.last", { topic: last.topic }) : t("greet.new"))}</p>
        </div>
      </div>
      <p class="lead">${esc(t("streak.goal", { x: dayXp, goal: DAILY_GOAL }))} · ${esc(t("streak.days", { n: currentStreak() }))}</p>
      ${goalDone ? `<p class="rest">${esc(t("rest.goalDone"))}</p>` : ""}
      <div class="duo">
        ${riddle ? `<button class="mini riddle" type="button" id="riddle"><span class="k">${icon("help")}${esc(t("riddle.title"))}</span><b>${esc(riddle.q[lang()])}</b><span class="small">${esc(t("riddle.open"))} ›</span></button>` : ""}
        <button class="mini challenge" type="button" id="chal"><span class="k">${icon("flame")}${esc(t("challenge.title"))}</span><b>${esc(t("challenge.sub"))}</b><span class="small muted">${best ? esc(t("challenge.best", best)) : esc(t("challenge.go")) + " ›"}</span></button>
        <a class="mini call-card" href="#/call"><span class="k">${icon("mic")}${esc(t("call.title"))}</span><b>${esc(t("call.card"))}</b><span class="small">${esc(t("call.cardSub"))}</span></a>
      </div>
      <div id="team"></div>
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
    const rb = $view.querySelector("#riddle");
    if (rb) rb.addEventListener("click", () => openTopic(riddle.subject, t("riddle.title") + ": " + riddle.topic[lang()], riddle.q[lang()], null, "riddle"));
    $view.querySelector("#chal").addEventListener("click", openChallenge);
    const slot = $view.querySelector("#hm");
    slot.addEventListener("click", () => go("#/call"));
    slot.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go("#/call"); } });
    need("mascot").then((M) => {
      if (!document.body.contains(slot) || slot.firstChild) return;
      const m = new M.Mascot(slot, 92);
      m.set(goalDone ? "proud" : hour >= 21 ? "calm" : "curious");
    }, () => {});
  }

  // One riddle per day, the same for everyone that day, so friends can talk about it.
  function riddleOfDay() {
    if (!RIDDLES.length) return null;
    if (api.demo) return RIDDLES[0]; // the demo has a prepared board for the first riddle only
    const n = Math.floor(today().getTime() / 86400000);
    return RIDDLES[((n % RIDDLES.length) + RIDDLES.length) % RIDDLES.length];
  }

  function paintTeam(team) {
    const box = $view.querySelector("#team");
    if (!box || !team || !team.goal) return;
    const pct = Math.min(100, Math.round((team.done / team.goal) * 100));
    box.innerHTML = `<div class="card team"><b>${icon("users")} ${esc(t("team.title"))}</b>
      <div class="bar progressbar"><i style="width:${pct}%"></i></div>
      <span class="small muted">${esc(t("team.progress", { done: team.done, goal: team.goal }))}</span></div>`;
  }

  // One-minute challenge: 5 quick questions against your own best time. No leaderboard.
  function openChallenge() {
    const all = topicList().sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 3);
    const topic = all.length ? all.map((x) => x.topic).join(", ") : "";
    let started = 0;
    let tick = 0;
    runQuizSheet({
      title: t("challenge.title"),
      timer: () => (started ? Math.round((Date.now() - started) / 1000) : 0),
      load: async () => {
        const qs = api.demo
          ? await (await demo()).quiz("challenge")
          : await api.quiz({ lang: lang(), grade: state.profile.grade, subject: all.length ? all[0].subject : "math", topic: topic || "basics", count: 5 });
        started = Date.now();
        tick = setInterval(() => {
          const el = document.querySelector(".sheet .timer");
          if (el) el.textContent = Math.round((Date.now() - started) / 1000) + " s";
          else clearInterval(tick);
        }, 500);
        return qs;
      },
      onFinish(questions, answers, sheet, close) {
        clearInterval(tick);
        const total = questions.length;
        const score = questions.reduce((n, q, i) => n + (answers[i] === q.correct ? 1 : 0), 0);
        const secs = Math.round((Date.now() - started) / 1000);
        const st = state.stats;
        const isBest = !st.best || score > st.best.score || (score === st.best.score && secs < st.best.s);
        if (isBest) st.best = { score, total, s: secs };
        award(2 * score + 1);
        save();
        const shareText = t("challenge.shareText", { score, total, s: secs });
        sheet.innerHTML = `<div style="text-align:center">
            <div id="cm" class="cm-slot"></div>
            <div class="score">${esc(t("challenge.result", { score, total, s: secs }))}</div>
            <p style="font-weight:700">${esc(isBest ? t("challenge.newBest") : t("challenge.best", st.best))}</p>
          </div>
          <div class="stack" style="margin-top:12px">
            <button class="btn primary block" type="button" id="shr">${icon("share")}${esc(t("challenge.share"))}</button>
            <button class="btn block" type="button" id="cl">${esc(t("quiz.close"))}</button>
          </div>`;
        mountMascot(sheet.querySelector("#cm"), score === total ? "proud" : score / total < 0.6 ? "sad" : "joy");
        sheet.querySelector("#cl").addEventListener("click", close);
        sheet.querySelector("#shr").addEventListener("click", async () => {
          try {
            if (navigator.share) await navigator.share({ text: shareText });
            else { await navigator.clipboard.writeText(shareText); toast(t("teacher.copied")); }
          } catch (e) { /* cancelled */ }
        });
      }
    });
  }

  // Small Toni next to a result: shows the feeling, then moves to a steadier one.
  function mountMascot(slot, mood) {
    if (!slot) return;
    need("mascot").then((M) => {
      if (!document.body.contains(slot)) return;
      const m = new M.Mascot(slot, 84);
      m.react(mood, 1800);
    }, () => {});
  }

  function viewCall() {
    const here = current;
    $view.innerHTML = `<div class="loader"><span class="typing"><i></i><i></i><i></i></span></div>`;
    Promise.all([need("mascot"), need("call")]).then(([, C]) => {
      if (current !== here) return;
      const h = api.health || {};
      const mode = api.demo ? "demo" : h.voice && h.voice.stt ? "real" : "browser";
      const session = C.open($view, { t, esc, icon, lang: lang(), profile: state.profile, mode, health: h, onClose: () => go("#/home") });
      cleanup = () => session.close();
      window.MTLI_DEBUG.call = session;
    }, () => { $view.innerHTML = ""; toast(t("err.generic")); });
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
      if (document.body.contains(box)) {
        paint(p.assignment);
        paintTeam(res.data.team);
      }
    });
  }

  function openTopic(subject, topic, firstQuestion, image, mode) {
    const key = topicKey(subject, topic);
    if (!state.topics[key]) {
      state.topics[key] = { subject, topic: topic.trim().slice(0, 100), box: 0, due: "", last: null, attempts: 0, msgs: [], created: Date.now(), updated: Date.now() };
    }
    const tp = state.topics[key];
    if (firstQuestion) {
      tp.msgs.push({ role: "user", content: firstQuestion.slice(0, 2000), thumb: image ? image.thumb : undefined });
      tp.pending = mode || "chat";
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
    if (!B()) {
      // First lesson of the visit: fetch the board engine (about 9 KB), then draw the screen.
      $view.appendChild(h(`<div class="loader"><span class="typing"><i></i><i></i><i></i></span>${esc(t("board.preparing"))}</div>`));
      const here = current;
      need("board").then(() => { if (current === here) route(); }, () => toast(t("err.generic")));
      return;
    }
    const BOARD = B();
    const startedAt = Date.now();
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
    let restShown = false;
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
      let streamed = false;
      try {
        const script = await api.board({
          lang: lang(), grade: state.profile.grade, subject: tp.subject, topic: tp.topic, mode,
          interests: state.profile.interests || [], messages: history, image: image || undefined
        }, (part) => {
          // First steps are ready: start drawing while the rest is still being written.
          loader.classList.add("hidden");
          if (!streamed) {
            streamed = true;
            shownIndex = tp.msgs.length;
            player.streaming = true;
            player.load(part, true);
          } else player.extend(part);
        });
        tp.msgs.push({ role: "assistant", script });
        if (tp.msgs.length > MAX_MSGS) tp.msgs = tp.msgs.slice(-MAX_MSGS);
        delete tp.pending;
        tp.updated = Date.now();
        save();
        setBusy(false);
        if (streamed) {
          shownIndex = lastAssistantIndex();
          player.extend(script);
          player.endStream();
        } else show(tp.msgs.length - 1, true);
        if (!restShown && Date.now() - startedAt > 20 * 60000) {
          restShown = true;
          toast(t("rest.break"));
        }
      } catch (e) {
        player.streaming = false;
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
        const s = B().normalize(m.script);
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
        <div class="row"><b style="flex:1">${esc(opts.title)}</b>${opts.timer ? `<span class="timer">${opts.timer()} s</span>` : ""}<button class="btn ghost" type="button" data-x aria-label="×">${icon("close")}</button></div>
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
            <div id="qm" class="cm-slot"></div>
            <div class="score">${esc(t("quiz.result", { score, total }))}</div>
            <p style="margin:6px 0 4px;font-weight:600">${esc(msg)}</p>
            <p class="muted small" style="margin:0 0 6px">${dots(tp.box)} ${esc(t("progress.level", { n: tp.box }))}</p>
            <p class="muted small">${esc(t("quiz.nextReview", { when: whenText(tp.due) }))}</p>
          </div>
          <div class="stack" style="margin-top:14px">
            ${wrong.length ? `<button class="btn primary block" type="button" id="mist">${esc(t("learn.mistakes"))}</button>` : ""}
            <button class="btn block" type="button" id="cl">${esc(t("quiz.close"))}</button>
          </div>`;
        mountMascot(sheet.querySelector("#qm"), score === total ? "proud" : score / total < 0.6 ? "sad" : "joy");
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
      ${all.length ? topicMap(all) : ""}
      ${all.length ? `<div class="list">${all.map((x) => topicItem(x, isDue(x) ? "due" : "")).join("")}</div>
        <button class="btn block" type="button" id="parent" style="margin-top:16px">${esc(t("progress.parent"))}</button>` : `<div class="card muted">${esc(t("progress.empty"))}</div>`}`));
    const pb = $view.querySelector("#parent");
    if (pb) pb.addEventListener("click", () => shareParentReport(all, checks, dueN));
  }

  // Topic map: each subject is a path, each topic a dot that gets brighter as it is learned (Leitner box 0..5).
  function topicMap(all) {
    const rows = SUBJECTS.map((s) => {
      const list = all.filter((x) => x.subject === s.id).sort((a, b) => (a.created || 0) - (b.created || 0));
      if (!list.length) return "";
      const nodes = list.map((x) => `<a class="map-node" href="#/learn/${encodeURIComponent(x.key)}" style="--tint:${s.tint};--lv:${x.box || 0}" title="${esc(x.topic)}" aria-label="${esc(x.topic)}: ${esc(t("progress.level", { n: x.box || 0 }))}">${x.box || 0}</a>`);
      return `<div class="map-row"><span class="lbl">${esc(s.name[lang()])}</span><div class="map-path">${nodes.join('<span class="map-link"></span>')}</div></div>`;
    }).join("");
    return `<div class="card map"><b>${esc(t("map.title"))}</b><p class="small muted" style="margin:2px 0 0">${esc(t("map.hint"))}</p>${rows}</div>`;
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
    need(b.dataset.lang).then(route, () => toast("Network error"));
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

  Promise.all([api.check(), need(lang()).catch(() => need("ru"))]).then(() => {
    route();
    prefetch(api.demo ? ["mascot", "board", "demo"] : ["mascot", "board"]);
  });

  // Offline shell: the app opens without internet and on a weak connection loads from the phone.
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }

  window.MTLI_DEBUG = { api, getState: () => state, md, applyResult, demo, need, award };
})();
