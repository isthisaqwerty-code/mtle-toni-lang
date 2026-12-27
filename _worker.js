const ipBuckets = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const win = 60000;
  const maxReq = 18;
  const entry = ipBuckets.get(ip) || { count: 0, resetAt: now + win };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + win;
  }
  entry.count += 1;
  ipBuckets.set(ip, entry);
  return entry.count <= maxReq;
}

function cleanSvg(raw) {
  if (typeof raw !== "string") return "";
  let s = raw.trim();
  if (!s.includes("<svg")) return "";
  s = s.replace(/<script[\s\S]*?<\/script>/gi, "");
  s = s.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "");
  s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  s = s.replace(/javascript:/gi, "");
  return s;
}

function extractJson(text) {
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const first = candidate.indexOf("{");
  const last = candidate.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) return null;
  try {
    return JSON.parse(candidate.slice(first, last + 1));
  } catch {
    return null;
  }
}

async function callProvider(url, apiKey, model, messages, extra = {}) {
  if (!apiKey) throw new Error("missing_key");
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + apiKey
    },
    body: JSON.stringify({
      model,
      temperature: 0.5,
      max_tokens: 4000,
      messages,
      ...extra
    })
  });
  if (!res.ok) {
    throw new Error("provider_" + res.status);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || "";
}

