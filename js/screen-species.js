// Экраны «Рыбы»: список и карточка вида.
(function () {
  const K = (window.Klev = window.Klev || {});
  const F = K.forecast;
  const UI = K.ui;
  const state = { query: "", group: "all", activeNow: false, gear: "" };

  const GROUPS = [
    ["all", "Все"],
    ["predator", "Хищники"],
    ["peaceful", "Мирные"],
    ["bottom", "Донные"],
    ["salmonid", "Лососевые"],
    ["invasive", "Чужеродные"],
    ["other", "Прочие"]
  ];

  const GEAR = [
    ["", "Любая наживка и снасть"],
    ["поплавок", "Поплавок"],
    ["фидер", "Фидер"],
    ["спиннинг", "Спиннинг"],
    ["жерлицы", "Жерлицы"],
    ["мормышка", "Мормышка"],
    ["мотыль", "Мотыль"],
    ["червь", "Червь"],
    ["опарыш", "Опарыш"],
    ["живец", "Живец"],
    ["кукуруза", "Кукуруза"],
    ["тесто", "Тесто"],
    ["воблер", "Воблер"],
    ["блесна", "Блесна"],
    ["балансир", "Балансир"],
    ["мушка", "Мушка"]
  ];

  const GROUP_ORDER = { predator: 0, salmonid: 1, peaceful: 2, bottom: 3, invasive: 4, sturgeon: 5, other: 6 };

  const MONTHS_NOM = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
  const MONTHS_PREP = F.MONTHS_PREP || ["январе", "феврале", "марте", "апреле", "мае", "июне", "июле", "августе", "сентябре", "октябре", "ноябре", "декабре"];
  const SEASONS = [["spring", "Весна"], ["summer", "Лето"], ["autumn", "Осень"], ["winter", "Зима"]];

  function norm(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/ё/g, "е");
  }

  function extraOf(id) {
    return (window.FISH_EXTRA || {})[id] || {};
  }

  function haystack(f) {
    const ex = extraOf(f.id);
    const parts = [f.name, f.latin, f.family, f.group, UI.groupLabel(f.group)];
    ["habitats", "baits", "lures", "tackle"].forEach((k) => {
      if (Array.isArray(f[k])) parts.push(f[k].join(" "));
    });
    parts.push(f.tactics || "", f.notes || "");
    if (ex.seasons) parts.push(Object.keys(ex.seasons).map((k) => ex.seasons[k]).join(" "));
    if (ex.groundbait) parts.push(ex.groundbait.join(" "));
    return norm(parts.join(" "));
  }

  function gearHaystack(f) {
    const ex = extraOf(f.id);
    const parts = [];
    ["baits", "lures", "tackle"].forEach((k) => {
      if (Array.isArray(f[k])) parts.push(f[k].join(" "));
    });
    if (ex.groundbait) parts.push(ex.groundbait.join(" "));
    const m = F.model(f.id);
    if (m.winterMethods) parts.push(m.winterMethods.join(" "));
    if (m.baitsCold) parts.push(m.baitsCold.join(" "));
    if (m.baitsWarm) parts.push(m.baitsWarm.join(" "));
    return norm(parts.join(" "));
  }

  function isActiveNow(f) {
    const m = F.model(f.id);
    const month = new Date().getMonth();
    return m.months[month] / m.maxMonth >= 0.8;
  }

  function filtered() {
    const tokens = norm(state.query).split(/\s+/).filter(Boolean);
    return (window.FISH || [])
      .filter((f) => {
        if (state.group !== "all" && f.group !== state.group) return false;
        if (state.activeNow && !isActiveNow(f)) return false;
        if (state.gear && gearHaystack(f).indexOf(norm(state.gear)) < 0) return false;
        if (tokens.length) {
          const hay = haystack(f);
          for (let i = 0; i < tokens.length; i++) {
            if (hay.indexOf(tokens[i]) < 0) return false;
          }
        }
        return true;
      })
      .sort((a, b) => (GROUP_ORDER[a.group] - GROUP_ORDER[b.group]) || a.name.localeCompare(b.name, "ru"));
  }

  function listHtml() {
    const list = filtered();
    if (!list.length) return '<p class="empty">Ничего не нашлось. Попробуйте изменить запрос или фильтры.</p>';
    return (
      '<div class="card list">' +
      list
        .map((f) => {
          const m = F.model(f.id);
          const months = m.months;
          const best = months
            .map((v, i) => [v, i])
            .sort((a, b) => b[0] - a[0])
            .slice(0, 2)
            .map((x) => F.MONTHS_SHORT[x[1]]);
          return (
            '<a class="fish-row" href="#/species/' + UI.esc(f.id) + '">' +
            '<div class="fish-main"><b>' + UI.esc(f.name) + "</b>" +
            '<span class="latin">' + UI.esc(f.latin) + "</span>" +
            '<span class="fish-tags">' + UI.esc(UI.groupLabel(f.group)) + " · пик: " + best.join(", ") + "</span></div>" +
            (f.redBook ? '<span class="badge red">КК ' + UI.esc(f.redBook) + "</span>" : "") +
            "</a>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  // Сезонный календарь: какие виды сейчас наиболее активны, со ссылками на карточки.
  function monthCalendarHtml() {
    if (!F.monthTop) return "";
    const mt = F.monthTop(new Date().getMonth(), 8);
    if (!mt.list || !mt.list.length) return "";
    return (
      '<section class="card month-cal" aria-label="Что ловить в этом месяце">' +
      '<div class="month-cal-head"><div>' +
      '<div class="card-title">Что ловить в ' + MONTHS_PREP[mt.month] + "</div>" +
      '<div class="muted small">Виды с наибольшей сезонной активностью — нажмите, чтобы открыть карточку</div>' +
      "</div></div>" +
      '<div class="chips wrap month-cal-list">' +
      mt.list
        .map(
          (x) =>
            '<a class="chip month-chip" href="#/species/' + UI.esc(x.id) + '">' +
            UI.esc(x.name) + '<span class="month-rel">' + Math.round(x.rel * 100) + "%</span></a>"
        )
        .join("") +
      "</div></section>"
    );
  }

  function mountList(el) {
    const nowMonth = new Date().getMonth();
    el.innerHTML =
      '<div class="screen-head"><div><div class="eyebrow">Справочник</div><h1>Рыбы Беларуси</h1>' +
      '<div class="sub">' + UI.count((window.FISH || []).length, "вид", "вида", "видов") + " · повадки, места, снасти и прикормка</div></div></div>" +
      monthCalendarHtml() +
      '<label class="search">' + UI.icon("search") + '<input id="fishSearch" type="search" aria-label="Поиск рыбы по названию, наживке или снасти" placeholder="Щука, мотыль, фидер…" value="' + UI.esc(state.query) + '" /></label>' +
      '<div class="chips scroll" id="groupChips">' +
      GROUPS.map((g) => '<button class="chip' + (state.group === g[0] ? " active" : "") + '" data-group="' + g[0] + '">' + g[1] + "</button>").join("") +
      "</div>" +
      '<div class="filters-row">' +
      '<button type="button" class="chip' + (state.activeNow ? " active" : "") + '" id="activeNowChip" aria-pressed="' + (state.activeNow ? "true" : "false") + '">Активны в ' + MONTHS_PREP[nowMonth] + "</button>" +
      '<select id="gearSelect" class="select compact" aria-label="Наживка или снасть">' +
      GEAR.map((g) => '<option value="' + UI.esc(g[0]) + '"' + (state.gear === g[0] ? " selected" : "") + ">" + g[1] + "</option>").join("") +
      "</select>" +
      "</div>" +
      '<div id="fishCount" class="list-note muted small"></div>' +
      '<div id="fishList">' + listHtml() + "</div>";

    function refreshList() {
      const list = filtered();
      const active = state.query || state.group !== "all" || state.activeNow || state.gear;
      el.querySelector("#fishCount").textContent = active
        ? "Найдено: " + UI.count(list.length, "вид", "вида", "видов")
        : UI.count(list.length, "вид", "вида", "видов");
      el.querySelector("#fishList").innerHTML = listHtml();
    }

    const search = el.querySelector("#fishSearch");
    search.addEventListener(
      "input",
      UI.debounce(() => {
        state.query = search.value.trim();
        refreshList();
      }, 160)
    );
    el.querySelectorAll("[data-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.group = btn.getAttribute("data-group");
        el.querySelectorAll("[data-group]").forEach((b) => b.classList.toggle("active", b === btn));
        refreshList();
      });
    });
    const activeChip = el.querySelector("#activeNowChip");
    activeChip.addEventListener("click", () => {
      state.activeNow = !state.activeNow;
      activeChip.classList.toggle("active", state.activeNow);
      activeChip.setAttribute("aria-pressed", state.activeNow ? "true" : "false");
      refreshList();
    });
    const gearSelect = el.querySelector("#gearSelect");
    gearSelect.addEventListener("change", () => {
      state.gear = gearSelect.value;
      refreshList();
    });
    refreshList();
  }

  function monthBars(fish) {
    const m = F.model(fish.id);
    const nowMonth = new Date().getMonth();
    const max = Math.max.apply(null, m.months);
    return (
      '<div class="month-bars">' +
      m.months
        .map((v, i) => {
          const h = Math.round(18 + (v / max) * 42);
          return '<div class="month-col' + (i === nowMonth ? " now" : "") + '">' +
            '<i style="height:' + h + 'px" title="' + F.MONTHS[i] + '"></i>' +
            "<span>" + F.MONTHS_SHORT[i] + "</span></div>";
        })
        .join("") +
      "</div>"
    );
  }

  function section(title, content) {
    if (!content) return "";
    return '<section class="section"><h2 class="block-title">' + title + "</h2>" + content + "</section>";
  }

  function chips(list) {
    if (!list || !list.length) return "";
    return '<div class="chips wrap">' + list.map((x) => '<span class="chip static">' + UI.esc(x) + "</span>").join("") + "</div>";
  }

  function forecastLink(fish) {
    const all = UI.allWaters();
    const prefs = K.store.getPrefs();
    const favs = K.store.getFavorites();
    function has(w) {
      return !!(w && (w.fish || []).indexOf(fish.id) >= 0);
    }
    let water = has(UI.getWater(prefs.waterId)) ? UI.getWater(prefs.waterId) : null;
    if (!water) water = favs.map(UI.getWater).filter(has)[0] || null;
    if (!water) water = all.filter(has)[0] || null;
    if (!water) return "";
    return (
      '<a class="btn primary wide" href="#/p/' + UI.esc(water.id) + "?fish=" + UI.esc(fish.id) + '">' +
      UI.icon("forecast") + " Прогноз для вида</a>" +
      '<p class="muted small center">Водоём: ' + UI.esc(water.name) + ". Другой можно выбрать на экране прогноза.</p>"
    );
  }

  function recipesBlock(fish) {
    if (!K.recipes || !K.recipes.forSpecies) return "";
    const all = K.recipes.forSpecies(fish.id);
    if (!all.length) return "";
    const short = all.slice(0, 3);
    return section(
      "Рецепты для вида «" + UI.esc(fish.name) + "»",
      '<div class="card list">' +
        short
          .map((r) => {
            const seasons = r.seasons
              .map((s) => (SEASONS.filter((x) => x[0] === s)[0] || [s, s])[1])
              .join(", ");
            return (
              '<a class="recipe-row" href="#/recipes/' + UI.esc(r.id) + '">' +
              '<div class="recipe-row-main"><b>' + UI.esc(r.title) + "</b>" +
              '<span class="fish-tags">' + UI.esc(K.recipes.categoryLabel[r.category] || "") + " · " + UI.esc(seasons) + "</span></div>" +
              '<span class="advice-conf ' + UI.esc(r.confidence) + '">' + UI.esc(K.recipes.confidenceLabel[r.confidence] || r.confidence) + "</span>" +
              "</a>"
            );
          })
          .join("") +
        "</div>" +
        (all.length > short.length
          ? '<a class="btn wide recipe-more-link" href="#/recipes?fish=' + UI.esc(fish.id) + '">Все рецепты для вида (' + all.length + ")</a>"
          : "") +
        (all.length <= short.length
          ? '<a class="muted small recipe-more-link" href="#/recipes?fish=' + UI.esc(fish.id) + '">Открыть в разделе рецептов</a>'
          : "")
    );
  }

  function mountCard(el, id) {
    const fish = F.FISH_BY_ID[id];
    if (!fish) {
      el.innerHTML = '<p class="empty">Вид не найден. <a href="#/species">К списку</a></p>';
      return;
    }
    const m = F.model(fish.id);
    const ex = extraOf(fish.id);
    const similar = ((window.FISH_SIMILAR || {})[fish.id] || []).map((sid) => F.FISH_BY_ID[sid]).filter(Boolean);
    const best = m.months
      .map((v, i) => [v, i])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 3)
      .map((x) => MONTHS_NOM[x[1]]);
    const tempText = "Оптимум " + m.temp[1] + "–" + m.temp[2] + " °C, активна от " + m.temp[0] + " до " + m.temp[3] + " °C";
    const profileText = (m.pressureOpt ? "Давление: " + m.pressureOpt[0] + "–" + m.pressureOpt[1] + " мм рт. ст." : "") +
      (m.depthOpt ? " Глубина в точке ловли: " + m.depthOpt[0] + "–" + m.depthOpt[1] + " м." : "") +
      (m.weatherDamp != null && m.weatherDamp < 1 ? " Слабо зависит от погоды." : "");
    const nowMonth = new Date().getMonth();
    const nowRel = Math.round((m.months[nowMonth] / m.maxMonth) * 100);
    const nowText = "Сейчас, в " + MONTHS_PREP[nowMonth] + ": активность " + nowRel + "% от пика.";
    const baitsList = fish.baits && fish.baits.length ? fish.baits : (m.baitsWarm || m.baitsCold || []);

    el.innerHTML =
      '<a class="back" href="#/species">' + UI.icon("back") + " Справочник</a>" +
      '<header class="fish-head">' +
      "<div><h1>" + UI.esc(fish.name) + "</h1>" +
      '<div class="latin big">' + UI.esc(fish.latin) + "</div>" +
      '<div class="fish-tags">' + UI.esc(fish.family) + " · " + UI.esc(UI.groupLabel(fish.group)) + "</div></div>" +
      (fish.redBook ? '<span class="badge red">Красная книга, кат. ' + UI.esc(fish.redBook) + "</span>" : "") +
      "</header>" +
      '<section class="card">' +
      '<div class="card-title">Сезон активности</div>' +
      monthBars(fish) +
      '<p class="muted small">Лучшие месяцы: ' + best.join(", ") + ". " + UI.esc(nowText) + " " + UI.esc(tempText) + ". " + UI.esc(profileText) + "</p>" +
      "</section>" +
      (ex.seasons
        ? section(
            "По сезонам",
            '<div class="card season-list">' +
              SEASONS.map(
                (s) =>
                  '<div class="season-item"><b>' + s[1] + "</b><p>" + UI.esc(ex.seasons[s[0]] || "—") + "</p></div>"
              ).join("") +
              "</div>"
          )
        : "") +
      section("Где искать", chips(fish.habitats) + (m.depth ? '<p class="muted small">Глубины: ' + UI.esc(m.depth) + "</p>" : "")) +
      section("На что ловить", chips(baitsList) + (fish.lures && fish.lures.length ? '<div class="sub-title">Приманки</div>' + chips(fish.lures) : "")) +
      (ex.groundbait && ex.groundbait.length ? section("Прикормка", chips(ex.groundbait)) : "") +
      recipesBlock(fish) +
      section("Снасти", chips(fish.tackle)) +
      section("Тактика", '<div class="card prose">' + UI.esc(fish.tactics || "") + "</div>") +
      section("Заметки", '<div class="card prose">' + UI.esc(fish.notes || "") + "</div>") +
      (similar.length
        ? section(
            "Похожие виды",
            '<div class="chips wrap">' +
              similar.map((s) => '<a class="chip" href="#/species/' + UI.esc(s.id) + '">' + UI.esc(s.name) + "</a>").join("") +
              "</div>"
          )
        : "") +
      '<div class="fish-forecast">' + forecastLink(fish) + "</div>" +
      '<p class="disclaimer">Справочная информация о виде: повадки, места обитания и снасти.</p>';
  }

  K.screens = K.screens || {};
  K.screens.species = {
    mount: function (el, params) {
      if (params && params.id) mountCard(el, params.id);
      else mountList(el);
    }
  };
})();
