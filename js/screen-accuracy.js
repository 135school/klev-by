// Экран «Точность прогноза»: статистика по личным оценкам и выездам,
// включение и выключение персональной поправки к баллу дня.
(function () {
  const K = (window.Klev = window.Klev || {});
  const UI = K.ui;

  function signed(v) {
    const n = Math.round(Number(v) || 0);
    return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
  }

  function pct(part, total) {
    return total ? Math.round((part / total) * 100) : 0;
  }

  function biasClass(v) {
    return v > 0 ? "pos" : v < 0 ? "neg" : "";
  }

  function statsHtml(s) {
    return (
      '<section class="card stats accuracy-stats">' +
      "<div><span>Оценок</span><b>" + s.n + "</b></div>" +
      "<div><span>Совпало</span><b>" + s.hitRate + "%</b></div>" +
      "<div><span>Лучше</span><b>" + s.counts.better + "</b></div>" +
      "<div><span>Хуже</span><b>" + s.counts.worse + "</b></div>" +
      "<div><span>Поправка</span><b class=\"" + biasClass(s.bias) + "\">" + signed(s.bias) + "</b></div>" +
      "</section>"
    );
  }

  function calibrationHtml(s) {
    const on = s.enabled;
    const aggN = s.aggN != null ? s.aggN : s.n;
    let stateText;
    if (!s.n) {
      stateText = "Пока нет оценок. После трёх оценок по водоёму появится первая поправка.";
    } else if (!aggN) {
      stateText = "Есть только оценки по отдельным видам: они настраивают прогноз этих видов. Для поправки к баллу дня нужны оценки по водоёму целиком или выезды.";
    } else if (!s.enough) {
      const left = K.calibration.MIN_N - aggN;
      stateText = "Нужно ещё " + left + " " + UI.plural(left, "оценка", "оценки", "оценок") + " — и поправка начнёт работать.";
    } else if (s.bias === 0) {
      stateText = "По вашим данным прогноз в среднем совпадает с фактом. Поправка не нужна.";
    } else if (s.bias < 0) {
      stateText = "По вашим данным прогноз в среднем завышает клёв на " + Math.abs(s.bias) + " " + UI.plural(Math.abs(s.bias), "балл", "балла", "баллов") + ".";
    } else {
      stateText = "По вашим данным прогноз в среднем занижает клёв на " + s.bias + " " + UI.plural(s.bias, "балл", "балла", "баллов") + ".";
    }
    return (
      '<section class="card cal-card">' +
      '<div class="cal-head"><h2>Личная поправка</h2><span class="badge ' + (on ? "soft" : "") + '">' + (on ? "включена" : "выключена") + "</span></div>" +
      '<p class="muted small">' + UI.esc(stateText) + "</p>" +
      '<p class="muted small">Поправка сдвигает итоговый балл дня и рейтинг «Куда поехать». Оценки по водоёму целиком и выезды настраивают балл дня, оценки по отдельному виду — прогноз этого вида. Почасовой график остаётся базовым, чтобы форма прогноза не искажалась.</p>' +
      '<button class="btn small ' + (on ? "ghost" : "primary") + '" id="calToggle" type="button">' +
      (on ? "Выключить поправку" : "Включить поправку") +
      "</button>" +
      "</section>"
    );
  }

  function waterRowsHtml(s) {
    if (!s.byWater.length) return "";
    return (
      '<section class="section"><div class="section-head"><h2>По водоёмам</h2><span class="muted">' + s.byWater.length + "</span></div>" +
      '<div class="card list accuracy-list">' +
      s.byWater
        .map(function (w) {
          return (
            '<div class="accuracy-row">' +
            '<div class="accuracy-main"><b>' + UI.esc(w.name) + "</b>" +
            '<span class="muted small">' + UI.count(w.n, "оценка", "оценки", "оценок") + " · совпало " + w.hits + "</span></div>" +
            '<span class="accuracy-bias ' + biasClass(w.bias) + '">' + (w.enough ? signed(w.bias) : "—") + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div></section>"
    );
  }

  function monthRowsHtml(s) {
    if (s.byMonth.length < 2) return "";
    return (
      '<details class="card accuracy-recent"><summary>По месяцам</summary>' +
      '<div class="accuracy-months">' +
      s.byMonth
        .map(function (m) {
          return (
            '<div class="accuracy-month"><span>' + UI.esc(m.label) + "</span>" +
            '<b class="' + biasClass(m.bias) + '">' + signed(m.bias) + "</b>" +
            '<span class="muted small">' + m.n + " · " + pct(m.hits, m.n) + "%</span></div>"
          );
        })
        .join("") +
      "</div></details>"
    );
  }

  function recentHtml(s) {
    if (!s.recent.length) return "";
    return (
      '<details class="card accuracy-recent"><summary>Последние оценки</summary>' +
      '<div class="accuracy-recent-list">' +
      s.recent
        .map(function (r) {
          return (
            '<div class="accuracy-recent-row">' +
            "<div><b>" + UI.esc(UI.waterName(r.waterId)) + "</b>" +
            '<span class="muted small">' + UI.esc(UI.fmtDate(r.date)) + (r.predicted != null ? " · балл " + r.predicted : "") + "</span></div>" +
            '<span class="verdict-pill ' + UI.esc(r.verdict) + '">' + UI.esc(K.calibration.verdictLabel[r.verdict] || r.verdict) + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div></details>"
    );
  }

  function emptyHtml(s) {
    return (
      '<div class="card empty"><b>Пока нечего сравнивать</b>' +
      '<p class="muted">Оценивайте клёв на экране прогноза после рыбалки и записывайте выезды — здесь появится личная статистика и поправка.</p>' +
      '<div class="action-row"><a class="btn primary" href="#/">К прогнозу</a>' +
      '<a class="btn ghost" href="#/diary?tab=trips">Записать выезд</a></div></div>' +
      (s.trips
        ? '<p class="muted small accuracy-note">Выездов записано: ' + s.trips + ". Из них пустых: " + s.empty + " (" + s.emptyPct + "%). Пустые выезды тоже помогают точности: они показывают, где прогноз завышает клёв.</p>"
        : "")
    );
  }

  function mount(el) {
    const s = K.calibration.summary();
    el.innerHTML =
      '<a class="back" href="#/more">' + UI.icon("back") + " Назад</a>" +
      '<div class="screen-head"><div><div class="eyebrow">Прогноз</div><h1>Точность прогноза</h1>' +
      '<div class="sub">По вашим оценкам клёва и выездам</div></div></div>' +
      statsHtml(s) +
      (s.n ? calibrationHtml(s) + waterRowsHtml(s) + monthRowsHtml(s) + recentHtml(s) : emptyHtml(s)) +
      '<p class="disclaimer">Статистика считается только на этом устройстве. Оценка «как обещали» считается совпадением, «лучше» и «хуже» — отклонением. Поправка — не больше ±' + K.calibration.MAX_BIAS + ' баллов и включается после ' + K.calibration.MIN_N + ' оценок по водоёму.</p>';

    const toggle = el.querySelector("#calToggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        const next = !K.calibration.enabled();
        K.calibration.setEnabled(next);
        UI.toast(next ? "Поправка включена" : "Поправка выключена");
        mount(el);
      });
    }
  }

  K.screens = K.screens || {};
  K.screens.accuracy = { mount: mount };
})();
