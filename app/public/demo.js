/* MTLI demo content: canned answers shown when the server has no AI keys (and in the static preview).
 * Loaded only in demo mode, so real users never download it. */
(function () {
  "use strict";
  window.MTLI_DEMO = function (lang) {
    return {
      quizzes: {
        ru: [
          { q: "Пиццу разрезали на 6 равных кусков, ты взял 2. Какая это дробь?", options: ["2/6", "6/2", "2/8", "4/6"], correct: 0, why: "Внизу пишем, на сколько частей разрезали (6), вверху, сколько взяли (2)." },
          { q: "Какая дробь равна 1/2?", options: ["2/3", "3/6", "1/4", "2/2"], correct: 1, why: "3/6: делим 3 и 6 на 3 и получаем 1/2. Ровно половина." },
          { q: "Сколько будет 1/3 + 1/3?", options: ["2/6", "1/6", "2/3", "1/9"], correct: 2, why: "Части одинаковые (трети), поэтому складываем только числители: 1 + 1 = 2. Получаем 2/3, а не 2/6." }
        ],
        uz: [
          { q: "Pitsa 6 ta teng bo'lakka bo'lindi, sen 2 tasini olding. Bu qanday kasr?", options: ["2/6", "6/2", "2/8", "4/6"], correct: 0, why: "Pastga nechta qismga bo'linganini (6), tepaga nechtasi olinganini (2) yozamiz." },
          { q: "Qaysi kasr 1/2 ga teng?", options: ["2/3", "3/6", "1/4", "2/2"], correct: 1, why: "3/6: 3 va 6 ni 3 ga bo'lsak, 1/2 chiqadi. Aynan yarmi." },
          { q: "1/3 + 1/3 nechaga teng?", options: ["2/6", "1/6", "2/3", "1/9"], correct: 2, why: "Qismlar bir xil (uchdan bir), shuning uchun faqat suratlarni qo'shamiz: 1 + 1 = 2. Javob 2/3, 2/6 emas." }
        ],
        en: [
          { q: "A pizza is cut into 6 equal slices and you take 2. Which fraction is that?", options: ["2/6", "6/2", "2/8", "4/6"], correct: 0, why: "The bottom is how many parts (6), the top is how many you took (2)." },
          { q: "Which fraction equals 1/2?", options: ["2/3", "3/6", "1/4", "2/2"], correct: 1, why: "3/6: divide 3 and 6 by 3 and you get 1/2. Exactly half." },
          { q: "What is 1/3 + 1/3?", options: ["2/6", "1/6", "2/3", "1/9"], correct: 2, why: "The parts are the same size (thirds), so add only the tops: 1 + 1 = 2. It's 2/3, not 2/6." }
        ]
      },

      gaps: {
        ru: [
          { skill: "Порядок действий", q: "Сколько будет 2 + 3 × 4?", options: ["20", "14", "24", "9"], correct: 1, why: "Сначала умножение: 3 × 4 = 12, потом 2 + 12 = 14." },
          { skill: "Отрицательные числа", q: "Сколько будет −5 + 8?", options: ["−13", "3", "13", "−3"], correct: 1, why: "От −5 идём на 8 шагов вправо по числовой прямой и приходим в 3." },
          { skill: "Дроби", q: "Какая дробь больше?", options: ["1/3", "1/5", "1/8", "Они равны"], correct: 0, why: "Чем на меньшее число частей делим, тем больше каждая часть." },
          { skill: "Проценты", q: "Сколько будет 10% от 250?", options: ["2,5", "25", "10", "250"], correct: 1, why: "10% = одна десятая: 250 ÷ 10 = 25." },
          { skill: "Простые уравнения", q: "Реши: x + 7 = 12", options: ["x = 19", "x = 5", "x = 7", "x = −5"], correct: 1, why: "Убираем 7 с обеих сторон: x = 12 − 7 = 5." }
        ],
        uz: [
          { skill: "Amallar tartibi", q: "2 + 3 × 4 nechaga teng?", options: ["20", "14", "24", "9"], correct: 1, why: "Avval ko'paytirish: 3 × 4 = 12, keyin 2 + 12 = 14." },
          { skill: "Manfiy sonlar", q: "−5 + 8 nechaga teng?", options: ["−13", "3", "13", "−3"], correct: 1, why: "−5 dan son o'qida 8 qadam o'ngga yurib, 3 ga kelamiz." },
          { skill: "Kasrlar", q: "Qaysi kasr katta?", options: ["1/3", "1/5", "1/8", "Teng"], correct: 0, why: "Qancha kam qismga bo'lsak, har bir qism shuncha katta bo'ladi." },
          { skill: "Foizlar", q: "250 ning 10% i nechaga teng?", options: ["2,5", "25", "10", "250"], correct: 1, why: "10% = o'ndan bir: 250 ÷ 10 = 25." },
          { skill: "Oddiy tenglamalar", q: "Yech: x + 7 = 12", options: ["x = 19", "x = 5", "x = 7", "x = −5"], correct: 1, why: "Ikkala tomondan 7 ni ayiramiz: x = 12 − 7 = 5." }
        ],
        en: [
          { skill: "Order of operations", q: "What is 2 + 3 × 4?", options: ["20", "14", "24", "9"], correct: 1, why: "Multiply first: 3 × 4 = 12, then 2 + 12 = 14." },
          { skill: "Negative numbers", q: "What is −5 + 8?", options: ["−13", "3", "13", "−3"], correct: 1, why: "From −5 move 8 steps right on the number line and you reach 3." },
          { skill: "Fractions", q: "Which fraction is bigger?", options: ["1/3", "1/5", "1/8", "They're equal"], correct: 0, why: "The fewer parts you split into, the bigger each part is." },
          { skill: "Percentages", q: "What is 10% of 250?", options: ["2.5", "25", "10", "250"], correct: 1, why: "10% is one tenth: 250 ÷ 10 = 25." },
          { skill: "Simple equations", q: "Solve: x + 7 = 12", options: ["x = 19", "x = 5", "x = 7", "x = −5"], correct: 1, why: "Take 7 from both sides: x = 12 − 7 = 5." }
        ]
      },

      // Sample board scripts (fractions) so the board can be shown before keys are added.
      texts: {
        ru: {
          t_start: "Дроби на пицце", s1: "Представь пиццу, разрезанную на 8 равных кусков. Ты съел 3 из них.", s2: "Это и есть дробь: три восьмых.", s3: "Внизу знаменатель: на сколько равных частей разрезали целое.", w3: "8 = на сколько частей делили", s4: "Вверху числитель: сколько частей взяли.", w4: "3 = сколько частей взяли", q_start: "Друг съел 5 кусков этой же пиццы. Какая это дробь?", h_start: "Сначала посмотри, на сколько частей разрезана пицца.",
          t_simpler: "Ещё проще", p1: "Другой пример: в коробке 4 конфеты, ты отдал другу одну.", p2: "Коробку поделили на 4 части и взяли 1. Значит, это одна четвёртая.", p3: "Нижнее число: на сколько частей делили. Верхнее: сколько взяли.", w_p3: "низ = делили, верх = взяли", q_simpler: "Если отдать 3 конфеты из 4, какая будет дробь?",
          t_deeper: "Почему 2/4 = 1/2", d1: "2/4 и 1/2 это одно и то же: ровно половина пиццы.", d2: "Делим верх и низ на одно число, и дробь не меняется.", d3: "Частая ошибка: складывать верх с верхом, а низ с низом. Так нельзя!", d4: "Сначала делаем части одинаковыми, шестыми, и только потом складываем.", q_deeper: "Сколько будет 1/4 + 1/2?",
          t_hint: "Подсказка", k1: "Посмотри, на сколько кусков разрезана пицца. Это число пишется внизу.", q_hint: "Сколько кусков съел друг?",
          t_hint2: "Подсказка побольше", k2a: "Первый шаг сделаем вместе: пиццу разрезали на 8 кусков, значит внизу 8.", k2b: "Осталось одно: сколько кусков съел друг? Это число встанет наверх.", w_k2b: "друг съел … кусков", q_hint2: "Какое число встанет наверх?",
          t_solve: "Решение по шагам", v1: "Шаг 1: на сколько частей разрезали пиццу? На 8. Это знаменатель.", w_v1: "знаменатель = 8", v2: "Шаг 2: сколько кусков съел друг? 5. Это числитель.", w_v2: "числитель = 5", v3: "Шаг 3: записываем дробь.", q_solve: "Торт разрезали на 12 кусков, гости съели 7. Какая это дробь?",
          t_example: "Пример: доля пиццы", e1: "Каждый кусок это 1/8 пиццы. Съел x кусков, значит съел x/8 пиццы.", e2: "Нарисуем график: чем больше кусков, тем больше доля. Получается прямая.", e3: "При x = 4 получаем 4/8, то есть ровно половину.", q_example: "Сколько кусков нужно съесть, чтобы съесть 3/4 пиццы?",
          t_chat: "Проверим", c1: "Пиццу разрезали на 8 частей, друг взял 5. Значит, дробь 5/8.", c2: "Если у тебя так же, это верно! Если нет, проверь, что внизу, а что вверху.", w_c2: "8 внизу, 5 вверху", q_chat: "Объясни своими словами, почему 8 пишется внизу.",
          t_photo: "Задача с фото", f1: "Я прочитал задачу так. Проверь, всё ли верно.", w_f1: "Найди 3/4 от 20", f2: "Дано целое: 20. Берём три четверти от него.", f3: "Первый шаг: на сколько равных частей делим 20?", q_photo: "Сколько будет 20 ÷ 4?"
        },
        uz: {
          t_start: "Pitsadagi kasrlar", s1: "Tasavvur qil: pitsa 8 ta teng bo'lakka bo'lingan. Sen 3 tasini yeding.", s2: "Mana bu kasr: sakkizdan uch.", s3: "Pastda maxraj: butun nechta teng qismga bo'lingan.", w3: "8 = nechta qismga bo'lingan", s4: "Tepada surat: nechta qism olingan.", w4: "3 = nechta qism olingan", q_start: "Do'sting o'sha pitsaning 5 bo'lagini yedi. Bu qanday kasr?", h_start: "Avval pitsa nechta qismga bo'linganiga qara.",
          t_simpler: "Yanada soddaroq", p1: "Boshqa misol: qutida 4 ta konfet bor, bittasini do'stingga berding.", p2: "Quti 4 qismga bo'lingan, 1 tasi olingan. Demak, bu to'rtdan bir.", p3: "Pastdagi son: nechta qismga bo'lingan. Tepadagisi: nechtasi olingan.", w_p3: "past = bo'lingan, tepa = olingan", q_simpler: "4 tadan 3 ta konfet bersang, qanday kasr bo'ladi?",
          t_deeper: "Nega 2/4 = 1/2", d1: "2/4 va 1/2 bir xil: aynan pitsaning yarmi.", d2: "Tepa va pastni bir xil songa bo'lsak, kasr o'zgarmaydi.", d3: "Ko'p uchraydigan xato: tepani tepaga, pastni pastga qo'shish. Bunday qilib bo'lmaydi!", d4: "Avval qismlarni bir xil qilamiz, oltidan, keyin qo'shamiz.", q_deeper: "1/4 + 1/2 nechaga teng?",
          t_hint: "Yordam", k1: "Pitsa nechta bo'lakka bo'linganiga qara. Bu son pastga yoziladi.", q_hint: "Do'sting nechta bo'lak yedi?",
          t_hint2: "Kattaroq yordam", k2a: "Birinchi qadamni birga qilamiz: pitsa 8 bo'lakka bo'lingan, demak pastda 8.", k2b: "Bittasi qoldi: do'sting nechta bo'lak yedi? Shu son tepaga yoziladi.", w_k2b: "do'stim … bo'lak yedi", q_hint2: "Tepaga qaysi son yoziladi?",
          t_solve: "Bosqichma-bosqich yechim", v1: "1-qadam: pitsa nechta qismga bo'lingan? 8 ta. Bu maxraj.", w_v1: "maxraj = 8", v2: "2-qadam: do'sting nechta bo'lak yedi? 5 ta. Bu surat.", w_v2: "surat = 5", v3: "3-qadam: kasrni yozamiz.", q_solve: "Tort 12 bo'lakka bo'lindi, mehmonlar 7 tasini yedi. Bu qanday kasr?",
          t_example: "Misol: pitsa ulushi", e1: "Har bir bo'lak pitsaning 1/8 qismi. x ta bo'lak yesang, x/8 qismini yeysan.", e2: "Grafik chizamiz: bo'lak ko'paygan sari ulush ham ortadi. To'g'ri chiziq chiqadi.", e3: "x = 4 bo'lsa, 4/8 chiqadi, ya'ni aynan yarmi.", q_example: "Pitsaning 3/4 qismini yeyish uchun nechta bo'lak yeyish kerak?",
          t_chat: "Tekshiramiz", c1: "Pitsa 8 qismga bo'lingan, do'sting 5 tasini oldi. Demak, kasr 5/8.", c2: "Senda ham shunday bo'lsa, to'g'ri! Bo'lmasa, past va tepani tekshir.", w_c2: "8 pastda, 5 tepada", q_chat: "O'z so'zlaring bilan tushuntir: nega 8 pastga yoziladi?",
          t_photo: "Suratdagi masala", f1: "Masalani shunday o'qidim. Hammasi to'g'rimi, tekshir.", w_f1: "20 ning 3/4 qismini top", f2: "Butun: 20. Uning to'rtdan uchini olamiz.", f3: "Birinchi qadam: 20 ni nechta teng qismga bo'lamiz?", q_photo: "20 ÷ 4 nechaga teng?"
        },
        en: {
          t_start: "Fractions on a pizza", s1: "Picture a pizza cut into 8 equal slices. You ate 3 of them.", s2: "That's a fraction: three eighths.", s3: "The bottom is the denominator: how many equal parts the whole was cut into.", w3: "8 = how many parts", s4: "The top is the numerator: how many parts you took.", w4: "3 = how many taken", q_start: "Your friend ate 5 slices of the same pizza. Which fraction is that?", h_start: "First look at how many slices the pizza has.",
          t_simpler: "Even simpler", p1: "Another example: a box has 4 sweets and you give one to a friend.", p2: "The box is split into 4 parts and 1 is taken. So that's one quarter.", p3: "The bottom number: how many parts. The top: how many taken.", w_p3: "bottom = parts, top = taken", q_simpler: "If you give away 3 sweets out of 4, which fraction is it?",
          t_deeper: "Why 2/4 = 1/2", d1: "2/4 and 1/2 are the same: exactly half the pizza.", d2: "Divide the top and bottom by the same number and the fraction stays the same.", d3: "Common mistake: adding tops to tops and bottoms to bottoms. That's wrong!", d4: "First make the parts the same size, sixths, then add.", q_deeper: "What is 1/4 + 1/2?",
          t_hint: "Hint", k1: "Look at how many slices the pizza was cut into. That number goes on the bottom.", q_hint: "How many slices did your friend eat?",
          t_hint2: "Bigger hint", k2a: "Let's do the first step together: the pizza has 8 slices, so the bottom is 8.", k2b: "One thing left: how many slices did your friend eat? That number goes on top.", w_k2b: "friend ate … slices", q_hint2: "Which number goes on top?",
          t_solve: "Step-by-step solution", v1: "Step 1: how many parts is the pizza cut into? 8. That's the denominator.", w_v1: "denominator = 8", v2: "Step 2: how many slices did your friend eat? 5. That's the numerator.", w_v2: "numerator = 5", v3: "Step 3: write the fraction.", q_solve: "A cake is cut into 12 pieces and guests ate 7. Which fraction is that?",
          t_example: "Example: share of the pizza", e1: "Each slice is 1/8 of the pizza. Eat x slices and you've eaten x/8.", e2: "Let's draw it: more slices, bigger share. It's a straight line.", e3: "At x = 4 we get 4/8, exactly half.", q_example: "How many slices do you need to eat 3/4 of the pizza?",
          t_chat: "Let's check", c1: "The pizza has 8 parts and your friend took 5. So the fraction is 5/8.", c2: "If that's what you got, it's right! If not, check what's on the bottom and the top.", w_c2: "8 bottom, 5 top", q_chat: "Explain in your own words why 8 goes on the bottom.",
          t_photo: "Problem from the photo", f1: "Here's how I read the problem. Check that it's right.", w_f1: "Find 3/4 of 20", f2: "The whole is 20. We take three quarters of it.", f3: "First step: into how many equal parts do we split 20?", q_photo: "What is 20 ÷ 4?"
        }
      },


      // Riddle of the day (math): 3/8 or 2/5 of a pizza?
      riddle(l) {
        const R = {
          ru: { t: "Загадка: 3/8 или 2/5?", s: ["Угадай сначала: какой кусок пиццы больше, 3/8 или 2/5? Запомни свой ответ.", "Нарисуем обе пиццы. На глаз почти одинаково, глаза тут обманывают.", "Сделаем куски одинаковыми: разрежем обе пиццы на 40 частей. 3/8 это 15/40, а 2/5 это 16/40.", "16 больше 15. Значит, 2/5 больше, но всего на одну сороковую! Вот почему дроби сравнивают через общий знаменатель."], c: "Что больше: 2/3 или 3/4?", h: "Приведи к двенадцатым" },
          uz: { t: "Topishmoq: 3/8 mi yoki 2/5 mi?", s: ["Avval taxmin qil: pitsaning qaysi bo'lagi katta, 3/8 mi yoki 2/5 mi? Javobingni eslab qol.", "Ikkala pitsani chizamiz. Ko'zga deyarli bir xil, bu yerda ko'z aldaydi.", "Bo'laklarni bir xil qilamiz: ikkala pitsani 40 qismga bo'lamiz. 3/8 bu 15/40, 2/5 esa 16/40.", "16 soni 15 dan katta. Demak, 2/5 katta, lekin atigi qirqdan bir qismga! Kasrlar shuning uchun umumiy maxraj orqali taqqoslanadi."], c: "Qaysi katta: 2/3 mi yoki 3/4 mi?", h: "O'n ikkidan birlarga keltir" },
          en: { t: "Riddle: 3/8 or 2/5?", s: ["Guess first: which slice of pizza is bigger, 3/8 or 2/5? Remember your answer.", "Let's draw both pizzas. They look almost the same, your eyes are fooling you here.", "Make the slices equal: cut both pizzas into 40 parts. 3/8 is 15/40 and 2/5 is 16/40.", "16 is more than 15. So 2/5 is bigger, but only by one fortieth! That's why we compare fractions with a common denominator."], c: "Which is bigger: 2/3 or 3/4?", h: "Turn both into twelfths" }
        }[l] || null;
        const x = R || this.riddle("ru");
        if (!R) return x;
        return { title: x.t, steps: [
          { say: x.s[0], board: [{ t: "write", id: "a", text: "3/8  ?  2/5", style: "formula", color: "yellow" }] },
          { say: x.s[1], board: [{ t: "pie", id: "p1", parts: 8, filled: 3 }, { t: "pie", id: "p2", parts: 5, filled: 2 }] },
          { say: x.s[2], board: [{ t: "write", id: "b", text: "15/40", style: "formula", color: "orange" }, { t: "write", id: "c", text: "16/40", style: "formula", color: "green", inline: true }, { t: "arrow", from: "a", to: "b", label: "×5" }] },
          { say: x.s[3], board: [{ t: "write", id: "d", text: "2/5 > 3/8", style: "formula", color: "green" }, { t: "circle", id: "c", color: "green" }] }
        ], check: { q: x.c, hint: x.h } };
      },

      // Extra questions for the one-minute challenge (2 more on top of the 3 fraction questions).
      extra: {
        ru: [
          { q: "Сколько будет 0,5 + 0,25?", options: ["0,30", "0,75", "0,525", "1"], correct: 1, why: "Половина и четверть вместе дают три четверти: 0,75." },
          { q: "Что больше: 1/3 или 1/4?", options: ["1/3", "1/4", "Они равны"], correct: 0, why: "Чем на меньшее число частей режем, тем крупнее каждая часть." }
        ],
        uz: [
          { q: "0,5 + 0,25 nechaga teng?", options: ["0,30", "0,75", "0,525", "1"], correct: 1, why: "Yarim va chorak birga to'rtdan uchni beradi: 0,75." },
          { q: "Qaysi biri katta: 1/3 mi yoki 1/4 mi?", options: ["1/3", "1/4", "Teng"], correct: 0, why: "Qancha kam qismga bo'lsak, har bir qism shuncha katta bo'ladi." }
        ],
        en: [
          { q: "What is 0.5 + 0.25?", options: ["0.30", "0.75", "0.525", "1"], correct: 1, why: "A half plus a quarter makes three quarters: 0.75." },
          { q: "Which is bigger: 1/3 or 1/4?", options: ["1/3", "1/4", "They're equal"], correct: 0, why: "The fewer parts you cut, the bigger each part is." }
        ]
      },

      script(mode, l) {
        const x = this.texts[l] || this.texts.ru;
        const W = (id, text, style, color, inline) => ({ t: "write", id, text, style: style || "note", color: color || "white", inline: Boolean(inline) });
        const S = {
          start: { title: x.t_start, steps: [
            { say: x.s1, board: [{ t: "pie", id: "p", parts: 8, filled: 3 }] },
            { say: x.s2, board: [W("f", "3/8", "formula", "yellow")] },
            { say: x.s3, board: [W("d", x.w3, "note", "blue"), { t: "arrow", from: "f", to: "d" }, { t: "underline", id: "d", color: "blue" }] },
            { say: x.s4, board: [W("n", x.w4, "note", "orange"), { t: "circle", id: "f" }] }
          ], check: { q: x.q_start, hint: x.h_start } },
          simpler: { title: x.t_simpler, steps: [
            { say: x.p1, board: [{ t: "pie", id: "p", parts: 4, filled: 1 }] },
            { say: x.p2, board: [W("a", "1/4", "formula", "yellow")] },
            { say: x.p3, board: [W("b", x.w_p3), { t: "underline", id: "b" }] }
          ], check: { q: x.q_simpler, hint: "" } },
          deeper: { title: x.t_deeper, steps: [
            { say: x.d1, board: [{ t: "pie", id: "p", parts: 4, filled: 2 }, W("a", "2/4", "formula", "yellow"), W("eq", "=", "formula", "white", true), W("b", "1/2", "formula", "yellow", true)] },
            { say: x.d2, board: [{ t: "arrow", from: "a", to: "b", label: "÷2" }] },
            { say: x.d3, board: [W("w", "1/2 + 1/3 = 2/5", "formula", "red"), { t: "strike", id: "w" }] },
            { say: x.d4, board: [W("r", "3/6 + 2/6 = 5/6", "formula", "green"), { t: "circle", id: "r", color: "green" }] }
          ], check: { q: x.q_deeper, hint: "" } },
          hint: { title: x.t_hint, steps: [
            { say: x.k1, board: [W("a", "?/8", "formula", "yellow"), { t: "underline", id: "a", color: "orange" }] }
          ], check: { q: x.q_hint, hint: "" } },
          hint2: { title: x.t_hint2, steps: [
            { say: x.k2a, board: [W("a", "□/8", "formula", "yellow")] },
            { say: x.k2b, board: [W("b", x.w_k2b, "note", "orange"), { t: "arrow", from: "b", to: "a", color: "orange" }] }
          ], check: { q: x.q_hint2, hint: "" } },
          solve: { title: x.t_solve, steps: [
            { say: x.v1, board: [W("a", x.w_v1, "note", "blue")] },
            { say: x.v2, board: [W("b", x.w_v2, "note", "orange")] },
            { say: x.v3, board: [W("c", "5/8", "formula", "yellow"), { t: "circle", id: "c", color: "green" }] }
          ], check: { q: x.q_solve, hint: "" } },
          example: { title: x.t_example, steps: [
            { say: x.e1, board: [W("a", "y = x/8", "formula", "yellow")] },
            { say: x.e2, board: [{ t: "graph", id: "g", fn: "x/8", xmin: 0, xmax: 8 }] },
            { say: x.e3, board: [W("b", "4/8 = 1/2", "formula", "green"), { t: "underline", id: "b", color: "green" }] }
          ], check: { q: x.q_example, hint: "" } },
          chat: { title: x.t_chat, steps: [
            { say: x.c1, board: [W("a", "5/8", "formula", "yellow")] },
            { say: x.c2, board: [W("b", x.w_c2), { t: "underline", id: "b" }] }
          ], check: { q: x.q_chat, hint: "" } },
          photo: { title: x.t_photo, steps: [
            { say: x.f1, board: [W("a", x.w_f1, "formula", "white")] },
            { say: x.f2, board: [{ t: "numberline", id: "n", from: 0, to: 20, step: 5, marks: [{ v: 20, label: "20" }] }] },
            { say: x.f3, board: [W("b", "20 ÷ 4 = ?", "formula", "yellow"), { t: "circle", id: "b" }] }
          ], check: { q: x.q_photo, hint: "" } }
        };
        if (mode === "riddle") return this.riddle(l);
        return S[mode] || S.chat;
      },

      async board(payload) {
        await new Promise((r) => setTimeout(r, 450));
        return this.script(payload.image ? "photo" : payload.mode, payload.lang);
      },

      async quiz(kind) {
        await new Promise((r) => setTimeout(r, 500));
        if (kind === "challenge") {
          const l = lang();
          return JSON.parse(JSON.stringify((this.quizzes[l] || this.quizzes.ru).concat(this.extra[l] || this.extra.ru)));
        }
        const set = kind === "gaps" ? this.gaps : this.quizzes;
        return JSON.parse(JSON.stringify(set[lang()] || set.ru));
      },

      plans: {
        ru: "1. Цель\nУченики понимают тему «{topic}» и решают простые задачи без ошибок.\n\n2. Типичные ошибки\n- Путают, что пишется сверху, а что снизу.\n- Складывают знаменатели.\n\n3. План по минутам\n0-3: вопрос классу: как разделить лепёшку на 4 человек поровну?\n3-8: на доске круг из 8 частей, закрашиваем 3. Записываем 3/8 и подписываем числитель и знаменатель.\n8-13: работа в парах, задачи 1-4.\n13-15: проверка ответов, разбор одной ошибки.\n\n4. Задачи\n1) Пицца из 6 кусков, съели 2. Дробь? (2/6)\n2) Какая дробь больше: 1/3 или 1/5? (1/3)\n3) 2/4 = ?/2 (1)\n4) 1/4 + 2/4 = ? (3/4)\n5) 1/2 + 1/3 = ? (5/6)\n\n5. Вопрос на выходе\nПочему 1/2 + 1/3 не равно 2/5?",
        uz: "1. Maqsad\nO'quvchilar «{topic}» mavzusini tushunadi va oddiy masalalarni xatosiz yechadi.\n\n2. Ko'p uchraydigan xatolar\n- Tepaga va pastga nima yozilishini adashtiradi.\n- Maxrajlarni qo'shib yuboradi.\n\n3. Daqiqalar bo'yicha reja\n0-3: sinfga savol: nonni 4 kishiga qanday teng bo'lamiz?\n3-8: doskada 8 qismli doira, 3 tasini bo'yaymiz. 3/8 ni yozamiz, surat va maxrajni belgilaymiz.\n8-13: juftlikda ishlash, 1-4 masalalar.\n13-15: javoblarni tekshirish, bitta xatoni tahlil qilish.\n\n4. Masalalar\n1) 6 bo'lakli pitsadan 2 tasi yeyildi. Kasr? (2/6)\n2) Qaysi katta: 1/3 yoki 1/5? (1/3)\n3) 2/4 = ?/2 (1)\n4) 1/4 + 2/4 = ? (3/4)\n5) 1/2 + 1/3 = ? (5/6)\n\n5. Yakuniy savol\nNega 1/2 + 1/3 2/5 ga teng emas?",
        en: "1. Goal\nStudents understand \"{topic}\" and solve simple problems without mistakes.\n\n2. Typical mistakes\n- Mixing up what goes on top and bottom.\n- Adding the denominators.\n\n3. Plan by minutes\n0-3: ask the class how to share a flatbread equally among 4 people.\n3-8: draw a circle in 8 parts, shade 3. Write 3/8 and label numerator and denominator.\n8-13: pair work, tasks 1-4.\n13-15: check answers, go over one mistake.\n\n4. Tasks\n1) A pizza of 6 slices, 2 eaten. Fraction? (2/6)\n2) Which is bigger: 1/3 or 1/5? (1/3)\n3) 2/4 = ?/2 (1)\n4) 1/4 + 2/4 = ? (3/4)\n5) 1/2 + 1/3 = ? (5/6)\n\n5. Exit question\nWhy is 1/2 + 1/3 not 2/5?"
      },
      assignment: null,

      // Local stand-in for the class endpoints when there is no server (static preview only).
      classApi(path, body) {
        if (path === "/api/class/create") return { ok: true, data: { code: "K7M2QX", className: body.className } };
        if (path === "/api/class/join") return { ok: true, data: { ok: true, className: "8-Б" } };
        if (path === "/api/progress" || path === "/api/flag") return { ok: true, data: { ok: true } };
        if (path === "/api/class/info") return { ok: true, data: { className: "8-Б", assignment: this.assignment || null, team: { done: 63, goal: 100 } } };
        if (path === "/api/class/assign") {
          this.assignment = { subject: body.subject, topic: body.topic };
          return { ok: true, data: { ok: true, assignment: this.assignment } };
        }
        if (path === "/api/class/plan") return { ok: true, data: { plan: (this.plans[lang()] || this.plans.ru).replace("{topic}", body.topic) } };
        if (path === "/api/class/report") {
          return {
            ok: true,
            data: {
              className: "8-Б (демо)",
              code: body.code,
              students: [
                { name: "Азиз", grade: 8, topics: [{ subject: "math", topic: "Дроби", last: 100 }, { subject: "physics", topic: "Закон Ома", last: 33 }] },
                { name: "Малика", grade: 8, topics: [{ subject: "math", topic: "Дроби", last: 67 }, { subject: "physics", topic: "Закон Ома", last: 67 }] },
                { name: "Тимур", grade: 8, topics: [{ subject: "math", topic: "Дроби", last: 33 }] }
              ],
              topics: [
                { subject: "physics", topic: "Закон Ома", students: 2, avg: 50, struggling: ["Азиз"] },
                { subject: "math", topic: "Дроби", students: 3, avg: 67, struggling: ["Тимур"] }
              ]
            }
          };
        }
        return { ok: false, error: "generic" };
      }
    };
  };
})();
