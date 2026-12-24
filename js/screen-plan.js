// Планировщик выезда: чек-лист под прогноз, время выезда, календарь и
// переход к записи результата в дневник.
(function () {
  const K = (window.Klev = window.Klev || {});
  const F = K.forecast;
  const UI = K.ui;

  const state = { token: 0 };
  const GROUPS = ["Снасти", "Наживка", "Прикормка", "Тактика", "Одежда и комфорт", "Прочее", "Моё"];

  function addDays(dateStr, n) {
    const d = new Date(dateStr + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  function dateOptions(selected) {
    const today = F.todayStr();
    const out = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(today, i);
      const prefix = i === 0 ? "Сегодня · " : i === 1 ? "Завтра · " : "";
      out.push({ value: d, label: prefix + UI.fmtDate(d) });
    }
    if (selected && !out.some(function (o) { return o.value === selected; })) {
      out.push({ value: selected, label: UI.fmtDate(selected) });
    }
    return out;
  }

  function fishName(id) {
    const f = id && F.FISH_BY_ID[id];
    return f ? f.name : "";
  }

  function targetFish(plan, ctx) {
    let id = plan.fishId;
    if (!id && ctx && ctx.report && ctx.report.species && ctx.report.species[0]) {
      id = ctx.report.species[0].id;
    }
    return id && F.FISH_BY_ID[id] ? F.FISH_BY_ID[id] : null;
  }

  function fishOptions(waterId, selected) {
    const water = UI.getWater(waterId);
    const ids = water ? F.speciesForWater(water) : [];
    const list = (window.FISH || [])
      .filter(function (f) { return !ids.length || ids.indexOf(f.id) >= 0; })
      .slice()
      .sort(function (a, b) { return a.name.localeCompare(b.name, "ru"); });
    return (
      '<option value=""' + (!selected ? " selected" : "") + ">Любая — подскажет прогноз</option>" +
      list
        .map(function (f) {
          return '<option value="' + UI.esc(f.id) + '"' + (f.id === selected ? " selected" : "") + ">" + UI.esc(f.name) + "</option>";
        })
        .join("")
    );
  }

  function addItem(list, seen, group, text) {
    const clean = String(text || "").trim().replace(/\s+/g, " ").slice(0, 190);
    if (!clean) return;
    const key = group + "|" + clean.toLowerCase();
    if (seen[key]) return;
    seen[key] = true;
    list.push({ group: group, text: clean, done: false });
  }

  // Собирает пункты чек-листа из прогноза, условий и подобранного рецепта.
  function generateItems(ctx, plan) {
    const report = ctx && ctx.report;
    if (!report) return [];
    const water = ctx.water;
    const rows = report.rows || [];
    if (!rows.length) return [];
    const bestRow = rows.reduce(function (a, b) { return b.score > a.score ? b : a; }, rows[0]);
    const bc = bestRow.ctx || {};
    const day = report.day || {};
    const fish = targetFish(plan, ctx);
    const fishId = fish ? fish.id : null;
    const match = K.recipeMatch && K.recipeMatch.pick
      ? K.recipeMatch.pick({ report: report, water: water, ws: ctx.ws, fishId: fishId })
      : null;
    const list = [];
    const seen = {};

    addItem(list, seen, "Снасти", "Удилище и катушка");
    addItem(list, seen, "Снасти", "Леска, поводки и крючки");
    addItem(list, seen, "Снасти", "Подсачек и садок");
    addItem(list, seen, "Снасти", "Стойка или подставка под удилище");
    if (bc.ice) addItem(list, seen, "Снасти", "Зимняя снасть и бур");
    else if (bc.flowing) addItem(list, seen, "Снасти", "Кормушки и грузила под течение");
    else addItem(list, seen, "Снасти", "Поплавок или фидер по условиям");
    if (fish && fish.group === "predator") addItem(list, seen, "Снасти", "Снасть для хищника: спиннинг или живцовая удочка");

    if (match && match.bait) addItem(list, seen, "Наживка", "Наживка: " + match.bait.recipe.title);
    else if (match && match.fallbackBait) addItem(list, seen, "Наживка", match.fallbackBait.title);
    if (fish && Array.isArray(fish.baits) && fish.baits.length) {
      addItem(list, seen, "Наживка", "Запасные наживки: " + fish.baits.slice(0, 3).join(", "));
    } else if (!match || !match.bait) {
      addItem(list, seen, "Наживка", "Возьмите 2–3 вида наживки");
    }

    if (match) {
      if (match.predator) {
        addItem(list, seen, "Прикормка", "Целенаправленная прикормка не нужна — работайте по точке");
      } else if (match.groundbait) {
        const r = match.groundbait.recipe;
        addItem(list, seen, "Прикормка", "Прикормка: " + r.title);
        (r.ingredients || []).forEach(function (ing) {
          if (ing && ing.name) addItem(list, seen, "Прикормка", "Взять: " + ing.name + (ing.amount ? " — " + ing.amount : ""));
        });
        (match.additives || []).forEach(function (a) {
          if (!a || !a.recipe) return;
          addItem(list, seen, "Прикормка", "Добавка: " + a.recipe.title + (a.doseAmount ? " — " + a.doseAmount : ""));
        });
        addItem(list, seen, "Прикормка", "Замешать прикормку на воде из водоёма");
      } else if (match.fallbackGroundbait) {
        addItem(list, seen, "Прикормка", match.fallbackGroundbait.title);
      }
      if (match.regime) {
        addItem(
          list,
          seen,
          "Тактика",
          "Режим кормления: " + match.regime.title + (match.regime.portionLabel ? ", порция " + match.regime.portionLabel : "")
        );
      }
    }

    if (report.windows && report.windows[0]) {
      addItem(list, seen, "Тактика", "Быть на водоёме к окну " + F.formatWindow(report.windows[0]));
    }
    addItem(list, seen, "Тактика", "Наметить 2–3 точки ловли");
    if (Array.isArray(water.points) && water.points.length) {
      const names = water.points.slice(0, 3).map(function (p) { return p && p.name; }).filter(Boolean);
      if (names.length) addItem(list, seen, "Тактика", "Ваши точки: " + names.join(", "));
    }

    const airMin = day.airMin != null ? Number(day.airMin) : null;
    const airMax = day.airMax != null ? Number(day.airMax) : null;
    const windMax = day.windMax != null ? Number(day.windMax) : (bc.wind != null ? Number(bc.wind) : null);
    const precip = day.precipSum != null ? Number(day.precipSum) : (bc.precip != null ? Number(bc.precip) : 0);
    if (precip >= 1 || (bc.precip != null && bc.precip >= 0.3)) {
      addItem(list, seen, "Одежда и комфорт", "Дождевик и чехол для телефона");
    }
    if (windMax != null && windMax >= 7) addItem(list, seen, "Одежда и комфорт", "Ветровка и тёплый слой");
    if ((airMin != null && airMin <= 5) || (bc.water != null && bc.water <= 5)) {
      addItem(list, seen, "Одежда и комфорт", "Термос, перчатки и тёплые носки");
    }
    if (airMax != null && airMax >= 24) addItem(list, seen, "Одежда и комфорт", "Головной убор и запас воды");
    if (bc.ice) addItem(list, seen, "Одежда и комфорт", "Тёплая обувь и нескользящие накладки");
    else if (precip >= 1) addItem(list, seen, "Одежда и комфорт", "Непромокаемая обувь");
    addItem(list, seen, "Одежда и комфорт", "Перекус и вода");

    addItem(list, seen, "Прочее", "Аптечка и личные вещи");
    addItem(list, seen, "Прочее", "Зарядить телефон и проверить прогноз утром");
    return list;
  }

  function suggestedDeparture(plan, ctx) {
    if (!ctx || !ctx.report) return null;
    const win = ctx.report.windows && ctx.report.windows[0];
    if (!win) return null;
    const home = K.travel ? K.travel.home() : null;
    const tr = home && K.travel ? K.travel.forWater(ctx.water, home) : null;
    const travelMin = tr ? tr.minutes : 15;
    const raw = Number(win.startHour) * 60 - travelMin - 15;
    return {
      clock: K.travel.formatClock(raw),
      text: K.travel.departure(win, travelMin),
      raw: raw
    };
  }

  function diaryHref(plan, fromClock) {
    return "#/diary?tab=trips&water=" + encodeURIComponent(plan.waterId) +
      "&date=" + encodeURIComponent(plan.date) +
      (plan.fishId ? "&fish=" + encodeURIComponent(plan.fishId) : "") +
      (fromClock ? "&from=" + encodeURIComponent(fromClock) : "");
  }

  function fmtTemp(v) {
    if (v == null || isNaN(v)) return "";
    const n = Math.round(Number(v) * 10) / 10;
    return (n > 0 ? "+" : n < 0 ? "−" : "") + String(Math.abs(n)).replace(".", ",") + " °C";
  }

  function forecastBoxHtml(ctx, plan) {
    if (!ctx) return '<div class="card loading">Сверяем с прогнозом…</div>';
    if (!ctx.water) {
      return '<div class="card empty"><b>Водоём не найден</b><p class="muted small">Возможно, свой водоём удалён. План остаётся рабочим чек-листом.</p></div>';
    }
    if (!ctx.report) {
      return '<div class="card empty"><b>Прогноза на эту дату сейчас нет</b><p class="muted small">План остаётся рабочим чек-листом, но пересобрать его по свежему прогнозу не получится.</p></div>';
    }
    const rep = ctx.report;
    const label = F.scoreLabel(rep.score);
    const win = rep.windows && rep.windows[0];
    const rows = rep.rows || [];
    const bestRow = rows.reduce(function (a, b) { return b.score > a.score ? b : a; }, rows[0] || {});
    const temp = bestRow && bestRow.ctx && bestRow.ctx.water != null ? bestRow.ctx.water : null;
    const day = rep.day || {};
    const facts = [];
    if (win) facts.push("<span>Лучшее время: <b>" + UI.esc(F.formatWindow(win)) + "</b></span>");
    if (temp != null) facts.push("<span>Вода: <b>" + UI.esc(fmtTemp(temp)) + "</b></span>");
    if (day.airMin != null && day.airMax != null) {
      facts.push("<span>Воздух: <b>" + UI.esc(Math.round(day.airMin) + "…" + Math.round(day.airMax) + " °C") + "</b></span>");
    }
    if (day.windMax != null) facts.push("<span>Ветер до <b>" + UI.esc(Math.round(day.windMax) + " м/с") + "</b></span>");
    if (day.precipSum != null) {
      facts.push("<span>Осадки: <b>" + UI.esc(String(Math.round(day.precipSum * 10) / 10).replace(".", ",") + " мм") + "</b></span>");
    }
    const home = K.travel ? K.travel.home() : null;
    const tr = home && K.travel ? K.travel.forWater(ctx.water, home) : null;
    if (tr) facts.push("<span>Дорога: <b>" + UI.esc(tr.kmText + " · ~" + tr.minutesText) + "</b></span>");
    const fish = targetFish(plan, ctx);
    if (fish) facts.push("<span>Цель: <b>" + UI.esc(fish.name) + "</b></span>");
    return (
      '<div class="card plan-forecast">' +
      '<div class="plan-fc-head"><span class="score-pill" style="background:' + UI.scoreColor(rep.score) + '">' +
      rep.score + "</span><b>" + UI.esc(label.text) + '</b><span class="muted small">' + UI.esc(F.dateLabel(rep.date)) + "</span></div>" +
      (facts.length ? '<div class="where-facts">' + facts.join("") + "</div>" : "") +
      "</div>"
    );
  }

  function progressFor(plan) {
    const total = (plan.items || []).length;
    const done = (plan.items || []).filter(function (i) { return i.done; }).length;
    return { total: total, done: done, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function itemHtml(it) {
    return (
      '<div class="plan-item' + (it.done ? " done" : "") + '" data-id="' + UI.esc(it.id) + '">' +
      '<button type="button" class="plan-check' + (it.done ? " on" : "") + '" data-act="toggle" aria-pressed="' +
      (it.done ? "true" : "false") + '" aria-label="' + (it.done ? "Снять отметку" : "Отметить") + '">' +
      UI.icon("check") + "</button>" +
      '<span class="plan-item-text">' + UI.esc(it.text) + "</span>" +
      '<button type="button" class="mini" data-act="del-item" aria-label="Убрать пункт">' + UI.icon("trash") + "</button>" +
      "</div>"
    );
  }

  function groupsHtml(plan) {
    const map = {};
    (plan.items || []).forEach(function (it) {
      const g = it.group || "Прочее";
      if (!map[g]) map[g] = [];
      map[g].push(it);
    });
    const order = GROUPS.slice();
    Object.keys(map).forEach(function (g) {
      if (order.indexOf(g) < 0) order.push(g);
    });
    return order
      .filter(function (g) { return map[g] && map[g].length; })
      .map(function (g) {
        return (
          '<section class="section plan-group"><div class="section-head"><h2>' + UI.esc(g) + "</h2>" +
          '<span class="muted">' + map[g].length + "</span></div>" +
          '<div class="card list plan-list">' + map[g].map(itemHtml).join("") + "</div></section>"
        );
      })
      .join("");
  }

  function icsPad(n) {
    return String(n).padStart(2, "0");
  }

  function icsLocal(d) {
    return (
      d.getFullYear() + icsPad(d.getMonth() + 1) + icsPad(d.getDate()) + "T" +
      icsPad(d.getHours()) + icsPad(d.getMinutes()) + "00"
    );
  }

  function icsUtc(d) {
    return (
      d.getUTCFullYear() + icsPad(d.getUTCMonth() + 1) + icsPad(d.getUTCDate()) + "T" +
      icsPad(d.getUTCHours()) + icsPad(d.getUTCMinutes()) + icsPad(d.getUTCSeconds()) + "Z"
    );
  }

  function icsEsc(s) {
    return String(s || "")
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  }

  // Складываем строку по 75 байт UTF-8, чтобы кириллица не ломала календарь.
  function utf8Len(ch) {
    const c = ch.charCodeAt(0);
    return c < 128 ? 1 : c < 2048 ? 2 : 3;
  }

  function foldIcs(line) {
    const out = [];
    let cur = "";
    let bytes = 0;
    const limit = 74;
    Array.from(String(line)).forEach(function (ch) {
      const add = utf8Len(ch);
      if (bytes + add > limit && cur) {
        out.push(cur);
        cur = " " + ch;
        bytes = 1 + add;
      } else {
        cur += ch;
        bytes += add;
      }
    });
    out.push(cur);
    return out.join("\r\n");
  }

  function buildIcs(plan, ctx, inputDeparture) {
    const water = UI.getWater(plan.waterId);
    const fish = targetFish(plan, ctx);
    const sug = suggestedDeparture(plan, ctx);
    const win = ctx && ctx.report && ctx.report.windows && ctx.report.windows[0];
    let start;
    if (plan.departure) {
      start = new Date(plan.date + "T" + plan.departure + ":00");
    } else if (sug && (!inputDeparture || inputDeparture === sug.clock)) {
      start = new Date(new Date(plan.date + "T00:00:00").getTime() + sug.raw * 60000);
    } else if (inputDeparture) {
      start = new Date(plan.date + "T" + inputDeparture + ":00");
    } else if (sug) {
      start = new Date(new Date(plan.date + "T00:00:00").getTime() + sug.raw * 60000);
    } else {
      start = new Date(plan.date + "T06:00:00");
    }
    if (isNaN(start.getTime())) start = new Date(plan.date + "T06:00:00");
    const durMin = win ? Math.max(120, (Number(win.endHour) - Number(win.startHour)) * 60 + 30) : 240;
    const end = new Date(start.getTime() + durMin * 60000);
    const lines = [];
    lines.push("BEGIN:VCALENDAR");
    lines.push("VERSION:2.0");
    lines.push("PRODID:-//Klev.by//Plan//RU");
    lines.push("CALSCALE:GREGORIAN");
    lines.push("METHOD:PUBLISH");
    lines.push("BEGIN:VEVENT");
    lines.push("UID:" + icsEsc(plan.id) + "@klev.by");
    lines.push("DTSTAMP:" + icsUtc(new Date()));
    lines.push("DTSTART:" + icsLocal(start));
    lines.push("DTEND:" + icsLocal(end));
    lines.push(foldIcs("SUMMARY:" + icsEsc("Рыбалка: " + (water ? water.name : "водоём"))));
    lines.push(foldIcs("LOCATION:" + icsEsc((water ? water.name : "водоём") + (water && water.district ? ", " + water.district : ""))));
    const desc = [];
    if (fish) desc.push("Цель: " + fish.name);
    if (win) desc.push("Лучшее окно: " + F.formatWindow(win));
    if (plan.note) desc.push("Заметка: " + plan.note);
    desc.push("");
    desc.push("Чек-лист:");
    (plan.items || []).forEach(function (it) {
      desc.push((it.done ? "[x] " : "[ ] ") + it.text);
    });
    lines.push(foldIcs("DESCRIPTION:" + icsEsc(desc.join("\n"))));
    lines.push("BEGIN:VALARM");
    lines.push("TRIGGER:-PT2H");
    lines.push("ACTION:DISPLAY");
    lines.push(foldIcs("DESCRIPTION:" + icsEsc("Скоро выезд: " + (water ? water.name : "рыбалка"))));
    lines.push("END:VALARM");
    lines.push("END:VEVENT");
    lines.push("END:VCALENDAR");
    return lines.join("\r\n") + "\r\n";
  }

  function planCard(p) {
    const done = progressFor(p);
    const fish = fishName(p.fishId);
    return (
      '<a class="plan-card" href="#/plan/' + encodeURIComponent(p.id) + '">' +
      '<div class="plan-card-main"><b>' + UI.esc(UI.waterName(p.waterId)) + "</b>" +
      '<span class="muted small">' + UI.esc(UI.fmtDate(p.date)) + (fish ? " · " + UI.esc(fish) : "") + "</span></div>" +
      '<span class="plan-card-count">' + (done.total ? done.done + "/" + done.total : "—") + "</span>" +
      UI.icon("chevron") +
      "</a>"
    );
  }

  function sortedForList(plans) {
    const today = F.todayStr();
    const upcoming = plans
      .filter(function (p) { return p.date >= today; })
      .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    const past = plans
      .filter(function (p) { return p.date < today; })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    return upcoming.concat(past);
  }

  function renderList(el) {
    const plans = sortedForList(K.store.getPlans());
    el.innerHTML =
      '<div class="screen-head"><div><div class="eyebrow">Поездка</div><h1>Планировщик выезда</h1>' +
      '<div class="sub">Чек-лист под прогноз, время выезда и календарь</div></div></div>' +
      '<a class="where-entry" href="#/plan/new"><span><b>Новый план</b> Собрать список под водоём, дату и цель</span>' + UI.icon("chevron") + "</a>" +
      (plans.length
        ? '<div class="where-list">' + plans.map(planCard).join("") + "</div>"
        : '<div class="card empty"><b>Планов пока нет</b><p class="muted">Соберите чек-лист под прогноз: снасти, наживка, прикормка, одежда и режим кормления. Потом отмечайте пункты по мере сборов.</p><a class="btn primary" href="#/plan/new">Собрать первый план</a></div>') +
      '<p class="disclaimer">План — это удобный список дел и вещей. Он не заменяет прогноз и не гарантирует улов.</p>';
  }

  function renderBuilder(el, query) {
    const prefs = K.store.getPrefs();
    const waters = UI.allWaters();
    const q = query || {};
    let water = UI.getWater(q.water) || UI.getWater(prefs.waterId) || waters[0];
    const today = F.todayStr();
    const maxDate = addDays(today, 6);
    let date = /^\d{4}-\d{2}-\d{2}$/.test(String(q.date || "")) && q.date >= today && q.date <= maxDate ? q.date : today;
    let fish = "";
    if (water && q.fish) {
      const ids = F.speciesForWater(water);
      if (ids.indexOf(q.fish) >= 0) fish = q.fish;
    }
    if (!water) {
      el.innerHTML = '<p class="empty">Сначала добавьте водоём.</p>';
      return;
    }
    el.innerHTML =
      '<a class="back" href="#/plan">' + UI.icon("back") + " Все планы</a>" +
      '<div class="screen-head"><div><div class="eyebrow">План выезда</div><h1>Новый план</h1>' +
      '<div class="sub">Соберём чек-лист по прогнозу на выбранный день</div></div></div>' +
      '<form id="planForm" class="card form">' +
      '<label class="field"><span>Водоём</span><select class="input" id="planWater">' +
      waters.map(function (w) {
        return '<option value="' + UI.esc(w.id) + '"' + (w.id === water.id ? " selected" : "") + ">" + UI.esc(w.name) + "</option>";
      }).join("") +
      "</select></label>" +
      '<div class="field-row">' +
      '<label class="field"><span>Дата</span><select class="input" id="planDate">' +
      dateOptions(date).map(function (d) {
        return '<option value="' + UI.esc(d.value) + '"' + (d.value === date ? " selected" : "") + ">" + UI.esc(d.label) + "</option>";
      }).join("") +
      "</select></label>" +
      '<label class="field"><span>Цель</span><select class="input" id="planFish">' + fishOptions(water.id, fish) + "</select></label>" +
      "</div>" +
      '<p class="muted small">В список попадут снасти, наживка, прикормка с составом, режим кормления, одежда по погоде и важные мелочи. Потом всё можно поправить вручную.</p>' +
      '<div class="action-row"><button class="btn primary" id="planCreate" type="submit">Собрать список</button>' +
      '<a class="btn ghost" href="#/plan">Отмена</a></div>' +
      "</form>";
    const waterSel = el.querySelector("#planWater");
    const fishSel = el.querySelector("#planFish");
    waterSel.addEventListener("change", function () {
      fishSel.innerHTML = fishOptions(waterSel.value, "");
    });
    const form = el.querySelector("#planForm");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      const w = UI.getWater(waterSel.value);
      const d = el.querySelector("#planDate").value;
      const f = fishSel.value;
      if (!w) {
        UI.toast("Выберите водоём");
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
        UI.toast("Выберите дату");
        return;
      }
      const btn = el.querySelector("#planCreate");
      const token = state.token;
      btn.disabled = true;
      btn.textContent = "Собираем…";
      K.weather
        .load(w.lat, w.lon, {})
        .then(function (wx) {
          if (token !== state.token) return;
          const ws = K.water.series(wx, w);
          const reports = F.weekReport(wx, w, f || null, ws);
          const report = reports.filter(function (r) { return r.date === d; })[0];
          if (!report) {
            UI.toast("На эту дату прогноза пока нет");
            btn.disabled = false;
            btn.textContent = "Собрать список";
            return;
          }
          const ctx = { water: w, wx: wx, ws: ws, report: report };
          const items = generateItems(ctx, { waterId: w.id, date: d, fishId: f });
          const plan = K.store.addPlan({ waterId: w.id, date: d, fishId: f, items: items });
          if (!plan) {
            UI.toast("Не удалось сохранить план");
            btn.disabled = false;
            btn.textContent = "Собрать список";
            return;
          }
          UI.toast("План собран");
          location.hash = "#/plan/" + encodeURIComponent(plan.id);
        })
        .catch(function (err) {
          if (token !== state.token) return;
          console.error(err);
          UI.toast("Не удалось загрузить погоду");
          btn.disabled = false;
          btn.textContent = "Собрать список";
        });
    });
  }

  function renderView(el, plan, ctx) {
    const water = UI.getWater(plan.waterId);
    const fish = plan.fishId ? F.FISH_BY_ID[plan.fishId] : null;
    const sug = suggestedDeparture(plan, ctx);
    const depValue = plan.departure || (sug ? sug.clock : "");
    const pr = progressFor(plan);
    el.innerHTML =
      '<a class="back" href="#/plan">' + UI.icon("back") + " Все планы</a>" +
      '<div class="screen-head"><div><div class="eyebrow">План выезда</div><h1>' + UI.esc(water ? water.name : UI.waterName(plan.waterId)) + "</h1>" +
      '<div class="sub">' + UI.esc(UI.fmtDate(plan.date)) + (fish ? " · цель: " + UI.esc(fish.name) : "") + "</div></div></div>" +
      forecastBoxHtml(ctx, plan) +
      '<section class="card plan-progress">' +
      '<div class="plan-progress-head"><b id="planProgressText">Собрано ' + pr.done + " из " + pr.total + '</b><span id="planProgressPct">' + pr.pct + "%</span></div>" +
      '<div class="bar"><i id="planProgressBar" style="width:' + pr.pct + '%"></i></div>' +
      "</section>" +
      '<div class="card form plan-dep-card">' +
      '<label class="field"><span>Время выезда</span><input class="input" type="time" id="planDeparture" value="' + UI.esc(depValue) + '" /></label>' +
      (sug ? '<p class="muted small plan-dep-hint">Подсказка по прогнозу: выехать ' + UI.esc(sug.text) + ".</p>" : "") +
      "</div>" +
      (groupsHtml(plan) || '<div class="card empty"><b>Список пуст</b><p class="muted small">Добавьте пункт ниже или обновите список по прогнозу.</p></div>') +
      '<form id="planAdd" class="plan-add"><input class="input" id="planAddText" maxlength="200" placeholder="Добавить свой пункт" aria-label="Новый пункт" /><button class="btn small primary" type="submit">Добавить</button></form>' +
      '<label class="field plan-note"><span>Заметка к выезду</span><textarea class="input" id="planNote" rows="2" maxlength="300" placeholder="Место, прикормка, договорённости…">' + UI.esc(plan.note || "") + "</textarea></label>" +
      '<div class="action-row"><button class="btn primary" id="planIcs" type="button">' + UI.icon("clock") + " В календарь</button>" +
      (plan.date <= F.todayStr()
        ? '<a class="btn ghost" id="planResult" href="' + diaryHref(plan, depValue) + '">Записать результат</a>'
        : '<span class="plan-result-hint muted small">Результат можно записать в день выезда</span>') +
      "</div>" +
      '<div class="action-row"><button class="btn ghost" id="planRebuild" type="button"' + (ctx && ctx.report ? "" : " disabled") + '>Обновить по прогнозу</button>' +
      '<button class="btn danger" id="planDelete" type="button">Удалить план</button></div>' +
      '<p class="disclaimer">Отмечайте пункты по мере сборов. Время выезда и заметка сохраняются на этом устройстве.</p>';

    function updateProgressUi() {
      const p = progressFor(plan);
      const text = el.querySelector("#planProgressText");
      const pct = el.querySelector("#planProgressPct");
      const bar = el.querySelector("#planProgressBar");
      if (text) text.textContent = "Собрано " + p.done + " из " + p.total;
      if (pct) pct.textContent = p.pct + "%";
      if (bar) bar.style.width = p.pct + "%";
    }

    const dep = el.querySelector("#planDeparture");
    if (dep) {
      dep.addEventListener("change", function () {
        plan.departure = dep.value;
        K.store.updatePlan(plan);
        const link = el.querySelector("#planResult");
        if (link) link.setAttribute("href", diaryHref(plan, dep.value));
        UI.toast("Время выезда сохранено");
      });
    }

    const note = el.querySelector("#planNote");
    if (note) {
      note.addEventListener(
        "input",
        UI.debounce(function () {
          plan.note = note.value;
          K.store.updatePlan(plan);
        }, 450)
      );
    }

    const addForm = el.querySelector("#planAdd");
    if (addForm) {
      addForm.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const input = el.querySelector("#planAddText");
        const text = input.value.trim();
        if (!text) {
          UI.toast("Введите пункт списка");
          return;
        }
        plan.items = (plan.items || []).concat([{ text: text, group: "Моё", done: false }]);
        const saved = K.store.updatePlan(plan) || plan;
        renderView(el, saved, ctx);
        const again = el.querySelector("#planAddText");
        if (again) again.focus();
      });
    }

    el.querySelectorAll(".plan-item").forEach(function (row) {
      const id = row.getAttribute("data-id");
      const item = (plan.items || []).filter(function (i) { return i.id === id; })[0];
      if (!item) return;
      const toggle = row.querySelector('[data-act="toggle"]');
      if (toggle) {
        toggle.addEventListener("click", function () {
          item.done = !item.done;
          K.store.updatePlan(plan);
          row.classList.toggle("done", item.done);
          toggle.classList.toggle("on", item.done);
          toggle.setAttribute("aria-pressed", item.done ? "true" : "false");
          toggle.setAttribute("aria-label", item.done ? "Снять отметку" : "Отметить");
          updateProgressUi();
        });
      }
      const del = row.querySelector('[data-act="del-item"]');
      if (del) {
        del.addEventListener("click", function () {
          plan.items = (plan.items || []).filter(function (i) { return i.id !== id; });
          const saved = K.store.updatePlan(plan) || plan;
          renderView(el, saved, ctx);
        });
      }
    });

    const rebuild = el.querySelector("#planRebuild");
    if (rebuild) {
      rebuild.addEventListener("click", function () {
        if (!ctx || !ctx.report) {
          UI.toast("Свежий прогноз на эту дату недоступен");
          return;
        }
        const oldDone = {};
        (plan.items || []).forEach(function (it) {
          if (it.done) oldDone[String(it.text).toLowerCase()] = true;
        });
        const fresh = generateItems(ctx, plan).map(function (it) {
          it.done = !!oldDone[it.text.toLowerCase()];
          return it;
        });
        plan.items = fresh;
        const saved = K.store.updatePlan(plan) || plan;
        UI.toast("Список обновлён по прогнозу");
        renderView(el, saved, ctx);
      });
    }

    const ics = el.querySelector("#planIcs");
    if (ics) {
      ics.addEventListener("click", function () {
        const text = buildIcs(plan, ctx, dep ? dep.value : "");
        UI.download("klev-plan-" + plan.date + ".ics", text, "text/calendar;charset=utf-8");
        UI.toast("Файл календаря сохранён");
      });
    }

    const delPlan = el.querySelector("#planDelete");
    if (delPlan) {
      delPlan.addEventListener("click", function () {
        if (!confirm("Удалить план выезда?")) return;
        K.store.deletePlan(plan.id);
        UI.toast("План удалён");
        location.hash = "#/plan";
      });
    }
  }

  function mount(el, params) {
    state.token += 1;
    const token = state.token;
    const p = params || {};
    if (p.mode === "new") {
      renderBuilder(el, p.query || {});
      return;
    }
    if (p.mode === "view") {
      const plan = K.store.getPlan(p.id);
      if (!plan) {
        el.innerHTML =
          '<a class="back" href="#/plan">' + UI.icon("back") + " Все планы</a>" +
          '<div class="card empty"><b>План не найден</b><p class="muted">Возможно, он уже удалён.</p><a class="btn primary" href="#/plan">К планам</a></div>';
        return;
      }
      const water = UI.getWater(plan.waterId);
      if (!water) {
        renderView(el, plan, { water: null, wx: null, ws: null, report: null });
        return;
      }
      renderView(el, plan, null);
      K.weather
        .load(water.lat, water.lon, {})
        .then(function (wx) {
          if (token !== state.token) return;
          const ws = K.water.series(wx, water);
          const reports = F.weekReport(wx, water, plan.fishId || null, ws);
          const report = reports.filter(function (r) { return r.date === plan.date; })[0] || null;
          renderView(el, plan, { water: water, wx: wx, ws: ws, report: report });
        })
        .catch(function (err) {
          if (token !== state.token) return;
          console.error(err);
          renderView(el, plan, { water: water, wx: null, ws: null, report: null });
        });
      return;
    }
    renderList(el);
  }

  function destroy() {
    state.token += 1;
  }

  K.screens = K.screens || {};
  K.screens.plan = { mount: mount, destroy: destroy };
})();
