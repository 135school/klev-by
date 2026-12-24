// Экран «Дневник уловов»: уловы, выезды (в том числе пустые) и оценка прогноза.
(function () {
  const K = (window.Klev = window.Klev || {});
  const F = K.forecast;
  const UI = K.ui;
  const state = { tab: "catches", formOpen: false, editing: null, prefill: null };

  const RESULT_LABEL = { none: "Пусто", few: "1–2", many: "Много" };
  const VERDICT_LABEL = { better: "Лучше прогноза", as: "Как обещали", worse: "Хуже прогноза" };
  const VERDICT_SHORT = { better: "Лучше прогноза", as: "Как обещали", worse: "Хуже прогноза" };

  function nowLocal() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function fishName(id) {
    const f = id && F.FISH_BY_ID[id];
    return f ? f.name : "";
  }

  function stats(entries) {
    const total = entries.reduce((sum, e) => sum + (Number(e.count) || 0), 0);
    const species = {};
    entries.forEach((e) => {
      if (e.speciesId) species[e.speciesId] = true;
    });
    const best = entries.reduce((max, e) => Math.max(max, Number(e.weight) || 0), 0);
    return (
      '<section class="card stats">' +
      "<div><span>Записей</span><b>" + entries.length + "</b></div>" +
      "<div><span>Рыбы всего</span><b>" + total + "</b></div>" +
      "<div><span>Видов</span><b>" + Object.keys(species).length + "</b></div>" +
      (best ? "<div><span>Лучший вес</span><b>" + best.toFixed(2) + " кг</b></div>" : "") +
      "</section>"
    );
  }

  function entryRow(e) {
    const fish = F.FISH_BY_ID[e.speciesId];
    const parts = [];
    if (e.count) parts.push(e.count + " шт.");
    if (e.weight) parts.push(Number(e.weight).toFixed(2) + " кг");
    if (e.bait) parts.push(e.bait);
    return (
      '<article class="diary-entry" data-id="' + UI.esc(e.id) + '">' +
      '<div class="diary-head"><div><b>' + UI.esc(fish ? fish.name : "Рыба") + "</b>" +
      '<span class="fish-tags">' + UI.esc(UI.fmtDateTime(e.datetime)) + " · " + UI.esc(UI.waterName(e.waterId)) + "</span></div>" +
      '<div class="diary-actions">' +
      '<button class="mini" data-act="edit" aria-label="Изменить">' + UI.icon("edit") + "</button>" +
      '<button class="mini" data-act="del" aria-label="Удалить">' + UI.icon("trash") + "</button></div></div>" +
      (parts.length ? '<div class="diary-meta">' + UI.esc(parts.join(" · ")) + "</div>" : "") +
      (e.note ? '<div class="diary-note">' + UI.esc(e.note) + "</div>" : "") +
      "</article>"
    );
  }

  function formHtml(entry) {
    const e = entry || { datetime: nowLocal() };
    const waters = UI.allWaters();
    const species = (window.FISH || []).slice().sort((a, b) => a.name.localeCompare(b.name, "ru"));
    return (
      '<form id="diaryForm" class="card form">' +
      '<div class="card-title">' + (entry ? "Изменить запись" : "Новый улов") + "</div>" +
      '<label class="field"><span>Дата и время</span><input class="input" type="datetime-local" name="datetime" value="' + UI.esc(e.datetime) + '" required /></label>' +
      '<label class="field"><span>Водоём</span><select class="input" name="waterId">' +
      waters.map((w) => '<option value="' + UI.esc(w.id) + '"' + (w.id === e.waterId ? " selected" : "") + ">" + UI.esc(w.name) + "</option>").join("") +
      "</select></label>" +
      '<label class="field"><span>Рыба</span><select class="input" name="speciesId" required>' +
      '<option value=""' + (!e.speciesId ? " selected" : "") + '>Выберите рыбу</option>' +
      species.map((f) => '<option value="' + UI.esc(f.id) + '"' + (f.id === e.speciesId ? " selected" : "") + ">" + UI.esc(f.name) + "</option>").join("") +
      "</select></label>" +
      '<div class="field-row">' +
      '<label class="field"><span>Количество, шт.</span><input class="input" type="number" min="0" step="1" name="count" value="' + (e.count != null ? e.count : 1) + '" /></label>' +
      '<label class="field"><span>Вес, кг</span><input class="input" type="number" min="0" step="0.01" name="weight" value="' + (e.weight != null ? e.weight : "") + '" /></label>' +
      "</div>" +
      '<label class="field"><span>На что поймали</span><input class="input" name="bait" maxlength="60" value="' + UI.esc(e.bait || "") + '" placeholder="Воблер, опарыш, кукуруза…" /></label>' +
      '<label class="field"><span>Заметка</span><textarea class="input" name="note" rows="2" maxlength="300" placeholder="Погода, место, глубина…">' + UI.esc(e.note || "") + "</textarea></label>" +
      '<div class="action-row">' +
      '<button class="btn primary" type="submit">Сохранить</button>' +
      '<button class="btn ghost" type="button" id="cancelForm">Отмена</button>' +
      "</div></form>"
    );
  }

  // Сводка по выездам: пустые выезды и совпадение прогноза с фактом.
  function tripsStats(trips) {
    const empty = trips.filter((t) => t.result === "none").length;
    const emptyPct = trips.length ? Math.round((empty / trips.length) * 100) : 0;
    const rated = trips.filter((t) => t.verdict);
    const cnt = { better: 0, as: 0, worse: 0 };
    rated.forEach((t) => {
      if (cnt[t.verdict] != null) cnt[t.verdict]++;
    });
    return (
      '<section class="card stats">' +
      "<div><span>Выездов</span><b>" + trips.length + "</b></div>" +
      "<div><span>Пустых</span><b>" + empty + " · " + emptyPct + "%</b></div>" +
      "<div><span>Лучше прогноза</span><b>" + cnt.better + "</b></div>" +
      "<div><span>Хуже прогноза</span><b>" + cnt.worse + "</b></div>" +
      "</section>"
    );
  }

  function tripRow(t) {
    const parts = [];
    const time = t.from || t.to ? (t.from || "—") + "–" + (t.to || "—") : "";
    if (time) parts.push(time);
    const target = fishName(t.target);
    if (target) parts.push("цель: " + target);
    return (
      '<article class="diary-entry trip-entry" data-id="' + UI.esc(t.id) + '">' +
      '<div class="diary-head"><div><b>' + UI.esc(UI.fmtDate(t.date)) + " · " + UI.esc(UI.waterName(t.waterId)) + "</b>" +
      '<span class="fish-tags">' + UI.esc(parts.join(" · ")) + "</span></div>" +
      '<div class="diary-actions">' +
      '<button class="mini" data-act="edit" aria-label="Изменить">' + UI.icon("edit") + "</button>" +
      '<button class="mini" data-act="del" aria-label="Удалить">' + UI.icon("trash") + "</button></div></div>" +
      '<div class="trip-tags">' +
      '<span class="trip-result ' + UI.esc(t.result) + '">' + UI.esc(RESULT_LABEL[t.result] || t.result) + "</span>" +
      (t.verdict ? '<span class="trip-verdict ' + UI.esc(t.verdict) + '">' + UI.esc(VERDICT_SHORT[t.verdict] || t.verdict) + "</span>" : "") +
      "</div>" +
      (t.note ? '<div class="diary-note">' + UI.esc(t.note) + "</div>" : "") +
      "</article>"
    );
  }

  function tripFormHtml(trip) {
    const t = trip || { date: F.todayStr(), from: "06:00", to: "12:00", result: "", verdict: "" };
    const waters = UI.allWaters();
    const species = (window.FISH || []).slice().sort((a, b) => a.name.localeCompare(b.name, "ru"));
    const today = F.todayStr();
    function toggleBtn(act, value, label, active, cls) {
      return (
        '<button type="button" class="seg-btn ' + (cls || "") + (active ? " active" : "") + '" data-act="' + act + '" data-value="' + UI.esc(value) + '" aria-pressed="' + (active ? "true" : "false") + '">' +
        UI.esc(label) +
        "</button>"
      );
    }
    return (
      '<form id="tripForm" class="card form">' +
      '<div class="card-title">' + (trip && trip.id ? "Изменить выезд" : "Новый выезд") + "</div>" +
      '<div class="field-row">' +
      '<label class="field"><span>Дата *</span><input class="input" type="date" name="date" max="' + UI.esc(today) + '" value="' + UI.esc(t.date) + '" required /></label>' +
      '<label class="field"><span>Водоём</span><select class="input" name="waterId">' +
      waters.map((w) => '<option value="' + UI.esc(w.id) + '"' + (w.id === t.waterId ? " selected" : "") + ">" + UI.esc(w.name) + "</option>").join("") +
      "</select></label>" +
      "</div>" +
      '<div class="field-row">' +
      '<label class="field"><span>С</span><input class="input" type="time" name="from" value="' + UI.esc(t.from || "") + '" /></label>' +
      '<label class="field"><span>До</span><input class="input" type="time" name="to" value="' + UI.esc(t.to || "") + '" /></label>' +
      "</div>" +
      '<label class="field"><span>Цель (необязательно)</span><select class="input" name="target">' +
      '<option value=""' + (!t.target ? " selected" : "") + '>Любая рыба</option>' +
      species.map((f) => '<option value="' + UI.esc(f.id) + '"' + (f.id === t.target ? " selected" : "") + ">" + UI.esc(f.name) + "</option>").join("") +
      "</select></label>" +
      '<input type="hidden" name="result" value="' + UI.esc(t.result || "") + '" />' +
      '<div class="field"><span>Результат *</span><div class="seg-row" id="resultSeg">' +
      ["none", "few", "many"].map((r) => toggleBtn("result", r, RESULT_LABEL[r], t.result === r, "result-" + r)).join("") +
      "</div></div>" +
      '<input type="hidden" name="verdict" value="' + UI.esc(t.verdict || "") + '" />' +
      '<div class="field"><span>Клёв против прогноза (необязательно)</span><div class="seg-row" id="verdictSeg">' +
      ["better", "as", "worse"].map((v) => toggleBtn("verdict", v, VERDICT_LABEL[v], t.verdict === v)).join("") +
      "</div></div>" +
      '<label class="field"><span>Заметка</span><textarea class="input" name="note" rows="2" maxlength="300" placeholder="Погода, место, что работало…">' + UI.esc(t.note || "") + "</textarea></label>" +
      '<div class="action-row">' +
      '<button class="btn primary" type="submit">Сохранить</button>' +
      '<button class="btn ghost" type="button" id="cancelForm">Отмена</button>' +
      "</div></form>"
    );
  }

  function tabsHtml(catchesCount, tripsCount) {
    function tab(id, label, n) {
      const on = state.tab === id;
      return (
        '<button type="button" class="seg-btn' + (on ? " active" : "") + '" data-tab="' + id + '" aria-pressed="' + (on ? "true" : "false") + '">' +
        label + ' <span class="seg-count">' + n + "</span></button>"
      );
    }
    return '<div class="seg-row tabs-row" role="tablist">' + tab("catches", "Уловы", catchesCount) + tab("trips", "Выезды", tripsCount) + "</div>";
  }

  function render(el) {
    const entries = K.store.getDiary();
    const trips = K.store.getTrips();
    const isTrips = state.tab === "trips";
    const editing = state.editing;
    const formNode = state.formOpen ? (isTrips ? tripFormHtml(editing || state.prefill) : formHtml(editing)) : "";

    let body = "";
    if (isTrips) {
      body =
        tripsStats(trips) +
        (trips.length
          ? '<div class="card list diary-list">' + trips.map(tripRow).join("") + "</div>"
          : '<div class="card empty"><b>Пока пусто</b><p class="muted">Отмечайте выезды, даже если рыбы не было: так прогноз можно будет сверить с реальностью и точнее настроить.</p><button class="btn primary" id="addEntry2">Отметить первый выезд</button></div>');
    } else {
      body =
        stats(entries) +
        (entries.length
          ? '<div class="card list diary-list">' + entries.map(entryRow).join("") + "</div>"
          : '<div class="card empty"><b>Пока пусто</b><p class="muted">Записывайте уловы — так прогноз можно будет сверить с реальностью.</p><button class="btn primary" id="addEntry2">Добавить первый улов</button></div>');
    }

    el.innerHTML =
      '<div class="screen-head"><div><div class="eyebrow">Дневник</div><h1>' + (isTrips ? "Мои выезды" : "Мои уловы") + "</h1>" +
      '<div class="sub">Хранится только на этом устройстве</div></div>' +
      '<button class="icon-btn" id="addEntry" aria-label="' + (isTrips ? "Добавить выезд" : "Добавить улов") + '">' + UI.icon("plus") + "</button></div>" +
      tabsHtml(entries.length, trips.length) +
      formNode +
      body +
      '<div class="action-row">' +
      '<button class="btn ghost" id="exportBtn">' + UI.icon("download") + " Экспорт</button>" +
      '<button class="btn ghost" id="importBtn">' + UI.icon("upload") + " Импорт</button>" +
      "</div>" +
      '<input type="file" id="importFile" accept="application/json,.json" hidden />' +
      '<p class="disclaimer">Экспорт сохраняет уловы, выезды, планы, оценки прогноза, свои водоёмы и избранное в один файл. Импорт объединяет данные, не удаляя текущие записи.</p>';

    const openForm = (entry) => {
      state.formOpen = true;
      state.editing = entry || null;
      state.prefill = null;
      render(el);
    };

    el.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.getAttribute("data-tab");
        if (tab === state.tab) return;
        state.tab = tab;
        state.formOpen = false;
        state.editing = null;
        state.prefill = null;
        render(el);
      });
    });

    const addBtn = el.querySelector("#addEntry");
    if (addBtn) addBtn.addEventListener("click", () => openForm(null));
    const add2 = el.querySelector("#addEntry2");
    if (add2) add2.addEventListener("click", () => openForm(null));

    const form = el.querySelector("#diaryForm");
    if (form) {
      el.querySelector("#cancelForm").addEventListener("click", () => {
        state.formOpen = false;
        state.editing = null;
        state.prefill = null;
        render(el);
      });
      form.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const data = {
          datetime: form.elements.datetime.value,
          waterId: form.elements.waterId.value,
          speciesId: form.elements.speciesId.value,
          count: Number(form.elements.count.value) || 0,
          weight: form.elements.weight.value ? Number(form.elements.weight.value) : null,
          bait: form.elements.bait.value.trim(),
          note: form.elements.note.value.trim()
        };
        if (!data.datetime) {
          UI.toast("Укажите дату и время");
          return;
        }
        if (!data.speciesId) {
          UI.toast("Выберите рыбу");
          return;
        }
        if (state.editing && state.editing.id) {
          K.store.updateDiaryEntry(Object.assign({}, state.editing, data));
          UI.toast("Запись обновлена");
        } else {
          K.store.addDiaryEntry(data);
          UI.toast("Улов записан");
        }
        state.formOpen = false;
        state.editing = null;
        render(el);
      });
    }

    const tripForm = el.querySelector("#tripForm");
    if (tripForm) {
      // Кнопки-переключатели результата и оценки прогноза.
      tripForm.querySelectorAll("#resultSeg [data-act='result']").forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.getAttribute("data-value");
          tripForm.elements.result.value = v;
          tripForm.querySelectorAll("#resultSeg .seg-btn").forEach((b) => {
            const on = b === btn;
            b.classList.toggle("active", on);
            b.setAttribute("aria-pressed", on ? "true" : "false");
          });
        });
      });
      tripForm.querySelectorAll("#verdictSeg [data-act='verdict']").forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.getAttribute("data-value");
          const on = tripForm.elements.verdict.value === v;
          tripForm.elements.verdict.value = on ? "" : v;
          tripForm.querySelectorAll("#verdictSeg .seg-btn").forEach((b) => {
            const active = !on && b === btn;
            b.classList.toggle("active", active);
            b.setAttribute("aria-pressed", active ? "true" : "false");
          });
        });
      });
      el.querySelector("#cancelForm").addEventListener("click", () => {
        state.formOpen = false;
        state.editing = null;
        state.prefill = null;
        render(el);
      });
      tripForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const date = tripForm.elements.date.value;
        const result = tripForm.elements.result.value;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          UI.toast("Укажите дату выезда");
          return;
        }
        if (date > F.todayStr()) {
          UI.toast("Дата выезда не может быть в будущем");
          return;
        }
        if (!result) {
          UI.toast("Отметьте результат выезда");
          return;
        }
        const data = {
          date: date,
          waterId: tripForm.elements.waterId.value,
          from: tripForm.elements.from.value,
          to: tripForm.elements.to.value,
          target: tripForm.elements.target.value,
          result: result,
          verdict: tripForm.elements.verdict.value,
          note: tripForm.elements.note.value.trim()
        };
        if (state.editing && state.editing.id) {
          K.store.updateTrip(Object.assign({}, state.editing, data));
          UI.toast("Выезд обновлён");
        } else {
          K.store.addTrip(data);
          UI.toast("Выезд записан");
        }
        state.formOpen = false;
        state.editing = null;
        state.prefill = null;
        render(el);
      });
    }

    if (isTrips) {
      el.querySelectorAll(".trip-entry").forEach((node) => {
        const id = node.getAttribute("data-id");
        const edit = node.querySelector('[data-act="edit"]');
        const del = node.querySelector('[data-act="del"]');
        if (edit) {
          edit.addEventListener("click", () => {
            const trip = K.store.getTrips().filter((x) => x.id === id)[0];
            if (trip) openForm(trip);
          });
        }
        if (del) {
          del.addEventListener("click", () => {
            if (!confirm("Удалить выезд?")) return;
            K.store.deleteTrip(id);
            UI.toast("Выезд удалён");
            render(el);
          });
        }
      });
    } else {
      el.querySelectorAll(".diary-entry").forEach((node) => {
        const id = node.getAttribute("data-id");
        const edit = node.querySelector('[data-act="edit"]');
        const del = node.querySelector('[data-act="del"]');
        if (edit) {
          edit.addEventListener("click", () => {
            const entry = K.store.getDiary().filter((x) => x.id === id)[0];
            if (entry) openForm(entry);
          });
        }
        if (del) {
          del.addEventListener("click", () => {
            if (!confirm("Удалить запись?")) return;
            K.store.deleteDiaryEntry(id);
            UI.toast("Запись удалена");
            render(el);
          });
        }
      });
    }

    el.querySelector("#exportBtn").addEventListener("click", () => {
      const payload = K.store.exportAll();
      UI.download("klev-by-" + F.todayStr() + ".json", JSON.stringify(payload, null, 2));
      UI.toast("Файл сохранён");
    });

    const file = el.querySelector("#importFile");
    el.querySelector("#importBtn").addEventListener("click", () => file.click());
    file.addEventListener("change", () => {
      const f = file.files && file.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const payload = JSON.parse(String(reader.result));
          const res = K.store.importAll(payload);
          UI.toast(
            "Импорт: " + UI.count(res.diary, "улов", "улова", "уловов") +
            ", " + UI.count(res.trips, "выезд", "выезда", "выездов") +
            ", " + UI.count(res.plans, "план", "плана", "планов") +
            ", " + UI.count(res.waters, "водоём", "водоёма", "водоёмов")
          );
          render(el);
        } catch (err) {
          UI.toast("Не удалось прочитать файл");
        }
      };
      reader.readAsText(f);
    });
  }

  // Предзаполнение выезда из планировщика: водоём, дата, цель и время выезда.
  function prefillFromQuery(q) {
    if (!q || typeof q !== "object") return null;
    if (!q.water && !q.date && !q.fish && !q.from) return null;
    const today = F.todayStr();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(q.date || "")) && q.date <= today ? q.date : today;
    const waterId = q.water && UI.getWater(q.water) ? q.water : "";
    const fish = q.fish && F.FISH_BY_ID[q.fish] ? q.fish : "";
    const from = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(q.from || "")) ? q.from : "06:00";
    return { date: date, waterId: waterId, from: from, to: "12:00", target: fish, result: "", verdict: "", note: "" };
  }

  function mount(el, params) {
    const q = params || {};
    if (q.tab === "trips" || q.tab === "catches") state.tab = q.tab;
    const prefill = prefillFromQuery(q);
    state.editing = null;
    state.prefill = prefill;
    state.formOpen = !!prefill;
    render(el);
  }

  K.screens = K.screens || {};
  K.screens.diary = { mount: mount };
})();
