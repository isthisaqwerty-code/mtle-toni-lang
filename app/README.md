# MTLI tutor app

A mobile-first AI tutor for school students in Uzbekistan (RU / UZ / EN). It lives next to the MTLE landing page and deploys as its own Cloudflare Pages project, so the landing site is not touched.

## What it does

- **Board on the whole screen:** every tutor reply is a chalkboard animation. Toni writes formulas, underlines, circles, crosses out mistakes, draws arrows, fraction pies, number lines and graphs, step by step, with back / play-pause / replay / next. Controls, chips and the input float over the board.
- **One step to an answer:** the home screen has the ask bar with photo and voice; the question opens straight on the board.
- **Photo of a problem:** the tutor first writes back how it read the problem, then gives the first hint instead of the full answer (needs `GROQ_API_KEY`).
- **Voice input** where the browser supports it, and **read aloud** for each step.
- **Explains through interests:** the student picks up to 3 (football, games, music…) and examples come from there.
- **Hint ladder:** hint → bigger hint → full worked solution plus a similar task.
- **Check me:** 3 questions, feedback on each, then "go over my mistakes" goes back to the board.
- **Spaced review:** Leitner boxes, next review after 1, 2, 4, 7, 15 or 30 days.
- **Streak, XP and a daily goal** (30 XP).
- **Gap finder:** 5 questions on prerequisite skills; each weak skill opens as a lesson.
- **Parent report:** a short text to copy or share (for example to Telegram).
- **Teacher view:** create a class (code + PIN); the report shows the weakest topics and who is below 60%; one tap makes a 15-minute catch-up lesson plan or assigns the topic, which then shows on students' home screens.
- **Flag a mistake** on any board (kept 90 days when storage is on).
- **Demo mode:** with no AI key the app shows sample boards on fractions.

## How the board script works

The model answers `/api/board` with JSON: `title`, `steps` (each with `say`, the narration, and `board`, a list of drawing ops) and `check` (a closing question). Ops: `write`, `underline`, `circle`, `strike`, `arrow`, `pie`, `numberline`, `graph`, `svg`, `clear`. Items are placed in reading order, so the model never gives coordinates; annotations point at item ids.

Bad output is handled in three layers: the worker tries the next model when the reply has no usable steps or is too large; `board.js` repairs JSON slips (code fences, smart quotes, trailing commas), drops unknown ops and ops that point at missing ids, clamps numbers, refuses unsafe graph formulas (own parser, no `eval`) and sanitizes free SVG with an allow-list; plain text that isn't JSON at all becomes a board that writes its paragraphs one by one.

## Files

```
app/public/index.html   page shell
app/public/styles.css   design (light and dark)
app/public/i18n.js      RU / UZ / EN texts and subject list
app/public/board.js     board script repair and the step-by-step player
app/public/app.js       the app (no build step)
app/public/_worker.js   Cloudflare Pages advanced-mode worker: /api/*
app/test/               worker tests (node --test) and a jsdom walk-through
```

## Settings in Cloudflare

| Name | Type | Needed | What for |
|---|---|---|---|
| `CEREBRAS_API_KEY` | Secret | one of the two keys | main AI provider |
| `GROQ_API_KEY` | Secret | one of the two keys | fallback AI provider; also reads photos |
| `CEREBRAS_MODEL` | Variable | no | replaces the first Cerebras model id if it changes |
| `GROQ_MODEL` | Variable | no | replaces the first Groq model id if it changes |
| `GROQ_VISION_MODEL` | Variable | no | replaces the photo-reading model (default `qwen/qwen3.8-27b`) |
| `MTLI_KV` | KV namespace binding | for classes | classes, teacher reports, flagged answers |

Default models: Cerebras `gpt-oss-120b`, then `qwen-3.8-27b`; Groq `openai/gpt-oss-120b`, then `llama-3.3-70b-versatile`. The worker tries them in that order and moves on when one fails.

## Deploy (Cloudflare dashboard)

1. Workers & Pages → Create → Pages → Connect to Git → this repository.
2. Build command: leave empty. Build output directory: `app/public`.
3. Settings → Variables and Secrets: add `CEREBRAS_API_KEY` and/or `GROQ_API_KEY` as **Secret**.
4. Storage & Databases → KV → create a namespace (for example `mtli`). Then the Pages project → Settings → Bindings → add KV namespace, variable name `MTLI_KV`.
5. Deployments → Retry deployment, so the new settings apply.
6. Open `/api/health`: it should show `"ai": true` and `"classes": true`.

## Checks

```
node --test app/test/worker.test.mjs
NODE_PATH=/path/to/node_modules node --test app/test/board.test.mjs   # needs jsdom
NODE_PATH=/path/to/node_modules node app/test/ui.test.mjs             # needs jsdom
```
