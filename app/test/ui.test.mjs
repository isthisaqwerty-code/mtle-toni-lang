// Run: NODE_PATH=<dir with jsdom> node app/test/ui.test.mjs
// Walks through the app in demo mode (no server) inside jsdom and checks each screen.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";

const require = createRequire(process.env.NODE_PATH ? path.join(process.env.NODE_PATH, "x.js") : import.meta.url);
const { JSDOM, VirtualConsole } = require("jsdom");
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../public");
const read = (f) => readFileSync(path.join(dir, f), "utf8");

const html = read("index.html")
  .replace('<link rel="stylesheet" href="styles.css" />', "")
  .replace(/<script src="[^"]+"><\/script>/g, "");

const vc = new VirtualConsole();
vc.on("jsdomError", (e) => console.error("page error:", e.message));
const dom = new JSDOM(html, { url: "https://preview.local/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window;
w.fetch = async () => { throw new Error("offline"); };
w.matchMedia = (q) => ({ matches: q === "(hover: hover)" });
w.HTMLElement.prototype.scrollTo = () => {};
w.Element.prototype.scrollIntoView = () => {};
w.scrollTo = () => {};
w.addEventListener("unhandledrejection", (e) => console.error("unhandled:", e.reason));
w.addEventListener("error", (e) => console.error("error:", e.message));
// Every file the app can load lazily is put in up front, so need() finds it already there.
for (const f of ["i18n.js", "lang/ru.js", "lang/uz.js", "lang/en.js", "board.js", "mascot.js", "call.js", "demo.js"]) w.eval(read(f));
w.MTLI_BOARD.setSpeed(0.01);
w.eval(read("app.js"));

const $ = (s) => w.document.querySelector(s);
const $$ = (s) => [...w.document.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 6000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (fn()) return; await sleep(15); }
  throw new Error("timeout waiting for " + fn);
};
const text = () => $("#view").textContent;
const submit = (form) => form.dispatchEvent(new w.Event("submit", { cancelable: true }));
const state = () => w.MTLI_DEBUG.getState();

// ---------- welcome ----------
await until(() => $("#wf"));
$('.lang-switch [data-lang="ru"]').click();
await until(() => $("#wf") && text().includes("Как тебя зовут?"));
const wf = $("#wf");
wf.querySelector('[data-g="7"]').click();
wf.elements.sname.value = "Азиз";
wf.querySelector('[data-int="football"]').click();
wf.querySelector('[data-int="video games"]').click();
submit(wf);
await until(() => /(Привет|Доброе утро|Добрый вечер), Азиз!/.test(text()));
assert.equal(JSON.stringify(state().profile.interests), JSON.stringify(["football", "video games"]));
assert.ok(!$("#hud").classList.contains("hidden"));
console.log("✓ welcome: name, grade, interests");

// ---------- home: one step from question to board ----------
assert.ok($("#askf textarea"), "ask bar on home");
assert.ok($("#askf .cam") && $("#askf .mic"), "photo and voice buttons");
assert.equal($$(".subject").length, 9);
$("#askf").elements.m.value = "Что такое дроби?";
submit($("#askf"));
await until(() => $(".lesson") && $("#board .sticky"));
assert.match($("#board .sticky").textContent, /Что такое дроби\?/);
assert.equal(state().stats.xp, 2, "asking gives XP");
console.log("✓ home ask bar opens the board with the question on a sticky note");

await until(() => !$("#askcard").classList.contains("hidden"), 8000);
assert.match($("#askq").textContent, /почему 8 пишется внизу/);
assert.match($("#cnt").textContent, /Шаг 2 из 2/);
assert.ok($("#board .b-formula"), "formula written in chalk");
assert.ok($("#board .ink path"), "underline drawn");
console.log("✓ board plays the reply step by step and ends with Toni's question");

$('[data-p="prev"]').click();
await until(() => $("#cnt").textContent.includes("Шаг 1 из 2"));
$('[data-p="next"]').click();
await until(() => $("#cnt").textContent.includes("Шаг 2 из 2"));
$('[data-p="replay"]').click();
await until(() => $("#cnt").textContent.includes("Шаг 2 из 2"));
console.log("✓ back, next and replay");

const hint = () => $("#hintchip");
const boards = () => Object.values(state().topics)[0].msgs.filter((m) => m.role === "assistant").length;
hint().click();
await until(() => boards() === 2);
assert.equal(hint().dataset.mode, "hint2");
await until(() => $("#loader").classList.contains("hidden"));
hint().click();
await until(() => boards() === 3);
assert.equal(hint().dataset.mode, "solve");
await until(() => $("#loader").classList.contains("hidden"));
hint().click();
await until(() => boards() === 4 && $("#board .b-title") && $("#board .b-title").textContent.includes("Решение по шагам"));
assert.equal(hint().dataset.mode, "hint");
console.log("✓ hint ladder: hint → bigger hint → step-by-step solution");

$('[data-mode="example"]').click();
await until(() => boards() === 5);
await until(() => $("#board .b-widget svg path"), 8000);
console.log("✓ example draws a graph on the board");

$("#hist").click();
await until(() => $$(".h-toni").length === 5);
$$(".h-toni")[0].click();
await until(() => $("#board .b-title") && $("#board .b-title").textContent.includes("Проверим"));
console.log("✓ whole-lesson history replays an earlier board");

$('[data-p="flag"]').click();
assert.ok(Object.values(state().topics)[0].msgs.some((m) => m.flagged));
console.log("✓ flag a board");

$('[data-act="check"]').click()
await until(() => $$(".option").length === 4);
for (const pick of [0, 1, 0]) {
  $$(".option")[pick].click();
  await sleep(5);
  $("#nx").click();
  await sleep(5);
}
await until(() => $(".score"));
assert.equal($(".score").textContent, "2 из 3");
const xpBefore = state().stats.xp;
$("#mist").click();
await until(() => boards() === 6);
assert.ok(state().stats.xp > xpBefore);
const tp = Object.values(state().topics)[0];
assert.equal(tp.box, 1);
assert.equal(tp.last, 67);
console.log("✓ check 2 of 3, spaced review, mistakes sent back");

// ---------- photo from the home screen ----------
$("#back").click();
await until(() => $("#askf"));
w.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {} });
w.HTMLCanvasElement.prototype.toDataURL = () => "data:image/jpeg;base64,AAAA";
w.URL.createObjectURL = () => "blob:x";
w.URL.revokeObjectURL = () => {};
Object.defineProperty(w.HTMLImageElement.prototype, "src", { set() { setTimeout(() => this.onload && this.onload(), 5); }, get() { return ""; }, configurable: true });
const fileInput = $("#askf input[type=file]");
Object.defineProperty(fileInput, "files", { value: [new w.File(["x"], "task.jpg", { type: "image/jpeg" })] });
fileInput.dispatchEvent(new w.Event("change"));
await until(() => !$("#askf .thumb").classList.contains("hidden"));
submit($("#askf"));
await until(() => $("#board .b-title") && $("#board .b-title").textContent.includes("Задача с фото"), 8000);
assert.ok($("#board .sticky img"), "photo pinned on the board");
await until(() => $("#board .b-wide svg circle"), 8000);
console.log("✓ photo: problem read back, number line drawn, first hint");

