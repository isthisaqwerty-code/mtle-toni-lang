/* MTLI board: turns a tutor reply into a step-by-step chalkboard animation.
 *
 * A reply ("board script") is JSON:
 *   { "title": "Дроби", "steps": [ { "say": "narration", "board": [ op, op ] } ], "check": { "q": "question", "hint": "nudge" } }
 *
 * Ops (all optional fields have safe defaults; anything unknown is dropped):
 *   {"t":"write", "id":"a", "text":"3/8", "style":"title|formula|note", "color":"white|yellow|orange|blue|green|red", "inline":false}
 *   {"t":"underline", "id":"a", "color":"yellow"}      marks a written item
 *   {"t":"circle", "id":"a", "color":"orange"}         rings a written item
 *   {"t":"strike", "id":"a"}                           crosses out a mistake (red)
 *   {"t":"arrow", "from":"a", "to":"b", "label":"÷2"}   arrow between two items
 *   {"t":"pie", "id":"p", "parts":8, "filled":3}        circle cut into equal parts
 *   {"t":"numberline", "id":"n", "from":-5, "to":5, "step":1, "marks":[{"v":3,"label":"3"}]}
 *   {"t":"graph", "id":"g", "fn":"x^2-1", "xmin":-3, "xmax":3}
 *   {"t":"svg", "id":"s", "svg":"<svg viewBox='0 0 320 200'>…</svg>"}   simple drawing, sanitized
 *   {"t":"clear"}                                      wipes the board before the next ops
 *
 * normalize() repairs or drops whatever a model gets wrong; text that isn't JSON at all
 * becomes a script that writes its paragraphs one by one, so the board never stays empty.
 */
