// Луна: фаза, освещённость и солунарные окна — расчёт локально, без внешних данных.
// Фаза — по среднему синодическому месяцу и опорному новолунию 6 января 2000 года.
// Восход, заход и кульминации — по упрощённым формулам положения Луны (точность ~15–20 минут).
(function () {
  const K = (window.Klev = window.Klev || {});
  const SYNODIC = 29.530588853;
  const REF_JD = 2451550.26;
  const TZ = 3; // Европа/Минск, UTC+3 без перехода на летнее время
  const H0 = -0.5; // высота центра Луны для восхода/захода, градусы

  const cache = {};
  const dayCache = {};

  function rad(d) {
    return (d * Math.PI) / 180;
  }

  function norm360(d) {
    d = d % 360;
    return d < 0 ? d + 360 : d;
  }

  function julianDay(dateStr) {
    // Дата в Европе/Минске (UTC+3) без перехода на летнее время; берём полдень.
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ""));
    if (!m) return null;
    const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 9, 0, 0);
    return ms / 86400000 + 2440587.5;
  }

  function jdAtLocalHour(dateStr, hour) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ""));
    if (!m) return null;
    const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0) + (hour - TZ) * 3600000;
    return ms / 86400000 + 2440587.5;
  }

  const NAMES = ["новолуние", "растущий серп", "первая четверть", "растущая луна", "полнолуние", "убывающая луна", "последняя четверть", "убывающий серп"];
  const ICONS = ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"];

  function phase(dateStr) {
    if (cache[dateStr]) return cache[dateStr];
    const jd = julianDay(dateStr);
    if (jd == null) return null;
    let age = (jd - REF_JD) % SYNODIC;
    if (age < 0) age += SYNODIC;
    const p = age / SYNODIC;
    const illum = (1 - Math.cos(2 * Math.PI * p)) / 2;
    let name;
    if (p < 0.02 || p >= 0.98) name = NAMES[0];
    else if (p < 0.23) name = NAMES[1];
    else if (p < 0.27) name = NAMES[2];
    else if (p < 0.48) name = NAMES[3];
    else if (p < 0.52) name = NAMES[4];
    else if (p < 0.73) name = NAMES[5];
    else if (p < 0.77) name = NAMES[6];
    else name = NAMES[7];
    const idx = Math.round(p * 8) % 8;
    const info = {
      date: dateStr,
      phase: p,
      age: age,
      illum: illum,
      waxing: p < 0.5,
      name: name,
      icon: ICONS[idx]
    };
    cache[dateStr] = info;
    return info;
  }

  // Высота Луны над горизонтом, градусы, для момента jd и точки lat/lon.
  function altitude(jd, lat, lon) {
    const T = (jd - 2451545.0) / 36525;
    const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T);
    const D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T);
    const M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T);
    const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T);
    const F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T * T);
    const sr = Math.PI / 180;
    const lambda = Lp + 6.289 * Math.sin(Mp * sr) + 1.274 * Math.sin((2 * D - Mp) * sr) + 0.658 * Math.sin(2 * D * sr) +
      0.214 * Math.sin(2 * Mp * sr) - 0.186 * Math.sin(M * sr) - 0.114 * Math.sin(2 * F * sr) +
      0.059 * Math.sin((2 * D - 2 * Mp) * sr) + 0.057 * Math.sin((2 * D - M - Mp) * sr) + 0.053 * Math.sin((2 * D + Mp) * sr);
    const beta = 5.128 * Math.sin(F * sr) + 0.280 * Math.sin((Mp + F) * sr) + 0.277 * Math.sin((Mp - F) * sr) +
      0.173 * Math.sin((2 * D - F) * sr) + 0.055 * Math.sin((2 * D + F - Mp) * sr);
    const eps = (23.4392911 - 0.0130042 * T) * sr;
    const lr = lambda * sr;
    const br = beta * sr;
    const ra = Math.atan2(Math.sin(lr) * Math.cos(eps) - Math.tan(br) * Math.sin(eps), Math.cos(lr));
    const sinDec = Math.sin(br) * Math.cos(eps) + Math.cos(br) * Math.sin(eps) * Math.sin(lr);
    const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));
    const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T;
    const lst = norm360(gmst + lon);
    const H = rad(lst - (ra * 180) / Math.PI);
    const phi = rad(lat);
    const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
    return Math.asin(Math.max(-1, Math.min(1, sinAlt))) * (180 / Math.PI);
  }

  function wrapHour(h) {
    h = h % 24;
    return h < 0 ? h + 24 : h;
  }

  function fmtClock(h) {
    let minutes = Math.round(h * 60);
    let m = ((minutes % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  }

  // Солунарные окна на локальный день: большие — вокруг верхней и нижней кульминации,
  // малые — вокруг восхода и захода Луны.
  function day(dateStr, lat, lon) {
    const key = dateStr + "|" + Number(lat).toFixed(2) + "|" + Number(lon).toFixed(2);
    if (dayCache[key]) return dayCache[key];
    const latN = Number(lat);
    const lonN = Number(lon);
    if (isNaN(latN) || isNaN(lonN)) return null;
    const step = 1 / 6; // 10 минут
    const n = 144;
    const hours = [];
    const alts = [];
    for (let i = 0; i <= n; i++) {
      const h = i * step;
      hours.push(h);
      alts.push(altitude(jdAtLocalHour(dateStr, h), latN, lonN));
    }
    let rise = null, set = null, upperH = 0, upperA = -999, lowerH = 0, lowerA = 999;
    for (let i = 0; i <= n; i++) {
      const a = alts[i];
      if (a > upperA) { upperA = a; upperH = hours[i]; }
      if (a < lowerA) { lowerA = a; lowerH = hours[i]; }
      if (i > 0) {
        const p = alts[i - 1];
        if (p < H0 && a >= H0 && rise == null) {
          const f = (H0 - p) / (a - p || 1);
          rise = hours[i - 1] + f * step;
        }
        if (p >= H0 && a < H0 && set == null) {
          const f = (p - H0) / (p - a || 1);
          set = hours[i - 1] + f * step;
        }
      }
    }
    const windows = [];
    function addWindow(center, half, weight, kind, label) {
      if (center == null) return;
      let s = center - half;
      let e = center + half;
      if (e <= 0 || s >= 24) return;
      s = Math.max(0, s);
      e = Math.min(24, e);
      if (e - s < 0.3) return;
      windows.push({ start: s, end: e, weight: weight, kind: kind, label: label });
    }
    addWindow(upperH, 1, 1, "upper", "Луна в зените");
    // Нижняя кульминация у краёв суток может быть у границы: окно всё равно показываем.
    addWindow(lowerH, 1, 1, "lower", "Луна в надире");
    addWindow(rise, 0.5, 0.5, "rise", "Восход Луны");
    addWindow(set, 0.5, 0.5, "set", "Заход Луны");
    windows.sort((a, b) => a.start - b.start);
    const res = {
      date: dateStr,
      windows: windows,
      rise: rise,
      set: set,
      transit: upperH,
      lower: lowerH,
      fmtClock: fmtClock
    };
    dayCache[key] = res;
    return res;
  }

  function windowAt(dateStr, lat, lon, hour) {
    const d = day(dateStr, lat, lon);
    if (!d) return null;
    let best = null;
    for (let i = 0; i < d.windows.length; i++) {
      const w = d.windows[i];
      if (hour >= w.start && hour < w.end) {
        if (!best || w.weight > best.weight) best = w;
      }
    }
    return best;
  }

  K.moon = { phase: phase, day: day, windowAt: windowAt, altitude: altitude, fmtClock: fmtClock };
})();
