/* MTLI data shared by all languages: subjects, interests, riddles of the day.
 * Interface text lives in lang/<code>.js, one small file per language, loaded on demand. */
window.MTLI_I18N = window.MTLI_I18N || {};

window.MTLI_SUBJECTS = [
  {"id":"math","emoji":"📐","tint":"#2563eb","name":{"ru":"Математика","uz":"Matematika","en":"Math"},"topics":{"ru":["Дроби","Проценты","Линейные уравнения","Теорема Пифагора","Квадратные уравнения","Степени"],"uz":["Kasrlar","Foizlar","Chiziqli tenglamalar","Pifagor teoremasi","Kvadrat tenglamalar","Darajalar"],"en":["Fractions","Percentages","Linear equations","Pythagorean theorem","Quadratic equations","Powers"]}},
  {"id":"physics","emoji":"⚡","tint":"#ea580c","name":{"ru":"Физика","uz":"Fizika","en":"Physics"},"topics":{"ru":["Скорость и путь","Закон Ома","Сила тяжести","Давление","Законы Ньютона"],"uz":["Tezlik va yo'l","Om qonuni","Og'irlik kuchi","Bosim","Nyuton qonunlari"],"en":["Speed and distance","Ohm's law","Gravity","Pressure","Newton's laws"]}},
  {"id":"chemistry","emoji":"🧪","tint":"#0d9488","name":{"ru":"Химия","uz":"Kimyo","en":"Chemistry"},"topics":{"ru":["Атомы и молекулы","Валентность","Химические реакции","Кислоты и основания","Моль"],"uz":["Atom va molekulalar","Valentlik","Kimyoviy reaksiyalar","Kislota va asoslar","Mol"],"en":["Atoms and molecules","Valence","Chemical reactions","Acids and bases","The mole"]}},
  {"id":"biology","emoji":"🌿","tint":"#16a34a","name":{"ru":"Биология","uz":"Biologiya","en":"Biology"},"topics":{"ru":["Клетка","Фотосинтез","Кровообращение","ДНК и наследственность","Экосистемы"],"uz":["Hujayra","Fotosintez","Qon aylanishi","DNK va irsiyat","Ekotizimlar"],"en":["The cell","Photosynthesis","Blood circulation","DNA and heredity","Ecosystems"]}},
  {"id":"english","emoji":"🗣️","tint":"#db2777","name":{"ru":"Английский","uz":"Ingliz tili","en":"English"},"topics":{"ru":["Present Simple и Present Continuous","Past Simple","Артикли a/an/the","Модальные глаголы","Условные предложения"],"uz":["Present Simple va Present Continuous","Past Simple","a/an/the artikllari","Modal fe'llar","Shart gaplar"],"en":["Present Simple vs Continuous","Past Simple","Articles a/an/the","Modal verbs","Conditionals"]}},
  {"id":"informatics","emoji":"💻","tint":"#0891b2","name":{"ru":"Информатика","uz":"Informatika","en":"Computer science"},"topics":{"ru":["Двоичная система","Алгоритмы","Циклы в Python","Условия if/else","Как работает интернет"],"uz":["Ikkilik sanoq tizimi","Algoritmlar","Python'da sikllar","if/else shartlari","Internet qanday ishlaydi"],"en":["Binary numbers","Algorithms","Loops in Python","if/else conditions","How the internet works"]}},
  {"id":"history","emoji":"🏛️","tint":"#a16207","name":{"ru":"История","uz":"Tarix","en":"History"},"topics":{"ru":["Государство Амира Темура","Великий шёлковый путь","Древний Египет","Вторая мировая война"],"uz":["Amir Temur davlati","Buyuk ipak yo'li","Qadimgi Misr","Ikkinchi jahon urushi"],"en":["The empire of Amir Timur","The Great Silk Road","Ancient Egypt","World War II"]}},
  {"id":"exam","emoji":"🎯","tint":"#dc2626","name":{"ru":"Экзамены","uz":"Imtihonlar","en":"Exams"},"topics":{"ru":["DTM: математика","Национальный сертификат: математика","DTM: родной язык и литература","IELTS: Reading","IELTS: Writing Task 2"],"uz":["DTM: matematika","Milliy sertifikat: matematika","DTM: ona tili va adabiyot","IELTS: Reading","IELTS: Writing Task 2"],"en":["Uzbek university entrance test (DTM): math","National certificate: math","IELTS: Reading","IELTS: Writing Task 2"]}},
  {"id":"other","emoji":"✨","tint":"#64748b","name":{"ru":"Другое","uz":"Boshqa","en":"Other"},"topics":{"ru":[],"uz":[],"en":[]}}
];

