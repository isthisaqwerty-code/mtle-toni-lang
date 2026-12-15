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

async function callProvider(url, apiKey, model, messages) {
  if (!apiKey) throw new Error("missing_key");
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + apiKey
    },
    body: JSON.stringify({
      model,
      temperature: 0.45,
      max_tokens: 2400,
      messages
    })
  });
  if (!res.ok) {
    throw new Error("provider_" + res.status);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || "";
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

      const langName = lang === "uz" ? "Uzbek (Latin script ONLY)" : lang === "en" ? "English" : "Russian";
      const systemPrompt = `You are Toni Lang, a charismatic whiteboard AI tutor on MultiToneLangEdu (MTLE).
Explain in the style of Mark Rober and Veritasium: warm, vivid everyday analogy first, zero dry textbook clichés, instant "aha!" clarity.
Language: strictly ${langName}.
Subject: ${subject}.
Return ONLY valid JSON (no markdown outside JSON) with this exact schema:
{
  "title": "Short engaging lesson title",
  "subject": "${subject}",
  "steps": [
    {
      "stage": "Short step label (2-4 words)",
      "formula": "Key formula, rule, date, or core concept for the blue pill (clean Unicode math like x², √, →, ≠)",
      "notes": ["Short crisp board note 1 (<= 10 words)", "Short crisp board note 2 (<= 10 words)", "Short crisp board note 3 (<= 10 words)"],
      "speech": "Natural spoken Mark Rober explanation (20-34 words, no raw LaTeX)",
      "svg": "<svg viewBox=\\"0 0 360 220\\" width=\\"100%\\" xmlns=\\"http://www.w3.org/2000/svg\\">clean educational diagram using #2563eb, #ea580c, #16a34a, #0f172a strokes/shapes/text with clear labels inside 15..345 x 15..205</svg>"
    }
  ],
  "quiz": {
    "question": "Short 1-sentence understanding check",
    "options": ["Option A", "Option B", "Option C"],
    "correctIndex": 0,
    "explanation": "1-sentence friendly explanation"
  }
}
Generate 4 to 5 well-paced steps that teach the topic from curiosity hook to mastery.`;

      const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Topic (${subject}): ${topic}` }
      ];

      let raw = "";
      let usedProvider = "cerebras";
      try {
        raw = await callProvider(
          "https://api.cerebras.ai/v1/chat/completions",
          env.CEREBRAS_API_KEY,
          "llama3.1-8b",
          messages
        );
      } catch {
        try {
          raw = await callProvider(
            "https://api.cerebras.ai/v1/chat/completions",
            env.CEREBRAS_API_KEY,
            "qwen-3-32b",
            messages
          );
        } catch {
          usedProvider = "groq-fallback";
          raw = await callProvider(
            "https://api.groq.com/openai/v1/chat/completions",
            env.GROQ_API_KEY,
            "llama-3.3-70b-versatile",
            messages
          );
        }
      }

      const parsed = extractJson(raw);
      if (!parsed || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
        return new Response(JSON.stringify({ error: "Could not parse lesson output, please try again." }), {
          status: 502,
          headers: { "Content-Type": "application/json" }
        });
      }

      parsed.steps = parsed.steps.slice(0, 6).map((st, idx) => ({
        stage: String(st?.stage || ("Step " + (idx + 1))).slice(0, 80),
        formula: String(st?.formula || parsed.title || topic).slice(0, 140),
        notes: Array.isArray(st?.notes) ? st.notes.slice(0, 4).map((n) => String(n).slice(0, 120)) : [],
        speech: String(st?.speech || "").slice(0, 450),
        svg: cleanSvg(st?.svg || "")
      }));

      return new Response(
        JSON.stringify({ ...parsed, provider: usedProvider }),
        { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } }
      );
    }

    return env.ASSETS.fetch(request);
  }
};
