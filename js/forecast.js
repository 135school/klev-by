// Движок прогноза: прозрачная экспертная модель на правилах.
(function () {
  const K = (window.Klev = window.Klev || {});
  const FISH_BY_ID = {};
  (window.FISH || []).forEach((f) => {
    FISH_BY_ID[f.id] = f;
  });

  const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  const MONTHS_PREP = ["январе", "феврале", "марте", "апреле", "мае", "июне", "июле", "августе", "сентябре", "октябре", "ноябре", "декабре"];
  const MONTHS_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  const WEEKDAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
  const WEEKDAYS_FULL = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];

  const GROUP_DEFAULT = {
    predator: {
      temp: [3, 9, 20, 27], months: [0.6, 0.6, 0.7, 0.75, 0.85, 0.95, 1.0, 1.1, 1.25, 1.2, 1.0, 0.8],
      time: "dawnDusk", pressure: 0.9, ice: 0.85,
      depth: "Бровки, укрытия и коряжник 2–6 м",
      baitsCold: ["Живец"], baitsWarm: ["Живец", "Блесна", "Воблер"],
      winterMethods: ["Жерлицы", "Балансир"]
    },
    peaceful: {
      temp: [6, 12, 22, 28], months: [0.4, 0.4, 0.6, 0.8, 1.1, 1.15, 1.05, 1.05, 0.95, 0.75, 0.5, 0.4],
      time: "dawnDusk", pressure: 1.1, ice: 0.55,
      depth: "Трава и бровки 1–4 м",
      baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Опарыш", "Перловка", "Тесто"],
      winterMethods: ["Мормышка", "Зимний поплавок"]
    },
    bottom: {
      temp: [5, 11, 21, 27], months: [0.5, 0.5, 0.7, 0.9, 1.05, 1.1, 1.0, 1.0, 0.95, 0.8, 0.65, 0.5],
      time: "dawnDusk", pressure: 1.0, ice: 0.8,
      depth: "Дно, песок и каменистые участки 1–4 м",
      baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Червь", "Опарыш"],
      winterMethods: ["Мормышка"]
    },
    salmonid: {
      temp: [2, 7, 16, 22], months: [0.9, 0.9, 1.0, 1.05, 1.0, 0.85, 0.75, 0.8, 1.0, 1.1, 1.0, 0.9],
      time: "dawn", pressure: 1.0, ice: 0.9,
      depth: "Перекаты и холодные струи 1–3 м",
      baitsCold: ["Мотыль", "Червь"], baitsWarm: ["Мушка", "Червь"],
      winterMethods: ["Мормышка", "Зимние блёсны"]
    },
    invasive: {
      temp: [6, 14, 24, 31], months: [0.4, 0.4, 0.55, 0.8, 1.15, 1.2, 1.1, 1.1, 0.95, 0.7, 0.5, 0.4],
      time: "day", pressure: 1.0, ice: 0.65,
      depth: "Трава и мелководье 0,5–2 м",
      baitsCold: ["Червь", "Мотыль"], baitsWarm: ["Червь", "Опарыш"],
      winterMethods: ["Мормышка", "Зимний поплавок"]
    },
    sturgeon: {
      temp: [6, 12, 22, 28], months: [0.3, 0.3, 0.5, 0.8, 1.1, 1.1, 1.0, 1.0, 0.9, 0.7, 0.5, 0.35],
      time: "dawnDusk", pressure: 1.0, ice: 0.4,
      depth: "Глубокие ямы 4–10 м",
      baitsCold: ["Червь"], baitsWarm: ["Червь", "Рыба"],
      winterMethods: ["Донка со льда"]
    },
    other: {
      temp: [4, 10, 20, 26], months: [0.5, 0.5, 0.7, 0.9, 1.05, 1.05, 1.0, 1.0, 0.95, 0.8, 0.65, 0.5],
      time: "dawnDusk", pressure: 1.0, ice: 0.8,
      depth: "Прибрежная зона и укрытия",
      baitsCold: ["Червь", "Мотыль"], baitsWarm: ["Червь", "Опарыш"],
      winterMethods: ["Мормышка"]
    }
  };

  const TYPE_PREF = {
    golavl: { river: 1.15, "малая река": 1.15, canal: 1.05, lake: 0.8 },
    yaz: { river: 1.12, "малая река": 1.05, lake: 0.9 },
    zhereh: { river: 1.15, lake: 0.85 },
    podust: { river: 1.15, "малая река": 1.0, lake: 0.55 },
    elec: { river: 1.15, "малая река": 1.1, lake: 0.7 },
    forel: { river: 1.15, "малая река": 1.1, lake: 0.9 },
    harius: { river: 1.15, "малая река": 1.1, lake: 0.7 },
    bystryanka: { river: 1.15, "малая река": 1.1, lake: 0.6 },
    lesh: { "водохранилище": 1.1, lake: 1.05, river: 1.0 },
    sudak: { "водохранилище": 1.12, lake: 1.05, river: 1.0 },
    bersh: { "водохранилище": 1.12, lake: 1.0, river: 1.0 },
    schuka: { lake: 1.05, "водохранилище": 1.05, river: 1.0, "малая река": 1.0 },
    "karas-serebristy": { "водохранилище": 1.1, lake: 1.05, river: 0.8 },
    "karas-zolotoy": { lake: 1.1, river: 0.7 },
    lin: { lake: 1.1, "водохранилище": 1.05, river: 0.85 },
    karp: { "водохранилище": 1.1, lake: 1.05, river: 0.85 },
    som: { river: 1.1, "водохранилище": 1.0 },
    nalim: { river: 1.1, "водохранилище": 1.0 },
    golyan: { river: 1.12, "малая река": 1.12, lake: 0.85 },
    "goljan-ozernyy": { lake: 1.12, "водохранилище": 1.0, river: 0.85 },
    rybec: { river: 1.15, "водохранилище": 1.0, lake: 0.85 },
    usach: { river: 1.15, "малая река": 1.05, lake: 0.6 },
    snetok: { lake: 1.12, "водохранилище": 1.05, river: 0.95 },
    "forel-ruchevaya": { river: 1.15, "малая река": 1.12, lake: 0.85 },
    kumzha: { river: 1.12, lake: 0.92, "водохранилище": 0.9 },
    "losos-atlanticheskiy": { river: 1.1, lake: 0.9 },
    sterlyad: { river: 1.15, "водохранилище": 1.0, lake: 0.78 },
    golec: { river: 1.1, "малая река": 1.12, lake: 0.9 },
    podkamenshchik: { river: 1.1, "малая река": 1.15, lake: 0.82 },
    minoga: { river: 1.08, "малая река": 1.12, lake: 0.78 },
    "minoga-ukrainskaya": { river: 1.12, "малая река": 1.12, lake: 0.75 },
    "somyk-amerikanskiy": { lake: 1.1, "пруд": 1.05, river: 0.95 },
    "chebachok-amurskiy": { lake: 1.06, "пруд": 1.05, river: 0.96 },
    tyulka: { "водохранилище": 1.1, lake: 1.06, river: 0.92 },
    ugor: { lake: 1.06, "водохранилище": 1.06, river: 1.0 }
  };

  // Предпочтения по условиям точки ловли: глубина, дно, растительность, прозрачность.
  // Множители слабые (0.9–1.07): если поле не заполнено, фактор не влияет.
  // Диапазон глубин у каждого вида свой — depthOpt в SPECIES_MODEL (js/data-model.js);
  // DEPTH_GROUP — только запасной вариант по группе.
  const DEPTH_GROUP = { predator: [2, 6], peaceful: [1.5, 4], bottom: [2.5, 7], salmonid: [1, 3], invasive: [0.5, 2], sturgeon: [4, 10], other: [1.5, 5] };

  const VEG_PREF = {
    predator: { "нет": 1.0, "подводная трава": 1.04, "тростник и рогоз": 1.04, "кувшинки": 1.03, "ряска": 0.95, "смешанная": 1.05 },
    peaceful: { "нет": 0.98, "подводная трава": 1.05, "тростник и рогоз": 1.04, "кувшинки": 1.04, "ряска": 1.0, "смешанная": 1.05 },
    bottom: { "нет": 1.0, "подводная трава": 1.02, "тростник и рогоз": 1.03, "кувшинки": 1.02, "ряска": 0.98, "смешанная": 1.03 },
    salmonid: { "нет": 1.02, "подводная трава": 0.96, "тростник и рогоз": 0.95, "кувшинки": 0.95, "ряска": 0.94, "смешанная": 0.97 },
    invasive: { "нет": 0.99, "подводная трава": 1.04, "тростник и рогоз": 1.03, "кувшинки": 1.03, "ряска": 1.0, "смешанная": 1.04 },
    sturgeon: { "нет": 1.01, "подводная трава": 1.0, "тростник и рогоз": 0.97, "кувшинки": 0.97, "ряска": 0.96, "смешанная": 0.99 },
    other: { "нет": 1.0, "подводная трава": 1.02, "тростник и рогоз": 1.01, "кувшинки": 1.01, "ряска": 0.99, "смешанная": 1.02 }
  };

  const BOTTOM_PREF = {
    predator: { "ил": 0.97, "песчано-илистое": 1.02, "песок": 1.02, "камень": 1.02, "глина": 0.97 },
    peaceful: { "ил": 1.02, "песчано-илистое": 1.03, "песок": 0.98, "камень": 0.95, "глина": 0.97 },
    bottom: { "ил": 1.04, "песчано-илистое": 1.03, "песок": 0.98, "камень": 0.96, "глина": 0.98 },
    salmonid: { "ил": 0.94, "песчано-илистое": 0.98, "песок": 1.02, "камень": 1.04, "глина": 0.96 },
    other: { "ил": 1.0, "песчано-илистое": 1.01, "песок": 1.0, "камень": 1.0, "глина": 0.98 }
  };
  const BOTTOM_SPECIES = {
    lesh: { "ил": 1.05, "песчано-илистое": 1.04, "песок": 0.96, "камень": 0.93, "глина": 0.97 },
    sudak: { "ил": 0.95, "песчано-илистое": 1.02, "песок": 1.04, "камень": 1.04, "глина": 0.97 },
    bersh: { "ил": 0.96, "песчано-илистое": 1.02, "песок": 1.03, "камень": 1.04, "глина": 0.97 },
    "karas-zolotoy": { "ил": 1.05, "песчано-илистое": 1.03, "песок": 0.97, "камень": 0.92, "глина": 0.98 },
    "karas-serebristy": { "ил": 1.05, "песчано-илистое": 1.03, "песок": 0.97, "камень": 0.92, "глина": 0.98 },
    lin: { "ил": 1.05, "песчано-илистое": 1.03, "песок": 0.96, "камень": 0.92, "глина": 0.98 },
    karp: { "ил": 1.04, "песчано-илистое": 1.03, "песок": 1.0, "камень": 0.96, "глина": 0.98 },
    sazan: { "ил": 1.03, "песчано-илистое": 1.02, "песок": 1.03, "камень": 1.0, "глина": 0.98 },
    golavl: { "ил": 0.95, "песчано-илистое": 1.0, "песок": 1.02, "камень": 1.04, "глина": 0.95 },
    yaz: { "ил": 0.97, "песчано-илистое": 1.01, "песок": 1.02, "камень": 1.03, "глина": 0.96 },
    forel: { "ил": 0.94, "песчано-илистое": 0.98, "песок": 1.02, "камень": 1.05, "глина": 0.95 },
    nalim: { "ил": 0.98, "песчано-илистое": 1.02, "песок": 1.01, "камень": 1.04, "глина": 0.96 },
    som: { "ил": 1.04, "песчано-илистое": 1.02, "песок": 0.99, "камень": 0.98, "глина": 1.0 },
    plotva: { "ил": 1.02, "песчано-илистое": 1.03, "песок": 1.0, "камень": 0.97, "глина": 0.98 },
    okun: { "ил": 1.0, "песчано-илистое": 1.02, "песок": 1.02, "камень": 1.03, "глина": 0.98 },
    schuka: { "ил": 1.0, "песчано-илистое": 1.02, "песок": 1.01, "камень": 1.02, "глина": 0.98 },
    sterlyad: { "ил": 0.98, "песчано-илистое": 1.02, "песок": 1.05, "камень": 1.03, "глина": 0.95 },
    golec: { "ил": 0.97, "песчано-илистое": 1.02, "песок": 1.04, "камень": 1.05, "глина": 0.96 },
    podkamenshchik: { "ил": 0.94, "песчано-илистое": 0.98, "песок": 1.03, "камень": 1.07, "глина": 0.95 },
    golyan: { "ил": 0.97, "песчано-илистое": 1.0, "песок": 1.03, "камень": 1.05, "глина": 0.97 },
    "forel-ruchevaya": { "ил": 0.93, "песчано-илистое": 0.98, "песок": 1.03, "камень": 1.06, "глина": 0.95 },
    ugor: { "ил": 1.06, "песчано-илистое": 1.02, "песок": 1.0, "камень": 0.98, "глина": 0.99 },
    "ershh-nosar": { "ил": 0.98, "песчано-илистое": 1.02, "песок": 1.04, "камень": 1.04, "глина": 0.96 }
  };

  const CLARITY_PREF = {
    predator: { "прозрачная": 1.0, "средняя": 1.04, "мутная": 0.95 },
    peaceful: { "прозрачная": 0.96, "средняя": 1.04, "мутная": 0.97 },
    bottom: { "прозрачная": 0.97, "средняя": 1.03, "мутная": 1.0 },
    salmonid: { "прозрачная": 1.02, "средняя": 1.03, "мутная": 0.94 },
    other: { "прозрачная": 0.98, "средняя": 1.03, "мутная": 0.98 }
  };
  const CLARITY_SPECIES = {
    som: { "прозрачная": 0.95, "средняя": 1.0, "мутная": 1.05 },
    nalim: { "прозрачная": 0.95, "средняя": 1.0, "мутная": 1.05 },
    vjun: { "прозрачная": 0.96, "средняя": 1.0, "мутная": 1.04 }
  };

  const LEVEL_PREF = { "обычный": 1.02, "прибывает": 1.04, "высокий": 1.0, "низкий": 0.96, "падает": 0.94 };

  // Сторона света — откуда находится берег, с которого ловите (для ветра в берег / с берега).
  const BANK_DEG = { "С": 0, "СВ": 45, "В": 90, "ЮВ": 135, "Ю": 180, "ЮЗ": 225, "З": 270, "СЗ": 315 };

  const methodByGroup = {
    predator: "Спиннинг, жерлицы",
    peaceful: "Поплавок, фидер",
    bottom: "Фидер, донка",
    salmonid: "Спиннинг, нахлыст",
    invasive: "Поплавок, мелкие приманки",
    sturgeon: "Донка",
    other: "Поплавок, донка"
  };

  const _modelCache = {};

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  function monthsFromShare(share) {
    if (!share) return null;
    const values = [];
    let max = 0;
    for (let m = 1; m <= 12; m++) {
      const v = Number(share[String(m)] || 0);
      values.push(v);
      if (v > max) max = v;
    }
    if (!max) return null;
    return values.map((v) => (v ? 0.35 + 0.65 * (v / max) : 0.35));
  }

  function model(id) {
    if (_modelCache[id]) return _modelCache[id];
    const fish = FISH_BY_ID[id];
    const group = fish ? fish.group : "other";
    const base = (window.SPECIES_MODEL && window.SPECIES_MODEL[id]) || GROUP_DEFAULT[group] || GROUP_DEFAULT.other;
    const months = base.months || monthsFromShare(fish && fish.catchShare) || GROUP_DEFAULT[group].months;
    const merged = Object.assign({}, GROUP_DEFAULT[group] || GROUP_DEFAULT.other, base, { months: months });
    merged.maxMonth = Math.max.apply(null, months);
    merged.maxTime = Math.max.apply(null, (window.TIME_PROFILES[merged.time] || [1]));
    _modelCache[id] = merged;
    return merged;
  }

  // Давление: на вход — мм рт. ст. на уровне водоёма.
  function toMmHg(hpa) {
    if (hpa == null || isNaN(hpa)) return null;
    return Math.round(Number(hpa) * 0.750061683 * 10) / 10;
  }

  // Буфер течения: на реке скачки давления, ветер и перегрев воды влияют слабее.
  function easeByFlow(f, ctx) {
    const buf = ctx && ctx.flowing ? 0.62 : 1;
    return 1 + (f - 1) * buf;
  }

  function tempFactor(water, range, ctx) {
    if (water == null || isNaN(water)) return 1;
    const tMin = range[0], o1 = range[1], o2 = range[2], tMax = range[3];
    let f;
    if (water <= tMin) f = 0.3;
    else if (water >= tMax) f = 0.15;
    else if (water < o1) f = 0.3 + 0.7 * smooth((water - tMin) / Math.max(0.1, o1 - tMin));
    else if (water <= o2) f = 1;
    else f = 0.15 + 0.85 * smooth((tMax - water) / Math.max(0.1, tMax - o2));
    // Перегрев на течении переносится легче (кислород, перемешивание).
    if (water > o2 && ctx && ctx.flowing) f = 1 + (f - 1) * 0.62;
    return f;
  }

  // t6, t24 — изменение давления за 6 и 24 часа, мм рт. ст.; absMm — приземное давление, мм рт. ст.
  function pressureFactor(t6, t24, absMm, opt, sensitivity, ctx) {
    let f = 1;
    // Суточный ход: падение перед фронтом оживляет клёв, рост — придавливает.
    if (t24 <= -3) f *= 1.1;
    else if (t24 <= -1) f *= 1.05;
    else if (t24 >= 3) f *= 0.92;
    else if (t24 >= 1) f *= 0.96;
    else f *= 1.02; // стабильно в течение суток
    // Короткий ход за 6 часов.
    if (t6 <= -1.5) f *= 1.04;
    else if (t6 >= 2) f *= 0.96;
    // Абсолютное значение относительно видового оптимума (норма для Беларуси ~740–760 мм).
    if (absMm != null) {
      const o = opt || [740, 760];
      let dev = 0;
      if (absMm < o[0]) dev = o[0] - absMm;
      else if (absMm > o[1]) dev = absMm - o[1];
      if (dev > 0) f *= 1 - Math.min(0.14, dev * 0.015);
      else f *= 1.02;
    }
    f = 1 + (f - 1) * (sensitivity == null ? 1 : sensitivity);
    f = easeByFlow(f, ctx);
    return clamp(f, 0.72, 1.22);
  }

  function windFactor(speed, dir, month, ctx) {
    let f;
    if (speed == null) return 1;
    if (speed < 0.5) f = 0.9;
    else if (speed < 1.5) f = 0.96;
    else if (speed <= 4) f = 1.06;
    else if (speed <= 6.5) f = 1.0;
    else if (speed <= 9) f = 0.86;
    else f = 0.68;
    if (dir != null && !isNaN(dir)) {
      const cold = month != null && (month <= 2 || month >= 9);
      const south = dir >= 180 && dir <= 315;
      if (south) f *= cold ? 1.035 : 1.025;
      else if (dir >= 45 && dir <= 135) f *= cold ? 0.965 : 0.985;
    }
    f = easeByFlow(f, ctx);
    return f;
  }

  function cloudFactor(cloud) {
    if (cloud == null) return 1;
    if (cloud < 15) return 0.96;
    if (cloud < 50) return 1.04;
    if (cloud < 80) return 1.05;
    if (cloud < 95) return 0.98;
    return 0.92;
  }

  function rainFactor(precip, code) {
    if (code >= 95) return 0.55;
    if (precip == null) return 1;
    if (precip <= 0.05) return 1;
    if (precip <= 0.4) return 1.05;
    if (precip <= 1.5) return 0.96;
    if (precip <= 3) return 0.85;
    return 0.72;
  }

  // Лёд — отдельный режим, а не продолжение температурного множителя:
  // в открытой воде он равен 1, подо льдом даёт видовой множитель m.ice
  // (при воде теплее 4 °C влияние плавно ослабевает).
  function iceFactor(water, mult, ice) {
    if (!ice) return 1;
    if (water == null || isNaN(water)) return mult;
    if (water >= 8) return 1;
    if (water >= 4) {
      const t = (8 - water) / 4;
      return 1 + (mult - 1) * t;
    }
    return mult;
  }

  // Луна — только как солунарные окна внутри дня (по приметам, слабо).
  // Возвращаем множитель, нормированный по максимуму дня: в большом окне 1.0,
  // в малом ~0.967, вне окон ~0.935. Так окна меняют «когда», а не «насколько».
  function solunarFactor(ctx) {
    const cfg = window.SOLUNAR_MODEL || { big: 1.07 };
    const big = cfg.big || 1.07;
    const w = ctx.moonWindow ? clamp(ctx.moonWindow.weight, 0, 1) : 0;
    const raw = 1 + (big - 1) * w;
    return raw / big;
  }

  function typeFactor(id, waterType) {
    const pref = TYPE_PREF[id];
    if (!pref) return 1;
    const key = waterType || "";
    if (pref[key] != null) return pref[key];
    if (key === "озеро" && pref.lake != null) return pref.lake;
    if ((key === "водохранилище" || key === "пруд") && pref.lake != null) return Math.max(pref.lake, 1.0);
    if (key === "река" && pref.river != null) return pref.river;
    if (key === "малая река" && pref.river != null) return pref.river * 0.97;
    return 1;
  }

  // Суточный ритм привязан к солнцу: шаблон TIME_PROFILES построен под восход 6:00
  // и закат 19:30. Для конкретного дня растягиваем шкалу так, чтобы пики зорь
  // совпадали с реальными восходом и закатом (зимой рассвет позже, летом раньше).
  function clockHours(str, fallback) {
    if (!str) return fallback;
    const m = /^(\d{1,2}):(\d{2})/.exec(String(str));
    if (!m) return fallback;
    return Number(m[1]) + Number(m[2]) / 60;
  }

  function profileAt(profile, hour, sunrise, sunset) {
    const sr = sunrise == null ? 6.0 : sunrise;
    const ss = sunset == null ? 19.5 : sunset;
    const a1 = sr + 0.5;
    const a2 = Math.max(a1 + 1, ss - 0.5);
    const A1 = 6.5;
    const A2 = 19;
    let t;
    if (hour <= a1) t = (hour / a1) * A1;
    else if (hour <= a2) t = A1 + ((hour - a1) / (a2 - a1)) * (A2 - A1);
    else t = A2 + ((hour - a2) / Math.max(0.5, 24 - a2)) * (24 - A2);
    t = ((t % 24) + 24) % 24;
    const i0 = Math.floor(t);
    const i1 = (i0 + 1) % 24;
    const frac = t - i0;
    return profile[i0] * (1 - frac) + profile[i1] * frac;
  }

  // Резкое похолодание или потепление за сутки (по среднесуточной температуре воздуха).
  function airDropFactor(delta) {
    if (delta == null || isNaN(delta)) return 1;
    if (delta <= -4) return 0.92;
    if (delta <= -2) return 0.96;
    if (delta >= 4) return 1.02;
    return 1;
  }

  // Осадки за прошлые сутки: небольшие освежают воду и приносят корм,
  // сильные — мутят и поднимают уровень (на течении переносится легче).
  function rainPastFactor(rain24, ctx) {
    if (rain24 == null || isNaN(rain24)) return 1;
    const r = Number(rain24);
    if (r < 1.5) return 1;
    const wet = ctx ? ctx.waterType : "";
    const flowing = !!(ctx && ctx.flowing);
    const river = wet === "река" || wet === "малая река" || wet === "канал";
    const winter = !!(ctx && ctx.water != null && ctx.water < 5);
    let f;
    if (r <= 10) f = river ? 1.045 : 1.035;
    else if (r <= 20) f = river ? 1.015 : 1.0;
    else if (r <= 35) f = 0.96;
    else f = 0.93;
    // На течении мягче только минус (муть и подъём воды), плюс от свежести остаётся.
    if (flowing && f < 1) f = 1 + (f - 1) * 0.55;
    if (winter) f = 1 + (f - 1) * 0.4;
    return clamp(f, 0.9, 1.05);
  }

  // Надвигающийся фронт: давление падает всё быстрее, небо затянуто, впереди осадки.
  // Резкий рост давления после фронта, наоборот, слегка придавливает активность.
  function frontFactor(ctx, group) {
    const accel = ctx.pressureAccel;
    const next3 = ctx.pressureNext3;
    if (accel == null && next3 == null) return 1;
    const falling = (next3 != null && next3 <= -0.7) || (accel != null && accel <= -0.5);
    const rising = (next3 != null && next3 >= 0.8) || (accel != null && accel >= 0.6);
    const cloud = ctx.cloud;
    const rainNext = ctx.rainNext3;
    if (falling) {
      let strength = 0;
      if (next3 != null) strength += Math.min(1, Math.max(0, -next3 / 1.5)) * 0.55;
      if (accel != null) strength += Math.min(1, Math.max(0, -accel / 1.0)) * 0.45;
      if (!(cloud != null && cloud >= 60)) strength *= 0.6;
      if (!(rainNext != null && rainNext >= 0.3)) strength *= 0.8;
      let boost = group === "predator" ? 0.045 : group === "peaceful" || group === "bottom" ? 0.025 : 0.02;
      if (ctx.flowing) boost *= 0.7;
      return 1 + boost * clamp(strength, 0, 1);
    }
    if (rising) {
      let strength = 0;
      if (next3 != null) strength += Math.min(1, Math.max(0, next3 / 1.5)) * 0.55;
      if (accel != null) strength += Math.min(1, Math.max(0, accel / 1.0)) * 0.45;
      const drop = group === "predator" ? 0.03 : 0.02;
      return 1 - drop * clamp(strength, 0, 1) * (ctx.flowing ? 0.7 : 1);
    }
    return 1;
  }

  function angleDiff(a, b) {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  // Ветер относительно берега ловли: в берег — нагон воды и свежая струя у берега
  // (но сильный — волна и муть), с берега — тише у берега (в жару чуть лучше).
  function bankFactor(windDir, bank, speed, month, ctx) {
    if (!bank || BANK_DEG[bank] == null || windDir == null || isNaN(windDir) || speed == null || isNaN(speed)) return 1;
    const shoreDeg = BANK_DEG[bank];
    const toShore = (shoreDeg + 180) % 360;
    const dOn = angleDiff(windDir, toShore);
    const dOff = angleDiff(windDir, shoreDeg);
    let f = 1;
    if (dOn <= 67.5) {
      if (speed >= 7) f = 0.96;
      else if (speed >= 2) f = 1.025;
      else f = 1.01;
    } else if (dOff <= 67.5) {
      if (speed >= 7) f = 1.0;
      else if (speed >= 2 && month != null && month >= 4 && month <= 7 && ctx && ctx.water >= 20) f = 1.02;
    }
    if (ctx && ctx.flowing) f = 1 + (f - 1) * 0.6;
    return clamp(f, 0.95, 1.03);
  }

  // Порывы заметно выше среднего ветра — небольшая поправка.
  function gustFactor(gust, speed) {
    if (gust == null || speed == null || isNaN(gust) || isNaN(speed)) return 1;
    if (gust >= 14 && gust - speed >= 6) return 0.95;
    if (gust >= 11 && gust - speed >= 5) return 0.97;
    return 1;
  }

  // Видимость (туман, дымка): слабый фактор, в туман рыба осторожнее, но свет мягче.
  function visibilityFactor(vis) {
    if (vis == null || vis === "" || isNaN(vis)) return 1;
    const v = Number(vis);
    if (v < 1000) return 1.03;
    if (v < 4000) return 1.015;
    return 1;
  }

  // Вероятность грозы: сильные грозы учитываются ещё в rainFactor по коду погоды.
  function stormFactor(prob, code) {
    if (code >= 95) return 1;
    if (prob == null || prob === "" || isNaN(prob)) return 1;
    const p = Number(prob);
    if (p >= 70) return 0.92;
    if (p >= 40) return 0.97;
    return 1;
  }

  // Снег на льду: толстый снежный покров зимой слегка снижает активность.
  function snowFactor(depth, ctx) {
    if (depth == null || depth === "" || isNaN(depth)) return 1;
    if (!ctx || !ctx.ice || (ctx.water != null && ctx.water >= 5)) return 1;
    const cm = Number(depth) * 100;
    if (cm >= 15) return 0.98;
    if (cm >= 5) return 0.99;
    return 1;
  }

  // Влияние дождя на прозрачность: после сильных осадков вода мутнеет
  // (на течении пороги выше), слабый дождь почти не меняет картину.
  const CLARITY_STEPS = ["прозрачная", "средняя", "мутная"];
  function clarityAfterRain(base, ctx) {
    if (!base || CLARITY_STEPS.indexOf(base) < 0) return { clarity: base || "", shift: 0, changed: false };
    const r24 = Number(ctx && ctx.rain24) || 0;
    const r48 = Number(ctx && ctx.rain48) || 0;
    const flowing = !!(ctx && ctx.flowing);
    const heavy = flowing ? r24 >= 25 || r48 >= 40 : r24 >= 15 || r48 >= 25;
    const moderate = flowing ? r24 >= 12 || r48 >= 20 : r24 >= 6 || r48 >= 10;
    if (!moderate && !heavy) return { clarity: base, shift: 0, changed: false };
    const idx = CLARITY_STEPS.indexOf(base);
    let shift = 0;
    if (heavy) shift = idx === 0 ? 2 : idx === 1 ? 1 : 0;
    else if (base === "прозрачная") shift = 1;
    const next = CLARITY_STEPS[Math.min(2, idx + shift)];
    return { clarity: next, shift: next !== base ? shift : 0, changed: next !== base };
  }

  function isRegulated(water) {
    if (!water) return false;
    return water.regulated != null ? !!water.regulated : water.type === "водохранилище";
  }

  function dayNumber(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
    if (!m) return null;
    return Math.round(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
  }

  const LEVEL_RANK = { "низкий": 0, "обычный": 1, "высокий": 2 };

  function normalizeLevelHistory(list) {
    const map = {};
    (Array.isArray(list) ? list : []).forEach((item) => {
      if (!item || typeof item !== "object") return;
      const date = String(item.date || "").slice(0, 10);
      const level = String(item.level || "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      if (LEVEL_RANK[level] == null && level !== "прибывает" && level !== "падает") return;
      map[date] = { date: date, level: level };
    });
    return Object.keys(map).sort().map((d) => map[d]);
  }

  // Текущий уровень из профиля, а направление (прибывает/падает) по двум
  // последним наблюдениям с разными датами: в пределах 14 дней для обычных
  // водоёмов и 7 дней для регулируемых. Один замер ничего не меняет.
  function effectiveLevel(c) {
    const hist = normalizeLevelHistory(c.levelHistory);
    let level = c.level || "";
    let date = /^\d{4}-\d{2}-\d{2}$/.test(String(c.levelDate || "")) ? c.levelDate : "";
    const raw = level;
    let prev = "";
    let prevDate = "";
    let derived = false;
    if (level && LEVEL_RANK[level] != null && date) {
      for (let i = hist.length - 1; i >= 0; i--) {
        if (hist[i].date < date) {
          prev = hist[i].level;
          prevDate = hist[i].date;
          break;
        }
      }
      if (LEVEL_RANK[prev] != null) {
        const gap = dayNumber(date) - dayNumber(prevDate);
        const limit = c.regulated ? 7 : 14;
        if (gap >= 0 && gap <= limit) {
          if (LEVEL_RANK[level] > LEVEL_RANK[prev]) {
            level = "прибывает";
            derived = true;
          } else if (LEVEL_RANK[level] < LEVEL_RANK[prev]) {
            level = "падает";
            derived = true;
          }
        }
      }
    }
    return {
      level: level,
      raw: raw,
      date: date,
      prev: prev,
      prevDate: prevDate,
      derived: derived,
      historyCount: hist.length
    };
  }

  // Уровень воды: базовое состояние, поправка на дожди и ветер в берег,
  // плюс старение наблюдения (у регулируемых водоёмов быстрее).
  function levelInfo(ctx) {
    const c = ctx || {};
    const eff = effectiveLevel(c);
    const level = eff.level || "";
    const regulated = !!c.regulated;
    const r24 = Number(c.rain24) || 0;
    const r48 = Number(c.rain48) || 0;
    const wet = r24 >= 10 || r48 >= 18;
    let windSetup = false;
    if (c.bank && BANK_DEG[c.bank] != null && c.windDir != null && c.wind != null && !isNaN(c.windDir) && !isNaN(c.wind)) {
      const toShore = (BANK_DEG[c.bank] + 180) % 360;
      if (angleDiff(c.windDir, toShore) <= 67.5 && Number(c.wind) >= 4) windSetup = true;
    }
    if (!level) {
      return {
        factor: 1, hasLevel: false, wet: wet, windSetup: windSetup, windBoost: false,
        ageDays: null, freshness: 1, regulated: regulated, aged: false, stale: false,
        rainRise: false, rainHigh: false,
        level: "", levelRaw: eff.raw, levelDate: eff.date, levelPrev: eff.prev, levelPrevDate: eff.prevDate,
        levelFromHistory: eff.derived, levelHistoryCount: eff.historyCount
      };
    }
    let f = LEVEL_PREF[level] != null ? LEVEL_PREF[level] : 1;
    const k = regulated ? 1.35 : 1;
    let rainRise = false;
    let rainHigh = false;
    if (wet) {
      if (level === "низкий" || level === "падает") {
        f += (level === "падает" ? 0.05 : 0.035) * k;
        rainRise = true;
      } else if (level === "высокий" || level === "прибывает") {
        f -= (level === "высокий" ? 0.015 : 0.01) * k;
        rainHigh = true;
      }
    }
    let windBoost = false;
    if (windSetup) {
      if (level === "низкий" || level === "падает") {
        f += 0.012 * k;
        windBoost = true;
      } else if (level === "высокий") {
        f -= 0.01 * k;
      }
    }
    let ageDays = null;
    let freshness = 1;
    const dNow = dayNumber(c.date);
    const dObs = dayNumber(eff.date);
    if (dNow != null && dObs != null) {
      ageDays = Math.max(0, dNow - dObs);
      const most = regulated ? 3 : 2;
      const limit = regulated ? 7 : 12;
      if (ageDays <= most) freshness = 1;
      else if (ageDays >= limit) freshness = 0;
      else freshness = 1 - (ageDays - most) / (limit - most);
    }
    const aged = ageDays != null && freshness < 1;
    f = 1 + (f - 1) * freshness;
    return {
      factor: clamp(f, 0.9, 1.08),
      hasLevel: true,
      wet: wet,
      windSetup: windSetup,
      windBoost: windBoost,
      rainRise: rainRise,
      rainHigh: rainHigh,
      ageDays: ageDays,
      freshness: freshness,
      regulated: regulated,
      aged: aged,
      stale: ageDays != null && freshness === 0,
      level: level,
      levelRaw: eff.raw,
      levelDate: eff.date,
      levelPrev: eff.prev,
      levelPrevDate: eff.prevDate,
      levelFromHistory: eff.derived,
      levelHistoryCount: eff.historyCount
    };
  }

  function clarityFactor(clarity, id, group) {
    if (!clarity) return 1;
    const pref = CLARITY_SPECIES[id] || CLARITY_PREF[group] || CLARITY_PREF.other;
    return pref[clarity] != null ? pref[clarity] : 1;
  }

  // Растительность важнее в тёплой воде: зимой трава почти не влияет.
  function vegetationFactor(veg, ctx, group) {
    if (!veg) return 1;
    const pref = VEG_PREF[group] || VEG_PREF.other;
    const f = pref[veg] != null ? pref[veg] : 1;
    const w = ctx.water >= 14 ? 1 : ctx.water >= 8 ? 0.65 : ctx.water >= 4 ? 0.35 : 0.2;
    return 1 + (f - 1) * w;
  }

  function bottomFactor(bottom, id, group) {
    if (!bottom) return 1;
    const pref = BOTTOM_SPECIES[id] || BOTTOM_PREF[group] || BOTTOM_PREF.other;
    return pref[bottom] != null ? pref[bottom] : 1;
  }

  // Глубина в точке ловли: оптимум вида даёт +2%, заметное отклонение — до −12%.
  function depthSpotFactor(spot, range) {
    const d = Number(spot);
    if (spot == null || spot === "" || isNaN(d) || d <= 0) return 1;
    let dev = 0;
    if (d < range[0]) dev = Math.log(range[0] / Math.max(0.2, d)) / Math.LN2;
    else if (d > range[1]) dev = Math.log(d / range[1]) / Math.LN2;
    if (dev <= 0) return 1.02;
    return Math.max(0.88, 1 - 0.055 * dev);
  }

  // Инвазивные и неприхотливые виды слабее реагируют на погоду (weatherDamp < 1):
  // множитель фактора притягивается к 1, не меняя знак поправки.
  function weatherDamped(f, damp) {
    if (damp == null || isNaN(damp) || damp >= 1) return f;
    return 1 + (f - 1) * clamp(Number(damp), 0, 1);
  }

  function scoreSpecies(id, ctx) {
    const m = model(id);
    const fish = FISH_BY_ID[id];
    const group = fish ? fish.group : "other";
    const seasonal = m.months[ctx.month] / m.maxMonth;
    const temp = tempFactor(ctx.water, m.temp, ctx);
    const template = window.TIME_PROFILES[m.time] || window.TIME_PROFILES.dawnDusk;
    const profile = profileAt(template, ctx.hour, ctx.sunrise, ctx.sunset);
    const time = profile / m.maxTime;
    const damp = m.weatherDamp != null ? m.weatherDamp : 1;
    const pressure = weatherDamped(pressureFactor(ctx.pressureTrend, ctx.pressureDay, ctx.pressure, m.pressureOpt, m.pressure, ctx), damp);
    const wind = weatherDamped(windFactor(ctx.wind, ctx.windDir, ctx.month, ctx), damp);
    const cloud = weatherDamped(cloudFactor(ctx.cloud), damp);
    const rain = weatherDamped(rainFactor(ctx.precip, ctx.code), damp);
    const type = typeFactor(id, ctx.waterType);
    const ice = iceFactor(ctx.water, m.ice, ctx.ice);
    const moon = solunarFactor(ctx);
    const airDrop = weatherDamped(airDropFactor(ctx.airDelta), damp);
    const clarityBase = clarityFactor(ctx.clarity, id, group);
    const rainClarityShift = clarityAfterRain(ctx.clarity, ctx);
    const clarityAfter = clarityFactor(rainClarityShift.clarity, id, group);
    const rainClarity = clarityAfter / clarityBase;
    const clarity = clarityBase;
    const vegetation = vegetationFactor(ctx.vegetation, ctx, group);
    const bottom = bottomFactor(ctx.bottom, id, group);
    const lvl = levelInfo(ctx);
    const level = lvl.factor;
    const spot = depthSpotFactor(ctx.spotDepth, m.depthOpt || DEPTH_GROUP[group] || DEPTH_GROUP.other);
    const gust = weatherDamped(gustFactor(ctx.gust, ctx.wind), damp);
    const rainPast = weatherDamped(rainPastFactor(ctx.rain24, ctx), damp);
    const front = weatherDamped(frontFactor(ctx, group), damp);
    const shore = weatherDamped(bankFactor(ctx.windDir, ctx.bank, ctx.wind, ctx.month, ctx), damp);
    const visibility = weatherDamped(visibilityFactor(ctx.visibility), damp);
    const storm = weatherDamped(stormFactor(ctx.stormProb, ctx.code), damp);
    const snow = weatherDamped(snowFactor(ctx.snowDepth, ctx), damp);
    const raw = seasonal * temp * time * pressure * wind * cloud * rain * type * ice * moon * airDrop * clarity * rainClarity * vegetation * bottom * level * spot * gust * rainPast * front * shore * visibility * storm * snow;
    const score = Math.round(100 * Math.pow(clamp(raw, 0, 1), 0.72));
    return {
      id: id,
      score: score,
      factors: {
        seasonal: seasonal, temp: temp, time: time, pressure: pressure, wind: wind, cloud: cloud,
        rain: rain, type: type, ice: ice, moon: moon, airDrop: airDrop,
        clarity: clarity, rainClarity: rainClarity, vegetation: vegetation, bottom: bottom, level: level, spotDepth: spot, gust: gust,
        rainPast: rainPast, front: front, shore: shore, visibility: visibility, storm: storm, snow: snow
      }
    };
  }

  function avg(arr) {
    if (!arr.length) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  }

  function speciesForWater(water) {
    const ids = (water.fish || []).filter((id) => FISH_BY_ID[id]);
    if (ids.length) return ids;
    if (water.type === "река" || water.type === "малая река" || water.type === "канал") {
      return ["plotva", "okun", "golavl", "yaz", "schuka"];
    }
    return ["plotva", "okun", "karas-serebristy", "lesh", "schuka"];
  }

  function contextFor(hourRow, water, ws) {
    const dayInfo = ws && ws.days ? ws.days[hourRow.date] : null;
    const waterTemp = ws && ws.byTime && ws.byTime[hourRow.time] != null ? ws.byTime[hourRow.time] : hourRow.water;
    const moonWindow = K.moon && K.moon.windowAt && water && water.lat != null && water.lon != null
      ? K.moon.windowAt(hourRow.date, water.lat, water.lon, hourRow.hour)
      : null;
    return {
      hour: hourRow.hour,
      month: Number(hourRow.date.slice(5, 7)) - 1,
      water: waterTemp,
      ice: !!(dayInfo && dayInfo.ice),
      sunrise: dayInfo ? dayInfo.sunrise : 6.0,
      sunset: dayInfo ? dayInfo.sunset : 19.5,
      airDelta: dayInfo && dayInfo.airDelta != null ? dayInfo.airDelta : 0,
      // Давление на уровне водоёма, мм рт. ст.
      pressure: toMmHg(hourRow.pressure),
      pressureTrend: hourRow.pressureTrend || 0,
      pressureDay: hourRow.pressureDay || 0,
      pressureAccel: hourRow.pressureAccel != null ? hourRow.pressureAccel : 0,
      pressureNext3: hourRow.pressureNext3 != null ? hourRow.pressureNext3 : null,
      rain24: hourRow.rain24 != null ? hourRow.rain24 : 0,
      rain48: hourRow.rain48 != null ? hourRow.rain48 : 0,
      rainNext3: hourRow.rainNext3 != null ? hourRow.rainNext3 : null,
      bank: water.bank || "",
      wind: hourRow.wind,
      windDir: hourRow.windDir,
      cloud: hourRow.cloud,
      precip: hourRow.precip,
      code: hourRow.code,
      gust: hourRow.gust,
      humidity: hourRow.humidity,
      air: hourRow.air,
      visibility: hourRow.visibility != null ? hourRow.visibility : null,
      stormProb: hourRow.stormProb != null ? hourRow.stormProb : null,
      snowDepth: hourRow.snowDepth != null ? hourRow.snowDepth : null,
      date: hourRow.date,
      waterType: water.type,
      clarity: water.clarity || "",
      vegetation: water.vegetation || "",
      bottom: water.bottom || "",
      level: water.level || "",
      levelDate: water.levelDate || "",
      levelHistory: Array.isArray(water.levelHistory) ? water.levelHistory : [],
      regulated: isRegulated(water),
      spotDepth: water.spotDepth != null && water.spotDepth !== "" && !isNaN(Number(water.spotDepth)) ? Number(water.spotDepth) : null,
      flowing: !!(K.water && K.water.params ? K.water.params(water).flowing : false),
      moon: K.moon ? K.moon.phase(hourRow.date) : null,
      moonWindow: moonWindow
    };
  }

  function evaluateSpeciesHour(hourRow, water, fishId, ws) {
    const ctx = contextFor(hourRow, water, ws);
    const s = scoreSpecies(fishId, ctx);
    return { hour: hourRow.hour, time: hourRow.time, score: s.score, species: [s], ctx: ctx, row: hourRow, fishId: fishId };
  }

  function evaluateHour(hourRow, water, ws) {
    const ctx = contextFor(hourRow, water, ws);
    const scores = speciesForWater(water)
      .map((id) => scoreSpecies(id, ctx))
      .sort((a, b) => b.score - a.score);
    const top = scores[0] ? scores[0].score : 0;
    // Балл водоёма не зависит от длины списка видов: берём только четыре
    // лучших места (62% — лучший вид, 38% — среднее по трём следующим),
    // а недостающие места заполняем лучшим баллом.
    const next = scores.slice(1, 4).map((s) => s.score);
    while (next.length < 3) next.push(top);
    const waterScore = Math.round(0.62 * top + 0.38 * avg(next));
    return { hour: hourRow.hour, time: hourRow.time, score: clamp(waterScore, 0, 100), species: scores, ctx: ctx, row: hourRow };
  }

  function findWindows(rows) {
    if (!rows.length) return [];
    const max = Math.max.apply(null, rows.map((r) => r.score));
    const threshold = Math.max(45, Math.round(max * 0.82));
    const runs = [];
    let run = null;
    rows.forEach((r) => {
      if (r.score >= threshold) {
        if (!run) run = { start: r.hour, end: r.hour, scores: [r.score] };
        else if (r.hour === run.end + 1) {
          run.end = r.hour;
          run.scores.push(r.score);
        } else {
          // Пропуск часа в данных разрывает окно, а не склеивает его.
          runs.push(run);
          run = { start: r.hour, end: r.hour, scores: [r.score] };
        }
      } else if (run) {
        runs.push(run);
        run = null;
      }
    });
    if (run) runs.push(run);

    let windows = runs
      .filter((r) => r.end > r.start)
      .map((r) => ({
        startHour: r.start,
        endHour: r.end + 1,
        score: Math.round(avg(r.scores))
      }))
      .sort((a, b) => b.score - a.score);

    if (!windows.length) {
      const sorted = rows.slice().sort((a, b) => b.score - a.score);
      const best = sorted[0];
      const near = rows.filter((r) => Math.abs(r.hour - best.hour) <= 1);
      windows = [{
        startHour: Math.min.apply(null, near.map((r) => r.hour)),
        endHour: Math.max.apply(null, near.map((r) => r.hour)) + 1,
        score: Math.round(avg(near.map((r) => r.score)))
      }];
    }
    return windows.slice(0, 3);
  }

  function waterSeries(wx, water) {
    if (K.water && K.water.series) return K.water.series(wx, water);
    return null;
  }

  // Уверенность прогноза: разброс моделей погоды, осадки, горизонт и полнота профиля.
  const CONF_FIELDS = ["depth", "avgDepth", "spotDepth", "flow", "clarity", "vegetation", "bottom", "level"];
  function confidenceFor(day, water) {
    const d = day || {};
    let filled = 0;
    CONF_FIELDS.forEach((k) => {
      if (water && water[k] !== undefined && water[k] !== null && water[k] !== "") filled++;
    });
    const models = d.modelCount != null && !isNaN(d.modelCount) ? Number(d.modelCount) : null;
    let score = 100;
    // Если разброса нет, уверенность не может быть максимальной:
    // у одной модели оценить согласие нечем, при нескольких — не хватает данных.
    if (d.spreadPress != null) score -= Math.min(35, d.spreadPress * 12);
    else score -= models != null && models >= 2 ? 10 : 12;
    if (models != null && models < 2) score -= 6;
    if (d.spreadPrecip != null) score -= Math.min(20, d.spreadPrecip * 2);
    else if (models != null && models < 2) score -= 6;
    // Разброс температуры и ветра между моделями: слабее давления, но честнее
    // показывает, насколько модели расходятся в ощущениях у воды.
    const spreadTemp = d.spreadTemp != null && !isNaN(d.spreadTemp) ? Number(d.spreadTemp) : null;
    const spreadWind = d.spreadWind != null && !isNaN(d.spreadWind) ? Number(d.spreadWind) : null;
    if (spreadTemp != null) score -= Math.min(10, spreadTemp * 2.5);
    else score -= models != null && models >= 2 ? 3 : 4;
    if (spreadWind != null) score -= Math.min(8, spreadWind * 2);
    else score -= models != null && models >= 2 ? 2 : 3;
    // Чем дальше день, тем меньше уверенность.
    const horizon = d.horizonDays != null && !isNaN(d.horizonDays) ? Math.max(0, Number(d.horizonDays)) : 0;
    score -= Math.min(15, horizon * 2.5);
    score -= (CONF_FIELDS.length - filled) * 3;
    score = clamp(Math.round(score), 20, 98);
    if (models != null && models < 2) score = Math.min(score, 74);
    const level = score >= 75 ? "high" : score >= 50 ? "medium" : "low";
    const label = level === "high" ? "Высокая" : level === "medium" ? "Средняя" : "Низкая";
    return {
      score: score,
      level: level,
      label: label,
      spreadPress: d.spreadPress != null ? d.spreadPress : null,
      spreadPrecip: d.spreadPrecip != null ? d.spreadPrecip : null,
      spreadTemp: spreadTemp,
      spreadWind: spreadWind,
      models: models,
      horizonDays: horizon,
      filled: filled,
      total: CONF_FIELDS.length
    };
  }

  function dayReport(wx, water, date, opts) {
    // opts: { ws, fishId }; для совместимости можно передать сразу ws.
    const o = opts && opts.byTime ? { ws: opts } : (opts || {});
    const series = o.ws || waterSeries(wx, water);
    let fishId = null;
    if (o.fishId) {
      if (FISH_BY_ID[o.fishId]) fishId = o.fishId;
      else if (typeof console !== "undefined") console.warn("Неизвестный вид в прогнозе:", o.fishId);
    }
    const rows = wx.hours
      .filter((h) => h.date === date)
      .map((h) => (fishId ? evaluateSpeciesHour(h, water, fishId, series) : evaluateHour(h, water, series)));
    if (!rows.length) return null;
    const scores = rows.map((r) => r.score);
    const max = Math.max.apply(null, scores);
    const top3 = scores.slice().sort((a, b) => b - a).slice(0, 3);
    const rawScore = clamp(Math.round(0.7 * max + 0.3 * avg(top3)), 0, 100);
    // Личная поправка по прошлым оценкам: без вида — по водоёму целиком,
    // с видом — по оценкам этого вида. Меняет итоговый балл дня,
    // но не почасовой график и не баллы отдельных видов.
    let dayScore = rawScore;
    if (K.calibration && K.calibration.adjust) dayScore = K.calibration.adjust(dayScore, water.id, fishId);
    dayScore = clamp(dayScore, 0, 100);

    const bySpecies = {};
    rows.forEach((r) => {
      r.species.forEach((s) => {
        if (!bySpecies[s.id] || s.score > bySpecies[s.id].score) {
          bySpecies[s.id] = { id: s.id, score: s.score, hour: r.hour };
        }
      });
    });
    const species = Object.keys(bySpecies).map((id) => bySpecies[id]).sort((a, b) => b.score - a.score);
    const rawDay = (wx.days || []).filter((d) => d.date === date)[0] || {};
    const dNow = dayNumber(date);
    const dToday = dayNumber(todayStr());
    const day = Object.assign({}, rawDay, {
      modelCount: wx.models != null ? wx.models : rawDay.modelCount,
      horizonDays: dNow != null && dToday != null ? Math.max(0, dNow - dToday) : 0
    });
    const moonDay = K.moon && K.moon.day && water && water.lat != null && water.lon != null
      ? K.moon.day(date, water.lat, water.lon)
      : null;
    return {
      date: date,
      rows: rows,
      score: dayScore,
      rawScore: rawScore,
      calBias: dayScore - rawScore,
      windows: findWindows(rows),
      species: species,
      day: day,
      moonDay: moonDay,
      confidence: confidenceFor(day, water),
      water: water,
      fishId: fishId
    };
  }

  // Названия факторов для пояснения «почему один день лучше другого».
  const FACTOR_LABEL = {
    seasonal: "сезон",
    temp: "температура воды",
    time: "время суток",
    pressure: "давление",
    wind: "ветер",
    cloud: "облачность",
    rain: "осадки",
    type: "тип водоёма",
    ice: "лёд",
    moon: "луна",
    airDrop: "смена погоды",
    clarity: "прозрачность",
    rainClarity: "прозрачность после дождя",
    vegetation: "растительность",
    bottom: "дно",
    level: "уровень воды",
    spotDepth: "глубина точки",
    gust: "порывы ветра",
    rainPast: "прошлые осадки",
    front: "фронт",
    shore: "ветер у берега",
    visibility: "видимость",
    storm: "гроза",
    snow: "снег на льду"
  };

  function topSpeciesOf(report) {
    const list = (report && report.species) || [];
    return list.length ? list[0].id : null;
  }

  function speciesAt(report, fishId, hour) {
    const rows = (report && report.rows) || [];
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].hour !== hour) continue;
      const list = rows[i].species || [];
      for (let j = 0; j < list.length; j++) {
        if (list[j].id === fishId) return list[j];
      }
    }
    return null;
  }

  // Время суток и Луна — это «когда» внутри дня, а не причина разницы дней,
  // поэтому в объяснение разницы баллов они не попадают.
  const COMPARE_SKIP = { time: true, moon: true };

  // Сравнение двух дней (отчётов dayReport): разница баллов и главные факторы.
  // Факторы сравниваются для одного и того же вида и часа, чтобы разница
  // лучшего часа или лучшего вида не выдавалась за разницу условий.
  function compareDays(a, b) {
    if (!a || !b) return null;
    const delta = Math.round((Number(b.score) || 0) - (Number(a.score) || 0));
    const fishId = a.fishId || b.fishId || topSpeciesOf(a) || topSpeciesOf(b);
    let bestHour = null;
    let bestSum = -1;
    if (fishId) {
      ((a.rows) || []).forEach((r) => {
        const sa = speciesAt(a, fishId, r.hour);
        const sb = speciesAt(b, fishId, r.hour);
        if (!sa || !sb) return;
        const sum = sa.score + sb.score;
        if (sum > bestSum) {
          bestSum = sum;
          bestHour = r.hour;
        }
      });
    }
    const sa = fishId && bestHour != null ? speciesAt(a, fishId, bestHour) : null;
    const sb = fishId && bestHour != null ? speciesAt(b, fishId, bestHour) : null;
    const items = [];
    if (sa && sb && sa.factors && sb.factors) {
      Object.keys(FACTOR_LABEL).forEach((key) => {
        if (COMPARE_SKIP[key]) return;
        const va = Number(sa.factors[key]);
        const vb = Number(sb.factors[key]);
        if (!isFinite(va) || !isFinite(vb) || va <= 0 || vb <= 0) return;
        const ratio = vb / va;
        if (Math.abs(ratio - 1) < 0.008) return;
        items.push({ key: key, label: FACTOR_LABEL[key], ratio: ratio, log: Math.log(ratio) });
      });
    }
    items.sort((x, y) => Math.abs(y.log) - Math.abs(x.log));
    let reasons = [];
    if (delta > 1) reasons = items.filter((it) => it.ratio > 1).slice(0, 2);
    else if (delta < -1) reasons = items.filter((it) => it.ratio < 1).slice(0, 2);
    return {
      delta: delta,
      same: Math.abs(delta) <= 1,
      better: delta > 1,
      worse: delta < -1,
      speciesId: fishId || null,
      hour: bestHour,
      reasons: reasons.map((it) => it.label),
      items: items
    };
  }

  function pluralRu(n, one, few, many) {
    const num = Math.abs(Number(n) || 0) % 100;
    const last = num % 10;
    if (num > 10 && num < 20) return many;
    if (last === 1) return one;
    if (last >= 2 && last <= 4) return few;
    return many;
  }

  // Короткая фраза для сравнения дней: labelA/labelB — «сегодня»/«завтра» и т. п.
  function comparePhrase(a, b, labelA, labelB) {
    const c = compareDays(a, b);
    if (!c) return "";
    if (c.same) return labelB + " примерно как " + labelA + ".";
    const n = Math.abs(c.delta);
    const balls = n + " " + pluralRu(n, "балл", "балла", "баллов");
    const cause = c.reasons.length ? " — главное: " + c.reasons.join(" и ") : "";
    return c.better
      ? labelB + " лучше, чем " + labelA + ", на " + balls + cause + "."
      : labelB + " хуже, чем " + labelA + ", на " + balls + cause + ".";
  }

  // Календарь «что ловить в этом месяце»: виды с наибольшей относительной активностью.
  function monthTop(month, limit) {
    const m = month == null || month < 0 || month > 11 ? new Date().getMonth() : month;
    const list = (window.FISH || [])
      .map((f) => {
        const prof = model(f.id);
        const rel = prof.months[m] / prof.maxMonth;
        return { id: f.id, name: f.name, group: f.group, rel: rel };
      })
      .sort((a, b) => b.rel - a.rel || a.name.localeCompare(b.name, "ru"));
    const active = list.filter((x) => x.rel >= 0.8);
    const top = (active.length >= 5 ? active : list.slice(0, 8)).slice(0, limit || 10);
    return { month: m, list: top, activeCount: active.length };
  }

  function todayStr() {
    try {
      return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Minsk" });
    } catch (e) {
      const d = new Date();
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }
  }

  function currentHour() {
    try {
      return Number(new Date().toLocaleString("ru-RU", { timeZone: "Europe/Minsk", hour: "2-digit", hour12: false }).slice(0, 2));
    } catch (e) {
      return new Date().getHours();
    }
  }

  function weekReport(wx, water, fishId, ws) {
    const today = todayStr();
    const series = ws || waterSeries(wx, water);
    const dates = (wx.days || []).map((d) => d.date).filter((d) => d >= today).slice(0, 7);
    return dates.map((d) => dayReport(wx, water, d, { ws: series, fishId: fishId })).filter(Boolean);
  }

  function tip(id, ctx) {
    const m = model(id);
    const cold = ctx.water < 9;
    const baits = (cold ? m.baitsCold : m.baitsWarm) || m.baitsWarm || [];
    const fish = FISH_BY_ID[id];
    const group = fish ? fish.group : "other";
    return {
      method: methodByGroup[group] || methodByGroup.other,
      baits: baits,
      depth: m.depth,
      winter: ctx.water <= 4.5 ? m.winterMethods || [] : []
    };
  }

  function scoreLabel(score) {
    if (score >= 80) return { text: "Отличный клёв", cls: "great" };
    if (score >= 65) return { text: "Хороший клёв", cls: "good" };
    if (score >= 50) return { text: "Средний клёв", cls: "mid" };
    if (score >= 30) return { text: "Слабый клёв", cls: "low" };
    return { text: "Плохой клёв", cls: "bad" };
  }

  function formatHour(h) {
    return String(h).padStart(2, "0") + ":00";
  }

  function formatWindow(w) {
    const end = w.endHour >= 24 ? "24:00" : formatHour(w.endHour);
    return formatHour(w.startHour) + "–" + end;
  }

  function dateLabel(date) {
    const d = new Date(date + "T12:00:00");
    const today = todayStr();
    if (date === today) return "Сегодня";
    const t = new Date(today + "T12:00:00");
    t.setDate(t.getDate() + 1);
    if (date === t.toISOString().slice(0, 10)) return "Завтра";
    return WEEKDAYS[d.getDay()] + ", " + d.getDate() + " " + MONTHS_SHORT[d.getMonth()];
  }

  K.forecast = {
    MONTHS: MONTHS,
    MONTHS_PREP: MONTHS_PREP,
    MONTHS_SHORT: MONTHS_SHORT,
    WEEKDAYS: WEEKDAYS,
    WEEKDAYS_FULL: WEEKDAYS_FULL,
    FISH_BY_ID: FISH_BY_ID,
    model: model,
    scoreSpecies: scoreSpecies,
    evaluateHour: evaluateHour,
    evaluateSpeciesHour: evaluateSpeciesHour,
    contextFor: contextFor,
    levelInfo: levelInfo,
    isRegulated: isRegulated,
    clarityAfterRain: clarityAfterRain,
    dayReport: dayReport,
    weekReport: weekReport,
    waterSeries: waterSeries,
    speciesForWater: speciesForWater,
    compareDays: compareDays,
    comparePhrase: comparePhrase,
    monthTop: monthTop,
    tip: tip,
    scoreLabel: scoreLabel,
    formatHour: formatHour,
    formatWindow: formatWindow,
    dateLabel: dateLabel,
    todayStr: todayStr,
    currentHour: currentHour
  };
})();
