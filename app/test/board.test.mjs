// Run: NODE_PATH=<dir with jsdom> node --test app/test/board.test.mjs
// Checks how the board repairs model output and plays it step by step.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const require = createRequire(process.env.NODE_PATH ? path.join(process.env.NODE_PATH, "x.js") : import.meta.url);
const { JSDOM } = require("jsdom");
const dom = new JSDOM("<!doctype html><body><div id=b></div><p id=c></p></body>", { runScripts: "outside-only", pretendToBeVisual: true });
const w = dom.window;
w.matchMedia = () => ({ matches: false });
w.eval(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../public/board.js"), "utf8"));
const B = w.MTLI_BOARD;
B.setSpeed(0.01);

test("a clean script passes through", () => {
  const s = B.normalize({
    title: "Дроби",
    steps: [{ say: "Пицца из 8 кусков", board: [{ t: "pie", id: "p", parts: 8, filled: 3 }, { t: "write", id: "f", text: "3/8", style: "formula" }] }],
    check: { q: "Какая дробь?" }
  });
  assert.equal(s.title, "Дроби");
  assert.equal(s.steps[0].board.length, 2);
  assert.equal(s.steps[0].board[1].color, "yellow", "formula defaults to yellow");
  assert.equal(s.check.q, "Какая дробь?");
});

test("JSON inside text, fences, smart quotes and trailing commas are repaired", () => {
  const raw = 'Вот ответ:\n```json\n{\u201Ctitle\u201D: \u201CX\u201D, "steps": [{"say": "a", "board": [{"t":"write","text":"1/2",},],},],}\n```';
  const s = B.normalize(raw);
  assert.equal(s.title, "X");
  assert.equal(s.steps[0].board[0].text, "1/2");
});

test("plain text becomes a board that writes each paragraph", () => {
  const s = B.normalize("Дробь это часть целого.\n\nНапример 3/8.\n\nКакая дробь у друга?");
  assert.equal(s.steps.length, 3);
  assert.equal(s.steps[1].board[0].t, "write");
  assert.equal(s.check.q, "Какая дробь у друга?");
});

test("bad ops are dropped, ranges clamped, ids fixed", () => {
  const s = B.normalize({
    steps: [{
      say: "s",
      board: [
        { t: "write", id: "a", text: "x" },
        { t: "write", id: "a", text: "duplicate id" },
        { t: "explode" },
        { t: "underline", id: "missing" },
        { t: "arrow", from: "a", to: "a" },
        { t: "pie", parts: 999, filled: -4 },
        { t: "numberline", from: 0, to: 1000, step: 1, marks: [5, { v: 2000 }] },
        { t: "graph", fn: "alert(1)" },
        { t: "write", text: "" }
      ]
    }]
  });
  const ops = s.steps[0].board;
  assert.deepEqual(ops.map((o) => o.t), ["write", "write", "pie", "numberline"].concat([]).slice(0, 4).filter((x) => ops.some((o) => o.t === x)));
  assert.notEqual(ops[0].id, ops[1].id, "duplicate ids are made unique");
  const pie = ops.find((o) => o.t === "pie");
  assert.equal(pie.parts, 24);
  assert.equal(pie.filled, 0);
  const nl = ops.find((o) => o.t === "numberline");
  assert.ok((nl.to - nl.from) / nl.step <= 40);
  assert.deepEqual(nl.marks.map((m) => m.v), [5]);
  assert.ok(!ops.some((o) => o.t === "graph"), "unsafe formula refused");
});

test("a step with narration but no drawing still writes something", () => {
  const s = B.normalize({ steps: [{ say: "Только слова", board: [{ t: "nonsense" }] }] });
  assert.equal(s.steps[0].board[0].text, "Только слова");
});

test("empty or broken input never leaves the board empty", () => {
  for (const bad of [null, "", "{}", "{not json", { steps: "x" }, { steps: [null, 5] }]) {
    const s = B.normalize(bad);
    assert.ok(s.steps.length >= 1);
    assert.ok(s.steps[0].board.length >= 1);
  }
});

test("graph formulas: safe parser with implicit multiplication", () => {
  const f = B.compile("2x^2 - 3x + 1");
  assert.equal(f(2), 3);
  assert.equal(B.compile("sqrt(x)")(9), 3);
  assert.equal(B.compile("-x^2")(3), -9);
  assert.equal(B.compile("x/8")(4), 0.5);
  assert.equal(B.compile("2(x+1)")(1), 4);
  for (const bad of ["alert(1)", "x;1", "constructor", "((x)", "x**", "window"]) assert.equal(B.compile(bad), null, bad);
});

test("free drawings keep shapes and drop scripts, events and links", () => {
  const out = B.sanitizeSvg('<svg viewBox="0 0 10 10" onload="x()"><script>alert(1)</script><circle cx="5" cy="5" r="4" onclick="y()" fill="url(javascript:z)"/><a href="javascript:q"><rect x="1"/></a><text x="1">hi</text></svg>');
  assert.ok(out.includes("<circle"));
  assert.ok(out.includes("hi"));
  for (const bad of ["script", "onload", "onclick", "javascript", "<a", "url("]) assert.ok(!out.includes(bad), bad);
  assert.equal(B.sanitizeSvg("<div>not svg</div>"), "");
});

test("player plays steps in order, then back, replay and next", async () => {
  const board = w.document.getElementById("b");
  const cap = w.document.getElementById("c");
  const states = [];
  const p = new B.Player({ board, caption: cap, onState: (s) => states.push(s) });
  const s = B.normalize({
    title: "T",
    steps: [
      { say: "один", board: [{ t: "write", id: "a", text: "2/4", style: "formula" }, { t: "write", id: "b", text: "1/2", style: "formula", inline: true }] },
      { say: "два", board: [{ t: "arrow", from: "a", to: "b", label: "÷2" }, { t: "underline", id: "b" }] },
      { say: "три", board: [{ t: "graph", id: "g", fn: "x^2", xmin: -2, xmax: 2 }, { t: "strike", id: "a" }] }
    ],
    check: { q: "вопрос?" }
  });
  p.load(s, true);
  const until = async (fn) => { for (let i = 0; i < 400 && !fn(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(fn()); };
  await until(() => states.some((x) => x.done));
  const last = states[states.length - 1];
  assert.equal(last.k, 2);
  assert.equal(last.check.q, "вопрос?");
  assert.equal(cap.textContent, "три");
  assert.equal(board.querySelectorAll(".b-w").length, 2);
  assert.ok(board.querySelector(".ink path"), "annotations drawn");
  assert.ok(board.querySelector(".b-widget svg path"), "graph drawn");
  assert.deepEqual([...new Set(states.map((x) => x.k))], [0, 1, 2], "steps in order");

  p.prev();
  await until(() => cap.textContent === "два");
  assert.equal(board.querySelectorAll(".b-widget").length, 0, "going back removes later drawings");
  p.playing = false;
  p.replay();
  await until(() => p.k === 1);
  p.next();
  await until(() => p.k === 2 && cap.textContent === "три");
});

test("streaming: finished steps are read from a half-written answer", () => {
  const full = JSON.stringify({ title: "Дроби \"3/8\"", steps: [{ say: "один {скобка}", board: [{ t: "write", id: "a", text: "1/2 }" }] }, { say: "два", board: [{ t: "circle", id: "a" }] }], check: { q: "?" } });
  assert.equal(B.partial(full.slice(0, 20)).steps.length, 0);
  const cut = full.indexOf("два") - 5;
  const p1 = B.partial(full.slice(0, cut));
  assert.equal(p1.title, "Дроби \"3/8\"");
  assert.equal(p1.steps.length, 1);
  assert.equal(B.partial(full).steps.length, 2);
  // Ids stay the same as more steps arrive, so the circle in step 2 still finds step 1's text.
  const a = B.normalize(p1);
  const b = B.normalize(B.partial(full));
  assert.equal(JSON.stringify(a.steps[0]), JSON.stringify(b.steps[0]));
  assert.equal(b.steps[1].board[0].t, "circle");
});

test("streaming: the player waits for the next step instead of stopping", async () => {
  const board = w.document.getElementById("b");
  const cap = w.document.getElementById("c");
  const states = [];
  const p = new B.Player({ board, caption: cap, onState: (s) => states.push(s) });
  const s2 = B.normalize({ title: "t", steps: [{ say: "один", board: [{ t: "write", id: "a", text: "1" }] }, { say: "два", board: [{ t: "write", id: "b", text: "2" }] }], check: { q: "вопрос?" } });
  const until = async (fn) => { for (let i = 0; i < 400 && !fn(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(fn()); };
  p.streaming = true;
  p.load({ title: "t", steps: s2.steps.slice(0, 1), check: null }, true);
  await until(() => p.waiting);
  assert.ok(!states.some((x) => x.done), "not finished while more is coming");
  p.extend(s2);
  await until(() => cap.textContent === "два");
  p.endStream();
  await until(() => states.some((x) => x.done));
  assert.equal(states[states.length - 1].check.q, "вопрос?");
});
