// Роутер и запуск приложения.
(function () {
  const K = (window.Klev = window.Klev || {});
  const UI = K.ui;

  const TABS = [
    { id: "forecast", label: "Прогноз", href: "#/", icon: "forecast" },
    { id: "map", label: "Карта", href: "#/map", icon: "map" },
    { id: "diary", label: "Дневник", href: "#/diary", icon: "diary" },
    { id: "species", label: "Рыбы", href: "#/species", icon: "fish" },
    { id: "more", label: "Ещё", href: "#/more", icon: "more" }
  ];

  let current = null;
  let currentParams = null;

  function parseHash() {
    const raw = (location.hash || "#/").replace(/^#/, "") || "/";
    const qi = raw.indexOf("?");
    const path = qi >= 0 ? raw.slice(0, qi) : raw;
    const query = {};
    if (qi >= 0) {
      new URLSearchParams(raw.slice(qi + 1)).forEach((value, key) => {
        query[key] = value;
      });
    }
    return { parts: path.split("/").filter(Boolean), query: query };
  }

  function resolve() {
    const { parts, query } = parseHash();
    const a = parts[0] || "";
    const b = parts[1] || "";
    const c = parts[2] || "";
    if (!a) return { screen: "forecast", params: { water: query.water, fish: query.fish }, tab: "forecast" };
    if (a === "p") return { screen: "forecast", params: { water: decodeURIComponent(b), fish: query.fish }, tab: "forecast" };
    if (a === "where") return { screen: "where", params: { scope: query.scope || null }, tab: "forecast" };
    if (a === "accuracy") return { screen: "accuracy", params: null, tab: "more" };
    if (a === "plan") {
      if (!b) return { screen: "plan", params: null, tab: "more" };
      if (b === "new") return { screen: "plan", params: { mode: "new", query: query }, tab: "more" };
      return { screen: "plan", params: { mode: "view", id: decodeURIComponent(b) }, tab: "more" };
    }
    if (a === "map") return { screen: "map", params: null, tab: "map" };
    if (a === "diary") return { screen: "diary", params: query, tab: "diary" };
    if (a === "species") return { screen: "species", params: b ? { id: decodeURIComponent(b) } : null, tab: "species" };
    if (a === "waters") {
      if (!b) return { screen: "waters", params: null, tab: "more" };
      if (b === "new") return { screen: "waters", params: { mode: "new", query: query }, tab: "more" };
      if (b === "edit") return { screen: "waters", params: { mode: "edit", id: decodeURIComponent(c) }, tab: "more" };
    }
    if (a === "water") return { screen: "waters", params: { mode: "card", id: decodeURIComponent(b) }, tab: "more" };
    if (a === "recipes") {
      if (b) return { screen: "recipes", params: { id: decodeURIComponent(b) }, tab: "more" };
      return { screen: "recipes", params: { fish: query.fish, keep: query.keep }, tab: "more" };
    }
    if (a === "more") return { screen: "more", params: null, tab: "more" };
    if (a === "settings") return { screen: "settings", params: null, tab: "more" };
    return { screen: "forecast", params: null, tab: "forecast" };
  }

  function renderTabs(active) {
    const nav = document.getElementById("tabbar");
    nav.innerHTML = TABS.map(
      (t) =>
        '<a class="tab' + (t.id === active ? " active" : "") + '" href="' + t.href + '">' +
        UI.icon(t.icon) +
        "<span>" + t.label + "</span></a>"
    ).join("");
  }

  function route() {
    const resolved = resolve();
    const view = document.getElementById("view");
    if (current && K.screens[current] && K.screens[current].destroy) {
      try {
        K.screens[current].destroy();
      } catch (e) {
        /* ignore */
      }
    }
    current = resolved.screen;
    currentParams = resolved.params;
    renderTabs(resolved.tab);
    view.innerHTML = "";
    view.scrollTop = 0;
    window.scrollTo(0, 0);
    const screen = K.screens[resolved.screen];
    if (!screen) {
      view.innerHTML = '<p class="empty">Экран не найден.</p>';
      return;
    }
    try {
      screen.mount(view, resolved.params);
    } catch (err) {
      console.error(err);
      view.innerHTML = '<div class="card empty"><b>Что-то пошло не так</b><p class="muted">' + UI.esc(err.message || String(err)) + "</p></div>";
    }
  }

  function boot() {
    if (K.store && K.store.ensureCustomFavorites) K.store.ensureCustomFavorites();
    route();
    window.addEventListener("hashchange", route);
    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const open = document.querySelector("details[open]");
        if (open) open.removeAttribute("open");
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
