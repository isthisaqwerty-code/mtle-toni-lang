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
- **Toni, the chalk-cloud mascot:** changes its look with the student's mood: fire when angry, water and rain when sad, sparks when happy, gold rays when proud, fog when bored, a trembling outline when anxious, question marks when confused, fireflies when curious. Toni first shows the mood, then moves to a steadier state (anger → calm, sadness → calm, boredom → curiosity). Pure SVG/CSS, light on weak phones, still under "reduce motion".
- **"Toni on the line": a live voice call.** The student talks, Toni answers out loud in Russian, Uzbek or English, the mouth follows the voice, and talking over Toni stops Toni. Mood comes from the words and, during the call only, from loudness and pace measured in the browser. No audio, transcript or mood is stored. A crisis phrase (self-harm, danger) is caught on the phone first: Toni leaves the game role, asks if the student is safe, points to a trusted adult and shows 112 and the 1246 children's helpline.
- **Riddle of the day** (same for everyone, so friends can talk about it), **one-minute challenge** against your own best time (no leaderboard), **class goal for the week** (correct answers counted together, no ranking), **topic map**, **streak shield** (one missed day a week doesn't break the streak) and a "goal done, you can rest" note plus a break nudge after 20 minutes.
- **Demo mode:** with no AI key the app shows sample boards, a sample voice call and sample class numbers.

## How the board script works

The model answers `/api/board` with JSON: `title`, `steps` (each with `say`, the narration, and `board`, a list of drawing ops) and `check` (a closing question). Ops: `write`, `underline`, `circle`, `strike`, `arrow`, `pie`, `numberline`, `graph`, `svg`, `clear`. Items are placed in reading order, so the model never gives coordinates; annotations point at item ids.

Bad output is handled in three layers: the worker tries the next model when the reply has no usable steps or is too large; `board.js` repairs JSON slips (code fences, smart quotes, trailing commas), drops unknown ops and ops that point at missing ids, clamps numbers, refuses unsafe graph formulas (own parser, no `eval`) and sanitizes free SVG with an allow-list; plain text that isn't JSON at all becomes a board that writes its paragraphs one by one.

## Speed on slow mobile internet

- **First screen downloads about 39 KB gzip** (page, styles, app, shared data and only the student's language). Before this change it was about 54 KB, plus fonts that blocked the first paint.
- **Lazy files:** the board engine, mascot, voice call, demo answers and the other languages load when first needed. Board and mascot are fetched while the phone is idle after the first screen.
- **Offline shell (PWA):** `sw.js` keeps the app on the phone; it opens without internet and can be added to the home screen. API answers are never cached on the phone.
- **Cache headers:** files with `?v=` are cached for a year; the page is always checked. Bump `VERSION` in `app.js`, `sw.js` and the `?v=` in `index.html` together when files change.
- **Fonts don't block:** the page paints with system fonts and swaps when Google Fonts arrive.
- **Streaming AI:** `/api/board` streams the model's answer; the page draws step 1 as soon as it is complete while the model is still writing the rest. If the stream is unusable the page asks again without streaming, so the worker can try the next model.
- **Fast fallback:** a provider that hasn't started answering in 6 s (streaming) or 15 s (otherwise) is skipped and the next one is tried.
- **KV cache:** lesson openers and riddles (same input, no conversation yet) are cached for 7 days under a hash, so popular topics answer instantly and cost nothing.

## Files

```
app/public/index.html   page shell
app/public/styles.css   design (light and dark)
app/public/i18n.js      subjects, interests, riddles (shared by all languages)
app/public/lang/*.js    interface text, one file per language
app/public/board.js     board script repair, streaming reader and the step-by-step player
app/public/mascot.js    Toni the chalk cloud: looks, moods, mood guess from words and voice, crisis phrases
app/public/call.js      the voice call: voice activity detection, speech to text, Toni's voice, barge-in
app/public/demo.js      demo answers (loaded only without AI keys)
app/public/sw.js        offline shell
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
| `MTLI_KV` | KV namespace binding | for classes | classes, teacher reports, flagged answers, class goal, answer cache |
| `AZURE_SPEECH_KEY` | Secret | for Toni's own voice | Azure AI Speech key: Toni speaks with neural voices (`uz-UZ-MadinaNeural`, `ru-RU-DariyaNeural`, `en-US-AnaNeural`). Without it the phone's built-in voice is used |
| `AZURE_SPEECH_REGION` | Variable | with the key above | the region of that Azure Speech resource, for example `westeurope` |
| `GROQ_STT_MODEL` | Variable | no | replaces the speech-to-text model (default `whisper-large-v3-turbo`) |

The voice call hears the student through `GROQ_API_KEY` (Whisper). Without it the call uses the browser's own speech recognition where available, or typing.

Default models: Cerebras `gpt-oss-120b`, then `qwen-3.8-27b`; Groq `openai/gpt-oss-120b`, then `llama-3.3-70b-versatile`. The worker tries them in that order and moves on when one fails.

## Deploy (Cloudflare dashboard)

1. Workers & Pages → Create → Pages → Connect to Git → this repository.
2. Build command: leave empty. Build output directory: `app/public`.
3. Settings → Variables and Secrets: add `CEREBRAS_API_KEY` and/or `GROQ_API_KEY` as **Secret**.
4. Storage & Databases → KV → create a namespace (for example `mtli`). Then the Pages project → Settings → Bindings → add KV namespace, variable name `MTLI_KV`.
5. Deployments → Retry deployment, so the new settings apply.
6. Open `/api/health`: it should show `"ai": true`, `"classes": true` and, with voice keys, `"voice": {"stt": true, "tts": true}`.

## Checks

```
node --test app/test/worker.test.mjs
NODE_PATH=/path/to/node_modules node --test app/test/board.test.mjs   # needs jsdom
NODE_PATH=/path/to/node_modules node app/test/ui.test.mjs             # needs jsdom
NODE_PATH=/path/to/node_modules node app/test/load.test.mjs           # needs jsdom: what the first screen downloads
```
