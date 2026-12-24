// Числовые параметры прогноза клёва.
// temp: [минимум, начало оптимума, конец оптимума, максимум] — температура воды, °C
// months: относительная сезонная активность по месяцам (январь…декабрь), 1.0 — норма
// time: профиль суточной активности (см. TIME_PROFILES)
// pressure: чувствительность к смене давления (1.0 — обычная, >1 — сильнее реагирует)
// pressureOpt: [низ, верх] — оптимальное приземное давление, мм рт. ст.
// ice: множитель активности при воде 4 °C и ниже (ледостав/глухозимье)
// depthOpt: [от, до] — предпочтительный диапазон глубин в точке ловли, м
// weatherDamp: 0–1 — насколько вид зависит от погоды (для инвазивных видов меньше)

window.TIME_PROFILES = {
  dawnDusk: [0.55, 0.45, 0.4, 0.4, 0.5, 0.9, 1.15, 1.1, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.85, 0.95, 1.1, 1.2, 1.15, 0.9, 0.7, 0.6, 0.5],
  day: [0.4, 0.35, 0.3, 0.3, 0.5, 0.9, 1.1, 1.15, 1.15, 1.1, 1.05, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 0.95, 0.85, 0.7, 0.55, 0.45, 0.4, 0.35],
  night: [1.1, 1.15, 1.2, 1.1, 0.9, 0.6, 0.45, 0.4, 0.4, 0.45, 0.5, 0.55, 0.55, 0.55, 0.55, 0.6, 0.7, 0.85, 1.0, 1.1, 1.15, 1.2, 1.2, 1.15],
  dawnDuskNight: [1.05, 1.1, 1.15, 1.0, 0.8, 0.9, 1.15, 1.1, 0.9, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.85, 0.95, 1.1, 1.2, 1.2, 1.15, 1.1, 1.1, 1.05],
  duskNight: [1.15, 1.2, 1.2, 1.1, 0.85, 0.6, 0.45, 0.4, 0.4, 0.45, 0.5, 0.55, 0.55, 0.55, 0.55, 0.6, 0.75, 0.95, 1.15, 1.25, 1.25, 1.2, 1.2, 1.15],
  dawn: [0.7, 0.6, 0.5, 0.5, 0.8, 1.2, 1.25, 1.15, 0.95, 0.85, 0.8, 0.8, 0.8, 0.8, 0.8, 0.85, 0.9, 1.0, 1.05, 1.0, 0.85, 0.75, 0.7, 0.7]
};

// Солунарные окна — по приметам, слабо. Большое окно (верхняя или нижняя
// кульминация Луны, ±1 час) поднимает активность в свои часы на 7%, малое
// (восход или заход Луны, ±0,5 часа) — на 3,5%. Кривая дня нормируется по
// максимуму, поэтому балл лучшего часа не меняется: Луна меняет «когда»,
// а не «насколько».
window.SOLUNAR_MODEL = {
  big: 1.07,
  small: 1.035
};

