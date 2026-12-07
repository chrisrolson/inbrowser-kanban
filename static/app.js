/* InBrowser Kanban Board - plain JavaScript, no libraries. */
(function () {
  "use strict";

  // ------------------------------------------------------------------ constants
  // Colours are this app's own palette (label keys stay the same so saved boards keep working).
  var LABEL_COLORS = [
    { key: "green", hex: "#6cc788" }, { key: "yellow", hex: "#f0d264" }, { key: "orange", hex: "#f5a15b" },
    { key: "red", hex: "#ef7a6f" }, { key: "purple", hex: "#a996e8" }, { key: "blue", hex: "#6fa8f0" },
    { key: "sky", hex: "#74cfd6" }, { key: "lime", hex: "#a8cc5a" }, { key: "pink", hex: "#ee8fc3" },
    { key: "gray", hex: "#9aa4a0" },
    { key: "green-dark", hex: "#2e8a57" }, { key: "yellow-dark", hex: "#8f6d0f" }, { key: "orange-dark", hex: "#b8581a" },
    { key: "red-dark", hex: "#be3a30" }, { key: "purple-dark", hex: "#6a54b8" }, { key: "blue-dark", hex: "#2f6fcf" },
    { key: "sky-dark", hex: "#1d8590" }, { key: "lime-dark", hex: "#5f8a28" }, { key: "pink-dark", hex: "#a8487f" },
    { key: "gray-dark", hex: "#5e6b67" }
  ];
  var BACKGROUNDS = [
    "#0e7c74", "#3d5a80", "#b5651d", "#2e7d4f", "#a23b3b", "#6b4f9e", "#c0567f", "#2f8fae", "#5f6b69",
    "linear-gradient(135deg,#0e7c74,#0b3d3a)", "linear-gradient(135deg,#6b4f9e,#ee8fc3)",
    "linear-gradient(135deg,#2e7d4f,#3aa874 50%,#a8cc5a)", "linear-gradient(135deg,#b8581a,#ef7a6f)",
    "linear-gradient(135deg,#1e3a5f,#1d8590)", "linear-gradient(135deg,#1e2a2a,#4b5856)",
    "linear-gradient(135deg,#a8487f,#5a48a6)"
  ];
  var COVER_COLORS = ["#6cc788", "#f0d264", "#f5a15b", "#ef7a6f", "#a996e8", "#6fa8f0", "#74cfd6", "#a8cc5a", "#ee8fc3", "#9aa4a0"];
  // Boards and covers saved by earlier versions used older colour values; map them onto the current palette.
  var OLD_BACKGROUNDS = [
    "#0079bf", "#d29034", "#519839", "#b04632", "#89609e", "#cd5a91", "#4bbf6b", "#00aecc", "#838c91",
    "linear-gradient(135deg,#0c66e4,#09326c)", "linear-gradient(135deg,#6e5dc6,#e774bb)",
    "linear-gradient(135deg,#1f845a,#22a06b 50%,#94c748)", "linear-gradient(135deg,#c25100,#f87168)",
    "linear-gradient(135deg,#09326c,#227d9b)", "linear-gradient(135deg,#172b4d,#44546f)",
    "linear-gradient(135deg,#ae4787,#5e4db2)"
  ];
  var OLD_COVERS = ["#4bce97", "#f5cd47", "#fea362", "#f87168", "#9f8fef", "#579dff", "#6cc3e0", "#94c748", "#e774bb", "#8590a2"];
  function migrateColor(v, olds, news) { var i = olds.indexOf(v); return i >= 0 ? news[i] : v; }
  function colorName(key) { return key.replace("sky", "teal").replace("-dark", " (dark)"); }

  var ICONS = {
    desc: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v2H4zm0 4h16v2H4zm0 4h16v2H4zm0 4h10v2H4z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 12l3 3 5-6"/></svg>',
    comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6"/></svg>',
    label: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5" fill="currentColor"/></svg>',
    cover: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18" /><rect x="3" y="4" width="18" height="6" fill="currentColor"/></svg>',
    move: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/></svg>',
    restore: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg>',
    activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h10M4 18h13"/></svg>',
    filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    blocked: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>'
  };

  // ------------------------------------------------------------------ helpers
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  // h("div", {class: "x", onclick: fn}, child, "text", ...)  -- text is always set safely.
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") el.className = v;
        else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
        else if (k === "html") el.innerHTML = v; // only ever used with our own static SVG strings
        else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
        else if (k === "value") el.value = v;
        else if (k === "checked") el.checked = !!v;
        else el.setAttribute(k, v === true ? "" : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }
  function append(el, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { append(el, x); }); return; }
    el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
  function icon(name, cls) { return h("span", { class: "ico" + (cls ? " " + cls : ""), html: ICONS[name] }); }
  function autosize(ta) {
    var fit = function () { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; };
    ta.addEventListener("input", fit); setTimeout(fit, 0);
  }
  function labelHex(color) {
    for (var i = 0; i < LABEL_COLORS.length; i++) if (LABEL_COLORS[i].key === color) return LABEL_COLORS[i].hex;
    return color || "#9aa4a0";
  }
  function isDarkLabel(color) { return /-dark$/.test(color); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function parseDue(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(s);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 17, m[5] ? +m[5] : 0);
  }
  function fmtDue(s, withTime) {
    var d = parseDue(s); if (!d) return "";
    var now = new Date();
    var txt = MONTHS[d.getMonth()] + " " + d.getDate();
    if (d.getFullYear() !== now.getFullYear()) txt += ", " + d.getFullYear();
    if (withTime) {
      var hr = d.getHours(), ap = hr >= 12 ? "PM" : "AM"; hr = hr % 12 || 12;
      txt += ", " + hr + ":" + pad(d.getMinutes()) + " " + ap;
    }
    return txt;
  }
  function dueState(card) {
    if (!card.due) return "";
    if (card.dueComplete) return "complete";
    var d = parseDue(card.due); if (!d) return "";
    var diff = d.getTime() - Date.now();
    if (diff < 0) return "overdue";
    if (diff < 24 * 3600 * 1000) return "soon";
    return "";
  }
  function fmtTime(ts) {
    var d = new Date(ts);
    var hr = d.getHours(), ap = hr >= 12 ? "PM" : "AM"; hr = hr % 12 || 12;
    return MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() + ", " + hr + ":" + pad(d.getMinutes()) + " " + ap;
  }

  // ------------------------------------------------------------------ data
  var state = null;
  var APP_NAME = "InBrowser Kanban";
  var PREVIEW = !!window.KANBAN_PREVIEW;
  var useLocal = PREVIEW;  // true when the page was opened without the Python server
  var LS_KEY = "inbrowser-kanban-data";

  function defaultLabels() {
    return [
      { id: uid(), color: "green", name: "" }, { id: uid(), color: "yellow", name: "" },
      { id: uid(), color: "orange", name: "" }, { id: uid(), color: "red", name: "" },
      { id: uid(), color: "purple", name: "" }, { id: uid(), color: "blue", name: "" }
    ];
  }
  function newCard(title) {
    return { id: uid(), title: title, desc: "", labels: [], due: "", dueComplete: false, checklists: [],
      comments: [], cover: "", archived: false, created: Date.now(), links: [] };
  }
  function newList(title) { return { id: uid(), title: title, archived: false, cards: [] }; }
  function newBoard(title, bg) {
    return { id: uid(), title: title, bg: bg || BACKGROUNDS[0], starred: false, labels: defaultLabels(),
      lists: [newList("To Do"), newList("Doing"), newList("Done")], created: Date.now(), labelsCollapsed: false };
  }
  function sampleData() {
    var b = newBoard("Welcome board", BACKGROUNDS[0]);
    b.labels[0].name = "Easy"; b.labels[3].name = "Urgent"; b.labels[5].name = "Info";
    var todo = b.lists[0], doing = b.lists[1], done = b.lists[2];
    var c1 = newCard("Click a card to open it"); c1.desc = "Cards have a description, labels, a due date, task lists and comments.\n\nUse the buttons on the right of this window to add more.";
    c1.labels = [b.labels[5].id];
    var c2 = newCard("Drag cards between lists"); c2.labels = [b.labels[0].id];
    var c3 = newCard("Drag a list by its title to reorder lists");
    var d = new Date(Date.now() + 2 * 86400000);
    var c4 = newCard("Try a due date and a task list");
    c4.due = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T17:00";
    var d1 = new Date(Date.now() + 86400000), dStr = d1.getFullYear() + "-" + pad(d1.getMonth() + 1) + "-" + pad(d1.getDate());
    c4.checklists = [{ id: uid(), title: "Tasks", items: [
      { id: uid(), text: "Open this card", done: true, due: "", note: "" },
      { id: uid(), text: "Tick a task", done: false, due: dStr, note: "Tasks can have their own due date and notes." },
      { id: uid(), text: "Add your own task", done: false, due: "", note: "" }] }];
    c4.labels = [b.labels[3].id];
    var c5 = newCard("Everything saves automatically to kanban_data.json"); c5.cover = "#6cc788";
    c1.links = [{ cardId: c4.id, type: "relates" }]; c4.links = [{ cardId: c1.id, type: "relates" }];
    todo.cards = [c1, c2, c3]; doing.cards = [c4]; done.cards = [c5];
    return { version: 1, boards: [b] };
  }
  function normalize(data) {
    if (!data || !Array.isArray(data.boards)) return sampleData();
    data.version = data.version || 1;
    data.boards.forEach(function (b) {
      b.id = b.id || uid(); b.title = b.title || "Untitled board"; b.bg = migrateColor(b.bg || BACKGROUNDS[0], OLD_BACKGROUNDS, BACKGROUNDS); b.bgImage = b.bgImage || "";
      b.labels = Array.isArray(b.labels) ? b.labels : defaultLabels();
      b.lists = Array.isArray(b.lists) ? b.lists : [];
      b.lists.forEach(function (l) {
        l.id = l.id || uid(); l.cards = Array.isArray(l.cards) ? l.cards : [];
        l.cards.forEach(function (c) {
          c.id = c.id || uid(); c.title = c.title || ""; c.desc = c.desc || "";
          c.labels = Array.isArray(c.labels) ? c.labels : [];
          c.checklists = Array.isArray(c.checklists) ? c.checklists : [];
          c.checklists.forEach(function (cl) {
            cl.items = Array.isArray(cl.items) ? cl.items : [];
            cl.items.forEach(function (it) { it.due = it.due || ""; it.note = it.note || ""; it.done = !!it.done; });
          });
          c.comments = Array.isArray(c.comments) ? c.comments : [];
          c.due = c.due || ""; c.dueComplete = !!c.dueComplete; c.cover = migrateColor(c.cover || "", OLD_COVERS, COVER_COLORS);
          delete c.parentId; c.links = Array.isArray(c.links) ? c.links : [];
        });
      });
    });
    return data;
  }

  function findBoard(id) { return state.boards.filter(function (b) { return b.id === id; })[0] || null; }
  function findList(board, listId) { return board.lists.filter(function (l) { return l.id === listId; })[0] || null; }
  function findCard(cardId) {
    for (var i = 0; i < state.boards.length; i++) {
      var b = state.boards[i];
      for (var j = 0; j < b.lists.length; j++) {
        var l = b.lists[j];
        for (var k = 0; k < l.cards.length; k++) if (l.cards[k].id === cardId) return { board: b, list: l, card: l.cards[k], index: k };
      }
    }
    return null;
  }

  // ------------------------------------------------------------------ card links
  function allCards() {
    var out = [];
    state.boards.forEach(function (b) { b.lists.forEach(function (l) { l.cards.forEach(function (c) { out.push({ board: b, list: l, card: c }); }); }); });
    return out;
  }
  // A card counts as done when it sits in a list called Done/Complete/Closed/Finished, or its due date is ticked complete.
  function isDoneList(list) { return /\b(done|complete|completed|closed|finished)\b/i.test(list.title); }
  function isCardDone(f) { return !!(f && (f.card.dueComplete || isDoneList(f.list))); }
  var LINK_TYPES = {
    relates: { label: "Relates to", inverse: "relates" },
    blocks: { label: "Blocks", inverse: "blocked" },
    blocked: { label: "Is blocked by", inverse: "blocks" },
    duplicates: { label: "Duplicates", inverse: "duplicated" },
    duplicated: { label: "Is duplicated by", inverse: "duplicates" }
  };
  var LINK_ORDER = ["blocked", "blocks", "relates", "duplicates", "duplicated"];
  function removeLink(a, b) {
    a.links = a.links.filter(function (l) { return l.cardId !== b.id; });
    b.links = b.links.filter(function (l) { return l.cardId !== a.id; });
  }
  function addLink(a, b, type) {
    removeLink(a, b);
    a.links.push({ cardId: b.id, type: type });
    b.links.push({ cardId: a.id, type: LINK_TYPES[type].inverse });
  }
  function isBlocked(card) {
    return card.links.some(function (l) {
      if (l.type !== "blocked") return false;
      var f = findCard(l.cardId); return f && !f.card.archived && !isCardDone(f);
    });
  }
  // Call after cards are deleted for good: clears links that point at them.
  function purgeRefs() {
    var ids = {};
    allCards().forEach(function (x) { ids[x.card.id] = true; });
    allCards().forEach(function (x) {
      x.card.links = x.card.links.filter(function (l) { return ids[l.cardId]; });
    });
  }
  // Give every card in the given boards a new id, keeping link references inside the set.
  function reidCards(boards, dropOutsideLinks) {
    var map = {};
    boards.forEach(function (b) { b.lists.forEach(function (l) { l.cards.forEach(function (c) { map[c.id] = uid(); }); }); });
    boards.forEach(function (b) { b.lists.forEach(function (l) { l.cards.forEach(function (c) {
      c.id = map[c.id];
      c.links = c.links.filter(function (k) { return map[k.cardId] || !dropOutsideLinks; })
        .map(function (k) { return { cardId: map[k.cardId] || k.cardId, type: k.type }; });
      c.checklists.forEach(function (cl) { cl.id = uid(); cl.items.forEach(function (i) { i.id = uid(); }); });
    }); }); });
  }

  // ------------------------------------------------------------------ saving
  var saveTimer = null, saving = false, pendingSave = false;
  function setStatus(text, isError) {
    var s = $("#save-status"); s.textContent = text; s.classList.toggle("error", !!isError);
  }
  function scheduleSave() {
    setStatus("Saving…");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(doSave, 350);
  }
  function doSave() {
    if (PREVIEW) { setStatus("Preview \u2013 changes are not saved"); return; }
    if (useLocal) {
      try { localStorage.setItem(LS_KEY, JSON.stringify(state)); setStatus("Saved in this browser only"); }
      catch (e) { setStatus("Could not save – browser storage is full. Start the app with server.py to save pictures.", true); }
      return;
    }
    if (saving) { pendingSave = true; return; }
    saving = true;
    var body = JSON.stringify(state);
    fetch("/api/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: body })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function () { setStatus("All changes saved"); })
      .catch(function () {
        setStatus("Not saved – is the " + APP_NAME + " window still running?", true);
        try { localStorage.setItem(LS_KEY + "-unsaved", body); } catch (e) {}
      })
      .then(function () {
        saving = false;
        if (pendingSave) { pendingSave = false; doSave(); }
      });
  }
  window.addEventListener("beforeunload", function (e) {
    if (saveTimer && $("#save-status").textContent.indexOf("Saving") === 0) { doSave(); e.preventDefault(); e.returnValue = ""; }
  });

  // Every change goes through commit(): it saves and redraws.
  function commit(opts) {
    scheduleSave();
    render(opts);
  }

  // ------------------------------------------------------------------ routing
  var route = { view: "home", boardId: null, cardId: null };
  function parseHash() {
    var m = /^#\/b\/([^\/]+)(?:\/c\/([^\/]+))?/.exec(getHash());
    if (m && findBoard(m[1])) { route = { view: "board", boardId: m[1], cardId: m[2] || null }; }
    else route = { view: "home", boardId: null, cardId: null };
  }
  // In the preview build (window.KANBAN_PREVIEW) the route is kept in memory instead of the address bar.
  var memHash = "";
  function getHash() { return PREVIEW ? memHash : location.hash; }
  function go(hash) {
    if (PREVIEW) { memHash = hash; closePopover(); parseHash(); render(); return; }
    if (location.hash !== hash) location.hash = hash; else { parseHash(); render(); }
  }
  window.addEventListener("hashchange", function () { closePopover(); parseHash(); render(); });

  // ------------------------------------------------------------------ rendering
  var filterText = "";
  var openComposerListId = null;   // which list has the "add card" composer open
  var addingList = false;

  function render() {
    var app = $("#app");
    var board = route.view === "board" ? findBoard(route.boardId) : null;
    document.title = board ? board.title + " | " + APP_NAME : "Boards | " + APP_NAME;
    if (board) {
      document.body.classList.add("on-board");
      document.body.style.background = bgCss(board);
      var keep = captureScroll();
      app.innerHTML = "";
      app.appendChild(renderBoard(board));
      restoreScroll(keep);
    } else {
      document.body.classList.remove("on-board");
      document.body.style.background = "";
      app.innerHTML = "";
      app.appendChild(renderHome());
    }
    renderModal();
  }
  function captureScroll() {
    var c = $(".board-canvas"), lists = {};
    $all(".list-wrap").forEach(function (w) { lists[w.dataset.listId] = $(".list-cards", w).scrollTop; });
    return { x: c ? c.scrollLeft : 0, lists: lists };
  }
  function restoreScroll(k) {
    var c = $(".board-canvas"); if (c) c.scrollLeft = k.x;
    $all(".list-wrap").forEach(function (w) { var v = k.lists[w.dataset.listId]; if (v) $(".list-cards", w).scrollTop = v; });
  }

  // ---------- home
  function renderHome() {
    var boards = state.boards.filter(function (b) { return !b.archived; });
    var starred = boards.filter(function (b) { return b.starred; });
    function tile(b) {
      return h("button", { class: "board-tile", style: { background: bgCss(b) }, onclick: function () { go("#/b/" + b.id); } },
        h("span", null, b.title),
        h("span", { class: "tile-star" + (b.starred ? " on" : ""), title: b.starred ? "Unstar" : "Star",
          onclick: function (e) { e.stopPropagation(); b.starred = !b.starred; commit(); } }, b.starred ? "★" : "☆"));
    }
    var newTile = h("button", { class: "board-tile new", onclick: function (e) { createBoardPopover(e.currentTarget); } }, "Create new board");
    var closed = state.boards.filter(function (b) { return b.archived; });
    return h("div", { class: "home" }, h("div", { class: "home-inner" },
      starred.length ? [h("h2", null, "★ Starred boards"), h("div", { class: "board-grid" }, starred.map(tile))] : null,
      h("h2", null, "Your boards"),
      h("div", { class: "board-grid" }, boards.map(tile), newTile),
      closed.length ? h("div", { style: { marginTop: "24px" } },
        h("button", { class: "btn", onclick: function (e) { closedBoardsPopover(e.currentTarget); } },
          "View closed boards (" + closed.length + ")")) : null
    ));
  }
  function createBoardPopover(anchor) {
    var pick = { bg: BACKGROUNDS[0], bgImage: "" };
    var input = h("input", { class: "text-input", placeholder: "Board title", maxlength: 200 });
    var create = h("button", { class: "btn-primary", disabled: true, onclick: submit }, "Create");
    var grid = bgPicker(pick, function () {});
    input.addEventListener("input", function () { create.disabled = !input.value.trim(); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
    function submit() {
      var t = input.value.trim(); if (!t) return;
      var b = newBoard(t, pick.bg); b.bgImage = pick.bgImage; state.boards.push(b); closePopover(); scheduleSave(); go("#/b/" + b.id);
    }
    openPopover(anchor, "Create board", h("div", null,
      h("label", { class: "field-label" }, "Background"), grid,
      h("label", { class: "field-label" }, "Board title *"), input,
      h("div", { class: "actions" }, create)));
    input.focus();
  }
  function closedBoardsPopover(anchor) {
    function body() {
      var closed = state.boards.filter(function (b) { return b.archived; });
      if (!closed.length) return h("p", { class: "muted" }, "No closed boards.");
      return h("div", null, closed.map(function (b) {
        return h("div", { class: "arch-item" }, h("div", { class: "arch-title" }, b.title),
          h("div", { class: "arch-actions" },
            h("button", { onclick: function () { b.archived = false; commit(); refresh(); } }, "Reopen"),
            h("button", { class: "danger", onclick: function () {
              if (confirm("Permanently delete the board \"" + b.title + "\" and all its cards? This cannot be undone.")) {
                state.boards.splice(state.boards.indexOf(b), 1); purgeRefs(); commit(); refresh();
              } } }, "Delete")));
      }));
    }
    var wrap = h("div", null, body());
    function refresh() { wrap.innerHTML = ""; wrap.appendChild(body()); }
    openPopover(anchor, "Closed boards", wrap);
  }

  // ---------- board
  function cardMatches(board, c) {
    if (!filterText) return true;
    var q = filterText.toLowerCase();
    if (c.title.toLowerCase().indexOf(q) >= 0 || c.desc.toLowerCase().indexOf(q) >= 0) return true;
    if (c.checklists.some(function (cl) { return cl.items.some(function (it) { return it.text.toLowerCase().indexOf(q) >= 0; }); })) return true;
    return board.labels.some(function (l) { return c.labels.indexOf(l.id) >= 0 && l.name && l.name.toLowerCase().indexOf(q) >= 0; });
  }

  function renderBoard(board) {
    var titleBtn = h("button", { class: "board-title", title: "Rename board", onclick: function () {
      var inp = h("input", { class: "board-title-input", value: board.title, maxlength: 200 });
      var done = false;
      function fin(save) {
        if (done) return; done = true;
        var v = inp.value.trim(); if (save && v && v !== board.title) { board.title = v; commit(); } else render();
      }
      inp.addEventListener("blur", function () { fin(true); });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") fin(true); if (e.key === "Escape") fin(false); });
      titleBtn.replaceWith(inp); inp.focus(); inp.select();
    } }, board.title);

    var filter = h("input", { class: "filter-input", placeholder: "Filter cards…", value: filterText });
    filter.addEventListener("input", function () {
      filterText = filter.value; var pos = filter.selectionStart; render();
      var f = $(".filter-input"); f.focus(); f.setSelectionRange(pos, pos);
    });

    var header = h("div", { class: "board-header" },
      titleBtn,
      h("button", { class: "hbtn icon star" + (board.starred ? " on" : ""), title: board.starred ? "Unstar board" : "Star board",
        onclick: function () { board.starred = !board.starred; commit(); } }, board.starred ? "★" : "☆"),
      h("div", { class: "header-spacer" }),
      filter,
      h("button", { class: "hbtn", title: "Archived items", onclick: function (e) { archivedPopover(e.currentTarget, board); } },
        icon("archive"), "Archive"),
      h("button", { class: "hbtn icon", title: "Board menu", onclick: function (e) { boardMenu(e.currentTarget, board); } },
        icon("dots"))
    );

    var canvas = h("div", { class: "board-canvas" });
    board.lists.forEach(function (list) { if (!list.archived) canvas.appendChild(renderList(board, list)); });
    canvas.appendChild(renderAddList(board));
    return h("div", { class: "board" }, header, canvas);
  }

  function renderList(board, list) {
    var visible = list.cards.filter(function (c) { return !c.archived; });
    var shown = visible.filter(function (c) { return cardMatches(board, c); });

    var title = h("div", { class: "list-title", title: "Click to rename" }, list.title);
    title.addEventListener("click", function () {
      var ta = h("textarea", { class: "list-title-input", rows: 1, maxlength: 512 });
      ta.value = list.title; autosize(ta);
      var done = false;
      function fin(save) {
        if (done) return; done = true;
        var v = ta.value.replace(/\s+/g, " ").trim();
        if (save && v && v !== list.title) { list.title = v; commit(); } else render();
      }
      ta.addEventListener("blur", function () { fin(true); });
      ta.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); fin(true); }
        if (e.key === "Escape") fin(false);
      });
      title.replaceWith(ta); ta.focus(); ta.select();
    });

    var header = h("div", { class: "list-header" },
      title,
      filterText ? h("span", { class: "list-count" }, shown.length + "/" + visible.length) : null,
      h("button", { class: "icon-btn", title: "List actions", onclick: function (e) { listMenu(e.currentTarget, board, list); } }, icon("dots")));

    var cardsEl = h("div", { class: "list-cards" });
    shown.forEach(function (c) { cardsEl.appendChild(renderCardTile(board, list, c)); });

    var footer;
    if (openComposerListId === list.id) {
      var ta = h("textarea", { placeholder: "Enter a title for this card…", maxlength: 16384 });
      autosize(ta);
      var addBtn = h("button", { class: "btn-primary", onclick: function () { addCard(); } }, "Add card");
      var addCard = function () {
        var v = ta.value.trim();
        if (!v) { ta.focus(); return; }
        list.cards.push(newCard(v));
        commit();
        var w = $('.list-wrap[data-list-id="' + list.id + '"]');
        if (w) { var lc = $(".list-cards", w); lc.scrollTop = lc.scrollHeight; var nt = $(".composer textarea", w); if (nt) nt.focus(); }
      };
      ta.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); addCard(); }
        if (e.key === "Escape") { openComposerListId = null; render(); }
      });
      footer = h("div", { class: "composer" }, ta,
        h("div", { class: "composer-actions" }, addBtn,
          h("button", { class: "icon-btn", title: "Cancel", onclick: function () { openComposerListId = null; render(); } }, icon("close"))));
      setTimeout(function () { if (document.activeElement === document.body) ta.focus(); }, 0);
    } else {
      footer = h("div", { class: "list-footer" },
        h("button", { class: "add-card-btn", onclick: function () { openComposerListId = list.id; addingList = false; render(); } },
          icon("plus"), "Add a card"));
    }

    var listEl = h("div", { class: "list" }, header, cardsEl, footer);
    var wrap = h("div", { class: "list-wrap", "data-list-id": list.id }, listEl);
    header.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button, textarea, input")) return;
      startListDrag(e, board, list, wrap);
    });
    return wrap;
  }

  function renderCardTile(board, list, c) {
    var labels = board.labels.filter(function (l) { return c.labels.indexOf(l.id) >= 0; });
    var badges = h("div", { class: "card-badges" });
    var ds = dueState(c);
    if (c.due) badges.appendChild(h("span", { class: "badge" + (ds ? " due-" + ds : ""), title: "Due date" },
      icon(ds === "complete" ? "check" : "clock"), fmtDue(c.due, false)));
    if (c.desc.trim()) badges.appendChild(h("span", { class: "badge", title: "This card has a description." }, icon("desc")));
    if (c.comments.length) badges.appendChild(h("span", { class: "badge", title: "Comments" }, icon("comment"), String(c.comments.length)));
    var total = 0, doneCt = 0, worst = "";
    c.checklists.forEach(function (cl) { cl.items.forEach(function (it) {
      total++; if (it.done) { doneCt++; return; }
      var st = taskDueState(it);
      if (st === "overdue" || (st === "soon" && worst !== "overdue")) worst = st;
    }); });
    if (total) badges.appendChild(h("span", { class: "badge" + (doneCt === total ? " check-complete" : worst ? " due-" + worst : ""),
      title: worst === "overdue" ? "A task is overdue" : worst === "soon" ? "A task is due soon" : "Tasks done" },
      icon("check"), doneCt + "/" + total));

    if (c.links.length) {
      if (isBlocked(c)) badges.appendChild(h("span", { class: "badge due-overdue", title: "Blocked by another card" }, icon("blocked"), "Blocked"));
      badges.appendChild(h("span", { class: "badge", title: "Linked cards" }, icon("link"), String(c.links.length)));
    }

    var labelsEl = labels.length ? h("div", { class: "card-labels" + (board.labelsCollapsed ? " labels-collapsed" : ""),
      onclick: function (e) { e.stopPropagation(); board.labelsCollapsed = !board.labelsCollapsed; commit(); },
      title: "Click to show or hide label names" },
      labels.map(function (l) {
        return h("span", { class: "card-label", style: { background: labelHex(l.color), color: isDarkLabel(l.color) ? "#fff" : "" }, title: l.name || colorName(l.color) }, l.name || "");
      })) : null;

    var el = h("div", { class: "card", "data-card-id": c.id },
      c.cover ? h("div", { class: "card-cover", style: { background: c.cover } }) : null,
      h("div", { class: "card-body" }, labelsEl, h("div", { class: "card-title" }, c.title), badges));
    el.addEventListener("pointerdown", function (e) { startCardDrag(e, board, list, c, el); });
    return el;
  }

  function renderAddList(board) {
    if (!addingList) {
      return h("div", { class: "add-list" }, h("button", { class: "add-list-btn",
        onclick: function () { addingList = true; openComposerListId = null; render(); } }, icon("plus"),
        board.lists.some(function (l) { return !l.archived; }) ? "Add another list" : "Add a list"));
    }
    var inp = h("input", { placeholder: "Enter list title…", maxlength: 512 });
    function add() {
      var v = inp.value.trim(); if (!v) { inp.focus(); return; }
      board.lists.push(newList(v)); commit();
      var c = $(".board-canvas"); if (c) c.scrollLeft = c.scrollWidth;
      var ni = $(".add-list-form input"); if (ni) ni.focus();
    }
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") add();
      if (e.key === "Escape") { addingList = false; render(); }
    });
    setTimeout(function () { if (document.activeElement === document.body) inp.focus(); }, 0);
    return h("div", { class: "add-list" }, h("div", { class: "add-list-form" }, inp,
      h("div", { class: "composer-actions" },
        h("button", { class: "btn-primary", onclick: add }, "Add list"),
        h("button", { class: "icon-btn", title: "Cancel", onclick: function () { addingList = false; render(); } }, icon("close")))));
  }

  // ---------- list & board menus
  function listMenu(anchor, board, list) {
    function main() {
      return h("div", null,
        h("button", { class: "menu-item", onclick: function () { closePopover(); openComposerListId = list.id; render(); } }, "Add card"),
        h("button", { class: "menu-item", onclick: function () {
          var copy = JSON.parse(JSON.stringify(list));
          copy.id = uid(); copy.title = list.title + " (copy)";
          copy.cards.forEach(function (c) { c.links = []; c.created = Date.now(); });
          reidCards([{ lists: [copy] }], true);
          board.lists.splice(board.lists.indexOf(list) + 1, 0, copy); closePopover(); commit();
        } }, "Copy list"),
        h("button", { class: "menu-item", onclick: function () { setBody(moveAll()); } }, "Move all cards in this list…"),
        h("button", { class: "menu-item", onclick: function () { setBody(sortMenu()); } }, "Sort by…"),
        h("hr"),
        h("button", { class: "menu-item", onclick: function () {
          var n = 0; list.cards.forEach(function (c) { if (!c.archived) { c.archived = true; n++; } });
          closePopover(); commit(); if (n) toast(n + " card(s) archived.");
        } }, "Archive all cards in this list"),
        h("button", { class: "menu-item", onclick: function () {
          list.archived = true; closePopover(); commit();
          toast("List archived.", function () { list.archived = false; commit(); });
        } }, "Archive this list"));
    }
    function sortMenu() {
      function sortBy(fn) { var a = list.cards.slice(); a.sort(fn); list.cards = a; closePopover(); commit(); }
      return h("div", null,
        h("button", { class: "menu-item", onclick: function () { sortBy(function (a, b) { return (b.created || 0) - (a.created || 0); }); } }, "Date created (newest first)"),
        h("button", { class: "menu-item", onclick: function () { sortBy(function (a, b) { return (a.created || 0) - (b.created || 0); }); } }, "Date created (oldest first)"),
        h("button", { class: "menu-item", onclick: function () { sortBy(function (a, b) { return a.title.localeCompare(b.title); }); } }, "Card name (alphabetically)"),
        h("button", { class: "menu-item", onclick: function () { sortBy(function (a, b) {
          if (!a.due && !b.due) return 0; if (!a.due) return 1; if (!b.due) return -1; return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
        }); } }, "Due date"));
    }
    function moveAll() {
      return h("div", null, board.lists.filter(function (l) { return !l.archived; }).map(function (l) {
        return h("button", { class: "menu-item", disabled: l === list, style: l === list ? { opacity: .5 } : null, onclick: function () {
          if (l === list) return;
          var moving = list.cards.filter(function (c) { return !c.archived; });
          list.cards = list.cards.filter(function (c) { return c.archived; });
          l.cards = l.cards.concat(moving); closePopover(); commit();
        } }, l.title + (l === list ? " (current)" : ""));
      }));
    }
    var body = h("div", null, main());
    function setBody(el) { body.innerHTML = ""; body.appendChild(el); }
    openPopover(anchor, "List actions", body);
  }

  function boardMenu(anchor, board) {
    var body = h("div");
    function show(el) { body.innerHTML = ""; body.appendChild(el); }
    function main() {
      return h("div", null,
        h("button", { class: "menu-item", onclick: function () { show(bgMenu()); } }, "Change background"),
        h("button", { class: "menu-item", onclick: function () { closePopover(); labelsPopover(anchor, board, null); } }, "Labels"),
        h("button", { class: "menu-item", onclick: function () { closePopover(); archivedPopover(anchor, board); } }, "Archived items"),
        h("hr"),
        h("button", { class: "menu-item", onclick: function () { exportJson(board.title, { version: 1, boards: [board] }); } }, "Export this board (JSON)"),
        h("button", { class: "menu-item", onclick: function () { exportJson("all-boards", state); } }, "Export all boards (backup)"),
        h("button", { class: "menu-item", onclick: function () { importJson(); } }, "Import boards from JSON…"),
        h("hr"),
        h("button", { class: "menu-item", onclick: function () {
          var copy = JSON.parse(JSON.stringify(board)); copy.id = uid(); copy.title = board.title + " (copy)"; copy.starred = false;
          copy.lists.forEach(function (l) { l.id = uid(); });
          reidCards([copy], true);
          state.boards.push(copy); closePopover(); scheduleSave(); go("#/b/" + copy.id);
        } }, "Copy board"),
        h("button", { class: "menu-item danger", onclick: function () {
          board.archived = true; board.starred = false; closePopover(); scheduleSave(); go("#/");
          toast("Board closed. Reopen it from “View closed boards”.", function () { board.archived = false; commit(); });
        } }, "Close board"));
    }
    function bgMenu() {
      return bgPicker({ bg: board.bg, bgImage: board.bgImage || "" }, function (bg, img) { board.bg = bg; board.bgImage = img; commit(); });
    }
    show(main());
    openPopover(anchor, "Menu", body);
  }

  function exportJson(name, obj) {
    var blob = new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" });
    var a = h("a", { href: URL.createObjectURL(blob), download: name.replace(/[^\w\- ]+/g, "_") + ".json" });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function importJson() {
    var inp = h("input", { type: "file", accept: ".json,application/json" });
    inp.addEventListener("change", function () {
      var f = inp.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var data = normalize(JSON.parse(r.result));
          var n = 0;
          reidCards(data.boards, true);
          data.boards.forEach(function (b) {
            if (findBoard(b.id)) b.id = uid();  // never overwrite an existing board
            state.boards.push(b); n++;
          });
          closePopover(); commit(); toast(n + " board(s) imported.");
        } catch (e) { alert("That file is not a valid " + APP_NAME + " export."); }
      };
      r.readAsText(f);
    });
    inp.click();
  }

  function archivedPopover(anchor, board) {
    var wrap = h("div");
    function draw() {
      wrap.innerHTML = "";
      var items = [];
      board.lists.forEach(function (l) {
        if (l.archived) items.push({ kind: "list", list: l });
        l.cards.forEach(function (c) { if (c.archived) items.push({ kind: "card", list: l, card: c }); });
      });
      if (!items.length) { wrap.appendChild(h("p", { class: "muted" }, "No archived cards or lists.")); return; }
      items.forEach(function (it) {
        var title = it.kind === "list" ? "List: " + it.list.title : it.card.title;
        wrap.appendChild(h("div", { class: "arch-item" },
          h("div", { class: "arch-title" }, title),
          it.kind === "card" ? h("div", { class: "muted" }, "in list " + it.list.title + (it.list.archived ? " (archived)" : "")) : null,
          h("div", { class: "arch-actions" },
            h("button", { onclick: function () {
              if (it.kind === "list") it.list.archived = false; else { it.card.archived = false; if (it.list.archived) it.list.archived = false; }
              commit(); draw();
            } }, "Restore"),
            it.kind === "card" ? h("button", { onclick: function () { closePopover(); go("#/b/" + board.id + "/c/" + it.card.id); } }, "Open") : null,
            h("button", { class: "danger", onclick: function () {
              if (!confirm("Delete permanently? This cannot be undone.")) return;
              if (it.kind === "list") board.lists.splice(board.lists.indexOf(it.list), 1);
              else it.list.cards.splice(it.list.cards.indexOf(it.card), 1);
              purgeRefs(); commit(); draw();
            } }, "Delete"))));
      });
    }
    draw();
    openPopover(anchor, "Archived items", wrap);
  }

  // ------------------------------------------------------------------ popovers & toasts
  var currentPopover = null;
  function openPopover(anchor, title, content, opts) {
    closePopover();
    var pop = h("div", { class: "popover", role: "dialog" },
      h("div", { class: "popover-header" },
        opts && opts.onBack ? h("button", { class: "icon-btn", onclick: opts.onBack, title: "Back" }, icon("back")) : h("span"),
        h("div", { class: "popover-title" }, title),
        h("button", { class: "icon-btn", title: "Close", onclick: closePopover }, icon("close"))),
      content);
    $("#popover-root").appendChild(pop);
    var r = anchor.getBoundingClientRect();
    var top = r.bottom + 6, left = r.left;
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    if (left + pw > window.innerWidth - 8) left = window.innerWidth - pw - 8;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, window.innerHeight - ph - 8);
    pop.style.left = Math.max(8, left) + "px"; pop.style.top = top + "px";
    currentPopover = { el: pop, anchor: anchor };
    return pop;
  }
  function closePopover() { if (currentPopover) { currentPopover.el.remove(); currentPopover = null; } }
  document.addEventListener("pointerdown", function (e) {
    if (!currentPopover) return;
    if (currentPopover.el.contains(e.target) || currentPopover.anchor.contains(e.target)) return;
    closePopover();
  }, true);

  var toastTimer = null;
  function toast(msg, undo) {
    var old = $(".toast"); if (old) old.remove();
    var t = h("div", { class: "toast" }, msg,
      undo ? h("button", { onclick: function () { t.remove(); undo(); } }, "Undo") : null);
    document.body.appendChild(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 6000);
  }

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (currentPopover) { closePopover(); e.preventDefault(); return; }
    var tag = (e.target.tagName || "").toLowerCase();
    if (route.cardId && tag !== "textarea" && tag !== "input") { closeCard(); }
  });

  // ------------------------------------------------------------------ drag and drop
  var drag = null;
  var DRAG_THRESHOLD = 5;

  function startCardDrag(e, board, list, card, el) {
    if (e.button !== 0) return;
    if (e.target.closest(".card-labels")) return;
    var sx = e.clientX, sy = e.clientY, started = false;
    function move(ev) {
      if (!started) {
        if (Math.abs(ev.clientX - sx) < DRAG_THRESHOLD && Math.abs(ev.clientY - sy) < DRAG_THRESHOLD) return;
        started = true; beginCardDrag(ev, board, el, sx, sy);
      }
      moveCardDrag(ev);
    }
    function up(ev) {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (started) endCardDrag(ev.type === "pointercancel");
      else if (ev.type === "pointerup") openCard(card.id);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  function beginCardDrag(ev, board, el, sx, sy) {
    var r = el.getBoundingClientRect();
    var ghost = el.cloneNode(true);
    ghost.classList.add("drag-ghost");
    ghost.style.width = r.width + "px";
    ghost.style.left = r.left + "px"; ghost.style.top = r.top + "px";
    document.body.appendChild(ghost);
    var ph = h("div", { class: "card-placeholder", style: { height: r.height + "px" } });
    el.parentNode.insertBefore(ph, el);
    el.style.display = "none";
    el.classList.add("is-dragging");
    document.body.classList.add("dragging");
    drag = { type: "card", board: board, el: el, ghost: ghost, ph: ph, offX: sx - r.left, offY: sy - r.top,
      x: ev.clientX, y: ev.clientY, raf: 0 };
    drag.raf = requestAnimationFrame(autoScroll);
  }

  function moveCardDrag(ev) {
    drag.x = ev.clientX; drag.y = ev.clientY;
    drag.ghost.style.left = (ev.clientX - drag.offX) + "px";
    drag.ghost.style.top = (ev.clientY - drag.offY) + "px";
    placeCardPlaceholder();
  }

  function placeCardPlaceholder() {
    // Pick the list column under the pointer (by x), then the slot inside it (by y).
    var wraps = $all(".list-wrap");
    var target = null;
    for (var i = 0; i < wraps.length; i++) {
      var r = wraps[i].getBoundingClientRect();
      if (drag.x >= r.left && drag.x <= r.right) { target = wraps[i]; break; }
    }
    if (!target) return;
    var container = $(".list-cards", target);
    var cards = $all(".card", container).filter(function (c) { return !c.classList.contains("is-dragging"); });
    var before = null;
    for (var j = 0; j < cards.length; j++) {
      var cr = cards[j].getBoundingClientRect();
      if (drag.y < cr.top + cr.height / 2) { before = cards[j]; break; }
    }
    if (before) { if (drag.ph.nextSibling !== before || drag.ph.parentNode !== container) container.insertBefore(drag.ph, before); }
    else if (drag.ph.parentNode !== container || drag.ph.nextSibling) container.appendChild(drag.ph);
  }

  function autoScroll() {
    if (!drag) return;
    var canvas = $(".board-canvas");
    if (canvas) {
      var r = canvas.getBoundingClientRect(), edge = 60, speed = 14;
      if (drag.x < r.left + edge) canvas.scrollLeft -= speed;
      else if (drag.x > r.right - edge) canvas.scrollLeft += speed;
    }
    if (drag.type === "card" && drag.ph.parentNode) {
      var lc = drag.ph.parentNode, lr = lc.getBoundingClientRect();
      if (drag.y < lr.top + 30 && drag.y > lr.top - 40) lc.scrollTop -= 10;
      else if (drag.y > lr.bottom - 30 && drag.y < lr.bottom + 60) lc.scrollTop += 10;
      placeCardPlaceholder();
    } else if (drag.type === "list") {
      placeListPlaceholder();
    }
    drag.raf = requestAnimationFrame(autoScroll);
  }

  function endCardDrag(cancelled) {
    var d = drag; drag = null;
    cancelAnimationFrame(d.raf);
    d.ghost.remove();
    document.body.classList.remove("dragging");
    if (cancelled || !d.ph.parentNode) { d.ph.remove(); render(); return; }
    var cardId = d.el.dataset.cardId;
    var targetWrap = d.ph.closest(".list-wrap");
    var targetList = findList(d.board, targetWrap.dataset.listId);
    // the next visible card after the placeholder tells us where to insert
    var next = d.ph.nextElementSibling;
    while (next && (!next.classList.contains("card") || next.classList.contains("is-dragging"))) next = next.nextElementSibling;
    var nextId = next ? next.dataset.cardId : null;
    d.ph.remove();
    var found = findCard(cardId);
    if (!found || !targetList) { render(); return; }
    found.list.cards.splice(found.index, 1);
    var idx = targetList.cards.length;
    if (nextId) { for (var i = 0; i < targetList.cards.length; i++) if (targetList.cards[i].id === nextId) { idx = i; break; } }
    targetList.cards.splice(idx, 0, found.card);
    commit();
  }

  function startListDrag(e, board, list, wrap) {
    if (e.button !== 0) return;
    var sx = e.clientX, sy = e.clientY, started = false;
    function move(ev) {
      if (!started) {
        if (Math.abs(ev.clientX - sx) < DRAG_THRESHOLD && Math.abs(ev.clientY - sy) < DRAG_THRESHOLD) return;
        started = true;
        var listEl = $(".list", wrap), r = listEl.getBoundingClientRect();
        var ghost = listEl.cloneNode(true);
        ghost.classList.add("drag-ghost", "list-ghost");
        ghost.style.width = r.width + "px"; ghost.style.height = r.height + "px";
        ghost.style.left = r.left + "px"; ghost.style.top = r.top + "px";
        document.body.appendChild(ghost);
        var ph = h("div", { class: "list-placeholder", style: { height: r.height + "px" } });
        wrap.parentNode.insertBefore(ph, wrap);
        wrap.style.display = "none"; wrap.classList.add("is-dragging");
        document.body.classList.add("dragging");
        drag = { type: "list", board: board, list: list, el: wrap, ghost: ghost, ph: ph, offX: sx - r.left, offY: sy - r.top,
          x: ev.clientX, y: ev.clientY, raf: 0 };
        drag.raf = requestAnimationFrame(autoScroll);
      }
      drag.x = ev.clientX; drag.y = ev.clientY;
      drag.ghost.style.left = (ev.clientX - drag.offX) + "px";
      drag.ghost.style.top = (ev.clientY - drag.offY) + "px";
      placeListPlaceholder();
    }
    function up(ev) {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!started) return;
      var d = drag; drag = null;
      cancelAnimationFrame(d.raf); d.ghost.remove(); document.body.classList.remove("dragging");
      if (ev.type === "pointercancel") { d.ph.remove(); render(); return; }
      var next = d.ph.nextElementSibling;
      while (next && (!next.classList.contains("list-wrap") || next.classList.contains("is-dragging"))) next = next.nextElementSibling;
      var nextId = next ? next.dataset.listId : null;
      d.ph.remove();
      var lists = board.lists;
      lists.splice(lists.indexOf(list), 1);
      var idx = lists.length;
      if (nextId) for (var i = 0; i < lists.length; i++) if (lists[i].id === nextId) { idx = i; break; }
      lists.splice(idx, 0, list);
      commit();
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  function placeListPlaceholder() {
    var canvas = drag.ph.parentNode; if (!canvas) return;
    var wraps = $all(".list-wrap", canvas).filter(function (w) { return !w.classList.contains("is-dragging"); });
    var before = null;
    for (var i = 0; i < wraps.length; i++) {
      var r = wraps[i].getBoundingClientRect();
      if (drag.x < r.left + r.width / 2) { before = wraps[i]; break; }
    }
    if (!before) before = $(".add-list", canvas);
    if (drag.ph.nextSibling !== before) canvas.insertBefore(drag.ph, before);
  }

  // ------------------------------------------------------------------ card modal
  function openCard(cardId) {
    var f = findCard(cardId); if (!f) return;
    go("#/b/" + f.board.id + "/c/" + cardId);
  }
  function closeCard() {
    if (route.view === "board") go("#/b/" + route.boardId);
  }

  var descEditing = false;
  var modalCardId = null;

  function renderModal() {
    var root = $("#modal-root");
    var f = route.cardId ? findCard(route.cardId) : null;
    if (!f || f.board.id !== route.boardId) { root.innerHTML = ""; modalCardId = null; descEditing = false; return; }
    if (modalCardId !== f.card.id) { descEditing = false; addingItemTo = null; modalCardId = f.card.id; }
    var overlay = $(".modal-overlay", root);
    var scrollTop = overlay ? overlay.scrollTop : 0;
    root.innerHTML = "";
    overlay = h("div", { class: "modal-overlay" });
    overlay.addEventListener("pointerdown", function (e) { if (e.target === overlay) overlay._downOnSelf = true; });
    overlay.addEventListener("click", function (e) { if (e.target === overlay && overlay._downOnSelf) closeCard(); overlay._downOnSelf = false; });
    overlay.appendChild(buildModal(f.board, f.list, f.card));
    root.appendChild(overlay);
    overlay.scrollTop = scrollTop;
  }
  function refreshModal() { scheduleSave(); render(); }

  function buildModal(board, list, card) {
    var modal = h("div", { class: "modal" });
    if (card.archived) modal.appendChild(h("div", { class: "archived-banner" }, icon("archive"), "This card is archived."));
    if (card.cover) modal.appendChild(h("div", { class: "modal-cover", style: { background: card.cover } }));
    modal.appendChild(h("button", { class: "icon-btn modal-close", title: "Close", onclick: closeCard }, icon("close")));

    // title
    var titleTa = h("textarea", { class: "modal-title", rows: 1, maxlength: 16384 });
    titleTa.value = card.title; autosize(titleTa);
    titleTa.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); titleTa.blur(); } if (e.key === "Escape") { titleTa.value = card.title; titleTa.blur(); } });
    titleTa.addEventListener("blur", function () {
      var v = titleTa.value.replace(/\s+/g, " ").trim();
      if (v && v !== card.title) { card.title = v; refreshModal(); } else titleTa.value = card.title;
    });
    var listLink = h("a", { onclick: function (e) { movePopover(e.currentTarget, board, list, card); } }, list.title);
    modal.appendChild(h("div", { class: "modal-head" }, h("div", { class: "sec-icon", html: ICONS.card }),
      h("div", { class: "modal-title-wrap" }, titleTa, h("div", { class: "modal-sub" }, "in list ", listLink))));

    var main = h("div", { class: "modal-main" });
    var side = h("div", { class: "modal-side" });

    // labels + due
    var meta = h("div", { class: "meta-row" });
    var cardLabels = board.labels.filter(function (l) { return card.labels.indexOf(l.id) >= 0; });
    if (cardLabels.length) {
      meta.appendChild(h("div", { class: "meta-block" }, h("h5", null, "Labels"),
        h("div", { class: "meta-labels" }, cardLabels.map(function (l) {
          return h("span", { class: "card-label", style: { background: labelHex(l.color), color: isDarkLabel(l.color) ? "#fff" : "" },
            onclick: function (e) { labelsPopover(e.currentTarget, board, card); } }, l.name || "");
        }), h("button", { class: "meta-add", title: "Add label", onclick: function (e) { labelsPopover(e.currentTarget, board, card); } }, "+"))));
    }
    if (card.due) {
      var ds = dueState(card);
      var tagText = { complete: "Complete", overdue: "Overdue", soon: "Due soon" }[ds];
      meta.appendChild(h("div", { class: "meta-block" }, h("h5", null, "Due date"),
        h("div", { class: "due-box" },
          h("input", { type: "checkbox", checked: card.dueComplete, title: "Mark complete",
            onchange: function (e) { card.dueComplete = e.target.checked; refreshModal(); } }),
          h("button", { class: "due-btn", onclick: function (e) { datesPopover(e.currentTarget, card); } },
            fmtDue(card.due, true), tagText ? h("span", { class: "due-tag " + ds }, tagText) : null, "▾"))));
    }
    if (meta.childNodes.length) main.appendChild(meta);

    // description
    var descSec = h("div", { class: "section" },
      h("div", { class: "section-head" }, h("div", { class: "sec-icon", html: ICONS.desc }), h("h3", null, "Description"),
        card.desc && !descEditing ? h("button", { class: "btn", onclick: function () { descEditing = true; refreshModalOnly(); } }, "Edit") : null));
    var descBody = h("div", { class: "section-body" });
    if (descEditing) {
      var dta = h("textarea", { class: "desc-edit", placeholder: "Add a more detailed description…" });
      dta.value = card.desc;
      var saveDesc = function () { card.desc = dta.value.replace(/\s+$/, ""); descEditing = false; refreshModal(); };
      dta.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) saveDesc();
        if (e.key === "Escape") { e.stopPropagation(); descEditing = false; refreshModalOnly(); }
      });
      descBody.appendChild(dta);
      descBody.appendChild(h("div", { class: "composer-actions" },
        h("button", { class: "btn-primary", onclick: saveDesc }, "Save"),
        h("button", { class: "btn subtle", onclick: function () { descEditing = false; refreshModalOnly(); } }, "Cancel"),
        h("span", { class: "muted", style: { fontSize: "12px", color: "var(--text-faint)", marginLeft: "8px" } }, "Ctrl+Enter to save")));
      setTimeout(function () { dta.focus(); dta.setSelectionRange(dta.value.length, dta.value.length); }, 0);
    } else if (card.desc) {
      descBody.appendChild(h("div", { class: "desc-view", title: "Click to edit", onclick: function (e) {
        if (e.target.tagName === "A") return; descEditing = true; refreshModalOnly(); } }, linkify(card.desc)));
    } else {
      descBody.appendChild(h("div", { class: "desc-empty", onclick: function () { descEditing = true; refreshModalOnly(); } },
        "Add a more detailed description…"));
    }
    descSec.appendChild(descBody);
    main.appendChild(descSec);

    // checklists
    card.checklists.forEach(function (cl) { main.appendChild(buildChecklist(card, cl)); });

    // linked cards
    var linkSec = buildLinks(card);
    if (linkSec) main.appendChild(linkSec);

    // activity / comments
    var cta = h("textarea", { class: "text-input", rows: 1, placeholder: "Write a comment…" });
    autosize(cta);
    var csave = h("button", { class: "btn-primary", style: { marginTop: "8px" }, onclick: function () {
      var v = cta.value.trim(); if (!v) return;
      card.comments.unshift({ id: uid(), text: v, ts: Date.now() }); refreshModal();
    } }, "Save");
    cta.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) csave.click(); });
    var actSec = h("div", { class: "section" },
      h("div", { class: "section-head" }, h("div", { class: "sec-icon", html: ICONS.activity }), h("h3", null, "Comments")),
      h("div", { class: "section-body" },
        h("div", { class: "comment-box" }, h("div", { class: "comment-input-wrap" }, cta, csave)),
        card.comments.map(function (cm) {
          return h("div", { class: "comment" }, h("div", { class: "avatar" }, "Me"),
            h("div", { class: "comment-main" },
              h("div", { class: "comment-meta" }, fmtTime(cm.ts) + (cm.edited ? " (edited)" : "")),
              h("div", { class: "comment-text" }, cm.text),
              h("div", { class: "comment-actions" },
                h("button", { onclick: function (e) {
                  var box = e.target.closest(".comment-main"), tx = $(".comment-text", box);
                  var ta = h("textarea", { class: "text-input", rows: 2 }); ta.value = cm.text; autosize(ta);
                  tx.replaceWith(ta); ta.focus();
                  e.target.parentNode.replaceWith(h("div", { class: "composer-actions" },
                    h("button", { class: "btn-primary", onclick: function () { var v = ta.value.trim(); if (v) { cm.text = v; cm.edited = true; } refreshModal(); } }, "Save"),
                    h("button", { class: "btn subtle", onclick: refreshModalOnly }, "Cancel")));
                } }, "Edit"),
                h("button", { onclick: function () { if (confirm("Delete this comment?")) { card.comments.splice(card.comments.indexOf(cm), 1); refreshModal(); } } }, "Delete"))));
        })));
    main.appendChild(actSec);

    // sidebar
    function sbtn(name, text, fn, cls) { return h("button", { class: "side-btn" + (cls ? " " + cls : ""), onclick: fn }, icon(name), text); }
    side.appendChild(h("h4", null, "Add to card"));
    side.appendChild(sbtn("label", "Labels", function (e) { labelsPopover(e.currentTarget, board, card); }));
    side.appendChild(sbtn("check", "Tasks", function (e) {
      if (!card.checklists.length) { var cl = { id: uid(), title: "Tasks", items: [] }; card.checklists.push(cl); addingItemTo = cl.id; refreshModal(); }
      else addChecklistPopover(e.currentTarget, card);
    }));
    side.appendChild(sbtn("clock", "Dates", function (e) { datesPopover(e.currentTarget, card); }));
    side.appendChild(sbtn("cover", "Cover", function (e) { coverPopover(e.currentTarget, card); }));
    side.appendChild(sbtn("link", "Link card", function (e) { linkPopover(e.currentTarget, card); }));
    side.appendChild(h("h4", null, "Actions"));
    side.appendChild(sbtn("move", "Move", function (e) { movePopover(e.currentTarget, board, list, card); }));
    side.appendChild(sbtn("copy", "Copy", function (e) { copyPopover(e.currentTarget, board, list, card); }));
    if (!card.archived) {
      side.appendChild(sbtn("archive", "Archive", function () { card.archived = true; refreshModal(); }));
    } else {
      side.appendChild(sbtn("restore", "Send to board", function () { card.archived = false; if (list.archived) list.archived = false; refreshModal(); }));
      side.appendChild(sbtn("trash", "Delete", function () {
        if (!confirm("Delete this card permanently? There is no undo.")) return;
        var f = findCard(card.id); f.list.cards.splice(f.index, 1); purgeRefs(); scheduleSave(); closeCard();
      }, "danger"));
    }

    modal.appendChild(h("div", { class: "modal-grid" }, main, side));
    return modal;
  }
  function refreshModalOnly() { renderModal(); }

  function cardWhere(f, fromBoard) {
    return (f.board !== fromBoard ? f.board.title + " \u203A " : "") + f.list.title + (f.card.archived ? " (archived)" : "");
  }
  function buildLinks(card) {
    if (!card.links.length) return null;
    var here = findCard(card.id);
    var sec = h("div", { class: "section" },
      h("div", { class: "section-head" }, h("div", { class: "sec-icon", html: ICONS.link }), h("h3", null, "Linked cards"),
        h("button", { class: "btn", onclick: function (e) { linkPopover(e.currentTarget, card); } }, "Link card")));
    var body = h("div", { class: "section-body" });
    LINK_ORDER.forEach(function (type) {
      var group = card.links.filter(function (l) { return l.type === type; });
      if (!group.length) return;
      body.appendChild(h("div", { class: "rel-group" }, LINK_TYPES[type].label));
      group.forEach(function (l) {
        var f = findCard(l.cardId);
        if (!f) return;
        var isDone = isCardDone(f);
        body.appendChild(h("div", { class: "rel-row" + (isDone ? " done" : "") + (type === "blocked" && !isDone ? " blocking" : "") },
          h("span", { class: "rel-status" + (isDone ? " on" : ""), title: isDone ? "Done" : "Not done" }, isDone ? "\u2713" : ""),
          h("a", { class: "rel-title", onclick: function () { openCard(f.card.id); } }, f.card.title),
          h("span", { class: "rel-where" }, cardWhere(f, here.board)),
          h("button", { class: "icon-btn", title: "Remove link", onclick: function () { removeLink(card, f.card); refreshModal(); } }, icon("close"))));
      });
    });
    sec.appendChild(body);
    return sec;
  }

  // Searchable list of cards across all open boards.
  function cardPicker(opts) {
    var wrap = h("div");
    var q = h("input", { class: "text-input", placeholder: "Search cards by title\u2026" });
    var results = h("div", { class: "pick-results" });
    var here = findCard(opts.selfId);
    function draw() {
      results.innerHTML = "";
      var term = q.value.trim().toLowerCase();
      var all = allCards().filter(function (x) {
        return !x.card.archived && !x.board.archived && !x.list.archived && x.card.id !== opts.selfId &&
          (!opts.filter || opts.filter(x)) && (!term || x.card.title.toLowerCase().indexOf(term) >= 0);
      });
      // cards on the same board first
      all.sort(function (a, b) { return (a.board === (here && here.board) ? 0 : 1) - (b.board === (here && here.board) ? 0 : 1); });
      if (!all.length) { results.appendChild(h("p", { class: "muted" }, "No matching cards.")); return; }
      all.slice(0, 60).forEach(function (x) {
        results.appendChild(h("button", { class: "pick-item", onclick: function () { opts.onPick(x); } },
          h("div", { class: "pick-title" }, x.card.title),
          h("div", { class: "pick-where" }, (x.board !== (here && here.board) ? x.board.title + " \u203A " : "") + x.list.title)));
      });
    }
    q.addEventListener("input", draw);
    draw();
    wrap.appendChild(q); wrap.appendChild(results);
    setTimeout(function () { q.focus(); }, 0);
    return wrap;
  }

  function linkPopover(anchor, card) {
    var typeSel = h("select");
    ["relates", "blocks", "blocked", "duplicates", "duplicated"].forEach(function (t) {
      typeSel.appendChild(h("option", { value: t }, "This card " + LINK_TYPES[t].label.toLowerCase() + "\u2026"));
    });
    openPopover(anchor, "Link a card", h("div", null,
      h("label", { class: "field-label", style: { marginTop: "0" } }, "Link type"), typeSel,
      h("label", { class: "field-label" }, "Card"),
      cardPicker({ selfId: card.id,
        onPick: function (x) { addLink(card, x.card, typeSel.value); closePopover(); refreshModal(); } })));
  }

  function linkify(text) {
    var out = [], re = /(https?:\/\/[^\s<>"']+)/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) out.push(text.slice(last, m.index));
      out.push(h("a", { href: m[1], target: "_blank", rel: "noopener noreferrer" }, m[1]));
      last = m.index + m[1].length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }

  var hideChecked = {};
  var editingNote = null;
  function taskDueState(it) {
    if (!it.due || it.done) return "";
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(it.due); if (!m) return "";
    var end = new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59).getTime(), now = Date.now();
    if (end < now) return "overdue";
    if (end - now < 24 * 3600 * 1000) return "soon";
    return "";
  }
  function noteEditor(it) {
    var ta = h("textarea", { class: "text-input", rows: 2, placeholder: "Notes for this task" }); ta.value = it.note; autosize(ta);
    var save = function () { it.note = ta.value.trim(); editingNote = null; refreshModal(); };
    ta.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
      if (e.key === "Escape") { e.stopPropagation(); editingNote = null; refreshModalOnly(); }
    });
    setTimeout(function () { ta.focus(); }, 0);
    return h("div", { class: "task-note-edit" }, ta, h("div", { class: "composer-actions" },
      h("button", { class: "btn-primary", onclick: save }, "Save"),
      h("button", { class: "btn subtle", onclick: function () { editingNote = null; refreshModalOnly(); } }, "Cancel")));
  }
  function taskDatePopover(anchor, it) {
    var d = it.due || (function () { var t = new Date(); return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()); })();
    var inp = h("input", { type: "date", class: "text-input", value: d.slice(0, 10) });
    openPopover(anchor, "Task due date", h("div", null, inp, h("div", { class: "actions" },
      h("button", { class: "btn-primary", style: { flex: 1 }, onclick: function () { if (inp.value) { it.due = inp.value; closePopover(); refreshModal(); } } }, "Save"),
      it.due ? h("button", { class: "btn", style: { flex: 1, justifyContent: "center" }, onclick: function () { it.due = ""; closePopover(); refreshModal(); } }, "Remove") : null)));
  }
  var addingItemTo = null;
  function buildChecklist(card, cl) {
    var total = cl.items.length, done = cl.items.filter(function (i) { return i.done; }).length;
    var pct = total ? Math.round(done * 100 / total) : 0;
    var titleEl = h("h3", { style: { cursor: "pointer" }, title: "Click to rename" }, cl.title);
    titleEl.addEventListener("click", function () {
      var inp = h("input", { class: "text-input", value: cl.title, maxlength: 512 });
      var fin = function (save) { var v = inp.value.trim(); if (save && v) cl.title = v; refreshModal(); };
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") fin(true); if (e.key === "Escape") { e.stopPropagation(); fin(false); } });
      inp.addEventListener("blur", function () { fin(true); });
      titleEl.replaceWith(inp); inp.focus(); inp.select();
    });
    var sec = h("div", { class: "section" },
      h("div", { class: "section-head" }, h("div", { class: "sec-icon", html: ICONS.check }), titleEl,
        done ? h("button", { class: "btn", onclick: function () { hideChecked[cl.id] = !hideChecked[cl.id]; refreshModalOnly(); } },
          hideChecked[cl.id] ? "Show completed (" + done + ")" : "Hide completed") : null,
        h("button", { class: "btn", onclick: function () {
          if (!cl.items.length || confirm("Delete the task list \"" + cl.title + "\" and all its tasks?")) { card.checklists.splice(card.checklists.indexOf(cl), 1); refreshModal(); }
        } }, "Delete")));
    var body = h("div", { class: "section-body", style: { marginLeft: "0" } });
    body.appendChild(h("div", { class: "progress" }, h("span", { class: "progress-num" }, pct + "%"),
      h("div", { class: "progress-bar" + (pct === 100 ? " done" : "") }, h("div", { style: { width: pct + "%" } }))));
    cl.items.forEach(function (it) {
      if (hideChecked[cl.id] && it.done) return;
      var text = h("div", { class: "check-text" }, it.text);
      var row = h("div", { class: "check-item" + (it.done ? " done" : "") },
        h("input", { type: "checkbox", checked: it.done, onchange: function (e) { it.done = e.target.checked; refreshModal(); } }),
        h("div", { class: "task-main" }, text,
          it.note && editingNote !== it.id ? h("div", { class: "task-note", title: "Click to edit note", onclick: function () { editingNote = it.id; refreshModalOnly(); } }, it.note) : null,
          editingNote === it.id ? noteEditor(it) : null),
        it.due ? h("button", { class: "task-due " + (it.done ? "complete" : taskDueState(it)), title: "Change task due date",
          onclick: function (e) { taskDatePopover(e.currentTarget, it); } }, icon("clock"), fmtDue(it.due, false)) : null,
        h("div", { class: "task-tools" },
          !it.due ? h("button", { class: "icon-btn", title: "Set a due date", onclick: function (e) { taskDatePopover(e.currentTarget, it); } }, icon("clock")) : null,
          h("button", { class: "icon-btn", title: it.note ? "Edit note" : "Add a note", onclick: function () { editingNote = it.id; refreshModalOnly(); } }, icon("desc")),
          h("button", { class: "icon-btn", title: "Delete task", onclick: function () { cl.items.splice(cl.items.indexOf(it), 1); refreshModal(); } }, icon("trash"))));
      text.addEventListener("click", function () {
        var ta = h("textarea", { class: "text-input", rows: 1 }); ta.value = it.text; autosize(ta);
        var ok = false;
        var fin = function (save) { if (ok) return; ok = true; var v = ta.value.trim(); if (save && v) it.text = v; refreshModal(); };
        ta.addEventListener("keydown", function (e) {
          if (e.key === "Enter") { e.preventDefault(); fin(true); }
          if (e.key === "Escape") { e.stopPropagation(); fin(false); }
        });
        ta.addEventListener("blur", function () { fin(true); });
        text.replaceWith(h("div", { class: "check-edit" }, ta)); ta.focus();
      });
      body.appendChild(row);
    });
    if (addingItemTo === cl.id) {
      var ta = h("textarea", { class: "text-input", rows: 1, placeholder: "Add a task (paste several lines to add several)" }); autosize(ta);
      var add = function () {
        var v = ta.value.trim(); if (!v) { ta.focus(); return; }
        v.split(/\n+/).forEach(function (line) { line = line.trim(); if (line) cl.items.push({ id: uid(), text: line, done: false, due: "", note: "" }); });
        refreshModal();
      };
      ta.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); add(); }
        if (e.key === "Escape") { e.stopPropagation(); addingItemTo = null; refreshModalOnly(); }
      });
      body.appendChild(h("div", { style: { marginLeft: "40px" } }, ta, h("div", { class: "composer-actions" },
        h("button", { class: "btn-primary", onclick: add }, "Add"),
        h("button", { class: "btn subtle", onclick: function () { addingItemTo = null; refreshModalOnly(); } }, "Cancel"))));
      setTimeout(function () { ta.focus(); }, 0);
    } else {
      body.appendChild(h("button", { class: "btn", style: { marginLeft: "40px", marginTop: "4px" },
        onclick: function () { addingItemTo = cl.id; refreshModalOnly(); } }, "Add a task"));
    }
    sec.appendChild(body);
    return sec;
  }

  // ---------- card popovers
  function labelsPopover(anchor, board, card) {
    var body = h("div");
    var search = "";
    function listView() {
      body.innerHTML = "";
      var inp = h("input", { class: "text-input", placeholder: "Search labels…", value: search });
      inp.addEventListener("input", function () { search = inp.value; var p = inp.selectionStart; listView(); var n = $("input", body); n.focus(); n.setSelectionRange(p, p); });
      body.appendChild(inp);
      body.appendChild(h("label", { class: "field-label" }, "Labels"));
      board.labels.filter(function (l) { return !search || (l.name || l.color).toLowerCase().indexOf(search.toLowerCase()) >= 0; })
        .forEach(function (l) {
          var on = card ? card.labels.indexOf(l.id) >= 0 : false;
          var toggle = function () {
            if (!card) return editView(l);
            if (on) card.labels.splice(card.labels.indexOf(l.id), 1); else card.labels.push(l.id);
            refreshModal(); listView();
          };
          body.appendChild(h("div", { class: "label-option" },
            card ? h("input", { type: "checkbox", checked: on, onchange: toggle }) : null,
            h("button", { class: "label-swatch", style: { background: labelHex(l.color), color: isDarkLabel(l.color) ? "#fff" : "" }, onclick: toggle }, l.name || ""),
            h("button", { class: "icon-btn", title: "Edit label", onclick: function () { editView(l); } }, icon("pencil"))));
        });
      body.appendChild(h("button", { class: "btn", style: { width: "100%", justifyContent: "center", marginTop: "8px" }, onclick: function () { editView(null); } }, "Create a new label"));
    }
    function editView(label) {
      body.innerHTML = "";
      var color = label ? label.color : "green";
      var name = h("input", { class: "text-input", value: label ? label.name : "", maxlength: 100, placeholder: "Label name (optional)" });
      var preview = h("div", { class: "label-swatch", style: { marginBottom: "8px" } });
      var grid = h("div", { class: "color-grid" });
      function draw() {
        preview.style.background = labelHex(color); preview.style.color = isDarkLabel(color) ? "#fff" : "";
        preview.textContent = name.value;
        grid.innerHTML = "";
        LABEL_COLORS.forEach(function (c) {
          grid.appendChild(h("button", { class: c.key === color ? "sel" : "", style: { background: c.hex }, title: colorName(c.key), onclick: function () { color = c.key; draw(); } }));
        });
      }
      name.addEventListener("input", draw);
      draw();
      body.appendChild(h("div", { style: { background: "var(--surface-sunken)", padding: "24px 16px", margin: "0 -12px 8px" } }, preview));
      body.appendChild(h("label", { class: "field-label" }, "Title")); body.appendChild(name);
      body.appendChild(h("label", { class: "field-label" }, "Select a color")); body.appendChild(grid);
      body.appendChild(h("div", { class: "actions", style: { justifyContent: "space-between" } },
        h("button", { class: "btn-primary", onclick: function () {
          if (label) { label.name = name.value.trim(); label.color = color; }
          else { var nl = { id: uid(), name: name.value.trim(), color: color }; board.labels.push(nl); if (card) card.labels.push(nl.id); }
          refreshModal(); listView();
        } }, label ? "Save" : "Create"),
        label ? h("button", { class: "btn danger", onclick: function () {
          if (!confirm("Delete this label? It will be removed from all cards.")) return;
          board.labels.splice(board.labels.indexOf(label), 1);
          board.lists.forEach(function (l) { l.cards.forEach(function (c) { var i = c.labels.indexOf(label.id); if (i >= 0) c.labels.splice(i, 1); }); });
          refreshModal(); listView();
        } }, "Delete") : null));
      name.focus();
    }
    listView();
    openPopover(anchor, "Labels", body);
  }

  function datesPopover(anchor, card) {
    var d = parseDue(card.due) || (function () { var t = new Date(Date.now() + 86400000); t.setHours(17, 0, 0, 0); return t; })();
    var dateIn = h("input", { type: "date", class: "text-input", value: d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) });
    var timeIn = h("input", { type: "time", class: "text-input", value: pad(d.getHours()) + ":" + pad(d.getMinutes()) });
    openPopover(anchor, "Dates", h("div", null,
      h("label", { class: "field-label" }, "Due date"),
      h("div", { class: "row" }, dateIn, timeIn),
      h("div", { class: "actions" },
        h("button", { class: "btn-primary", style: { flex: 1 }, onclick: function () {
          if (!dateIn.value) return;
          card.due = dateIn.value + "T" + (timeIn.value || "17:00"); closePopover(); refreshModal();
        } }, "Save"),
        h("button", { class: "btn", style: { flex: 1, justifyContent: "center" }, onclick: function () {
          card.due = ""; card.dueComplete = false; closePopover(); refreshModal();
        } }, "Remove"))));
  }

  function addChecklistPopover(anchor, card) {
    var inp = h("input", { class: "text-input", value: "Tasks", maxlength: 512 });
    function add() {
      var v = inp.value.trim() || "Tasks";
      var cl = { id: uid(), title: v, items: [] };
      card.checklists.push(cl); addingItemTo = cl.id; closePopover(); refreshModal();
    }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") add(); });
    openPopover(anchor, "Add another task list", h("div", null, h("label", { class: "field-label" }, "Title"), inp,
      h("div", { class: "actions" }, h("button", { class: "btn-primary", onclick: add }, "Add"))));
    inp.focus(); inp.select();
  }

  function coverPopover(anchor, card) {
    var grid = h("div", { class: "color-grid" });
    COVER_COLORS.forEach(function (c) {
      grid.appendChild(h("button", { class: c === card.cover ? "sel" : "", style: { background: c },
        onclick: function () { card.cover = c; closePopover(); refreshModal(); } }));
    });
    openPopover(anchor, "Cover", h("div", null, h("label", { class: "field-label" }, "Colors"), grid,
      card.cover ? h("div", { class: "actions" }, h("button", { class: "btn", style: { width: "100%", justifyContent: "center" },
        onclick: function () { card.cover = ""; closePopover(); refreshModal(); } }, "Remove cover")) : null));
  }

  // shared "pick board / list / position" form for Move and Copy
  function destinationPicker(board, list, card) {
    var boardSel = h("select"), listSel = h("select"), posSel = h("select");
    var openBoards = state.boards.filter(function (b) { return !b.archived; });
    openBoards.forEach(function (b) { boardSel.appendChild(h("option", { value: b.id, selected: b === board }, b.title + (b === board ? " (current)" : ""))); });
    function fillLists() {
      var b = findBoard(boardSel.value); listSel.innerHTML = "";
      b.lists.filter(function (l) { return !l.archived; }).forEach(function (l) {
        listSel.appendChild(h("option", { value: l.id, selected: l === list }, l.title + (l === list ? " (current)" : "")));
      });
      fillPos();
    }
    function fillPos() {
      posSel.innerHTML = "";
      var b = findBoard(boardSel.value), l = b && findList(b, listSel.value);
      if (!l) return;
      var cards = l.cards.filter(function (c) { return !c.archived && c !== card; });
      var cur = l === list ? cards.length : -1;
      if (l === list) { var vis = l.cards.filter(function (c) { return !c.archived; }); cur = vis.indexOf(card); }
      for (var i = 0; i <= cards.length; i++) {
        posSel.appendChild(h("option", { value: i, selected: cur >= 0 ? i === cur : i === cards.length }, (i + 1) + (i === cur ? " (current)" : "")));
      }
    }
    boardSel.addEventListener("change", fillLists);
    listSel.addEventListener("change", fillPos);
    fillLists();
    return {
      el: h("div", null, h("label", { class: "field-label" }, "Board"), boardSel,
        h("div", { class: "row" },
          h("div", { style: { flex: 2 } }, h("label", { class: "field-label" }, "List"), listSel),
          h("div", { style: { flex: 1 } }, h("label", { class: "field-label" }, "Position"), posSel))),
      value: function () {
        var b = findBoard(boardSel.value);
        return { board: b, list: findList(b, listSel.value), pos: +posSel.value };
      }
    };
  }
  function insertAtVisible(list, card, pos) {
    // pos counts only visible (non-archived) cards
    var vis = 0;
    for (var i = 0; i < list.cards.length; i++) {
      if (list.cards[i].archived) continue;
      if (vis === pos) { list.cards.splice(i, 0, card); return; }
      vis++;
    }
    list.cards.push(card);
  }
  function remapLabels(card, fromBoard, toBoard) {
    if (fromBoard === toBoard) return;
    card.labels = card.labels.map(function (id) {
      var src = fromBoard.labels.filter(function (l) { return l.id === id; })[0]; if (!src) return null;
      var match = toBoard.labels.filter(function (l) { return l.color === src.color && l.name === src.name; })[0];
      if (!match) { match = { id: uid(), color: src.color, name: src.name }; toBoard.labels.push(match); }
      return match.id;
    }).filter(Boolean);
  }
  function movePopover(anchor, board, list, card) {
    var pick = destinationPicker(board, list, card);
    openPopover(anchor, "Move card", h("div", null, pick.el, h("div", { class: "actions" },
      h("button", { class: "btn-primary", onclick: function () {
        var dst = pick.value(); if (!dst.list) return;
        var f = findCard(card.id); f.list.cards.splice(f.index, 1);
        remapLabels(card, board, dst.board);
        insertAtVisible(dst.list, card, dst.pos);
        closePopover(); scheduleSave();
        if (dst.board !== board) go("#/b/" + dst.board.id + "/c/" + card.id); else render();
      } }, "Move"))));
  }
  function copyPopover(anchor, board, list, card) {
    var title = h("textarea", { class: "text-input", rows: 2 }); title.value = card.title;
    var keepCl = h("input", { type: "checkbox", checked: true });
    var keepLb = h("input", { type: "checkbox", checked: true });
    var pick = destinationPicker(board, list, null);
    openPopover(anchor, "Copy card", h("div", null,
      h("label", { class: "field-label" }, "Title"), title,
      h("label", { class: "field-label" }, "Keep…"),
      card.checklists.length ? h("label", { class: "row" }, keepCl, "Tasks") : null,
      card.labels.length ? h("label", { class: "row" }, keepLb, "Labels") : null,
      h("label", { class: "field-label" }, "Copy to…"), pick.el,
      h("div", { class: "actions" }, h("button", { class: "btn-primary", onclick: function () {
        var dst = pick.value(); if (!dst.list) return;
        var c = JSON.parse(JSON.stringify(card));
        c.id = uid(); c.title = title.value.trim() || card.title; c.created = Date.now(); c.comments = []; c.archived = false; c.links = [];
        if (!keepCl.checked) c.checklists = []; else c.checklists.forEach(function (cl) { cl.id = uid(); cl.items.forEach(function (i) { i.id = uid(); }); });
        if (!keepLb.checked) c.labels = []; else remapLabels(c, board, dst.board);
        insertAtVisible(dst.list, c, dst.pos);
        closePopover(); commit(); toast("Card copied to “" + dst.list.title + "”.");
      } }, "Create card"))));
  }


  // ---------- board backgrounds (colour, gradient or picture)
  function bgCss(b) {
    if (b.bgImage) return 'url("' + b.bgImage.replace(/"/g, "%22") + '") center / cover no-repeat ' + (/^#/.test(b.bg) ? b.bg : "#3d4a48");
    return b.bg;
  }
  // Shrinks a picture to at most 1920px wide and returns it as a JPEG data URL, so it can live inside the saved data.
  function loadPicture(file, done) {
    if (!file || !/^image\//.test(file.type)) { alert("Please choose a picture file (JPG, PNG, GIF, WebP or BMP)."); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 1920 / img.width, 1200 / img.height);
        var w = Math.max(1, Math.round(img.width * scale)), hgt = Math.max(1, Math.round(img.height * scale));
        var cv = document.createElement("canvas"); cv.width = w; cv.height = hgt;
        var ctx = cv.getContext("2d");
        ctx.drawImage(img, 0, 0, w, hgt);
        // Average colour of the picture, used behind it while it loads.
        var px = document.createElement("canvas"); px.width = px.height = 1;
        var pctx = px.getContext("2d"); pctx.drawImage(cv, 0, 0, 1, 1);
        var d = pctx.getImageData(0, 0, 1, 1).data;
        var avg = "#" + [d[0], d[1], d[2]].map(function (n) { return (n < 16 ? "0" : "") + n.toString(16); }).join("");
        done(cv.toDataURL("image/jpeg", 0.82), avg);
      };
      img.onerror = function () { alert("That picture could not be opened. Try a JPG or PNG file."); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function usedPictures() {
    var seen = {}, out = [];
    state.boards.forEach(function (b) { if (b.bgImage && !seen[b.bgImage]) { seen[b.bgImage] = 1; out.push({ img: b.bgImage, bg: b.bg }); } });
    return out;
  }
  // cur = { bg, bgImage }; onPick(bg, bgImage) is called with the new choice.
  function bgPicker(cur, onPick) {
    var wrap = h("div");
    function draw() {
      wrap.innerHTML = "";
      var pics = usedPictures();
      wrap.appendChild(h("div", { class: "bg-section" }, "Pictures"));
      if (pics.length) {
        wrap.appendChild(h("div", { class: "bg-grid" }, pics.map(function (p) {
          return h("button", { class: "pic" + (cur.bgImage === p.img ? " sel" : ""), title: "Picture",
            style: { background: 'url("' + p.img + '")' }, onclick: function () { cur.bgImage = p.img; cur.bg = p.bg; onPick(cur.bg, cur.bgImage); draw(); } });
        })));
      }
      var file = h("input", { type: "file", accept: "image/*", style: { display: "none" } });
      file.addEventListener("change", function () {
        loadPicture(file.files[0], function (url, avg) { cur.bgImage = url; cur.bg = avg; onPick(cur.bg, cur.bgImage); draw(); });
      });
      wrap.appendChild(file);
      wrap.appendChild(h("button", { class: "btn bg-upload", onclick: function () { file.click(); } }, "Upload a picture…"));
      wrap.appendChild(h("div", { class: "bg-note" }, "Pictures from your computer are saved with your boards."));
      wrap.appendChild(h("div", { class: "bg-section" }, "Colors"));
      wrap.appendChild(h("div", { class: "bg-grid" }, BACKGROUNDS.map(function (c) {
        return h("button", { class: !cur.bgImage && c === cur.bg ? "sel" : "", style: { background: c }, title: "Background",
          onclick: function () { cur.bg = c; cur.bgImage = ""; onPick(cur.bg, cur.bgImage); draw(); } });
      })));
    }
    draw();
    return wrap;
  }

  // ---------- light / dark theme
  var THEME_KEY = "inbrowser-kanban-theme";
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function isDark() { return document.documentElement.classList.contains("dark"); }
  function applyTheme(dark) {
    document.documentElement.classList.toggle("dark", dark);
    var btn = $("#theme-btn");
    if (btn) { btn.innerHTML = dark ? ICON_SUN : ICON_MOON; btn.title = dark ? "Switch to light mode" : "Switch to dark mode"; }
  }

  // ------------------------------------------------------------------ startup
  (function () {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    var dark = saved ? saved === "dark" : !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    applyTheme(dark);
    $("#theme-btn").addEventListener("click", function () {
      var d = !isDark(); applyTheme(d);
      try { localStorage.setItem(THEME_KEY, d ? "dark" : "light"); } catch (e) {}
    });
  })();
  $("#home-btn").addEventListener("click", function () { go("#/"); });

  function start(data) {
    state = normalize(data);
    parseHash();
    render();
  }
  if (PREVIEW) { start(null); setStatus("Preview \u2013 changes are not saved"); return; }
  fetch("/api/data", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (res) {
      var fresh = !res.data;
      start(res.data);
      if (fresh) scheduleSave();
      setStatus("All changes saved");
    })
    .catch(function () {
      // Opened as a plain file (no Python server): keep data in this browser only.
      useLocal = true;
      var d = null;
      try { d = JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch (e) {}
      start(d);
      setStatus("Saved in this browser only (server not running)");
    });
})();
