# MTLI tutor app

A mobile-first AI tutor for school students in Uzbekistan (RU / UZ / EN). It lives next to the MTLE landing page and deploys as its own Cloudflare Pages project, so the landing site is not touched.

## What it does

- **Tutor chat (Toni):** explains a topic at the student's grade level with everyday examples, ends with a check question, streams answers.
- **Hint ladder:** hint → bigger hint → full worked solution plus a similar task. Students are never left stuck, but they try first.
- **Simpler / deeper / example** buttons on every lesson.
- **Check me:** 3 multiple-choice questions, feedback on each, then "go over my mistakes" sends the wrong answers back to the tutor.
- **Spaced review:** Leitner boxes, next review after 1, 2, 4, 7, 15 or 30 days. Due topics show on the home screen.
- **Gap finder:** 5 questions on prerequisite skills from earlier grades; each weak skill opens as a lesson.
- **Parent report:** a short text the student copies or shares (for example to Telegram).
- **Teacher view:** create a class (6-character code + PIN), students join with the code, the report shows topics sorted by class average and who is below 60%.
- **Flag a mistake** on any AI answer (kept 90 days when storage is on).
- **Demo mode:** with no AI key the app still runs and shows sample answers, so the UI can be shown before keys are added.

Student data (name, topics, chat) stays in the browser's localStorage. Only class members' names and check scores go to the server.

## Files

```
app/public/index.html   page shell
app/public/styles.css   design (light and dark)
app/public/i18n.js      RU / UZ / EN texts and subject list
app/public/app.js       the app (no build step)
app/public/_worker.js   Cloudflare Pages advanced-mode worker: /api/*
app/test/               worker tests (node --test) and a jsdom walk-through
```

## Settings in Cloudflare

| Name | Type | Needed | What for |
|---|---|---|---|
| `CEREBRAS_API_KEY` | Secret | one of the two keys | main AI provider |
| `GROQ_API_KEY` | Secret | one of the two keys | fallback AI provider |
| `CEREBRAS_MODEL` | Variable | no | replaces the first Cerebras model id if it changes |
| `GROQ_MODEL` | Variable | no | replaces the first Groq model id if it changes |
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
NODE_PATH=/path/to/node_modules node app/test/ui.test.mjs   # needs jsdom
```
