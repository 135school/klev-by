// Экран «Куда поехать»: сравнение прогноза по своим и избранным водоёмам,
// дорога до водоёма и время выезда к лучшему окну.
(function () {
  const K = (window.Klev = window.Klev || {});
  const F = K.forecast;
  const UI = K.ui;

  const state = { scope: null, mode: "today", query: "", sort: "score", maxTravel: 0, token: 0 };

  const SCOPES = [
    ["my", "Мои водоёмы"],
    ["fav", "Избранные"]
  ];
  const MODES = [
    ["today", "Сегодня"],
    ["tomorrow", "Завтра"],
    ["week", "Ближайшие 7 дней"]
  ];
  const SORTS = [
    ["score", "По баллу"],
    ["balance", "Баланс"],
    ["near", "По дороге"]
  ];
  const TRAVEL_FILTERS = [
    [0, "Любая дорога"],
    [30, "до 30 мин"],
    [60, "до 60 мин"],
    [90, "до 90 мин"]
  ];
  const MODE_HINT = {
    today: "на сегодня",
    tomorrow: "на завтра",
    week: "на ближайшие 7 дней"
  };
  const EMPTY_SEARCH = {
    my: "Среди своих водоёмов ничего не найдено.",
    fav: "Среди избранных водоёмов ничего не найдено."
  };

  function addDays(dateStr, n) {
    const d = new Date(dateStr + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function poolFor(scope) {
    const all = UI.allWaters();
    if (scope === "my") return all.filter((w) => w.custom);
    const favs = K.store.getFavorites();
    return all.filter((w) => favs.indexOf(w.id) >= 0);
  }

  function defaultScope() {
    if (poolFor("my").length) return "my";
    if (poolFor("fav").length) return "fav";
    return "my";
  }

  function matchesQuery(w, q) {
    if (!q) return true;
    return (w.name + " " + (w.district || "") + " " + UI.typeLabel(w.type)).toLowerCase().indexOf(q) >= 0;
  }

  function tempText(v) {
    if (v == null || isNaN(v)) return "";
    const n = Math.round(Number(v) * 10) / 10;
    return (n > 0 ? "+" : n < 0 ? "−" : "") + String(Math.abs(n)).replace(".", ",") + " °C";
  }

  function signedInt(v) {
    const n = Math.round(Number(v) || 0);
    return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
  }

  function reportDayLabel(report) {
    const d = report.date;
    const today = F.todayStr();
    if (d === today) return "Сегодня";
    if (d === addDays(today, 1)) return "Завтра";
    return F.dateLabel(d);
  }

  function weatherFor(w, force) {
    return K.weather.load(w.lat, w.lon, { force: !!force }).then(
      (wx) => ({ wx: wx, error: "" }),
      () => ({ wx: null, error: "Погода недоступна" })
    );
  }

  // Считает прогноз одного водоёма на выбранный период.
  function buildEntry(w, wx, mode, today, home) {
    let reports = [];
    try {
      reports = F.weekReport(wx, w) || [];
    } catch (e) {
      reports = [];
    }
    if (!reports.length) return { w: w, error: "Нет данных прогноза на выбранные дни" };

    let report = null;
    if (mode === "week") {
      report = reports
        .slice()
        .sort((a, b) => b.score - a.score || String(a.date).localeCompare(String(b.date)))[0];
    } else {
      const target = mode === "tomorrow" ? addDays(today, 1) : today;
      report = reports.filter((r) => r.date === target)[0] || null;
    }
    if (!report) {
      return { w: w, error: mode === "tomorrow" ? "На завтра прогноза пока нет" : "На сегодня прогноза уже нет" };
    }

    const rows = report.rows || [];
    if (!rows.length) return { w: w, error: "Нет почасовых данных прогноза" };
    const bestRow = rows.reduce((a, b) => (b.score > a.score ? b : a), rows[0]);
    const topSpecies = report.species && report.species[0] ? report.species[0] : null;
    const topFish = topSpecies ? F.FISH_BY_ID[topSpecies.id] : null;
    const win = report.windows && report.windows[0] ? report.windows[0] : null;
    const temp = bestRow && bestRow.ctx && bestRow.ctx.water != null ? bestRow.ctx.water : null;
    const travel = home && K.travel ? K.travel.forWater(w, home) : null;
    const cal = K.calibration && K.calibration.forWater ? K.calibration.forWater(w.id) : null;
    const balance = travel
      ? Math.round((report.score - Math.min(30, travel.minutes * 0.3)) * 10) / 10
      : report.score;
    return {
      w: w,
      error: "",
      report: report,
      bestRow: bestRow,
      topSpecies: topSpecies,
      topFish: topFish,
      win: win,
      temp: temp,
      score: report.score,
      travel: travel,
      cal: cal,
      balance: balance
    };
  }

  function sortEntries(entries, mode) {
    const sort = state.sort;
    entries.sort((a, b) => {
      const ae = a.error ? 1 : 0;
      const be = b.error ? 1 : 0;
      if (ae !== be) return ae - be;
      if (!ae) {
        const at = a.travel;
        const bt = b.travel;
        if (sort !== "score") {
          if (at && !bt) return -1;
          if (!at && bt) return 1;
        }
        if (sort === "near" && at && bt && at.minutes !== bt.minutes) return at.minutes - bt.minutes;
        if (sort === "balance" && at && bt && a.balance !== b.balance) return b.balance - a.balance;
        if (b.score !== a.score) return b.score - a.score;
        if (mode === "week" && a.report.date !== b.report.date) {
          return String(a.report.date).localeCompare(String(b.report.date));
        }
      }
      return String(a.w.name).localeCompare(String(b.w.name), "ru");
    });
    let rank = 0;
    entries.forEach((e) => {
      if (!e.error) {
        rank += 1;
        e.rank = rank;
      }
    });
    return entries;
  }

  function cardHtml(e) {
    const w = e.w;
    const type = UI.typeLabel(w.type) + (w.district ? " · " + w.district : "");
    const custom = w.custom ? ' <span class="badge soft">моё</span>' : "";
    if (e.error) {
      return (
        '<article class="where-card is-error">' +
        '<div class="where-body">' +
        '<div class="where-top"><b class="where-name">' + UI.esc(w.name) + "</b>" + custom + "</div>" +
        '<div class="muted small">' + UI.esc(type) + "</div>" +
        '<p class="where-error">' + UI.esc(e.error) + ". Попробуйте обновить сравнение.</p>" +
        '<div class="where-links"><a class="btn small" href="#/p/' + UI.esc(w.id) + '">Прогноз</a>' +
        '<a class="btn small ghost" href="#/water/' + UI.esc(w.id) + '">О водоёме</a></div>' +
        "</div></article>"
      );
    }
    const label = F.scoreLabel(e.score);
    const best = state.sort === "score" && e.rank === 1;
    const facts = [];
    if (e.win) facts.push("<span>Лучшее время: <b>" + UI.esc(F.formatWindow(e.win)) + "</b></span>");
    if (e.travel) {
      facts.push("<span>Дорога: <b>" + UI.esc(e.travel.kmText + " · ~" + e.travel.minutesText) + "</b></span>");
      if (e.win) {
        const dep = K.travel.departure(e.win, e.travel.minutes);
        if (dep) facts.push("<span>Выехать: <b>" + UI.esc(dep) + "</b></span>");
      }
    }
    if (state.sort === "balance" && e.travel) {
      facts.push("<span>Баланс: <b>" + UI.esc(signedInt(e.balance)) + "</b></span>");
    }
    if (e.cal && e.cal.applied) {
      facts.push("<span>Поправка: <b>" + UI.esc(signedInt(e.cal.bias)) + "</b></span>");
    }
    if (e.topFish) {
      facts.push(
        "<span>Лучший вид: <b>" + UI.esc(e.topFish.name) +
        (e.topSpecies ? " (" + e.topSpecies.score + ")" : "") + "</b></span>"
      );
    }
    if (e.temp != null) facts.push("<span>Вода: <b>" + UI.esc(tempText(e.temp)) + "</b></span>");
    return (
      '<article class="where-card' + (best ? " best" : "") + '">' +
      '<div class="where-rank" aria-label="Место ' + e.rank + '">' + e.rank + "</div>" +
      '<div class="where-body">' +
      '<div class="where-top"><b class="where-name">' + UI.esc(w.name) + "</b>" + custom +
      (best ? ' <span class="where-best">Лучший выбор</span>' : "") + "</div>" +
      '<div class="muted small">' + UI.esc(type) + "</div>" +
      '<div class="where-score"><span class="score-pill" style="background:' + UI.scoreColor(e.score) + '">' +
      e.score + "</span><b>" + UI.esc(label.text) + "</b>" +
      '<span class="muted small">' + UI.esc(reportDayLabel(e.report).toLowerCase()) + "</span></div>" +
      (facts.length ? '<div class="where-facts">' + facts.join("") + "</div>" : "") +
      '<div class="where-links"><a class="btn small primary" href="#/p/' + UI.esc(w.id) + '">Прогноз</a>' +
      '<a class="btn small ghost" href="#/water/' + UI.esc(w.id) + '">О водоёме</a></div>' +
      "</div></article>"
    );
  }

  function emptyHtml(scope) {
    if (scope === "my") {
      return (
        '<div class="card empty"><b>Своих водоёмов пока нет</b>' +
        '<p class="muted">Добавьте водоём, куда планируете поехать, — он сразу попадёт в избранное и появится здесь.</p>' +
        '<a class="btn primary" href="#/waters/new">Добавить водоём</a></div>'
      );
    }
    return (
      '<div class="card empty"><b>В избранном пока пусто</b>' +
      '<p class="muted">Отметьте звёздочкой водоёмы на экране прогноза или в списке — они появятся здесь.</p>' +
      '<a class="btn ghost" href="#/waters">К списку водоёмов</a></div>'
    );
  }

  function travelSetupHtml(home) {
    if (!home) {
      return (
        '<div class="card travel-setup" id="travelSetup">' +
        '<div class="travel-copy"><b>' + UI.icon("route") + " Дорога до водоёма</b>" +
        '<span class="muted small">Укажите дом — покажем расстояние, время в пути и когда выехать к лучшему окну клёва.</span></div>' +
        '<div class="travel-actions">' +
        '<button class="btn small primary" id="homeGeo" type="button">Моё местоположение</button>' +
        '<button class="btn small ghost" id="homeMinsk" type="button">Минск</button>' +
        "</div></div>"
      );
    }
    return (
      '<div class="travel-bar" id="travelSetup">' + UI.icon("route") +
      '<span class="travel-home">Дом: <b>' + UI.esc(home.label) + "</b></span>" +
      '<span class="travel-bar-actions">' +
      '<button class="link-btn" id="homeGeo" type="button">Обновить</button>' +
      '<button class="link-btn" id="homeClear" type="button">Сбросить</button>' +
      "</span></div>"
    );
  }

  function travelControlsHtml(home) {
    if (!home) return "";
    return (
      '<div class="where-controls">' +
      '<div class="chips scroll" id="whereSort" aria-label="Сортировка">' +
      SORTS.map((s) =>
        '<button class="chip' + (state.sort === s[0] ? " active" : "") + '" type="button" data-sort="' + s[0] + '">' +
        UI.esc(s[1]) + "</button>"
      ).join("") +
      "</div>" +
      '<div class="chips scroll" id="whereTravel" aria-label="Время в пути">' +
      TRAVEL_FILTERS.map((t) =>
        '<button class="chip' + (state.maxTravel === t[0] ? " active" : "") + '" type="button" data-travel="' + t[0] + '">' +
        UI.esc(t[1]) + "</button>"
      ).join("") +
      "</div></div>"
    );
  }

  function shellHtml(home) {
    const counts = { my: poolFor("my").length, fav: poolFor("fav").length };
    return (
      '<div class="screen-head"><div><div class="eyebrow">Выбор места</div><h1>Куда поехать</h1>' +
      '<div class="sub">Сравнение прогноза по вашим водоёмам и избранным местам</div></div>' +
      '<button class="icon-btn" id="whereRefresh" type="button" aria-label="Обновить прогноз" title="Обновить прогноз">' +
      UI.icon("refresh") + "</button></div>" +
      '<div class="chips scroll" id="whereScope" aria-label="Среди каких водоёмов сравнивать">' +
      SCOPES.map((s) =>
        '<button class="chip' + (state.scope === s[0] ? " active" : "") + '" type="button" data-scope="' + s[0] + '">' +
        UI.esc(s[1]) + " (" + counts[s[0]] + ")</button>"
      ).join("") +
      "</div>" +
      '<label class="search">' + UI.icon("search") +
      '<input id="whereSearch" type="search" aria-label="Поиск водоёма" placeholder="' +
      (state.scope === "my" ? "Поиск по своим водоёмам" : "Поиск по избранным") +
      '" value="' + UI.esc(state.query) + '" /></label>' +
      '<div class="chips scroll" id="whereDays" aria-label="На какой срок сравнить">' +
      MODES.map((m) =>
        '<button class="chip' + (state.mode === m[0] ? " active" : "") + '" type="button" data-mode="' + m[0] + '">' +
        UI.esc(m[1]) + "</button>"
      ).join("") +
      "</div>" +
      travelSetupHtml(home) +
      travelControlsHtml(home) +
      '<div id="whereList"><div class="card loading">Считаем прогноз…</div></div>'
    );
  }

  function askGeo(el) {
    if (!navigator.geolocation) {
      UI.toast("Геолокация недоступна");
      return;
    }
    UI.toast("Определяем местоположение…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        K.travel.setHome({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: "Моё место" });
        UI.toast("Дом сохранён");
        mount(el);
      },
      () => UI.toast("Не удалось определить местоположение"),
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 600000 }
    );
  }

  function bind(el) {
    el.querySelector("#whereRefresh").addEventListener("click", () => load(el, true));

    el.querySelector("#whereScope").addEventListener("click", (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest("[data-scope]") : null;
      if (!btn) return;
      const scope = btn.getAttribute("data-scope");
      if (scope === state.scope) return;
      state.scope = scope;
      state.query = "";
      const search = el.querySelector("#whereSearch");
      if (search) {
        search.value = "";
        search.placeholder = scope === "my" ? "Поиск по своим водоёмам" : "Поиск по избранным";
      }
      el.querySelectorAll("#whereScope [data-scope]").forEach((b) => b.classList.toggle("active", b === btn));
      load(el, false);
    });

    el.querySelector("#whereDays").addEventListener("click", (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest("[data-mode]") : null;
      if (!btn) return;
      const mode = btn.getAttribute("data-mode");
      if (mode === state.mode) return;
      state.mode = mode;
      el.querySelectorAll("#whereDays [data-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      load(el, false);
    });

    const sortBox = el.querySelector("#whereSort");
    if (sortBox) {
      sortBox.addEventListener("click", (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-sort]") : null;
        if (!btn) return;
        const sort = btn.getAttribute("data-sort");
        if (sort === state.sort) return;
        state.sort = sort;
        el.querySelectorAll("#whereSort [data-sort]").forEach((b) => b.classList.toggle("active", b === btn));
        load(el, false);
      });
    }

    const travelBox = el.querySelector("#whereTravel");
    if (travelBox) {
      travelBox.addEventListener("click", (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-travel]") : null;
        if (!btn) return;
        const maxTravel = Number(btn.getAttribute("data-travel")) || 0;
        if (maxTravel === state.maxTravel) return;
        state.maxTravel = maxTravel;
        el.querySelectorAll("#whereTravel [data-travel]").forEach((b) => b.classList.toggle("active", b === btn));
        load(el, false);
      });
    }

    const geo = el.querySelector("#homeGeo");
    if (geo) geo.addEventListener("click", () => askGeo(el));
    const minsk = el.querySelector("#homeMinsk");
    if (minsk) {
      minsk.addEventListener("click", () => {
        K.travel.setHome(K.travel.MINSK);
        UI.toast("Дом сохранён: Минск");
        mount(el);
      });
    }
    const clearHome = el.querySelector("#homeClear");
    if (clearHome) {
      clearHome.addEventListener("click", () => {
        K.travel.setHome(null);
        state.sort = "score";
        state.maxTravel = 0;
        UI.toast("Дом убран");
        mount(el);
      });
    }

    const search = el.querySelector("#whereSearch");
    search.addEventListener(
      "input",
      UI.debounce(() => {
        state.query = search.value.trim();
        load(el, false);
      }, 180)
    );
  }

  function renderEntries(el, list, poolAll, entries) {
    let html = '<div class="where-list">' + entries.map(cardHtml).join("") + "</div>";
    const sortText = state.sort === "near"
      ? "по времени в пути"
      : state.sort === "balance"
        ? "по балансу балла и дороги"
        : "по лучшему прогнозу " + MODE_HINT[state.mode];
    const home = K.travel ? K.travel.home() : null;
    html +=
      '<p class="where-note muted small">' +
      UI.esc("Баллы те же, что на экране прогноза. Список отсортирован " + sortText + "." +
        (home ? " Дорога — оценка по прямой, без пробок." : "")) +
      "</p>";
    if (poolAll.length === 1 && !state.query && !state.maxTravel) {
      html +=
        '<div class="card where-tip"><b>Сравнить пока не с чем</b>' +
        '<p class="muted small">Добавьте ещё один водоём или отметьте избранные — они появятся в сравнении.</p>' +
        '<a class="btn small ghost" href="#/waters/new">Добавить водоём</a></div>';
    }
    html +=
      '<p class="disclaimer">Сравнение помогает выбрать, куда поехать, по тем же баллам, что и прогноз. ' +
      "Это ориентир, а не гарантия улова.</p>";
    list.innerHTML = html;
  }

  function load(el, force) {
    const list = el.querySelector("#whereList");
    if (!list) return;
    state.token += 1;
    const token = state.token;
    const poolAll = poolFor(state.scope);
    if (!poolAll.length) {
      list.innerHTML = emptyHtml(state.scope);
      return;
    }
    const home = K.travel ? K.travel.home() : null;
    const q = state.query.toLowerCase();
    let pool = poolAll.filter((w) => matchesQuery(w, q));
    if (home && state.maxTravel > 0) {
      pool = pool.filter((w) => {
        const tr = K.travel.forWater(w, home);
        return tr && tr.minutes <= state.maxTravel;
      });
    }
    if (!pool.length) {
      const filteredByRoad = home && state.maxTravel > 0;
      list.innerHTML =
        '<p class="empty">' +
        UI.esc(filteredByRoad ? "В пределах " + state.maxTravel + " мин дороги ничего не найдено." : (EMPTY_SEARCH[state.scope] || "Ничего не найдено.")) +
        '<br /><button class="btn small ghost" id="whereResetSearch" type="button">' +
        (filteredByRoad ? "Показать все" : "Сбросить поиск") + "</button></p>";
      const reset = list.querySelector("#whereResetSearch");
      if (reset) {
        reset.addEventListener("click", () => {
          if (filteredByRoad) {
            state.maxTravel = 0;
            mount(el);
          } else {
            state.query = "";
            const search = el.querySelector("#whereSearch");
            if (search) search.value = "";
            load(el, false);
          }
        });
      }
      return;
    }

    list.innerHTML = '<div class="card loading">' + (force ? "Обновляем погоду…" : "Считаем прогноз…") + "</div>";
    const today = F.todayStr();
    Promise.all(
      pool.map((w) =>
        weatherFor(w, force).then((got) => {
          if (got.error) return { w: w, error: got.error };
          return buildEntry(w, got.wx, state.mode, today, home);
        })
      )
    )
      .then((entries) => {
        if (token !== state.token) return;
        sortEntries(entries, state.mode);
        renderEntries(el, list, poolAll, entries);
      })
      .catch((err) => {
        if (token !== state.token) return;
        console.error(err);
        list.innerHTML =
          '<div class="card empty"><b>Не удалось сравнить прогноз</b>' +
          '<p class="muted">Проверьте подключение к интернету и попробуйте ещё раз.</p>' +
          '<button class="btn" id="whereRetry" type="button">Повторить</button></div>';
        const retry = list.querySelector("#whereRetry");
        if (retry) retry.addEventListener("click", () => load(el, true));
      });
  }

  function mount(el, params) {
    const wanted = params && params.scope;
    if (wanted === "my" || wanted === "fav") {
      if (wanted !== state.scope) {
        state.scope = wanted;
        state.query = "";
      }
    } else if (state.scope !== "my" && state.scope !== "fav") {
      state.scope = defaultScope();
    }
    if (state.scope !== "my" && state.scope !== "fav") state.scope = defaultScope();
    const home = K.travel ? K.travel.home() : null;
    if (!home) {
      state.sort = "score";
      state.maxTravel = 0;
    }
    if (SORTS.every((s) => s[0] !== state.sort)) state.sort = "score";
    if (TRAVEL_FILTERS.every((t) => t[0] !== state.maxTravel)) state.maxTravel = 0;
    el.innerHTML = shellHtml(home);
    bind(el);
    load(el, false);
  }

  function destroy() {
    state.token += 1;
  }

  K.screens = K.screens || {};
  K.screens.where = { mount: mount, destroy: destroy };
})();
