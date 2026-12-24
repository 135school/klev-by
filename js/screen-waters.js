// Экраны «Водоёмы»: список, карточка, добавление и редактирование.
(function () {
  const K = (window.Klev = window.Klev || {});
  const F = K.forecast;
  const UI = K.ui;
  const state = { query: "", type: "all", scope: "all", selectedFish: [] };

  const TYPES = [
    ["all", "Все"],
    ["озеро", "Озёра"],
    ["водохранилище", "Водохранилища"],
    ["река", "Реки"],
    ["малая река", "Малые реки"],
    ["пруд", "Пруды"],
    ["канал", "Каналы"]
  ];

  const SCOPES = [
    ["all", "Все"],
    ["fav", "Избранные"],
    ["my", "Мои"]
  ];

  const FORM_TYPES = ["озеро", "водохранилище", "река", "малая река", "пруд", "канал", "другое"];

  // Справочники для полей профиля водоёма.
  const FLOWS = ["", "стоячая", "слабое", "заметное"];
  const CLARITIES = ["", "прозрачная", "средняя", "мутная"];
  const VEGETATION = ["", "нет", "подводная трава", "тростник и рогоз", "кувшинки", "ряска", "смешанная"];
  const VEGETATION_LABEL = {
    "": "Не знаю",
    "нет": "Нет",
    "подводная трава": "Подводная трава",
    "тростник и рогоз": "Тростник и рогоз",
    "кувшинки": "Кувшинки",
    "ряска": "Ряска",
    "смешанная": "Смешанная"
  };
  const BOTTOMS = ["", "ил", "песчано-илистое", "песок", "камень", "глина"];
  const BOTTOM_LABEL = { "": "Не знаю", "ил": "Ил", "песчано-илистое": "Песчано-илистое", "песок": "Песок", "камень": "Камень", "глина": "Глина" };
  const LEVELS = ["", "низкий", "обычный", "высокий", "прибывает", "падает"];
  const LEVEL_LABEL = { "": "Не знаю", "низкий": "Низкий", "обычный": "Обычный", "высокий": "Высокий", "прибывает": "Прибывает", "падает": "Падает" };
  const BANKS = ["", "С", "СВ", "В", "ЮВ", "Ю", "ЮЗ", "З", "СЗ"];
  const BANK_LABEL = {
    "": "Не знаю",
    "С": "Север",
    "СВ": "Северо-восток",
    "В": "Восток",
    "ЮВ": "Юго-восток",
    "Ю": "Юг",
    "ЮЗ": "Юго-запад",
    "З": "Запад",
    "СЗ": "Северо-запад"
  };

  function capitalize(v) {
    return v ? v.charAt(0).toUpperCase() + v.slice(1) : "";
  }

  function selectField(label, name, options, labels, current) {
    return (
      '<label class="field"><span>' + label + '</span><select class="input" name="' + name + '">' +
      options
        .map((v) => {
          const text = labels && labels[v] != null ? labels[v] : capitalize(v) || "Не знаю";
          return '<option value="' + UI.esc(v) + '"' + ((current || "") === v ? " selected" : "") + ">" + UI.esc(text) + "</option>";
        })
        .join("") +
      "</select></label>"
    );
  }

  function numVal(v) {
    return v != null && v !== "" ? UI.esc(v) : "";
  }

  // Поля профиля: глубина, течение, прозрачность, растительность, дно, уровень воды,
  // дата замера уровня и признак регулируемого водоёма.
  function profileFieldsHtml(w) {
    const today = F.todayStr();
    const isReg = w.regulated != null ? !!w.regulated : w.type === "водохранилище";
    return (
      '<div class="field-row">' +
      '<label class="field"><span>Макс. глубина, м</span><input class="input" name="depth" type="number" step="0.1" min="0" max="60" inputmode="decimal" value="' + numVal(w.depth) + '" /></label>' +
      '<label class="field"><span>Средняя глубина, м</span><input class="input" name="avgDepth" type="number" step="0.1" min="0" max="60" inputmode="decimal" value="' + numVal(w.avgDepth) + '" /></label>' +
      "</div>" +
      '<div class="field-row">' +
      '<label class="field"><span>Глубина в точке ловли, м</span><input class="input" name="spotDepth" type="number" step="0.1" min="0" max="60" inputmode="decimal" placeholder="например, 2.5" value="' + numVal(w.spotDepth) + '" /></label>' +
      selectField("Течение", "flow", FLOWS, null, w.flow) +
      "</div>" +
      '<div class="field-row">' +
      selectField("Прозрачность", "clarity", CLARITIES, { "": "Не знаю", "прозрачная": "Прозрачная", "средняя": "Средняя", "мутная": "Мутная" }, w.clarity) +
      selectField("Растительность", "vegetation", VEGETATION, VEGETATION_LABEL, w.vegetation) +
      "</div>" +
      '<div class="field-row">' +
      selectField("Дно", "bottom", BOTTOMS, BOTTOM_LABEL, w.bottom) +
      selectField("Уровень воды", "level", LEVELS, LEVEL_LABEL, w.level) +
      "</div>" +
      '<div class="field-row">' +
      '<label class="field"><span>Дата замера уровня</span><input class="input" name="levelDate" type="date" max="' + UI.esc(today) + '" value="' + UI.esc(w.levelDate || "") + '" /></label>' +
      '<label class="field"><span>Уровень регулируется</span><select class="input" name="regulated">' +
      '<option value="0"' + (!isReg ? " selected" : "") + '>Нет</option>' +
      '<option value="1"' + (isReg ? " selected" : "") + '>Да (сбросы, подъём)</option>' +
      "</select></label>" +
      "</div>" +
      '<div class="field-row">' +
      selectField("Берег, с которого ловите", "bank", BANKS, BANK_LABEL, w.bank) +
      "</div>" +
      '<p class="muted small form-hint">Глубина (особенно в точке ловли), течение, прозрачность, растительность, дно, уровень воды и дата его замера помогают точнее оценить температуру воды и активность рыбы. Для регулируемых водохранилищ уровень зависит от сбросов и быстрее устаревает; дожди за 24–48 ч и ветер в берег учитываются автоматически. Берег нужен, чтобы учесть ветер в берег или с берега. Поля можно не заполнять.</p>'
    );
  }

  function pointRowHtml(p) {
    p = p || {};
    const bottoms = BOTTOMS.map((v) => '<option value="' + UI.esc(v) + '"' + ((p.bottom || "") === v ? " selected" : "") + ">" + UI.esc(BOTTOM_LABEL[v]) + "</option>").join("");
    return (
      '<div class="point-row" data-point>' +
      '<div class="point-head"><b>Точка</b><button type="button" class="btn small ghost point-remove">Убрать</button></div>' +
      '<label class="field"><span>Название</span><input class="input" data-p="name" maxlength="60" placeholder="например, Свал у острова" value="' + UI.esc(p.name || "") + '" /></label>' +
      '<div class="field-row">' +
      '<label class="field"><span>Широта</span><input class="input" data-p="lat" type="number" step="0.0001" min="-90" max="90" inputmode="decimal" placeholder="54.0030" value="' + numVal(p.lat) + '" /></label>' +
      '<label class="field"><span>Долгота</span><input class="input" data-p="lon" type="number" step="0.0001" min="-180" max="180" inputmode="decimal" placeholder="27.2840" value="' + numVal(p.lon) + '" /></label>' +
      "</div>" +
      '<div class="field-row">' +
      '<label class="field"><span>Глубина, м</span><input class="input" data-p="depth" type="number" step="0.1" min="0" max="60" inputmode="decimal" placeholder="2.5" value="' + numVal(p.depth) + '" /></label>' +
      '<label class="field"><span>Дно</span><select class="input" data-p="bottom">' + bottoms + "</select></label>" +
      "</div>" +
      '<label class="field"><span>Заметка</span><input class="input" data-p="note" maxlength="160" placeholder="ориентир, течение, трава…" value="' + UI.esc(p.note || "") + '" /></label>' +
      "</div>"
    );
  }

  function pointsFieldsHtml(points) {
    const list = Array.isArray(points) ? points : [];
    return (
      '<div class="field points-field"><span>Ключевые точки водоёма</span>' +
      '<div id="pointsList" class="points-edit">' + list.map(pointRowHtml).join("") + "</div>" +
      '<button type="button" class="btn small ghost" id="addPointBtn">' + UI.icon("plus") + " Добавить точку</button>" +
      '<p class="muted small form-hint">Координаты, глубина, дно и заметка о ключевых местах ловли. Точки сохраняются в профиле и показываются в карточке водоёма.</p>' +
      "</div>"
    );
  }

  function parsePoints(form) {
    const out = [];
    form.querySelectorAll("[data-point]").forEach((row) => {
      const val = (k) => {
        const el = row.querySelector('[data-p="' + k + '"]');
        return el ? String(el.value || "").trim() : "";
      };
      const name = val("name");
      const note = val("note");
      const latS = val("lat").replace(",", ".");
      const lonS = val("lon").replace(",", ".");
      const depS = val("depth").replace(",", ".");
      const bottom = val("bottom");
      if (!name && !note && latS === "" && lonS === "" && depS === "" && !bottom) return;
      const lat = latS === "" ? null : parseFloat(latS);
      const lon = lonS === "" ? null : parseFloat(lonS);
      const depth = depS === "" ? null : parseFloat(depS);
      out.push({
        name: name,
        lat: lat != null && !isNaN(lat) ? Math.round(lat * 10000) / 10000 : null,
        lon: lon != null && !isNaN(lon) ? Math.round(lon * 10000) / 10000 : null,
        depth: depth != null && !isNaN(depth) ? Math.max(0, Math.round(depth * 10) / 10) : null,
        bottom: bottom || "",
        note: note
      });
    });
    return out;
  }

  function validatePoints(points) {
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const label = p.name || "Точка " + (i + 1);
      if ((p.lat == null) !== (p.lon == null)) return "У точки «" + label + "» укажите обе координаты или оставьте их пустыми";
      if (p.lat != null && (p.lat < -90 || p.lat > 90)) return "У точки «" + label + "» проверьте широту";
      if (p.lon != null && (p.lon < -180 || p.lon > 180)) return "У точки «" + label + "» проверьте долготу";
    }
    return "";
  }

  function parseProfile(form) {
    const num = (name) => {
      const v = parseFloat(form.elements[name].value);
      return isNaN(v) ? null : Math.max(0, v);
    };
    return {
      depth: num("depth"),
      avgDepth: num("avgDepth"),
      spotDepth: num("spotDepth"),
      flow: form.elements.flow.value,
      clarity: form.elements.clarity.value,
      vegetation: form.elements.vegetation.value,
      bottom: form.elements.bottom.value,
      level: form.elements.level.value,
      levelDate: form.elements.levelDate ? form.elements.levelDate.value || "" : "",
      regulated: form.elements.regulated ? form.elements.regulated.value === "1" : false,
      bank: form.elements.bank ? form.elements.bank.value : "",
      points: parsePoints(form)
    };
  }

  function isDateStr(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
  }

  function profileStats(w) {
    const rows = [];
    if (w.depth) rows.push(["Глубина", "до " + w.depth + " м"]);
    if (w.avgDepth) rows.push(["Средняя глубина", w.avgDepth + " м"]);
    if (w.spotDepth) rows.push(["Глубина ловли", w.spotDepth + " м"]);
    if (w.flow) rows.push(["Течение", capitalize(w.flow)]);
    if (w.clarity) rows.push(["Прозрачность", capitalize(w.clarity)]);
    if (w.vegetation) rows.push(["Растительность", VEGETATION_LABEL[w.vegetation] || w.vegetation]);
    if (w.bottom) rows.push(["Дно", BOTTOM_LABEL[w.bottom] || w.bottom]);
    if (w.level) rows.push(["Уровень воды", (LEVEL_LABEL[w.level] || w.level) + (isDateStr(w.levelDate) ? " · замер " + UI.fmtDate(w.levelDate) : "")]);
    else if (isDateStr(w.levelDate)) rows.push(["Замер уровня", UI.fmtDate(w.levelDate) + " (уровень не указан)"]);
    const regulated = w.regulated != null ? !!w.regulated : w.type === "водохранилище";
    if (regulated) rows.push(["Уровень", "регулируемый (сбросы)"]);
    if (w.bank) rows.push(["Берег ловли", BANK_LABEL[w.bank] || w.bank]);
    return rows;
  }

  function pointCardHtml(p) {
    const parts = [];
    if (p.depth != null && p.depth !== "") parts.push("глубина " + UI.esc(p.depth) + " м");
    if (p.bottom) parts.push("дно: " + UI.esc(BOTTOM_LABEL[p.bottom] || p.bottom));
    const coords = p.lat != null && p.lon != null && !isNaN(Number(p.lat)) && !isNaN(Number(p.lon))
      ? Number(p.lat).toFixed(4) + ", " + Number(p.lon).toFixed(4)
      : "";
    return (
      '<div class="point-item">' +
      '<div class="point-title"><b>' + UI.esc(p.name || "Точка") + "</b>" +
      (coords ? '<span class="muted small">' + coords + "</span>" : "") + "</div>" +
      (parts.length ? '<div class="fish-tags">' + parts.join(" · ") + "</div>" : "") +
      (p.note ? '<p class="point-note">' + UI.esc(p.note) + "</p>" : "") +
      "</div>"
    );
  }

  function bindPointsEditor(el) {
    const form = el.querySelector("#waterForm");
    const list = el.querySelector("#pointsList");
    const add = el.querySelector("#addPointBtn");
    if (!form || !list || !add) return;
    add.addEventListener("click", () => {
      list.insertAdjacentHTML("beforeend", pointRowHtml({}));
      const rows = list.querySelectorAll(".point-row");
      const last = rows[rows.length - 1];
      const input = last && last.querySelector('[data-p="name"]');
      if (input) input.focus();
    });
    list.addEventListener("click", (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest(".point-remove") : null;
      if (!btn) return;
      const row = btn.closest(".point-row");
      if (row) row.remove();
    });
  }

  function matches(w) {
    if (state.scope === "my" && !w.custom) return false;
    if (state.scope === "fav" && K.store.getFavorites().indexOf(w.id) < 0) return false;
    if (state.type !== "all" && w.type !== state.type) return false;
    if (!state.query) return true;
    const q = state.query.toLowerCase();
    return (w.name + " " + (w.district || "") + " " + UI.typeLabel(w.type)).toLowerCase().indexOf(q) >= 0;
  }

  function waterRow(w) {
    const favs = K.store.getFavorites();
    const isFav = favs.indexOf(w.id) >= 0;
    const fishCount = (w.fish || []).length;
    return (
      '<a class="water-row" href="#/water/' + UI.esc(w.id) + '">' +
      '<div class="water-main"><b>' + UI.esc(w.name) + (w.custom ? ' <span class="badge soft">моё</span>' : "") + "</b>" +
      '<span class="fish-tags">' + UI.esc(UI.typeLabel(w.type)) + (w.district ? " · " + UI.esc(w.district) : "") + (fishCount ? " · " + UI.count(fishCount, "вид", "вида", "видов") : "") + "</span></div>" +
      (isFav ? '<span class="fav-dot" aria-label="В избранном">★</span>' : "") +
      "</a>"
    );
  }

  function listHtml() {
    const all = UI.allWaters();
    const favs = K.store.getFavorites();
    const list = all
      .filter(matches)
      .sort((a, b) => (favs.indexOf(b.id) >= 0) - (favs.indexOf(a.id) >= 0) || a.name.localeCompare(b.name, "ru"));
    if (!list.length) {
      if (state.scope === "fav") return '<p class="empty">Среди избранных водоёмов ничего не найдено.</p>';
      if (state.scope === "my") return '<p class="empty">Среди ваших водоёмов ничего не найдено.</p>';
      return '<p class="empty">Водоёмов не найдено.</p>';
    }
    return '<div class="card list">' + list.map(waterRow).join("") + "</div>";
  }

  function mountList(el) {
    el.innerHTML =
      '<div class="screen-head"><div><div class="eyebrow">Водоёмы</div><h1>Минск и область</h1>' +
      '<div class="sub">' + UI.count(UI.allWaters().length, "водоём", "водоёма", "водоёмов") + " · базовые и ваши</div></div>" +
      '<a class="icon-btn" href="#/waters/new" aria-label="Добавить водоём">' + UI.icon("plus") + "</a></div>" +
      '<label class="search">' + UI.icon("search") + '<input id="waterSearch" type="search" aria-label="Поиск водоёма" placeholder="Название или район" value="' + UI.esc(state.query) + '" /></label>' +
      '<div class="chips scroll" id="scopeChips" aria-label="Среди каких водоёмов искать">' +
      SCOPES.map((s) => '<button class="chip' + (state.scope === s[0] ? " active" : "") + '" data-scope="' + UI.esc(s[0]) + '">' + s[1] + "</button>").join("") +
      "</div>" +
      '<div class="chips scroll" id="typeChips">' +
      TYPES.map((t) => '<button class="chip' + (state.type === t[0] ? " active" : "") + '" data-type="' + UI.esc(t[0]) + '">' + t[1] + "</button>").join("") +
      "</div>" +
      '<div id="watersList">' + listHtml() + "</div>" +
      '<button class="btn ghost wide" id="addWater">' + UI.icon("plus") + " Добавить свой водоём</button>";

    const search = el.querySelector("#waterSearch");
    search.addEventListener(
      "input",
      UI.debounce(() => {
        state.query = search.value.trim();
        el.querySelector("#watersList").innerHTML = listHtml();
      }, 150)
    );
    el.querySelectorAll("[data-scope]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.scope = btn.getAttribute("data-scope");
        el.querySelectorAll("[data-scope]").forEach((b) => b.classList.toggle("active", b === btn));
        el.querySelector("#watersList").innerHTML = listHtml();
      });
    });
    el.querySelectorAll("[data-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.type = btn.getAttribute("data-type");
        el.querySelectorAll("[data-type]").forEach((b) => b.classList.toggle("active", b === btn));
        el.querySelector("#watersList").innerHTML = listHtml();
      });
    });
    el.querySelector("#addWater").addEventListener("click", () => (location.hash = "#/waters/new"));
  }

  function mountCard(el, id) {
    const w = UI.getWater(id);
    if (!w) {
      el.innerHTML = '<p class="empty">Водоём не найден. <a href="#/waters">К списку</a></p>';
      return;
    }
    const favs = K.store.getFavorites();
    const isFav = favs.indexOf(w.id) >= 0;
    const fish = (w.fish || []).map((fid) => F.FISH_BY_ID[fid]).filter(Boolean);
    const points =Array.isArray(w.points) ? w.points : [];
    el.innerHTML =
      '<a class="back" href="#/waters">' + UI.icon("back") + " Водоёмы</a>" +
      '<header class="screen-head"><div><h1>' + UI.esc(w.name) + "</h1>" +
      '<div class="sub">' + UI.esc(UI.typeLabel(w.type)) + (w.district ? " · " + UI.esc(w.district) : "") + (w.custom ? " · добавлен вами" : w.edited ? " · уточнено вами" : "") + "</div></div>" +
      '<button class="icon-btn' + (isFav ? " on" : "") + '" id="favBtn" aria-label="В избранное">' + UI.icon("star") + "</button></header>" +
      '<section class="card stats">' +
      profileStats(w).map((r) => "<div><span>" + UI.esc(r[0]) + "</span><b>" + UI.esc(r[1]) + "</b></div>").join("") +
      '<div><span>Координаты</span><b>' + Number(w.lat).toFixed(3) + ", " + Number(w.lon).toFixed(3) + "</b></div>" +
      "</section>" +
      (w.features ? '<div class="card prose">' + UI.esc(w.features) + "</div>" : "") +
      (points.length
        ? '<section class="section"><h2 class="block-title">Ключевые точки</h2><div class="card list points-card">' + points.map(pointCardHtml).join("") + "</div></section>"
        : "") +
      (fish.length
        ? '<section class="section"><h2 class="block-title">Рыба</h2><div class="chips wrap">' +
          fish.map((f) => '<a class="chip" href="#/species/' + UI.esc(f.id) + '">' + UI.esc(f.name) + "</a>").join("") +
          "</div></section>"
        : "") +
      '<div class="action-row">' +
      '<button class="btn primary" id="forecastBtn">Прогноз клёва</button>' +
      '<a class="btn ghost" href="#/waters/edit/' + UI.esc(w.id) + '">' + UI.icon("edit") + (w.custom ? " Изменить" : " Уточнить данные") + "</a>" +
      "</div>" +
      (w.custom ? '<button class="btn danger wide" id="deleteBtn">' + UI.icon("trash") + " Удалить водоём</button>" : "") +
      '<p class="disclaimer">Прогноз строится по координатам водоёма. Глубина, течение, прозрачность, растительность, дно, уровень воды и дата его замера уточняют оценку, если указаны; для регулируемых водохранилищ учитывается зависимость уровня от сбросов, а также поправки на дожди за 24–48 ч и ветер в берег. Ключевые точки помогают выбрать место на водоёме.</p>';

    el.querySelector("#favBtn").addEventListener("click", () => {
      const list = K.store.toggleFavorite(w.id);
      el.querySelector("#favBtn").classList.toggle("on", list.indexOf(w.id) >= 0);
      UI.toast(list.indexOf(w.id) >= 0 ? "В избранном" : "Убрали из избранного");
    });
    el.querySelector("#forecastBtn").addEventListener("click", () => {
      K.store.setPrefs({ waterId: w.id });
      location.hash = "#/";
    });
    const del = el.querySelector("#deleteBtn");
    if (del) {
      del.addEventListener("click", () => {
        if (!confirm("Удалить «" + w.name + "»? Записи дневника останутся.")) return;
        K.store.deleteCustomWater(w.id);
        setFavoritesCleanup(w.id);
        UI.toast("Водоём удалён");
        location.hash = "#/waters";
      });
    }
  }

  function setFavoritesCleanup(id) {
    K.store.setFavorites(K.store.getFavorites().filter((x) => x !== id));
  }

  function fishPickerHtml() {
    return (
      '<div class="fish-picker">' +
      '<input id="fishPickSearch" class="input" type="search" aria-label="Поиск рыбы" placeholder="Найти рыбу" />' +
      '<div class="chips wrap picker" id="fishPickList">' + fishPickChips() + "</div>" +
      "</div>"
    );
  }

  function fishPickChips() {
    const q = (state.fishQuery || "").toLowerCase();
    const list = (window.FISH || [])
      .filter((f) => !q || (f.name + " " + f.latin).toLowerCase().indexOf(q) >= 0)
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
    return list
      .map((f) => {
        const on = state.selectedFish.indexOf(f.id) >= 0;
        return '<button type="button" class="chip' + (on ? " active" : "") + '" data-fish="' + UI.esc(f.id) + '">' + UI.esc(f.name) + "</button>";
      })
      .join("");
  }

  function mountForm(el, editId, query) {
    const editing = editId ? UI.getWater(editId) : null;
    if (editId && !editing) {
      el.innerHTML = '<p class="empty">Водоём не найден.</p>';
      return;
    }
    state.selectedFish = editing ? (editing.fish || []).slice() : [];
    state.fishQuery = "";
    const w = editing || { type: "озеро", lat: query && query.lat ? query.lat : "", lon: query && query.lon ? query.lon : "" };
    const isBase = !!(editing && !editing.custom);

    if (isBase) {
      el.innerHTML =
        '<a class="back" href="#/water/' + UI.esc(editing.id) + '">' + UI.icon("back") + " К водоёму</a>" +
        '<div class="screen-head"><div><div class="eyebrow">Уточнение данных</div>' +
        "<h1>" + UI.esc(editing.name) + "</h1>" +
        '<div class="sub">' + UI.esc(UI.typeLabel(editing.type)) + (editing.district ? " · " + UI.esc(editing.district) : "") + "</div></div></div>" +
        '<form id="waterForm" class="card form" novalidate>' +
        profileFieldsHtml(w) +
        '<label class="field"><span>Заметка</span><textarea class="input" name="features" rows="3" maxlength="400" placeholder="Подъезды, течение, травянистые заливы…">' + UI.esc(w.features || "") + "</textarea></label>" +
        pointsFieldsHtml(w.points) +
        '<button class="btn primary wide" type="submit">Сохранить уточнения</button>' +
        (editing.edited ? '<button class="btn ghost wide" type="button" id="resetWater">' + UI.icon("refresh") + " Вернуть базовые данные</button>" : "") +
        "</form>" +
        '<p class="disclaimer">Это базовый водоём приложения. Название, координаты и список рыбы остаются неизменными, а уточнённые глубина, течение, прозрачность, растительность, дно, уровень воды с датой замера, берег и ключевые точки сохранятся только на вашем устройстве и будут учтены в прогнозе.</p>';
    } else {
      el.innerHTML =
        '<a class="back" href="' + (editing ? "#/water/" + UI.esc(editing.id) : "#/waters") + '">' + UI.icon("back") + " Назад</a>" +
        '<div class="screen-head"><div><div class="eyebrow">' + (editing ? "Редактирование" : "Новый водоём") + "</div>" +
        "<h1>" + (editing ? UI.esc(editing.name) : "Добавить водоём") + "</h1>" +
        '<div class="sub">Свой водоём появится на карте и в прогнозе</div></div></div>' +
        '<form id="waterForm" class="card form" novalidate>' +
        '<label class="field"><span>Название *</span><input class="input" name="name" required maxlength="80" value="' + UI.esc(w.name || "") + '" placeholder="Например, озеро у дачи" /></label>' +
        '<label class="field"><span>Тип</span><select class="input" name="type">' +
        FORM_TYPES.map((t) => '<option value="' + t + '"' + (w.type === t ? " selected" : "") + ">" + UI.typeLabel(t) + "</option>").join("") +
        "</select></label>" +
        '<label class="field"><span>Район</span><input class="input" name="district" maxlength="60" value="' + UI.esc(w.district || "") + '" placeholder="Минский район" /></label>' +
        '<div class="field-row">' +
        '<label class="field"><span>Широта *</span><input class="input" name="lat" type="number" step="0.0001" min="-90" max="90" value="' + UI.esc(w.lat || "") + '" placeholder="54.0000" /></label>' +
        '<label class="field"><span>Долгота *</span><input class="input" name="lon" type="number" step="0.0001" min="-180" max="180" value="' + UI.esc(w.lon || "") + '" placeholder="27.3000" /></label>' +
        "</div>" +
        '<button type="button" class="btn ghost small" id="geoBtn">Определить мои координаты</button>' +
        profileFieldsHtml(w) +
        '<label class="field"><span>Заметка</span><textarea class="input" name="features" rows="3" maxlength="400" placeholder="Подъезды, течение, травянистые заливы…">' + UI.esc(w.features || "") + "</textarea></label>" +
        pointsFieldsHtml(w.points) +
        '<div class="field"><span>Какая рыба водится</span>' + fishPickerHtml() + "</div>" +
        '<button class="btn primary wide" type="submit">' + (editing ? "Сохранить изменения" : "Сохранить водоём") + "</button>" +
        "</form>" +
        '<p class="disclaimer">Координаты можно взять из карт или определить на месте. Чем больше параметров водоёма указано, тем точнее прогноз.</p>';
    }

    const form = el.querySelector("#waterForm");
    bindPointsEditor(el);
    const pickList = el.querySelector("#fishPickList");
    const pickSearch = el.querySelector("#fishPickSearch");

    if (pickList && pickSearch) {
      function syncChips() {
        pickList.innerHTML = fishPickChips();
        pickList.querySelectorAll("[data-fish]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-fish");
            const idx = state.selectedFish.indexOf(id);
            if (idx >= 0) state.selectedFish.splice(idx, 1);
            else state.selectedFish.push(id);
            btn.classList.toggle("active");
          });
        });
      }
      syncChips();
      pickSearch.addEventListener(
        "input",
        UI.debounce(() => {
          state.fishQuery = pickSearch.value.trim();
          syncChips();
        }, 140)
      );
    }

    const geoBtn = el.querySelector("#geoBtn");
    if (geoBtn) {
      geoBtn.addEventListener("click", () => {
        if (!navigator.geolocation) {
          UI.toast("Геолокация недоступна");
          return;
        }
        UI.toast("Определяем координаты…");
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            form.elements.lat.value = pos.coords.latitude.toFixed(4);
            form.elements.lon.value = pos.coords.longitude.toFixed(4);
            UI.toast("Координаты подставлены");
          },
          () => UI.toast("Не удалось определить координаты"),
          { timeout: 10000, maximumAge: 60000 }
        );
      });
    }

    const resetBtn = el.querySelector("#resetWater");
    if (resetBtn && editing) {
      resetBtn.addEventListener("click", () => {
        if (!confirm("Вернуть базовые данные для «" + editing.name + "»? Ваши уточнения будут удалены.")) return;
        K.store.clearWaterOverride(editing.id);
        UI.toast("Базовые данные восстановлены");
        mountForm(el, editId);
      });
    }

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const profile = parseProfile(form);
      const features = form.elements.features.value.trim();
      const pointError = validatePoints(profile.points);
      if (pointError) {
        UI.toast(pointError);
        return;
      }
      if (isBase) {
        K.store.saveWaterOverride(editing.id, Object.assign({}, profile, { features: features }));
        UI.toast("Уточнения сохранены");
        location.hash = "#/water/" + editing.id;
        return;
      }
      const name = form.elements.name.value.trim();
      const lat = parseFloat(form.elements.lat.value);
      const lon = parseFloat(form.elements.lon.value);
      if (!name) {
        UI.toast("Введите название водоёма");
        form.elements.name.focus();
        return;
      }
      if (isNaN(lat) || lat < -90 || lat > 90 || isNaN(lon) || lon < -180 || lon > 180) {
        UI.toast("Проверьте координаты");
        return;
      }
      const water = Object.assign(
        {
          id: editing ? editing.id : "my-" + UI.slug(name) + "-" + Math.random().toString(36).slice(2, 6),
          name: name,
          type: form.elements.type.value,
          district: form.elements.district.value.trim(),
          lat: Math.round(lat * 10000) / 10000,
          lon: Math.round(lon * 10000) / 10000,
          fish: state.selectedFish.slice(),
          features: features,
          custom: true
        },
        profile
      );
      K.store.saveCustomWater(water);
      UI.toast(editing ? "Изменения сохранены" : "Водоём добавлен и уже в избранном");
      location.hash = "#/water/" + water.id;
    });
  }

  K.screens = K.screens || {};
  K.screens.waters = {
    mount: function (el, params) {
      const mode = params && params.mode;
      if (!mode) mountList(el);
      else if (mode === "new") mountForm(el, null, params.query);
      else if (mode === "edit") mountForm(el, params.id);
      else if (mode === "card") mountCard(el, params.id);
    }
  };
})();


