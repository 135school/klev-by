(function () {
  const K = (window.Klev = window.Klev || {});
  const KEYS = {
    customWaters: "klev.waters.v1",
    diary: "klev.diary.v1",
    favorites: "klev.favorites.v1",
    weather: "klev.weather.v1",
    prefs: "klev.prefs.v1",
    waterObs: "klev.waterobs.v1",
    levelObs: "klev.levelobs.v1",
    waterOverrides: "klev.waterover.v1",
    trips: "klev.trips.v1",
    feedback: "klev.feedback.v1",
    plans: "klev.plans.v1",
    migr: "klev.migr.v1"
  };

  const TRIP_RESULTS = ["none", "few", "many"];
  const VERDICTS = ["better", "as", "worse"];
  const LEVEL_VALUES = ["низкий", "обычный", "высокий", "прибывает", "падает"];
  const OBS_LIMIT = 60;

  // Поля профиля водоёма, которые можно уточнять у базовых водоёмов.
  const PROFILE_KEYS = ["depth", "avgDepth", "spotDepth", "flow", "clarity", "vegetation", "bottom", "level", "levelDate", "regulated", "bank", "features", "points"];

  function uid(prefix) {
    return (prefix || "id") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function write(key, value, quiet) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      if (!quiet) console.warn("Не удалось сохранить данные", e);
      return false;
    }
  }

  function getCustomWaters() {
    const list = read(KEYS.customWaters, []);
    return Array.isArray(list) ? list : [];
  }

  // Свой водоём при добавлении сразу попадает в избранное, чтобы его было
  // проще найти и сравнить с другими в разделе «Куда поехать».
  function addFavorite(id) {
    if (!id) return getFavorites();
    const list = getFavorites();
    if (list.indexOf(id) < 0) {
      list.push(id);
      setFavorites(list);
    }
    return list;
  }

  function saveCustomWater(water) {
    const list = getCustomWaters();
    const idx = list.findIndex((w) => w.id === water.id);
    const prepared = Object.assign({}, water, { custom: true, updatedAt: new Date().toISOString() });
    if (idx >= 0) list[idx] = Object.assign({}, list[idx], prepared);
    else {
      list.push(Object.assign({ createdAt: new Date().toISOString() }, prepared));
      addFavorite(prepared.id);
    }
    write(KEYS.customWaters, list);
    recordLevelObs(prepared.id, prepared.level, prepared.levelDate);
    return prepared;
  }

  function deleteCustomWater(id) {
    write(KEYS.customWaters, getCustomWaters().filter((w) => w.id !== id));
    if (!id) return;
    const obsAll = read(KEYS.waterObs, {});
    if (obsAll && typeof obsAll === "object" && obsAll[id]) {
      delete obsAll[id];
      write(KEYS.waterObs, obsAll);
    }
    const lvlAll = read(KEYS.levelObs, {});
    if (lvlAll && typeof lvlAll === "object" && lvlAll[id]) {
      delete lvlAll[id];
      write(KEYS.levelObs, lvlAll);
    }
  }

  // Уточнения профиля базовых водоёмов: { [waterId]: { depth, avgDepth, ... } }.
  function getWaterOverrides() {
    const all = read(KEYS.waterOverrides, {});
    return all && typeof all === "object" && !Array.isArray(all) ? all : {};
  }

  function getWaterOverride(id) {
    if (!id) return null;
    const all = getWaterOverrides();
    return all[id] ? all[id] : null;
  }

  function saveWaterOverride(id, patch) {
    if (!id || !patch) return null;
    const all = getWaterOverrides();
    const clean = {};
    PROFILE_KEYS.forEach((k) => {
      if (patch[k] !== undefined) clean[k] = patch[k];
    });
    all[id] = Object.assign({}, all[id] || {}, clean, { updatedAt: new Date().toISOString() });
    write(KEYS.waterOverrides, all);
    recordLevelObs(id, all[id].level, all[id].levelDate);
    return all[id];
  }

  function clearWaterOverride(id) {
    if (!id) return;
    const all = getWaterOverrides();
    delete all[id];
    write(KEYS.waterOverrides, all);
  }

  function getFavorites() {
    const list = read(KEYS.favorites, []);
    return Array.isArray(list) ? list : [];
  }

  function setFavorites(list) {
    write(KEYS.favorites, Array.from(new Set(list)));
  }

  function toggleFavorite(id) {
    const list = getFavorites();
    const next = list.includes(id) ? list.filter((x) => x !== id) : list.concat(id);
    setFavorites(next);
    return next;
  }

  // Однократная миграция: уже добавленные свои водоёмы попадают в избранное.
  // Если потом убрать свой водоём из избранного, при следующих запусках он не вернётся.
  function ensureCustomFavorites() {
    try {
      if (localStorage.getItem(KEYS.migr)) return false;
      const before = getFavorites();
      const merged = new Set(before);
      getCustomWaters().forEach((w) => {
        if (w && w.id) merged.add(w.id);
      });
      const next = Array.from(merged);
      if (next.length !== before.length) setFavorites(next);
      localStorage.setItem(KEYS.migr, "1");
      return next.length !== before.length;
    } catch (e) {
      return false;
    }
  }

  function getDiary() {
    const list = read(KEYS.diary, []);
    if (!Array.isArray(list)) return [];
    return list.slice().sort((a, b) => String(b.datetime).localeCompare(String(a.datetime)));
  }

  function addDiaryEntry(entry) {
    const list = getDiary();
    const item = Object.assign({ id: uid("catch"), createdAt: new Date().toISOString() }, entry);
    list.push(item);
    write(KEYS.diary, list);
    return item;
  }

  function updateDiaryEntry(entry) {
    const list = getDiary();
    const idx = list.findIndex((e) => e.id === entry.id);
    if (idx >= 0) list[idx] = Object.assign({}, list[idx], entry, { updatedAt: new Date().toISOString() });
    write(KEYS.diary, list);
    return entry;
  }

  function deleteDiaryEntry(id) {
    write(KEYS.diary, getDiary().filter((e) => e.id !== id));
  }

  // Выезды (в том числе пустые) — основа для будущей калибровки прогноза.
  function cleanTrip(trip) {
    const out = {
      date: String(trip.date || ""),
      waterId: String(trip.waterId || ""),
      from: String(trip.from || ""),
      to: String(trip.to || ""),
      target: String(trip.target || ""),
      result: TRIP_RESULTS.indexOf(trip.result) >= 0 ? trip.result : "few",
      verdict: VERDICTS.indexOf(trip.verdict) >= 0 ? trip.verdict : "",
      note: String(trip.note || "").slice(0, 300)
    };
    return out;
  }

  function getTrips() {
    const list = read(KEYS.trips, []);
    if (!Array.isArray(list)) return [];
    return list.slice().sort((a, b) => {
      const d = String(b.date || "").localeCompare(String(a.date || ""));
      return d !== 0 ? d : String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
  }

  function addTrip(trip) {
    const list = read(KEYS.trips, []);
    const arr = Array.isArray(list) ? list : [];
    const item = Object.assign({ id: uid("trip"), createdAt: new Date().toISOString() }, cleanTrip(trip));
    arr.push(item);
    write(KEYS.trips, arr);
    return item;
  }

  function updateTrip(trip) {
    const list = read(KEYS.trips, []);
    const arr = Array.isArray(list) ? list : [];
    const idx = arr.findIndex((t) => t.id === trip.id);
    const merged = Object.assign({}, arr[idx] || {}, cleanTrip(trip), { id: trip.id, updatedAt: new Date().toISOString() });
    if (idx >= 0) arr[idx] = merged;
    else arr.push(merged);
    write(KEYS.trips, arr);
    return merged;
  }

  function deleteTrip(id) {
    const list = read(KEYS.trips, []);
    const arr = Array.isArray(list) ? list : [];
    write(KEYS.trips, arr.filter((t) => t.id !== id));
  }

  // Планы выездов: чек-лист, дата, водоём, цель и время выезда.
  function cleanPlan(plan, prev) {
    const p = prev || {};
    const src = plan || {};
    const rawItems = src.items !== undefined ? src.items : p.items || [];
    const items = (Array.isArray(rawItems) ? rawItems : [])
      .filter((it) => it && typeof it === "object")
      .map((it) => ({
        id: String(it.id || uid("item")),
        text: String(it.text || "").trim().slice(0, 200),
        group: String(it.group || "Прочее").trim().slice(0, 40) || "Прочее",
        done: !!it.done
      }))
      .filter((it) => it.text);
    const dateRaw = String(src.date !== undefined ? src.date : p.date || "");
    const date = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : "";
    const depRaw = String(src.departure !== undefined ? src.departure : p.departure || "");
    const departure = /^([01]\d|2[0-3]):[0-5]\d$/.test(depRaw) ? depRaw : "";
    return {
      waterId: String(src.waterId !== undefined ? src.waterId : p.waterId || ""),
      date: date,
      fishId: String(src.fishId !== undefined ? src.fishId : p.fishId || ""),
      departure: departure,
      note: String(src.note !== undefined ? src.note : p.note || "").slice(0, 300),
      items: items
    };
  }

  function getPlans() {
    const list = read(KEYS.plans, []);
    if (!Array.isArray(list)) return [];
    return list.slice().sort((a, b) => {
      const d = String(b.date || "").localeCompare(String(a.date || ""));
      return d !== 0 ? d : String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
  }

  function getPlan(id) {
    if (!id) return null;
    return getPlans().filter((p) => p.id === id)[0] || null;
  }

  function addPlan(plan) {
    const clean = cleanPlan(plan);
    if (!clean.waterId || !clean.date) return null;
    const list = read(KEYS.plans, []);
    const arr = Array.isArray(list) ? list : [];
    const item = Object.assign({ id: uid("plan"), createdAt: new Date().toISOString() }, clean);
    arr.push(item);
    write(KEYS.plans, arr);
    return item;
  }

  function updatePlan(plan) {
    if (!plan || !plan.id) return null;
    const list = read(KEYS.plans, []);
    const arr = Array.isArray(list) ? list : [];
    const idx = arr.findIndex((p) => p.id === plan.id);
    if (idx < 0) return null;
    const merged = Object.assign({}, arr[idx], cleanPlan(plan, arr[idx]), {
      id: plan.id,
      updatedAt: new Date().toISOString()
    });
    arr[idx] = merged;
    write(KEYS.plans, arr);
    return merged;
  }

  function deletePlan(id) {
    const list = read(KEYS.plans, []);
    const arr = Array.isArray(list) ? list : [];
    write(KEYS.plans, arr.filter((p) => p.id !== id));
  }

  // Быстрая оценка «лучше / как обещали / хуже прогноза».
  function getFeedback() {
    const list = read(KEYS.feedback, []);
    if (!Array.isArray(list)) return [];
    return list.slice().sort((a, b) => {
      const d = String(b.date || "").localeCompare(String(a.date || ""));
      return d !== 0 ? d : String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
  }

  function findFeedback(date, waterId, fishId) {
    const key = fishId || "any";
    return getFeedback().filter((f) => f.date === date && f.waterId === waterId && (f.fishId || "any") === key)[0] || null;
  }

  function setFeedback(entry) {
    if (!entry || !entry.date || !entry.waterId) return null;
    const list = read(KEYS.feedback, []);
    const arr = Array.isArray(list) ? list : [];
    const fishId = entry.fishId || "any";
    const idx = arr.findIndex((f) => f.date === entry.date && f.waterId === entry.waterId && (f.fishId || "any") === fishId);
    if (VERDICTS.indexOf(entry.verdict) < 0) {
      if (idx >= 0) {
        arr.splice(idx, 1);
        write(KEYS.feedback, arr);
      }
      return null;
    }
    const now = new Date().toISOString();
    const predicted = entry.predicted && typeof entry.predicted === "object"
      ? {
          score: entry.predicted.score != null ? Number(entry.predicted.score) : null,
          bestFrom: entry.predicted.bestFrom != null ? Number(entry.predicted.bestFrom) : null,
          bestTo: entry.predicted.bestTo != null ? Number(entry.predicted.bestTo) : null
        }
      : null;
    if (idx >= 0) {
      arr[idx] = Object.assign({}, arr[idx], { verdict: entry.verdict, predicted: predicted || arr[idx].predicted || null, updatedAt: now });
      return write(KEYS.feedback, arr) ? arr[idx] : null;
    }
    const item = {
      id: uid("fb"),
      date: entry.date,
      waterId: entry.waterId,
      fishId: fishId,
      verdict: entry.verdict,
      predicted: predicted,
      createdAt: now
    };
    arr.push(item);
    return write(KEYS.feedback, arr) ? item : null;
  }

  function deleteFeedback(id) {
    const list = read(KEYS.feedback, []);
    const arr = Array.isArray(list) ? list : [];
    write(KEYS.feedback, arr.filter((f) => f.id !== id));
  }

  function getPrefs() {
    return read(KEYS.prefs, {});
  }

  function setPrefs(patch) {
    write(KEYS.prefs, Object.assign({}, getPrefs(), patch));
  }

  // Кэш погоды лежит одним ключом и занимает несколько мегабайт, поэтому
  // распарсенная карта держится в памяти, а при нехватке места запись
  // освобождает самые старые водоёмы (LRU по времени загрузки).
  const WEATHER_LIMIT = 24;
  let weatherMem = null;

  function weatherMap() {
    if (weatherMem) return weatherMem;
    const all = read(KEYS.weather, {});
    weatherMem = all && typeof all === "object" && !Array.isArray(all) ? all : {};
    return weatherMem;
  }

  function oldestWeatherKeys(all) {
    return Object.keys(all).sort((a, b) => ((all[a] && all[a].fetchedAt) || 0) - ((all[b] && all[b].fetchedAt) || 0));
  }

  function trimWeatherMap(all, limit) {
    const keys = oldestWeatherKeys(all);
    if (keys.length <= limit) return;
    keys.slice(0, keys.length - limit).forEach((k) => delete all[k]);
  }

  function getWeatherCache(key) {
    const all = weatherMap();
    return all && all[key] ? all[key] : null;
  }

  function setWeatherCache(key, value) {
    const all = weatherMap();
    if (value == null) delete all[key];
    else all[key] = value;
    trimWeatherMap(all, WEATHER_LIMIT);
    // При переполнении хранилища убираем самые старые записи и пробуем снова.
    while (Object.keys(all).length) {
      if (write(KEYS.weather, all, true)) return;
      const oldest = oldestWeatherKeys(all);
      const removeCount = Math.max(1, Math.ceil(oldest.length / 4));
      oldest.slice(0, removeCount).forEach((k) => delete all[k]);
    }
    write(KEYS.weather, {}, true);
  }

  function clearWeatherCache() {
    weatherMem = {};
    write(KEYS.weather, {});
  }

  function cleanObsItem(obs) {
    if (!obs || typeof obs !== "object") return null;
    const temp = Number(obs.temp);
    const date = String(obs.date || "").slice(0, 10);
    if (obs.temp == null || obs.temp === "" || !isFinite(temp) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    return { temp: Math.round(temp * 10) / 10, date: date };
  }

  // История замеров воды: старый формат { temp, date } читается как один замер.
  function normalizeObsEntry(entry) {
    if (!entry || typeof entry !== "object") return null;
    const map = {};
    const add = (o) => {
      const item = cleanObsItem(o);
      if (item) map[item.date] = item;
    };
    if (Array.isArray(entry.history)) entry.history.forEach(add);
    add(entry);
    const list = Object.keys(map).sort().map((d) => map[d]).slice(-OBS_LIMIT);
    if (!list.length) return null;
    const last = list[list.length - 1];
    return { temp: last.temp, date: last.date, history: list };
  }

  function getAllWaterObs() {
    const all = read(KEYS.waterObs, {});
    const out = {};
    if (!all || typeof all !== "object" || Array.isArray(all)) return out;
    Object.keys(all).forEach((waterId) => {
      const entry = normalizeObsEntry(all[waterId]);
      if (entry) out[waterId] = entry;
    });
    return out;
  }

  function getWaterObs(waterId) {
    if (!waterId) return null;
    const all = read(KEYS.waterObs, {});
    return all && typeof all === "object" ? normalizeObsEntry(all[waterId]) : null;
  }

  function getWaterObsHistory(waterId) {
    const entry = getWaterObs(waterId);
    return entry ? entry.history : [];
  }

  function setWaterObs(waterId, obs) {
    if (!waterId) return false;
    const all = read(KEYS.waterObs, {});
    const base = all && typeof all === "object" && !Array.isArray(all) ? all : {};
    if (!obs) {
      delete base[waterId];
      return write(KEYS.waterObs, base);
    }
    const item = cleanObsItem(obs);
    if (!item) return false;
    const entry = normalizeObsEntry(base[waterId]);
    const list = entry ? entry.history.slice() : [];
    const idx = list.findIndex((o) => o.date === item.date);
    if (idx >= 0) list[idx] = item;
    else list.push(item);
    list.sort((a, b) => a.date.localeCompare(b.date));
    const trimmed = list.slice(-OBS_LIMIT);
    const last = trimmed[trimmed.length - 1];
    base[waterId] = { temp: last.temp, date: last.date, history: trimmed };
    return write(KEYS.waterObs, base);
  }

  function removeWaterObs(waterId, date) {
    if (!waterId || !date) return false;
    const all = read(KEYS.waterObs, {});
    const base = all && typeof all === "object" && !Array.isArray(all) ? all : {};
    const entry = normalizeObsEntry(base[waterId]);
    if (!entry) return false;
    const list = entry.history.filter((o) => o.date !== date);
    if (!list.length) delete base[waterId];
    else {
      const last = list[list.length - 1];
      base[waterId] = { temp: last.temp, date: last.date, history: list };
    }
    return write(KEYS.waterObs, base);
  }

  // История наблюдений уровня: [{ date, level }] по водоёму.
  function normalizeLevelList(list) {
    const map = {};
    (Array.isArray(list) ? list : []).forEach((item) => {
      if (!item || typeof item !== "object") return;
      const date = String(item.date || "").slice(0, 10);
      const level = String(item.level || "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || LEVEL_VALUES.indexOf(level) < 0) return;
      map[date] = { date: date, level: level };
    });
    return Object.keys(map).sort().map((d) => map[d]).slice(-OBS_LIMIT);
  }

  function getLevelObsMap() {
    const all = read(KEYS.levelObs, {});
    const out = {};
    if (!all || typeof all !== "object" || Array.isArray(all)) return out;
    Object.keys(all).forEach((waterId) => {
      const list = normalizeLevelList(all[waterId]);
      if (list.length) out[waterId] = list;
    });
    return out;
  }

  function getLevelObs(waterId) {
    if (!waterId) return [];
    const all = read(KEYS.levelObs, {});
    return normalizeLevelList(all && all[waterId]);
  }

  function recordLevelObs(waterId, level, date) {
    const d = String(date || "").slice(0, 10);
    const lv = String(level || "");
    if (!waterId || !/^\d{4}-\d{2}-\d{2}$/.test(d) || LEVEL_VALUES.indexOf(lv) < 0) return false;
    const all = read(KEYS.levelObs, {});
    const base = all && typeof all === "object" && !Array.isArray(all) ? all : {};
    const list = normalizeLevelList(base[waterId]);
    const idx = list.findIndex((o) => o.date === d);
    if (idx >= 0) list[idx] = { date: d, level: lv };
    else list.push({ date: d, level: lv });
    list.sort((a, b) => a.date.localeCompare(b.date));
    base[waterId] = list.slice(-OBS_LIMIT);
    return write(KEYS.levelObs, base);
  }

  function exportAll() {
    return {
      app: "klev-by",
      version: 1,
      exportedAt: new Date().toISOString(),
      diary: getDiary(),
      trips: getTrips(),
      plans: getPlans(),
      feedback: getFeedback(),
      customWaters: getCustomWaters(),
      waterOverrides: getWaterOverrides(),
      favorites: getFavorites(),
      waterObs: getAllWaterObs(),
      levelObs: getLevelObsMap()
    };
  }

  function importAll(payload) {
    if (!payload || typeof payload !== "object") throw new Error("Файл не похож на резервную копию Клёв.");
    const result = { diary: 0, trips: 0, plans: 0, feedback: 0, waters: 0, favorites: 0 };
    if (Array.isArray(payload.customWaters)) {
      const current = getCustomWaters();
      const byId = new Map(current.map((w) => [w.id, w]));
      payload.customWaters.forEach((w) => {
        if (!w || !w.id || !w.name) return;
        if (!byId.has(w.id)) {
          byId.set(w.id, Object.assign({}, w, { custom: true }));
          addFavorite(w.id);
          result.waters++;
        }
      });
      write(KEYS.customWaters, Array.from(byId.values()));
    }
    if (Array.isArray(payload.diary)) {
      const current = getDiary();
      const ids = new Set(current.map((e) => e.id));
      payload.diary.forEach((e) => {
        if (!e || !e.id || ids.has(e.id)) return;
        current.push(e);
        ids.add(e.id);
        result.diary++;
      });
      write(KEYS.diary, current);
    }
    if (Array.isArray(payload.trips)) {
      const current = read(KEYS.trips, []);
      const arr = Array.isArray(current) ? current : [];
      const ids = new Set(arr.map((t) => t.id));
      payload.trips.forEach((t) => {
        if (!t || !t.id || !t.date || ids.has(t.id)) return;
        const clean = Object.assign({}, cleanTrip(t), { id: t.id, createdAt: t.createdAt || new Date().toISOString() });
        arr.push(clean);
        ids.add(t.id);
        result.trips++;
      });
      write(KEYS.trips, arr);
    }
    if (Array.isArray(payload.plans)) {
      const current = read(KEYS.plans, []);
      const arr = Array.isArray(current) ? current : [];
      const ids = new Set(arr.map((p) => p.id));
      payload.plans.forEach((p) => {
        if (!p || !p.id || !p.waterId || !p.date || ids.has(p.id)) return;
        const clean = Object.assign({}, cleanPlan(p), {
          id: p.id,
          createdAt: p.createdAt || new Date().toISOString()
        });
        if (!clean.date) return;
        arr.push(clean);
        ids.add(p.id);
        result.plans++;
      });
      write(KEYS.plans, arr);
    }
    if (Array.isArray(payload.feedback)) {
      const current = read(KEYS.feedback, []);
      const arr = Array.isArray(current) ? current : [];
      const ids = new Set(arr.map((f) => f.id));
      payload.feedback.forEach((f) => {
        if (!f || !f.id || !f.date || !f.waterId || VERDICTS.indexOf(f.verdict) < 0 || ids.has(f.id)) return;
        const predicted = f.predicted && typeof f.predicted === "object"
          ? {
              score: f.predicted.score != null ? Number(f.predicted.score) : null,
              bestFrom: f.predicted.bestFrom != null ? Number(f.predicted.bestFrom) : null,
              bestTo: f.predicted.bestTo != null ? Number(f.predicted.bestTo) : null
            }
          : null;
        arr.push({
          id: f.id,
          date: String(f.date),
          waterId: String(f.waterId),
          fishId: f.fishId || "any",
          verdict: f.verdict,
          predicted: predicted,
          createdAt: f.createdAt || new Date().toISOString()
        });
        ids.add(f.id);
        result.feedback++;
      });
      write(KEYS.feedback, arr);
    }
    if (payload.waterOverrides && typeof payload.waterOverrides === "object") {
      const current = getWaterOverrides();
      Object.keys(payload.waterOverrides).forEach((waterId) => {
        const patch = payload.waterOverrides[waterId];
        if (!patch || typeof patch !== "object") return;
        const clean = {};
        PROFILE_KEYS.forEach((k) => {
          if (patch[k] !== undefined) clean[k] = patch[k];
        });
        current[waterId] = Object.assign({}, current[waterId] || {}, clean);
      });
      write(KEYS.waterOverrides, current);
    }
    if (Array.isArray(payload.favorites)) {
      const merged = new Set(getFavorites().concat(payload.favorites));
      result.favorites = merged.size;
      setFavorites(Array.from(merged));
    }
    if (payload.waterObs && typeof payload.waterObs === "object") {
      const current = read(KEYS.waterObs, {});
      const base = current && typeof current === "object" && !Array.isArray(current) ? current : {};
      Object.keys(payload.waterObs).forEach((waterId) => {
        const incoming = normalizeObsEntry(payload.waterObs[waterId]);
        if (!incoming) return;
        const existing = normalizeObsEntry(base[waterId]);
        const map = {};
        (existing ? existing.history : []).forEach((o) => {
          map[o.date] = o;
        });
        incoming.history.forEach((o) => {
          if (!map[o.date]) map[o.date] = o;
        });
        const list = Object.keys(map).sort().map((d) => map[d]).slice(-OBS_LIMIT);
        if (!list.length) return;
        const last = list[list.length - 1];
        base[waterId] = { temp: last.temp, date: last.date, history: list };
      });
      write(KEYS.waterObs, base);
    }
    if (payload.levelObs && typeof payload.levelObs === "object") {
      const current = read(KEYS.levelObs, {});
      const base = current && typeof current === "object" && !Array.isArray(current) ? current : {};
      Object.keys(payload.levelObs).forEach((waterId) => {
        const existing = normalizeLevelList(base[waterId]);
        const map = {};
        existing.forEach((o) => {
          map[o.date] = o;
        });
        normalizeLevelList(payload.levelObs[waterId]).forEach((o) => {
          if (!map[o.date]) map[o.date] = o;
        });
        const list = Object.keys(map).sort().map((d) => map[d]).slice(-OBS_LIMIT);
        if (list.length) base[waterId] = list;
      });
      write(KEYS.levelObs, base);
    }
    return result;
  }

  K.store = {
    uid,
    getCustomWaters,
    saveCustomWater,
    deleteCustomWater,
    getWaterOverrides,
    getWaterOverride,
    saveWaterOverride,
    clearWaterOverride,
    getFavorites,
    setFavorites,
    addFavorite,
    toggleFavorite,
    ensureCustomFavorites,
    getDiary,
    addDiaryEntry,
    updateDiaryEntry,
    deleteDiaryEntry,
    getTrips,
    addTrip,
    updateTrip,
    deleteTrip,
    getPlans,
    getPlan,
    addPlan,
    updatePlan,
    deletePlan,
    getFeedback,
    findFeedback,
    setFeedback,
    deleteFeedback,
    getPrefs,
    setPrefs,
    getWeatherCache,
    setWeatherCache,
    clearWeatherCache,
    getWaterObs,
    getWaterObsHistory,
    setWaterObs,
    removeWaterObs,
    getLevelObs,
    getLevelObsMap,
    recordLevelObs,
    exportAll,
    importAll
  };
})();