// ---------- progress & parent report ----------
$("#back").click();
await until(() => $("#askf"));
w.location.hash = "#/progress";
await until(() => text().includes("Мой прогресс"));
$("#parent").click();
await sleep(10);
assert.match($("pre.report").textContent, /MTLI: успехи Азиз \(7 класс\)/);
$(".sheet [data-x]").click();
console.log("✓ progress and parent report");

// ---------- gap finder ----------
w.location.hash = "#/gaps";
await until(() => $('[data-s="math"]'));
$('[data-s="math"]').click();
await until(() => $$(".option").length === 4);
for (let i = 0; i < 5; i++) {
  $$(".option")[i < 3 ? 1 : 2].click();
  await sleep(5);
  $("#nx").click();
  await sleep(5);
}
await until(() => $$("[data-skill]").length === 3);
console.log("✓ gap finder:", $$("[data-skill]").map((b) => b.dataset.skill).join(", "));
$$("[data-skill]")[0].click();
await until(() => $(".lesson"));
$("#back").click();
await until(() => $("#askf"));

// ---------- teacher: report, lesson plan, assignment ----------
w.location.hash = "#/teacher";
await until(() => $("#createf"));
const cf = $("#createf");
cf.elements.cname.value = "8-Б";
cf.elements.pin.value = "secret1";
submit(cf);
await until(() => $(".code-box"));
const of = $("#openf");
of.elements.pin.value = "secret1";
submit(of);
await until(() => text().includes("Где нужна помощь"));
$('[data-plan="0"]').click();
await until(() => $(".plan"));
assert.match($(".plan").textContent, /Закон Ома/);
$(".sheet [data-x]").click();
$('[data-assign="0"]').click();
await sleep(20);
console.log("✓ teacher: report, 15-minute lesson plan, assign to class");

state().profile.classCode = "K7M2QX";
w.location.hash = "#/home";
await until(() => $(".item.assign"));
assert.match($(".item.assign").textContent, /Задание от учителя/);
console.log("✓ student home shows the teacher's assignment");

