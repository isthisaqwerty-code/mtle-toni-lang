# MTLI and MTLE contributor guide

## Pick the right workspace

This repository hosts two experiences. The root `index.html` and `_worker.js` serve the MTLE landing page and demo. The MTLI student tutor has its own `app/README.md`, static files and worker under `app/public/`, and checks under `app/test/`.

For tutor work, check [PR #2](https://github.com/isthisaqwerty-code/mtle-toni-lang/pull/2) and the current branch before editing. If `app/` is absent, locate the branch containing the tutor. While the PR is open, use its current head as the starting point. After merge, check the default branch. Check local changes and ongoing work before choosing files.

If Second Brain is connected, recall “MTLI Toni Lang mtle-toni-lang” and read the returned project guide when relevant. Verify branch and file information against GitHub. Keep private memory, credentials and student data out of public commits.

## Improve one learner outcome

Reproduce the issue with a synthetic question, record the baseline, then repeat the same scenario after the change. For open-ended work, prioritize the earliest broken step in the learner journey.

- First lesson. Try “Why is 1/2 equal to 2/4?” on a narrow screen. Check that the first step appears promptly and remains readable above the controls. Compare time to the first visible step under equivalent conditions for speed work.
- Board. Check pause, replay, previous and next. Verify the formula, drawing and explanation agree. Inspect `board.js` alongside the worker response when changing step data.
- Voice. Check `call.js` with microphone access denied and verify that typing remains usable. Check that ending a call stops audio.
- Languages. Check Russian, Uzbek in Latin script and English for changed text, wrapping and fallback behavior.

## Verify and hand off

From the repository root, run the relevant checks. The last three need jsdom available to Node. See `app/README.md` for environment setup.

```sh
node --test app/test/worker.test.mjs
node --test app/test/board.test.mjs
node app/test/ui.test.mjs
node app/test/load.test.mjs
```

For the landing page, exercise the language selector and demo form. For its worker, check `GET /api/health` and valid and missing-topic requests to `POST /api/demo-lesson` in a preview.

Report the branch and revision, changed files, before-and-after behavior, checks run, and any unverified real-device or provider behavior. When shared memory is connected, update the existing project fact by ID if a decision or branch status changed.
