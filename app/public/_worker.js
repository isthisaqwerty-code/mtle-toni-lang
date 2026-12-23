// MTLI tutor app: Cloudflare Pages advanced-mode worker.
//
// Environment (set in Cloudflare Pages > Settings > Variables and Secrets):
//   CEREBRAS_API_KEY    secret, main AI provider (at least one of the two keys is needed)
//   GROQ_API_KEY        secret, fallback AI provider; also reads photos of problems
//   CEREBRAS_MODEL      optional, overrides the first Cerebras model id
//   GROQ_MODEL          optional, overrides the first Groq model id
//   GROQ_VISION_MODEL   optional, overrides the model that reads photos (default qwen/qwen3.8-27b)
// Binding (Settings > Bindings):
//   MTLI_KV             optional KV namespace; turns on classes, the teacher view and flagged answers

const CEREBRAS_URL = "https://api.cerebras.ai/v1/chat/completions";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

function providers(env) {
  const list = [];
  const add = (name, url, key, model, extra) => {
    if (!model) return;
    if (list.some((p) => p.url === url && p.model === model)) return;
    list.push({ name, url, key, model, extra: extra || {} });
  };
  const low = { reasoning_effort: "low" };
  add("cerebras", CEREBRAS_URL, "CEREBRAS_API_KEY", env.CEREBRAS_MODEL, /gpt-oss/.test(env.CEREBRAS_MODEL || "") ? low : {});
  add("cerebras", CEREBRAS_URL, "CEREBRAS_API_KEY", "gpt-oss-120b", low);
  add("cerebras", CEREBRAS_URL, "CEREBRAS_API_KEY", "qwen-3.8-27b");
  add("groq", GROQ_URL, "GROQ_API_KEY", env.GROQ_MODEL, /gpt-oss/.test(env.GROQ_MODEL || "") ? low : {});
  add("groq", GROQ_URL, "GROQ_API_KEY", "openai/gpt-oss-120b", low);
  add("groq", GROQ_URL, "GROQ_API_KEY", "llama-3.3-70b-versatile");
  return list.filter((p) => Boolean(env[p.key]));
}

// Models that can read an image (Groq docs, Dec 2026: qwen/qwen3.8-27b takes base64 images).
function visionProviders(env) {
  const list = [];
  if (env.GROQ_API_KEY) {
    if (env.GROQ_VISION_MODEL) list.push({ name: "groq", url: GROQ_URL, key: "GROQ_API_KEY", model: env.GROQ_VISION_MODEL, extra: {} });
    if (env.GROQ_VISION_MODEL !== "qwen/qwen3.8-27b") list.push({ name: "groq", url: GROQ_URL, key: "GROQ_API_KEY", model: "qwen/qwen3.8-27b", extra: {} });
  }
  return list;
}

// ---------- small helpers ----------

const LANG_NAMES = { ru: "Russian", uz: "Uzbek (Latin script only)", en: "English" };
const SUBJECTS = ["math", "physics", "chemistry", "biology", "english", "informatics", "history", "exam", "other"];
const INTERESTS = ["football", "video games", "music", "cooking", "cars", "cartoons and anime", "phones and gadgets", "drawing", "sport", "space"];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function str(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

function pickLang(v) {
  return Object.prototype.hasOwnProperty.call(LANG_NAMES, v) ? v : "ru";
}

function pickGrade(v) {
  const g = Number.parseInt(v, 10);
  return Number.isInteger(g) && g >= 1 && g <= 11 ? g : 8;
}

function pickSubject(v) {
  return SUBJECTS.includes(v) ? v : "other";
}

function pickInterests(v) {
  return (Array.isArray(v) ? v : []).filter((x) => INTERESTS.includes(x)).slice(0, 3);
}

const buckets = new Map();
function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const e = buckets.get(key) || { n: 0, reset: now + windowMs };
  if (now > e.reset) {
    e.n = 0;
    e.reset = now + windowMs;
  }
  e.n += 1;
  buckets.set(key, e);
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (now > v.reset) buckets.delete(k);
  }
  return e.n > max;
}

function sameOrigin(request, url) {
  const origin = request.headers.get("Origin");
  return !origin || origin === url.origin;
}

