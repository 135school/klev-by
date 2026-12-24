// Оценка температуры воды для конкретного водоёма.
// Модель: климатическая норма для дня года + экспоненциально сглаженная
// аномалия температуры воздуха; скорость отклика зависит от глубины, площади
// и типа водоёма. Это оценка, а не измерение.
(function () {
  const K = (window.Klev = window.Klev || {});

  // Среднемесячные температуры воздуха в Минске (середина месяца, °C).
  const AIR_NORM = [-4.5, -4.2, -0.3, 6.8, 13.2, 17.2, 18.8, 17.6, 12.6, 7.0, 1.3, -2.8];
  // Климатическая норма температуры поверхностного слоя воды (середина месяца, °C).
  const WATER_NORM = [1.5, 1.2, 2.5, 7, 14, 19, 22, 21, 16, 10, 5, 2.5];
  // Середины месяцев по дню года (для невисокосного года; сдвиг в 1 день несущественен).
  const MID = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function positive(v) {
    const n = Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function dayOfYear(dateStr) {
    const d = new Date(dateStr + "T12:00:00Z");
    return Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;
  }

  function normAt(arr, doy) {
    const n = MID.length;
    let d0, v0, d1, v1;
    if (doy < MID[0]) {
      d0 = MID[n - 1] - 365;
      v0 = arr[n - 1];
      d1 = MID[0];
      v1 = arr[0];
    } else if (doy >= MID[n - 1]) {
      d0 = MID[n - 1];
      v0 = arr[n - 1];
      d1 = MID[0] + 365;
      v1 = arr[0];
    } else {
      let i = 0;
      while (i < n - 2 && doy >= MID[i + 1]) i++;
      d0 = MID[i];
      v0 = arr[i];
      d1 = MID[i + 1];
      v1 = arr[i + 1];
    }
    const t = (doy - d0) / (d1 - d0);
    return v0 + (v1 - v0) * t;
  }

  // Параметры инерции водоёма.
  function params(water) {
    const type = (water && water.type) || "озеро";
    const defaultMax = type === "река" ? 4 : type === "малая река" ? 1.5 : type === "пруд" ? 2 : type === "канал" ? 3 : type === "водохранилище" ? 6 : 5;
    const maxDepth = positive(water && water.depth) || defaultMax;
    // Средняя глубина, если задана, — основной показатель инерции водоёма.
    const hasAvg = positive(water && water.avgDepth) > 0;
    const avgDepth = hasAvg ? positive(water.avgDepth) : maxDepth * (type === "пруд" ? 0.6 : 0.45);
    const depthEff = hasAvg ? avgDepth * 0.7 + maxDepth * 0.3 : avgDepth * 0.45 + maxDepth * 0.55;
    // Глубина в точке ловли — локальный ориентир для выбора места; на инерцию
    // прогрева всего водоёма она не влияет.
    const spot = positive(water && water.spotDepth);
    const area = positive(water && water.area);
    const flow = (water && water.flow) || "";
    const flowing = type === "река" || type === "малая река" || type === "канал" || flow === "заметное" || (flow === "слабое" && type !== "озеро");
    let tau;
    if (flowing) {
      const dRef = maxDepth;
      tau = clamp(1.2 + 0.3 * dRef, 1.5, 4.5);
      if (type === "малая река") tau = Math.min(tau, 2.2);
    } else {
      tau = clamp(1.6 + 0.38 * Math.pow(depthEff, 0.95), 2, 12);
      if (area) {
        if (area < 1) tau *= 0.85;
        else if (area > 20) tau *= 1.08;
      }
    }
    return {
      tau: Math.round(tau * 10) / 10,
      maxDepth: maxDepth,
      avgDepth: Math.round(avgDepth * 10) / 10,
      spotDepth: spot || null,
      area: area || null,
      flowing: flowing
    };
  }

  function clockHours(str, fallback) {
    if (!str) return fallback;
    const m = /^(\d{1,2}):(\d{2})/.exec(String(str));
    if (!m) return fallback;
    return Number(m[1]) + Number(m[2]) / 60;
  }

  function getObsList(waterId) {
    if (!K.store) return [];
    let list = [];
    if (K.store.getWaterObsHistory) list = K.store.getWaterObsHistory(waterId) || [];
    else if (K.store.getWaterObs) {
      const obs = K.store.getWaterObs(waterId);
      if (obs) list = [obs];
    }
    return list
      .filter((o) => o && o.temp != null && o.temp !== "" && o.date && isFinite(Number(o.temp)) && /^\d{4}-\d{2}-\d{2}$/.test(String(o.date)))
      .map((o) => ({ temp: Number(o.temp), date: String(o.date).slice(0, 10) }));
  }

  function series(wx, water) {
    const days = wx.days || [];
    const dates = days.map((d) => d.date);
    const info = params(water);
    const dayIndex = {};
    dates.forEach((d, i) => {
      dayIndex[d] = i;
    });

    // Среднесуточная температура воздуха по часам (или по min/max, если часов нет).
    const means = dates.map((date, i) => {
      let sum = 0;
      let count = 0;
      for (let h = 0; h < wx.hours.length; h++) {
        if (wx.hours[h].date === date && wx.hours[h].air != null) {
          sum += wx.hours[h].air;
          count++;
        }
      }
      if (count) return sum / count;
      const d = days[i];
      if (d.airMin != null && d.airMax != null) return (d.airMin + d.airMax) / 2;
      return 0;
    });

    const k = 1 - Math.exp(-1 / info.tau);
    const daily = [];
    let anomaly = 0;
    let iceRun = 0;
    for (let i = 0; i < dates.length; i++) {
      const doy = dayOfYear(dates[i]);
      const airNorm = normAt(AIR_NORM, doy);
      const airAnom = means[i] - airNorm;
      // Аномалия не стартует с нуля: в первый день берём текущую аномалию
      // воздуха, чтобы к сегодняшнему дню не терять накопленный запас тепла.
      anomaly = i === 0 ? airAnom : anomaly + (airAnom - anomaly) * k;
      let t = normAt(WATER_NORM, doy) + anomaly;
      t = clamp(t, 0.3, 29);
      if (!info.flowing) {
        if (means[i] <= -1.5) iceRun++;
        else if (means[i] > 0.5) iceRun = 0;
      }
      // На текущей воде лёд не образуется: там открытая вода и свой тепловой режим.
      const ice = !info.flowing && ((iceRun >= 2 && t <= 2.4) || (t <= 1.2 && means[i] < 0));
      if (ice) t = Math.min(t, 1.8);
      daily.push({ t: t, ice: ice, airMean: means[i] });
    }

    let observed = null;
    let obsStale = null;
    const baseT = daily.map((d) => d.t);
    const usedObs = [];
    const staleObs = [];
    getObsList(water && water.id).forEach((obs) => {
      if (dayIndex[obs.date] != null) usedObs.push({ temp: obs.temp, date: obs.date, idx: dayIndex[obs.date] });
      else staleObs.push({ temp: obs.temp, date: obs.date });
    });
    if (usedObs.length) {
      const tauObs = clamp(info.tau * 0.8, 1.5, 6);
      // Каждый замер даёт сдвиг, затухающий от своей даты. Несколько замеров
      // смешиваются с весом w²: при одном замере формула в точности прежняя.
      for (let i = 0; i < daily.length; i++) {
        let wsum = 0;
        let dsum = 0;
        let tsum = 0;
        for (let k = 0; k < usedObs.length; k++) {
          const ob = usedObs[k];
          const w = Math.exp(-Math.abs(i - ob.idx) / tauObs);
          const delta = clamp(ob.temp - baseT[ob.idx], -6, 6);
          wsum += w;
          dsum += w * w * delta;
          tsum += w * ob.temp;
        }
        const shift = wsum ? dsum / wsum : 0;
        daily[i].t = clamp(baseT[i] + shift, 0.2, 30);
        const obsTempAtDay = wsum ? tsum / wsum : null;
        if (daily[i].ice && obsTempAtDay != null && obsTempAtDay > 3) daily[i].ice = false;
      }
      const sorted = usedObs.slice().sort((a, b) => a.date.localeCompare(b.date));
      const latest = sorted[sorted.length - 1];
      observed = {
        temp: latest.temp,
        date: latest.date,
        count: usedObs.length,
        all: usedObs.map((o) => ({ temp: o.temp, date: o.date }))
      };
    }
    if (staleObs.length && !usedObs.length) {
      const sortedStale = staleObs.slice().sort((a, b) => a.date.localeCompare(b.date));
      const latestStale = sortedStale[sortedStale.length - 1];
      // Замеры вне окна прогноза не учитываются в расчёте, но форма
      // и интерфейс показывают, что они сохранены и почему не учтены.
      obsStale = { temp: latestStale.temp, date: latestStale.date, count: staleObs.length };
    }

    const byTime = {};
    for (let i = 0; i < wx.hours.length; i++) {
      const row = wx.hours[i];
      const d = dayIndex[row.date];
      if (d == null) continue;
      const cur = daily[d].t;
      const prev = d > 0 ? daily[d - 1].t : cur;
      const next = d + 1 < daily.length ? daily[d + 1].t : cur;
      let value;
      if (row.hour < 12) value = prev + (cur - prev) * ((row.hour + 12) / 24);
      else value = cur + (next - cur) * ((row.hour - 12) / 24);
      byTime[row.time] = Math.round(value * 10) / 10;
    }

    const dayMap = {};
    dates.forEach((date, i) => {
      const d = days[i];
      const normal = normAt(WATER_NORM, dayOfYear(date));
      const waterValue = Math.round(daily[i].t * 10) / 10;
      dayMap[date] = {
        water: waterValue,
        normal: Math.round(normal * 10) / 10,
        anomaly: Math.round((waterValue - normal) * 10) / 10,
        airMean: Math.round(means[i] * 10) / 10,
        airDelta: i > 0 ? Math.round((means[i] - means[i - 1]) * 10) / 10 : 0,
        ice: daily[i].ice,
        sunrise: clockHours(d.sunrise, 6.0),
        sunset: clockHours(d.sunset, 19.5)
      };
    });

    return {
      params: info,
      byTime: byTime,
      days: dayMap,
      observed: observed,
      observedAll: usedObs.map((o) => ({ temp: o.temp, date: o.date })),
      staleObs: staleObs,
      obsStale: obsStale
    };
  }

  K.water = { series: series, params: params };
})();
