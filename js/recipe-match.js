// Подбор рецептов прикормки, наживки и добавок под водоём, вид и погоду.
// Оценка 0–100% показывает соответствие рецепта условиям и не влияет на балл прогноза клёва.
(function () {
  const K = (window.Klev = window.Klev || {});

  const SEASON_LABEL = { spring: "Весна", summer: "Лето", autumn: "Осень", winter: "Зима" };
  const CONDITION_LABEL = {
    overcast: "облачность",
    rain: "дождь",
    hot: "тёплая вода",
    calm: "штиль",
    wind: "ветер",
    afterRain: "свежая вода после дождя",
    turbid: "мутноватая вода",
    grass: "растительность",
    night: "ночь"
  };
  const PORTION_LABEL = { little: "небольшая", medium: "средняя", generous: "щедряя" };
  const CONFIDENCE_HINT = { practice: "устойчивая практика", medium: "рабочий опыт", folklore: "народная примета" };
  // Ниже этой оценки рецепт считается слабо подходящим, и показывается запасной вариант.
  const SUITABLE_MIN = 40;
  // Для этих хищников целенаправленная прикормка не нужна: важнее наживка и точка.
  const PREDATORS = { "schuka": true, "sudak": true, "zhereh": true };
  const PREDATOR_NOTE =
    "Целенаправленная прикормка не нужна: работайте с подходящей наживкой и точно выбранной точкой — бровкой, коряжником, ямой или границей струи. Для щуки и судака основной вариант — живец.";

  // Стартовый закорм шарами в зависимости от условий и порции рецепта.
  const START_BALLS = {
    flow: { little: "1–2", medium: "2–3", generous: "4" },
    warm: { little: "2–3", medium: "3–4", generous: "4" },
    cold: { little: "1", medium: "1–2", generous: "2" },
    normal: { little: "1–2", medium: "2–3", generous: "3–4" }
  };

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function fmtTemp(v) {
    const n = Math.round(Number(v) * 10) / 10;
    return isFinite(n) ? String(n).replace(".", ",") : "";
  }

  function seasonOf(month) {
    if (month >= 2 && month <= 4) return "spring";
    if (month >= 5 && month <= 7) return "summer";
    if (month >= 8 && month <= 10) return "autumn";
    return "winter";
  }

  function fishInfo(id) {
    const F = K.forecast;
    return id && F && F.FISH_BY_ID && F.FISH_BY_ID[id] ? F.FISH_BY_ID[id] : null;
  }

  function fishName(id) {
    const f = fishInfo(id);
    return f ? f.name : id || "рыба";
  }

  function allRecipes() {
    return Array.isArray(window.RECIPES) ? window.RECIPES : [];
  }

  // Признаки условий часа ловли: сезон, температура воды, течение, лёд, активные условия рецептов.
  function envFor(ctx, water, date, fishId, hour) {
    ctx = ctx || {};
    water = water || {};
    const d = date || ctx.date || "";
    const month = d.length >= 7 ? Number(d.slice(5, 7)) - 1 : ctx.month != null ? Number(ctx.month) : new Date().getMonth();
    const waterTemp = ctx.water != null && !isNaN(ctx.water) ? Number(ctx.water) : null;
    const air = ctx.air != null && !isNaN(ctx.air) ? Number(ctx.air) : null;
    const cloud = ctx.cloud != null && !isNaN(ctx.cloud) ? Number(ctx.cloud) : null;
    const wind = ctx.wind != null && !isNaN(ctx.wind) ? Number(ctx.wind) : null;
    const precip = ctx.precip != null && !isNaN(ctx.precip) ? Number(ctx.precip) : 0;
    const rain24 = Number(ctx.rain24) || 0;
    const rain48 = Number(ctx.rain48) || 0;
    const flowing = !!ctx.flowing;
    const ice = !!ctx.ice;
    const h = hour != null && !isNaN(hour) ? Number(hour) : ctx.hour != null && !isNaN(ctx.hour) ? Number(ctx.hour) : 12;
    const sunrise = ctx.sunrise != null && !isNaN(ctx.sunrise) ? Number(ctx.sunrise) : 6;
    const sunset = ctx.sunset != null && !isNaN(ctx.sunset) ? Number(ctx.sunset) : 19.5;
    const waterType = ctx.waterType || water.type || "";
    const veg = ctx.vegetation || water.vegetation || "";
    const baseClarity = ctx.clarity || water.clarity || "";
    let clarity = baseClarity;
    if (baseClarity && K.forecast && K.forecast.clarityAfterRain) {
      const after = K.forecast.clarityAfterRain(baseClarity, ctx);
      if (after && after.clarity) clarity = after.clarity;
    }
    const conditions = [];
    const add = function (id) {
      if (conditions.indexOf(id) < 0) conditions.push(id);
    };
    if (cloud != null && cloud >= 55) add("overcast");
    if (precip >= 0.2) add("rain");
    if ((waterTemp != null && waterTemp >= 20.5) || (air != null && air >= 24)) add("hot");
    if (wind != null && wind < 3) add("calm");
    if (wind != null && wind >= 4.5) add("wind");
    if (rain24 >= 3 || rain48 >= 6) add("afterRain");
    if (clarity === "мутная" || (baseClarity === "средняя" && (rain24 >= 8 || rain48 >= 15))) add("turbid");
    if (veg && veg !== "нет") add("grass");
    if (h < sunrise - 0.5 || h >= sunset + 1) add("night");
    return {
      fishId: fishId || null,
      month: month,
      season: seasonOf(month),
      hour: h,
      waterTemp: waterTemp,
      air: air,
      cloud: cloud,
      wind: wind,
      precip: precip,
      rain24: rain24,
      rain48: rain48,
      flowing: flowing,
      ice: ice,
      waterType: waterType,
      clarity: clarity,
      vegetation: veg,
      conditions: conditions
    };
  }

  // Прозрачная оценка соответствия рецепта условиям (0–100) с пояснениями.
  function scoreRecipe(r, env) {
    const out = { score: 0, reasons: [], hits: [], positives: [] };
    if (!r || !env) return out;
    const fid = env.fishId;
    const species = r.species || [];
    if (!fid || species.indexOf(fid) < 0) return out;
    let score = 20;
    const positives = [];

    // Нацеленность рецепта: первым в списке видов указан его основной вид.
    if (species[0] === fid) {
      score += 8;
      positives.push({ w: 3, text: "рецепт нацелен на вид «" + fishName(fid) + "»" });
    }

    // Сезон
    if ((r.seasons || []).indexOf(env.season) >= 0) {
      score += 15;
      positives.push({ w: 1, text: "сезон: " + String(SEASON_LABEL[env.season] || env.season).toLowerCase() });
    } else {
      score -= 12;
    }

    // Рабочий диапазон температуры воды
    const tr = r.tempRange;
    if (!Array.isArray(tr) || tr.length < 2) {
      score += 9;
    } else {
      const lo = Number(tr[0]);
      const hi = Number(tr[1]);
      if (env.waterTemp == null) {
        score += 9;
      } else if (env.waterTemp >= lo && env.waterTemp <= hi) {
        score += 18;
        positives.push({
          w: 4,
          text: "температура воды " + fmtTemp(env.waterTemp) + " °C в диапазоне " + fmtTemp(lo) + "–" + fmtTemp(hi) + " °C"
        });
      } else {
        const d = env.waterTemp < lo ? lo - env.waterTemp : env.waterTemp - hi;
        score += Math.max(-18, 18 - d * 9);
      }
    }

    // Тип водоёма
    const wts = r.waterTypes || [];
    if (!wts.length || wts.indexOf(env.waterType) >= 0) {
      score += 12;
      if (env.waterType && wts.length && wts.length < 6) {
        positives.push({ w: 2, text: "тип водоёма — " + env.waterType });
      }
    } else {
      score -= 10;
    }

    // Течение или стоячая вода
    if (r.flowing === true || r.flowing === false) {
      if (!!r.flowing === !!env.flowing) {
        score += 8;
        positives.push({ w: 3, text: env.flowing ? "рассчитан на течение" : "для стоячей воды" });
      } else {
        score -= 12;
      }
    } else {
      score += 4;
    }

    // Условия погоды и водоёма
    const hits = (r.conditions || []).filter(function (c) {
      return env.conditions.indexOf(c) >= 0;
    });
    if (hits.length) {
      score += Math.min(14, hits.length * 7);
      out.hits = hits;
      positives.push({ w: 5, text: "совпали условия: " + hits.map(function (c) { return CONDITION_LABEL[c] || c; }).join(", ") });
    } else if ((r.conditions || []).length) {
      score -= 3;
    }

    // Лёд: ice=true — рецепт подходит для ловли со льда; без льда он тоже рабочий, но чуть менее точный.
    if (env.ice) {
      if (r.ice) {
        score += 8;
        positives.push({ w: 5, text: "подходит для ловли со льда" });
      } else {
        score -= 18;
      }
    } else {
      score += r.ice ? 2 : 6;
    }

    // Уверенность рецепта и его приоритет в справочнике
    score += r.confidence === "practice" ? 5 : r.confidence === "medium" ? 3 : r.confidence === "folklore" ? 1 : 0;
    const pr = Number(r.priority);
    score += clamp((isFinite(pr) ? pr : 60) - 65, -10, 12) * 0.15;

    out.score = Math.round(clamp(score, 0, 100));
    positives.sort(function (a, b) { return b.w - a.w; });
    const reasons = positives.slice(0, 3).map(function (p) { return p.text; });
    if (reasons.length < 2) {
      const sp = "подходит для вида «" + fishName(fid) + "»";
      if (reasons.indexOf(sp) < 0) reasons.push(sp);
    }
    if (reasons.length < 2) reasons.push(CONFIDENCE_HINT[r.confidence] || "базовый рецепт");
    out.reasons = reasons.slice(0, 3);
    out.positives = positives;
    return out;
  }

  function candidateList(category, env) {
    const list = [];
    allRecipes().forEach(function (r) {
      if (!r || r.category !== category) return;
      if (!env.fishId || (r.species || []).indexOf(env.fishId) < 0) return;
      const s = scoreRecipe(r, env);
      list.push({ recipe: r, score: s.score, reasons: s.reasons, hits: s.hits });
    });
    list.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      const pa = Number(a.recipe.priority) || 0;
      const pb = Number(b.recipe.priority) || 0;
      if (pb !== pa) return pb - pa;
      return String(a.recipe.title).localeCompare(String(b.recipe.title), "ru");
    });
    return list;
  }

  function doseOf(r) {
    const ing = r && r.ingredients && r.ingredients[0];
    if (!ing) return { name: "", amount: "" };
    return { name: ing.name || "", amount: ing.amount || "" };
  }

  function additivesFor(env) {
    const list = candidateList("additive", env);
    const out = [];
    for (let i = 0; i < list.length && out.length < 2; i++) {
      const item = list[i];
      if (item.score < 52) break;
      if (out.length === 1 && item.score < list[0].score - 12) break;
      const dose = doseOf(item.recipe);
      out.push({
        recipe: item.recipe,
        score: item.score,
        reasons: item.reasons,
        hits: item.hits,
        dose: dose.name ? dose.name + " — " + dose.amount : "",
        doseName: dose.name,
        doseAmount: dose.amount
      });
    }
    return out;
  }

  function universalGroundbait(env) {
    let text;
    if (env.ice) {
      text = "Готового рецепта под эти условия в справочнике не нашлось. Со льда возьмите совсем немного мелких панировочных сухарей с сухим молоком и опускайте по щепотке в лунку — главное не перекормить рыбу.";
    } else if (env.flowing) {
      text = "Готового рецепта под эти условия в справочнике не нашлось. Для течения подойдёт простая плотная смесь: панировочные сухари, немного молотого жмыха и глина с берега, замешанные на воде из водоёма.";
    } else if (env.waterTemp != null && env.waterTemp >= 18) {
      text = "Готового рецепта под эти условия в справочнике не нашлось. В тёплой стоячей воде начните с лёгкой смеси: панировочные сухари, немного кукурузной муки и молотого жмыха, замешанные на воде из водоёма.";
    } else {
      text = "Готового рецепта под эти условия в справочнике не нашлось. Базовая смесь: панировочные сухари, немного молотого жмыха и кукурузной муки, замешанные на воде из водоёма; кормите понемногу и следите за реакцией рыбы.";
    }
    return { title: "Универсальная стартовая прикормка", text: text };
  }

  function universalBait(env, fish) {
    const list = fish && Array.isArray(fish.baits) ? fish.baits.filter(Boolean).slice(0, 3) : [];
    if (list.length) {
      return {
        title: "Наживка по виду: " + list.slice(0, 2).join(" или "),
        text: "Готового рецепта под эти условия не нашлось. Начните с проверенных насадок: " + list.join(", ") + ". Возьмите две-три насадки и проверьте их в разных точках и на разной глубине."
      };
    }
    const base = env.ice ? "мотыль или мелкий опарыш" : "червь, опарыш или мотыль";
    return {
      title: "Универсальная наживка",
      text: "Готового рецепта под эти условия в справочнике не нашлось. Попробуйте " + base + ": начните с самой доступной насадки и проверьте несколько точек."
    };
  }

  function startText(range) {
    return range === "1" ? "1 шар" : range + " шара";
  }

  // Режим кормления и размер порции под условия ловли.
  function regimeFor(env, portion, predator) {
    const part = PORTION_LABEL[portion] ? portion : "medium";
    const portionLabel = PORTION_LABEL[part];
    if (predator) {
      return {
        title: "Точечная ловля",
        portion: "none",
        portionLabel: "",
        text: "Кормить не нужно: облавливайте перспективные точки — бровку, коряжник, яму, границу струи — и периодически меняйте горизонт проводки и темп."
      };
    }
    if (env.ice) {
      return {
        title: "Со льда",
        portion: part,
        portionLabel: portionLabel,
        text: "Кормите очень скупо: стартовая порция — с грецкий орех или меньше в одной лунке, затем крошечные порции каждые 30–40 минут. В холодной воде избыток корма насыщает рыбу, поэтому даже среднюю или щедрую порцию рецепта уменьшайте до минимума."
      };
    }
    if (env.flowing) {
      return {
        title: "На течении",
        portion: part,
        portionLabel: portionLabel,
        text: "Лепите плотные шары с добавлением глины или забивайте смесь в кормушку и ставьте её чуть выше выбранной точки. Стартовый закорм — " + startText(START_BALLS.flow[part]) + ", затем докорм каждые 15–25 минут: струя должна постепенно вымывать смесь, а не уносить её сразу."
      };
    }
    const t = env.waterTemp;
    if (t != null && t >= 18) {
      return {
        title: "Тёплая стоячая вода",
        portion: part,
        portionLabel: portionLabel,
        text: "Стартовый закорм — " + startText(START_BALLS.warm[part]) + ", затем докорм каждые 20–30 минут по 1–2 шара. В тёплой воде рыба быстро насыщается: следите за реакцией и не увеличивайте порцию без нужды."
      };
    }
    if (t != null && t < 8) {
      return {
        title: "Холодная вода",
        portion: part,
        portionLabel: portionLabel,
        text: "Стартовый закорм — " + startText(START_BALLS.cold[part]) + ", затем редкий докорм каждые 40–60 минут. В холодной воде лучше недокормить, чем перекормить."
      };
    }
    return {
      title: "Обычные условия",
      portion: part,
      portionLabel: portionLabel,
      text: "Стартовый закорм — " + startText(START_BALLS.normal[part]) + ", затем докорм каждые 25–35 минут по 1–2 шара по мере вымывания смеси."
    };
  }

  // Главная функция: подбор под отчёт дня (report), водоём и вид.
  function pick(args) {
    args = args || {};
    const report = args.report;
    if (!report || !Array.isArray(report.rows) || !report.rows.length) return null;
    const water = args.water || report.water || {};
    let fishId = args.fishId || report.fishId || null;
    if (!fishId && report.species && report.species[0]) fishId = report.species[0].id;
    if (!fishId) return null;
    const fish = fishInfo(fishId);

    // Лучший час выбранного дня для этого вида.
    let bestRow = null;
    let bestScore = -1;
    report.rows.forEach(function (r) {
      let sc = null;
      const species = r && r.species ? r.species : [];
      for (let i = 0; i < species.length; i++) {
        if (species[i].id === fishId) {
          sc = species[i].score;
          break;
        }
      }
      if (sc == null && report.fishId === fishId) sc = r.score;
      if (sc == null) return;
      if (sc > bestScore) {
        bestScore = sc;
        bestRow = r;
      }
    });
    if (!bestRow) bestRow = report.rows[0];
    const ctx = bestRow.ctx || {};
    const date = report.date || ctx.date || "";
    const hour = bestRow.hour != null ? bestRow.hour : ctx.hour != null ? ctx.hour : 12;
    const env = envFor(ctx, water, date, fishId, hour);
    const predator = PREDATORS[fishId] === true;

    const groundList = predator ? [] : candidateList("groundbait", env);
    const baitList = candidateList("bait", env);
    const groundbait = groundList.length && groundList[0].score >= SUITABLE_MIN ? groundList[0] : null;
    const bait = baitList.length && baitList[0].score >= SUITABLE_MIN ? baitList[0] : null;
    const additives = predator ? [] : additivesFor(env);

    const fallbackGroundbait = !predator && !groundbait ? universalGroundbait(env) : null;
    const fallbackBait = !bait ? universalBait(env, fish) : null;

    const portion = groundbait ? groundbait.recipe.portion : bait ? bait.recipe.portion : "little";
    const regime = regimeFor(env, portion, predator);

    return {
      date: date,
      hour: hour,
      fishId: fishId,
      fishName: fish ? fish.name : fishId,
      fishGroup: fish ? fish.group : "",
      season: env.season,
      seasonLabel: SEASON_LABEL[env.season] || env.season,
      predator: predator,
      predatorNote: predator ? PREDATOR_NOTE : "",
      env: env,
      groundbait: groundbait,
      bait: bait,
      additives: additives,
      regime: regime,
      fallbackGroundbait: fallbackGroundbait,
      fallbackBait: fallbackBait,
      fallback: !!(fallbackGroundbait || fallbackBait)
    };
  }

  K.recipeMatch = {
    pick: pick,
    scoreRecipe: scoreRecipe,
    envFor: envFor,
    regimeFor: regimeFor,
    candidates: candidateList,
    seasonOf: seasonOf,
    seasonLabel: SEASON_LABEL,
    conditionLabel: CONDITION_LABEL,
    portionLabel: PORTION_LABEL,
    predatorIds: Object.keys(PREDATORS)
  };
})();