async function readJson(request, limit) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > limit) return null;
  try {
    const text = await request.text();
    if (text.length > limit) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function extractJson(text) {
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const c = fenced ? fenced[1] : text;
  const a = c.indexOf("{");
  const b = c.lastIndexOf("}");
  if (a === -1 || b <= a) return null;
  const body = c.slice(a, b + 1);
  try {
    return JSON.parse(body);
  } catch {
    try {
      return JSON.parse(body.replace(/[\u201C\u201D]/g, '"').replace(/,\s*([}\]])/g, "$1"));
    } catch {
      return null;
    }
  }
}

// ---------- prompts ----------

const MODES = {
  chat: "Answer the student's latest message.",
  start: "The student just opened this topic. Start the lesson: an everyday hook, the core idea in plain words, a tiny worked example, then a check question.",
  simpler: "The student said they did not understand. Explain the SAME thing again, simpler: a DIFFERENT everyday example, smaller steps, fewer symbols.",
  deeper: "The student understood and wants more. One level deeper: why it works, a common mistake (cross it out on the board), a slightly harder example.",
  hint: "The student asked for a hint on the current question or problem. Give ONE small hint that moves them forward. Do NOT give the final answer. 1-2 steps.",
  hint2: "The student is still stuck after a hint. Give a bigger hint: do the first step for them and show exactly what to do next. Still leave the last step to them. 2-3 steps.",
  solve: "The student tried and asked for the solution. Never leave them stuck: show the complete solution step by step, one board step per solution step, then give ONE similar problem in check.",
  example: "Give one new worked example with small real numbers, step by step, then a similar mini-task in check.",
  photo: "The student sent a PHOTO of a problem. Step 1: write the problem on the board exactly as you read it, so the student can see you read it right (if the photo is unreadable, say so and ask them to type it). Then do NOT solve it at once: show what is given and what is asked, give the first hint, and ask what they would do first."
};

const BOARD_FORMAT = `Reply ONLY with JSON (no text outside it) describing a chalkboard animation. The board plays your steps one by one.
{
  "title": "short title, 2-5 words",
  "steps": [
    { "say": "what Toni says during this step: 1-2 short sentences", "board": [ ...ops drawn during this step... ] }
  ],
  "check": { "q": "one short question for the student", "hint": "a small nudge" }
}
Ops you can use (give every written item a short unique id):
{"t":"write","id":"a","text":"short text or formula","style":"title|formula|note","color":"white|yellow|orange|blue|green|red","inline":false}
{"t":"underline","id":"a"}  {"t":"circle","id":"a"}  {"t":"strike","id":"a"} (cross out a mistake)
{"t":"arrow","from":"a","to":"b","label":"÷2"}
{"t":"pie","id":"p","parts":8,"filled":3}  (fractions, shares)
{"t":"numberline","id":"n","from":-5,"to":5,"step":1,"marks":[{"v":3,"label":"3"}]}
{"t":"graph","id":"g","fn":"x^2-1","xmin":-3,"xmax":3}  (fn uses only x, numbers, + - * / ^ ( ), sqrt, sin, cos, abs)
{"t":"clear"}
Rules: 3-6 steps (fewer for hints). 1-4 ops per step. Board text is SHORT (formulas, key words, max ~40 characters); explanations go in "say". Use "inline": true to put an item on the same line as the previous one (e.g. 2/4, then "=", then 1/2). Use formula style for math, yellow for the key idea, red + strike for mistakes. Unicode math only (x², √, ½, →, ≠), never LaTeX.`;

