// Общие помощники интерфейса.
(function () {
  const K = (window.Klev = window.Klev || {});
  const BASE = (window.WATERS || []).map((w) => Object.assign({}, w, { custom: false }));

  const TYPE_LABEL = {
    "озеро": "Озеро",
    "водохранилище": "Водохранилище",
    "река": "Река",
    "малая река": "Малая река",
    "пруд": "Пруд",
    "канал": "Канал",
    "другое": "Другое"
  };

  const GROUP_LABEL = {
    predator: "Хищник",
    peaceful: "Мирная рыба",
    bottom: "Донная рыба",
    salmonid: "Лососевые",
    invasive: "Чужеродный вид",
    sturgeon: "Осетровые",
    other: "Прочие"
  };

  const ICONS = {
    forecast: '<path d="M3 12h4l2.5-6 3.5 12 2.5-6H21"/>',
    map: '<path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    diary: '<path d="M6 3h10a2 2 0 0 1 2 2v16H8a2 2 0 0 1-2-2z"/><path d="M6 7h12M6 17h12"/>',
    fish: '<path d="M3 12c3.6-4.6 8.6-5.6 12.5-3L20 6.5v11L15.5 15C11.6 17.6 6.6 16.6 3 12z"/><circle cx="8.5" cy="11" r="1.1"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    star: '<path d="M12 3.5l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.9l6.1-.8z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.7"/><path d="M20 4v7h-7"/>',
    edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13"/>',
    download: '<path d="M12 4v11"/><path d="M8 11l4 4 4-4"/><path d="M5 19h14"/>',
    upload: '<path d="M12 20V9"/><path d="M8 13l4-4 4 4"/><path d="M5 5h14"/>',
    recipes: '<path d="M6 4h10a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
    route: '<circle cx="5" cy="18" r="1.7"/><circle cx="19" cy="6" r="1.7"/><path d="M7 18h6a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h8"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
    check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
    plan: '<path d="M7 4h10a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M9 9h6M9 13h6M9 17h4"/>'
  };

  function esc(value) {
    if (value == null) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function icon(name, cls) {
    const body = ICONS[name] || "";
    return '<svg class="ic ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg>";
  }

  function allWaters() {
    const overrides = K.store.getWaterOverrides ? K.store.getWaterOverrides() : {};
    const levelObs = K.store.getLevelObsMap ? K.store.getLevelObsMap() : {};
    const base = BASE.map((w) => {
      const o = overrides[w.id];
      const levelHistory = levelObs[w.id] || [];
      return o
        ? Object.assign({}, w, o, { custom: false, edited: true, levelHistory: levelHistory })
        : Object.assign({}, w, { custom: false, levelHistory: levelHistory });
    });
    const custom = K.store
      .getCustomWaters()
      .map((w) => Object.assign({ type: "озеро", fish: [], flow: "", clarity: "", vegetation: "", bottom: "", level: "", levelDate: "", bank: "", points: [] }, w, { custom: true, levelHistory: levelObs[w.id] || [] }));
    return base.concat(custom);
  }

  function getWater(id) {
    if (!id) return null;
    return allWaters().filter((w) => w.id === id)[0] || null;
  }

  function waterName(id) {
    const w = getWater(id);
    return w ? w.name : "Водоём удалён";
  }

  function typeLabel(type) {
    return TYPE_LABEL[type] || "Водоём";
  }

  function groupLabel(group) {
    return GROUP_LABEL[group] || "Рыба";
  }

  function fmtDate(dateStr) {
    const d = new Date(dateStr + "T12:00:00");
    return d.getDate() + " " + K.forecast.MONTHS[d.getMonth()] + ", " + K.forecast.WEEKDAYS[d.getDay()];
  }

  function fmtDateTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const date = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    return fmtDate(date) + ", " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }

  function scoreColor(score) {
    if (score >= 80) return "#157a43";
    if (score >= 65) return "#2f7d3a";
    if (score >= 50) return "#8a6a12";
    if (score >= 30) return "#a25a20";
    return "#a83c37";
  }

  function toast(message) {
    let node = document.getElementById("toast");
    if (!node) {
      node = document.createElement("div");
      node.id = "toast";
      node.className = "toast";
      document.body.appendChild(node);
    }
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(node._timer);
    node._timer = setTimeout(() => node.classList.remove("show"), 2600);
  }

  function download(filename, text, mime) {
    const blob = new Blob([text], { type: mime || "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 500);
  }

  function plural(n, one, few, many) {
    const num = Math.abs(Number(n) || 0) % 100;
    const last = num % 10;
    if (num > 10 && num < 20) return many;
    if (last === 1) return one;
    if (last >= 2 && last <= 4) return few;
    return many;
  }

  function count(n, one, few, many) {
    return Number(n) + " " + plural(n, one, few, many);
  }

  function debounce(fn, ms) {
    let timer;
    return function () {
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(null, args), ms || 200);
    };
  }

  function slug(text) {
    const map = { а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya" };
    return String(text || "")
      .toLowerCase()
      .split("")
      .map((ch) => (map[ch] !== undefined ? map[ch] : ch))
      .join("")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40);
  }

  K.ui = {
    esc: esc,
    icon: icon,
    allWaters: allWaters,
    getWater: getWater,
    waterName: waterName,
    typeLabel: typeLabel,
    groupLabel: groupLabel,
    fmtDate: fmtDate,
    fmtDateTime: fmtDateTime,
    scoreColor: scoreColor,
    toast: toast,
    plural: plural,
    count: count,
    download: download,
    debounce: debounce,
    slug: slug
  };
})();
