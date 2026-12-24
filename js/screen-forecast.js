// Экран «Прогноз».
(function () {
  const K = (window.Klev = window.Klev || {});
  const F = K.forecast;
  const UI = K.ui;
  const state = { day: 0, waterId: null, wx: null, species: null };

  // Стороны света для поля «Берег» и оценки ветра в берег / с берега.
  const BANK_LABEL = {
    "С": "север", "СВ": "северо-восток", "В": "восток", "ЮВ": "юго-восток",
    "Ю": "юг", "ЮЗ": "юго-запад", "З": "запад", "СЗ": "северо-запад"
  };
  const BANK_DEG = { "С": 0, "СВ": 45, "В": 90, "ЮВ": 135, "Ю": 180, "ЮЗ": 225, "З": 270, "СЗ": 315 };
  const LEVEL_RU = { "низкий": "низкий", "обычный": "обычный", "высокий": "высокий", "прибывает": "прибывает", "падает": "падает" };
  const BOTTOM_LABEL = { "ил": "ил", "песчано-илистое": "песчано-илистое", "песок": "песок", "камень": "камень", "глина": "глина" };

  function visibilityText(v) {
    if (v == null || isNaN(v)) return "—";
    const n = Number(v);
    if (n >= 10000) return "10+ км";
    if (n >= 1000) return (n / 1000).toFixed(n >= 5000 ? 0 : 1).replace(".", ",") + " км";
    return Math.max(0.1, Math.round(n / 100) / 10).toFixed(1).replace(".", ",") + " км";
  }

  function angleDiff(a, b) {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
  }

  // Короткое пояснение, как ветер направлен относительно выбранного берега.
  function bankRelation(water, row) {
    if (!water || !water.bank || BANK_DEG[water.bank] == null || row.windDir == null || isNaN(row.windDir)) return "";
    const shoreDeg = BANK_DEG[water.bank];
    const toShore = (shoreDeg + 180) % 360;
    const where = "Ваш берег — " + BANK_LABEL[water.bank];
    if (angleDiff(row.windDir, toShore) <= 67.5) return where + ": ветер дует в берег.";
    if (angleDiff(row.windDir, shoreDeg) <= 67.5) return where + ": ветер дует с берега.";
    return where + ": ветер вдоль берега.";
  }

  function waterOptions(selectedId) {
    const all = UI.allWaters();
    const favs = K.store.getFavorites();
    const favWaters = all.filter((w) => favs.indexOf(w.id) >= 0);
    const rest = all.filter((w) => favs.indexOf(w.id) < 0);
    function opt(w) {
      return '<option value="' + UI.esc(w.id) + '"' + (w.id === selectedId ? " selected" : "") + ">" + UI.esc(w.name) + "</option>";
    }
    let html = "";
    if (favWaters.length) html += '<optgroup label="Избранные">' + favWaters.map(opt).join("") + "</optgroup>";
    html += '<optgroup label="Все водоёмы">' + rest.map(opt).join("") + "</optgroup>";
    return html;
  }

  function currentRow(wx) {
    const today = F.todayStr();
    const hour = F.currentHour();
    const exact = wx.hours.filter((r) => r.date === today && r.hour === hour)[0];
    if (exact) return exact;
    const future = wx.hours.filter((r) => r.date > today || (r.date === today && r.hour >= hour))[0];
    return future || wx.hours[wx.hours.length - 1];
  }

  function windArrow(deg) {
    if (deg == null) return "";
    return '<span class="wind-arrow" style="transform:rotate(' + Math.round(deg) + 'deg)">↑</span>';
  }

  function chartSvg(report, fish) {
    const rows = report.rows;
    const W = 360, H = 150, left = 6, right = 6, top = 14, base = 122;
    const x = (hour) => left + (hour / 23) * (W - left - right);
    const y = (score) => base - (score / 100) * (base - top);
    const points = rows.map((r) => [x(r.hour), y(r.score)]);
    let line = "M" + points[0][0].toFixed(1) + " " + points[0][1].toFixed(1);
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1], p1 = points[i];
      const cx = (p0[0] + p1[0]) / 2;
      line += " C" + cx.toFixed(1) + " " + p0[1].toFixed(1) + " " + cx.toFixed(1) + " " + p1[1].toFixed(1) + " " + p1[0].toFixed(1) + " " + p1[1].toFixed(1);
    }
    const area = line + " L" + points[points.length - 1][0].toFixed(1) + " " + base + " L" + points[0][0].toFixed(1) + " " + base + " Z";

    let night = "";
    const sr = report.day && report.day.sunrise ? Number(report.day.sunrise.slice(0, 2)) + Number(report.day.sunrise.slice(3, 5)) / 60 : 7;
    const ss = report.day && report.day.sunset ? Number(report.day.sunset.slice(0, 2)) + Number(report.day.sunset.slice(3, 5)) / 60 : 19;
    if (sr > 0) night += '<rect x="' + x(0) + '" y="' + top + '" width="' + (x(sr) - x(0)) + '" height="' + (base - top) + '" fill="rgba(20,40,60,.05)"/>';
    if (ss < 23) night += '<rect x="' + x(ss) + '" y="' + top + '" width="' + (x(23) - x(ss)) + '" height="' + (base - top) + '" fill="rgba(20,40,60,.05)"/>';

    let bands = "";
    (report.windows || []).forEach((w) => {
      const x1 = x(Math.max(0, w.startHour - 0.5));
      const x2 = x(Math.min(23, w.endHour - 0.5));
      bands += '<rect x="' + x1.toFixed(1) + '" y="' + top + '" width="' + Math.max(3, x2 - x1).toFixed(1) + '" height="' + (base - top) + '" rx="6" fill="rgba(31,138,76,.10)"/>';
    });

    // Солунарные окна — короткие метки у верхнего края графика.
    let solunar = "";
    ((report.moonDay && report.moonDay.windows) || []).forEach((w) => {
      const x1 = x(Math.max(0, w.start));
      const x2 = x(Math.min(23, w.end));
      solunar += '<rect x="' + x1.toFixed(1) + '" y="3" width="' + Math.max(2, x2 - x1).toFixed(1) + '" height="4" rx="2" fill="' + (w.weight >= 1 ? "rgba(62,108,196,.60)" : "rgba(62,108,196,.32)") + '"/>';
    });

    let grid = "";
    [0, 25, 50, 75, 100].forEach((v) => {
      grid += '<line x1="' + left + '" x2="' + (W - right) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="rgba(30,50,40,.08)" stroke-width="1"/>';
    });

    let labels = "";
    [0, 6, 12, 18, 23].forEach((h) => {
      const anchor = h === 0 ? "start" : h === 23 ? "end" : "middle";
      const tx = h === 0 ? left + 1 : h === 23 ? W - right - 1 : x(h);
      labels += '<text x="' + tx.toFixed(1) + '" y="' + (H - 4) + '" text-anchor="' + anchor + '" font-size="9" fill="#7a8b80">' + h + ":00</text>";
    });

    const maxIdx = rows.reduce((best, r, i) => (r.score > rows[best].score ? i : best), 0);
    const maxPoint = points[maxIdx];
    const aria = fish ? "Почасовой график клёва: " + fish.name : "Почасовой график клёва";

    return (
      '<svg class="chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + UI.esc(aria) + '">' +
      grid + night + bands + solunar +
      '<path d="' + area + '" fill="url(#klevGrad)"/>' +
      '<path d="' + line + '" fill="none" stroke="#1f8a4c" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="' + maxPoint[0].toFixed(1) + '" cy="' + maxPoint[1].toFixed(1) + '" r="3.6" fill="#1f8a4c" stroke="#fff" stroke-width="1.6"/>' +
      labels +
      '<defs><linearGradient id="klevGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(31,138,76,.30)"/><stop offset="100%" stop-color="rgba(31,138,76,0)"/></linearGradient></defs>' +
      "</svg>"
    );
  }

  function dayTitle(rep) {
    const d = new Date(rep.date + "T12:00:00");
    const today = F.todayStr();
    if (rep.date === today) return "сегодня";
    const t = new Date(today + "T12:00:00");
    t.setDate(t.getDate() + 1);
    if (rep.date === t.toISOString().slice(0, 10)) return "завтра";
    return F.WEEKDAYS_FULL[d.getDay()] + ", " + d.getDate() + " " + F.MONTHS_SHORT[d.getMonth()];
  }

  function dateTitleShort(rep) {
    const d = new Date(rep.date + "T12:00:00");
    const today = F.todayStr();
    const base = d.getDate() + " " + F.MONTHS[d.getMonth()] + ", " + F.WEEKDAYS[d.getDay()];
    if (rep.date === today) return "Сегодня · " + base;
    const t = new Date(today + "T12:00:00");
    t.setDate(t.getDate() + 1);
    if (rep.date === t.toISOString().slice(0, 10)) return "Завтра · " + base;
    return capitalizeFirst(F.WEEKDAYS_FULL[d.getDay()]) + " · " + base;
  }

  function capitalizeFirst(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
  }

  function dayShort(rep, i) {
    if (i === 0) return "сегодня";
    if (i === 1) return "завтра";
    const d = new Date(rep.date + "T12:00:00");
    return F.WEEKDAYS[d.getDay()] + ", " + d.getDate() + " " + F.MONTHS_SHORT[d.getMonth()];
  }

  // Строка сравнения: завтра против сегодня или выбранный день против предыдущего.
  function compareBlock(week, selectedIdx) {
    if (!F.comparePhrase || !week || !week.length) return "";
    let a, b, la, lb;
    if (selectedIdx <= 1 && week.length > 1) {
      a = week[0];
      b = week[1];
      la = "сегодня";
      lb = "завтра";
    } else if (selectedIdx > 1) {
      a = week[selectedIdx - 1];
      b = week[selectedIdx];
      la = "в предыдущий день";
      lb = "в этот день";
    } else {
      return "";
    }
    const c = F.compareDays(a, b);
    const phrase = F.comparePhrase(a, b, la, lb);
    if (!c || !phrase) return "";
    return '<div class="compare-note ' + (c.better ? "better" : c.worse ? "worse" : "same") + '">' + UI.esc(capitalizeFirst(phrase)) + "</div>";
  }

  // Сезонный календарь «что ловить в этом месяце» со ссылками в справочник.
  function monthCalendarBlock() {
    if (!F.monthTop) return "";
    const mt = F.monthTop(new Date().getMonth(), 8);
    if (!mt.list || !mt.list.length) return "";
    const prep = (F.MONTHS_PREP || [])[mt.month] || "";
    return (
      '<section class="card month-cal" aria-label="Что ловить в этом месяце">' +
      '<div class="month-cal-head"><div>' +
      '<div class="best-head">Что ловить в ' + UI.esc(prep) + "</div>" +
      '<div class="muted small">Сезонная активность видов — нажмите, чтобы открыть справочник</div>' +
      "</div>" +
      '<a class="btn small ghost" href="#/species">Справочник</a>' +
      "</div>" +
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

  function bestDaysBlock(week, activeIdx, fishName) {
    if (!week.length) return "";
    const ranked = week
      .map((rep, i) => ({ rep: rep, i: i }))
      .sort((a, b) => b.rep.score - a.rep.score);
    const top = ranked.slice(0, 3);
    const best = top[0];
    if (!best.rep.windows[0]) return "";
    const win = F.formatWindow(best.rep.windows[0]);
    const cap = fishName ? ": " + fishName : "";
    const rest = top.slice(1);
    return (
      '<section class="card best-days" aria-label="Лучший день недели">' +
      '<div class="best-head">Лучший день недели' + UI.esc(cap) + "</div>" +
      '<button type="button" class="best-main" data-act="day" data-day="' + best.i + '"' + (best.i === activeIdx ? ' aria-current="true"' : "") + ">" +
      '<span class="best-date">' + UI.esc(dayTitle(best.rep)) + "</span>" +
      '<span class="best-win">' + win + "</span>" +
      '<span class="best-score" style="color:' + UI.scoreColor(best.rep.score) + '">' + best.rep.score + "</span>" +
      "</button>" +
      (rest.length
        ? '<div class="best-rest">' +
          rest
            .map(
              (x) =>
                '<button type="button" class="best-mini" data-act="day" data-day="' + x.i + '">' +
                UI.esc(dayShort(x.rep, x.i)) + ' · <b style="color:' + UI.scoreColor(x.rep.score) + '">' + x.rep.score + "</b></button>"
            )
            .join("") +
          "</div>"
        : "") +
      "</section>"
    );
  }

  function dayStrip(week, selected) {
    return (
      '<div class="day-strip">' +
      week
        .map((rep, i) => {
          const d = new Date(rep.date + "T12:00:00");
          const label = i === 0 ? "Сегодня" : i === 1 ? "Завтра" : F.WEEKDAYS[d.getDay()];
          const win = rep.windows && rep.windows[0] ? F.formatWindow(rep.windows[0]) : "—";
          return (
            '<button class="day-card' + (i === selected ? " active" : "") + '" data-act="day" data-day="' + i + '">' +
            '<span class="day-name">' + label + "</span>" +
            '<span class="day-date">' + d.getDate() + " " + F.MONTHS_SHORT[d.getMonth()] + "</span>" +
            '<span class="day-score" style="color:' + UI.scoreColor(rep.score) + '">' + rep.score + "</span>" +
            '<span class="day-window">' + win + "</span>" +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function hero(water, report, nowRow, ws, fishId) {
    const fish = fishId ? F.FISH_BY_ID[fishId] : null;
    const label = F.scoreLabel(report.score);
    const best = report.windows && report.windows[0];
    const now = nowRow ? (fishId ? F.evaluateSpeciesHour(nowRow, water, fishId, ws) : F.evaluateHour(nowRow, water, ws)) : null;
    const top = report.species.slice(0, 3);
    const moon = K.moon ? K.moon.phase(report.date) : null;
    const cal = K.calibration
      ? (K.calibration.forScope ? K.calibration.forScope(water.id, fishId) : K.calibration.forWater ? K.calibration.forWater(water.id) : null)
      : null;
    return (
      '<section class="hero">' +
      '<div class="hero-score ' + label.cls + '">' +
      '<span class="hero-num">' + report.score + "</span>" +
      '<span class="hero-max">/100</span>' +
      "</div>" +
      '<div class="hero-text">' +
      '<div class="hero-date">' + UI.esc(dateTitleShort(report)) + "</div>" +
      (moon
        ? '<div class="hero-moon" title="Фаза Луны; влияние на клёв — по приметам, слабое">' + moon.icon + " " + UI.esc(moon.name) + ", " + Math.round(moon.illum * 100) + '% <span class="muted">· по приметам</span></div>'
        : "") +
      (fish ? '<div class="hero-for">Для вида: ' + UI.esc(fish.name) + "</div>" : "") +
      '<div class="hero-label">' + label.text + "</div>" +
      (best ? '<div class="hero-window">Лучшее время: <b>' + F.formatWindow(best) + "</b></div>" : "") +
      (now ? '<div class="hero-now">Сейчас примерно ' + now.score + " из 100</div>" : "") +
      (report.confidence
        ? '<div class="hero-conf"><span class="conf-badge ' + UI.esc(report.confidence.level) + '" title="Уверенность зависит от согласия моделей погоды и полноты профиля водоёма">Уверенность прогноза: ' + UI.esc(report.confidence.label) + "</span></div>"
        : "") +
      (cal && cal.applied
        ? '<div class="hero-cal">Личная поправка: <b>' + (cal.bias > 0 ? "+" : cal.bias < 0 ? "−" : "") + Math.abs(cal.bias) + "</b> · " + UI.count(cal.n, "оценка", "оценки", "оценок") + ' <a href="#/accuracy">подробнее</a></div>'
        : "") +
      "</div>" +
      "</section>" +
      (fish
        ? ""
        : '<div class="chips">' +
          top
            .map((s) => {
              const f = F.FISH_BY_ID[s.id];
              return '<a class="chip" href="#/species/' + UI.esc(s.id) + '">' + UI.esc(f ? f.name : s.id) + " · " + s.score + "</a>";
            })
            .join("") +
          "</div>")
    );
  }

  function currentWater(ws, row) {
    const info = ws && ws.days ? ws.days[row.date] : null;
    const temp = ws && ws.byTime && ws.byTime[row.time] != null ? ws.byTime[row.time] : null;
    return { temp: temp, ice: !!(info && info.ice) };
  }

  function signed(v) {
    const n = Math.round(Number(v || 0) * 10) / 10;
    return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(1);
  }

  // Подробности по гидрологии: уровень воды, дата замера, регулирование,
  // влияние дождей и ветра в берег, прозрачность после дождя.
  function hydrologyDetails(row, water, ws) {
    if (!F.contextFor || !F.levelInfo) return "";
    const ctx = F.contextFor(row, water, ws);
    const lvl = F.levelInfo(ctx);
    const shift = F.clarityAfterRain ? F.clarityAfterRain(ctx.clarity, ctx) : { clarity: ctx.clarity, shift: 0, changed: false };
    const r24 = row.rain24 != null ? row.rain24 : 0;
    const r48 = row.rain48 != null ? row.rain48 : 0;
    const lvlDate = /^\d{4}-\d{2}-\d{2}$/.test(String(lvl.levelDate || "")) ? lvl.levelDate : "";
    const levelName = lvl.level ? LEVEL_RU[lvl.level] || lvl.level : "";
    const levelNote = lvl.levelFromHistory && lvl.levelRaw
      ? " (по двум замерам: " + (LEVEL_RU[lvl.levelPrev] || lvl.levelPrev || "—") + " → " + (LEVEL_RU[lvl.levelRaw] || lvl.levelRaw) + ")"
      : "";
    const parts = [];
    parts.push(
      "<p><b>Уровень воды:</b> " + (levelName ? UI.esc(levelName) + UI.esc(levelNote) : "не указан") +
      " · <b>замер:</b> " + (lvlDate ? UI.esc(UI.fmtDate(lvlDate)) + (lvl.ageDays != null ? " (" + UI.esc(UI.count(lvl.ageDays, "день", "дня", "дней")) + " назад)" : "") : "дата не указана") +
      " · <b>регулируемый:</b> " + (lvl.regulated ? "да" : "нет") +
      (lvl.levelHistoryCount > 1 ? " · <b>наблюдений:</b> " + lvl.levelHistoryCount : "") + "</p>"
    );
    if (lvl.hasLevel && lvl.aged) {
      parts.push(
        "<p>" + (lvl.stale
          ? "Замер уровня устарел — влияние уровня на балл не учитывается."
          : "Замер уровня не свежий — влияние уровня ослаблено примерно до " + Math.round(lvl.freshness * 100) + "%.") + "</p>"
      );
    }
    const hydro = [];
    if (r24 > 0 || r48 > 0) hydro.push("дожди за 24 ч — " + r24.toFixed(1) + " мм, за 48 ч — " + r48.toFixed(1) + " мм");
    if (lvl.rainRise) hydro.push("после дождей низкий или падающий уровень может подняться — это благоприятно");
    else if (lvl.rainHigh) hydro.push("высокий уровень после дождей может ещё держаться");
    else if (lvl.wet) hydro.push("дожди освежают воду, возможен небольшой подъём уровня");
    if (lvl.windSetup) hydro.push("ветер в берег нагоняет воду к вашему берегу" + (lvl.windBoost ? " — для низкого уровня это плюс" : ""));
    if (lvl.regulated) hydro.push("водоём регулируемый: сбросы и подъём уровня меняют картину быстрее");
    if (hydro.length) parts.push("<p><b>Гидрология:</b> " + UI.esc(hydro.join("; ")) + ".</p>");
    else if (!lvl.hasLevel) parts.push('<p class="muted">Уровень воды не указан в профиле — в балле он не учитывается; заметных дождей за 24–48 ч нет.</p>');
    else parts.push('<p class="muted">Заметных дождей за 24–48 ч нет' + (lvl.regulated ? "; уровень зависит от сбросов" : "") + ".</p>");
    let clar = "<p><b>Прозрачность:</b> " + (water.clarity ? UI.esc(water.clarity) : "не указана");
    if (water.clarity) {
      if (shift.changed) clar += " → после дождя ожидается <b>" + UI.esc(shift.clarity) + "</b>";
      else if (r24 >= 1.5 || r48 >= 1.5) clar += " (дожди за 24–48 ч её не меняют)";
    }
    clar += "</p>";
    parts.push(clar);
    return (
      '<details class="obs-box">' +
      "<summary>Уровень и прозрачность: подробнее</summary>" +
      '<div class="pressure-details">' + parts.join("") +
      '<p class="muted small">Уровень воды, дата его замера и признак регулируемого водоёма задаются в профиле. Если уровень сохраняли на разные даты, направление (прибывает или падает) определяется по двум последним наблюдениям: в пределах 14 дней для обычных водоёмов и 7 дней для регулируемых. Если дата замера не указана, уровень учитывается как актуальный. Дожди за 24–48 ч и ветер в берег дают поправку к уровню, когда для этого есть данные; сильные дожди дополнительно снижают прозрачность. <a href="#/waters/edit/' + UI.esc(water.id) + '">Уточнить профиль</a></p>' +
      "</div></details>"
    );
  }

  // Ключевые точки водоёма из профиля: ориентиры, глубина, дно и заметки.
  function pointsBlock(water) {
    const pts = Array.isArray(water.points) ? water.points.filter((p) => p && (p.name || p.note || p.depth != null || (p.lat != null && p.lon != null))) : [];
    if (!pts.length) return "";
    return (
      '<section class="card points-card" aria-label="Ключевые точки водоёма">' +
      '<div class="best-head">Ваши точки на водоёме</div>' +
      '<div class="points-view">' +
      pts
        .map((p) => {
          const meta = [];
          if (p.depth != null && p.depth !== "" && !isNaN(Number(p.depth))) meta.push("глубина " + Number(p.depth).toFixed(1).replace(".", ",") + " м");
          if (p.bottom) meta.push("дно: " + (BOTTOM_LABEL[p.bottom] || p.bottom));
          const coords = p.lat != null && p.lon != null && !isNaN(Number(p.lat)) && !isNaN(Number(p.lon)) ? Number(p.lat).toFixed(4) + ", " + Number(p.lon).toFixed(4) : "";
          return (
            '<div class="point-item">' +
            '<div class="point-title"><b>' + UI.esc(p.name || "Точка") + "</b>" +
            (coords ? '<span class="muted small">' + UI.esc(coords) + "</span>" : "") +
            "</div>" +
            (meta.length ? '<div class="fish-tags">' + UI.esc(meta.join(" · ")) + "</div>" : "") +
            (p.note ? '<p class="point-note">' + UI.esc(p.note) + "</p>" : "") +
            "</div>"
          );
        })
        .join("") +
      "</div>" +
      '<p class="muted small points-foot">Точки сохранены в профиле водоёма. <a href="#/waters/edit/' + UI.esc(water.id) + '">Изменить точки</a></p>' +
      "</section>"
    );
  }

  function weatherCard(wx, water, row, ws) {
    const desc = K.weather.describe(row.code);
    const pDay = row.pressureDay != null ? row.pressureDay : row.pressureTrend || 0;
    const p6 = row.pressureTrend || 0;
    const p3 = row.pressureTrend3 != null ? row.pressureTrend3 : 0;
    const accel = row.pressureAccel != null ? row.pressureAccel : 0;
    const pNext3 = row.pressureNext3;
    const rain24 = row.rain24 != null ? row.rain24 : null;
    const rain48 = row.rain48 != null ? row.rain48 : null;
    const rainNext3 = row.rainNext3 != null ? row.rainNext3 : null;
    const pMm = K.weather.mmHg(row.pressure);
    const pMslMm = K.weather.mmHg(row.pressureMsl);
    const trendIcon = pDay > 0.8 ? "↑" : pDay < -0.8 ? "↓" : "→";
    const trendText = "за сутки " + signed(pDay) + " мм";
    const sun = (wx.days || []).filter((d) => d.date === row.date)[0] || {};
    const cw = currentWater(ws, row);
    const obs = ws && ws.observed;
    const obsStale = ws && ws.obsStale;
    const obsValue = K.store.getWaterObs ? K.store.getWaterObs(water.id) || {} : {};
    const obsHistory = K.store.getWaterObsHistory
      ? K.store.getWaterObsHistory(water.id) || []
      : obsValue && obsValue.temp != null && obsValue.date
        ? [{ temp: obsValue.temp, date: obsValue.date }]
        : [];
    const usedCount = ws && ws.observedAll ? ws.observedAll.length : obs ? obs.count || 1 : 0;
    const inWindow = (d) => (wx.days || []).some((x) => x.date === d);
    const staleCount = obsHistory.filter((o) => !inWindow(o.date)).length;
    const waterNote = cw.ice ? "подо льдом" : usedCount > 1 ? "по " + usedCount + " замерам" : obs ? "с учётом замера" : obsStale || obsHistory.length ? "замер устарел" : "оценка";
    const today = F.todayStr();
    const minDate = wx.days && wx.days[0] ? wx.days[0].date : today;
    const latestObs = obsHistory.length ? obsHistory[obsHistory.length - 1] : null;
    const latestUsable = latestObs && latestObs.date >= minDate && latestObs.date <= today;
    const obsDate = latestUsable ? latestObs.date : today;
    const obsListHtml = obsHistory.length
      ? '<div class="obs-list">' +
        obsHistory
          .slice()
          .reverse()
          .map((o) => {
            const ok = inWindow(o.date);
            return (
              '<div class="obs-item"><span>' + UI.esc(UI.fmtDate(o.date)) + " — <b>" + UI.esc(o.temp) + '°</b> <span class="muted small">' + (ok ? "учтён" : "вне окна") + "</span></span>" +
              '<button class="btn small ghost" type="button" data-act="obs-remove" data-date="' + UI.esc(o.date) + '">Убрать</button></div>'
            );
          })
          .join("") +
        "</div>"
      : "";
    const vis = row.visibility != null && !isNaN(row.visibility) ? Number(row.visibility) : null;
    const stormProb = row.stormProb != null && !isNaN(row.stormProb) ? Number(row.stormProb) : null;
    const snowDepth = row.snowDepth != null && !isNaN(row.snowDepth) ? Number(row.snowDepth) : null;
    const snowCm = snowDepth != null ? Math.round(snowDepth * 100) : null;
    const alerts = [];
    if (vis != null && vis < 4000) alerts.push("Туман/дымка: видимость " + visibilityText(vis));
    if (stormProb != null && stormProb >= 40) alerts.push("Вероятность грозы " + Math.round(stormProb) + "%");
    if (snowCm != null && snowCm >= 1) alerts.push("Снежный покров " + snowCm + " см");
    const envParts = [];
    if (vis != null) envParts.push("видимость " + visibilityText(vis));
    if (stormProb != null) envParts.push("вероятность грозы " + Math.round(stormProb) + "%");
    if (snowCm != null) envParts.push("снежный покров " + snowCm + " см");
    return (
      '<section class="card weather">' +
      '<div class="weather-main">' +
      '<div class="weather-emoji">' + desc[1] + "</div>" +
      '<div><div class="weather-temp">' + Math.round(row.air) + "°</div>" +
      '<div class="weather-desc">' + desc[0] + "</div></div>" +
      "</div>" +
      '<div class="weather-grid">' +
      '<div><span>Вода</span><b>' + (cw.temp == null ? "—" : cw.temp.toFixed(1) + "°") + "</b><small>" + waterNote + "</small></div>" +
      '<div><span>Давление</span><b>' + (pMm == null ? "—" : Math.round(pMm) + " мм") + " " + trendIcon + "</b><small>" + trendText + "</small></div>" +
      '<div><span>Ветер</span><b>' + (row.wind == null ? "—" : row.wind.toFixed(1) + " м/с") + "</b><small>" + windArrow(row.windDir) + " " + K.weather.compass(row.windDir) + "</small></div>" +
      '<div><span>Облачность</span><b>' + Math.round(row.cloud) + "%</b></div>" +
      (vis != null ? '<div><span>Видимость</span><b>' + visibilityText(vis) + "</b>" + (vis < 4000 ? "<small>туман/дымка</small>" : "") + "</div>" : "") +
      (stormProb != null && stormProb >= 5 ? '<div><span>Гроза</span><b>' + Math.round(stormProb) + "%</b></div>" : "") +
      (snowCm != null && snowCm >= 1 ? '<div><span>Снег</span><b>' + snowCm + " см</b></div>" : "") +
      "</div>" +
      (alerts.length ? '<div class="weather-alerts">' + alerts.map((a) => '<span class="weather-alert">' + UI.esc(a) + "</span>").join("") + "</div>" : "") +
      '<div class="weather-foot">' + UI.esc(water.district || "") + " · рассвет " + (sun.sunrise || "—") + ", закат " + (sun.sunset || "—") + "</div>" +
      '<details class="obs-box">' +
      "<summary>Давление: подробнее</summary>" +
      '<div class="pressure-details">' +
      "<p><b>На уровне водоёма:</b> " + (pMm == null ? "—" : pMm.toFixed(1) + " мм рт. ст.") + (row.pressure != null ? " (" + Math.round(row.pressure) + " гПа)" : "") + "</p>" +
      "<p><b>На уровне моря:</b> " + (pMslMm == null ? "—" : pMslMm.toFixed(1) + " мм рт. ст.") + (row.pressureMsl != null ? " (" + Math.round(row.pressureMsl) + " гПа)" : "") + "</p>" +
      "<p><b>Изменение:</b> за 3 ч " + signed(p3) + " мм, за 6 ч " + signed(p6) + " мм, за сутки " + signed(pDay) + " мм" + (wx.elevation != null ? " · высота местности ~" + wx.elevation + " м" : "") + "</p>" +
      "<p><b>Ускорение:</b> " + signed(accel) + " мм (насколько темп за 3 ч отличается от среднего за 6 ч)" + (pNext3 != null ? " · <b>через 3 часа:</b> " + signed(pNext3) + " мм" : "") + "</p>" +
      '<p class="muted small">Основное значение — давление на уровне водоёма, как в бытовых прогнозах и мм рт. ст. На уровне моря оно выше на величину, зависящую от высоты (в Минске — примерно на 19–20 мм). В балл клёва входит давление на уровне водоёма.</p>' +
      "</div>" +
      "</details>" +
      '<details class="obs-box">' +
      "<summary>Осадки и модели: подробнее</summary>" +
      '<div class="pressure-details">' +
      "<p><b>Осадки за 24 ч:</b> " + (rain24 == null ? "—" : rain24.toFixed(1) + " мм") + " · <b>за 48 ч:</b> " + (rain48 == null ? "—" : rain48.toFixed(1) + " мм") + "</p>" +
      "<p><b>Ожидается за 3 часа:</b> " + (rainNext3 == null ? "—" : rainNext3.toFixed(1) + " мм") + (row.precipProb != null && !isNaN(row.precipProb) ? " · <b>вероятность осадков в этот час:</b> " + Math.round(row.precipProb) + "%" : "") + "</p>" +
      (envParts.length ? "<p><b>Видимость и осадки:</b> " + UI.esc(envParts.join(" · ")) + "</p>" : "") +
      (wx.models > 1
        ? "<p><b>Модели:</b> " + wx.models + " (ECMWF, ICON, GFS) · разброс давления " + (row.spreadPress != null ? "±" + row.spreadPress.toFixed(1) + " мм" : "—") + (sun.spreadPrecip != null ? " · разброс осадков на сутки ±" + sun.spreadPrecip.toFixed(1) + " мм" : "") + (sun.spreadTemp != null ? " · температуры ±" + sun.spreadTemp.toFixed(1) + " °C" : "") + (sun.spreadWind != null ? " · ветра ±" + sun.spreadWind.toFixed(1) + " м/с" : "") + "</p>"
        : '<p class="muted small">Данные одной модели погоды Open-Meteo: разброс между моделями оценить не получается, поэтому уверенность прогноза ниже.</p>') +
      '<p class="muted small">' +
      (wx.models > 1 ? "Погода усредняется по нескольким моделям Open-Meteo: чем меньше разброс, тем выше уверенность прогноза. " : "") +
      "Осадки за прошлые сутки, видимость, вероятность грозы, снежный покров, ускорение падения давления и ветер относительно берега учитываются в балле клёва, когда для них есть данные.</p>" +
      "</div>" +
      "</details>" +
      hydrologyDetails(row, water, ws) +
      '<details class="obs-box"' + (obsHistory.length ? " open" : "") + ">" +
      "<summary>Температура воды: уточнить замером</summary>" +
      '<form id="obsForm" class="obs-form" novalidate>' +
      '<label><span>Ваш замер, °C</span><input class="input" name="temp" type="number" step="0.1" min="-1" max="32" inputmode="decimal" placeholder="например, 2.5" value="' + (latestObs ? UI.esc(latestObs.temp) : "") + '" /></label>' +
      '<label><span>Дата замера</span><input class="input" name="date" type="date" min="' + UI.esc(minDate) + '" max="' + UI.esc(today) + '" value="' + UI.esc(obsDate) + '" /></label>' +
      '<button class="btn small primary" type="submit">Сохранить</button>' +
      (obsHistory.length ? '<button class="btn small ghost" type="button" data-act="obs-clear">' + (obsHistory.length > 1 ? "Убрать все" : "Убрать") + "</button>" : "") +
      "</form>" +
      obsListHtml +
      '<p class="muted small">' +
      (usedCount > 1 ? "Учтено замеров: " + usedCount + " (последний — " + UI.esc(UI.fmtDate(obs.date)) + ": " + obs.temp + "°). " : obs ? "Учтён замер " + UI.esc(UI.fmtDate(obs.date)) + ": " + obs.temp + "°. " : "") +
      (!usedCount && staleCount ? "Сохранённые замеры вне окна прогноза (" + staleCount + ") не учтены. " : "") +
      (usedCount && staleCount ? "Ещё " + staleCount + " вне окна прогноза — не учтены. " : "") +
      "Температура воды рассчитывается по воздуху и глубине водоёма; замеры на месте уточняют оценку на несколько дней вокруг своих дат (доступны последние 7 дней и сегодня). Новый замер на другую дату добавляется к истории, на ту же дату — заменяет её.</p>" +
      "</details>" +
      "</section>"
    );
  }

  function windCard(row, water, ws, fishId) {
    if (!K.advice || !K.advice.wind) return "";
    const info = K.advice.wind(row, water, {
      month: Number(String(row.date).slice(5, 7)) - 1,
      fishId: fishId,
      flowing: !!(ws && ws.params && ws.params.flowing)
    });
    if (!info) return "";
    const wave = K.weather && K.weather.waveEstimate
      ? K.weather.waveEstimate(row.wind, water.area, !!(ws && ws.params && ws.params.flowing))
      : null;
    return (
      '<section class="card wind-card">' +
      '<div class="wind-head">' +
      '<span class="wind-arrow big" style="transform:rotate(' + Math.round(info.deg || 0) + 'deg)">↑</span>' +
      "<b>Ветер: " + UI.esc(info.dir) + ", " + info.speed.toFixed(1) + " м/с</b>" +
      (info.gust != null ? '<span class="muted small">порывы ' + Math.round(info.gust) + " м/с</span>" : "") +
      "</div>" +
      '<p class="wind-text">' + UI.esc(info.text) + "</p>" +
      (bankRelation(water, row) ? '<p class="muted small wind-bank">' + UI.esc(bankRelation(water, row)) + "</p>" : "") +
      (wave ? '<p class="muted small wind-wave">Волна на открытой воде: около ' + wave.h.toFixed(1).replace(".", ",") + " м (оценка по ветру и площади водоёма; у берега и в заливах меньше).</p>" : "") +
      "</section>"
    );
  }

  function solunarBlock(report, water) {
    if (!K.moon) return "";
    const md = report.moonDay;
    const moon = K.moon.phase(report.date);
    if (!moon && !md) return "";
    const wins = md && md.windows ? md.windows : [];
    const big = wins.filter((w) => w.weight >= 1);
    const small = wins.filter((w) => w.weight < 1);
    function winRow(w) {
      return (
        '<li class="solunar-item">' +
        '<span class="solunar-tag ' + (w.weight >= 1 ? "big" : "small") + '">' + (w.weight >= 1 ? "Большое" : "Малое") + "</span>" +
        "<span>" + UI.esc(w.label) + "</span>" +
        "<b>" + K.moon.fmtClock(w.start) + "–" + K.moon.fmtClock(w.end) + "</b>" +
        "</li>"
      );
    }
    const extra = [];
    if (md && md.rise != null) extra.push("восход Луны " + K.moon.fmtClock(md.rise));
    if (md && md.set != null) extra.push("заход Луны " + K.moon.fmtClock(md.set));
    return (
      '<section class="card solunar-card" aria-label="Солунарные окна">' +
      '<div class="solunar-head">' +
      (moon ? '<span class="solunar-emoji">' + moon.icon + "</span>" : "") +
      "<b>" + (moon ? "Луна: " + UI.esc(moon.name) + ", " + Math.round(moon.illum * 100) + "%" : "Луна") + "</b>" +
      '<span class="muted small">по приметам</span>' +
      "</div>" +
      '<div class="solunar-sub">Окна на ' + UI.esc(F.dateLabel(report.date).toLowerCase()) + ":</div>" +
      (wins.length
        ? '<ul class="solunar-list">' + big.map(winRow).join("") + small.map(winRow).join("") + "</ul>"
        : '<p class="muted small">На эти сутки окон нет.</p>') +
      (extra.length ? '<div class="solunar-times">' + UI.esc(extra.join(" · ")) + "</div>" : "") +
      '<p class="muted small solunar-note">Синие метки на графике — солунарные окна (по приметам). Внутри большого окна множитель максимальный, в малое окно и вне окон шансы чуть ниже, поэтому окна могут смещать лучший час внутри дня, но почти не меняют балл дня.</p>' +
      "</section>"
    );
  }

  const VERDICT_LABEL = { better: "Лучше прогноза", as: "Как обещали", worse: "Хуже прогноза" };

  // Быстрая оценка «как прошёл клёв» за сегодня — один тап. Нужна для калибровки модели.
  function feedbackBlock(report, water, fishId) {
    const today = F.todayStr();
    if (report.date !== today) return "";
    const key = fishId || "any";
    const saved = K.store.findFeedback(today, water.id, key);
    const verdict = saved ? saved.verdict : "";
    const best = report.windows && report.windows[0] ? report.windows[0] : null;
    const fish = fishId ? F.FISH_BY_ID[fishId] : null;
    // Сохраняем балл до личной поправки, чтобы калибровка не опиралась на свои же сдвиги.
    const rawScore = report.rawScore != null ? report.rawScore : report.score;
    return (
      '<section class="card feedback-card" id="feedbackCard" data-date="' + UI.esc(today) + '" data-fish="' + UI.esc(key) + '" data-score="' + UI.esc(rawScore) + '" data-from="' + (best ? UI.esc(best.startHour) : "") + '" data-to="' + (best ? UI.esc(best.endHour) : "") + '" aria-label="Оценка прогноза">' +
      '<div class="feedback-head"><h2>Как прошёл клёв?</h2>' +
      '<span class="muted small">' + (fish ? "для вида «" + UI.esc(fish.name) + "»" : "по водоёму") + "</span></div>" +
      '<div class="seg-row feedback-row">' +
      ["better", "as", "worse"]
        .map((v) => {
          const on = verdict === v;
          return (
            '<button type="button" class="seg-btn' + (on ? " active" : "") + '" data-act="verdict" data-value="' + v + '" aria-pressed="' + (on ? "true" : "false") + '">' +
            VERDICT_LABEL[v] +
            "</button>"
          );
        })
        .join("") +
      "</div>" +
      (saved
        ? '<p class="feedback-note">Сохранено: <b>' + UI.esc(VERDICT_LABEL[saved.verdict]) + '</b>. Нажмите кнопку ещё раз, чтобы убрать оценку. <a href="#/accuracy">Точность прогноза</a></p>'
        : '<p class="muted small feedback-note">Один тап после рыбалки. Оценка останется на этом устройстве и поможет точнее настроить прогноз. <a href="#/accuracy">Точность прогноза</a></p>') +
      "</section>"
    );
  }

  function adviceBlock(report, water, ws, nowRow, fishId, isToday) {
    if (!K.advice || !K.advice.today) return "";
    const rows = report.rows || [];
    if (!rows.length) return "";
    let row = null;
    if (isToday && nowRow) row = nowRow;
    if (!row) {
      row = rows.reduce((best, r) => (r.score > best.score ? r : best), rows[0]);
    }
    const res = K.advice.today({ row: row, water: water, ws: ws, report: report, fishId: fishId || null, maxTips: 5 });
    const tips = res.tips || [];
    const recipeCount = (window.RECIPES || []).length;
    if (!tips.length && !recipeCount) return "";
    const fish = fishId ? F.FISH_BY_ID[fishId] : null;
    const title = isToday ? "Как ловить сегодня" : "Как ловить " + F.dateLabel(report.date);
    return (
      '<section class="card advice-card" aria-label="Советы по ловле">' +
      '<div class="advice-head"><h2>' + title + "</h2>" +
      (fish ? '<span class="muted small">для вида «' + UI.esc(fish.name) + "»</span>" : '<span class="muted small">' + (isToday ? "сейчас" : "в лучший час дня") + "</span>") +
      "</div>" +
      (tips.length
        ? '<ul class="advice-list">' +
          tips
            .map((t) => {
              const rec = t.recipe && K.recipes && K.recipes.byId ? K.recipes.byId[t.recipe] : null;
              return (
                '<li class="advice-item">' +
                '<div class="advice-meta"><span class="advice-topic">' + UI.esc(t.topicLabel) + "</span>" +
                '<span class="advice-conf ' + UI.esc(t.confidence) + '" title="' + UI.esc(t.confidenceHint) + '">' + UI.esc(t.confidenceLabel) + "</span></div>" +
                "<p>" + UI.esc(t.text) + "</p>" +
                (rec
                  ? '<a class="advice-recipe-link" href="#/recipes/' + UI.esc(rec.id) + '">' + UI.icon("recipes") + " Рецепт: " + UI.esc(rec.title) + "</a>"
                  : "") +
                "</li>"
              );
            })
            .join("") +
          "</ul>" +
          '<p class="muted small advice-legend">Пометки: «Практика» — устойчивое наблюдение, «Опыт» — частый рабочий приём, «Примета» — народное поверье (влияет на балл слабо).</p>'
        : "") +
      (recipeCount
        ? '<div class="advice-recipes">' +
          '<a class="btn primary wide advice-recipes-btn" href="#/recipes">' + UI.icon("recipes") + " Рецепты и добавки" +
          '<span class="advice-recipes-count">' + recipeCount + "</span></a>" +
          '<p class="muted small advice-recipes-note">Прикормки, наживки и ароматизаторы с составом и пропорциями — по видам, сезонам и типу воды.</p>' +
          "</div>"
        : "") +
      "</section>"
    );
  }

  function matchPctClass(n) {
    return n >= 75 ? "high" : n >= 55 ? "mid" : "low";
  }

  function matchPickHtml(item, role) {
    if (!item) return "";
    const r = item.recipe;
    return (
      '<div class="match-pick">' +
      '<div class="match-pick-head">' +
      '<span class="match-role">' + UI.esc(role) + "</span>" +
      '<span class="match-pct ' + matchPctClass(item.score) + '" title="Соответствие условиям выбранного дня">' + item.score + "%</span>" +
      "</div>" +
      '<a class="match-title" href="#/recipes/' + UI.esc(r.id) + '">' + UI.esc(r.title) + "</a>" +
      '<ul class="match-reasons">' +
      (item.reasons || []).map((t) => "<li>" + UI.esc(t) + "</li>").join("") +
      "</ul>" +
      "</div>"
    );
  }

  function matchBlock(report, water, ws, fishId) {
    if (!K.recipeMatch || !K.recipeMatch.pick) return "";
    const res = K.recipeMatch.pick({ report: report, water: water, ws: ws, fishId: fishId || null });
    if (!res) return "";
    const env = res.env || {};
    const envChips = [];
    if (env.waterTemp != null) envChips.push("Вода " + String(Math.round(env.waterTemp * 10) / 10).replace(".", ",") + " °C");
    envChips.push(env.ice ? "Лёд" : env.flowing ? "Течение" : "Стоячая вода");
    (env.conditions || []).slice(0, 4).forEach((c) => {
      const label = K.recipeMatch.conditionLabel[c] || c;
      envChips.push(label.charAt(0).toUpperCase() + label.slice(1));
    });

    const fishLabel = res.fishName + (fishId ? "" : " · лучший вид дня");
    const dateLabel = report.date === F.todayStr() ? "сегодня" : report.date ? F.dateLabel(report.date) : "";

    let picks = "";
    if (res.predator) {
      picks +=
        '<div class="match-predator"><b>' + UI.esc(res.fishName) + "</b><p>" + UI.esc(res.predatorNote) + "</p></div>";
    } else if (res.groundbait) {
      picks += matchPickHtml(res.groundbait, "Лучшая прикормка");
    } else if (res.fallbackGroundbait) {
      picks +=
        '<div class="match-pick match-fallback">' +
        '<div class="match-pick-head"><span class="match-role">Прикормка</span><span class="match-pct low">запасной вариант</span></div>' +
        '<b class="match-title">' + UI.esc(res.fallbackGroundbait.title) + "</b>" +
        "<p>" + UI.esc(res.fallbackGroundbait.text) + "</p>" +
        '<a class="match-more" href="#/recipes">Открыть справочник рецептов</a>' +
        "</div>";
    }
    if (res.bait) picks += matchPickHtml(res.bait, "Лучшая наживка");
    else if (res.fallbackBait) {
      picks +=
        '<div class="match-pick match-fallback">' +
        '<div class="match-pick-head"><span class="match-role">Наживка</span><span class="match-pct low">запасной вариант</span></div>' +
        '<b class="match-title">' + UI.esc(res.fallbackBait.title) + "</b>" +
        "<p>" + UI.esc(res.fallbackBait.text) + "</p>" +
        "</div>";
    }

    let additives = "";
    if (!res.predator) {
      const addons = res.additives || [];
      additives =
        '<div class="match-addons"><div class="match-role">Добавки в прикормку</div>' +
        (addons.length
          ? addons
              .map(
                (a) =>
                  '<div class="match-addon">' +
                  '<div class="match-addon-head">' +
                  '<a class="match-addon-title" href="#/recipes/' + UI.esc(a.recipe.id) + '">' + UI.esc(a.recipe.title) + "</a>" +
                  '<span class="match-pct ' + matchPctClass(a.score) + '">' + a.score + "%</span>" +
                  "</div>" +
                  '<div class="match-dose"><span>' + UI.esc(a.doseName) + "</span><b>" + UI.esc(a.doseAmount) + "</b></div>" +
                  '<p class="match-addon-note">' + UI.esc((a.reasons || []).slice(0, 2).join("; ")) + "</p>" +
                  "</div>"
              )
              .join("")
          : '<p class="muted small match-empty">Под эти условия выраженная добавка не подобрана: в холодной воде и при слабой активности достаточно основы прикормки. <a href="#/recipes?fish=' +
            encodeURIComponent(res.fishId) +
            '">Все добавки</a></p>') +
        "</div>";
    }

    const regime = res.regime || {};
    return (
      '<section class="card advice-card match-card" id="recipeMatchCard" aria-label="Подбор прикормки и наживки">' +
      '<div class="advice-head match-head"><h2>Подбор прикормки и наживки</h2>' +
      '<span class="muted small">' + UI.esc(fishLabel) + " · " + UI.esc(dateLabel) + " · лучший час " + F.formatHour(res.hour) + "</span></div>" +
      '<div class="chips wrap match-env">' + envChips.map((c) => '<span class="chip static">' + UI.esc(c) + "</span>").join("") + "</div>" +
      picks +
      additives +
      '<div class="match-regime">' +
      '<div class="match-regime-head"><span class="match-role">Режим кормления и порции</span>' +
      (regime.portionLabel ? '<span class="match-portion">порция: ' + UI.esc(regime.portionLabel) + "</span>" : "") +
      "</div>" +
      '<b class="match-regime-title">' + UI.esc(regime.title || "") + "</b>" +
      "<p>" + UI.esc(regime.text || "") + "</p>" +
      "</div>" +
      '<p class="muted small match-note">Процент показывает, насколько рецепт соответствует выбранному дню, водоёму и виду. Подбор не влияет на балл прогноза клёва и не гарантирует улов.</p>' +
      "</section>"
    );
  }

  function speciesOrder(week) {
    const best = {};
    week.forEach((rep) => {
      rep.species.forEach((s) => {
        if (!best[s.id] || s.score > best[s.id]) best[s.id] = s.score;
      });
    });
    return Object.keys(best).sort((a, b) => best[b] - best[a]);
  }

  function fishChips(order, selected) {
    const ids = order.slice(0, 8);
    if (selected && ids.indexOf(selected) < 0) {
      ids.unshift(selected);
      if (ids.length > 8) ids.pop();
    }
    if (!ids.length) return "";
    function chip(id, label) {
      const on = selected ? selected === id : id === "";
      return (
        '<button type="button" class="chip' + (on ? " active" : "") + '" data-act="pick-species" data-fish="' + UI.esc(id || "") + '" aria-pressed="' + (on ? "true" : "false") + '">' +
        UI.esc(label) +
        "</button>"
      );
    }
    return (
      '<div class="chips scroll fish-chips" aria-label="Рыба для графика">' +
      chip("", "Все виды") +
      ids.map((id) => chip(id, F.FISH_BY_ID[id] ? F.FISH_BY_ID[id].name : id)).join("") +
      "</div>"
    );
  }

  function speciesRows(report, water, activeFish) {
    return report.species
      .slice(0, 6)
      .map((s) => {
        const fish = F.FISH_BY_ID[s.id];
        const row = report.rows.filter((r) => r.hour === s.hour)[0];
        const ctx = row ? row.ctx : { water: report.day.water, waterType: water.type };
        const tip = F.tip(s.id, ctx);
        const on = activeFish === s.id;
        return (
          '<div class="species-row' + (on ? " current" : "") + '">' +
          '<a class="species-hit" href="#/species/' + UI.esc(s.id) + '">' +
          '<div class="species-top"><b>' + UI.esc(fish ? fish.name : s.id) + "</b>" +
          '<span class="score-pill" style="background:' + UI.scoreColor(s.score) + '">' + s.score + "</span></div>" +
          '<div class="bar"><i style="width:' + s.score + "%;background:" + UI.scoreColor(s.score) + '"></i></div>' +
          '<div class="species-meta">' + UI.esc(tip.method) + " · " + UI.esc((tip.baits || []).slice(0, 3).join(", ")) + "</div>" +
          "</a>" +
          '<button type="button" class="species-chart-btn' + (on ? " on" : "") + '" data-act="pick-fish" data-fish="' + UI.esc(s.id) + '" aria-label="Показать график для вида ' + UI.esc(fish ? fish.name : s.id) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
          (on ? "Выбран" : "График") +
          "</button>" +
          "</div>"
        );
      })
      .join("");
  }

  const PROFILE_FIELDS = ["depth", "avgDepth", "spotDepth", "flow", "clarity", "vegetation", "bottom", "level"];

  function profileInfo(water) {
    let filled = 0;
    PROFILE_FIELDS.forEach((k) => {
      if (water && water[k] !== undefined && water[k] !== null && water[k] !== "") filled++;
    });
    return { filled: filled, total: PROFILE_FIELDS.length, refined: filled >= 4 };
  }

  function factorsBlock(report, water, fishId) {
    const top = report.species[0];
    if (!top) return "";
    const row = report.rows.filter((r) => r.hour === top.hour)[0];
    if (!row) return "";
    const f = row.species.filter((s) => s.id === top.id)[0];
    if (!f) return "";
    const fish = F.FISH_BY_ID[top.id];
    const items = [
      ["Сезон", f.factors.seasonal],
      ["Температура воды", f.factors.temp],
      ["Время суток", f.factors.time],
      ["Давление", f.factors.pressure],
      ["Ветер", f.factors.wind],
      ["Облачность", f.factors.cloud],
      ["Осадки", f.factors.rain],
      ["Тип водоёма", f.factors.type]
    ];
    const ctx = row.ctx || {};
    const lvlInfo = F.levelInfo ? F.levelInfo(ctx) : {};
    if (water.clarity) {
      items.push(["Прозрачность", f.factors.clarity == null ? 1 : f.factors.clarity]);
      const rainClarityF = f.factors.rainClarity == null ? 1 : f.factors.rainClarity;
      if (Math.abs(rainClarityF - 1) >= 0.004) items.push(["Прозрачность после дождя", rainClarityF]);
    }
    if (water.vegetation) items.push(["Растительность", f.factors.vegetation == null ? 1 : f.factors.vegetation]);
    if (water.bottom) items.push(["Дно", f.factors.bottom == null ? 1 : f.factors.bottom]);
    if (water.level || lvlInfo.hasLevel) {
      const marks = [];
      if (lvlInfo.levelFromHistory) marks.push("по замерам: " + (LEVEL_RU[lvlInfo.level] || lvlInfo.level).toLowerCase());
      if (lvlInfo.rainRise) marks.push("дожди");
      else if (lvlInfo.windBoost) marks.push("ветер в берег");
      if (lvlInfo.aged) marks.push("замер несвежий");
      else if (!lvlInfo.levelDate) marks.push("дата замера не указана");
      const suffix = marks.length ? " (" + marks.join(", ") + ")" : "";
      items.push(["Уровень воды" + suffix, f.factors.level == null ? 1 : f.factors.level]);
    }
    if (water.spotDepth != null && water.spotDepth !== "") items.push(["Глубина ловли", f.factors.spotDepth == null ? 1 : f.factors.spotDepth]);
    if (ctx.rain24 != null && ctx.rain24 >= 1.5) items.push(["Осадки за прошлые сутки", f.factors.rainPast == null ? 1 : f.factors.rainPast]);
    const frontF = f.factors.front == null ? 1 : f.factors.front;
    if (Math.abs(frontF - 1) >= 0.003) items.push(["Надвигающийся фронт", frontF]);
    const shoreF = f.factors.shore == null ? 1 : f.factors.shore;
    if (water.bank && BANK_LABEL[water.bank] && ctx.windDir != null && Math.abs(shoreF - 1) >= 0.003) {
      items.push(["Ветер у вашего берега (" + BANK_LABEL[water.bank] + ")", shoreF]);
    }
    const visF = f.factors.visibility == null ? 1 : f.factors.visibility;
    if (ctx.visibility != null && Math.abs(visF - 1) >= 0.004) items.push(["Видимость (туман/дымка)", visF]);
    const stormF = f.factors.storm == null ? 1 : f.factors.storm;
    if (ctx.stormProb != null && Math.abs(stormF - 1) >= 0.004) items.push(["Вероятность грозы", stormF]);
    const snowF = f.factors.snow == null ? 1 : f.factors.snow;
    if (ctx.snowDepth != null && Math.abs(snowF - 1) >= 0.004) items.push(["Снег на льду", snowF]);
    const airDropF = f.factors.airDrop == null ? 1 : f.factors.airDrop;
    if (Math.abs(airDropF - 1) >= 0.004) items.push(["Погода за сутки", airDropF]);
    const moonF = f.factors.moon == null ? 1 : f.factors.moon;
    if (Math.abs(moonF - 1) >= 0.004) items.push(["Луна", moonF]);
    const pi = profileInfo(water);
    return (
      '<details class="card details">' +
      "<summary>Почему такой прогноз</summary>" +
      '<p class="muted">Влияние условий на активность ' + UI.esc((fish ? fish.name : top.id).toLowerCase()) + " в лучший час (" + F.formatHour(top.hour) + ").</p>" +
      items
        .map((it) => {
          const pct = (Math.round((Math.max(0, Math.min(1.15, it[1])) / 1.15) * 100)) + "%";
          const good = it[1] >= 0.95;
          return '<div class="factor"><span>' + it[0] + '</span><div class="bar small"><i style="width:' + pct + ";background:" + (good ? "#4a9a4a" : "#c99a2e") + '"></i></div></div>';
        })
        .join("") +
      '<p class="profile-note">' +
      (pi.refined ? "Оценка уточнённая" : "Оценка базовая") + ": заполнено " + pi.filled + " из " + pi.total + " параметров водоёма. " +
      '<a href="#/waters/edit/' + UI.esc(water.id) + '">Уточнить глубину, течение и другие данные</a>' +
      "</p>" +
      '<p class="muted small factors-note">Луна — по приметам: солунарные окна слабо меняют шансы внутри дня и могут смещать лучший час, но почти не меняют балл дня. Уровень воды, видимость, гроза, ветер у берега и снег на льду показываются, когда для них есть данные в профиле и погоде; если фактора нет в списке, он нейтральный.</p>' +
      "</details>"
    );
  }

  function body(wx, water) {
    const ws = K.water.series(wx, water);
    const aggWeek = F.weekReport(wx, water, null, ws);
    if (!aggWeek.length) return '<p class="empty">Нет данных прогноза. Попробуйте обновить.</p>';
    const available = F.speciesForWater(water);
    if (state.species && available.indexOf(state.species) < 0) state.species = null;
    if (state.day >= aggWeek.length) state.day = 0;
    const activeWeek = state.species ? F.weekReport(wx, water, state.species, ws) : aggWeek;
    const report = activeWeek[state.day] || activeWeek[0];
    const aggReport = aggWeek[state.day];
    const nowRow = currentRow(wx);
    const selectedDate = report.date;
    const selFish = state.species ? F.FISH_BY_ID[state.species] : null;
    const order = speciesOrder(aggWeek);

    return (
      hero(water, report, nowRow, ws, state.species) +
      weatherCard(wx, water, nowRow, ws) +
      windCard(nowRow, water, ws, state.species) +
      pointsBlock(water) +
      solunarBlock(report, water) +
      bestDaysBlock(activeWeek, state.day, selFish ? selFish.name : "") +
      '<section class="section">' +
      '<div class="section-head"><h2>Лучшие часы</h2><span class="muted">' + F.dateLabel(selectedDate) + (selFish ? " · " + UI.esc(selFish.name) : "") + "</span></div>" +
      fishChips(order, state.species) +
      dayStrip(activeWeek, state.day) +
      compareBlock(activeWeek, state.day) +
      '<div class="card chart-card" id="chartCard">' + chartSvg(report, selFish) +
      (report.windows[0]
        ? '<div class="chart-note">' +
          (selFish ? "Оптимально для вида «" + UI.esc(selFish.name) + "»: " : "Оптимально: ") +
          "<b>" + report.windows.map(F.formatWindow).join(", ") + "</b></div>"
        : "") +
      "</div></section>" +
      '<section class="section"><div class="section-head"><h2>Кого ловить</h2><span class="muted">' + F.dateLabel(selectedDate) + "</span></div>" +
      '<div class="card list">' + speciesRows(aggReport, water, state.species) + "</div></section>" +
      monthCalendarBlock() +
      factorsBlock(report, water, state.species) +
      adviceBlock(report, water, ws, nowRow, state.species, state.day === 0 && report.date === F.todayStr()) +
      matchBlock(report, water, ws, state.species) +
      feedbackBlock(report, water, state.species) +
      '<p class="disclaimer">Прогноз — ориентир, а не гарантия улова. Он собран из сезонности, температуры воды, давления на уровне водоёма и его динамики, ветра (в том числе относительно выбранного берега), облачности, осадков за прошлые сутки и на ближайшие часы, видимости, вероятности грозы, снежного покрова, уровня воды с учётом дождей и регулируемых водохранилищ, прозрачности после дождя, согласия моделей погоды и примет о Луне (солунарные окна). Сверяйте с собственными наблюдениями.</p>' +
      (wx.stale ? '<p class="stale-note">Показаны сохранённые данные: обновить погоду не удалось.</p>' : "")
    );
  }

  function syncHash(water, fishId) {
    if (!history.replaceState) return;
    const hash = "#/p/" + encodeURIComponent(water.id) + (fishId ? "?fish=" + encodeURIComponent(fishId) : "");
    history.replaceState(null, "", hash);
  }

  async function mount(el, params) {
    const prefs = K.store.getPrefs();
    let waterId = (params && params.water) || state.waterId || prefs.waterId;
    let water = UI.getWater(waterId);
    if (!water) {
      const favs = K.store.getFavorites();
      water = UI.getWater(favs[0]) || UI.allWaters()[0];
    }
    if (!water) {
      el.innerHTML = '<p class="empty">Сначала добавьте водоём.</p>';
      return;
    }
    state.waterId = water.id;
    K.store.setPrefs({ waterId: water.id });
    const available = F.speciesForWater(water);
    if (params && params.fish && available.indexOf(params.fish) >= 0) state.species = params.fish;
    else if (state.species && available.indexOf(state.species) < 0) state.species = null;

    el.innerHTML =
      '<div class="screen-head">' +
      '<div><div class="eyebrow">Прогноз клёва</div><h1>' + UI.esc(water.name) + "</h1>" +
      '<div class="sub">' + UI.esc(UI.typeLabel(water.type)) + (water.district ? " · " + UI.esc(water.district) : "") + "</div></div>" +
      '<button class="icon-btn" data-act="fav" aria-label="В избранное">' + UI.icon("star") + "</button>" +
      "</div>" +
      '<div class="picker-row"><select id="waterSelect" class="select" aria-label="Водоём">' + waterOptions(water.id) + "</select>" +
      '<button class="icon-btn" data-act="refresh" aria-label="Обновить">' + UI.icon("refresh") + "</button></div>" +
      '<a class="where-entry" href="#/where"><span><b>Куда поехать?</b> Сравнить мои водоёмы и избранные</span>' + UI.icon("chevron") + "</a>" +
      '<a class="where-entry" href="#/plan/new?water=' + encodeURIComponent(water.id) + '"><span><b>Планировщик выезда</b> Чек-лист, время выезда и календарь</span>' + UI.icon("chevron") + "</a>" +
      '<div id="forecastBody"><div class="card loading">Загружаем погоду…</div></div>';

    const select = el.querySelector("#waterSelect");
    select.addEventListener("change", () => {
      state.day = 0;
      state.species = null;
      state.waterId = select.value;
      K.store.setPrefs({ waterId: select.value });
      if (history.replaceState) history.replaceState(null, "", "#/p/" + encodeURIComponent(select.value));
      mount(el, { water: select.value });
    });

    el.querySelector('[data-act="fav"]').addEventListener("click", () => {
      const list = K.store.toggleFavorite(water.id);
      UI.toast(list.indexOf(water.id) >= 0 ? "Водоём в избранном" : "Убрали из избранного");
      el.querySelector('[data-act="fav"]').classList.toggle("on", list.indexOf(water.id) >= 0);
      select.innerHTML = waterOptions(water.id);
      select.value = water.id;
    });
    el.querySelector('[data-act="refresh"]').addEventListener("click", () => load(el, water, true));

    const favs = K.store.getFavorites();
    if (favs.indexOf(water.id) >= 0) el.querySelector('[data-act="fav"]').classList.add("on");

    load(el, water, false);
  }

  async function load(el, water, force) {
    const box = el.querySelector("#forecastBody");
    if (!box) return;
    box.innerHTML = '<div class="card loading">Загружаем погоду…</div>';
    try {
      const wx = await K.weather.load(water.lat, water.lon, { force: force });
      state.wx = wx;
      renderBody(box, wx, water);
    } catch (err) {
      box.innerHTML =
        '<div class="card empty">' +
        "<b>Не удалось загрузить погоду</b>" +
        '<p class="muted">Проверьте подключение к интернету. Прогноз строится по данным Open-Meteo.</p>' +
        '<button class="btn" data-act="retry">Повторить</button></div>';
      const retry = box.querySelector('[data-act="retry"]');
      if (retry) retry.addEventListener("click", () => load(el, water, true));
    }
  }

  function renderBody(box, wx, water) {
    box.innerHTML = body(wx, water);
    bindBody(box, wx, water);
    bindObs(box, wx, water);
  }

  function bindBody(box, wx, water) {
    const fbCard = box.querySelector("#feedbackCard");
    if (fbCard) {
      fbCard.querySelectorAll('[data-act="verdict"]').forEach((btn) => {
        btn.addEventListener("click", () => {
          const value = btn.getAttribute("data-value");
          const date = fbCard.getAttribute("data-date");
          const fishId = fbCard.getAttribute("data-fish") || "any";
          const current = K.store.findFeedback(date, water.id, fishId);
          if (current && current.verdict === value) {
            K.store.setFeedback({ date: date, waterId: water.id, fishId: fishId, verdict: "" });
            const removed = !K.store.findFeedback(date, water.id, fishId);
            UI.toast(removed ? "Оценка убрана" : "Не удалось убрать оценку");
          } else {
            const score = Number(fbCard.getAttribute("data-score"));
            const from = fbCard.getAttribute("data-from");
            const to = fbCard.getAttribute("data-to");
            const saved = K.store.setFeedback({
              date: date,
              waterId: water.id,
              fishId: fishId,
              verdict: value,
              predicted: {
                score: isNaN(score) ? null : score,
                bestFrom: from !== "" ? Number(from) : null,
                bestTo: to !== "" ? Number(to) : null
              }
            });
            UI.toast(saved ? "Оценка сохранена: " + VERDICT_LABEL[value].toLowerCase() : "Не удалось сохранить оценку");
          }
          renderBody(box, wx, water);
        });
      });
    }
    box.querySelectorAll('[data-act="day"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        state.day = Number(btn.getAttribute("data-day"));
        renderBody(box, wx, water);
        const active = box.querySelector(".day-card.active");
        if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest", inline: "center" });
      });
    });
    box.querySelectorAll('[data-act="pick-species"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-fish") || null;
        state.species = id;
        syncHash(water, id);
        renderBody(box, wx, water);
      });
    });
    box.querySelectorAll('[data-act="pick-fish"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-fish") || null;
        state.species = state.species === id ? null : id;
        syncHash(water, state.species);
        renderBody(box, wx, water);
        const chart = box.querySelector("#chartCard");
        if (chart && chart.scrollIntoView) chart.scrollIntoView({ block: "nearest" });
      });
    });
  }

  function bindObs(box, wx, water) {
    const form = box.querySelector("#obsForm");
    if (!form) return;
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const temp = parseFloat(form.elements.temp.value);
      if (isNaN(temp) || temp < -1 || temp > 32) {
        UI.toast("Введите температуру от −1 до 32 °C");
        form.elements.temp.focus();
        return;
      }
      const today = F.todayStr();
      const dates = (wx.days || []).map((d) => d.date);
      let date = form.elements.date && form.elements.date.value ? form.elements.date.value : today;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = today;
      if (date > today) {
        UI.toast("Дата замера не может быть в будущем");
        return;
      }
      if (dates.length && dates.indexOf(date) < 0) {
        UI.toast("Укажите дату в пределах последних 7 дней");
        return;
      }
      const list = K.store.getWaterObsHistory ? K.store.getWaterObsHistory(water.id) : [];
      const had = list.some((o) => o.date === date);
      K.store.setWaterObs(water.id, { temp: Math.round(temp * 10) / 10, date: date });
      UI.toast(had ? "Замер за " + UI.fmtDate(date) + " обновлён" : date === today ? "Замер учтён в прогнозе" : "Замер за " + UI.fmtDate(date) + " добавлен в историю");
      renderBody(box, wx, water);
    });
    const clear = form.querySelector('[data-act="obs-clear"]');
    if (clear) {
      clear.addEventListener("click", () => {
        const list = K.store.getWaterObsHistory ? K.store.getWaterObsHistory(water.id) : [];
        if (list.length > 1 && !confirm("Убрать все замеры температуры воды для этого водоёма?")) return;
        K.store.setWaterObs(water.id, null);
        UI.toast(list.length > 1 ? "Все замеры убраны" : "Замер убран");
        renderBody(box, wx, water);
      });
    }
    box.querySelectorAll('[data-act="obs-remove"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const date = btn.getAttribute("data-date");
        if (!date) return;
        if (K.store.removeWaterObs) K.store.removeWaterObs(water.id, date);
        else K.store.setWaterObs(water.id, null);
        UI.toast("Замер за " + UI.fmtDate(date) + " убран");
        renderBody(box, wx, water);
      });
    });
  }

  K.screens = K.screens || {};
  K.screens.forecast = { mount: mount };
})();