(function () {
  "use strict";

  const COLORS = { white: "#f8fafc", yellow: "#fde68a", orange: "#fdba74", blue: "#93c5fd", green: "#86efac", red: "#fca5a5" };
  const STYLES = ["title", "formula", "note"];
  const LIMITS = { steps: 8, ops: 8, text: 140, say: 400 };
  const SVG_NS = "http://www.w3.org/2000/svg";

  // ---------------- parsing & repair ----------------

  function extractJson(text) {
    if (!text || typeof text !== "string") return null;
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    let c = fenced ? fenced[1] : text;
    const a = c.indexOf("{");
    const b = c.lastIndexOf("}");
    if (a === -1 || b <= a) return null;
    c = c.slice(a, b + 1);
    try {
      return JSON.parse(c);
    } catch (e) {
      // common model slips: smart quotes, trailing commas, comments
      const fixed = c
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/,\s*([}\]])/g, "$1")
        .replace(/^\s*\/\/.*$/gm, "");
      try {
        return JSON.parse(fixed);
      } catch (e2) {
        return null;
      }
    }
  }

  function str(v, max) {
    return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max);
  }

  function num(v, def, min, max) {
    const n = Number(v);
    if (!Number.isFinite(n)) return def;
    return Math.min(max, Math.max(min, n));
  }

  function color(c, def) {
    return Object.prototype.hasOwnProperty.call(COLORS, c) ? c : def;
  }

  function normalizeOp(op, ids, nextId) {
    if (!op || typeof op !== "object") return null;
    const t = String(op.t || op.type || op.op || "").toLowerCase();
    const newId = () => {
      let id = str(op.id, 20).replace(/[^\w-]/g, "") || nextId();
      while (ids.has(id)) id += "_";
      ids.add(id);
      return id;
    };
    const ref = (v) => {
      const id = str(v, 20).replace(/[^\w-]/g, "");
      return ids.has(id) ? id : null;
    };
    switch (t) {
      case "write": {
        const text = str(op.text, LIMITS.text);
        if (!text) return null;
        const style = STYLES.includes(op.style) ? op.style : "note";
        return { t, id: newId(), text, style, color: color(op.color, style === "formula" ? "yellow" : "white"), inline: Boolean(op.inline) };
      }
      case "underline":
      case "circle":
      case "strike": {
        const id = ref(op.id || op.target);
        if (!id) return null;
        return { t, id, color: color(op.color, t === "strike" ? "red" : t === "circle" ? "orange" : "yellow") };
      }
      case "arrow": {
        const from = ref(op.from);
        const to = ref(op.to);
        if (!from || !to || from === to) return null;
        return { t, from, to, label: str(op.label, 24), color: color(op.color, "blue") };
      }
      case "pie": {
        const parts = Math.round(num(op.parts, 4, 1, 24));
        return { t, id: newId(), parts, filled: Math.round(num(op.filled, 1, 0, parts)) };
      }
      case "numberline": {
        let from = num(op.from, 0, -1000, 1000);
        let to = num(op.to, 10, -1000, 1000);
        if (to <= from) to = from + 10;
        let step = num(op.step, 1, 1e-6, 1000);
        if ((to - from) / step > 40) step = (to - from) / 40;
        const marks = (Array.isArray(op.marks) ? op.marks : [])
          .slice(0, 6)
          .map((m) => (typeof m === "number" ? { v: m, label: String(m) } : { v: Number(m && m.v), label: str(m && m.label, 12) }))
          .filter((m) => Number.isFinite(m.v) && m.v >= from && m.v <= to)
          .map((m) => ({ v: m.v, label: m.label || String(m.v) }));
        return { t, id: newId(), from, to, step, marks };
      }
      case "graph": {
        const fn = str(op.fn, 60);
        const f = compile(fn);
        if (!f) return null;
        let xmin = num(op.xmin, -5, -1000, 1000);
        let xmax = num(op.xmax, 5, -1000, 1000);
        if (xmax <= xmin) xmax = xmin + 10;
        return { t, id: newId(), fn, xmin, xmax, label: str(op.label, 30) || "y = " + fn };
      }
      case "svg": {
        const svg = sanitizeSvg(op.svg);
        return svg ? { t, id: newId(), svg } : null;
      }
      case "clear":
        return { t };
      default:
        return null;
    }
  }

  // Reads the steps that are already complete in a half-written answer: {"title":..,"steps":[{..},{..},{.. <- cut here
  function partial(text) {
    const src = String(text || "");
    const tm = /"title"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(src);
    let title = "";
    if (tm) try { title = JSON.parse('"' + tm[1] + '"'); } catch (e) { title = tm[1]; }
    const steps = [];
    const at = src.search(/"steps"\s*:\s*\[/);
    if (at < 0) return { title, steps };
    let i = src.indexOf("[", at) + 1;
    let depth = 0, start = -1, inStr = false, esc = false;
    for (; i < src.length; i++) {
      const c = src[i];
      if (inStr) {
        if (esc) esc = false;
        else if (c === "\\") esc = true;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') inStr = true;
      else if (c === "{") { if (depth === 0) start = i; depth++; }
      else if (c === "}") {
        depth--;
        if (depth === 0 && start >= 0) {
          const obj = extractJson(src.slice(start, i + 1));
          if (obj) steps.push(obj);
          start = -1;
        }
      } else if (c === "]" && depth === 0) break;
    }
    return { title, steps };
  }

  function normalize(input) {
    let raw = input;
    if (typeof raw === "string") raw = extractJson(raw) || textToScript(raw);
    if (!raw || typeof raw !== "object") return textToScript("");
    let n = 0;
    const ids = new Set();
    const nextId = () => "x" + ++n;
    const steps = (Array.isArray(raw.steps) ? raw.steps : [])
      .slice(0, LIMITS.steps)
      .map((s) => {
        if (!s || typeof s !== "object") return null;
        const say = str(s.say || s.speech || s.text, LIMITS.say);
        const list = Array.isArray(s.board) ? s.board : Array.isArray(s.ops) ? s.ops : [];
        const board = list.slice(0, LIMITS.ops).map((op) => normalizeOp(op, ids, nextId)).filter(Boolean);
        if (!board.length && say) board.push({ t: "write", id: (ids.add(nextId()), "x" + n), text: say.slice(0, LIMITS.text), style: "note", color: "white", inline: false });
        return board.length || say ? { say, board } : null;
      })
      .filter(Boolean);
    if (!steps.length) return textToScript(typeof input === "string" ? input : "");
    const check = raw.check && typeof raw.check === "object" ? { q: str(raw.check.q || raw.check.question, 240), hint: str(raw.check.hint, 200) } : null;
    return { title: str(raw.title, 80), steps, check: check && check.q ? check : null };
  }

  // Plain text fallback: each paragraph becomes a step that writes itself on the board.
  function textToScript(text) {
    const paras = String(text || "")
      .replace(/```[\s\S]*?```/g, "")
      .split(/\n\s*\n|\n(?=\s*(?:[-*•]|\d+[.)])\s)/)
      .map((p) => p.replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .slice(0, LIMITS.steps);
    if (!paras.length) paras.push("…");
    let n = 0;
    const steps = paras.map((p) => ({
      say: p.slice(0, LIMITS.say),
      board: [{ t: "write", id: "p" + ++n, text: p.slice(0, LIMITS.text), style: "note", color: "white", inline: false }]
    }));
    const last = paras[paras.length - 1];
    return { title: "", steps, check: /\?\s*$/.test(last) ? { q: last.slice(0, 240), hint: "" } : null };
  }

  // Short plain text of a script, sent back to the model as conversation history.
  function scriptToText(s) {
    if (!s) return "";
    const parts = [];
    if (s.title) parts.push(s.title);
    for (const st of s.steps) {
      if (st.say) parts.push(st.say);
      for (const op of st.board) if (op.t === "write" && op.text !== st.say) parts.push(op.text);
    }
    if (s.check) parts.push(s.check.q);
    return parts.join("\n").slice(0, 2400);
  }

  // ---------------- safe math for graphs ----------------

  const FUNCS = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10 };

  function compile(src) {
    if (!src || src.length > 60) return null;
    const s = src.replace(/\s+/g, "").replace(/·|×/g, "*").replace(/−/g, "-").replace(/²/g, "^2").replace(/³/g, "^3").replace(/^y=/i, "");
    if (!/^[0-9x.+\-*/^()a-z]+$/i.test(s)) return null;
    const tokens = s.match(/\d+(\.\d+)?|x|pi|e|sin|cos|tan|sqrt|abs|ln|log|[+\-*/^()]/gi);
    if (!tokens || tokens.join("") !== s) return null;
    // insert implicit multiplication: 2x, 2(x), x(…), )(
    const tk = [];
    for (const t of tokens) {
      const prev = tk[tk.length - 1];
      const prevVal = prev && (/^[\d.]+$/.test(prev) || prev === "x" || prev === ")" || prev === "pi" || prev === "e");
      const curStart = /^[\d.]+$/.test(t) || t === "x" || t === "(" || t === "pi" || t === "e" || FUNCS[t];
      if (prevVal && curStart) tk.push("*");
      tk.push(t.toLowerCase());
    }
    // shunting-yard
    const out = [];
    const ops = [];
    const prec = { "+": 1, "-": 1, "*": 2, "/": 2, "u-": 2.5, "^": 3 }; // -x^2 = -(x^2)
    let prevType = "op";
    for (const t of tk) {
      if (/^[\d.]+$/.test(t)) { out.push(Number(t)); prevType = "val"; }
      else if (t === "x" || t === "pi" || t === "e") { out.push(t); prevType = "val"; }
      else if (FUNCS[t]) { ops.push(t); prevType = "op"; }
      else if (t === "(") { ops.push(t); prevType = "op"; }
      else if (t === ")") {
        while (ops.length && ops[ops.length - 1] !== "(") out.push(ops.pop());
        if (!ops.length) return null;
        ops.pop();
        if (ops.length && FUNCS[ops[ops.length - 1]]) out.push(ops.pop());
        prevType = "val";
      } else {
        const o = t === "-" && prevType === "op" ? "u-" : t;
        if (t === "+" && prevType === "op") continue;
        while (o !== "u-" && ops.length) {
          const top = ops[ops.length - 1];
          if (top === "(" || FUNCS[top]) break;
          if (prec[top] > prec[o] || (prec[top] === prec[o] && o !== "^" && o !== "u-")) out.push(ops.pop());
          else break;
        }
        ops.push(o);
        prevType = "op";
      }
    }
    while (ops.length) {
      const o = ops.pop();
      if (o === "(") return null;
      out.push(o);
    }
    const f = (x) => {
      const st = [];
      for (const t of out) {
        if (typeof t === "number") st.push(t);
        else if (t === "x") st.push(x);
        else if (t === "pi") st.push(Math.PI);
        else if (t === "e") st.push(Math.E);
        else if (t === "u-") st.push(-st.pop());
        else if (FUNCS[t]) st.push(FUNCS[t](st.pop()));
        else {
          const b = st.pop();
          const a = st.pop();
          if (a === undefined || b === undefined) return NaN;
          st.push(t === "+" ? a + b : t === "-" ? a - b : t === "*" ? a * b : t === "/" ? a / b : Math.pow(a, b));
        }
      }
      return st.length === 1 ? st[0] : NaN;
    };
    return Number.isFinite(f(0.5)) || Number.isFinite(f(1.5)) ? f : null;
  }

  // ---------------- SVG sanitizer (allow-list) ----------------

  const SVG_TAGS = ["svg", "g", "path", "line", "polyline", "polygon", "rect", "circle", "ellipse", "text", "tspan"];
  const SVG_ATTRS = ["viewBox", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "d", "points", "width", "height", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "opacity", "font-size", "font-weight", "text-anchor", "transform", "dominant-baseline"];

  function sanitizeSvg(src) {
    if (typeof src !== "string" || src.length > 8000 || typeof DOMParser === "undefined") return "";
    let doc;
    try {
      doc = new DOMParser().parseFromString(src, "image/svg+xml");
    } catch (e) {
      return "";
    }
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== "svg" || doc.getElementsByTagName("parsererror").length) return "";
    const clean = (el) => {
      const tag = el.nodeName.toLowerCase();
      if (!SVG_TAGS.includes(tag)) return null;
      const out = document.createElementNS(SVG_NS, tag);
      for (const a of Array.from(el.attributes)) {
        const v = a.value;
        if (SVG_ATTRS.includes(a.name) && !/url\(|javascript:|expression|[<>]/i.test(v) && v.length < 2000) out.setAttribute(a.name, v);
      }
      for (const ch of Array.from(el.childNodes)) {
        if (ch.nodeType === 3) {
          if (tag === "text" || tag === "tspan") out.appendChild(document.createTextNode(ch.nodeValue.slice(0, 80)));
        } else if (ch.nodeType === 1) {
          const c = clean(ch);
          if (c) out.appendChild(c);
        }
      }
      return out;
    };
    const svg = clean(root);
    if (!svg) return "";
    if (!svg.getAttribute("viewBox")) svg.setAttribute("viewBox", "0 0 320 200");
    svg.removeAttribute("width");
    svg.removeAttribute("height");
    return new XMLSerializer().serializeToString(svg);
  }

  // ---------------- player ----------------

  const reduceMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let SPEED = 1; // tests set this low so the animations finish quickly
  const wait = (ms) => new Promise((r) => setTimeout(r, ms * SPEED));

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function svgEl(tag, attrs) {
    const e = document.createElementNS(SVG_NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  // Draws a stroke from nothing using pathLength=1, so no length measuring is needed.
  async function drawStroke(node, animate, ms) {
    node.setAttribute("pathLength", "1");
    node.style.strokeDasharray = "1";
    if (!animate) {
      node.style.strokeDashoffset = "0";
      return;
    }
    node.style.strokeDashoffset = "1";
    node.style.transition = "stroke-dashoffset " + ms + "ms ease-out";
    await wait(20);
    node.style.strokeDashoffset = "0";
    await wait(ms);
  }

  class Player {
    constructor(opts) {
      this.board = opts.board; // element that holds the drawing
      this.caption = opts.caption; // element for the narration line
      this.onState = opts.onState || (() => {});
      this.speak = opts.speak || null; // async (text) => void, or null when sound is off
      this.prelude = opts.prelude || null; // () => node drawn above the script (the student's question)
      this.script = null;
      this.k = 0;
      this.playing = false;
      this.token = 0;
      this.items = new Map();
    }

    load(script, autoplay = true) {
      this.script = script;
      this.k = 0;
      this.playing = autoplay;
      this.go(0, autoplay);
    }

    get count() {
      return this.script ? this.script.steps.length : 0;
    }

    next() {
      if (this.k < this.count - 1) this.go(this.k + 1, true);
      else this.finish();
    }

    prev() {
      if (this.k > 0) this.go(this.k - 1, true);
      else this.go(0, true);
    }

    replay() {
      this.go(this.k, true);
    }

    toggle() {
      this.playing = !this.playing;
      if (this.playing) this.go(this.k, true);
      else {
        this.token++;
        this.go(this.k, false);
      }
    }

    // Draw steps 0..k-1 instantly, then step k (animated or not).
    async go(k, animate) {
      const token = ++this.token;
      this.k = k;
      this.done = false;
      this.resetBoard();
      for (let i = 0; i < k; i++) await this.applyStep(i, false, token);
      if (token !== this.token) return;
      this.onState(this.state());
      await this.applyStep(k, animate && !reduceMotion(), token);
      if (token !== this.token) return;
      this.onState(this.state());
      if (!this.playing || !animate) return;
      const say = this.script.steps[k].say;
      if (this.speak && say) await this.speak(say);
      else await wait(Math.min(5000, Math.max(1400, say.split(" ").length * 260)));
      if (token !== this.token || !this.playing) return;
      if (k < this.count - 1) this.go(k + 1, true);
      else this.finish();
    }

    finish() {
      if (this.streaming) {
        // Reached the last step that has arrived: wait for the next one instead of stopping.
        this.waiting = this.playing;
        this.onState(this.state());
        return;
      }
      this.playing = false;
      this.done = true;
      this.onState(this.state());
    }

    // A longer version of the same script arrived (streaming). Steps already drawn stay as they are.
    extend(script) {
      if (!this.script) return this.load(script, true);
      const had = this.count;
      this.script = script;
      if (this.waiting && script.steps.length > had) {
        this.waiting = false;
        this.go(had, true);
      } else this.onState(this.state());
    }

    endStream() {
      this.streaming = false;
      if (this.waiting) {
        this.waiting = false;
        this.finish();
      } else this.onState(this.state());
    }

    redraw() {
      if (!this.script) return;
      const keepPlaying = this.playing;
      this.playing = false;
      this.go(this.k, false).then(() => { this.playing = keepPlaying; });
    }

    state() {
      return { k: this.k, count: this.count, playing: this.playing, done: Boolean(this.done), check: this.script && this.script.check, streaming: Boolean(this.streaming) };
    }

    resetBoard() {
      this.board.innerHTML = "";
      this.items.clear();
      this.flow = el("div", "flow");
      this.overlay = svgEl("svg", { class: "ink", "aria-hidden": "true" });
      this.board.append(this.flow, this.overlay);
      this.line = null;
      if (this.prelude) {
        const pre = this.prelude();
        if (pre) this.flow.appendChild(pre);
      }
      if (this.script && this.script.title) {
        const t = el("div", "b-title", this.script.title);
        this.flow.appendChild(t);
      }
      if (this.caption) this.caption.textContent = "";
    }

    async applyStep(i, animate, token) {
      const step = this.script && this.script.steps[i];
      if (!step) return;
      if (this.caption) this.caption.textContent = step.say;
      for (const op of step.board) {
        if (token !== this.token) return;
        await this.op(op, animate);
        if (animate) await wait(160);
      }
    }

    place(node, inline) {
      if (inline && this.line) this.line.appendChild(node);
      else {
        this.line = el("div", "b-line");
        this.line.appendChild(node);
        this.flow.appendChild(this.line);
      }
      if (animate_scroll(this.board)) node.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }

    rect(id) {
      const n = this.items.get(id);
      if (!n) return null;
      const r = n.getBoundingClientRect();
      const b = this.board.getBoundingClientRect();
      return { x: r.left - b.left + this.board.scrollLeft, y: r.top - b.top + this.board.scrollTop, w: r.width, h: r.height };
    }

    fitOverlay() {
      this.overlay.setAttribute("width", this.board.scrollWidth);
      this.overlay.setAttribute("height", this.board.scrollHeight);
    }

    async op(op, animate) {
      switch (op.t) {
        case "clear":
          this.flow.innerHTML = "";
          this.overlay.innerHTML = "";
          this.items.clear();
          this.line = null;
          return;
        case "write": {
          const n = el("span", "b-w b-" + op.style);
          n.style.color = COLORS[op.color];
          this.items.set(op.id, n);
          this.place(n, op.inline);
          if (!animate) {
            n.textContent = op.text;
            return;
          }
          n.classList.add("writing");
          const chars = Array.from(op.text);
          const per = Math.max(12, Math.min(40, 1100 / chars.length));
          for (let c = 1; c <= chars.length; c++) {
            n.textContent = chars.slice(0, c).join("");
            await wait(per);
          }
          n.classList.remove("writing");
          return;
        }
        case "underline":
        case "circle":
        case "strike": {
          const r = this.rect(op.id);
          if (!r) return;
          this.fitOverlay();
          const stroke = COLORS[op.color];
          let node;
          if (op.t === "underline") {
            const y = r.y + r.h + 2;
            node = svgEl("path", { d: `M${r.x - 2} ${y} Q${r.x + r.w / 2} ${y + 5} ${r.x + r.w + 4} ${y - 1}`, stroke, fill: "none", "stroke-width": 3.5, "stroke-linecap": "round" });
          } else if (op.t === "circle") {
            node = svgEl("ellipse", { cx: r.x + r.w / 2, cy: r.y + r.h / 2, rx: r.w / 2 + 12, ry: r.h / 2 + 8, stroke, fill: "none", "stroke-width": 3 });
          } else {
            node = svgEl("path", { d: `M${r.x - 4} ${r.y + r.h * 0.62} L${r.x + r.w + 4} ${r.y + r.h * 0.38}`, stroke, fill: "none", "stroke-width": 4, "stroke-linecap": "round" });
          }
          this.overlay.appendChild(node);
          await drawStroke(node, animate, 450);
          return;
        }
        case "arrow": {
          const a = this.rect(op.from);
          const b = this.rect(op.to);
          if (!a || !b) return;
          this.fitOverlay();
          const stroke = COLORS[op.color];
          const sameRow = Math.abs(a.y - b.y) < Math.max(a.h, b.h) / 2;
          let x1, y1, x2, y2, cx, cy;
          if (sameRow) {
            x1 = a.x + a.w / 2; y1 = a.y - 4; x2 = b.x + b.w / 2; y2 = b.y - 4;
            cx = (x1 + x2) / 2; cy = Math.min(y1, y2) - 26;
          } else {
            x1 = a.x + a.w / 2; y1 = a.y + a.h + 2; x2 = b.x + b.w / 2; y2 = b.y - 4;
            cx = Math.max(a.x + a.w, b.x + b.w) + 30; cy = (y1 + y2) / 2;
          }
          const path = svgEl("path", { d: `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`, stroke, fill: "none", "stroke-width": 3, "stroke-linecap": "round" });
          this.overlay.appendChild(path);
          await drawStroke(path, animate, 500);
          const ang = Math.atan2(y2 - cy, x2 - cx);
          const head = svgEl("path", {
            d: `M${x2 - 11 * Math.cos(ang - 0.45)} ${y2 - 11 * Math.sin(ang - 0.45)} L${x2} ${y2} L${x2 - 11 * Math.cos(ang + 0.45)} ${y2 - 11 * Math.sin(ang + 0.45)}`,
            stroke, fill: "none", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round"
          });
          this.overlay.appendChild(head);
          await drawStroke(head, animate, 150);
          if (op.label) {
            const tx = svgEl("text", { x: (x1 + x2) / 2 + (sameRow ? 0 : 0), y: sameRow ? cy + 6 : (y1 + y2) / 2, fill: stroke, "font-size": 18, "text-anchor": sameRow ? "middle" : "start", class: "b-label" });
            if (!sameRow) tx.setAttribute("x", cx + 8);
            tx.textContent = op.label;
            this.overlay.appendChild(tx);
          }
          return;
        }
        case "pie": {
          const box = el("div", "b-widget b-pie");
          const svg = svgEl("svg", { viewBox: "0 0 200 200", role: "img", "aria-label": op.filled + "/" + op.parts });
          box.appendChild(svg);
          this.items.set(op.id, box);
          this.place(box, false);
          const cx = 100, cy = 100, r = 86;
          const slices = [];
          for (let i = 0; i < op.parts; i++) {
            let d;
            if (op.parts === 1) d = `M${cx - r} ${cy}A${r} ${r} 0 1 1 ${cx + r} ${cy}A${r} ${r} 0 1 1 ${cx - r} ${cy}Z`;
            else {
              const a1 = (i / op.parts) * 2 * Math.PI - Math.PI / 2;
              const a2 = ((i + 1) / op.parts) * 2 * Math.PI - Math.PI / 2;
              const large = a2 - a1 > Math.PI ? 1 : 0;
              d = `M${cx} ${cy}L${(cx + r * Math.cos(a1)).toFixed(1)} ${(cy + r * Math.sin(a1)).toFixed(1)}A${r} ${r} 0 ${large} 1 ${(cx + r * Math.cos(a2)).toFixed(1)} ${(cy + r * Math.sin(a2)).toFixed(1)}Z`;
            }
            const p = svgEl("path", { d, fill: "transparent", stroke: COLORS.white, "stroke-width": 3, "stroke-linejoin": "round" });
            svg.appendChild(p);
            slices.push(p);
          }
          for (const p of slices) await drawStroke(p, animate, 120);
          for (let i = 0; i < op.filled; i++) {
            slices[i].style.transition = animate ? "fill .35s ease" : "";
            slices[i].setAttribute("fill", COLORS.orange);
            if (animate) await wait(260);
          }
          return;
        }
        case "numberline": {
          const box = el("div", "b-widget b-wide");
          const W = 320, H = 74, pad = 18;
          const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}` });
          box.appendChild(svg);
          this.items.set(op.id, box);
          this.place(box, false);
          const X = (v) => pad + ((v - op.from) / (op.to - op.from)) * (W - pad * 2);
          const axis = svgEl("path", { d: `M${pad - 6} 34 L${W - pad + 8} 34 M${W - pad + 2} 28 L${W - pad + 8} 34 L${W - pad + 2} 40`, stroke: COLORS.white, fill: "none", "stroke-width": 2.5, "stroke-linecap": "round" });
          svg.appendChild(axis);
          await drawStroke(axis, animate, 450);
          const ticks = Math.round((op.to - op.from) / op.step);
          const every = Math.ceil((ticks + 1) / 11);
          for (let i = 0; i <= ticks; i++) {
            const v = op.from + i * op.step;
            const t = svgEl("path", { d: `M${X(v)} 28 L${X(v)} 40`, stroke: COLORS.white, "stroke-width": 2 });
            svg.appendChild(t);
            if (i % every === 0) {
              const lb = svgEl("text", { x: X(v), y: 58, fill: COLORS.white, "font-size": 12, "text-anchor": "middle", opacity: 0.8 });
              lb.textContent = String(Math.round(v * 100) / 100);
              svg.appendChild(lb);
            }
          }
          for (const m of op.marks) {
            const dot = svgEl("circle", { cx: X(m.v), cy: 34, r: 7, fill: COLORS.orange });
            const lb = svgEl("text", { x: X(m.v), y: 18, fill: COLORS.orange, "font-size": 15, "font-weight": 700, "text-anchor": "middle" });
            lb.textContent = m.label;
            if (animate) { dot.style.opacity = 0; lb.style.opacity = 0; }
            svg.append(dot, lb);
            if (animate) {
              dot.style.transition = lb.style.transition = "opacity .3s";
              await wait(30);
              dot.style.opacity = lb.style.opacity = 1;
              await wait(300);
            }
          }
          return;
        }
        case "graph": {
          const f = compile(op.fn);
          const box = el("div", "b-widget b-wide");
          const W = 320, H = 210, pad = 22;
          const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}` });
          box.appendChild(svg);
          this.items.set(op.id, box);
          this.place(box, false);
          const pts = [];
          for (let i = 0; i <= 120; i++) {
            const x = op.xmin + (i / 120) * (op.xmax - op.xmin);
            const y = f ? f(x) : NaN;
            pts.push([x, Number.isFinite(y) ? y : NaN]);
          }
          const ys = pts.map((p) => p[1]).filter(Number.isFinite);
          let ymin = Math.min(0, ...ys), ymax = Math.max(0, ...ys);
          if (!ys.length) { ymin = -1; ymax = 1; }
          if (ymax - ymin < 1e-9) { ymax += 1; ymin -= 1; }
          const spanY = ymax - ymin;
          ymax += spanY * 0.08; ymin -= spanY * 0.08;
          const X = (x) => pad + ((x - op.xmin) / (op.xmax - op.xmin)) * (W - pad * 2);
          const Y = (y) => H - pad - ((y - ymin) / (ymax - ymin)) * (H - pad * 2);
          const x0 = op.xmin <= 0 && op.xmax >= 0 ? X(0) : pad;
          const axes = svgEl("path", { d: `M${pad - 6} ${Y(0)} L${W - pad + 6} ${Y(0)} M${x0} ${H - pad + 6} L${x0} ${pad - 6}`, stroke: COLORS.white, "stroke-width": 2, fill: "none", opacity: 0.85 });
          svg.appendChild(axes);
          await drawStroke(axes, animate, 350);
          let d = "";
          let pen = false;
          for (const [x, y] of pts) {
            if (!Number.isFinite(y) || y > ymax * 4 + 10 || y < ymin * 4 - 10) { pen = false; continue; }
            d += (pen ? "L" : "M") + X(x).toFixed(1) + " " + Y(y).toFixed(1);
            pen = true;
          }
          if (d) {
            const curve = svgEl("path", { d, stroke: COLORS.yellow, "stroke-width": 3.5, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });
            svg.appendChild(curve);
            await drawStroke(curve, animate, 900);
          }
          const lb = svgEl("text", { x: W - pad, y: pad + 4, fill: COLORS.yellow, "font-size": 15, "font-weight": 700, "text-anchor": "end" });
          lb.textContent = op.label;
          svg.appendChild(lb);
          return;
        }
        case "svg": {
          const box = el("div", "b-widget b-wide b-free");
          box.innerHTML = op.svg; // sanitized by normalize()
          this.items.set(op.id, box);
          this.place(box, false);
          if (animate) {
            const strokes = box.querySelectorAll("path,line,polyline,polygon,rect,circle,ellipse");
            for (const s of Array.from(strokes).slice(0, 40)) await drawStroke(s, true, 140);
          }
          return;
        }
      }
    }
  }

  function animate_scroll(board) {
    return board && board.scrollHeight > board.clientHeight + 8 && typeof Element !== "undefined" && Element.prototype.scrollIntoView;
  }

  window.MTLI_BOARD = { normalize, partial, textToScript, scriptToText, compile, sanitizeSvg, extractJson, Player, COLORS, setSpeed: (k) => { SPEED = k; } };
})();
