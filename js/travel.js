// Дорога до водоёма: расстояние по прямой, оценка времени в пути
// и расчёт времени выезда к лучшему окну клёва.
(function () {
  const K = (window.Klev = window.Klev || {});

  const MINSK = { lat: 53.9023, lon: 27.5619, label: "Минск" };
  const EARTH_KM = 6371;

  function num(v) {
    const n = Number(v);
    return isFinite(n) ? n : null;
  }

  function home() {
    if (!K.store || !K.store.getPrefs) return null;
    const prefs = K.store.getPrefs();
    const h = prefs && prefs.home;
    if (!h || typeof h !== "object") return null;
    const lat = num(h.lat);
    const lon = num(h.lon);
    if (lat == null || lon == null) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat: lat, lon: lon, label: String(h.label || "Дом") };
  }

  function setHome(value) {
    if (!value) {
      K.store.setPrefs({ home: null });
      return null;
    }
    const lat = num(value.lat);
    const lon = num(value.lon);
    if (lat == null || lon == null) return null;
    const clean = { lat: lat, lon: lon, label: String(value.label || "Дом") };
    K.store.setPrefs({ home: clean });
    return clean;
  }

  function distanceKm(a, b) {
    if (!a || !b) return null;
    const la1 = num(a.lat);
    const lo1 = num(a.lon);
    const la2 = num(b.lat);
    const lo2 = num(b.lon);
    if (la1 == null || lo1 == null || la2 == null || lo2 == null) return null;
    const toRad = function (d) { return (d * Math.PI) / 180; };
    const dLat = toRad(la2 - la1);
    const dLon = toRad(lo2 - lo1);
    const s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(la1)) * Math.cos(toRad(la2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(s)));
  }

  // Оценка времени в пути: по прямой с коэффициентом извилистости,
  // средней скоростью по расстоянию и небольшим запасом на сборы.
  function minutesFor(km) {
    if (km == null || !isFinite(km)) return null;
    const road = Math.max(0.5, km * 1.25);
    // Плавная оценка скорости: чем дальше, тем больше трассовой езды.
    const speed = 24 + Math.min(56, Math.sqrt(Math.max(0, km)) * 7);
    return Math.max(5, Math.round((road / speed) * 60 + 6));
  }

  function formatKm(km) {
    if (km == null || !isFinite(km)) return "";
    if (km < 1) return Math.round(km * 1000) + " м";
    if (km < 10) return String(Math.round(km * 10) / 10).replace(".", ",") + " км";
    return Math.round(km) + " км";
  }

  function formatMinutes(min) {
    const m = Math.max(0, Math.round(Number(min) || 0));
    if (m < 60) return m + " мин";
    const h = Math.floor(m / 60);
    const rest = m % 60;
    return rest ? h + " ч " + rest + " мин" : h + " ч";
  }

  function formatClock(totalMinutes) {
    const m = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  }

  // Время выезда, чтобы приехать к началу лучшего окна с запасом 15 минут.
  function departure(win, minutes) {
    if (!win || win.startHour == null) return "";
    const travel = Math.max(0, Math.round(Number(minutes) || 0));
    const raw = Number(win.startHour) * 60 - travel - 15;
    const previous = raw < 0;
    const clock = formatClock(raw);
    return (previous ? "накануне в " : "в ") + clock;
  }

  function forWater(water, h) {
    if (!water) return null;
    const base = h || home();
    if (!base) return null;
    const km = distanceKm(base, water);
    if (km == null) return null;
    const minutes = minutesFor(km);
    return {
      km: Math.round(km * 10) / 10,
      kmText: formatKm(km),
      minutes: minutes,
      minutesText: formatMinutes(minutes)
    };
  }

  K.travel = {
    MINSK: MINSK,
    home: home,
    setHome: setHome,
    distanceKm: distanceKm,
    minutesFor: minutesFor,
    formatKm: formatKm,
    formatMinutes: formatMinutes,
    formatClock: formatClock,
    departure: departure,
    forWater: forWater
  };
})();
