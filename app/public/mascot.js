/* Toni the chalk cloud: MTLI's mascot. Pure SVG + CSS, changes its look with the mood.
 *
 * Moods and looks:
 *   calm      soft blue cloud that slowly breathes
 *   joy       sunny yellow, sparks rise around it
 *   proud     gold with a glow of rays
 *   angry     fire: orange-red body, flames flicker on the outline
 *   sad       water: blue-teal body, rain falls, a wave rocks inside
 *   bored     grey fog, drifts slowly, sleepy eyes
 *   anxious   violet, the outline trembles, small static sparks
 *   confused  lavender, question marks spin around it
 *   curious   green, fireflies float around it
 *   support   plain white, no effects (used when the conversation is serious)
 *
 * Mood is read only from what the student says or did (text, check results, errors in a row)
 * and, in a voice call, from loudness and pace measured in the browser. Nothing about mood is saved.
 */
(function () {
  "use strict";

  const MOODS = ["calm", "joy", "proud", "angry", "sad", "bored", "anxious", "confused", "curious", "support"];

  // How Toni answers each mood: it shows it understood, then moves gently to a steadier state.
  const RESPONSE = { calm: "calm", joy: "joy", proud: "proud", angry: "calm", sad: "calm", bored: "curious", anxious: "calm", confused: "curious", curious: "curious", support: "support" };

  const BODY = "M60 22c10-14 34-14 42 2 14-4 28 8 24 24 12 6 12 26-2 32 2 16-14 26-28 20-8 12-30 12-38 0-14 6-30-4-28-20-14-6-14-26-2-32-4-16 12-28 26-24z";

  function particles(cls, n) {
    let s = "";
    for (let i = 0; i < n; i++) s += `<span class="p ${cls}" style="--i:${i};--x:${(i * 37) % 100};--d:${(i * 0.37) % 1.6}s"></span>`;
    return s;
  }

  function build(size) {
    const wrap = document.createElement("div");
    wrap.className = "mascot m-calm";
    wrap.style.setProperty("--size", (size || 120) + "px");
    wrap.setAttribute("role", "img");
    wrap.innerHTML = `
      <div class="m-fx m-rays"></div>
      <div class="m-fx m-rain">${particles("drop", 9)}</div>
      <div class="m-fx m-sparks">${particles("spark", 8)}</div>
      <div class="m-fx m-flames">${particles("flame", 7)}</div>
      <div class="m-fx m-qs">${particles("q", 3)}</div>
      <div class="m-fx m-flies">${particles("fly", 6)}</div>
      <svg class="m-svg" viewBox="0 0 164 140" aria-hidden="true">
        <defs>
          <radialGradient id="mg-fire" cx="50%" cy="70%" r="70%"><stop offset="0" stop-color="#fde047"/><stop offset=".55" stop-color="#fb923c"/><stop offset="1" stop-color="#dc2626"/></radialGradient>
          <linearGradient id="mg-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dd3fc"/><stop offset="1" stop-color="#0e7490"/></linearGradient>
          <radialGradient id="mg-gold" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#fef3c7"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>
          <clipPath id="mg-clip"><path d="${BODY}"/></clipPath>
        </defs>
        <g class="m-body">
          <path class="m-shape" d="${BODY}"/>
          <g clip-path="url(#mg-clip)"><path class="m-wave" d="M0 92 Q20 84 40 92 T80 92 T120 92 T160 92 T200 92 V140 H0Z"/></g>
          <path class="m-chalk" d="${BODY}" fill="none"/>
          <g class="m-face">
            <ellipse class="m-eye l" cx="62" cy="68" rx="7" ry="9"/>
            <ellipse class="m-eye r" cx="102" cy="68" rx="7" ry="9"/>
            <circle class="m-shine" cx="64.5" cy="64.5" r="2.4"/><circle class="m-shine" cx="104.5" cy="64.5" r="2.4"/>
            <path class="m-brow l" d="M52 54 L70 56"/><path class="m-brow r" d="M94 56 L112 54"/>
            <ellipse class="m-cheek" cx="50" cy="84" rx="7" ry="4"/><ellipse class="m-cheek" cx="114" cy="84" rx="7" ry="4"/>
            <path class="m-mouth" d="M70 88 Q82 98 94 88"/>
            <ellipse class="m-talk" cx="82" cy="91" rx="8" ry="0"/>
          </g>
        </g>
      </svg>`;
    return wrap;
  }

  class Mascot {
    constructor(container, size) {
      this.el = build(size);
      container.appendChild(this.el);
      this.mood = "calm";
      this.timer = null;
    }

    set(mood) {
      if (!MOODS.includes(mood)) mood = "calm";
      this.mood = mood;
      this.el.className = this.el.className.replace(/\bm-[a-z]+\b/g, "").trim() + " m-" + mood;
      this.el.setAttribute("aria-label", mood);
    }

    // Show the student's mood first, then move to Toni's steadier answer state.
    react(studentMood, delayMs) {
      clearTimeout(this.timer);
      this.set(studentMood);
      const next = RESPONSE[studentMood] || "calm";
      if (next !== studentMood) this.timer = setTimeout(() => this.set(next), delayMs == null ? 1600 : delayMs);
    }

    // 0..1 loudness of Toni's voice -> mouth opening
    talk(level) {
      const mouth = this.el.querySelector(".m-talk");
      const ry = Math.max(0, Math.min(1, level)) * 9;
      mouth.setAttribute("ry", ry.toFixed(1));
      this.el.classList.toggle("talking", level > 0.02);
    }

    listening(on) {
      this.el.classList.toggle("listening", Boolean(on));
    }
  }

  // ---------------- mood from words and context ----------------

  const WORDS = {
    angry: ["бесит", "злюсь", "злой", "достал", "ненавижу", "раздража", "задолбал", "капец", "тупая задача", "тупой", "jahlim", "asabim", "jinni qil", "yomon ko'raman", "angry", "hate", "annoying", "mad at", "pissed"],
    sad: ["двойк", "получил 2", "получила 2", "грустно", "плохо", "расстро", "плакать", "ничего не получается", "я тупой", "я тупая", "провалил", "завалил", "xafa", "yomon baho", "ikki oldim", "yig'la", "sad", "failed", "got a 2", "upset", "cry"],
    bored: ["скучно", "надоело", "неинтересно", "лень", "зачем мне это", "zerikarli", "erinyapman", "boring", "bored", "lazy", "why do i need"],
    anxious: ["боюсь", "страшно", "волнуюсь", "контрольн", "экзамен завтра", "переживаю", "не успею", "qo'rqaman", "hayajon", "imtihon ertaga", "nervous", "scared", "worried", "anxious", "test tomorrow"],
    confused: ["не понимаю", "не понял", "не поняла", "запутал", "как это", "что это значит", "tushunmadim", "tushunmayapman", "don't get", "confused", "what does it mean"],
    joy: ["ура", "класс", "круто", "получилось", "понял!", "поняла!", "супер", "пятёрк", "получил 5", "zo'r", "tushundim", "besh oldim", "yay", "awesome", "got it", "cool"],
    proud: ["сам решил", "сама решила", "смог", "смогла", "я решил", "o'zim yechdim", "uddaladim", "i did it", "solved it myself"],
    curious: ["интересно", "а почему", "почему", "а зачем", "а как", "а что если", "qiziq", "nega", "interesting", "why", "what if"]
  };

  // Phrases that mean the conversation is no longer a game. Kept short and specific on purpose.
  const CRISIS = [
    "не хочу жить", "хочу умереть", "покончить с собой", "убить себя", "убью себя", "суицид", "самоубий", "порезать себя", "режу себя", "причинить себе вред", "лучше бы меня не было", "меня бьют",
    "yashagim kelmayapti", "o'lgim keladi", "o'zimni o'ldir", "o'zimga zarar", "meni urishadi",
    "kill myself", "want to die", "suicide", "hurt myself", "cut myself", "end my life", "someone hurts me"
  ];

  function norm(t) {
    return " " + String(t || "").toLowerCase().replace(/ё/g, "е").replace(/[’`ʻʼ]/g, "'") + " ";
  }

  function isCrisis(text) {
    const s = norm(text);
    return CRISIS.some((p) => s.includes(p.replace(/ё/g, "е")));
  }

  // ctx: { wrongInRow, lastScore (0..1), voice: { loud: 0..1, fast: 0..1 } }
  function detect(text, ctx) {
    const s = norm(text);
    if (isCrisis(s)) return "support";
    const score = {};
    for (const m in WORDS) {
      for (const w of WORDS[m]) if (s.includes(w.replace(/ё/g, "е"))) score[m] = (score[m] || 0) + 1;
    }
    if (/!{2,}/.test(s)) score.angry = (score.angry || 0) + 0.5;
    if (/\?{2,}/.test(s)) score.confused = (score.confused || 0) + 0.5;
    if (ctx) {
      if (ctx.wrongInRow >= 3) score.angry = (score.angry || 0) + 0.8;
      if (ctx.lastScore != null && ctx.lastScore < 0.5) score.sad = (score.sad || 0) + 0.8;
      if (ctx.lastScore === 1) score.proud = (score.proud || 0) + 1;
      if (ctx.voice) {
        const { loud = 0.5, fast = 0.5 } = ctx.voice;
        if (loud > 0.75 && fast > 0.6) score.angry = (score.angry || 0) + 0.6;
        if (loud > 0.7 && fast <= 0.6) score.joy = (score.joy || 0) + 0.3;
        if (loud < 0.25 && fast < 0.4) score.sad = (score.sad || 0) + 0.4;
        if (loud < 0.3) score.bored = (score.bored || 0) + 0.2;
        if (fast > 0.8 && loud <= 0.75) score.anxious = (score.anxious || 0) + 0.4;
      }
    }
    let best = "calm";
    let top = 0.6;
    for (const m in score) if (score[m] > top) { top = score[m]; best = m; }
    return best;
  }

  window.MTLI_MASCOT = { Mascot, detect, isCrisis, MOODS, RESPONSE };
})();