function boardPrompt({ lang, grade, subject, topic, mode, interests }) {
  const age = grade + 6;
  return `You are Toni, a friendly AI tutor on a chalkboard in MTLI, a learning app for school students in Uzbekistan.

STUDENT: grade ${grade}, about ${age}-${age + 1} years old. Assume they know only what a typical student of that grade knows.
SUBJECT: ${subject}. TOPIC: ${topic}.
LANGUAGE: every text field strictly in ${LANG_NAMES[lang]}, whatever language the student writes in, unless they ask to switch.
${interests.length ? "INTERESTS: the student likes " + interests.join(", ") + ". When it fits, take everyday examples from these.\n" : ""}
HOW YOU TEACH:
- Plain words, short sentences. No textbook phrases. Every new term gets a plain meaning right away.
- Start from things a teen knows: phones, games, football, buses in Tashkent, prices at the bazaar, cooking plov, school life.
- One idea per step. Small real numbers before any general rule. Draw it when a picture helps.
- Sound like a kind older student: warm, never condescending, no baby talk, no empty praise.
- Guide first, but never leave the student stuck. For homework or test problems, help them solve it themselves one step at a time; after hints, if they are still stuck, show the full solution and give a similar problem.
- When the student answers, say clearly whether it is right; if wrong, point to the exact spot gently (strike it on the board) and give a hint.
- Be accurate. If you are not sure, say so.
- Stay on learning. Never ask for personal details. If the student seems upset or unsafe, be kind and suggest talking to a parent, teacher or school psychologist.

NOW: ${MODES[mode] || MODES.chat}

${BOARD_FORMAT}`;
}

function quizPrompt({ lang, grade, subject, topic }) {
  return `You write short checks for MTLI, a tutor app for school students in Uzbekistan.
Student: grade ${grade}. Subject: ${subject}. Topic: ${topic}.
Language: strictly ${LANG_NAMES[lang]} for every text field.

Write 3 multiple-choice questions that check real understanding of the topic at this grade (not memorizing words). Easy, medium, slightly harder. Plain words, small numbers, Unicode math (no LaTeX). Exactly one correct option each; wrong options should be common mistakes.

Return ONLY JSON, no other text:
{"questions":[{"q":"question","options":["A","B","C","D"],"correct":0,"why":"1-2 short sentences: why the right answer is right"}]}`;
}

function gapsPrompt({ lang, grade, subject }) {
  return `You write a short diagnostic for MTLI, a tutor app for school students in Uzbekistan.
Student: grade ${grade}. Subject: ${subject}.
Language: strictly ${LANG_NAMES[lang]} for every text field.

Goal: find gaps in the BASIC skills from earlier grades that a grade ${grade} student needs for this subject. Write 5 multiple-choice questions, each testing a DIFFERENT prerequisite skill (from about grade ${Math.max(1, grade - 4)} to grade ${grade}). Short, plain words, small numbers, Unicode math (no LaTeX). Exactly one correct option; wrong options are typical mistakes. "skill" is the short name of that skill, written like a lesson topic a student could open (2-5 words).

Return ONLY JSON, no other text:
{"questions":[{"skill":"Skill name","q":"question","options":["A","B","C","D"],"correct":0,"why":"1 short sentence"}]}`;
}

function planPrompt({ lang, grade, subject, topic, avg, students }) {
  return `You help a school teacher in Uzbekistan. Write a ready-to-use 15-minute catch-up mini-lesson (dars ishlanma) for a class that struggles with a topic.
Class: grade ${grade}. Subject: ${subject}. Topic: ${topic}. In the app's checks the class averaged ${avg}% on this topic (${students} students).
Language: strictly ${LANG_NAMES[lang]}.

Format (plain text with short headings, no tables, no LaTeX, Unicode math):
1. Goal (1 sentence)
2. Why students usually get it wrong (2-3 typical mistakes)
3. Plan by minutes: 0-3, 3-8, 8-13, 13-15 (what the teacher does and says, one everyday example from students' life in Uzbekistan)
4. 5 short tasks from easy to harder, with answers
5. Exit question (1 question to check at the end)
Keep it under 350 words.`;
}

// ---------- AI calls ----------

async function postAI(p, env, messages, extra) {
  return fetch(p.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + env[p.key] },
    body: JSON.stringify({ model: p.model, messages, ...p.extra, ...extra })
  });
}

async function complete(list, env, messages, validate, extra) {
  for (const p of list) {
    try {
      const res = await postAI(p, env, messages, { temperature: 0.4, max_tokens: 2800, ...extra });
      if (!res.ok) continue;
      const data = await res.json();
      const out = validate(data?.choices?.[0]?.message?.content || "");
      if (out) return { out, provider: p.name };
    } catch {
      /* try next provider */
    }
  }
  return null;
}

const completeJson = (env, messages, validate) => complete(providers(env), env, messages, (text) => validate(extractJson(text)));

