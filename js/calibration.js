// Личная точность прогноза: собирает оценки клёва и выезды, считает
// систематическое завышение или занижение балла отдельно для водоёма целиком
// и для оценок по конкретному виду.
(function () {
  const K = (window.Klev = window.Klev || {});
  const UI = K.ui;

  const SIGN = { better: 1, as: 0, worse: -1 };
  const MIN_N = 3;
  const MAX_BIAS = 12;
  const ANY = "any";
  const VERDICT_LABEL = { better: "Лучше прогноза", as: "Как обещали", worse: "Хуже прогноза" };

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function enabled() {
    const prefs = K.store.getPrefs();
    return prefs.calibration !== false;
  }

  function setEnabled(value) {
    K.store.setPrefs({ calibration: !!value });
  }

  function normFish(fishId) {
    return fishId && fishId !== ANY ? String(fishId) : ANY;
  }

  function weightOf(signal) {
    if (signal.source === "trip") return 0.8;
    const predicted = signal.predicted;
    if (predicted == null || isNaN(predicted)) return 1;
    return 0.6 + Math.min(1, Math.abs(predicted - 50) / 50);
  }

  // Оценки прогноза и выезды с оценкой «лучше / как обещали / хуже».
  // Один сигнал на сочетание «дата + водоём + вид»; если за день и водоём
  // уже есть оценка с экрана прогноза, выезд с оценкой не считается вторым сигналом.
  function signals() {
    const out = [];
    const seen = {};
    const daysWithFeedback = {};
    function add(item) {
      const fishId = normFish(item.fishId);
      const key = item.date + "|" + item.waterId + "|" + fishId;
      if (!item.date || !item.waterId || seen[key]) return;
      seen[key] = true;
      item.fishId = fishId;
      item.sign = SIGN[item.verdict];
      item.weight = weightOf(item);
      out.push(item);
    }
    K.store.getFeedback().forEach(function (f) {
      if (!f || SIGN[f.verdict] === undefined) return;
      const date = String(f.date || "");
      const waterId = String(f.waterId || "");
      if (date && waterId) daysWithFeedback[date + "|" + waterId] = true;
      add({
        date: date,
        waterId: waterId,
        fishId: normFish(f.fishId),
        verdict: f.verdict,
        predicted: f.predicted && f.predicted.score != null ? Number(f.predicted.score) : null,
        source: "feedback"
      });
    });
    K.store.getTrips().forEach(function (t) {
      if (!t || SIGN[t.verdict] === undefined) return;
      const date = String(t.date || "");
      const waterId = String(t.waterId || "");
      if (daysWithFeedback[date + "|" + waterId]) return;
      add({
        date: date,
        waterId: waterId,
        fishId: ANY,
        verdict: t.verdict,
        predicted: null,
        source: "trip"
      });
    });
    out.sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
    return out;
  }

  function biasFor(list) {
    const n = list.length;
    if (!n) return { n: 0, bias: 0, raw: 0, enough: false };
    let sum = 0;
    let weight = 0;
    list.forEach(function (s) {
      sum += s.sign * s.weight;
      weight += s.weight;
    });
    const raw = weight ? (sum / (weight + 2)) * 14 : 0;
    const bias = n >= MIN_N ? clamp(Math.round(raw), -MAX_BIAS, MAX_BIAS) : 0;
    return { n: n, bias: bias, raw: Math.round(raw * 10) / 10, enough: n >= MIN_N };
  }

  // Поправка для отдельного набора оценок: "any" — водоём целиком,
  // иначе — оценки по конкретному виду.
  function forScope(waterId, fishId) {
    const scope = normFish(fishId);
    if (!waterId) return { n: 0, bias: 0, raw: 0, enough: false, applied: false, fishId: scope };
    const list = signals().filter(function (s) {
      return s.waterId === waterId && s.fishId === scope;
    });
    const b = biasFor(list);
    return {
      n: b.n,
      bias: b.bias,
      raw: b.raw,
      enough: b.enough,
      applied: enabled() && b.enough && b.bias !== 0,
      fishId: scope
    };
  }

  // Поправка к баллу дня водоёма целиком (оценки «по водоёму» и выезды).
  function forWater(waterId) {
    return forScope(waterId, ANY);
  }

  // Поправка к прогнозу конкретного вида (только оценки этого вида).
  function forSpecies(waterId, fishId) {
    return forScope(waterId, fishId);
  }

  // Поправка к баллу дня. Без fishId (или fishId = "any") — по водоёму целиком,
  // с fishId — по оценкам этого вида. Работает при включённой калибровке
  // и хотя бы трёх оценках в соответствующем наборе.
  function adjust(score, waterId, fishId) {
    if (score == null || !waterId) return score;
    const c = forScope(waterId, fishId);
    if (!c.applied) return score;
    return clamp(Math.round(Number(score) + c.bias), 1, 99);
  }

  function monthLabel(key) {
    const k = String(key || "");
    if (!/^\d{4}-\d{2}$/.test(k)) return "Без даты";
    const month = Number(k.slice(5, 7)) - 1;
    const names = K.forecast && K.forecast.MONTHS ? K.forecast.MONTHS : [];
    return (names[month] || k) + " " + k.slice(0, 4);
  }

  function summary() {
    const list = signals();
    const agg = list.filter(function (s) { return s.fishId === ANY; });
    const b = biasFor(agg);
    const counts = { better: 0, as: 0, worse: 0 };
    list.forEach(function (s) {
      counts[s.verdict] += 1;
    });

    // По водоёмам показываем ту поправку, которая применяется к баллу дня:
    // оценки водоёма целиком и выезды.
    const waterMap = {};
    agg.forEach(function (s) {
      if (!waterMap[s.waterId]) waterMap[s.waterId] = [];
      waterMap[s.waterId].push(s);
    });
    const byWater = Object.keys(waterMap)
      .map(function (id) {
        const arr = waterMap[id];
        const wb = biasFor(arr);
        return {
          id: id,
          name: UI.waterName(id),
          n: arr.length,
          hits: arr.filter(function (s) { return s.verdict === "as"; }).length,
          bias: wb.bias,
          enough: wb.enough
        };
      })
      .sort(function (a, b2) {
        return b2.n - a.n || String(a.name).localeCompare(String(b2.name), "ru");
      });

    const monthMap = {};
    list.forEach(function (s) {
      const key = /^\d{4}-\d{2}/.test(String(s.date)) ? String(s.date).slice(0, 7) : "";
      if (!monthMap[key]) monthMap[key] = [];
      monthMap[key].push(s);
    });
    const byMonth = Object.keys(monthMap)
      .sort(function (a, b2) { return b2.localeCompare(a); })
      .map(function (key) {
        const arr = monthMap[key];
        const mb = biasFor(arr);
        return {
          key: key,
          label: monthLabel(key),
          n: arr.length,
          hits: arr.filter(function (s) { return s.verdict === "as"; }).length,
          bias: mb.bias
        };
      });

    const trips = K.store.getTrips();
    const empty = trips.filter(function (t) { return t.result === "none"; }).length;
    return {
      n: list.length,
      aggN: agg.length,
      counts: counts,
      bias: b.bias,
      raw: b.raw,
      enough: b.enough,
      hitRate: list.length ? Math.round((counts.as / list.length) * 100) : 0,
      byWater: byWater,
      byMonth: byMonth,
      recent: list.slice(0, 8),
      trips: trips.length,
      empty: empty,
      emptyPct: trips.length ? Math.round((empty / trips.length) * 100) : 0,
      enabled: enabled(),
      verdictLabel: VERDICT_LABEL
    };
  }

  K.calibration = {
    MIN_N: MIN_N,
    MAX_BIAS: MAX_BIAS,
    signals: signals,
    biasFor: biasFor,
    forScope: forScope,
    forWater: forWater,
    forSpecies: forSpecies,
    adjust: adjust,
    summary: summary,
    enabled: enabled,
    setEnabled: setEnabled,
    verdictLabel: VERDICT_LABEL
  };
})();
