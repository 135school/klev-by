// Экран «Ещё» и настройки.
(function () {
  const K = (window.Klev = window.Klev || {});
  const UI = K.ui;

  function mountMore(el) {
    const favs = K.store.getFavorites().map((id) => UI.getWater(id)).filter(Boolean);
    const custom = K.store.getCustomWaters();
    el.innerHTML =
      '<div class="screen-head"><div><div class="eyebrow">Ещё</div><h1>Клёв.by</h1>' +
      '<div class="sub">Прогноз клёва для Минска и Минской области</div></div></div>' +
      '<div class="card list menu">' +
      '<a class="menu-row" href="#/where"><span>Куда поехать</span><small>мои и избранные ' + UI.icon("chevron") + "</small></a>" +
      '<a class="menu-row" href="#/accuracy"><span>Точность прогноза</span><small>личная поправка ' + UI.icon("chevron") + "</small></a>" +
      '<a class="menu-row" href="#/plan"><span>Планировщик выезда</span><small>чек-лист и календарь ' + UI.icon("chevron") + "</small></a>" +
      '<a class="menu-row" href="#/waters"><span>Все водоёмы</span><small>' + UI.allWaters().length + " " + UI.icon("chevron") + "</small></a>" +
      '<a class="menu-row" href="#/waters/new"><span>Добавить свой водоём</span><small>река, озеро, пруд… ' + UI.icon("chevron") + "</small></a>" +
      '<a class="menu-row" href="#/recipes"><span>Рецепты и добавки</span><small>' + ((window.RECIPES || []).length) + " " + UI.icon("chevron") + "</small></a>" +
      '<a class="menu-row" href="#/settings"><span>Настройки и данные</span><small>' + UI.icon("chevron") + "</small></a>" +
      "</div>" +
      (favs.length
        ? '<section class="section"><div class="section-head"><h2 class="block-title">Избранные водоёмы</h2><a class="link-more" href="#/where">Куда поехать</a></div><div class="card list">' +
          favs.map((w) => '<a class="water-row" href="#/p/' + UI.esc(w.id) + '"><div class="water-main"><b>' + UI.esc(w.name) + "</b>" +
            '<span class="fish-tags">' + UI.esc(UI.typeLabel(w.type)) + (w.district ? " · " + UI.esc(w.district) : "") + "</span></div>" + UI.icon("chevron") + "</a>").join("") +
          "</div></section>"
        : "") +
      '<section class="card prose">' +
      '<div class="card-title">Как работает прогноз</div>' +
      "<p>Балл от 0 до 100 складывается из сезонной активности вида, температуры воды, приземного давления и его хода за 6 и 24 часа, ветра, облачности, осадков, типа водоёма и смены погоды за сутки. " +
      "Для своих и уточнённых водоёмов учитываются прозрачность, растительность, дно, уровень воды и глубина в точке ловли. Вода оценивается по видам, которые есть в конкретном водоёме.</p>" +
      "<p>Температура воды оценивается по температуре воздуха за прошлые дни и характеристикам водоёма — глубине, типу и площади. Это оценка, а не измерение; свой замер можно внести на экране прогноза, указав дату.</p>" +
      "<p>Луна учитывается только по приметам: солунарные окна слабо поднимают шансы в свои часы и не меняют балл лучшего часа дня.</p>" +
      "<p class=\"muted small\">Погода: Open-Meteo. Карта: OpenStreetMap и Leaflet. Все личные данные остаются на устройстве.</p>" +
      "</section>" +
      '<p class="version">Версия 1.0 · данные хранятся на устройстве</p>' +
      (custom.length ? "" : "");
  }

  function mountSettings(el) {
    const prefs = K.store.getPrefs();
    const waters = UI.allWaters();
    el.innerHTML =
      '<a class="back" href="#/more">' + UI.icon("back") + " Назад</a>" +
      '<div class="screen-head"><div><div class="eyebrow">Настройки</div><h1>Данные и приложение</h1></div></div>' +
      '<div class="card form">' +
      '<label class="field"><span>Водоём по умолчанию</span><select class="input" id="defaultWater">' +
      waters.map((w) => '<option value="' + UI.esc(w.id) + '"' + (w.id === prefs.waterId ? " selected" : "") + ">" + UI.esc(w.name) + "</option>").join("") +
      "</select></label>" +
      '<p class="muted small">Открывается первым на экране прогноза.</p>' +
      "</div>" +
      '<div class="card list menu">' +
      '<button class="menu-row" id="clearWeather"><span>Сбросить кэш погоды</span><small>' + UI.icon("refresh") + "</small></button>" +
      '<button class="menu-row" id="exportAll"><span>Экспорт всех данных</span><small>' + UI.icon("download") + "</small></button>" +
      '<button class="menu-row" id="importAll"><span>Импорт из файла</span><small>' + UI.icon("upload") + "</small></button>" +
      "</div>" +
      '<input type="file" id="importFile" accept="application/json,.json" hidden />' +
      '<div class="card prose">' +
      '<div class="card-title">Хранение</div>' +
      "<p>Дневник, свои водоёмы и избранное лежат в памяти браузера на этом устройстве. Очистка данных браузера удалит их — делайте экспорт.</p>" +
      "</div>" +
      '<button class="btn danger wide" id="resetAll">Удалить все мои данные</button>' +
      '<p class="version">klev-by · 1.0</p>';

    const def = el.querySelector("#defaultWater");
    def.addEventListener("change", () => {
      K.store.setPrefs({ waterId: def.value });
      UI.toast("Сохранено");
    });

    el.querySelector("#clearWeather").addEventListener("click", () => {
      K.store.clearWeatherCache();
      UI.toast("Кэш погоды очищен");
    });

    el.querySelector("#exportAll").addEventListener("click", () => {
      UI.download("klev-by-" + K.forecast.todayStr() + ".json", JSON.stringify(K.store.exportAll(), null, 2));
      UI.toast("Файл сохранён");
    });

    const file = el.querySelector("#importFile");
    el.querySelector("#importAll").addEventListener("click", () => file.click());
    file.addEventListener("change", () => {
      const f = file.files && file.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const res = K.store.importAll(JSON.parse(String(reader.result)));
          UI.toast("Импорт: " + UI.count(res.diary, "запись", "записи", "записей") + ", " + UI.count(res.waters, "водоём", "водоёма", "водоёмов"));
        } catch (e) {
          UI.toast("Не удалось прочитать файл");
        }
      };
      reader.readAsText(f);
    });

    el.querySelector("#resetAll").addEventListener("click", () => {
      if (!confirm("Удалить дневник, планы, свои водоёмы и избранное? Это необратимо.")) return;
      if (!confirm("Точно удалить? Сначала лучше сделать экспорт.")) return;
      localStorage.removeItem("klev.diary.v1");
      localStorage.removeItem("klev.waters.v1");
      localStorage.removeItem("klev.favorites.v1");
      localStorage.removeItem("klev.migr.v1");
      localStorage.removeItem("klev.prefs.v1");
      K.store.clearWeatherCache();
      localStorage.removeItem("klev.waterobs.v1");
      localStorage.removeItem("klev.levelobs.v1");
      localStorage.removeItem("klev.waterover.v1");
      localStorage.removeItem("klev.trips.v1");
      localStorage.removeItem("klev.feedback.v1");
      localStorage.removeItem("klev.plans.v1");
      UI.toast("Данные удалены");
      location.hash = "#/";
    });
  }

  K.screens = K.screens || {};
  K.screens.more = { mount: mountMore };
  K.screens.settings = { mount: mountSettings };
})();