// ---------- streak & language ----------
assert.equal(state().stats.streak, 1);
assert.ok(state().stats.xp >= 30);
assert.ok($("#hud").textContent.includes("1"));
$('.lang-switch [data-lang="uz"]').click();
await until(() => /(Salom|Xayrli tong|Xayrli kech), Азиз!/.test(text()));
$('.lang-switch [data-lang="en"]').click();
await until(() => /(Hi|Good morning|Good evening), Азиз!/.test(text()));
console.log("✓ streak, daily goal and RU → UZ → EN");

// ---------- motivation: Toni, riddle, challenge, class goal, topic map, streak shield ----------
$('.lang-switch [data-lang="ru"]').click();
w.location.hash = "#/home";
await until(() => $("#riddle") && $("#hm .mascot"));
await until(() => $("#team .team"));
assert.match($("#team").textContent, /63 из 100/);
assert.ok($(".mini.call-card"));
$("#riddle").click();
await until(() => $("#board .b-title"));
await until(() => $("#askcard") && !$("#askcard").classList.contains("hidden"));
assert.match($("#board").textContent, /15\/40/);
assert.match($("#askq").textContent, /2\/3 или 3\/4/);
const rt = Object.values(state().topics).find((x) => x.topic.startsWith("Загадка дня"));
assert.ok(rt && rt.msgs.some((m) => m.role === "assistant"));
console.log("✓ riddle of the day opens on the board, answer only at the end");

w.location.hash = "#/home";
await until(() => $("#chal"));
$("#chal").click();
await until(() => $(".sheet .option") && $(".sheet .timer"));
for (let i = 0; i < 5; i++) {
  await until(() => $(".sheet .option:not([disabled])"));
  $(".sheet .option").click();
  await until(() => $("#nx"));
  $("#nx").click();
}
await until(() => $(".sheet #shr"));
assert.match($(".sheet").textContent, /из 5 за \d+ с/);
assert.ok(state().stats.best && state().stats.best.total === 5);
await until(() => $(".sheet .cm-slot .mascot"));
$(".sheet #cl").click();
console.log("✓ one-minute challenge: 5 questions, timer, personal best, Toni reacts");

w.location.hash = "#/progress";
await until(() => $(".map .map-node"));
assert.ok($$(".map-row").length >= 2, "a path per subject");
console.log("✓ topic map on the progress screen");

{
  const st = state().stats;
  const d = new Date();
  d.setDate(d.getDate() - 2);
  const iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  Object.assign(st, { lastDay: iso, streak: 4, shieldWeek: "" });
  w.location.hash = "#/home";
  await until(() => $("#hud b") && $("#hud b").textContent === "4");
  // Earning XP today uses the shield: the streak goes on to 5 instead of starting again.
  w.MTLI_DEBUG.award(1);
  assert.equal(st.streak, 5);
  assert.ok(st.shieldWeek);
}
console.log("✓ streak shield: one missed day keeps the streak going");

// ---------- voice call with Toni (demo) ----------
w.location.hash = "#/call";
await until(() => $(".call") && $(".call .mascot") && w.MTLI_DEBUG.call);
assert.ok(w.document.body.classList.contains("in-call"));
assert.ok($("#nav").classList.contains("hidden"));
const call = w.MTLI_DEBUG.call;
const moods = [];
const origSet = call.mascot.set.bind(call.mascot);
call.mascot.set = (m) => { moods.push(m); origSet(m); };
await call.say("Я получил двойку по алгебре, вообще ничего не получается");
assert.match($("#csay").textContent, /одна отметка/);
await call.say("Бесит, учитель объясняет слишком быстро!!");
assert.match($("#csay").textContent, /спешить не будем/);
assert.ok(moods.includes("sad") && moods.includes("angry"), "Toni shows the mood: " + moods.join(","));
assert.ok(!$("#chelp .help-card"));
console.log("✓ call: Toni hears sadness and anger, answers gently, face changes (" + [...new Set(moods)].join(", ") + ")");

await call.say("мне так плохо, не хочу жить");
await until(() => $("#chelp .help-card"));
assert.match($("#chelp").textContent, /112/);
assert.match($("#chelp").textContent, /1246/);
assert.ok($(".call .mascot").classList.contains("m-support"));
console.log("✓ call: a crisis phrase stops the game and shows real help (112, 1246)");

$("#cend").click();
await until(() => !$(".call"));
assert.equal(call.state.turns.length, 0, "nothing from the call is kept");
assert.ok(!JSON.stringify(state()).includes("двойку"), "call text is not saved");
console.log("✓ call ends and leaves nothing behind");

const md = w.MTLI_DEBUG.md;
assert.equal(md("<img src=x onerror=alert(1)>"), "<p>&lt;img src=x onerror=alert(1)&gt;</p>");
console.log("✓ text from the model is escaped");

console.log("\nAll UI checks passed");
process.exit(0);
