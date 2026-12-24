// Погода: Open-Meteo (без ключа) + оценка температуры воды.
(function () {
  const K = (window.Klev = window.Klev || {});
  const TTL = 45 * 60 * 1000;
  // Версия формы кэша: старые записи без неё игнорируются.
  // v4: ансамбль из трёх моделей (среднее и разброс), осадки за 24 и 48 часов,
  //     ход давления за 3 часа, ускорение и взгляд на 3 часа вперёд.
  // v5: видимость, вероятность грозы, снежный покров (для факторов и советов).
  // v6: разброс температуры и ветра между моделями, вероятность осадков в карточке.
  const CACHE_V = 6;
  const MODELS = ["ecmwf_ifs025", "icon_seamless", "gfs_seamless"];
  const FETCH_TIMEOUT = 18000;

  // Перевод гПа в мм рт. ст.
  function mmHg(hpa) {
    if (hpa == null || isNaN(hpa)) return null;
    return Math.round(Number(hpa) * 0.750061683 * 10) / 10;
  }

  const CODES = {
    0: ["Ясно", "☀️"],
    1: ["Почти ясно", "🌤️"],
    2: ["Переменная облачность", "⛅"],
    3: ["Пасмурно", "☁️"],
    45: ["Туман", "🌫️"],
    48: ["Изморозь", "🌫️"],
    51: ["Слабая морось", "🌦️"],
    53: ["Морось", "🌦️"],
    55: ["Сильная морось", "🌧️"],
    56: ["Ледяная морось", "🌧️"],
    57: ["Ледяная морось", "🌧️"],
    61: ["Небольшой дождь", "🌦️"],
    63: ["Дождь", "🌧️"],
    65: ["Сильный дождь", "🌧️"],
    66: ["Ледяной дождь", "🌧️"],
    67: ["Ледяной дождь", "🌧️"],
    71: ["Небольшой снег", "🌨️"],
    73: ["Снег", "🌨️"],
    75: ["Сильный снег", "❄️"],
    77: ["Снежная крупа", "🌨️"],
    80: ["Ливень", "🌦️"],
    81: ["Ливень", "🌧️"],
    82: ["Сильный ливень", "⛈️"],
    85: ["Снегопад", "🌨️"],
    86: ["Сильный снегопад", "❄️"],
    95: ["Гроза", "⛈️"],
    96: ["Гроза с градом", "⛈️"],
    99: ["Сильная гроза", "⛈️"]
  };

  function describe(code) {
    return CODES[code] || ["—", "🌡️"];
  }

  function cacheKey(lat, lon) {
    return Number(lat).toFixed(2) + "," + Number(lon).toFixed(2);
  }

  function avg(arr) {
    if (!arr.length) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  }

  function r1(v) {
    return Math.round(v * 10) / 10;
  }

  function r2(v) {
    return Math.round(v * 100) / 100;
  }

  // При запросе нескольких моделей Open-Meteo добавляет к именам суффиксы
  // (_ecmwf_ifs025, _icon_seamless, _gfs_seamless). Без моделей — простые имена.
  // Важно: сравниваем суффикс с известными моделями, чтобы precipitation
  // не захватывал precipitation_probability.
  function keysFor(obj, name) {
    if (!obj) return [];
    const keys = [];
    MODELS.forEach((m) => {
      const k = name + "_" + m;
      if (Array.isArray(obj[k])) keys.push(k);
    });
    if (keys.length) return keys;
    if (Array.isArray(obj[name])) return [name];
    return [];
  }

  // Среднее по доступным моделям (для направления ветра — векторное среднее).
  function avgAt(obj, keys, i, circular) {
    if (!keys.length) return null;
    if (circular) {
      let sx = 0, sy = 0, cnt = 0;
      keys.forEach((k) => {
        const v = obj[k] && obj[k][i];
        if (v == null || isNaN(Number(v))) return;
        const rad = (Number(v) * Math.PI) / 180;
        sx += Math.cos(rad);
        sy += Math.sin(rad);
        cnt++;
      });
      if (!cnt) return null;
      let deg = (Math.atan2(sy, sx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      return Math.round(deg);
    }
    let sum = 0, cnt = 0;
    keys.forEach((k) => {
      const v = obj[k] && obj[k][i];
      if (v == null || isNaN(Number(v))) return;
      sum += Number(v);
      cnt++;
    });
    return cnt ? sum / cnt : null;
  }

  // Значение первой доступной модели (для кодов погоды, восхода и заката).
  function firstAt(obj, keys, i) {
    for (let j = 0; j < keys.length; j++) {
      const v = obj[keys[j]] && obj[keys[j]][i];
      if (v != null && v !== "") return v;
    }
    return null;
  }

  // Разброс между моделями (максимум минус минимум).
  function rangeAt(obj, keys, i) {
    if (!keys || keys.length < 2) return null;
    const vals = [];
    keys.forEach((k) => {
      const v = obj[k] && obj[k][i];
      if (v != null && !isNaN(Number(v))) vals.push(Number(v));
    });
    if (vals.length < 2) return null;
    return Math.max.apply(null, vals) - Math.min.apply(null, vals);
  }

  function build(data) {
    const hourly = data.hourly || {};
    const times = hourly.time || [];
    const n = times.length;
    const H = {};
    [
      "temperature_2m", "relative_humidity_2m", "dew_point_2m", "pressure_msl", "surface_pressure",
      "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m", "cloud_cover", "precipitation",
      "precipitation_probability", "snow_depth", "visibility", "thunderstorm_probability", "weather_code"
    ].forEach((name) => {
      H[name] = keysFor(hourly, name);
    });

    const tempArr = new Array(n);
    const pressArr = new Array(n);
    const pmslArr = new Array(n);
    const precipArr = new Array(n);
    const spreadArr = new Array(n);
    for (let i = 0; i < n; i++) {
      tempArr[i] = avgAt(hourly, H.temperature_2m, i);
      pmslArr[i] = avgAt(hourly, H.pressure_msl, i);
      const sp = avgAt(hourly, H.surface_pressure, i);
      // Основное давление — приземное (на уровне водоёма), в гПа.
      pressArr[i] = sp != null ? sp : pmslArr[i];
      precipArr[i] = avgAt(hourly, H.precipitation, i) || 0;
      const pKeys = H.surface_pressure.length > 1 ? H.surface_pressure : H.pressure_msl;
      const spreadHpa = rangeAt(hourly, pKeys, i);
      spreadArr[i] = spreadHpa == null ? null : r1(spreadHpa * 0.750061683);
    }

    // Префиксные суммы осадков — для скользящих окон 24/48 часов и прогноза на 3 часа.
    const prefix = [0];
    for (let i = 0; i < n; i++) prefix.push(prefix[i] + (precipArr[i] || 0));

    const dates = [];
    const dateIndex = {};
    const dayIdx = {};
    for (let i = 0; i < n; i++) {
      const date = times[i].slice(0, 10);
      if (dateIndex[date] === undefined) {
        dateIndex[date] = dates.length;
        dates.push(date);
        dayIdx[date] = [];
      }
      dayIdx[date].push(i);
    }

    const mm = (v) => (v == null ? null : Number(v) * 0.750061683);
    const hours = [];
    for (let i = 0; i < n; i++) {
      const pNow = mm(pressArr[i]);
      const p6 = i >= 6 && pressArr[i - 6] != null && pNow != null ? mm(pressArr[i - 6]) : null;
      const p24 = i >= 24 && pressArr[i - 24] != null && pNow != null ? mm(pressArr[i - 24]) : null;
      const p3 = i >= 3 && pressArr[i - 3] != null && pNow != null ? mm(pressArr[i - 3]) : null;
      const pressureTrend = p6 != null ? r1(pNow - p6) : 0;
      const pressureDay = p24 != null ? r1(pNow - p24) : 0;
      const pressureTrend3 = p3 != null ? r1(pNow - p3) : 0;
      // Ускорение: насколько темп последних 3 часов отличается от средней скорости за 6 часов.
      const pressureAccel = p6 != null ? r1(pressureTrend3 - pressureTrend / 2) : 0;
      const pressureNext3 = i + 3 < n && pressArr[i + 3] != null && pNow != null ? r1(mm(pressArr[i + 3]) - pNow) : null;
      const rain24 = r1(prefix[i + 1] - prefix[Math.max(0, i - 23)]);
      const rain48 = r1(prefix[i + 1] - prefix[Math.max(0, i - 47)]);
      const rainNext3 = r1(prefix[Math.min(n, i + 4)] - prefix[i + 1]);
      const temp = tempArr[i];
      const windDir = avgAt(hourly, H.wind_direction_10m, i, true);
      hours.push({
        time: times[i],
        date: times[i].slice(0, 10),
        hour: Number(times[i].slice(11, 13)),
        air: temp == null ? null : r2(temp),
        pressure: pressArr[i],
        pressureMsl: pmslArr[i],
        pressureTrend: pressureTrend,
        pressureDay: pressureDay,
        pressureTrend3: pressureTrend3,
        pressureAccel: pressureAccel,
        pressureNext3: pressureNext3,
        rain24: rain24,
        rain48: rain48,
        rainNext3: rainNext3,
        spreadPress: spreadArr[i],
        humidity: avgAt(hourly, H.relative_humidity_2m, i),
        dew: avgAt(hourly, H.dew_point_2m, i),
        wind: avgAt(hourly, H.wind_speed_10m, i),
        windDir: windDir,
        gust: avgAt(hourly, H.wind_gusts_10m, i),
        cloud: avgAt(hourly, H.cloud_cover, i),
        precip: r2(precipArr[i]),
        precipProb: avgAt(hourly, H.precipitation_probability, i),
        snowDepth: avgAt(hourly, H.snow_depth, i),
        visibility: (() => {
          const v = avgAt(hourly, H.visibility, i);
          return v == null ? null : Math.round(v);
        })(),
        stormProb: (() => {
          const v = avgAt(hourly, H.thunderstorm_probability, i);
          return v == null ? null : r1(v);
        })(),
        code: Number(firstAt(hourly, H.weather_code, i) || 0)
      });
    }

    const daily = data.daily || {};
    const D = {};
    [
      "sunrise", "sunset", "temperature_2m_max", "temperature_2m_min",
      "weather_code", "precipitation_sum", "wind_speed_10m_max"
    ].forEach((name) => {
      D[name] = keysFor(daily, name);
    });
    // Строки daily сопоставляем с датами по времени, а не по порядку:
    // набор дней в hourly и daily может отличаться.
    const dailyIndex = {};
    (daily.time || []).forEach((t, idx) => {
      dailyIndex[String(t).slice(0, 10)] = idx;
    });
    const days = dates.map((date, i) => {
      const di = dailyIndex[date] != null ? dailyIndex[date] : i;
      const srRaw = firstAt(daily, D.sunrise, di);
      const ssRaw = firstAt(daily, D.sunset, di);
      const sunrise = srRaw ? String(srRaw).slice(11, 16) : "07:00";
      const sunset = ssRaw ? String(ssRaw).slice(11, 16) : "19:00";
      const idx = dayIdx[date] || [];
      const temps = idx.map((j) => tempArr[j]).filter((v) => v != null);
      let airMin = avgAt(daily, D.temperature_2m_min, di);
      let airMax = avgAt(daily, D.temperature_2m_max, di);
      if (airMin == null) airMin = temps.length ? Math.min.apply(null, temps) : null;
      if (airMax == null) airMax = temps.length ? Math.max.apply(null, temps) : null;
      const codeRaw = firstAt(daily, D.weather_code, di);
      let precipSum = avgAt(daily, D.precipitation_sum, di);
      if (precipSum == null) precipSum = idx.reduce((s, j) => s + (precipArr[j] || 0), 0);
      const pVals = [];
      D.precipitation_sum.forEach((k) => {
        const v = daily[k] && daily[k][di];
        if (v != null && !isNaN(Number(v))) pVals.push(Number(v));
      });
      const spreadPrecip = pVals.length > 1 ? r1(Math.max.apply(null, pVals) - Math.min.apply(null, pVals)) : null;
      const spreads = idx.map((j) => spreadArr[j]).filter((v) => v != null);
      const spreadPress = spreads.length ? r1(avg(spreads)) : null;
      const snowVals = idx.map((j) => hours[j].snowDepth).filter((v) => v != null && !isNaN(Number(v)));
      const stormVals = idx.map((j) => hours[j].stormProb).filter((v) => v != null && !isNaN(Number(v)));
      const tempSpreads = idx.map((j) => rangeAt(hourly, H.temperature_2m, j)).filter((v) => v != null && !isNaN(v));
      const windSpreads = idx.map((j) => rangeAt(hourly, H.wind_speed_10m, j)).filter((v) => v != null && !isNaN(v));
      return {
        date: date,
        airMin: airMin == null ? null : r1(airMin),
        airMax: airMax == null ? null : r1(airMax),
        code: codeRaw != null ? Number(codeRaw) : 1,
        precipSum: r1(precipSum || 0),
        windMax: avgAt(daily, D.wind_speed_10m_max, di),
        sunrise: sunrise,
        sunset: sunset,
        spreadPress: spreadPress,
        spreadPrecip: spreadPrecip,
        snowMax: snowVals.length ? r2(Math.max.apply(null, snowVals)) : null,
        stormMax: stormVals.length ? r1(Math.max.apply(null, stormVals)) : null,
        spreadTemp: tempSpreads.length ? r1(avg(tempSpreads)) : null,
        spreadWind: windSpreads.length ? r1(avg(windSpreads)) : null
      };
    });

    const modelCount = MODELS.filter((m) => Array.isArray(hourly["temperature_2m_" + m])).length || (Array.isArray(hourly.temperature_2m) ? 1 : 0);

    return {
      v: CACHE_V,
      lat: data.latitude,
      lon: data.longitude,
      elevation: data.elevation != null ? Math.round(data.elevation) : null,
      timezone: data.timezone,
      models: modelCount,
      fetchedAt: Date.now(),
      hours: hours,
      days: days
    };
  }

  async function load(lat, lon, options) {
    const opts = options || {};
    const key = cacheKey(lat, lon);
    const raw = K.store.getWeatherCache(key);
    const cached = raw && raw.v === CACHE_V ? raw : null;
    if (!opts.force && cached && Date.now() - cached.fetchedAt < TTL) {
      return Object.assign({ stale: false }, cached);
    }
    const url =
      "https://api.open-meteo.com/v1/forecast?latitude=" + Number(lat).toFixed(4) +
      "&longitude=" + Number(lon).toFixed(4) +
      "&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m,cloud_cover,precipitation,precipitation_probability,snow_depth,visibility,thunderstorm_probability,weather_code" +
      "&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,wind_speed_10m_max" +
      "&models=" + MODELS.join(",") +
      "&timezone=Europe%2FMinsk&wind_speed_unit=ms&past_days=7&forecast_days=7";
    try {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      let timer = null;
      try {
        if (ctrl) timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT);
        const res = await fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined });
        if (!res.ok) throw new Error("Сервис погоды ответил " + res.status);
        const data = await res.json();
        const model = build(data);
        K.store.setWeatherCache(key, model);
        return Object.assign({ stale: false }, model);
      } finally {
        if (timer) clearTimeout(timer);
      }
    } catch (err) {
      const msg = err && err.name === "AbortError" ? "Сервис погоды не ответил вовремя" : String((err && err.message) || err);
      if (cached) {
        return Object.assign({ stale: true, error: msg }, cached);
      }
      throw new Error(msg);
    }
  }

  function compass(deg) {
    if (deg == null || isNaN(deg)) return "—";
    const names = ["С", "СВ", "В", "ЮВ", "Ю", "ЮЗ", "З", "СЗ"];
    return names[Math.round(deg / 45) % 8];
  }

  // Справочная оценка волны на открытой воде по ветру и площади водоёма
  // (формула fetch-limited для разгона волны). В балл не входит.
  function waveEstimate(wind, area, flowing) {
    if (flowing) return null;
    const u = Number(wind);
    const a = Number(area);
    if (wind == null || area == null || !isFinite(u) || !isFinite(a) || u < 2 || a <= 0) return null;
    const g = 9.81;
    const fetchM = Math.sqrt(a * 1e6);
    const h = 0.0016 * ((u * u) / g) * Math.sqrt((g * fetchM) / (u * u));
    const rounded = Math.round(Math.max(0.05, Math.min(1.5, h)) * 10) / 10;
    return { h: rounded, fetchM: Math.round(fetchM) };
  }

  K.weather = { load: load, describe: describe, compass: compass, cacheKey: cacheKey, mmHg: mmHg, waveEstimate: waveEstimate };
})();
