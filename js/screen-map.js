// Экран «Карта».
(function () {
  const K = (window.Klev = window.Klev || {});
  const UI = K.ui;
  const state = { map: null, type: "all", pick: false, markers: [], me: null };

  const TYPES = [
    ["all", "Все"],
    ["озеро", "Озёра"],
    ["водохранилище", "Водохранилища"],
    ["река", "Реки"],
    ["малая река", "Малые реки"],
    ["пруд", "Пруды"],
    ["канал", "Каналы"]
  ];

  const COLORS = {
    "озеро": "#2f7fb5",
    "водохранилище": "#1f6f4a",
    "река": "#4a90c2",
    "малая река": "#7aa9c9",
    "пруд": "#6a9a5a",
    "канал": "#8a6fb5",
    "другое": "#7d8b85"
  };

  function popupHtml(w) {
    const fish = (w.fish || []).length;
    return (
      '<div class="map-popup">' +
      "<b>" + UI.esc(w.name) + "</b>" +
      '<div class="muted small">' + UI.esc(UI.typeLabel(w.type)) + (w.district ? " · " + UI.esc(w.district) : "") + (fish ? " · " + UI.count(fish, "вид", "вида", "видов") : "") + "</div>" +
      '<div class="popup-links">' +
      '<a href="#/p/' + UI.esc(w.id) + '">Прогноз</a>' +
      '<a href="#/water/' + UI.esc(w.id) + '">Подробнее</a>' +
      "</div></div>"
    );
  }

  function visible(w) {
    return state.type === "all" || w.type === state.type;
  }

  function drawMarkers() {
    if (!state.map) return;
    state.markers.forEach((m) => state.map.removeLayer(m));
    state.markers = [];
    UI.allWaters()
      .filter(visible)
      .forEach((w) => {
        const color = COLORS[w.type] || COLORS["другое"];
        const marker = window.L.circleMarker([w.lat, w.lon], {
          radius: w.custom ? 9 : 8,
          color: "#ffffff",
          weight: 2,
          fillColor: color,
          fillOpacity: 0.92
        });
        marker.bindPopup(popupHtml(w), { closeButton: false, offset: [0, -2] });
        marker.addTo(state.map);
        state.markers.push(marker);
      });
  }

  function mount(el) {
    el.innerHTML =
      '<div class="map-screen">' +
      '<div class="map-top"><div class="screen-head compact"><div><div class="eyebrow">Карта</div><h1>Водоёмы</h1></div>' +
      '<button class="icon-btn" id="pickBtn" aria-label="Добавить водоём">' + UI.icon("plus") + "</button></div>" +
      '<div class="chips scroll" id="mapTypes">' +
      TYPES.map((t) => '<button class="chip' + (state.type === t[0] ? " active" : "") + '" data-type="' + UI.esc(t[0]) + '">' + t[1] + "</button>").join("") +
      "</div></div>" +
      '<div class="map-wrap"><div id="map" class="map"></div>' +
      '<div class="map-hint" id="mapHint" hidden>Нажмите на карту, чтобы поставить свой водоём</div>' +
      '<button class="map-geo" id="geoBtn" title="Моё местоположение">◎</button>' +
      "</div></div>";

    el.querySelectorAll("[data-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.type = btn.getAttribute("data-type");
        el.querySelectorAll("[data-type]").forEach((b) => b.classList.toggle("active", b === btn));
        drawMarkers();
      });
    });

    if (!window.L) {
      el.querySelector("#map").innerHTML = '<div class="empty map-fallback">Карта не загрузилась. Проверьте интернет и обновите страницу.<br /><a href="#/waters">Список водоёмов</a></div>';
      return;
    }

    if (state.map) {
      state.map.remove();
      state.map = null;
    }
    const map = window.L.map("map", { zoomControl: false, attributionControl: true }).setView([53.9, 27.6], 8);
    window.L.control.zoom({ position: "bottomright" }).addTo(map);
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    state.map = map;
    drawMarkers();

    map.on("click", (e) => {
      if (!state.pick) return;
      state.pick = false;
      el.querySelector("#mapHint").hidden = true;
      el.querySelector("#pickBtn").classList.remove("on");
      location.hash = "#/waters/new?lat=" + e.latlng.lat.toFixed(4) + "&lon=" + e.latlng.lng.toFixed(4);
    });

    el.querySelector("#pickBtn").addEventListener("click", () => {
      state.pick = !state.pick;
      el.querySelector("#mapHint").hidden = !state.pick;
      el.querySelector("#pickBtn").classList.toggle("on", state.pick);
      if (state.pick) UI.toast("Укажите место на карте");
    });

    el.querySelector("#geoBtn").addEventListener("click", () => {
      if (!navigator.geolocation) {
        UI.toast("Геолокация недоступна");
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const latlng = [pos.coords.latitude, pos.coords.longitude];
          if (state.me) state.map.removeLayer(state.me);
          state.me = window.L.circleMarker(latlng, { radius: 7, color: "#fff", weight: 2, fillColor: "#d9534f", fillOpacity: 1 }).addTo(state.map);
          state.me.bindPopup("Вы здесь").openPopup();
          state.map.setView(latlng, 12);
        },
        () => UI.toast("Не удалось определить местоположение"),
        { timeout: 10000 }
      );
    });

    setTimeout(() => {
      if (state.map === map) map.invalidateSize();
    }, 60);
  }

  function destroy() {
    if (state.map) {
      state.map.remove();
      state.map = null;
      state.markers = [];
      state.me = null;
    }
  }

  K.screens = K.screens || {};
  K.screens.map = { mount: mount, destroy: destroy };
})();