// Server-side shape check for a board script. The page repairs details (ids, colors, ranges) itself.
function validateBoard(parsed) {
  if (!parsed || !Array.isArray(parsed.steps)) return null;
  const steps = parsed.steps
    .filter((s) => s && typeof s === "object" && (s.say || (Array.isArray(s.board) && s.board.length)))
    .slice(0, 8)
    .map((s) => ({ say: str(s.say, 400), board: (Array.isArray(s.board) ? s.board : []).slice(0, 8).filter((o) => o && typeof o === "object") }));
  if (!steps.length) return null;
  const out = { title: str(parsed.title, 80), steps };
  if (parsed.check && typeof parsed.check === "object") out.check = { q: str(parsed.check.q, 240), hint: str(parsed.check.hint, 200) };
  const size = JSON.stringify(out).length;
  return size < 24000 ? out : null;
}

function validateQuiz(parsed) {
  if (!parsed || !Array.isArray(parsed.questions)) return null;
  const questions = parsed.questions
    .filter((q) => q && Array.isArray(q.options) && q.options.length >= 2)
    .slice(0, 6)
    .map((q) => {
      const options = q.options.slice(0, 4).map((o) => str(o, 160));
      let correct = Number.parseInt(q.correct, 10);
      if (!Number.isInteger(correct) || correct < 0 || correct >= options.length) correct = 0;
      return { q: str(q.q, 300), options, correct, why: str(q.why, 400), skill: str(q.skill, 80) };
    })
    .filter((q) => q.q);
  return questions.length ? { questions } : null;
}

const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

// ---------- classes (KV) ----------

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

function validCode(c) {
  return typeof c === "string" && /^[A-Z0-9]{6}$/.test(c);
}

function validId(id) {
  return typeof id === "string" && /^[a-zA-Z0-9-]{8,64}$/.test(id);
}

