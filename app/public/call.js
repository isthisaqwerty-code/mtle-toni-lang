/* "Toni on the line": a live voice conversation with the mascot. Loaded only when the call screen opens.
 *
 * How a turn works (real mode, with keys):
 *   1. The microphone stays open; a small loudness meter (voice activity detection) notices when the
 *      student starts and stops talking. Echo cancellation is on, so Toni's own voice is not picked up.
 *   2. The phrase is recorded in memory only and sent once to /api/voice/stt (Whisper on Groq).
 *   3. Mood is guessed from the words plus loudness and pace measured right here in the browser.
 *      A crisis phrase is checked locally first and switches Toni out of the game at once.
 *   4. /api/coach answers with a short spoken reply; /api/voice/tts turns it into Toni's voice.
 *      Toni's mouth follows the loudness of the audio. Talking over Toni stops Toni (barge-in).
 * Nothing is stored: no audio, no transcript, no mood. All of it is dropped when the call ends.
 *
 * Fallbacks: the browser's own speech recognition and voice when the server has no voice keys,
 * and a demo conversation (typed or spoken) when there is no AI at all.
 */
(function () {
  "use strict";

  const M = window.MTLI_MASCOT;

  // Canned replies for the demo, one per mood Toni reacts to.
  const DEMO_REPLY = {
    ru: {
      sad: "Обидно, понимаю. Но это одна отметка, а не ты. Давай найдём, где именно споткнулся. Какая была тема?",
      angry: "Злиться нормально, когда объясняют на бегу. Мы спешить не будем: одна задача, две минуты. Идёт?",
      bored: "Окей, скука принята. Загадка: почему лёд плавает, хотя он из той же воды? Есть версия?",
      anxious: "Давай сначала медленный вдох и выдох. Теперь одна вещь, которую повторим к завтра. Что это будет?",
      confused: "Запутаться нормально, значит, мозг работает. Скажи, на каком шаге стало непонятно?",
      joy: "Ура! Ты сам это увидел. Попробуем чуть сложнее: что больше, три восьмых или две пятых?",
      proud: "Вот это да, сам решил! Значит, тема твоя. Хочешь вызов на минуту?",
      curious: "Хороший вопрос. Скидка в двадцать пять процентов это дробь, четверть цены. Хочешь загадку про пиццу?",
      calm: "Я тут. О чём поговорим: про уроки, про контрольную или просто разберём одну задачу?"
    },
    uz: {
      sad: "Tushunaman, alam qiladi. Lekin bu bitta baho, sen emas. Qayerda qoqilganingni topaylik. Mavzu nima edi?",
      angry: "Shoshib tushuntirishsa, jahl chiqishi tabiiy. Biz shoshmaymiz: bitta masala, ikki daqiqa. Kelishdikmi?",
      bored: "Mayli, zerikish qabul qilindi. Topishmoq: nega muz suvda suzadi, axir u ham suv-ku? Fikring bormi?",
      anxious: "Avval sekin nafas ol va chiqar. Endi ertagacha takrorlaydigan bitta narsani tanlaymiz. Nima bo'ladi?",
      confused: "Chalkashish normal, demak miya ishlayapti. Qaysi qadamda tushunarsiz bo'ldi?",
      joy: "Zo'r! O'zing ko'rding. Endi biroz qiyinroq: uchdan sakkiz kattami yoki beshdan ikki?",
      proud: "Voy, o'zing yechding! Demak, mavzu seniki. Bir daqiqalik sinov qilamizmi?",
      curious: "Yaxshi savol. Yigirma besh foiz chegirma bu kasr, narxning to'rtdan biri. Pitsa haqida topishmoq aytaymi?",
      calm: "Men shu yerdaman. Nima haqida gaplashamiz: darslar, nazorat ishi yoki bitta masalani yechamizmi?"
    },
    en: {
      sad: "That stings, I get it. But it's one mark, not you. Let's find exactly where you tripped. What was the topic?",
      angry: "It's fair to be annoyed when someone rushes. We won't: one problem, two minutes. Deal?",
      bored: "Okay, boredom noted. Riddle: why does ice float if it's made of the same water? Any guess?",
      anxious: "First, one slow breath in and out. Now let's pick one thing to review for tomorrow. What will it be?",
      confused: "Getting lost is normal, it means your brain is working. Which step stopped making sense?",
      joy: "Yes! You saw it yourself. Let's go a bit harder: which is bigger, three eighths or two fifths?",
      proud: "Wow, you solved it yourself! This topic is yours now. Fancy a one-minute challenge?",
      curious: "Good question. Twenty-five percent off is a fraction, a quarter of the price. Want a pizza riddle?",
      calm: "I'm here. What shall we talk about: lessons, a test, or just one problem together?"
    }
  };

  // A short sample call for the preview: sad, angry, curious, happy.
  const DEMO_SCRIPT = {
    ru: ["Я получил двойку по алгебре, вообще ничего не получается", "Дроби. Бесит, учитель объясняет слишком быстро!!", "Ну ладно. А зачем мне вообще эти дроби?", "Ура, понял! Три восьмых меньше половины!"],
    uz: ["Algebradan ikki oldim, hech narsa chiqmayapti", "Kasrlar. Asabim buziladi, o'qituvchi juda tez tushuntiradi!!", "Mayli. Menga bu kasrlar nega kerak o'zi?", "Zo'r, tushundim! Uchdan sakkiz yarimdan kichik!"],
    en: ["I got a 2 in algebra, nothing works for me", "Fractions. It's so annoying, the teacher goes way too fast!!", "Fine. But why do I even need fractions?", "Yay, got it! Three eighths is less than a half!"]
  };

  // Said locally, without any AI, the moment a crisis phrase is heard.
  const CRISIS_LINE = {
    ru: "Спасибо, что сказал мне. Это важнее любой учёбы. Ты сейчас в безопасности? Пожалуйста, расскажи об этом взрослому, которому доверяешь, прямо сейчас. Если опасно, звони 112.",
    uz: "Menga aytganing uchun rahmat. Bu har qanday darsdan muhimroq. Hozir xavfsiz joydamisan? Iltimos, ishonchli kattalarga hoziroq ayt. Xavfli bo'lsa, 112 ga qo'ng'iroq qil.",
    en: "Thank you for telling me. This matters more than any lesson. Are you safe right now? Please tell an adult you trust right now. If you're in danger, call 112."
  };

  const LOCALE = { ru: "ru-RU", uz: "uz-UZ", en: "en-US" };

  function open(root, ctx) {
    const { t, esc, icon, lang, profile, mode } = ctx;
    const L = lang;
    const s = { mode, turns: [], busy: false, closed: false, mood: "calm", wrongInRow: 0, startedAt: Date.now() };

    root.innerHTML = `
      <section class="call" aria-live="polite">
        <h1 class="chalk-h">${esc(t("call.title"))}</h1>
        <div id="mascot"></div>
        <p class="status" id="cstatus"></p>
        <p class="say" id="csay"></p>
        <p class="heard" id="cheard"></p>
        <div id="chelp"></div>
        <form class="composer type" id="ctype" autocomplete="off">
          <textarea class="input" name="m" rows="1" maxlength="400" placeholder="${esc(t("call.typePh"))}"></textarea>
          <button class="fab primary send" type="submit" aria-label="${esc(t("learn.send"))}">${icon("send")}</button>
        </form>
        ${mode === "demo" ? `<button class="btn" type="button" id="cdemo">${icon("play")}${esc(t("call.playDemo"))}</button>` : ""}
        <p class="mode-note">${esc(t(mode === "demo" ? "call.demoNote" : "call.privacy"))}</p>
        <div class="controls">
          <button class="big mic" type="button" id="cmic" aria-pressed="false" aria-label="${esc(t("call.mic"))}">${icon("mic")}</button>
          <button class="big end" type="button" id="cend" aria-label="${esc(t("call.end"))}">${icon("close")}</button>
        </div>
      </section>`;

    const mascot = new M.Mascot(root.querySelector("#mascot"), 168);
    const $ = (q) => root.querySelector(q);
    const status = (key) => { $("#cstatus").textContent = key ? t(key) : ""; };

    const greet = profile && profile.name ? t("call.hello", { name: profile.name }) : t("call.helloAnon");
    setTimeout(() => !s.closed && speak(greet, "joy"), 250);

    // ---------- Toni speaks ----------

    let audio = null;
    let audioCtx = null;
    let mouthRaf = 0;

    function stopSpeaking() {
      if (audio) { audio.pause(); audio = null; }
      if (window.speechSynthesis) speechSynthesis.cancel();
      cancelAnimationFrame(mouthRaf);
      mascot.talk(0);
      s.speaking = false;
    }

    async function speak(text, mood) {
      stopSpeaking();
      $("#csay").textContent = text;
      if (mood) mascot.set(mood);
      status("call.speaking");
      s.speaking = true;
      try {
        if (ctx.health && ctx.health.voice && ctx.health.voice.tts && mode !== "demo") await speakServer(text);
        else await speakBrowser(text);
      } catch (e) { /* voice is a bonus; the words are on screen */ }
      s.speaking = false;
      mascot.talk(0);
      if (!s.closed) status(s.listening ? "call.listening" : "call.tap");
    }

    async function speakServer(text) {
      const r = await fetch("/api/voice/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, lang: L, mood: s.mood }) });
      if (!r.ok) return speakBrowser(text);
      const url = URL.createObjectURL(await r.blob());
      audio = new Audio(url);
      const a = audio;
      try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        const src = audioCtx.createMediaElementSource(a);
        const an = audioCtx.createAnalyser();
        an.fftSize = 512;
        src.connect(an);
        an.connect(audioCtx.destination);
        const buf = new Uint8Array(an.fftSize);
        const tick = () => {
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += ((v - 128) / 128) ** 2;
          mascot.talk(Math.min(1, Math.sqrt(sum / buf.length) * 5));
          mouthRaf = requestAnimationFrame(tick);
        };
        tick();
      } catch (e) { /* no meter, the mouth just stays still */ }
      await new Promise((res) => { a.onended = a.onerror = res; a.play().catch(res); });
      cancelAnimationFrame(mouthRaf);
      URL.revokeObjectURL(url);
    }

    function speakBrowser(text) {
      return new Promise((res) => {
        if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") {
          fakeMouth(text, res);
          return;
        }
        const u = new SpeechSynthesisUtterance(text);
        u.lang = LOCALE[L];
        u.rate = s.mood === "sad" || s.mood === "anxious" ? 0.92 : 1.02;
        u.pitch = 1.15;
        const voice = speechSynthesis.getVoices().find((v) => v.lang && v.lang.startsWith(L));
        if (voice) u.voice = voice;
        let on = true;
        const wobble = () => { if (!on) return; mascot.talk(0.25 + Math.random() * 0.6); mouthRaf = setTimeout(wobble, 110); };
        u.onstart = wobble;
        u.onend = u.onerror = () => { on = false; clearTimeout(mouthRaf); res(); };
        speechSynthesis.speak(u);
        setTimeout(() => { if (on && !speechSynthesis.speaking) { on = false; fakeMouth(text, res); } }, 1500);
      });
    }

    // No voice on this device: move the mouth for the time the line would take to say.
    function fakeMouth(text, done) {
      const end = Date.now() + Math.min(6000, 300 + text.split(" ").length * 230);
      const step = () => {
        if (s.closed || Date.now() > end) { mascot.talk(0); done(); return; }
        mascot.talk(0.2 + Math.random() * 0.6);
        mouthRaf = setTimeout(step, 120);
      };
      step();
    }

    // ---------- the student speaks ----------

    async function heard(text, voice) {
      text = String(text || "").trim();
      if (!text || s.closed) return;
      $("#cheard").textContent = "«" + text + "»";
      if (M.isCrisis(text)) return crisis();
      const mood = M.detect(text, { wrongInRow: s.wrongInRow, voice });
      s.mood = mood;
      mascot.react(mood, 1200);
      s.turns.push({ role: "user", content: text });
      s.turns = s.turns.slice(-10);
      status("call.thinking");
      let reply = "";
      let toniMood = M.RESPONSE[mood] || "calm";
      if (mode === "demo") {
        await new Promise((r) => setTimeout(r, 700));
        reply = (DEMO_REPLY[L] || DEMO_REPLY.ru)[mood] || DEMO_REPLY[L].calm;
      } else {
        try {
          const r = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: L, grade: profile.grade, name: profile.name, mood, messages: s.turns }) });
          const d = await r.json();
          if (!r.ok || !d.reply) throw new Error(d.error || "generic");
          reply = d.reply;
          if (d.mood === "support") return crisis(d.reply);
          if (d.mood && d.mood !== mood && M.MOODS.includes(d.mood)) toniMood = M.RESPONSE[d.mood] || toniMood;
        } catch (e) {
          reply = t("call.error");
        }
      }
      if (s.closed) return;
      s.turns.push({ role: "assistant", content: reply });
      await speak(reply, toniMood);
    }

    function crisis(line) {
      stopListening();
      s.mood = "support";
      mascot.set("support");
      $("#chelp").innerHTML = `<div class="card help-card" role="alert">
        <h3>${esc(t("help.title"))}</h3>
        <p>${esc(t("help.text"))}</p>
        <p><a href="tel:112">112</a> · ${esc(t("help.112"))}<br><a href="tel:1246">1246</a> · ${esc(t("help.1246"))}</p>
      </div>`;
      speak(line || CRISIS_LINE[L], "support");
    }

    // ---------- microphone ----------

    let stream = null, rec = null, chunks = [], vadRaf = 0, sr = null;

    function stopListening() {
      s.listening = false;
      cancelAnimationFrame(vadRaf);
      clearInterval(vadRaf);
      if (rec && rec.state !== "inactive") try { rec.stop(); } catch (e) { /* ignore */ }
      if (sr) try { sr.abort(); } catch (e) { /* ignore */ }
      if (stream) for (const tr of stream.getTracks()) tr.stop();
      stream = rec = sr = null;
      mascot.listening(false);
      const b = $("#cmic");
      if (b) { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); }
      if (!s.closed && !s.speaking) status("call.tap");
    }

    async function startListening() {
      stopSpeaking();
      const useServer = mode === "real";
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!useServer && !SR) { status("call.noMic"); $("#ctype textarea").focus(); return; }
      s.listening = true;
      mascot.listening(true);
      $("#cmic").classList.add("on");
      $("#cmic").setAttribute("aria-pressed", "true");
      status("call.listening");
      if (useServer) return startServerListening();
      // Browser recognition: one phrase per tap, loudness unknown, so mood comes from words only.
      sr = new SR();
      sr.lang = LOCALE[L];
      sr.interimResults = false;
      const t0 = Date.now();
      sr.onresult = (e) => {
        const text = e.results[0][0].transcript;
        const secs = (Date.now() - t0) / 1000;
        stopListening();
        heard(text, { fast: Math.min(1, text.split(/\s+/).length / Math.max(1, secs) / 3.5) });
      };
      sr.onerror = () => { stopListening(); status("call.noMic"); };
      sr.onend = () => { if (s.listening) stopListening(); };
      sr.start();
    }

    async function startServerListening() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch (e) {
        stopListening();
        status("call.noMic");
        return;
      }
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const src = audioCtx.createMediaStreamSource(stream);
      const an = audioCtx.createAnalyser();
      an.fftSize = 1024;
      src.connect(an);
      const buf = new Uint8Array(an.fftSize);
      let speaking = false, loudSince = 0, quietSince = 0, startT = 0, sumRms = 0, frames = 0, peaks = 0, wasUp = false;
      const START = 0.035, STOP = 0.018;

      const begin = () => {
        chunks = [];
        rec = new MediaRecorder(stream, MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 24000 } : undefined);
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        rec.start();
        startT = performance.now();
        sumRms = frames = peaks = 0;
      };

      const finish = () => {
        const secs = (performance.now() - startT) / 1000;
        const loud = Math.min(1, (sumRms / Math.max(1, frames)) / 0.12);
        const fast = Math.min(1, peaks / Math.max(0.5, secs) / 5); // syllable-like bursts per second
        const r = rec;
        rec = null;
        r.onstop = async () => {
          const blob = new Blob(chunks, { type: r.mimeType || "audio/webm" });
          chunks = [];
          if (secs < 0.4 || blob.size < 1500) return;
          status("call.thinking");
          const fd = new FormData();
          fd.append("audio", blob, "speech.webm");
          fd.append("lang", L);
          try {
            const res = await fetch("/api/voice/stt", { method: "POST", body: fd });
            const d = await res.json();
            if (res.ok && d.text) heard(d.text, { loud, fast });
            else status("call.notHeard");
          } catch (e) {
            status("call.notHeard");
          }
        };
        r.stop();
      };

      const tick = () => {
        if (!s.listening) return;
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        const rms = Math.sqrt(sum / buf.length);
        const now = performance.now();
        if (s.speaking && rms > START * 1.6) {
          if (!loudSince) loudSince = now;
          if (now - loudSince > 250) stopSpeaking(); // the student talks over Toni
        }
        if (!speaking) {
          if (rms > START) {
            if (!loudSince) loudSince = now;
            if (now - loudSince > 150 && !s.speaking) { speaking = true; quietSince = 0; begin(); }
          } else loudSince = 0;
        } else {
          sumRms += rms; frames++;
          const up = rms > START * 1.3;
          if (up && !wasUp) peaks++;
          wasUp = up;
          if (rms < STOP) {
            if (!quietSince) quietSince = now;
            if (now - quietSince > 900) { speaking = false; loudSince = 0; finish(); }
          } else quietSince = 0;
          if (now - startT > 20000) { speaking = false; finish(); }
        }
        vadRaf = requestAnimationFrame(tick);
      };
      tick();
    }

    // ---------- controls ----------

    $("#cmic").addEventListener("click", () => (s.listening ? stopListening() : startListening()));
    $("#cend").addEventListener("click", () => ctx.onClose());
    const form = $("#ctype");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = form.elements.m.value;
      form.elements.m.value = "";
      heard(v);
    });
    form.elements.m.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit", { cancelable: true })); }
    });
    const demoBtn = $("#cdemo");
    if (demoBtn) {
      demoBtn.addEventListener("click", async () => {
        demoBtn.disabled = true;
        for (const line of DEMO_SCRIPT[L] || DEMO_SCRIPT.ru) {
          if (s.closed) return;
          await heard(line);
          await new Promise((r) => setTimeout(r, ctx.pause == null ? 700 : ctx.pause));
        }
        demoBtn.disabled = false;
      });
    }

    status("call.tap");

    return {
      mascot,
      state: s,
      say: heard,
      close() {
        s.closed = true;
        stopListening();
        stopSpeaking();
        s.turns = []; // nothing from the call is kept
        if (audioCtx) audioCtx.close().catch(() => {});
      }
    };
  }

  window.MTLI_CALL = { open, DEMO_REPLY, DEMO_SCRIPT };
})();