window.SPECIES_MODEL = {
  schuka: {
    temp: [2, 8, 18, 24],
    months: [0.82, 0.82, 0.88, 0.98, 1.12, 1.02, 0.84, 0.88, 1.2, 1.3, 1.08, 0.95],
    time: "dawnDusk", pressure: 0.8, pressureOpt: [738, 762], ice: 0.9,
    depthOpt: [1.5, 6],
    depth: "Трава 1–4 м, бровки 3–6 м",
    baitsCold: ["Живец"], baitsWarm: ["Живец", "Лягушонок"],
    winterMethods: ["Жерлицы", "Балансир", "Зимние блёсны"]
  },
  okun: {
    temp: [2, 8, 18, 26],
    months: [1.02, 1.08, 1.05, 1, 0.98, 1, 0.95, 0.98, 1.05, 1.18, 1.25, 1.1],
    time: "dawnDusk", pressure: 1, pressureOpt: [740, 760], ice: 1.05,
    depthOpt: [1.5, 6],
    depth: "Бровки 2–6 м, трава, коряжник",
    baitsCold: ["Мотыль", "Червь", "Мелкий живец"], baitsWarm: ["Червь", "Опарыш", "Малёк"],
    winterMethods: ["Мормышка", "Балансир", "Зимние блёсны"]
  },
  sudak: {
    temp: [5, 10, 20, 27],
    months: [0.8, 0.8, 0.82, 0.85, 0.92, 1, 1.08, 1.24, 1.3, 1.22, 1, 0.85],
    time: "dawnDuskNight", pressure: 0.9, pressureOpt: [738, 762], ice: 0.8,
    depthOpt: [4, 12],
    depth: "Бровки 4–10 м, ямы, песчано-каменистое дно",
    baitsCold: ["Живец"], baitsWarm: ["Живец", "Малёк"],
    winterMethods: ["Жерлицы", "Балансир", "Зимние блёсны"]
  },
  bersh: {
    temp: [6, 10, 20, 26],
    months: [0.6, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.15, 1.1, 1.0, 0.8, 0.65],
    time: "dawnDuskNight", pressure: 0.9, pressureOpt: [738, 762], ice: 0.8,
    depthOpt: [4, 10],
    depth: "Бровки 4–9 м, ямы на течении",
    baitsCold: ["Живец"], baitsWarm: ["Живец", "Малёк"],
    winterMethods: ["Жерлицы", "Балансир"]
  },
  som: {
    temp: [10, 18, 27, 32],
    months: [0.2, 0.2, 0.3, 0.42, 0.65, 1.05, 1.3, 1.2, 0.92, 0.5, 0.25, 0.2],
    time: "night", pressure: 1.1, pressureOpt: [738, 762], ice: 0.05,
    depthOpt: [2, 12],
    depth: "Ямы 6–15 м, коряжник, ночью отмели",
    baitsCold: ["Выползок"], baitsWarm: ["Выползок", "Лягушонок", "Живец", "Ракушка"],
    winterMethods: ["Донка со льда (редко)"]
  },
  nalim: {
    temp: [0, 2, 12, 18],
    months: [0.85, 0.8, 0.72, 0.48, 0.36, 0.26, 0.22, 0.25, 0.65, 1.28, 1.32, 1.08],
    time: "night", pressure: 0.8, pressureOpt: [740, 760], ice: 1.2,
    depthOpt: [1.5, 7],
    depth: "Ямы 3–8 м, каменистое дно, ночью выходы на мель",
    baitsCold: ["Живец", "Выползок", "Кусочек рыбы"], baitsWarm: ["Выползок", "Живец"],
    winterMethods: ["Жерлицы", "Донка со льда"]
  },
  zhereh: {
    temp: [5, 10, 20, 27],
    months: [0.42, 0.4, 0.64, 0.9, 1.08, 1.05, 0.95, 1.15, 1.3, 1.05, 0.62, 0.45],
    time: "dawnDusk", pressure: 1, pressureOpt: [740, 760], ice: 0.4,
    depthOpt: [0.8, 3],
    depth: "Перекаты и струи, верхние слои",
    baitsCold: ["Малёк"], baitsWarm: ["Кузнечик", "Малёк"],
    winterMethods: ["Зимние блёсны (редко)"]
  },
  golavl: {
    temp: [6, 12, 22, 28],
    months: [0.45, 0.42, 0.62, 0.95, 1.18, 1.2, 1.05, 1.1, 1.02, 0.82, 0.52, 0.42],
    time: "day", pressure: 1, pressureOpt: [740, 760], ice: 0.35,
    depthOpt: [0.8, 3],
    depth: "Перекаты 1–3 м, у кустов и коряг",
    baitsCold: ["Червь", "Ручейник"], baitsWarm: ["Кузнечик", "Майский жук", "Хлеб"],
    winterMethods: ["Мормышка (редко)"]
  },
  yaz: {
    temp: [4, 10, 20, 26],
    months: [0.55, 0.5, 0.75, 1.05, 1.18, 1.2, 1, 1.08, 1.05, 0.88, 0.62, 0.5],
    time: "dawnDusk", pressure: 1, pressureOpt: [740, 760], ice: 0.5,
    depthOpt: [1.5, 5],
    depth: "Плёсы 2–5 м у перекатов, ямы",
    baitsCold: ["Червь", "Ручейник"], baitsWarm: ["Кузнечик", "Майский жук", "Горох", "Тесто"],
    winterMethods: ["Мормышка", "Зимний поплавок"]
  },
  lesh: {
    temp: [8, 14, 22, 28],
    months: [0.42, 0.42, 0.52, 0.74, 1.06, 1.2, 1.26, 1.18, 1.08, 0.82, 0.55, 0.45],
    time: "dawnDuskNight", pressure: 1.3, pressureOpt: [740, 758], ice: 0.5,
    depthOpt: [2.5, 8],
    depth: "Бровки 3–7 м, ямы, илистое дно",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Перловка", "Горох", "Кукуруза", "Тесто"],
    winterMethods: ["Мормышка", "Зимний поплавок"]
  },
  gustera: {
    temp: [8, 14, 22, 28],
    months: [0.45, 0.45, 0.58, 0.85, 1.25, 1.08, 1.15, 1, 0.88, 0.68, 0.55, 0.45],
    time: "dawnDusk", pressure: 1.1, pressureOpt: [740, 758], ice: 0.6,
    depthOpt: [2, 6],
    depth: "Бровки 2–5 м, заливы",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Опарыш", "Перловка", "Тесто"],
    winterMethods: ["Мормышка", "Зимний поплавок"]
  },
  plotva: {
    temp: [4, 10, 20, 27],
    months: [0.74, 0.74, 0.92, 1.12, 1.18, 1, 0.88, 0.9, 1.02, 1.12, 1.05, 0.88],
    time: "dawnDusk", pressure: 1.1, pressureOpt: [738, 752], ice: 0.9,
    depthOpt: [1, 4],
    depth: "Трава 1–3 м, заливы, зимой глубже",
    baitsCold: ["Мотыль", "Опарыш"], baitsWarm: ["Опарыш", "Перловка", "Тесто", "Манка"],
    winterMethods: ["Мормышка", "Зимний поплавок"]
  },
  krasnoperka: {
    temp: [8, 16, 24, 30],
    months: [0.3, 0.3, 0.4, 0.6, 1.3, 1.2, 1.0, 1.1, 1.0, 0.7, 0.4, 0.3],
    time: "dawnDusk", pressure: 1.1, pressureOpt: [738, 762], ice: 0.2,
    depthOpt: [1, 3],
    depth: "Трава 1–2 м, окна",
    baitsCold: ["Мотыль"], baitsWarm: ["Опарыш", "Тесто", "Кукуруза", "Зелень"],
    winterMethods: ["Мормышка (редко)"]
  },
  "karas-zolotoy": {
    temp: [6, 14, 24, 32],
    months: [0.22, 0.22, 0.35, 0.62, 1.32, 1.24, 1.08, 1.12, 0.88, 0.5, 0.28, 0.2],
    time: "dawnDusk", pressure: 1.15, pressureOpt: [740, 760], ice: 0.15,
    depthOpt: [0.8, 2.5],
    depth: "Трава 1–2 м, илистое дно",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Тесто", "Манка", "Кукуруза", "Перловка"],
    winterMethods: ["Мормышка (редко)"]
  },
  "karas-serebristy": {
    temp: [5, 12, 24, 33],
    months: [0.38, 0.38, 0.5, 0.68, 1.22, 1.22, 1.1, 1.1, 0.95, 0.65, 0.45, 0.36],
    time: "dawnDusk", pressure: 0.65, pressureOpt: [728, 772], ice: 0.2, weatherDamp: 0.7,
    depthOpt: [0.8, 2.5],
    depth: "Трава 1–2 м, илистое дно",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Тесто", "Манка", "Кукуруза", "Перловка"],
    winterMethods: ["Мормышка (редко)"]
  },
  karp: {
    temp: [10, 18, 27, 33],
    months: [0.22, 0.22, 0.32, 0.55, 1.14, 1.1, 1.25, 1.32, 1.04, 0.56, 0.3, 0.2],
    time: "dawnDuskNight", pressure: 1.2, pressureOpt: [742, 760], ice: 0.05,
    depthOpt: [1.5, 5],
    depth: "Бровки 2–6 м, тёплые мелководья",
    baitsCold: ["Кукуруза", "Бойлы"], baitsWarm: ["Бойлы", "Кукуруза", "Пеллетс", "Горох"],
    winterMethods: ["Не ловится"]
  },
  sazan: {
    temp: [10, 18, 27, 33],
    months: [0.2, 0.2, 0.3, 0.5, 1.05, 1.2, 1.25, 1.2, 1.05, 0.55, 0.3, 0.2],
    time: "dawnDuskNight", pressure: 1.2, pressureOpt: [742, 760], ice: 0.05,
    depthOpt: [1.5, 5],
    depth: "Песчаные банки, ямы 3–7 м",
    baitsCold: ["Кукуруза", "Бойлы"], baitsWarm: ["Бойлы", "Кукуруза", "Горох", "Пеллетс"],
    winterMethods: ["Не ловится"]
  },
  lin: {
    temp: [8, 18, 26, 32],
    months: [0.22, 0.22, 0.32, 0.55, 1.22, 1.32, 1.15, 1, 0.75, 0.42, 0.26, 0.2],
    time: "dawnDusk", pressure: 1.2, pressureOpt: [740, 760], ice: 0.05,
    depthOpt: [0.8, 2.5],
    depth: "Трава 1–2 м, илистое дно",
    baitsCold: ["Червь", "Мотыль"], baitsWarm: ["Червь", "Тесто", "Кукуруза", "Перловка"],
    winterMethods: ["Не ловится"]
  },
  "belyy-amur": {
    temp: [10, 18, 28, 34],
    months: [0.2, 0.2, 0.3, 0.5, 1.0, 1.2, 1.2, 1.2, 0.8, 0.4, 0.25, 0.2],
    time: "dawnDusk", pressure: 0.9, pressureOpt: [732, 768], ice: 0.05,
    depthOpt: [1, 3],
    depth: "Трава 1–3 м, заросли",
    baitsCold: ["Кукуруза"], baitsWarm: ["Кукуруза", "Хлеб", "Побеги камыша"],
    winterMethods: ["Не ловится"]
  },
  tolstolobik: {
    temp: [10, 18, 28, 34],
    months: [0.2, 0.2, 0.3, 0.5, 1.0, 1.2, 1.2, 1.2, 0.8, 0.4, 0.25, 0.2],
    time: "day", pressure: 0.9, pressureOpt: [732, 768], ice: 0.05,
    depthOpt: [3, 8],
    depth: "Толща воды 3–8 м",
    baitsCold: ["Технопланктон"], baitsWarm: ["Технопланктон", "Кукуруза", "Тесто"],
    winterMethods: ["Не ловится"]
  },
  ukleyka: {
    temp: [6, 12, 22, 28],
    months: [0.3, 0.3, 0.5, 1.1, 1.25, 1.1, 1.0, 1.0, 0.9, 0.6, 0.35, 0.3],
    time: "day", pressure: 1, pressureOpt: [738, 762], ice: 0.5,
    depthOpt: [0.3, 2],
    depth: "Поверхность и вполводы",
    baitsCold: ["Мотыль"], baitsWarm: ["Опарыш", "Манка", "Тесто"],
    winterMethods: ["Мормышка"]
  },
  chehon: {
    temp: [8, 14, 24, 30],
    months: [0.3, 0.3, 0.5, 0.7, 1.0, 1.0, 1.15, 1.2, 1.1, 0.7, 0.4, 0.3],
    time: "dawnDusk", pressure: 1, pressureOpt: [738, 762], ice: 0.3,
    depthOpt: [1, 4],
    depth: "Верхние слои, течение",
    baitsCold: ["Мотыль"], baitsWarm: ["Опарыш", "Мотыль", "Мелкий червь"],
    winterMethods: ["Мормышка (редко)"]
  },
  sig: {
    temp: [0, 4, 14, 20],
    months: [1.1, 1.1, 1.0, 0.8, 0.6, 0.4, 0.3, 0.3, 0.5, 0.8, 1.0, 1.1],
    time: "day", pressure: 1, pressureOpt: [738, 762], ice: 1.1,
    depthOpt: [6, 18],
    depth: "Глубина 6–20 м",
    baitsCold: ["Мотыль"], baitsWarm: ["Мотыль", "Опарыш"],
    winterMethods: ["Мормышка", "Отвесное блеснение"]
  },
  ryapushka: {
    temp: [0, 4, 14, 20],
    months: [1.1, 1.1, 1.0, 0.8, 0.6, 0.4, 0.3, 0.3, 0.5, 0.8, 1.0, 1.1],
    time: "day", pressure: 1, pressureOpt: [738, 762], ice: 1.1,
    depthOpt: [5, 14],
    depth: "Толща 5–15 м",
    baitsCold: ["Мотыль"], baitsWarm: ["Мотыль"],
    winterMethods: ["Мормышка"]
  },
  pelyad: {
    temp: [0, 4, 15, 22],
    months: [0.8, 0.8, 0.9, 0.9, 0.9, 1.0, 1.0, 1.0, 1.0, 0.9, 0.8, 0.8],
    time: "day", pressure: 1, pressureOpt: [735, 765], ice: 1,
    depthOpt: [4, 10],
    depth: "Толща 3–10 м",
    baitsCold: ["Мотыль"], baitsWarm: ["Мотыль", "Опарыш"],
    winterMethods: ["Мормышка"]
  },
  forel: {
    temp: [2, 6, 16, 22],
    months: [0.8, 0.8, 0.9, 1.0, 1.0, 1.0, 0.9, 0.9, 1.0, 1.1, 1.0, 0.8],
    time: "dawn", pressure: 1, pressureOpt: [740, 758], ice: 0.9,
    depthOpt: [1, 3],
    depth: "Перекаты 1–3 м, холодная вода",
    baitsCold: ["Червь", "Мотыль"], baitsWarm: ["Червь", "Мушка"],
    winterMethods: ["Мормышка", "Зимние блёсны"]
  },
  harius: {
    temp: [2, 6, 16, 22],
    months: [0.6, 0.6, 0.8, 1.1, 1.2, 1.0, 0.8, 0.8, 1.0, 1.1, 0.8, 0.6],
    time: "dawn", pressure: 1, pressureOpt: [740, 760], ice: 0.9,
    depthOpt: [1, 2.5],
    depth: "Перекаты 1–2 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Мушка", "Кузнечик"],
    winterMethods: ["Мормышка"]
  },
  elec: {
    temp: [2, 8, 18, 25],
    months: [0.7, 0.7, 1.0, 1.1, 1.0, 0.9, 0.8, 0.8, 0.9, 1.0, 1.1, 0.9],
    time: "dawnDusk", pressure: 1, pressureOpt: [738, 762], ice: 0.9,
    depthOpt: [1, 3],
    depth: "Перекаты 1–3 м",
    baitsCold: ["Мотыль", "Опарыш"], baitsWarm: ["Опарыш", "Тесто", "Хлеб"],
    winterMethods: ["Мормышка"]
  },
  podust: {
    temp: [6, 10, 20, 26],
    months: [0.4, 0.4, 0.7, 1.0, 1.2, 1.1, 1.0, 1.0, 0.9, 0.7, 0.5, 0.4],
    time: "day", pressure: 1, pressureOpt: [738, 762], ice: 0.6,
    depthOpt: [1, 3],
    depth: "Перекаты 1–3 м, каменистое дно",
    baitsCold: ["Мотыль"], baitsWarm: ["Мотыль", "Зелень", "Тесто"],
    winterMethods: ["Мормышка (редко)"]
  },
  beloglazka: {
    temp: [6, 12, 22, 28],
    months: [0.5, 0.5, 0.6, 0.8, 1.1, 1.2, 1.1, 1.0, 0.9, 0.7, 0.5, 0.4],
    time: "dawnDusk", pressure: 1.1, pressureOpt: [738, 762], ice: 0.6,
    depthOpt: [3, 6],
    depth: "Бровки 3–6 м",
    baitsCold: ["Мотыль"], baitsWarm: ["Мотыль", "Опарыш", "Тесто"],
    winterMethods: ["Мормышка"]
  },
  sinec: {
    temp: [6, 12, 22, 28],
    months: [0.5, 0.5, 0.6, 0.8, 1.0, 1.1, 1.1, 1.0, 1.0, 0.8, 0.6, 0.5],
    time: "dawnDusk", pressure: 1, pressureOpt: [738, 762], ice: 0.6,
    depthOpt: [3, 8],
    depth: "Толща 3–8 м",
    baitsCold: ["Мотыль"], baitsWarm: ["Мотыль", "Опарыш", "Тесто"],
    winterMethods: ["Мормышка"]
  },
  peskar: {
    temp: [4, 10, 20, 28],
    months: [0.5, 0.5, 0.7, 1.0, 1.1, 1.1, 1.0, 1.0, 1.0, 0.8, 0.6, 0.5],
    time: "day", pressure: 1, pressureOpt: [732, 768], ice: 0.8,
    depthOpt: [1, 2],
    depth: "Песчаные перекаты 1–2 м",
    baitsCold: ["Мотыль"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  },
  vjun: {
    temp: [5, 12, 24, 30],
    months: [0.3, 0.3, 0.4, 0.7, 1.1, 1.2, 1.1, 1.0, 0.9, 0.6, 0.4, 0.3],
    time: "night", pressure: 0.75, pressureOpt: [728, 772], ice: 0.3, weatherDamp: 0.7,
    depthOpt: [0.5, 2],
    depth: "Ил 0,5–2 м",
    baitsCold: ["Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Донка со льда (редко)"]
  },
  rotan: {
    temp: [4, 12, 24, 32],
    months: [0.55, 0.55, 0.65, 0.78, 1.05, 1.12, 1.08, 1.05, 0.95, 0.75, 0.62, 0.55],
    time: "day", pressure: 0.55, pressureOpt: [724, 776], ice: 0.8, weatherDamp: 0.55,
    depthOpt: [0.5, 2],
    depth: "Трава 0,5–2 м",
    baitsCold: ["Червь", "Мотыль"], baitsWarm: ["Червь", "Опарыш"],
    winterMethods: ["Мормышка", "Зимний поплавок"]
  },
  "solnechnyy-okun": {
    temp: [8, 16, 26, 32],
    months: [0.5, 0.5, 0.62, 0.8, 1.08, 1.15, 1.12, 1.08, 0.98, 0.75, 0.6, 0.5],
    time: "day", pressure: 0.6, pressureOpt: [726, 774], ice: 0.2, weatherDamp: 0.6,
    depthOpt: [0.5, 2],
    depth: "Трава 0,5–2 м",
    baitsCold: ["Червь"], baitsWarm: ["Червь", "Опарыш"],
    winterMethods: ["Мормышка (редко)"]
  },
  gorchak: {
    temp: [8, 14, 24, 30],
    months: [0.2, 0.2, 0.3, 0.5, 1.15, 1.3, 1.25, 1.15, 0.9, 0.5, 0.3, 0.2],
    time: "dawnDusk", pressure: 0.75, pressureOpt: [730, 770], ice: 0.15,
    depthOpt: [0.5, 2],
    depth: "Заливы и старицы с илом 0,5–1,5 м, у травы",
    baitsCold: ["Мотыль"], baitsWarm: ["Опарыш", "Тесто", "Зелень"],
    winterMethods: ["Не ловится"]
  },
  bystryanka: {
    temp: [4, 8, 18, 24],
    months: [0.5, 0.5, 0.7, 0.9, 1.15, 1.15, 1.05, 1, 1, 0.8, 0.6, 0.5],
    time: "day", pressure: 0.9, pressureOpt: [735, 765], ice: 0.5,
    depthOpt: [0.5, 2],
    depth: "Быстрые струи и перекаты, верхние слои",
    baitsCold: ["Мотыль"], baitsWarm: ["Опарыш", "Мотыль", "Мушка"],
    winterMethods: ["Мормышка (редко)"]
  },
  verhovka: {
    temp: [6, 12, 22, 28],
    months: [0.25, 0.25, 0.4, 0.7, 1.15, 1.25, 1.15, 1.1, 0.95, 0.65, 0.4, 0.3],
    time: "dawnDusk", pressure: 0.8, pressureOpt: [730, 770], ice: 0.6,
    depthOpt: [0.3, 1.5],
    depth: "Мелководья у травы, верхний слой",
    baitsCold: ["Мотыль"], baitsWarm: ["Опарыш", "Мотыль", "Хлеб"],
    winterMethods: ["Мормышка (редко)"]
  },
  golyan: {
    temp: [2, 8, 18, 24],
    months: [0.5, 0.5, 0.7, 1, 1.15, 1.1, 1, 1, 0.95, 0.85, 0.65, 0.5],
    time: "dawnDusk", pressure: 0.85, pressureOpt: [735, 765], ice: 0.8,
    depthOpt: [0.3, 1.5],
    depth: "Ручьи, перекаты и мелководья 0,3–1 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль", "Мушка"],
    winterMethods: ["Мормышка"]
  },
  "goljan-ozernyy": {
    temp: [2, 8, 18, 24],
    months: [0.55, 0.55, 0.75, 1, 1.1, 1.05, 0.95, 0.95, 0.9, 0.85, 0.7, 0.55],
    time: "dawnDusk", pressure: 0.85, pressureOpt: [735, 765], ice: 0.85,
    depthOpt: [0.3, 1.5],
    depth: "Прибрежное мелководье озёр 0,3–1 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  },
  rybec: {
    temp: [6, 12, 20, 26],
    months: [0.4, 0.4, 0.6, 0.9, 1.15, 1.1, 1, 1, 0.95, 0.75, 0.5, 0.4],
    time: "dawnDusk", pressure: 0.95, pressureOpt: [738, 762], ice: 0.4,
    depthOpt: [2, 6],
    depth: "Глубокие плёсы рек 2–6 м, песчано-галечное дно",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Опарыш", "Тесто"],
    winterMethods: ["Мормышка (редко)"]
  },
  usach: {
    temp: [8, 14, 22, 28],
    months: [0.35, 0.35, 0.55, 0.85, 1.15, 1.2, 1.1, 1.05, 0.95, 0.7, 0.45, 0.35],
    time: "dawnDuskNight", pressure: 0.95, pressureOpt: [738, 762], ice: 0.2,
    depthOpt: [1.5, 5],
    depth: "Глубокие струи и перекаты 1,5–5 м, галечное дно",
    baitsCold: ["Червь", "Мотыль"], baitsWarm: ["Червь", "Ракушка", "Тесто", "Опарыш"],
    winterMethods: ["Не ловится"]
  },
  "somyk-amerikanskiy": {
    temp: [6, 14, 24, 32],
    months: [0.55, 0.55, 0.65, 0.8, 1.05, 1.15, 1.15, 1.1, 1, 0.8, 0.65, 0.55],
    time: "night", pressure: 0.6, pressureOpt: [726, 774], ice: 0.3, weatherDamp: 0.65,
    depthOpt: [0.5, 3],
    depth: "Заиленные ямы и коряжник 0,5–3 м",
    baitsCold: ["Червь"], baitsWarm: ["Червь", "Выползок", "Живец"],
    winterMethods: ["Донка (редко)"]
  },
  "chebachok-amurskiy": {
    temp: [6, 12, 22, 28],
    months: [0.55, 0.55, 0.65, 0.8, 1.05, 1.15, 1.1, 1.05, 0.95, 0.75, 0.62, 0.55],
    time: "dawnDusk", pressure: 0.6, pressureOpt: [726, 774], ice: 0.5, weatherDamp: 0.65,
    depthOpt: [0.5, 2.5],
    depth: "Мелководья и заливы 0,5–2 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Опарыш", "Тесто", "Червь"],
    winterMethods: ["Мормышка"]
  },
  "bychok-culcik": {
    temp: [6, 12, 22, 28],
    months: [0.45, 0.45, 0.58, 0.78, 1.08, 1.18, 1.15, 1.1, 0.98, 0.72, 0.55, 0.45],
    time: "dawnDusk", pressure: 0.6, pressureOpt: [726, 774], ice: 0.45, weatherDamp: 0.6,
    depthOpt: [1, 4],
    depth: "Илистое дно 1–4 м, заливы",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль", "Опарыш"],
    winterMethods: ["Мормышка"]
  },
  "bychok-gonec": {
    temp: [6, 12, 22, 28],
    months: [0.45, 0.45, 0.58, 0.78, 1.05, 1.15, 1.15, 1.1, 0.98, 0.72, 0.55, 0.45],
    time: "dawnDusk", pressure: 0.6, pressureOpt: [726, 774], ice: 0.5, weatherDamp: 0.6,
    depthOpt: [0.5, 3],
    depth: "Прибрежное дно 0,5–3 м, песок и ил",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  },
  "bychok-pesochnik": {
    temp: [5, 10, 20, 27],
    months: [0.5, 0.5, 0.62, 0.82, 1.08, 1.15, 1.15, 1.1, 1, 0.78, 0.6, 0.5],
    time: "day", pressure: 0.6, pressureOpt: [726, 774], ice: 0.65, weatherDamp: 0.6,
    depthOpt: [1, 5],
    depth: "Песчаное дно 1–5 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  },
  "bychok-kruglyak": {
    temp: [5, 10, 20, 27],
    months: [0.5, 0.5, 0.62, 0.82, 1.08, 1.15, 1.15, 1.1, 1, 0.78, 0.6, 0.5],
    time: "dawnDusk", pressure: 0.6, pressureOpt: [726, 774], ice: 0.65, weatherDamp: 0.6,
    depthOpt: [1, 5],
    depth: "Дно 1–5 м, песок, ракушка, камень",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  },
  "bychok-golovach": {
    temp: [6, 12, 22, 29],
    months: [0.4, 0.4, 0.55, 0.78, 1.1, 1.2, 1.18, 1.12, 0.98, 0.7, 0.52, 0.4],
    time: "dawnDuskNight", pressure: 0.6, pressureOpt: [726, 774], ice: 0.3, weatherDamp: 0.6,
    depthOpt: [0.5, 3],
    depth: "Камни, коряги и заиленные ямы 0,5–3 м",
    baitsCold: ["Червь"], baitsWarm: ["Червь", "Мотыль", "Живец"],
    winterMethods: ["Мормышка (редко)"]
  },
  tyulka: {
    temp: [5, 10, 20, 26],
    months: [0.45, 0.45, 0.6, 0.85, 1.1, 1.2, 1.2, 1.15, 1, 0.7, 0.5, 0.42],
    time: "day", pressure: 0.7, pressureOpt: [730, 770], ice: 0.7, weatherDamp: 0.75,
    depthOpt: [3, 15],
    depth: "Толща воды 3–15 м, стаи",
    baitsCold: ["Мотыль"], baitsWarm: ["Мотыль", "Опарыш"],
    winterMethods: ["Мормышка"]
  },
  "losos-atlanticheskiy": {
    temp: [1, 5, 14, 20],
    months: [0.6, 0.6, 0.7, 0.8, 0.85, 0.8, 0.75, 0.8, 0.95, 1.15, 1.15, 0.85],
    time: "dawnDusk", pressure: 1, pressureOpt: [740, 760], ice: 0.7,
    depthOpt: [1, 4],
    depth: "Холодные струи и ямы 1–4 м",
    baitsCold: ["Мушка", "Червь"], baitsWarm: ["Мушка", "Воблер", "Колебалка"],
    winterMethods: ["Мормышка (редко)"]
  },
  kumzha: {
    temp: [2, 6, 15, 21],
    months: [0.7, 0.7, 0.85, 0.95, 1, 0.9, 0.8, 0.85, 1, 1.1, 1.05, 0.85],
    time: "dawnDusk", pressure: 1, pressureOpt: [740, 760], ice: 0.8,
    depthOpt: [1, 4],
    depth: "Перекаты и ямы 1–4 м",
    baitsCold: ["Мушка", "Червь", "Мотыль"], baitsWarm: ["Мушка", "Воблер", "Вертушка"],
    winterMethods: ["Мормышка", "Зимние блёсны"]
  },
  "forel-ruchevaya": {
    temp: [1, 5, 14, 19],
    months: [0.7, 0.7, 0.85, 1, 1.05, 0.95, 0.8, 0.85, 1, 1.1, 1, 0.8],
    time: "dawn", pressure: 1, pressureOpt: [740, 760], ice: 0.85,
    depthOpt: [0.5, 2.5],
    depth: "Ручьи и перекаты 0,5–2 м, укрытия",
    baitsCold: ["Червь", "Мотыль"], baitsWarm: ["Мушка", "Червь", "Вертушка"],
    winterMethods: ["Мормышка"]
  },
  snetok: {
    temp: [0, 4, 14, 20],
    months: [0.8, 0.8, 0.85, 0.85, 0.85, 0.9, 0.9, 0.9, 0.95, 1.05, 1.05, 0.9],
    time: "dawnDusk", pressure: 0.9, pressureOpt: [738, 762], ice: 1,
    depthOpt: [3, 12],
    depth: "Толща воды 3–12 м, стаи",
    baitsCold: ["Мотыль"], baitsWarm: ["Мотыль", "Опарыш"],
    winterMethods: ["Мормышка"]
  },
  sterlyad: {
    temp: [4, 10, 20, 26],
    months: [0.55, 0.55, 0.7, 0.9, 1.05, 1.1, 1.05, 1.05, 1, 0.85, 0.65, 0.55],
    time: "dawnDuskNight", pressure: 1, pressureOpt: [740, 762], ice: 0.75,
    depthOpt: [2, 8],
    depth: "Глубокие участки рек 2–8 м, песчаное дно",
    baitsCold: ["Червь", "Мотыль"], baitsWarm: ["Червь", "Опарыш", "Мотыль"],
    winterMethods: ["Мормышка", "Донка со льда"]
  },
  ugor: {
    temp: [8, 14, 24, 30],
    months: [0.15, 0.15, 0.25, 0.55, 0.85, 1.15, 1.25, 1.2, 1.05, 0.75, 0.45, 0.25],
    time: "night", pressure: 0.85, pressureOpt: [735, 765], ice: 0.05,
    depthOpt: [1, 6],
    depth: "Заиленные ямы, коряжник 1–6 м, ночью отмели",
    baitsCold: ["Выползок"], baitsWarm: ["Выползок", "Живец", "Малёк", "Червь"],
    winterMethods: ["Не ловится"]
  },
  schipovka: {
    temp: [4, 10, 20, 26],
    months: [0.45, 0.45, 0.6, 0.8, 1.05, 1.15, 1.1, 1.05, 0.95, 0.72, 0.55, 0.45],
    time: "dawnDusk", pressure: 0.7, pressureOpt: [730, 770], ice: 0.75, weatherDamp: 0.7,
    depthOpt: [0.3, 1.5],
    depth: "Мелкое песчано-илистое дно 0,3–1 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  },
  golec: {
    temp: [2, 8, 18, 24],
    months: [0.55, 0.55, 0.7, 0.95, 1.1, 1.1, 1, 1, 0.95, 0.85, 0.65, 0.55],
    time: "dawnDuskNight", pressure: 0.85, pressureOpt: [735, 765], ice: 0.8,
    depthOpt: [0.3, 1.5],
    depth: "Каменное и песчаное дно 0,3–1,5 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  },
  podkamenshchik: {
    temp: [2, 8, 18, 24],
    months: [0.5, 0.5, 0.65, 0.9, 1.05, 1, 0.9, 0.9, 0.95, 0.85, 0.65, 0.5],
    time: "dawnDusk", pressure: 0.85, pressureOpt: [735, 765], ice: 0.7,
    depthOpt: [0.5, 2],
    depth: "Каменистое дно и укрытия 0,5–2 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Мотыль", "Червь"],
    winterMethods: ["Мормышка (редко)"]
  },
  "kolyushka-trehiglaya": {
    temp: [4, 10, 20, 26],
    months: [0.45, 0.45, 0.58, 0.8, 1.05, 1.15, 1.12, 1.08, 0.98, 0.78, 0.58, 0.45],
    time: "dawnDusk", pressure: 0.7, pressureOpt: [728, 772], ice: 0.85, weatherDamp: 0.7,
    depthOpt: [0.5, 2.5],
    depth: "Прибрежные заросли 0,5–2 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  },
  "kolyushka-devyatiglaya": {
    temp: [3, 9, 18, 24],
    months: [0.5, 0.5, 0.62, 0.82, 1.05, 1.12, 1.1, 1.05, 0.95, 0.8, 0.62, 0.5],
    time: "dawnDusk", pressure: 0.7, pressureOpt: [728, 772], ice: 0.9, weatherDamp: 0.7,
    depthOpt: [0.5, 3],
    depth: "Прибрежные заросли 0,5–2,5 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  },
  minoga: {
    temp: [2, 8, 18, 24],
    months: [0.5, 0.5, 0.65, 0.9, 1.05, 1, 0.9, 0.9, 0.95, 0.85, 0.65, 0.5],
    time: "dawnDuskNight", pressure: 0.9, pressureOpt: [735, 765], ice: 0.7,
    depthOpt: [0.3, 1.5],
    depth: "Чистые ручьи, песчано-каменистое дно 0,3–1,5 м",
    baitsCold: ["Червь"], baitsWarm: ["Червь"],
    winterMethods: ["Мормышка (редко)"]
  },
  "minoga-ukrainskaya": {
    temp: [3, 9, 19, 25],
    months: [0.5, 0.5, 0.65, 0.9, 1.05, 1, 0.9, 0.9, 0.95, 0.82, 0.62, 0.5],
    time: "night", pressure: 0.9, pressureOpt: [735, 765], ice: 0.5,
    depthOpt: [0.3, 1.5],
    depth: "Ручьи и мелководья 0,3–1,5 м",
    baitsCold: ["Червь"], baitsWarm: ["Червь"],
    winterMethods: ["Не ловится"]
  },
  ershh: {
    temp: [2, 8, 18, 26],
    months: [0.85, 0.85, 0.9, 0.95, 0.95, 0.9, 0.85, 0.9, 1, 1.1, 1.15, 1],
    time: "dawnDuskNight", pressure: 0.85, pressureOpt: [734, 766], ice: 1,
    depthOpt: [1.5, 6],
    depth: "Дно 1,5–6 м, песчано-илистое, ямы",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль", "Опарыш"],
    winterMethods: ["Мормышка", "Зимний поплавок"]
  },
  "ershh-nosar": {
    temp: [4, 10, 20, 26],
    months: [0.62, 0.62, 0.76, 0.92, 1.15, 1.18, 1.1, 1.02, 0.96, 0.88, 0.74, 0.62],
    time: "dawnDuskNight", pressure: 0.9, pressureOpt: [738, 762], ice: 0.85,
    depthOpt: [1, 4],
    depth: "Песчаное дно и перекаты 1–4 м",
    baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Мотыль"],
    winterMethods: ["Мормышка"]
  }
};
