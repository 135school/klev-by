// Экран «Рецепты и добавки»: список с фильтрами и карточка рецепта.
(function () {
  const K = (window.Klev = window.Klev || {});
  const F = K.forecast;
  const UI = K.ui;

  const CATEGORY_LABEL = { groundbait: "Прикормка", bait: "Наживка", additive: "Добавка" };
  const CATEGORY_PLURAL = { groundbait: "Прикормки", bait: "Наживки", additive: "Добавки" };
  const CATEGORY_ORDER = { groundbait: 0, bait: 1, additive: 2 };
  const SEASON_LABEL = { spring: "Весна", summer: "Лето", autumn: "Осень", winter: "Зима" };
  const SEASON_ORDER = { spring: 0, summer: 1, autumn: 2, winter: 3 };
  const CONF_LABEL = { practice: "Практика", medium: "Опыт", folklore: "Примета" };
  const CONF_HINT = {
    practice: "устойчивое наблюдение",
    medium: "частый рабочий приём",
    folklore: "народная примета, влияет слабо"
  };

  const list = window.RECIPES || [];
  const byId = {};
  list.forEach((r) => {
    byId[r.id] = r;
  });

  const state = { query: "", category: "all", species: "", season: "", water: "" };

  function norm(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/ё/g, "е");
  }

  function fishName(id) {
    return F && F.FISH_BY_ID && F.FISH_BY_ID[id] ? F.FISH_BY_ID[id].name : id;
  }

  function speciesNames(r) {
    return r.species.map(fishName);
  }

  function waterLabel(r) {
    if (r.flowing === true) return "Течение";
    if (r.flowing === false) return "Стоячая вода";
    return "Любая вода";
  }

  function seasonsText(r) {
    return r.seasons
      .slice()
      .sort((a, b) => SEASON_ORDER[a] - SEASON_ORDER[b])
      .map((s) => SEASON_LABEL[s] || s)
      .join(", ");
  }

  function haystack(r) {
    const parts = [r.title, r.summary, CATEGORY_LABEL[r.category] || "", r.confidence];
    speciesNames(r).forEach((n) => parts.push(n));
    r.ingredients.forEach((i) => parts.push(i.name, i.amount));
    (r.steps || []).forEach((s) => parts.push(s));
    (r.tips || []).forEach((s) => parts.push(s));
    r.seasons.forEach((s) => parts.push(SEASON_LABEL[s] || s));
    (r.waterTypes || []).forEach((t) => parts.push(t));
    parts.push(waterLabel(r));
    return norm(parts.join(" "));
  }

  const HAY = {};
  list.forEach((r) => {
    HAY[r.id] = haystack(r);
  });

  function filtered() {
    const tokens = norm(state.query).split(/\s+/).filter(Boolean);
    return list
      .filter((r) => {
        if (state.category !== "all" && r.category !== state.category) return false;
        if (state.species && r.species.indexOf(state.species) < 0) return false;
        if (state.season && r.seasons.indexOf(state.season) < 0) return false;
        if (state.water === "standing" && r.flowing === true) return false;
        if (state.water === "flowing" && r.flowing === false) return false;
        for (let i = 0; i < tokens.length; i++) {
          if (HAY[r.id].indexOf(tokens[i]) < 0) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] ||
          (b.priority || 0) - (a.priority || 0) ||
          a.title.localeCompare(b.title, "ru")
      );
  }

  function speciesOptions() {
    const ids = {};
    list.forEach((r) => r.species.forEach((id) => (ids[id] = true)));
    return Object.keys(ids)
      .map((id) => ({ id: id, name: fishName(id) }))
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  }

  function speciesShort(r) {
    const names = speciesNames(r);
    if (names.length <= 3) return names.join(", ");
    return names.slice(0, 3).join(", ") + " +" + (names.length - 3);
  }

  function confidenceBadge(r) {
    return (
      '<span class="advice-conf ' + UI.esc(r.confidence) + '" title="' + UI.esc(CONF_HINT[r.confidence] || "") + '">' +
      UI.esc(CONF_LABEL[r.confidence] || r.confidence) + "</span>"
    );
  }

  function categoryBadge(cat) {
    return '<span class="recipe-cat ' + UI.esc(cat) + '">' + UI.esc(CATEGORY_LABEL[cat] || cat) + "</span>";
  }

  function listHtml() {
    const rows = filtered();
    if (!rows.length) return '<p class="empty">Ничего не нашлось. Попробуйте изменить запрос или фильтры.</p>';
    return (
      '<div class="card list">' +
      rows
        .map((r) => {
          return (
            '<a class="recipe-row" href="#/recipes/' + UI.esc(r.id) + '">' +
            '<div class="recipe-row-main">' +
            '<div class="recipe-row-top"><b>' + UI.esc(r.title) + "</b>" + categoryBadge(r.category) + "</div>" +
            '<span class="recipe-summary">' + UI.esc(r.summary) + "</span>" +
            '<span class="fish-tags">' + UI.esc(speciesShort(r)) + " · " + UI.esc(seasonsText(r)) + " · " + UI.esc(waterLabel(r)) + "</span>" +
            "</div>" +
            confidenceBadge(r) +
            "</a>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function countText(n, active) {
    const base = UI.count(n, "рецепт", "рецепта", "рецептов");
    return active ? "Найдено: " + base : base;
  }

  function resetState() {
    state.query = "";
    state.category = "all";
    state.species = "";
    state.season = "";
    state.water = "";
  }

  function applyHash(params) {
    if (params && params.keep) return;
    resetState();
    if (params && params.fish && F && F.FISH_BY_ID && F.FISH_BY_ID[params.fish]) {
      state.species = params.fish;
    }
  }

  function mountList(el, params) {
    applyHash(params);
    const options = speciesOptions();
    const counts = { all: list.length, groundbait: 0, bait: 0, additive: 0 };
    list.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });
    const cats = [
      ["all", "Все"],
      ["groundbait", CATEGORY_PLURAL.groundbait],
      ["bait", CATEGORY_PLURAL.bait],
      ["additive", CATEGORY_PLURAL.additive]
    ];

    el.innerHTML =
      '<div class="screen-head"><div><div class="eyebrow">Справочник</div><h1>Рецепты и добавки</h1>' +
      '<div class="sub">' + UI.count(list.length, "рецепт", "рецепта", "рецептов") + " · прикормки, наживки и ароматизаторы</div></div></div>" +
      '<section class="card prose recipe-intro">' +
      '<div class="card-title">Народная практика</div>' +
      "<p>Рецепты собраны из рыболовного опыта и открытых источников. Это ориентир, а не гарантия улова: пропорции подбирайте под водоём и погоду, начинайте с небольших порций и следите за реакцией рыбы.</p>" +
      '<p class="muted small">Пометки: «Практика» — устойчивое наблюдение, «Опыт» — частый рабочий приём. Ароматизаторы и добавки дозируйте умеренно.</p>' +
      "</section>" +
      '<label class="search">' + UI.icon("search") +
      '<input id="recipeSearch" type="search" aria-label="Поиск по рецептам, ингредиентам и видам рыб" placeholder="Горох, ваниль, лещ…" value="' + UI.esc(state.query) + '" /></label>' +
      '<div class="chips scroll" id="recipeCats">' +
      cats
        .map(
          (c) =>
            '<button type="button" class="chip' + (state.category === c[0] ? " active" : "") + '" data-cat="' + c[0] + '">' +
            c[1] + " · " + (counts[c[0]] || 0) + "</button>"
        )
        .join("") +
      "</div>" +
      '<div class="filters-row">' +
      '<select id="recSpecies" class="select compact" aria-label="Вид рыбы">' +
      '<option value="">Любой вид рыбы</option>' +
      options
        .map((o) => '<option value="' + UI.esc(o.id) + '"' + (state.species === o.id ? " selected" : "") + ">" + UI.esc(o.name) + "</option>")
        .join("") +
      "</select>" +
      '<select id="recSeason" class="select compact" aria-label="Сезон">' +
      '<option value="">Любой сезон</option>' +
      Object.keys(SEASON_LABEL)
        .map((s) => '<option value="' + s + '"' + (state.season === s ? " selected" : "") + ">" + SEASON_LABEL[s] + "</option>")
        .join("") +
      "</select>" +
      "</div>" +
      '<div class="filters-row">' +
      '<select id="recWater" class="select compact" aria-label="Тип воды">' +
      '<option value="">Любая вода</option>' +
      '<option value="standing"' + (state.water === "standing" ? " selected" : "") + ">Стоячая вода</option>" +
      '<option value="flowing"' + (state.water === "flowing" ? " selected" : "") + ">Течение</option>" +
      "</select>" +
      '<button type="button" class="chip" id="recReset">Сбросить</button>' +
      "</div>" +
      '<div id="recCount" class="list-note muted small"></div>' +
      '<div id="recList">' + listHtml() + "</div>" +
      '<p class="disclaimer">Народные рецепты и добавки: проверяйте состав на небольшой порции и сверяйтесь с условиями на водоёме.</p>';

    function refresh() {
      const rows = filtered();
      const active = state.query || state.category !== "all" || state.species || state.season || state.water;
      el.querySelector("#recCount").textContent = countText(rows.length, !!active);
      el.querySelector("#recList").innerHTML = listHtml();
    }

    const search = el.querySelector("#recipeSearch");
    search.addEventListener(
      "input",
      UI.debounce(() => {
        state.query = search.value.trim();
        refresh();
      }, 160)
    );
    el.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.getAttribute("data-cat");
        el.querySelectorAll("[data-cat]").forEach((b) => b.classList.toggle("active", b === btn));
        refresh();
      });
    });
    el.querySelector("#recSpecies").addEventListener("change", (e) => {
      state.species = e.target.value;
      refresh();
    });
    el.querySelector("#recSeason").addEventListener("change", (e) => {
      state.season = e.target.value;
      refresh();
    });
    el.querySelector("#recWater").addEventListener("change", (e) => {
      state.water = e.target.value;
      refresh();
    });
    el.querySelector("#recReset").addEventListener("click", () => {
      resetState();
      mountList(el);
    });
    refresh();
  }

  function mountCard(el, id) {
    const r = byId[id];
    if (!r) {
      el.innerHTML = '<p class="empty">Рецепт не найден. <a href="#/recipes">К рецептам</a></p>';
      return;
    }
    const speciesChips = r.species
      .map((sid) => '<a class="chip" href="#/species/' + UI.esc(sid) + '">' + UI.esc(fishName(sid)) + "</a>")
      .join("");
    const seasonsChips = r.seasons
      .slice()
      .sort((a, b) => SEASON_ORDER[a] - SEASON_ORDER[b])
      .map((s) => '<span class="chip static">' + UI.esc(SEASON_LABEL[s] || s) + "</span>")
      .join("");
    const waterChips =
      '<span class="chip static">' + UI.esc(waterLabel(r)) + "</span>" +
      (r.waterTypes && r.waterTypes.length && !(r.flowing === null && r.waterTypes.length >= 6)
        ? r.waterTypes.map((t) => '<span class="chip static">' + UI.esc(t) + "</span>").join("")
        : "");

    el.innerHTML =
      '<a class="back" href="#/recipes?keep=1">' + UI.icon("back") + " Все рецепты</a>" +
      '<header class="recipe-head">' +
      '<div class="eyebrow">' + UI.esc(CATEGORY_LABEL[r.category] || "Рецепт") + "</div>" +
      "<h1>" + UI.esc(r.title) + "</h1>" +
      '<p class="recipe-lead">' + UI.esc(r.summary) + "</p>" +
      '<div class="recipe-meta-row">' + categoryBadge(r.category) + confidenceBadge(r) +
      '<span class="badge soft">' + UI.esc(seasonsText(r)) + "</span></div>" +
      "</header>" +
      '<section class="section"><h2 class="block-title">Для кого и когда</h2>' +
      '<div class="card recipe-for">' +
      '<div class="sub-title">Виды рыб</div>' +
      '<div class="chips wrap">' + speciesChips + "</div>" +
      '<div class="sub-title">Сезоны и вода</div>' +
      '<div class="chips wrap">' + seasonsChips + waterChips + "</div>" +
      "</div></section>" +
      '<section class="section"><h2 class="block-title">Состав</h2>' +
      '<div class="card recipe-card">' +
      '<ul class="ing-list">' +
      r.ingredients
        .map((i) => "<li><span>" + UI.esc(i.name) + "</span><b>" + UI.esc(i.amount) + "</b></li>")
        .join("") +
      "</ul>" +
      '<p class="muted small recipe-note">Пропорции даны на один замес — уменьшайте или увеличивайте под объём рыбалки.</p>' +
      "</div></section>" +
      '<section class="section"><h2 class="block-title">Как приготовить</h2>' +
      '<div class="card recipe-card">' +
      '<ol class="recipe-steps">' +
      r.steps.map((s) => "<li>" + UI.esc(s) + "</li>").join("") +
      "</ol></div></section>" +
      (r.tips && r.tips.length
        ? '<section class="section"><h2 class="block-title">Подсказки</h2>' +
          '<div class="card recipe-card"><ul class="recipe-tips">' +
          r.tips.map((t) => "<li>" + UI.esc(t) + "</li>").join("") +
          "</ul></div></section>"
        : "") +
      '<div class="recipe-foot"><a class="btn wide" href="#/recipes">' + UI.icon("back") + " Все рецепты и добавки</a></div>" +
      '<p class="disclaimer">Народная практика, не гарантия улова. Проверяйте рецепт на небольшой порции и учитывайте условия конкретного водоёма.</p>';
  }

  K.recipes = {
    all: list,
    byId: byId,
    forSpecies: function (fishId) {
      if (!fishId) return [];
      return list
        .filter((r) => r.species.indexOf(fishId) >= 0)
        .sort(
          (a, b) =>
            CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category] ||
            (b.priority || 0) - (a.priority || 0) ||
            a.title.localeCompare(b.title, "ru")
        );
    },
    categoryLabel: CATEGORY_LABEL,
    confidenceLabel: CONF_LABEL
  };

  K.screens = K.screens || {};
  K.screens.recipes = {
    mount: function (el, params) {
      if (params && params.id) mountCard(el, params.id);
      else mountList(el, params);
    }
  };
})();
