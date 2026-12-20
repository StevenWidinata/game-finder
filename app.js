(() => {
  "use strict";

  const STORAGE_KEY = "gamefinder.v1";
  const TIERS = ["S", "A", "B", "C", "D"];
  const TIER_LABELS = { S: "Best ever", A: "Great", B: "Good", C: "Okay", D: "Meh" };
  const STARTER = (window.STARTER_GAMES || []).map(g => ({ ...g, starter: true }));
  const STARTER_BY_ID = new Map(STARTER.map(g => [g.id, g]));
  const ALL = "__all", FAV = "__fav", UNPLAYED = "__unplayed";

  const { Sfx } = window.Toys;

  const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time

  // ---------- Saved state ----------
  // custom:    games the user added
  // overrides: edits to starter games, by id
  // tiers:     { gameId: "S" | "A" | ... }
  // hidden:    starter game ids the user removed
  // favorites: game ids pinned to the top
  // played:    { day: "YYYY-MM-DD", ids: [...] } — resets each day
  // settings:  { sound: boolean, pets: boolean }
  const emptyState = () => ({
    custom: [], overrides: {}, tiers: {}, hidden: [], favorites: [],
    played: { day: "", ids: [] }, settings: { sound: false, pets: true },
  });

  const isObj = o => o && typeof o === "object" && !Array.isArray(o);
  const strList = a => (Array.isArray(a) ? a.filter(x => typeof x === "string") : []);

  function normalizeState(s) {
    const base = emptyState();
    if (!isObj(s)) return base;
    if (Array.isArray(s.custom)) {
      base.custom = s.custom
        .filter(g => isObj(g) && typeof g.id === "string" && typeof g.name === "string" && fixUrl(g.url))
        .map(g => ({
          id: g.id, name: g.name.slice(0, 60), url: fixUrl(g.url),
          category: typeof g.category === "string" ? g.category.slice(0, 30) : "Other",
          description: typeof g.description === "string" ? g.description.slice(0, 160) : "",
          tags: strList(g.tags),
        }));
    }
    if (isObj(s.overrides)) {
      for (const [id, o] of Object.entries(s.overrides)) {
        if (!STARTER_BY_ID.has(id) || !isObj(o)) continue;
        const url = fixUrl(o.url);
        base.overrides[id] = {
          ...(typeof o.name === "string" && { name: o.name.slice(0, 60) }),
          ...(url && { url }),
          ...(typeof o.category === "string" && { category: o.category.slice(0, 30) }),
          ...(typeof o.description === "string" && { description: o.description.slice(0, 160) }),
        };
      }
    }
    if (isObj(s.tiers)) for (const [k, v] of Object.entries(s.tiers)) if (TIERS.includes(v)) base.tiers[k] = v;
    base.hidden = strList(s.hidden);
    base.favorites = strList(s.favorites);
    if (isObj(s.played) && typeof s.played.day === "string") base.played = { day: s.played.day, ids: strList(s.played.ids) };
    if (isObj(s.settings)) for (const k of ["sound", "pets"]) if (typeof s.settings[k] === "boolean") base.settings[k] = s.settings[k];
    return base;
  }

  function writeLocal() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { toast("Couldn’t save. Your browser may be blocking storage for this site."); }
  }
  function loadState() {
    try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? normalizeState(JSON.parse(raw)) : emptyState(); }
    catch { return emptyState(); }
  }
  // Every user change goes through commit(): save, then redraw.
  function commit() {
    writeLocal();
    render();
  }
  function localGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
  function localSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* ignore */ } }

  let state = loadState();

  // ---------- Game helpers ----------
  const isPlayed = id => state.played.day === today() && state.played.ids.includes(id);
  const isFav = id => state.favorites.includes(id);

  function allGames() {
    const hidden = new Set(state.hidden);
    const starters = STARTER.filter(g => !hidden.has(g.id)).map(g => ({ ...g, ...(state.overrides[g.id] || {}) }));
    return [...starters, ...state.custom.map(g => ({ ...g, starter: false }))].map(decorate);
  }
  const decorate = g => ({ ...g, tier: state.tiers[g.id] || null, fav: isFav(g.id), played: isPlayed(g.id) });
  const findGame = id => allGames().find(g => g.id === id);

  function setPlayed(id, on) {
    if (state.played.day !== today()) state.played = { day: today(), ids: [] };
    const ids = new Set(state.played.ids);
    on ? ids.add(id) : ids.delete(id);
    state.played.ids = [...ids];
    commit();
    if (on) { Sfx.play("coin"); el.coins.classList.remove("bump"); void el.coins.offsetWidth; el.coins.classList.add("bump"); }
  }
  function toggleFav(id) {
    state.favorites = isFav(id) ? state.favorites.filter(x => x !== id) : [...state.favorites, id];
    commit();
  }
  function setTier(id, t) {
    if (t) state.tiers[id] = t; else delete state.tiers[id];
    commit();
  }


  // ---------- UI state ----------
  const ui = {
    query: "",
    filter: ALL,       // ALL | FAV | UNPLAYED | a category name
    tier: "all",       // "all" | "S".."D" | "none"
    sort: localGet("gamefinder.sort") || "tier",
    view: localGet("gamefinder.view") === "board" ? "board" : "list",
    shared: null,      // tier rows from a shared link, when viewing one
    open: null,        // id of the game whose window is open
  };

  // ---------- Elements ----------
  const $ = sel => document.querySelector(sel);
  const el = Object.fromEntries([
    "search", "categories", "tierFilter", "winTools", "sort", "grid", "count", "win", "desktop",
    "workTitle", "workNote", "statusText", "today", "todayText", "todayBar", "coins", "coinCount", "jumpSearch", "jumpLabel",
    "tabList", "tabBoard", "navList", "navBoard", "board", "boardHead", "boardRows", "shareBtn",
    "empty", "emptyText", "emptyAdd", "emptyClear", "addBtn", "addBtn2", "randomBtn", "coinFlip", "settingsBtn", "footSettings", "soundBtn",
    "playDialog", "playPath", "playArt", "playKicker", "playName", "playDesc", "playMeta", "playTiers", "playFav", "playPlayed", "playEdit", "playRemove", "playAgain", "playLink",
    "gameDialog", "gameForm", "gameDialogTitle", "formTiers", "categoryList",
    "tierDialog", "tierGameName", "tierOptions", "shareDialog", "shareUrl", "shareCopy", "shareNative",
    "sharedBanner", "sharedCopy", "sharedExit", "settingsDialog", "soundToggle", "petsToggle",
    "confirmDialog", "confirmText", "confirmOk", "exportBtn", "importBtn", "importInput", "resetBtn", "toast",
  ].map(id => [id, document.getElementById(id)]));

  // ---------- Helpers ----------
  const norm = s => (s || "").toString().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } }
  function fixUrl(u) {
    u = typeof u === "string" ? u.trim() : "";
    if (!u) return "";
    if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = "https://" + u;
    try {
      const p = new URL(u);
      // Browsers accept "not a link" as a host, so also ask for a dot and no escaped characters.
      const host = p.hostname === "localhost" || /^[^%]+\.[^%]+$/.test(p.hostname);
      return /^https?:$/.test(p.protocol) && host ? p.href : "";
    } catch { return ""; }
  }
  function slug(name) {
    const base = norm(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "game";
    const taken = new Set([...STARTER.map(g => g.id), ...state.custom.map(g => g.id)]);
    let id = base, n = 2;
    while (taken.has(id)) id = `${base}-${n++}`;
    return id;
  }
  function h(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "style") node.style.cssText = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) if (c != null && c !== false) node.append(c);
    return node;
  }
  const tierColor = t => (t ? `var(--tier-${t})` : "");
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const pixelImg = (name, cls, k) => { const s = Art.sprite(name); return h("img", { src: s.src, class: cls, alt: "", width: s.w * k, height: s.h * k, draggable: "false" }); };
  const icon = id => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "i"); svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", `#i-${id}`);
    svg.append(use);
    return svg;
  };
  // The two folder halves are the same for every game, so they live in CSS variables.
  document.documentElement.style.setProperty("--folder-back", `url(${Art.sprite("folderBack").src})`);
  document.documentElement.style.setProperty("--folder-front", `url(${Art.sprite("folderFront").src})`);

  // Open a game in a new tab and tick it off for today.
  // (Ticking is deferred so the link's own navigation isn't disturbed by the redraw.)
  function markOpened(id) { if (findGame(id)) setTimeout(() => setPlayed(id, true), 0); }


  // ---------- Search & filters ----------
  function matches(g, words) {
    if (!words.length) return true;
    const hay = norm([g.name, g.description, g.category, hostOf(g.url), ...(g.tags || [])].join(" "));
    const compactName = norm(g.name).replace(/[^a-z0-9]/g, "");
    return words.every(w => hay.includes(w) || (w.length > 2 && compactName.includes(w.replace(/[^a-z0-9]/g, ""))));
  }
  const searchWords = () => norm(ui.query).split(/\s+/).filter(Boolean);
  function passesFilter(g) {
    if (ui.filter === ALL) return true;
    if (ui.filter === FAV) return g.fav;
    if (ui.filter === UNPLAYED) return !g.played;
    return (g.category || "Other") === ui.filter;
  }
  const passesTier = g => ui.tier === "all" || (ui.tier === "none" ? !g.tier : g.tier === ui.tier);

  // The games currently shown in the list view (also used by the coin flip).
  function visibleListGames() {
    const words = searchWords();
    const list = allGames().filter(g => matches(g, words) && passesFilter(g) && passesTier(g));
    const tierRank = t => (t ? TIERS.indexOf(t) : TIERS.length);
    const byName = (a, b) => a.name.localeCompare(b.name);
    const bySort = ui.sort === "name" ? byName
      : ui.sort === "category" ? (a, b) => (a.category || "").localeCompare(b.category || "") || byName(a, b)
      : (a, b) => tierRank(a.tier) - tierRank(b.tier) || byName(a, b);
    // Favorites are always pinned to the top.
    return list.sort((a, b) => (b.fav - a.fav) || bySort(a, b));
  }

  // ---------- Render ----------
  function render() {
    // Redrawing replaces buttons, so remember which one had the keyboard.
    const focusKey = document.activeElement?.dataset?.key;
    draw();
    if (focusKey) document.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  }

  function draw() {
    const games = allGames();
    const words = searchWords();
    const searched = games.filter(g => matches(g, words));
    const cats = [...new Set(games.map(g => g.category || "Other"))].sort((a, b) => a.localeCompare(b));
    if (![ALL, FAV, UNPLAYED, ...cats].includes(ui.filter)) ui.filter = ALL;

    const inBoard = ui.view === "board" || !!ui.shared;
    el.tabList.setAttribute("aria-selected", String(!inBoard));
    el.tabBoard.setAttribute("aria-selected", String(inBoard));
    el.navList.setAttribute("aria-current", String(!inBoard));
    el.navBoard.setAttribute("aria-current", String(inBoard));
    el.sharedBanner.hidden = !ui.shared;
    el.boardHead.hidden = !!ui.shared;
    el.winTools.hidden = !!ui.shared;
    el.grid.hidden = inBoard;
    el.board.hidden = !inBoard;
    el.tierFilter.hidden = $("#sortWrap").hidden = inBoard;

    const mark = text => h("em", { class: "under" }, text);
    if (ui.shared) el.workTitle.replaceChildren("Someone’s ", mark("tier list"));
    else if (inBoard) el.workTitle.replaceChildren("Your tier board. ", mark("Rate"), " them all.");
    else el.workTitle.replaceChildren("Your games. ", mark("Pick"), " a folder.");
    el.workNote.textContent = ui.shared ? "Click a game to play it."
      : inBoard ? "Put the ones you love up top. Better games come up more often when you flip the coin."
      : `${plural(games.length, "game")} that run in your browser. ${matchMedia("(hover: none)").matches ? "Tap a folder to open it." : "Hover a folder to peek, click to open."}`;
    el.jumpLabel.textContent = `Search ${plural(games.length, "game")}`;
    renderToday(games);
    if (ui.open) renderPlay();

    if (ui.shared) {
      el.empty.hidden = true;
      el.count.textContent = plural(TIERS.reduce((s, t) => s + ui.shared[t].length, 0), "game");
      renderBoard(ui.shared, false);
      return;
    }

    const cat = (value, label, n) => h("button", {
      type: "button", "data-key": `c:${value}`, "aria-pressed": String(ui.filter === value),
      onclick: () => { ui.filter = value; Sfx.play("tick"); render(); },
    }, label, h("span", { class: "n" }, String(n)));
    el.categories.replaceChildren(
      cat(ALL, "Everything", searched.length),
      cat(FAV, "Favorites", searched.filter(g => g.fav).length),
      cat(UNPLAYED, "Not played today", searched.filter(g => !g.played).length),
      ...cats.map(c => cat(c, c, searched.filter(g => (g.category || "Other") === c).length)),
    );
    el.categoryList.replaceChildren(...cats.map(c => h("option", { value: c })));

    if (inBoard) {
      const shown = searched.filter(passesFilter);
      const rows = Object.fromEntries([...TIERS, ""].map(t => [t, []]));
      for (const g of shown.sort((a, b) => a.name.localeCompare(b.name))) rows[g.tier || ""].push(g);
      el.count.textContent = `${shown.filter(g => g.tier).length} of ${shown.length} rated`;
      renderBoard(rows, true);
      el.boardRows.hidden = shown.length === 0;
      showEmpty(shown.length === 0);
    } else {
      renderTierFilter();
      const list = visibleListGames();
      el.grid.replaceChildren(...list.map(folder));
      el.grid.hidden = list.length === 0;
      el.count.textContent = plural(list.length, "item");
      showEmpty(list.length === 0);
    }
  }

  function renderToday(games) {
    const n = games.filter(g => g.played).length;
    el.coinCount.textContent = n;
    el.todayText.textContent = `${n} of ${games.length} played today`;
    el.todayBar.style.width = games.length ? `${n ? Math.max(8, n / games.length * 100) : 0}%` : "0";
    const idle = n ? "Every game you play today earns a coin." : "Play a game to earn today’s first coin.";
    el.statusText.dataset.idle = idle;
    el.statusText.textContent = idle;
  }

  function showEmpty(isEmpty) {
    el.empty.hidden = !isEmpty;
    if (!isEmpty) return;
    const q = ui.query.trim();
    el.emptyText.textContent = q ? `Nothing here called “${q}”`
      : ui.filter === FAV ? "No favorites yet. Open a folder and tap Favorite."
      : ui.filter === UNPLAYED ? "You’ve played everything here today"
      : "No games match these filters";
    el.emptyAdd.hidden = !q;
    el.emptyClear.hidden = !q && ui.filter === ALL && ui.tier === "all";
  }

  function renderTierFilter() {
    const b = (value, label, title) => h("button", {
      type: "button", "data-key": `t:${value}`, "data-tier": TIERS.includes(value) ? value : null, title,
      style: TIERS.includes(value) ? `--tc:${tierColor(value)}` : null, "aria-pressed": String(ui.tier === value),
      onclick: () => { ui.tier = ui.tier === value ? "all" : value; Sfx.play("tick"); render(); },
    }, h("span", {}, label));
    el.tierFilter.replaceChildren(
      b("all", "All", "Every tier"),
      ...TIERS.map(t => b(t, t, `Tier ${t}: ${TIER_LABELS[t]}`)),
      b("none", "Unrated", "Games you haven’t rated yet"),
    );
  }

  // ---------- Folders ----------
  // A folder is a real link, so Ctrl-click and middle-click go straight to the game.
  function folder(g) {
    const notes = [g.fav && "favorite", g.tier && `tier ${g.tier}`, g.played && "played today"].filter(Boolean).join(", ");
    return h("a", {
      class: "folder", href: g.url, target: "_blank", rel: "noopener noreferrer", draggable: "false",
      "data-key": `g:${g.id}`, "data-id": g.id, "aria-haspopup": "dialog", "aria-label": notes ? `${g.name}, ${notes}` : g.name,
      onclick: e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) { markOpened(g.id); return; }
        e.preventDefault();
        openGame(g.id, { from: e.currentTarget.querySelector(".f-box") });
      },
      onauxclick: e => { if (e.button === 1) markOpened(g.id); },
    },
      h("span", { class: "f-box" },
        h("span", { class: "f-back" }),
        h("img", { class: "f-paper", src: Art.card(g), alt: "", width: "96", height: "66", draggable: "false" }),
        h("span", { class: "f-front" }),
        g.tier ? h("span", { class: "f-tier", style: `--tc:${tierColor(g.tier)}` }, g.tier) : null,
        g.fav ? pixelImg("heart", "f-fav", 3) : null,
        g.played ? pixelImg("coin", "f-coin", 1.5) : null,
      ),
      h("span", { class: "f-name", translate: "no" }, g.name),
    );
  }
  const describe = e => {
    const f = e.target.closest?.(".folder");
    el.statusText.textContent = f ? (findGame(f.dataset.id)?.description || "") : el.statusText.dataset.idle;
  };
  el.grid.addEventListener("pointerover", describe);
  el.grid.addEventListener("focusin", describe);
  el.grid.addEventListener("pointerleave", describe);

  // ---------- The window for one game ----------
  function openGame(id, { from = null, kicker = "" } = {}) {
    const g = findGame(id);
    if (!g) return;
    ui.open = id;
    el.playKicker.hidden = !kicker;
    el.playKicker.textContent = kicker;
    el.playAgain.hidden = !kicker;
    renderPlay();
    if (el.playDialog.open) return;
    // Grow out of the folder that was clicked.
    const r = from?.getBoundingClientRect();
    el.playDialog.style.setProperty("--from-x", r ? `${r.left + r.width / 2 - innerWidth / 2}px` : "0px");
    el.playDialog.style.setProperty("--from-y", r ? `${r.top + r.height / 2 - innerHeight / 2}px` : "12px");
    el.playDialog.style.setProperty("--from-s", r ? ".2" : ".97");
    el.playDialog.showModal();
    el.playLink.focus({ preventScroll: true });
    if (!kicker) Sfx.play("open");
  }

  function renderPlay() {
    const g = findGame(ui.open);
    if (!g) { el.playDialog.close(); return; }
    el.playPath.textContent = `C:\\games\\${g.id}`;
    el.playArt.src = Art.card(g);
    el.playName.textContent = g.name;
    el.playDesc.textContent = g.description || "No description yet.";
    el.playMeta.textContent = `${g.category || "Other"}, on ${hostOf(g.url)}`;
    el.playLink.href = g.url;
    el.playLink.setAttribute("aria-label", `Play ${g.name} in a new tab`);
    tierButtons(el.playTiers, g.tier, t => { Sfx.play("tick"); setTier(g.id, t); }, "p");
    el.playFav.setAttribute("aria-pressed", String(g.fav));
    el.playFav.replaceChildren(g.fav ? pixelImg("heart", "px", 2) : icon("heart"), "Favorite");
    el.playPlayed.setAttribute("aria-pressed", String(g.played));
    el.playPlayed.replaceChildren(g.played ? pixelImg("coin", "px", 1) : icon("check"), "Played today");
  }

  el.playFav.addEventListener("click", () => { Sfx.play("tick"); toggleFav(ui.open); });
  el.playPlayed.addEventListener("click", () => {
    const on = !isPlayed(ui.open);
    if (on) flyCoin(el.playPlayed);
    setPlayed(ui.open, on);
  });
  el.playEdit.addEventListener("click", () => { const id = ui.open; el.playDialog.close(); openGameForm(id); });
  el.playRemove.addEventListener("click", () => { const id = ui.open; el.playDialog.close(); removeGame(id); });
  el.playAgain.addEventListener("click", () => { Sfx.play("flip"); pickRandom(); });
  el.playLink.addEventListener("click", () => { const id = ui.open; markOpened(id); setTimeout(() => el.playDialog.close(), 0); });
  el.playLink.addEventListener("auxclick", e => { if (e.button === 1) markOpened(ui.open); });
  el.playDialog.addEventListener("close", () => {
    const id = ui.open;
    ui.open = null;
    Sfx.play("close");
    if (id && !ui.fromCoin) el.grid.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    ui.fromCoin = false;
  });

  // A coin jumps from the button into the counter in the top bar.
  function flyCoin(from) {
    if (window.Toys.calm) return;
    const a = from.getBoundingClientRect(), b = el.coins.querySelector("img").getBoundingClientRect();
    const coin = pixelImg("coin", "fly-coin", 1.5);
    (el.playDialog.open ? el.playDialog : document.body).append(coin);
    const x = a.left + 8, y = a.top, X = b.left - 9, Y = b.top - 9;
    coin.animate([
      { transform: `translate(${x}px, ${y}px)` },
      { transform: `translate(${x + (X - x) * .35}px, ${Math.min(y, Y) + (Math.abs(Y - y)) * .25}px) scale(1.3)`, offset: .45 },
      { transform: `translate(${X}px, ${Y}px) scale(.5)`, opacity: 1 },
    ], { duration: 520, easing: "cubic-bezier(.4, 0, .3, 1)" }).finished.finally(() => coin.remove());
  }

  // ---------- Tier board ----------
  function renderBoard(rows, editable) {
    const rowEl = t => {
      const games = rows[t] || [];
      return h("div", { class: "tier-row", "data-tier": t },
        h("div", { class: "tier-label", style: t ? `--tc:${tierColor(t)}` : null },
          h("strong", {}, t || "?"), h("small", {}, t ? TIER_LABELS[t] : "Not rated")),
        h("div", { class: "tier-drop" },
          games.length ? games.map(g => boardChip(g, editable))
            : h("span", { class: "drop-hint" }, editable ? (t ? "Drop a game here" : "Everything is rated") : "Nothing in this tier")),
      );
    };
    el.boardRows.hidden = false;
    el.boardRows.replaceChildren(...(editable ? [...TIERS, ""] : TIERS).map(rowEl));
  }

  function boardChip(g, editable) {
    const inner = [h("img", { src: Art.card(g), alt: "", width: "48", height: "33", draggable: "false" }), h("span", { class: "chip-name", translate: "no" }, g.name)];
    if (!editable) return h("a", { class: "chip-game", href: g.url, target: "_blank", rel: "noopener noreferrer" }, inner);
    return h("button", { class: "chip-game", type: "button", "data-id": g.id, "data-key": `b:${g.id}` }, inner);
  }

  // Drag & drop with pointer events (mouse: drag right away; touch: press-and-hold, then drag).
  (function enableBoardDrag() {
    let drag = null;
    let suppressClick = false;

    el.boardRows.addEventListener("click", e => {
      const chip = e.target.closest("button.chip-game");
      if (!chip) return;
      if (suppressClick) { suppressClick = false; return; }
      openTierPicker(chip.dataset.id);
    });
    el.boardRows.addEventListener("contextmenu", e => { if (e.target.closest(".chip-game")) e.preventDefault(); });

    el.boardRows.addEventListener("pointerdown", e => {
      const chip = e.target.closest("button.chip-game");
      if (!chip || e.button > 0) return;
      drag = { id: chip.dataset.id, chip, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY,
        pointerId: e.pointerId, touch: e.pointerType !== "mouse", active: false, timer: 0, raf: 0 };
      if (drag.touch) drag.timer = setTimeout(() => start(), 300);
    });

    window.addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      drag.px = e.clientX; drag.py = e.clientY;
      if (!drag.active) {
        const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
        if (drag.touch) { if (dist > 10) cancel(); return; } // finger moved before hold finished → it's a scroll
        if (dist < 6) return;
        start();
      }
      move();
    });
    window.addEventListener("pointerup", e => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      if (drag.active) {
        const row = rowAt(drag.px, drag.py);
        const id = drag.id;
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 400);
        cleanup();
        if (row) {
          const t = row.dataset.tier || null;
          if ((findGame(id)?.tier || null) !== t) { setTier(id, t); Sfx.play("drop"); }
        }
      } else {
        cleanup();
      }
    });
    window.addEventListener("pointercancel", () => cancel());
    // While dragging on a touch screen, stop the page from scrolling.
    document.addEventListener("touchmove", e => { if (drag && drag.active) e.preventDefault(); }, { passive: false });

    function start() {
      if (!drag) return;
      clearTimeout(drag.timer);
      drag.active = true;
      const r = drag.chip.getBoundingClientRect();
      drag.offX = drag.x - r.left; drag.offY = drag.y - r.top;
      drag.ghost = drag.chip.cloneNode(true);
      drag.ghost.classList.add("ghost");
      drag.ghost.style.width = r.width + "px";
      document.body.append(drag.ghost);
      drag.chip.classList.add("dragging");
      document.body.classList.add("is-dragging");
      Sfx.play("grab");
      if (navigator.vibrate && drag.touch) navigator.vibrate(15);
      move();
      autoScroll();
    }
    function move() {
      if (!drag?.ghost) return;
      drag.ghost.style.transform = `translate(${drag.px - drag.offX}px, ${drag.py - drag.offY}px) rotate(-2deg)`;
      const row = rowAt(drag.px, drag.py);
      document.querySelectorAll(".tier-row.over").forEach(r => r !== row && r.classList.remove("over"));
      row?.classList.add("over");
    }
    function autoScroll() {
      if (!drag?.active) return;
      const edge = 70;
      if (drag.py < edge) window.scrollBy(0, -10);
      else if (drag.py > window.innerHeight - edge) window.scrollBy(0, 10);
      move();
      drag.raf = requestAnimationFrame(autoScroll);
    }
    function rowAt(x, y) {
      const node = document.elementFromPoint(x, y);
      return node ? node.closest("#boardRows .tier-row") : null;
    }
    function cancel() { cleanup(); }
    function cleanup() {
      if (!drag) return;
      clearTimeout(drag.timer);
      cancelAnimationFrame(drag.raf);
      drag.ghost?.remove();
      drag.chip.classList.remove("dragging");
      document.querySelectorAll(".tier-row.over").forEach(r => r.classList.remove("over"));
      document.body.classList.remove("is-dragging");
      drag = null;
    }
  })();

  // ---------- Tier picker ----------
  let tierTarget = null;
  function tierButtons(container, current, onPick, key) {
    const b = (t, big, small) => h("button", {
      type: "button", class: "tier-choice", style: t ? `--tc:${tierColor(t)}` : null, "data-key": `${key}:${t}`,
      "aria-pressed": String(current === t), onclick: () => onPick(t),
    }, h("strong", {}, big), h("small", {}, small));
    container.replaceChildren(...TIERS.map(t => b(t, t, TIER_LABELS[t])), b(null, "–", "None"));
  }
  function openTierPicker(id) {
    const g = findGame(id);
    if (!g) return;
    tierTarget = id;
    el.tierGameName.textContent = g.name;
    tierButtons(el.tierOptions, g.tier, t => { el.tierDialog.close(); Sfx.play("tick"); setTier(tierTarget, t); }, "k");
    el.tierDialog.showModal();
  }

  // ---------- Add / edit ----------
  let editingId = null;
  let formTier = null;
  function openGameForm(id = null, prefillName = "") {
    editingId = id;
    const g = id ? findGame(id) : null;
    const f = el.gameForm.elements;
    el.gameDialogTitle.textContent = g ? `Edit ${g.name}` : "Add a game";
    f.name.value = g ? g.name : prefillName;
    f.url.value = g ? g.url : "";
    f.url.setCustomValidity("");
    const isCat = ui.filter !== ALL && ui.filter !== FAV && ui.filter !== UNPLAYED;
    f.category.value = g ? (g.category || "") : (isCat ? ui.filter : "");
    f.description.value = g ? (g.description || "") : "";
    f.favorite.checked = g ? g.fav : ui.filter === FAV;
    formTier = g ? g.tier : null;
    const drawTiers = () => tierButtons(el.formTiers, formTier, t => { formTier = t; drawTiers(); el.formTiers.querySelector("[aria-pressed=true]")?.focus(); }, "f");
    drawTiers();
    el.gameDialog.showModal();
    setTimeout(() => (g || !prefillName ? f.name : f.url).focus(), 50);
  }

  el.gameForm.addEventListener("submit", e => {
    e.preventDefault();
    const f = el.gameForm.elements;
    const name = f.name.value.trim();
    const url = fixUrl(f.url.value);
    if (!name) { f.name.focus(); return; }
    if (!url) { f.url.setCustomValidity("That doesn’t look like a link. Try something like wordle.com"); f.url.reportValidity(); return; }
    const data = { name, url, category: f.category.value.trim() || "Other", description: f.description.value.trim() };

    let id = editingId;
    if (!id) {
      id = slug(name);
      state.custom.push({ id, ...data, tags: [] });
      toast(`Added ${name}`);
    } else if (STARTER_BY_ID.has(id)) {
      state.overrides[id] = data;
      toast(`Saved ${name}`);
    } else {
      const i = state.custom.findIndex(g => g.id === id);
      if (i >= 0) state.custom[i] = { ...state.custom[i], ...data };
      toast(`Saved ${name}`);
    }
    if (formTier) state.tiers[id] = formTier; else delete state.tiers[id];
    state.favorites = state.favorites.filter(x => x !== id);
    if (f.favorite.checked) state.favorites.push(id);
    el.gameDialog.close();
    commit();
  });
  el.gameForm.elements.url.addEventListener("input", e => e.target.setCustomValidity(""));

  // ---------- Remove (with undo) ----------
  function removeGame(id) {
    const g = findGame(id);
    if (!g) return;
    const before = JSON.stringify(state);
    if (g.starter) state.hidden.push(id);
    else state.custom = state.custom.filter(x => x.id !== id);
    commit();
    toast(`Removed ${g.name}`, "Undo", () => { state = normalizeState(JSON.parse(before)); commit(); });
  }


  // ---------- Flip the coin: a random game ----------
  let lastRandom = null;
  function pickRandom() {
    const pool = ui.view === "board" ? allGames().filter(g => matches(g, searchWords()) && passesFilter(g)) : visibleListGames();
    if (!pool.length) { toast("No games to pick from. Clear your search or filters first."); return; }
    const fresh = pool.filter(g => !g.played);
    let choices = fresh.length ? fresh : pool;
    if (choices.length > 1) choices = choices.filter(g => g.id !== lastRandom);
    // Better-rated games come up a bit more often.
    const weight = g => ({ S: 5, A: 4, B: 3, C: 2, D: 1 })[g.tier] || 2.5;
    let r = Math.random() * choices.reduce((s, g) => s + weight(g), 0);
    const g = choices.find(c => (r -= weight(c)) <= 0) || choices[choices.length - 1];
    lastRandom = g.id;
    ui.fromCoin = true;
    openGame(g.id, { kicker: fresh.length ? "The coin says" : "You’ve played them all today. Again?" });
  }
  let flipping = false;
  function flipCoin() {
    if (flipping) return;
    Sfx.play("flip");
    if (window.Toys.calm) { pickRandom(); return; }
    flipping = true;
    // The entrance animation would win over the flip, so switch it off first.
    el.coinFlip.style.animation = "none";
    el.coinFlip.classList.add("flipping");
    setTimeout(() => { flipping = false; el.coinFlip.classList.remove("flipping"); pickRandom(); }, 720);
  }

  // ---------- Share link ----------
  function b64urlEncode(str) {
    let bin = "";
    new TextEncoder().encode(str).forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function b64urlDecode(s) {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    return new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
  }
  function shareLink() {
    const t = {};
    for (const g of allGames()) if (g.tier) (t[g.tier] ||= []).push(g.starter ? g.id : [g.name, g.url]);
    if (!Object.keys(t).length) return null;
    return `${location.origin}${location.pathname}#share=${b64urlEncode(JSON.stringify({ v: 1, t }))}`;
  }
  function readSharedFromHash() {
    const m = /^#share=([A-Za-z0-9_-]+)$/.exec(location.hash);
    if (!m) return null;
    try {
      const data = JSON.parse(b64urlDecode(m[1]));
      let n = 0;
      const rows = {};
      for (const t of TIERS) {
        const list = isObj(data.t) && Array.isArray(data.t[t]) ? data.t[t] : [];
        rows[t] = list.map(e => {
          if (typeof e === "string") { const g = STARTER_BY_ID.get(e); return g ? { ...g, tier: t } : null; }
          if (Array.isArray(e) && typeof e[0] === "string") {
            const url = fixUrl(e[1]);
            return url ? { id: `shared-${n++}`, name: e[0].slice(0, 60), url, category: "", description: "", starter: false, tier: t } : null;
          }
          return null;
        }).filter(Boolean).slice(0, 300);
      }
      return rows;
    } catch {
      return null;
    }
  }
  function applyHash() {
    ui.shared = readSharedFromHash();
    if (location.hash.startsWith("#share=") && !ui.shared) toast("That share link is incomplete. Ask for it again.");
    render();
  }
  function exitShared() {
    history.replaceState(null, "", location.pathname + location.search);
    ui.shared = null;
    render();
  }

  el.shareBtn.addEventListener("click", () => {
    const url = shareLink();
    if (!url) { toast("Rate at least one game first, then share."); return; }
    el.shareUrl.value = url;
    el.shareNative.hidden = !navigator.share;
    el.shareDialog.showModal();
    el.shareUrl.select();
  });
  el.shareCopy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(el.shareUrl.value); toast("Link copied"); }
    catch { el.shareUrl.select(); toast("Copying is blocked here. Select the link and copy it yourself."); }
  });
  el.shareNative.addEventListener("click", () => {
    navigator.share({ title: "My game tier list", url: el.shareUrl.value }).catch(() => {});
  });
  el.sharedExit.addEventListener("click", exitShared);
  el.sharedCopy.addEventListener("click", () => {
    confirmBox("Copy these tiers into your own list? Your tiers for these games will be replaced.", "Copy", () => {
      const rows = ui.shared;
      for (const t of TIERS) for (const g of rows[t]) {
        let id = g.id;
        if (g.starter) {
          state.hidden = state.hidden.filter(x => x !== id);
        } else {
          const existing = state.custom.find(c => c.url === g.url);
          if (existing) id = existing.id;
          else { id = slug(g.name); state.custom.push({ id, name: g.name, url: g.url, category: "Other", description: "", tags: [] }); }
        }
        state.tiers[id] = t;
      }
      exitShared();
      commit();
      toast("Tiers copied");
    });
  });
  window.addEventListener("hashchange", applyHash);

  // Coming back to the tab (e.g. the next morning) refreshes "played today".
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") render(); });

  // ---------- Settings ----------
  function applySettings() {
    const { sound, pets } = state.settings;
    Sfx.on = sound;
    window.Toys.setPets(pets);
    el.soundToggle.checked = sound;
    el.petsToggle.checked = pets;
    el.soundBtn.setAttribute("aria-pressed", String(sound));
    el.soundBtn.querySelector("use").setAttribute("href", sound ? "#i-note" : "#i-mute");
  }
  function setSetting(key, on) { state.settings[key] = on; writeLocal(); applySettings(); if (key === "sound" && on) Sfx.play("coin"); }
  const openSettings = () => el.settingsDialog.showModal();
  el.settingsBtn.addEventListener("click", openSettings);
  el.footSettings.addEventListener("click", openSettings);
  el.soundBtn.addEventListener("click", () => setSetting("sound", !state.settings.sound));
  el.soundToggle.addEventListener("change", () => setSetting("sound", el.soundToggle.checked));
  el.petsToggle.addEventListener("change", () => setSetting("pets", el.petsToggle.checked));

  // ---------- Confirm ----------
  function confirmBox(text, okLabel, onOk, danger = false) {
    el.confirmText.textContent = text;
    el.confirmOk.textContent = okLabel;
    el.confirmOk.classList.toggle("warn", danger);
    el.confirmOk.onclick = () => { el.confirmDialog.close(); onOk(); };
    el.confirmDialog.showModal();
  }

  // ---------- Export / Import / Reset ----------
  el.exportBtn.addEventListener("click", () => {
    const payload = { app: "game-finder", version: 2, exportedAt: new Date().toISOString(), ...state };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = h("a", { href: URL.createObjectURL(blob), download: `game-finder-${today()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Exported your games");
  });
  el.importInput.addEventListener("change", async () => {
    const file = el.importInput.files[0];
    el.importInput.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!isObj(data) || (data.app && data.app !== "game-finder")) throw new Error("wrong file");
      const incoming = normalizeState(data);
      confirmBox("Replace your current games and tiers with this file?", "Import", () => {
        state = incoming;
        applySettings();
        commit();
        toast("Imported your games");
      });
    } catch {
      toast("That file isn’t a Game Finder export. Pick the .json file you exported.");
    }
  });
  el.importBtn.addEventListener("click", () => el.importInput.click());
  el.resetBtn.addEventListener("click", () => {
    confirmBox("Reset everything? Your added games, edits, tiers and favorites will be cleared.", "Reset", () => {
      const { settings } = state;
      state = emptyState();
      state.settings = settings;
      commit();
      toast("Back to the starter list");
    }, true);
  });

  // ---------- Toast ----------
  let toastTimer;
  // The toast is a popover so it shows above open dialogs (where supported).
  function hideToast() {
    el.toast.hidden = true;
    try { el.toast.hidePopover(); } catch { /* not open / unsupported */ }
  }
  function toast(msg, actionLabel, action) {
    clearTimeout(toastTimer);
    el.toast.replaceChildren(h("span", {}, msg));
    if (actionLabel) el.toast.append(h("button", { type: "button", onclick: () => { hideToast(); action(); } }, actionLabel));
    hideToast();
    el.toast.hidden = false;
    try { el.toast.showPopover(); } catch { /* unsupported: plain fixed element */ }
    toastTimer = setTimeout(hideToast, actionLabel ? 6000 : 2800);
  }

  // ---------- Wiring ----------
  function setView(v) {
    if (ui.shared) exitShared();
    ui.view = v;
    localSet("gamefinder.view", v);
    Sfx.play("tick");
    render();
  }
  const goToDesktop = () => el.desktop.scrollIntoView();
  function goToSearch() {
    if (ui.shared) exitShared();
    el.win.scrollIntoView();
    el.search.focus({ preventScroll: true });
  }
  function clearFilters() {
    ui.query = el.search.value = "";
    ui.filter = ALL;
    ui.tier = "all";
    render();
  }
  el.tabList.addEventListener("click", () => setView("list"));
  el.tabBoard.addEventListener("click", () => setView("board"));
  el.navList.addEventListener("click", () => { setView("list"); goToDesktop(); });
  el.navBoard.addEventListener("click", () => { setView("board"); goToDesktop(); });
  el.jumpSearch.addEventListener("click", goToSearch);

  el.search.addEventListener("input", () => { ui.query = el.search.value; render(); });
  el.search.addEventListener("keydown", e => {
    if (e.key === "Enter" && ui.query.trim() && ui.view === "list") {
      const first = visibleListGames()[0];
      if (first) openGame(first.id);
    }
    if (e.key === "Escape") { el.search.value = ""; ui.query = ""; render(); }
  });
  el.sort.value = ui.sort;
  if (!el.sort.value) el.sort.value = ui.sort = "tier";
  el.sort.addEventListener("change", () => { ui.sort = el.sort.value; localSet("gamefinder.sort", ui.sort); render(); });
  el.addBtn.addEventListener("click", () => openGameForm());
  el.addBtn2.addEventListener("click", () => openGameForm());
  el.emptyAdd.addEventListener("click", () => openGameForm(null, ui.query.trim()));
  el.emptyClear.addEventListener("click", () => { clearFilters(); el.search.focus(); });
  el.randomBtn.addEventListener("click", flipCoin);
  el.coinFlip.addEventListener("click", flipCoin);

  document.querySelectorAll("dialog [data-close]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));
  document.querySelectorAll("dialog").forEach(d => d.addEventListener("click", e => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  }));
  document.addEventListener("keydown", e => {
    if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && !document.querySelector("dialog[open]")) {
      e.preventDefault();
      goToSearch();
    }
  });

  applySettings();
  applyHash();
  // A shared link is about the list, so start there.
  if (ui.shared) goToDesktop();
})();