window.MTLI_INTERESTS = [
  {"id":"football","name":{"ru":"Футбол","uz":"Futbol","en":"Football"}},
  {"id":"video games","name":{"ru":"Игры","uz":"O'yinlar","en":"Games"}},
  {"id":"music","name":{"ru":"Музыка","uz":"Musiqa","en":"Music"}},
  {"id":"cooking","name":{"ru":"Готовка","uz":"Pazandachilik","en":"Cooking"}},
  {"id":"cars","name":{"ru":"Машины","uz":"Mashinalar","en":"Cars"}},
  {"id":"cartoons and anime","name":{"ru":"Аниме и мульты","uz":"Anime va multfilmlar","en":"Anime & cartoons"}},
  {"id":"phones and gadgets","name":{"ru":"Гаджеты","uz":"Gadjetlar","en":"Gadgets"}},
  {"id":"drawing","name":{"ru":"Рисование","uz":"Rasm chizish","en":"Drawing"}},
  {"id":"sport","name":{"ru":"Спорт","uz":"Sport","en":"Sport"}},
  {"id":"space","name":{"ru":"Космос","uz":"Koinot","en":"Space"}}
];

window.MTLI_RIDDLES = [
  {"subject":"math","topic":{"ru":"Сравнение дробей","uz":"Kasrlarni taqqoslash","en":"Comparing fractions"},"q":{"ru":"Что больше: 3/8 пиццы или 2/5 пиццы? Угадай, а потом проверим на доске.","uz":"Qaysi biri katta: pitsaning 3/8 qismi yoki 2/5 qismi? Taxmin qil, keyin doskada tekshiramiz.","en":"Which is more: 3/8 of a pizza or 2/5 of a pizza? Guess, then we'll check on the board."}},
  {"subject":"physics","topic":{"ru":"Инерция","uz":"Inersiya","en":"Inertia"},"q":{"ru":"Почему в автобусе тебя тянет вперёд, когда он резко тормозит?","uz":"Avtobus keskin to'xtaganda nega seni oldinga tortadi?","en":"Why are you pulled forward when a bus brakes hard?"}},
  {"subject":"informatics","topic":{"ru":"Двоичная система","uz":"Ikkilik sanoq tizimi","en":"Binary numbers"},"q":{"ru":"Как на пальцах двух рук посчитать до 1023?","uz":"Ikki qo'l barmoqlarida qanday qilib 1023 gacha sanash mumkin?","en":"How can you count to 1023 on the fingers of two hands?"}},
  {"subject":"chemistry","topic":{"ru":"Плотность воды и льда","uz":"Suv va muz zichligi","en":"Density of water and ice"},"q":{"ru":"Почему лёд плавает, а не тонет, хотя это та же вода?","uz":"Muz ham suv-ku, nega u cho'kmay suzadi?","en":"Ice is just water, so why does it float instead of sinking?"}},
  {"subject":"biology","topic":{"ru":"Фототропизм","uz":"Fototropizm","en":"Phototropism"},"q":{"ru":"Почему цветок на подоконнике сам поворачивается к окну?","uz":"Deraza tokchasidagi gul nega o'zi derazaga qarab buriladi?","en":"Why does a plant on the windowsill turn towards the window by itself?"}}
];