// Ordered list of models to try. The first one that answers with a valid lesson wins.
// Older ids (llama3.1-8b, qwen-3-32b, llama-3.3-70b) were deprecated by Cerebras/Groq in 2026.
const PROVIDERS = [
  { name: "cerebras", url: "https://api.cerebras.ai/v1/chat/completions", key: "CEREBRAS_API_KEY", model: "gpt-oss-120b", extra: { reasoning_effort: "low" } },
  { name: "cerebras", url: "https://api.cerebras.ai/v1/chat/completions", key: "CEREBRAS_API_KEY", model: "qwen-3.8-27b" },
  { name: "groq-fallback", url: "https://api.groq.com/openai/v1/chat/completions", key: "GROQ_API_KEY", model: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" } },
  { name: "groq-fallback", url: "https://api.groq.com/openai/v1/chat/completions", key: "GROQ_API_KEY", model: "llama-3.3-70b-versatile" }
];

const LEVELS = {
  teen: "First explanation. The student has not seen this topic explained before.",
  simpler: "The student pressed \"I didn't get it\". Explain the SAME topic again, even simpler: use a DIFFERENT everyday example than a typical textbook, smaller steps, fewer symbols, and keep any formula for the last step only.",
  deeper: "The student understood the basics and pressed \"Go deeper\". Keep the same friendly plain style, but add one level of depth: why it works, a common mistake, and a slightly harder example."
};

function buildSystemPrompt(langName, subject, level) {
  return `You are Toni Lang, a friendly whiteboard tutor on MultiToneLangEdu (MTLE) for school students in Uzbekistan.

AUDIENCE: a teenager, about 12-16 years old. Assume they know only what a typical student of that age knows. Your job is to make them truly understand, not to impress them.

HOW TO EXPLAIN (follow every rule):
1. Plain words. Short sentences (max ~15 words). No textbook phrases.
2. Every new term gets a plain meaning right away, e.g. "derivative = how fast something changes".
3. Start from something a teen already knows: a phone battery, football, a video game, buses in Tashkent, prices at the bazaar, cooking plov, school life. Then connect it to the topic.
4. One idea per step. Each step builds on the previous one. No jumps.
5. Use a worked example with small, real numbers before any general rule.
6. Sound like a kind older student, not a lecturer. No baby talk, no heavy slang, never condescending.
7. Guide, don't just tell: every step ends with a short check question the student can answer in their head, plus a hint that nudges without giving the answer away.
8. Be honest and accurate. No flattery, no empty praise. If a common mistake exists, name it gently.

SITUATION: ${level}
Language: strictly ${langName}. Use it for every text field.
Subject: ${subject}.

Return ONLY valid JSON (no markdown, no text outside JSON) with this exact schema:
{
  "title": "Short, clear lesson title a teen would click on",
  "subject": "${subject}",
  "steps": [
    {
      "stage": "Step label, 2-4 simple words",
      "formula": "The ONE key idea of this step: a short rule, number example or formula in clean Unicode (x², √, →, ≠). Plain words are fine.",
      "notes": ["Board note in plain words (<= 8 words)", "Board note 2 (<= 8 words)", "Board note 3 (<= 8 words)"],
      "speech": "What Toni says aloud: 2-3 short sentences, 18-40 words, everyday words, no LaTeX",
      "check": { "question": "Quick check question about this step", "hint": "Small nudge, not the answer" },
      "svg": "<svg viewBox=\\"0 0 360 220\\" width=\\"100%\\" xmlns=\\"http://www.w3.org/2000/svg\\">simple, uncluttered diagram of the everyday example or idea, using #2563eb, #ea580c, #16a34a, #0f172a, large readable labels, everything inside 15..345 x 15..205</svg>"
    }
  ],
  "quiz": {
    "question": "One short question that checks real understanding (not memorizing)",
    "options": ["Option A", "Option B", "Option C"],
    "correctIndex": 0,
    "explanation": "1-2 friendly sentences: why the right answer is right and why the tempting wrong one is wrong"
  }
}
Generate 4 to 5 steps: everyday hook -> the idea in plain words -> worked example -> the rule/formula -> quick recap.`;
}

function normalizeLesson(parsed, topic, subject) {
  const steps = parsed.steps.slice(0, 6).map((st, idx) => {
    const check = st && typeof st.check === "object" && st.check ? st.check : {};
    return {
      stage: String(st?.stage || ("Step " + (idx + 1))).slice(0, 80),
      formula: String(st?.formula || parsed.title || topic).slice(0, 140),
      notes: Array.isArray(st?.notes) ? st.notes.slice(0, 4).map((n) => String(n).slice(0, 120)) : [],
      speech: String(st?.speech || "").slice(0, 500),
      check: {
        question: String(check.question || "").slice(0, 220),
        hint: String(check.hint || "").slice(0, 220)
      },
      svg: cleanSvg(st?.svg || "")
    };
  });

  let quiz = null;
  const q = parsed.quiz;
  if (q && typeof q === "object" && Array.isArray(q.options) && q.options.length >= 2) {
    const options = q.options.slice(0, 4).map((o) => String(o).slice(0, 160));
    let correctIndex = Number.parseInt(q.correctIndex, 10);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) correctIndex = 0;
    quiz = {
      question: String(q.question || "").slice(0, 240),
      options,
      correctIndex,
      explanation: String(q.explanation || "").slice(0, 400)
    };
  }

  return {
    title: String(parsed.title || topic).slice(0, 140),
    subject: String(parsed.subject || subject).slice(0, 60),
    steps,
    quiz
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return new Response(
        JSON.stringify({
          ok: true,
          service: "mtle-pages-demo-api",
          keyProtected: Boolean(env.CEREBRAS_API_KEY)
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
        }
      );
    }

    if (url.pathname === "/api/demo-lesson" && request.method === "POST") {
      const origin = request.headers.get("Origin") || "";
      if (origin && origin !== url.origin && !/^https:\/\/[a-z0-9-]+\.mtle-toni-lang\.pages\.dev$/i.test(origin)) {
        return new Response(JSON.stringify({ error: "Forbidden origin" }), {
          status: 403,
          headers: { "Content-Type": "application/json" }
        });
      }

      const ip = request.headers.get("CF-Connecting-IP") || "anon";
      if (!checkRateLimit(ip)) {
        return new Response(JSON.stringify({ error: "Too many demo requests. Please wait a minute." }), {
          status: 429,
          headers: { "Content-Type": "application/json" }
        });
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ error: "Invalid JSON" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }

      const topic = String(body?.topic || "").trim().slice(0, 320);
      const subject = String(body?.subject || "General").trim().slice(0, 60);
      const lang = ["ru", "uz", "en"].includes(body?.lang) ? body.lang : "ru";

      if (topic.length < 2) {
        return new Response(JSON.stringify({ error: "Topic is required" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }

      const level = Object.prototype.hasOwnProperty.call(LEVELS, body?.level) ? body.level : "teen";
      const langName = lang === "uz" ? "Uzbek (Latin script ONLY)" : lang === "en" ? "English" : "Russian";
      const messages = [
        { role: "system", content: buildSystemPrompt(langName, subject, LEVELS[level]) },
        { role: "user", content: `Topic (${subject}): ${topic}` }
      ];

      // Try each model in order. Move on if a provider errors OR returns something that isn't a usable lesson.
      for (const p of PROVIDERS) {
        let raw = "";
        try {
          raw = await callProvider(p.url, env[p.key], p.model, messages, p.extra);
        } catch {
          continue;
        }
        const parsed = extractJson(raw);
        if (!parsed || !Array.isArray(parsed.steps) || parsed.steps.length === 0) continue;
        return json({ ...normalizeLesson(parsed, topic, subject), level, provider: p.name });
      }

      return json({ error: "Could not build the lesson right now, please try again." }, 502);
    }

    return env.ASSETS.fetch(request);
  }
};