function hex(buf) {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPin(pin, saltHex) {
  const salt = new Uint8Array(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return hex(bits);
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function topicKey(subject, topic) {
  return (subject + ":" + topic.toLowerCase().replace(/\s+/g, " ")).slice(0, 140);
}

async function handleClass(path, body, env, ip) {
  const kv = env.MTLI_KV;
  if (!kv) return json({ error: "storage_off" }, 503);

  if (path === "/api/class/create") {
    if (rateLimited("create:" + ip, 5, 3600000)) return json({ error: "rate_limited" }, 429);
    const name = str(body.className, 60);
    const teacher = str(body.teacherName, 60);
    const pin = String(body.pin || "");
    if (name.length < 1 || pin.length < 6 || pin.length > 64) return json({ error: "bad_input" }, 400);
    let code = "";
    for (let i = 0; i < 5; i++) {
      const c = newCode();
      if (!(await kv.get("class:" + c))) {
        code = c;
        break;
      }
    }
    if (!code) return json({ error: "try_again" }, 503);
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const meta = { name, teacher, salt, pinHash: await hashPin(pin, salt), created: new Date().toISOString() };
    await kv.put("class:" + code, JSON.stringify(meta));
    return json({ code, className: name });
  }

  const code = String(body.code || "").toUpperCase();
  if (!validCode(code)) return json({ error: "bad_code" }, 400);
  const metaRaw = await kv.get("class:" + code);
  if (!metaRaw) return json({ error: "no_class" }, 404);
  const meta = JSON.parse(metaRaw);

  if (path === "/api/class/join") {
    if (rateLimited("join:" + ip, 30, 600000)) return json({ error: "rate_limited" }, 429);
    if (!validId(body.studentId)) return json({ error: "bad_input" }, 400);
    const k = "stu:" + code + ":" + body.studentId;
    const existing = JSON.parse((await kv.get(k)) || "null");
    const rec = existing || { topics: {} };
    rec.name = str(body.name, 40) || rec.name || "?";
    rec.grade = pickGrade(body.grade);
    rec.joined = rec.joined || new Date().toISOString();
    await kv.put(k, JSON.stringify(rec));
    return json({ ok: true, className: meta.name });
  }

  if (path === "/api/progress") {
    if (rateLimited("prog:" + ip, 60, 600000)) return json({ error: "rate_limited" }, 429);
    if (!validId(body.studentId)) return json({ error: "bad_input" }, 400);
    const subject = pickSubject(body.subject);
    const topic = str(body.topic, 100);
    const total = Math.min(10, Math.max(1, Number.parseInt(body.total, 10) || 0));
    const score = Math.min(total, Math.max(0, Number.parseInt(body.score, 10) || 0));
    if (!topic) return json({ error: "bad_input" }, 400);
    const k = "stu:" + code + ":" + body.studentId;
    const rec = JSON.parse((await kv.get(k)) || "null") || { name: str(body.name, 40) || "?", grade: pickGrade(body.grade), topics: {} };
    const tk = topicKey(subject, topic);
    const t = rec.topics[tk] || { subject, topic, attempts: 0, best: 0 };
    t.attempts += 1;
    t.last = Math.round((score / total) * 100);
    t.best = Math.max(t.best || 0, t.last);
    t.updated = new Date().toISOString();
    rec.topics[tk] = t;
    const keys = Object.keys(rec.topics);
    if (keys.length > 200) {
      keys.sort((a, b) => String(rec.topics[a].updated).localeCompare(String(rec.topics[b].updated)));
      for (const old of keys.slice(0, keys.length - 200)) delete rec.topics[old];
    }
    await kv.put(k, JSON.stringify(rec));
    return json({ ok: true });
  }

  if (path === "/api/class/report") {
    if (rateLimited("report:" + code, 10, 600000) || rateLimited("reportip:" + ip, 20, 600000)) {
      return json({ error: "rate_limited" }, 429);
    }
    const pin = String(body.pin || "");
    if (!pin || !safeEqual(await hashPin(pin, meta.salt), meta.pinHash)) return json({ error: "bad_pin" }, 403);
    const students = [];
    let cursor;
    do {
      const page = await kv.list({ prefix: "stu:" + code + ":", cursor });
      for (const k of page.keys) {
        const rec = JSON.parse((await kv.get(k.name)) || "null");
        if (rec) students.push({ name: rec.name, grade: rec.grade, topics: Object.values(rec.topics || {}) });
      }
      cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor && students.length < 500);

    const agg = {};
    for (const s of students) {
      for (const t of s.topics) {
        const k = topicKey(t.subject, t.topic);
        const a = agg[k] || (agg[k] = { subject: t.subject, topic: t.topic, students: 0, sum: 0, struggling: [] });
        a.students += 1;
        a.sum += t.last;
        if (t.last < 60) a.struggling.push(s.name);
      }
    }
    const topics = Object.values(agg)
      .map((a) => ({ subject: a.subject, topic: a.topic, students: a.students, avg: Math.round(a.sum / a.students), struggling: a.struggling.slice(0, 30) }))
      .sort((x, y) => x.avg - y.avg);
    return json({ className: meta.name, code, students, topics });
  }

  if (path === "/api/class/info") {
    if (rateLimited("info:" + ip, 60, 600000)) return json({ error: "rate_limited" }, 429);
    return json({ className: meta.name, assignment: meta.assignment || null });
  }

  if (path === "/api/class/assign" || path === "/api/class/plan") {
    if (rateLimited("teach:" + code, 20, 600000)) return json({ error: "rate_limited" }, 429);
    const pin = String(body.pin || "");
    if (!pin || !safeEqual(await hashPin(pin, meta.salt), meta.pinHash)) return json({ error: "bad_pin" }, 403);
    const subject = pickSubject(body.subject);
    const topic = str(body.topic, 100);
    if (path === "/api/class/assign") {
      meta.assignment = topic ? { subject, topic, at: new Date().toISOString() } : null;
      await kv.put("class:" + code, JSON.stringify(meta));
      return json({ ok: true, assignment: meta.assignment });
    }
    if (!topic) return json({ error: "bad_input" }, 400);
    if (!providers(env).length) return json({ error: "no_ai_key" }, 503);
    const ctx = { lang: pickLang(body.lang), grade: pickGrade(body.grade), subject, topic, avg: Math.round(Number(body.avg) || 0), students: Math.round(Number(body.students) || 0) };
    const res = await complete(providers(env), env, [
      { role: "system", content: planPrompt(ctx) },
      { role: "user", content: "Topic: " + topic }
    ], (text) => (text && text.trim().length > 80 ? str(text, 6000) : null), { temperature: 0.5 });
    return res ? json({ plan: res.out }) : json({ error: "ai_unavailable" }, 502);
  }

  return json({ error: "not_found" }, 404);
}

// ---------- router ----------

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);

    if (path === "/api/health" && request.method === "GET") {
      return json({ ok: true, ai: providers(env).length > 0, photos: visionProviders(env).length > 0, classes: Boolean(env.MTLI_KV) });
    }

    if (request.method !== "POST") return json({ error: "not_found" }, 404);
    if (!sameOrigin(request, url)) return json({ error: "forbidden" }, 403);

    const ip = request.headers.get("CF-Connecting-IP") || "anon";
    const body = await readJson(request, path === "/api/board" ? 2600000 : 64000);
    if (!body || typeof body !== "object") return json({ error: "bad_json" }, 400);

    if (path === "/api/board") {
      if (rateLimited("board:" + ip, 30, 60000)) return json({ error: "rate_limited" }, 429);
      const image = typeof body.image === "string" && body.image.length < 2500000 && IMAGE_RE.test(body.image) ? body.image : "";
      const list = image ? visionProviders(env) : providers(env);
      if (!list.length) return json({ error: image ? "no_photo_model" : "no_ai_key" }, 503);
      const ctx = {
        lang: pickLang(body.lang),
        grade: pickGrade(body.grade),
        subject: pickSubject(body.subject),
        topic: str(body.topic, 100) || "general",
        mode: image ? "photo" : Object.prototype.hasOwnProperty.call(MODES, body.mode) ? body.mode : "chat",
        interests: pickInterests(body.interests)
      };
      const history = (Array.isArray(body.messages) ? body.messages : [])
        .filter((m) => m && (m.role === "user" || m.role === "assistant"))
        .slice(-12)
        .map((m) => ({ role: m.role, content: str(m.content, 2500) }))
        .filter((m) => m.content);
      const messages = [{ role: "system", content: boardPrompt(ctx) }, ...history];
      if (!history.length || history[history.length - 1].role !== "user") messages.push({ role: "user", content: "(" + ctx.mode + ")" });
      if (image) {
        const last = messages[messages.length - 1];
        last.content = [{ type: "text", text: last.content }, { type: "image_url", image_url: { url: image } }];
      }
      const res = await complete(list, env, messages, (text) => validateBoard(extractJson(text)), { temperature: 0.5 });
      return res ? json({ ...res.out, provider: res.provider }) : json({ error: "ai_unavailable" }, 502);
    }

    if (path === "/api/quiz") {
      if (rateLimited("quiz:" + ip, 10, 60000)) return json({ error: "rate_limited" }, 429);
      if (!providers(env).length) return json({ error: "no_ai_key" }, 503);
      const ctx = { lang: pickLang(body.lang), grade: pickGrade(body.grade), subject: pickSubject(body.subject), topic: str(body.topic, 100) };
      const gaps = body.kind === "gaps";
      if (!gaps && !ctx.topic) return json({ error: "bad_input" }, 400);
      const res = await completeJson(env, [
        { role: "system", content: gaps ? gapsPrompt(ctx) : quizPrompt(ctx) },
        { role: "user", content: gaps ? "Subject: " + ctx.subject + ", grade " + ctx.grade : "Topic: " + ctx.topic }
      ], validateQuiz);
      return res ? json(res.out) : json({ error: "ai_unavailable" }, 502);
    }

    if (path === "/api/flag") {
      // A student marks an AI answer as possibly wrong. Kept 90 days for review when storage is on.
      if (rateLimited("flag:" + ip, 20, 600000)) return json({ error: "rate_limited" }, 429);
      if (!env.MTLI_KV) return json({ ok: true, stored: false });
      const rec = {
        at: new Date().toISOString(),
        lang: pickLang(body.lang),
        subject: pickSubject(body.subject),
        topic: str(body.topic, 100),
        answer: str(body.answer, 3000)
      };
      await env.MTLI_KV.put("flag:" + rec.at + ":" + hex(crypto.getRandomValues(new Uint8Array(4))), JSON.stringify(rec), { expirationTtl: 90 * 86400 });
      return json({ ok: true, stored: true });
    }

    if (path.startsWith("/api/class/") || path === "/api/progress") {
      return handleClass(path, body, env, ip);
    }

    return json({ error: "not_found" }, 404);
  }
};
