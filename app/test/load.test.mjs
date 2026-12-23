// Run: NODE_PATH=<dir with jsdom> node app/test/load.test.mjs
// Opens index.html the way a browser does (real <script> tags, real lazy loading) and checks
// that the first screen downloads only what it needs, and the rest arrives when it is used.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import path from "node:path";
import assert from "node:assert/strict";

const require = createRequire(process.env.NODE_PATH ? path.join(process.env.NODE_PATH, "x.js") : import.meta.url);
const { JSDOM, ResourceLoader, VirtualConsole } = require("jsdom");
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../public");

const ORIGIN = "https://app.local/";
const fetched = [];
class Loader extends ResourceLoader {
  fetch(url) {
    if (!url.startsWith(ORIGIN)) return null; // fonts and anything outside the app are skipped
    const rel = new URL(url).pathname.slice(1) || "index.html";
    fetched.push({ file: rel, versioned: url.includes("?v=") });
    return Promise.resolve(readFileSync(path.join(dir, rel)));
  }
}

const vc = new VirtualConsole();
vc.on("jsdomError", (e) => { if (!/Could not load link|stylesheet|preload/i.test(e.message)) console.error("page error:", e.message); });
const dom = new JSDOM(readFileSync(path.join(dir, "index.html"), "utf8"), {
  url: ORIGIN,
  runScripts: "dangerously",
  resources: new Loader(),
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(w) {
    w.matchMedia = () => ({ matches: false });
    w.scrollTo = () => {};
    w.fetch = async () => { throw new Error("offline"); };
    w.localStorage.setItem("mtli:v1", JSON.stringify({ lang: "uz", topics: {}, profile: { name: "Aziz", grade: 7, lang: "uz", studentId: "x", interests: [] } }));
  }
});
const w = dom.window;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return; await sleep(20); } throw new Error("timeout: " + fn); };
const files = () => fetched.map((f) => f.file);

await until(() => w.document.querySelector("#view h1"));
const first = [...new Set(files())].filter((f) => f.endsWith(".js") && f !== "mascot.js");
assert.deepEqual(first.sort(), ["app.js", "i18n.js", "lang/uz.js"]);
assert.ok(!files().includes("board.js") && !files().includes("demo.js"), "board and demo are not on the first screen");
assert.ok(fetched.filter((f) => f.file.endsWith(".js")).every((f) => f.versioned), "every script has ?v= so it can be cached for a year");
assert.match(w.document.querySelector("#view").textContent, /Aziz/);
console.log("✓ first screen loads only: " + first.join(", ") + " (Toni's mascot follows without blocking it)");

await until(() => files().includes("board.js") && files().includes("mascot.js"));
await until(() => w.document.querySelector("#hm .mascot"));
console.log("✓ board and mascot arrive after the first screen, while the phone is idle");

assert.ok(!files().includes("call.js"));
w.document.querySelector('a[href="#/call"]').click();
await until(() => w.document.querySelector(".call .mascot"));
assert.ok(files().includes("call.js"));
console.log("✓ the voice call code loads only when the call opens");

assert.ok(!files().includes("lang/en.js"));
w.document.querySelector('.lang-switch [data-lang="en"]').click();
await until(() => /Toni on the line/.test(w.document.querySelector("#view").textContent));
assert.ok(files().includes("lang/en.js"));
console.log("✓ a language file loads when the student switches to it");

const gz = (f) => gzipSync(readFileSync(path.join(dir, f))).length;
const firstFiles = ["index.html", "styles.css", "i18n.js", "app.js", "lang/ru.js"];
const total = firstFiles.reduce((n, f) => n + gz(f), 0);
console.log("  first load, gzip: " + firstFiles.map((f) => f + " " + (gz(f) / 1024).toFixed(1) + " KB").join(", ") + " = " + (total / 1024).toFixed(1) + " KB");
console.log("  loaded later: " + ["board.js", "mascot.js", "call.js", "demo.js"].map((f) => f + " " + (gz(f) / 1024).toFixed(1) + " KB").join(", "));
assert.ok(total < 40 * 1024, "first load stays under 40 KB gzip");
console.log("\nAll loading checks passed");
process.exit(0);
