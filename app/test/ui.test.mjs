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
  .replace('<link rel="stylesheet" href="styles.css" />', "<style>" + read("styles.css") + "</style>")
  .replace('<script src="i18n.js"></script>', "")
  .replace('<script src="app.js"></script>', "");

const vc = new VirtualConsole();
vc.on("jsdomError", (e) => console.error("page error:", e.message));
vc.on("error", (...a) => console.error("console.error:", ...a));
const dom = new JSDOM(html, { url: "https://preview.local/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window;
w.fetch = async () => { throw new Error("offline"); };
w.matchMedia = () => ({ matches: true });
w.HTMLElement.prototype.scrollTo = () => {};
w.scrollTo = () => {};
w.confirm = () => true;
w.addEventListener("unhandledrejection", (e) => console.error("unhandled:", e.reason));
w.addEventListener("error", (e) => console.error("error:", e.message));
w.eval(read("i18n.js"));
w.eval(read("app.js"));

const $ = (s) => w.document.querySelector(s);
const $$ = (s) => [...w.document.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 4000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (fn()) return; await sleep(20); }
  throw new Error("timeout waiting for " + fn);
};
const nav = async (hash) => { w.location.hash = hash; await sleep(30); };
const text = () => $("#view").textContent;

await until(() => $("#wf"));
console.log("✓ welcome screen in demo mode");
$('.lang-switch [data-lang="ru"]').click();
await until(() => $("#wf") && text().includes("Как тебя зовут?"));
const wf = $("#wf");
wf.querySelector('[data-g="7"]').click();
wf.elements.sname.value = "Азиз";
wf.dispatchEvent(new w.Event("submit", { cancelable: true }));
await until(() => text().includes("Привет, Азиз!"));
assert.ok($(".banner"), "demo banner shown");
assert.ok($(".cta"), "gap finder call to action");
assert.equal($$(".subject").length, 9);
console.log("✓ home: greeting, banner, gap finder, 9 subjects");

await nav("#/subject/math");
$('[data-topic="Дроби"]').click();
await sleep(30);
assert.match(w.location.hash, /#\/learn\/math%3A/);
await until(() => $$(".msg.ai .tools").length === 1, 8000);
assert.match($(".msg.ai .bubble").innerHTML, /<strong>дробь<\/strong>/);
console.log("✓ lesson opens and streams the first explanation with formatting");

const hint = () => $("#hintchip");
assert.equal(hint().dataset.mode, "hint");
hint().click();
await until(() => $$(".msg.ai .tools").length === 2, 8000);
assert.equal(hint().dataset.mode, "hint2");
hint().click();
await until(() => $$(".msg.ai .tools").length === 3, 8000);
assert.equal(hint().dataset.mode, "solve");
hint().click();
await until(() => $$(".msg.ai .tools").length === 4, 8000);
assert.match($$(".msg.ai")[3].textContent, /Решение по шагам/);
assert.equal(hint().dataset.mode, "hint");
console.log("✓ hint ladder: hint → bigger hint → full solution → reset");

const flagBtn = $$("[data-flag]")[1];
flagBtn.click();
assert.ok(flagBtn.disabled);
assert.ok(w.MTLI_DEBUG.getState().topics[Object.keys(w.MTLI_DEBUG.getState().topics)[0]].msgs[Number(flagBtn.dataset.flag)].flagged);
console.log("✓ flag an answer");

const ta = $("#cf textarea");
ta.value = "5/8";
$("#cf").dispatchEvent(new w.Event("submit", { cancelable: true }));
await until(() => $$(".msg.ai .tools").length === 5, 8000);
assert.equal($$(".msg.me").length, 4);
console.log("✓ typed answer gets a reply");

$('[data-act="check"]').click();
await until(() => $$(".option").length === 4);
for (let i = 0; i < 3; i++) {
  const opts = $$(".option");
  opts[i === 2 ? 0 : [0, 1][i]].click(); // q1 right, q2 right, q3 wrong
  await sleep(10);
  $("#nx").click();
  await sleep(10);
}
await until(() => $(".score"));
assert.equal($(".score").textContent, "2 из 3");
assert.ok($("#mist"), "offer to go over mistakes");
$("#mist").click();
await until(() => $$(".msg.ai .tools").length === 6, 8000);
assert.ok(text().includes("Проверка: 2 из 3"));
assert.match($$(".msg.me").pop().textContent, /Я ошибся в проверке/);
const state = w.MTLI_DEBUG.getState();
const tp = Object.values(state.topics)[0];
assert.equal(tp.box, 1);
assert.equal(tp.last, 67);
console.log("✓ check: 2 of 3, spaced review set, mistakes sent to tutor");

await nav("#/progress");
assert.ok(text().includes("Мой прогресс"));
assert.ok(text().includes("Дроби"));
let shared = "";
w.navigator.share = async (d) => { shared = d.text; };
$("#parent").click();
await sleep(10);
const report = $("pre.report").textContent;
assert.match(report, /MTLI: успехи Азиз \(7 класс\)/);
assert.match(report, /Разобрано тем: 1/);
$("#sh").click();
await sleep(10);
assert.equal(shared, report);
assert.equal($("pre.report"), null, "sheet closes after sharing");
console.log("✓ progress list and parent report text");

await nav("#/gaps");
$('[data-s="math"]').click();
await until(() => $$(".option").length === 4);
for (let i = 0; i < 5; i++) {
  $$(".option")[i < 3 ? 1 : 2].click(); // 3 right, then 2 wrong (fractions q has correct 0 → wrong)
  await sleep(10);
  $("#nx").click();
  await sleep(10);
}
await until(() => $$("[data-skill]").length > 0);
const skills = $$("[data-skill]").map((b) => b.dataset.skill);
assert.deepEqual(skills, ["Дроби", "Проценты", "Простые уравнения"].filter((s) => skills.includes(s)));
$$("[data-skill]")[0].click();
await sleep(30);
assert.match(w.location.hash, /#\/learn\//);
console.log("✓ gap finder finds weak skills and opens one as a lesson:", skills.join(", "));

await nav("#/teacher");
const cf = $("#createf");
cf.elements.cname.value = "8-Б";
cf.elements.pin.value = "secret1";
cf.dispatchEvent(new w.Event("submit", { cancelable: true }));
await until(() => $(".code-box"));
const of = $("#openf");
of.elements.pin.value = "secret1";
of.dispatchEvent(new w.Event("submit", { cancelable: true }));
await until(() => text().includes("Где нужна помощь"));
assert.ok(text().includes("Закон Ома"));
console.log("✓ teacher: create class, open sample report");

await nav("#/settings");
const reset = $("#reset");
reset.click();
assert.ok(w.MTLI_DEBUG.getState().profile, "first tap only asks");
$('.lang-switch [data-lang="uz"]').click();
await sleep(30);
assert.ok(text().includes("Sozlamalar"));
await nav("#/home");
assert.ok(text().includes("Salom, Azi") || text().includes("Salom, Азиз"));
$('.lang-switch [data-lang="en"]').click();
await sleep(30);
assert.ok(text().includes("Hi, Азиз!"));
console.log("✓ language switch RU → UZ → EN");

const md = w.MTLI_DEBUG.md;
assert.equal(md("<img src=x onerror=alert(1)>"), "<p>&lt;img src=x onerror=alert(1)&gt;</p>");
assert.equal(md("- a\n- **b**"), "<ul><li>a</li><li><strong>b</strong></li></ul>");
assert.equal(md("2*3*4 = 24"), "<p>2*3*4 = 24</p>");
console.log("✓ markdown is escaped and safe");

console.log("\nAll UI checks passed");
process.exit(0);
