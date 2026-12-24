// Советы по условиям: ветер и блок «Как ловить сегодня».
(function () {
  const K = (window.Klev = window.Klev || {});

  const COMPASS = ["С", "СВ", "В", "ЮВ", "Ю", "ЮЗ", "З", "СЗ"];
  const COMPASS_GEN = ["севера", "северо-востока", "востока", "юго-востока", "юга", "юго-запада", "запада", "северо-запада"];

  function dirInfo(deg) {
    if (deg == null || isNaN(deg)) return null;
    const idx = Math.round(Number(deg) / 45) % 8;
    return { idx: idx, name: COMPASS[idx], gen: COMPASS_GEN[idx], deg: Number(deg) };
  }

  const BANK_DEG = { "С": 0, "СВ": 45, "В": 90, "ЮВ": 135, "Ю": 180, "ЮЗ": 225, "З": 270, "СЗ": 315 };

  function angleDiff(a, b) {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  // Направление ветра относительно берега ловли: "in" — в берег, "out" — с берега,
  // "along" — вдоль берега; null, если берег или направление не указаны.
  function windBank(windDir, bank) {
    if (!bank || BANK_DEG[bank] == null || windDir == null || isNaN(windDir)) return null;
    const shoreDeg = BANK_DEG[bank];
    const toShore = (shoreDeg + 180) % 360;
    if (angleDiff(windDir, toShore) <= 67.5) return "in";
    if (angleDiff(windDir, shoreDeg) <= 67.5) return "out";
    return "along";
  }

  function isSouthWind(deg) {
    const idx = Math.round(Number(deg) / 45) % 8;
    // Ю, ЮЗ, З, ЮВ — более тёплые направления
    return idx === 3 || idx === 4 || idx === 5 || idx === 6;
  }

  function wind(row, water, opts) {
    opts = opts || {};
    if (!row || row.wind == null) return null;
    const speed = row.wind;
    const gust = row.gust;
    const dir = dirInfo(row.windDir);
    const month = opts.month != null ? opts.month : Number(String(row.date || "").slice(5, 7)) - 1;
    const coldSeason = month <= 2 || month >= 9;
    const fish = opts.fishId && K.forecast && K.forecast.FISH_BY_ID ? K.forecast.FISH_BY_ID[opts.fishId] : null;
    const groupFish = fish ? fish.group : null;
    const river = !!opts.flowing || (water && (water.type === "река" || water.type === "малая река" || water.type === "канал"));
    const parts = [];

    const calm = speed < 1.5;
    const fresh = speed > 3.5;
    const strong = speed > 6.5;
    const veryStrong = speed > 9;

    if (calm) {
      parts.push("Штиль: на мели рыба осторожнее — помогают дальний заброс, тонкая снасть и более глубокие бровки.");
    } else if (veryStrong) {
      parts.push("Очень сильный ветер: волна и сложный заброс. Выбирайте закрытый залив или подветренный берег, на большом водоёме лучше держаться укрытия.");
    } else if (strong) {
      parts.push("Сильный ветер: забросы сложнее, у берега волна. Ищите подветренный берег или закрытые заливы.");
    } else if (fresh) {
      parts.push("Свежий ветер нагоняет корм к подветренному берегу — мирная рыба держится там, хищник караулит у границы мутной воды.");
    } else {
      parts.push("Лёгкий ветер слегка оживляет клёв: рябь маскирует снасти, корм дрейфует к подветренному берегу.");
    }

    if (dir && !calm) {
      const name = dir.gen;
      if (coldSeason) {
        if (isSouthWind(row.windDir)) parts.push("Ветер с " + name + " в холодный сезон обычно приносит потепление — активность рыбы может подрасти.");
        else parts.push("Ветер с " + name + " в холодный сезон несёт похолодание — рыба отходит глубже, поклёвки становятся реже.");
      } else if (isSouthWind(row.windDir)) {
        parts.push("Ветер с " + name + " в тёплый сезон — вода у берега теплее, мирная рыба активнее на мелководье.");
      } else {
        parts.push("Ветер с " + name + " в тёплый сезон приносит прохладу — мирная рыба отходит на глубину.");
      }
    }

    if (river && speed > 4) parts.push("На течении ветер меньше влияет на рыбу, но при забросе против него проводку сложнее контролировать.");

    if (groupFish === "predator" && speed >= 1.5 && !strong) {
      parts.push("Хищника ищите на границе волны и затишья — у бровок, ям и выходов из заливов.");
    } else if (groupFish && groupFish !== "predator" && speed >= 1.5 && !calm) {
      parts.push("Мирную рыбу удобнее искать у берега, в который дует ветер.");
    }

    if (gust != null && gust >= 12 && speed <= 9) parts.push("Порывы до " + Math.round(gust) + " м/с — учитывайте при выборе места и снасти.");

    return {
      dir: dir ? dir.name : "—",
      deg: row.windDir,
      speed: speed,
      gust: gust,
      text: parts.join(" ")
    };
  }

  // ---- «Как ловить сегодня» ----
  const TOPIC_LABEL = {
    groundbait: "Прикормка",
    bait: "Наживка",
    tackle: "Снасть",
    tactics: "Тактика",
    weather: "Погода",
    moon: "Луна",
    water: "Вода",
    ice: "Со льда",
    season: "Сезон"
  };
  const CONF_LABEL = { practice: "Практика", medium: "Опыт", folklore: "Примета" };
  const CONF_HINT = {
    practice: "устойчивое наблюдение",
    medium: "частый рабочий приём",
    folklore: "народная примета, влияет слабо"
  };

  function seasonOf(month) {
    if (month >= 2 && month <= 4) return "spring";
    if (month >= 5 && month <= 7) return "summer";
    if (month >= 8 && month <= 10) return "autumn";
    return "winter";
  }

  function dayPartOf(hour, sunrise, sunset) {
    const h = Number(hour);
    if (h < sunrise - 1.5) return "night";
    if (h < sunrise + 2) return "dawn";
    if (h >= sunset + 1) return "night";
    if (h >= sunset - 2) return "dusk";
    return "day";
  }

  function makeContext(args) {
    const row = args.row;
    const water = args.water || {};
    const ws = args.ws;
    const report = args.report || null;
    const date = row.date;
    const month = Number(String(date).slice(5, 7)) - 1;
    const dayInfo = (ws && ws.days && ws.days[date]) || {};
    const sunrise = dayInfo.sunrise != null ? dayInfo.sunrise : 6;
    const sunset = dayInfo.sunset != null ? dayInfo.sunset : 19.5;
    const waterTemp = ws && ws.byTime && ws.byTime[row.time] != null ? ws.byTime[row.time] : dayInfo.water != null ? dayInfo.water : null;
    const fishId = args.fishId || null;
    const fish = fishId && K.forecast && K.forecast.FISH_BY_ID ? K.forecast.FISH_BY_ID[fishId] : null;
    let topSpecies = [];
    let topGroups = [];
    if (report && report.species) {
      topSpecies = report.species.slice(0, 4).map((s) => s.id);
      topGroups = topSpecies
        .map((id) => (K.forecast.FISH_BY_ID[id] ? K.forecast.FISH_BY_ID[id].group : null))
        .filter(Boolean);
    }
    const group = fish ? fish.group : args.group || null;
    const moon = K.moon ? K.moon.phase(date) : null;
    const dir = dirInfo(row.windDir);
    const regulated = water.regulated != null ? !!water.regulated : water.type === "водохранилище";
    const lvlInfo = K.forecast && K.forecast.levelInfo ? K.forecast.levelInfo({
      level: water.level || "",
      levelDate: water.levelDate || "",
      levelHistory: Array.isArray(water.levelHistory) ? water.levelHistory : [],
      regulated: regulated,
      date: date
    }) : null;
    return {
      row: row,
      water: water,
      date: date,
      month: month,
      season: seasonOf(month),
      hour: row.hour,
      dayPart: dayPartOf(row.hour, sunrise, sunset),
      sunrise: sunrise,
      sunset: sunset,
      air: row.air,
      // Давление — на уровне водоёма, мм рт. ст.
      pressure: row.pressure != null ? Math.round(Number(row.pressure) * 0.750061683 * 10) / 10 : null,
      pressureTrend: row.pressureTrend,
      pressureDay: row.pressureDay != null ? row.pressureDay : 0,
      pressureAccel: row.pressureAccel != null ? row.pressureAccel : 0,
      pressureNext3: row.pressureNext3 != null ? row.pressureNext3 : null,
      wind: row.wind,
      gust: row.gust,
      dir: dir ? dir.name : null,
      windBank: windBank(row.windDir, water.bank),
      cloud: row.cloud,
      precip: row.precip,
      rain24: row.rain24 != null ? row.rain24 : 0,
      rain48: row.rain48 != null ? row.rain48 : 0,
      visibility: row.visibility != null && !isNaN(row.visibility) ? Number(row.visibility) : null,
      stormProb: row.stormProb != null && !isNaN(row.stormProb) ? Number(row.stormProb) : null,
      snowCm: row.snowDepth != null && !isNaN(row.snowDepth) ? Math.round(Number(row.snowDepth) * 100) : null,
      waterTemp: waterTemp,
      tempDelta: dayInfo.anomaly != null ? dayInfo.anomaly : null,
      ice: !!dayInfo.ice,
      depth: water.depth != null ? Number(water.depth) : null,
      clarity: water.clarity || "",
      level: lvlInfo ? lvlInfo.level : water.level || "",
      levelDate: lvlInfo ? lvlInfo.levelDate : water.levelDate || "",
      regulated: regulated,
      points: Array.isArray(water.points) ? water.points : [],
      flowing: !!(ws && ws.params && ws.params.flowing) || water.type === "река" || water.type === "малая река" || water.type === "канал",
      waterType: water.type || "",
      moon: moon,
      fishId: fishId,
      group: group,
      topSpecies: topSpecies,
      topGroups: topGroups,
      groups: group ? [group] : topGroups
    };
  }

  function inRange(val, range) {
    if (val == null || !range) return false;
    for (let i = 0; i < range.length; i++) {
      const r = range[i];
      if (r >= 0 && r <= 23 && val === r) return true;
      if (Array.isArray(r) && val >= r[0] && val <= r[1]) return true;
    }
    return false;
  }

  function matches(when, ctx) {
    if (!when) return false;
    for (const key in when) {
      if (!Object.prototype.hasOwnProperty.call(when, key)) continue;
      const v = when[key];
      let ok = true;
      switch (key) {
        case "groups":
          ok = ctx.groups.some((g) => v.indexOf(g) >= 0);
          break;
        case "species":
          ok = (ctx.fishId && v.indexOf(ctx.fishId) >= 0) || ctx.topSpecies.some((id) => v.indexOf(id) >= 0);
          break;
        case "waterLt":
          ok = ctx.waterTemp != null && ctx.waterTemp < v;
          break;
        case "waterGt":
          ok = ctx.waterTemp != null && ctx.waterTemp > v;
          break;
        case "airLt":
          ok = ctx.air != null && ctx.air < v;
          break;
        case "airGt":
          ok = ctx.air != null && ctx.air > v;
          break;
        case "months":
          ok = v.indexOf(ctx.month) >= 0;
          break;
        case "seasons":
          ok = v.indexOf(ctx.season) >= 0;
          break;
        case "pressureTrendLt":
          ok = ctx.pressureTrend != null && ctx.pressureTrend < v;
          break;
        case "pressureTrendGt":
          ok = ctx.pressureTrend != null && ctx.pressureTrend > v;
          break;
        case "pressureLt":
          ok = ctx.pressure != null && ctx.pressure < v;
          break;
        case "pressureGt":
          ok = ctx.pressure != null && ctx.pressure > v;
          break;
        case "windLt":
          ok = ctx.wind != null && ctx.wind < v;
          break;
        case "windGt":
          ok = ctx.wind != null && ctx.wind > v;
          break;
        case "windDirIn":
          ok = !!ctx.dir && v.indexOf(ctx.dir) >= 0;
          break;
        case "cloudLt":
          ok = ctx.cloud != null && ctx.cloud < v;
          break;
        case "cloudGt":
          ok = ctx.cloud != null && ctx.cloud > v;
          break;
        case "precip":
          ok = v ? ctx.precip > 0 : !(ctx.precip > 0);
          break;
        case "precipGt":
          ok = ctx.precip != null && ctx.precip > v;
          break;
        case "precipLt":
          ok = ctx.precip != null && ctx.precip < v;
          break;
        case "pressureDayLt":
          ok = ctx.pressureDay != null && ctx.pressureDay < v;
          break;
        case "pressureDayGt":
          ok = ctx.pressureDay != null && ctx.pressureDay > v;
          break;
        case "pressureAccelLt":
          ok = ctx.pressureAccel != null && ctx.pressureAccel < v;
          break;
        case "pressureAccelGt":
          ok = ctx.pressureAccel != null && ctx.pressureAccel > v;
          break;
        case "pressureNext3Lt":
          ok = ctx.pressureNext3 != null && ctx.pressureNext3 < v;
          break;
        case "pressureNext3Gt":
          ok = ctx.pressureNext3 != null && ctx.pressureNext3 > v;
          break;
        case "visibilityLt":
          ok = ctx.visibility != null && ctx.visibility < v;
          break;
        case "stormProbGt":
          ok = ctx.stormProb != null && ctx.stormProb > v;
          break;
        case "snowCmGt":
          ok = ctx.snowCm != null && ctx.snowCm > v;
          break;
        case "windBank":
          ok = Array.isArray(v) ? v.indexOf(ctx.windBank) >= 0 : ctx.windBank === v;
          break;
        case "rain24Gt":
          ok = ctx.rain24 != null && ctx.rain24 > v;
          break;
        case "rain48Gt":
          ok = ctx.rain48 != null && ctx.rain48 > v;
          break;
        case "level":
          ok = Array.isArray(v) ? v.indexOf(ctx.level) >= 0 : ctx.level === v;
          break;
        case "regulated":
          ok = !!ctx.regulated === !!v;
          break;
        case "moonIllumGt":
          ok = !!ctx.moon && ctx.moon.illum > v;
          break;
        case "moonIllumLt":
          ok = !!ctx.moon && ctx.moon.illum < v;
          break;
        case "moonWaxing":
          ok = !!ctx.moon && ctx.moon.waxing === !!v;
          break;
        case "hours":
          ok = inRange(ctx.hour, v);
          break;
        case "dayPart":
          ok = v.indexOf(ctx.dayPart) >= 0;
          break;
        case "waterTypes":
          ok = v.indexOf(ctx.waterType) >= 0;
          break;
        case "ice":
          ok = ctx.ice === !!v;
          break;
        case "depthLt":
          ok = ctx.depth != null && ctx.depth < v;
          break;
        case "depthGt":
          ok = ctx.depth != null && ctx.depth > v;
          break;
        case "clarity":
          ok = Array.isArray(v) ? v.indexOf(ctx.clarity) >= 0 : ctx.clarity === v;
          break;
        case "flowing":
          ok = ctx.flowing === !!v;
          break;
        case "tempDeltaGt":
          ok = ctx.tempDelta != null && ctx.tempDelta > v;
          break;
        case "tempDeltaLt":
          ok = ctx.tempDelta != null && ctx.tempDelta < v;
          break;
        case "gustGt":
          ok = ctx.gust != null && ctx.gust > v;
          break;
        default:
          ok = false;
      }
      if (!ok) return false;
    }
    return true;
  }

  function today(args) {
    const list = window.ADVICE || [];
    if (!list.length) return { tips: [], context: null };
    const ctx = makeContext(args || {});
    const params = args && args.maxTips ? args.maxTips : 5;
    const seenTopics = {};
    let moonShown = 0;
    const res = [];
    for (let i = 0; i < list.length; i++) {
      const tip = list[i];
      if (!matches(tip.when, ctx)) continue;
      if (tip.topic === "moon") {
        if (moonShown >= 1) continue;
      }
      if (seenTopics[tip.topic] && seenTopics[tip.topic] >= 2) continue;
      res.push(tip);
    }
    res.sort((a, b) => {
      const d = (b.priority || 0) - (a.priority || 0);
      return d;
    });
    const tips = [];
    const topicCount = {};
    for (let i = 0; i < res.length && tips.length < params; i++) {
      const t = res[i];
      if (t.topic === "moon" && tips.filter((x) => x.topic === "moon").length >= 1) continue;
      const cnt = topicCount[t.topic] || 0;
      if (cnt >= 2) continue;
      topicCount[t.topic] = cnt + 1;
      tips.push({
        id: t.id,
        topic: t.topic,
        topicLabel: TOPIC_LABEL[t.topic] || t.topic,
        text: t.text,
        confidence: t.confidence,
        confidenceLabel: CONF_LABEL[t.confidence] || t.confidence,
        confidenceHint: CONF_HINT[t.confidence] || "",
        priority: t.priority,
        recipe: t.recipe || null
      });
    }
    return { tips: tips, context: ctx };
  }

  K.advice = { wind: wind, today: today, matches: matches, topicLabel: TOPIC_LABEL, confLabel: CONF_LABEL, confHint: CONF_HINT };
})();
