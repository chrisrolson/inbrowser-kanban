/* Cairn (Cairn Stack boards + Cairn Log docs) - plain JavaScript, no libraries. */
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
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 19h14"/></svg>',
    board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 7v8M12 7v5M16 7v10"/></svg>'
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
  var APP_NAME = "Cairn";
  var STACK_NAME = "Cairn Stack";  // the boards
  var LOG_NAME = "Cairn Log";      // the docs
  var CAMP_NAME = "Cairn Camp";    // My Work: everything due or assigned to me
  var TRAIL_NAME = "Cairn Trail";  // calendar and timeline
  var CACHE_NAME = "Cairn Cache";  // backup and restore
  var PACK_NAME = "Cairn Pack";    // tables: inventories, contacts, lists (pack.js)
  var TRAILHEAD_NAME = "Cairn Trailhead";  // request form that turns into cards (trailhead.js)
  var RANGER_NAME = "Cairn Ranger";  // board rules that tidy up on their own
  var PREVIEW = !!(window.CAIRN_PREVIEW || window.KANBAN_PREVIEW);
  // Settings saved under the old "inbrowser-kanban-*" names carry over to the new "cairn-*" names.
  try {
    ["data", "data-unsaved", "tree", "editor", "theme"].forEach(function (k) {
      var oldVal = localStorage.getItem("inbrowser-kanban-" + k);
      if (oldVal !== null && localStorage.getItem("cairn-" + k) === null) localStorage.setItem("cairn-" + k, oldVal);
    });
  } catch (e) {}
  var useLocal = PREVIEW;  // true when the page was opened without the Python server
  var LS_KEY = "cairn-data";

  function defaultLabels() {
    return [
      { id: uid(), color: "green", name: "" }, { id: uid(), color: "yellow", name: "" },
      { id: uid(), color: "orange", name: "" }, { id: uid(), color: "red", name: "" },
      { id: uid(), color: "purple", name: "" }, { id: uid(), color: "blue", name: "" }
    ];
  }
  function newCard(title) {
    return { id: uid(), title: title, desc: "", labels: [], due: "", dueComplete: false, checklists: [],
      comments: [], cover: "", archived: false, created: Date.now(), links: [], start: "", mine: false };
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
    var c5 = newCard("Everything saves automatically to cairn_data.json"); c5.cover = "#6cc788";
    c1.links = [{ cardId: c4.id, type: "relates" }]; c4.links = [{ cardId: c1.id, type: "relates" }];
    todo.cards = [c1, c2, c3]; doing.cards = [c4]; done.cards = [c5];
    var docs = starterDocs(c1, b.id);
    return { version: 1, boards: [b], spaces: docs.spaces, pages: docs.pages, files: {} };
  }
  function normalize(data) {
    if (!data || !Array.isArray(data.boards)) return sampleData();
    data.version = data.version || 1;
    data.boards.forEach(function (b) {
      b.id = b.id || uid(); b.title = b.title || "Untitled board"; b.template = !!b.template; b.bg = migrateColor(b.bg || BACKGROUNDS[0], OLD_BACKGROUNDS, BACKGROUNDS); b.bgImage = b.bgImage || "";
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
          c.start = /^\d{4}-\d{2}-\d{2}$/.test(c.start || "") ? c.start : ""; c.mine = !!c.mine;
        });
      });
    });
    // Docs (added in a later version): data saved before then gets the starter space.
    if (!Array.isArray(data.spaces)) {
      var starter = starterDocs(null, null);
      data.spaces = starter.spaces; data.pages = (Array.isArray(data.pages) ? data.pages : []).concat(starter.pages);
    }
    data.pages = Array.isArray(data.pages) ? data.pages : [];
    // Outlook calendars imported into Cairn Trail (.ics files): read-only events shown beside due dates.
    data.calendars = (Array.isArray(data.calendars) ? data.calendars : []).filter(function (c) { return c && Array.isArray(c.events); });
    data.calendars.forEach(function (c) {
      c.id = c.id || uid(); c.name = c.name || "Calendar"; c.color = c.color || "#3d7fc4";
      c.tz = c.tz && typeof c.tz === "object" ? c.tz : {}; c.importedAt = c.importedAt || Date.now();
    });
    data.tables = Array.isArray(data.tables) ? data.tables : [];  // Cairn Pack tables (pack.js)
    data.events = (Array.isArray(data.events) ? data.events : []).filter(function (e) { return e && /^\d{4}-\d{2}-\d{2}$/.test(e.date || ""); });  // Trail events not tied to a card (planner.js)
    data.files = data.files && typeof data.files === "object" && !Array.isArray(data.files) ? data.files : {};
    data.spaces.forEach(function (s) {
      s.id = s.id || uid(); s.name = s.name || "Untitled space"; s.color = s.color || SPACE_COLORS[0];
      s.desc = s.desc || ""; s.archived = !!s.archived; s.created = s.created || Date.now();
    });
    data.pages.forEach(function (p) {
      p.id = p.id || uid(); p.title = p.title || "Untitled page"; p.body = typeof p.body === "string" ? p.body : "";
      p.parentId = p.parentId || null; p.cardIds = Array.isArray(p.cardIds) ? p.cardIds : [];
      p.history = Array.isArray(p.history) ? p.history : []; p.deleted = p.deleted || 0; p.template = !!p.template;
      p.created = p.created || Date.now(); p.updated = p.updated || p.created;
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
    state.pages.forEach(function (p) { p.cardIds = p.cardIds.filter(function (id) { return ids[id]; }); });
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
    return map;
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
    runRules();
    scheduleSave();
    render(opts);
  }

  // ------------------------------------------------------------------ routing
  var route = { view: "home", boardId: null, cardId: null };
  function parseHash() {
    var hs = getHash(), m;
    if ((m = /^#\/docs\/p\/([^\/?]+)(?:\/(edit|history))?/.exec(hs)) && findPage(m[1])) route = { view: "page", pageId: m[1], mode: m[2] || "" };
    else if ((m = /^#\/docs\/s\/([^\/?]+)(\/trash)?/.exec(hs)) && findSpace(m[1])) route = { view: m[2] ? "trash" : "space", spaceId: m[1] };
    else if ((m = /^#\/docs\/search(?:\/(.*))?$/.exec(hs))) { var q = ""; try { q = decodeURIComponent(m[1] || ""); } catch (e) { q = m[1] || ""; } route = { view: "search", q: q }; }
    else if (/^#\/docs/.test(hs)) route = { view: "docs" };
    else if ((m = /^#\/tables(?:\/([^\/]+))?/.exec(hs))) route = { view: "tables", tableId: m[1] || "" };
    else if ((m = /^#\/(mywork|calendar|timeline|backup)(?:\/((?:day\/|week\/)?\d{4}-\d{2}(?:-\d{2})?))?(?:\/c\/([^\/]+))?/.exec(hs))) route = { view: m[1], date: m[2] || "", cardId: m[3] && findCard(m[3]) ? m[3] : null };
    else if ((m = /^#\/b\/([^\/]+)(?:\/c\/([^\/]+))?/.exec(hs)) && findBoard(m[1])) { route = { view: "board", boardId: m[1], cardId: m[2] || null }; }
    else route = { view: "home", boardId: null, cardId: null };
    if (!(route.view === "page" && route.mode === "edit")) editSession = null;
  }
  // In the preview build (window.CAIRN_PREVIEW) the route is kept in memory instead of the address bar.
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

  var lastRouteKey = "";
  function render() {
    var app = $("#app");
    var routeKey = JSON.stringify(route);
    var board = route.view === "board" ? findBoard(route.boardId) : null;
    var docs = isDocsRoute(), extra = isExtraRoute();
    document.title = board ? board.title + " | " + STACK_NAME : docs ? docsTitle() : extra ? EXTRA_TITLES[route.view] : "Boards | " + STACK_NAME;
    $("#nav-boards").classList.toggle("active", !docs && !extra);
    $("#nav-docs").classList.toggle("active", docs);
    $("#nav-mywork").classList.toggle("active", route.view === "mywork");
    $("#nav-calendar").classList.toggle("active", route.view === "calendar" || route.view === "timeline");
    $("#nav-pack").classList.toggle("active", route.view === "tables");
    $("#backup-btn").classList.toggle("active", route.view === "backup");
    if (extra) {
      document.body.classList.remove("on-board", "on-docs");
      document.body.style.background = "";
      var sameExtra = routeKey === lastRouteKey || (lastRouteKey && JSON.parse(lastRouteKey).view === route.view);
      var scroller = $(".extra-scroll"), keepY = sameExtra && scroller ? scroller.scrollTop : 0;
      app.innerHTML = "";
      app.appendChild(renderExtra());
      lastRouteKey = routeKey;
      if ($(".extra-scroll")) $(".extra-scroll").scrollTop = keepY;
      renderModal();
      return;
    }
    document.body.classList.toggle("on-docs", docs);
    if (docs) {
      document.body.classList.remove("on-board");
      document.body.style.background = "";
      var same = routeKey === lastRouteKey;
      var mainEl = $(".docs-main"), treeEl = $(".docs-side");
      var keepMain = same && mainEl ? mainEl.scrollTop : 0, keepTree = treeEl ? treeEl.scrollTop : 0;
      app.innerHTML = "";
      app.appendChild(renderDocs());
      lastRouteKey = routeKey;
      if ($(".docs-main")) $(".docs-main").scrollTop = keepMain;
      if ($(".docs-side")) $(".docs-side").scrollTop = keepTree;
      renderModal();
      return;
    }
    lastRouteKey = routeKey;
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
    var boards = state.boards.filter(function (b) { return !b.archived && !b.template; });
    var templates = state.boards.filter(function (b) { return !b.archived && b.template; });
    var starred = boards.filter(function (b) { return b.starred; });
    function tile(b) {
      return h("button", { class: "board-tile", style: { background: bgCss(b) }, onclick: function () { go("#/b/" + b.id); } },
        h("span", null, b.title), b.template ? h("span", { class: "tile-tag" }, "Template") : null,
        h("span", { class: "tile-star" + (b.starred ? " on" : ""), title: b.starred ? "Unstar" : "Star",
          onclick: function (e) { e.stopPropagation(); b.starred = !b.starred; commit(); } }, b.starred ? "★" : "☆"));
    }
    var newTile = h("button", { class: "board-tile new", onclick: function (e) { createBoardPopover(e.currentTarget); } }, "Create new board");
    var closed = state.boards.filter(function (b) { return b.archived; });
    return h("div", { class: "home" }, h("div", { class: "home-inner" },
      starred.length ? [h("h2", null, "★ Starred boards"), h("div", { class: "board-grid" }, starred.map(tile))] : null,
      h("h2", null, "Your boards"),
      h("div", { class: "board-grid" }, boards.map(tile), newTile),
      templates.length ? [h("h2", null, "Board templates"), h("div", { class: "board-grid" }, templates.map(tile))] : null,
      closed.length ? h("div", { style: { marginTop: "24px" } },
        h("button", { class: "btn", onclick: function (e) { closedBoardsPopover(e.currentTarget); } },
          "View closed boards (" + closed.length + ")")) : null
    ));
  }
  function createBoardPopover(anchor, templateId) {
    var pick = { bg: BACKGROUNDS[0], bgImage: "" };
    var input = h("input", { class: "text-input", placeholder: "Board title", maxlength: 200 });
    var create = h("button", { class: "btn-primary", disabled: true, onclick: submit }, "Create");
    var grid = bgPicker(pick, function () { pick.touched = true; });
    var tpls = state.boards.filter(function (b) { return b.template && !b.archived; });
    var from = tpls.length ? h("select", null, h("option", { value: "" }, "Blank board (To Do, Doing, Done)"),
      tpls.map(function (t) { return h("option", { value: t.id, selected: t.id === templateId }, t.title); })) : null;
    input.addEventListener("input", function () { create.disabled = !input.value.trim(); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
    function submit() {
      var t = input.value.trim(); if (!t) return;
      var tpl = from && findBoard(from.value), b = tpl ? boardFromTemplate(tpl, t) : newBoard(t, pick.bg);
      if (!tpl || pick.touched) { b.bg = pick.bg; b.bgImage = pick.bgImage; }
      state.boards.push(b); closePopover(); scheduleSave(); go("#/b/" + b.id);
    }
    openPopover(anchor, "Create board", h("div", null,
      from ? [h("label", { class: "field-label", style: { marginTop: 0 } }, "Start from"), from] : null,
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

  var docCounts = {};
  function renderBoard(board) {
    docCounts = pageCountsByCard();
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
      titleBtn, board.template ? h("span", { class: "tpl-badge", title: "Template boards are kept apart from your boards and stay out of Camp and Trail" }, "Template") : null,
      h("button", { class: "hbtn icon star" + (board.starred ? " on" : ""), title: board.starred ? "Unstar board" : "Star board",
        onclick: function () { board.starred = !board.starred; commit(); } }, board.starred ? "★" : "☆"),
      h("div", { class: "header-spacer" }),
      filter,
      board.template ? h("button", { class: "hbtn", onclick: function (e) { createBoardPopover(e.currentTarget, board.id); } }, icon("plus"), "Use template") : null,
      board.rules ? h("button", { class: "hbtn", title: RANGER_NAME + ": this board has rules", onclick: function (e) { rulesPopover(e.currentTarget, board); } }, icon("clock"), "Rules") : null,
      h("button", { class: "hbtn", title: "Open " + LOG_NAME + " (notes and docs)", onclick: function () { go("#/docs"); } }, icon("doc"), "Log"),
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
    if (c.due) badges.appendChild(h("span", { class: "badge" + (ds ? " due-" + ds : ""), title: c.start ? "Start and due dates" : "Due date" },
      icon(ds === "complete" ? "check" : "clock"), (c.start && c.start !== c.due.slice(0, 10) ? fmtDue(c.start, false) + " \u2013 " : "") + fmtDue(c.due, false)));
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

    if (docCounts[c.id]) badges.appendChild(h("span", { class: "badge", title: "Log pages about this card" }, icon("doc"), String(docCounts[c.id])));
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

    if (c.mine) badges.appendChild(h("span", { class: "me-chip", title: "Assigned to me" }, "Me"));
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
        h("button", { class: "menu-item", onclick: function () { closePopover(); rulesPopover(anchor, board); } }, "Rules (" + RANGER_NAME + ")\u2026"),
        h("button", { class: "menu-item", onclick: function () { closePopover(); loadTool("trailhead", function (t) { t(anchor, board); }); } }, "Request form (" + TRAILHEAD_NAME + ")\u2026"),
        h("hr"),
        board.template ? [
          h("button", { class: "menu-item", onclick: function () { closePopover(); createBoardPopover(anchor, board.id); } }, "Use this template\u2026"),
          h("button", { class: "menu-item", onclick: function () { board.template = false; closePopover(); commit(); toast("This is now a regular board."); } }, "Turn into a regular board")
        ] : h("button", { class: "menu-item", onclick: function () { saveAsTemplate(board); } }, "Save as template"),
        h("button", { class: "menu-item", onclick: function () { exportJson(board.title, { version: 1, boards: [board] }); } },
          board.template ? "Share this template (file)" : "Export this board (JSON)"),
        h("button", { class: "menu-item", onclick: function () { closePopover(); go("#/backup"); } }, CACHE_NAME + ": backup and restore\u2026"),
        h("button", { class: "menu-item", onclick: function () { importJson(); } }, "Import boards or templates from JSON…"),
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
        try { mergeData(JSON.parse(r.result)); }
        catch (e) { alert("That file is not a valid " + APP_NAME + " export."); }
      };
      r.readAsText(f);
    });
    inp.click();
  }
  // Adds the boards (and docs, if any) from an export or backup next to what is already here.
  function mergeData(raw) {
    var hadDocs = Array.isArray(raw.spaces);
    var data = normalize(raw);
    var n = 0;
    var map = reidCards(data.boards, true);
    data.boards.forEach(function (b) {
      if (findBoard(b.id)) b.id = uid();  // never overwrite an existing board
      state.boards.push(b); n++;
    });
    var np = 0;
    if (hadDocs) {
      var sMap = {}, pMap = {};
      data.spaces.forEach(function (s) { sMap[s.id] = uid(); });
      data.pages.forEach(function (p) { pMap[p.id] = uid(); });
      data.spaces.forEach(function (s) { s.id = sMap[s.id]; state.spaces.push(s); });
      data.pages.forEach(function (p) {
        if (!sMap[p.spaceId]) return;
        p.id = pMap[p.id]; p.spaceId = sMap[p.spaceId]; p.parentId = p.parentId ? pMap[p.parentId] || null : null;
        p.cardIds = p.cardIds.map(function (id) { return map[id]; }).filter(Boolean);
        p.body = p.body.replace(/(#\/b\/)([^\/\s)]+)(\/c\/)([A-Za-z0-9]+)/g, function (a, x, bid, y, cid) {
          if (!map[cid]) return a;
          var f = null; data.boards.forEach(function (b) { b.lists.forEach(function (l) { l.cards.forEach(function (c) { if (c.id === map[cid]) f = b; }); }); });
          return f ? x + f.id + y + map[cid] : a;
        });
        state.pages.push(p); np++;
      });
      Object.keys(data.files).forEach(function (k) { state.files[k] = data.files[k]; });
    }
    data.calendars.forEach(function (c) {
      if (state.calendars.some(function (x) { return x.id === c.id; })) c.id = uid();
      state.calendars.push(c);
    });
    data.tables.forEach(function (t) { t.id = uid(); state.tables.push(t); });
    data.events.forEach(function (e) { e.id = uid(); state.events.push(e); });
    closePopover(); commit(); toast(n + " board(s)" + (hadDocs ? " and " + np + " page(s)" : "") + " imported.");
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
    if (opts && opts.wide) pop.classList.add("wide");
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
    // From Cairn Camp or Cairn Trail the card opens on top of that page, so closing it goes back there.
    if (isExtraRoute() && route.view !== "backup") go(extraHash(route.view, route.date) + "/c/" + cardId);
    else go("#/b/" + f.board.id + "/c/" + cardId);
  }
  function closeCard() {
    if (route.view === "board") go("#/b/" + route.boardId);
    else if (isExtraRoute()) go(extraHash(route.view, route.date));
  }

  var descEditing = false;
  var modalCardId = null;

  function renderModal() {
    var root = $("#modal-root");
    var f = route.cardId ? findCard(route.cardId) : null;
    if (!f || (route.view === "board" ? f.board.id !== route.boardId : !isExtraRoute())) { root.innerHTML = ""; modalCardId = null; descEditing = false; return; }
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
  function refreshModal() { runRules(); scheduleSave(); render(); }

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
      h("div", { class: "modal-title-wrap" }, titleTa, h("div", { class: "modal-sub" }, "in list ", listLink,
        route.view !== "board" ? [" on board ", h("a", { onclick: function () { go("#/b/" + board.id + "/c/" + card.id); } }, board.title)] : null))));

    var main = h("div", { class: "modal-main" });
    var side = h("div", { class: "modal-side" });

    // labels + due
    var meta = h("div", { class: "meta-row" });
    var cardLabels = board.labels.filter(function (l) { return card.labels.indexOf(l.id) >= 0; });
    if (card.mine) {
      meta.appendChild(h("div", { class: "meta-block" }, h("h5", null, "Assigned"),
        h("div", { class: "meta-labels" }, h("span", { class: "me-chip big", title: "Assigned to me. It shows in " + CAMP_NAME + "." }, "Me"))));
    }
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
      meta.appendChild(h("div", { class: "meta-block" }, h("h5", null, card.start ? "Dates" : "Due date"),
        h("div", { class: "due-box" },
          h("input", { type: "checkbox", checked: card.dueComplete, title: "Mark complete",
            onchange: function (e) { card.dueComplete = e.target.checked; refreshModal(); } }),
          h("button", { class: "due-btn", onclick: function (e) { datesPopover(e.currentTarget, card); } },
            (card.start && card.start !== card.due.slice(0, 10) ? fmtDue(card.start, false) + " \u2013 " : "") + fmtDue(card.due, true), tagText ? h("span", { class: "due-tag " + ds }, tagText) : null, "▾"))));
    }
    if (meta.childNodes.length) main.appendChild(meta);

    // description
    var descSec = h("div", { class: "section" },
      h("div", { class: "section-head" }, h("div", { class: "sec-icon", html: ICONS.desc }), h("h3", null, "Description"),
        card.desc && !descEditing ? h("button", { class: "btn", onclick: function () { descEditing = true; refreshModalOnly(); } }, "Edit") : null));
    var descBody = h("div", { class: "section-body" });
    if (descEditing) {
      var dta = h("textarea", { class: "desc-edit", placeholder: "Add a more detailed description… (Markdown works: **bold**, - lists, [[Page title]])" });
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
        if (e.target.closest("a, input")) return; descEditing = true; refreshModalOnly(); } },
        mdView(card.desc, null, function (idx, checked) { card.desc = MD.toggleTask(card.desc, idx, checked); refreshModal(); })));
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

    // docs pages about this card
    var docSec = buildCardDocs(card);
    if (docSec) main.appendChild(docSec);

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
    side.appendChild(sbtn("person", card.mine ? "Unassign me" : "Assign to me", function () { card.mine = !card.mine; refreshModal(); }));
    side.appendChild(sbtn("label", "Labels", function (e) { labelsPopover(e.currentTarget, board, card); }));
    side.appendChild(sbtn("check", "Tasks", function (e) {
      if (!card.checklists.length) { var cl = { id: uid(), title: "Tasks", items: [] }; card.checklists.push(cl); addingItemTo = cl.id; refreshModal(); }
      else addChecklistPopover(e.currentTarget, card);
    }));
    side.appendChild(sbtn("clock", "Dates", function (e) { datesPopover(e.currentTarget, card); }));
    side.appendChild(sbtn("cover", "Cover", function (e) { coverPopover(e.currentTarget, card); }));
    side.appendChild(sbtn("link", "Link card", function (e) { linkPopover(e.currentTarget, card); }));
    side.appendChild(sbtn("doc", "Log page", function (e) { cardDocsPopover(e.currentTarget, card); }));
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
    var hasStart = h("input", { type: "checkbox", checked: !!card.start });
    var startIn = h("input", { type: "date", class: "text-input", value: card.start || ymd(new Date()), disabled: !card.start });
    hasStart.addEventListener("change", function () { startIn.disabled = !hasStart.checked; });
    var err = h("div", { class: "muted", style: { color: "var(--danger-text)" } });
    openPopover(anchor, "Dates", h("div", null,
      h("label", { class: "field-label" }, "Due date"),
      h("div", { class: "row" }, dateIn, timeIn),
      h("label", { class: "field-label row", style: { gap: "6px" } }, hasStart, "Start date (shows as a bar on the timeline)"),
      startIn, err,
      h("div", { class: "actions" },
        h("button", { class: "btn-primary", style: { flex: 1 }, onclick: function () {
          if (!dateIn.value) return;
          if (hasStart.checked && startIn.value && startIn.value > dateIn.value) { err.textContent = "The start date is after the due date."; return; }
          card.due = dateIn.value + "T" + (timeIn.value || "17:00");
          card.start = hasStart.checked && startIn.value ? startIn.value : "";
          closePopover(); refreshModal();
        } }, "Save"),
        h("button", { class: "btn", style: { flex: 1, justifyContent: "center" }, onclick: function () {
          card.due = ""; card.dueComplete = false; card.start = ""; closePopover(); refreshModal();
        } }, "Remove"))));
  }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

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

  // ================================================================== DOCS (spaces and pages)
  var MD = window.CairnMarkdown;
  var SPACE_COLORS = ["#0e7c74", "#3d5a80", "#b5651d", "#2e7d4f", "#a23b3b", "#6b4f9e", "#c0567f", "#2f8fae", "#5f6b69"];
  var MAX_HISTORY = 50;
  var TREE_KEY = "cairn-tree";

  function findSpace(id) { return (state.spaces || []).filter(function (s) { return s.id === id; })[0] || null; }
  function findPage(id) { return (state.pages || []).filter(function (p) { return p.id === id; })[0] || null; }
  function openSpaces() { return state.spaces.filter(function (s) { return !s.archived; }); }
  function livePages(spaceId) { return state.pages.filter(function (p) { return !p.deleted && (!spaceId || p.spaceId === spaceId); }); }
  function childPages(spaceId, parentId) {
    return state.pages.filter(function (p) { return !p.deleted && p.spaceId === spaceId && (p.parentId || null) === (parentId || null); });
  }
  function ancestors(p) {
    var out = [], seen = {}, cur = p.parentId ? findPage(p.parentId) : null;
    while (cur && !seen[cur.id]) { seen[cur.id] = 1; out.unshift(cur); cur = cur.parentId ? findPage(cur.parentId) : null; }
    return out;
  }
  function descendants(p, includeDeleted) {
    var out = [], stack = [p.id], seen = {};
    while (stack.length) {
      var id = stack.pop(); if (seen[id]) continue; seen[id] = 1;
      state.pages.forEach(function (c) { if (c.parentId === id && (includeDeleted || !c.deleted)) { out.push(c); stack.push(c.id); } });
    }
    return out;
  }
  function pageByTitle(title, spaceId) {
    var t = title.trim().toLowerCase();
    var hits = livePages().filter(function (p) { return p.title.trim().toLowerCase() === t; });
    return hits.filter(function (p) { return p.spaceId === spaceId; })[0] || hits[0] || null;
  }
  function newPage(spaceId, parentId, title, body) {
    var now = Date.now();
    var p = { id: uid(), spaceId: spaceId, parentId: parentId || null, title: title || "Untitled page", body: body || "",
      created: now, updated: now, cardIds: [], history: [], deleted: 0 };
    state.pages.push(p);
    return p;
  }
  function newSpace(name, color) {
    var s = { id: uid(), name: name, color: color || SPACE_COLORS[0], desc: "", created: Date.now(), archived: false };
    state.spaces.push(s);
    return s;
  }
  function timeAgo(ts) {
    var s = Math.round((Date.now() - ts) / 1000);
    if (s < 45) return "just now";
    if (s < 90) return "1 minute ago";
    if (s < 3600) return Math.round(s / 60) + " minutes ago";
    if (s < 5400) return "1 hour ago";
    if (s < 86400) return Math.round(s / 3600) + " hours ago";
    if (s < 172800) return "yesterday";
    if (s < 7 * 86400) return Math.round(s / 86400) + " days ago";
    return fmtTime(ts).replace(/, \d+:\d+ [AP]M$/, "");
  }
  function spaceBadge(s, big) {
    return h("span", { class: "space-badge" + (big ? " big" : ""), style: { background: s.color } }, (s.name.trim()[0] || "?").toUpperCase());
  }
  // Pages linked to a card: chosen with "Link card", or mentioning the card in their text.
  function pagesForCard(cardId) {
    var needle = "/c/" + cardId;
    return livePages().filter(function (p) { return p.cardIds.indexOf(cardId) >= 0 || p.body.indexOf(needle) >= 0; });
  }
  function pageCountsByCard() {
    var map = {};
    livePages().forEach(function (p) {
      var ids = {};
      p.cardIds.forEach(function (id) { ids[id] = 1; });
      var re = /#\/b\/[^\/\s)]+\/c\/([A-Za-z0-9]+)/g, m;
      while ((m = re.exec(p.body))) ids[m[1]] = 1;
      Object.keys(ids).forEach(function (id) { map[id] = (map[id] || 0) + 1; });
    });
    return map;
  }
  function cardHref(f) { return "#/b/" + f.board.id + "/c/" + f.card.id; }

  // ---------- markdown helpers shared by pages and card descriptions
  function mdOptions(page, readOnly) {
    return {
      readOnly: !!readOnly,
      resolveWiki: function (name) {
        var cm = /^card:\s*(.+)$/i.exec(name);
        if (!cm) {
          var p = pageByTitle(name, page && page.spaceId);
          if (p) return { href: "#/docs/p/" + p.id, cls: "page-ref", title: p.title };
        }
        var q = (cm ? cm[1] : name).trim().toLowerCase();
        var f = allCards().filter(function (x) { return !x.board.archived && x.card.title.trim().toLowerCase() === q; })[0];
        if (f) return { href: cardHref(f), cls: "card-ref" + (isCardDone(f) ? " done" : ""), title: "Card on " + f.board.title, suffix: f.list.title };
        return null;
      },
      resolveImage: function (u) { var m = /^attachment:(.+)$/.exec(u); return m ? (state.files[m[1]] || "") : u; },
      describeHref: function (href) {
        var m = /^#\/b\/[^\/]+\/c\/([^\/]+)$/.exec(href);
        if (m) {
          var f = findCard(m[1]);
          return f ? { cls: "card-ref" + (isCardDone(f) ? " done" : "") + (f.card.archived ? " archived" : ""), suffix: f.card.archived ? "archived" : f.list.title }
            : { cls: "card-ref missing", suffix: "deleted" };
        }
        m = /^#\/docs\/p\/([^\/]+)$/.exec(href);
        if (m) { var pg = findPage(m[1]); return { cls: "page-ref" + (pg && !pg.deleted ? "" : " missing") }; }
        return null;
      }
    };
  }
  // Rendered markdown as an element. onTask(index, checked) is called when a task box is ticked.
  function mdView(src, page, onTask, cls) {
    var el = h("div", { class: "md" + (cls ? " " + cls : "") });
    el.innerHTML = MD.render(src, mdOptions(page, !onTask)).html;  // safe: the renderer escapes all text
    wireMd(el, page, onTask);
    return el;
  }
  function wireMd(el, page, onTask) {
    el.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a || !el.contains(a)) return;
      if (a.hasAttribute("data-create")) {
        e.preventDefault(); e.stopPropagation();
        var sp = page ? findSpace(page.spaceId) : openSpaces()[0];
        if (!sp) sp = newSpace("Notes", SPACE_COLORS[0]);
        var np = newPage(sp.id, page ? page.parentId : null, a.getAttribute("data-create"), "");
        scheduleSave(); go("#/docs/p/" + np.id + "/edit");
        return;
      }
      if (a.hasAttribute("data-anchor")) {
        e.preventDefault(); e.stopPropagation();
        var t = el.querySelector("#" + a.getAttribute("data-anchor")); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      var href = a.getAttribute("href") || "";
      if (href.indexOf("#/") === 0) { e.preventDefault(); e.stopPropagation(); go(href); }
      else if (href[0] === "#" ) { e.preventDefault(); var t2 = el.querySelector(href); if (t2) t2.scrollIntoView({ behavior: "smooth" }); }
    });
    el.addEventListener("change", function (e) {
      if (e.target.classList.contains("task-check") && onTask) onTask(+e.target.getAttribute("data-task"), e.target.checked);
    });
  }

  // ---------- tree open/closed state (kept in this browser)
  var treeOpen = {};
  try { treeOpen = JSON.parse(localStorage.getItem(TREE_KEY) || "{}") || {}; } catch (e) { treeOpen = {}; }
  function setTreeOpen(id, open) {
    if (open) treeOpen[id] = 1; else delete treeOpen[id];
    try { localStorage.setItem(TREE_KEY, JSON.stringify(treeOpen)); } catch (e) {}
  }

  // ---------- editing session (used for page history)
  var editSession = null;
  function beginEdit(page) {
    if (editSession && editSession.pageId === page.id) return;
    editSession = { pageId: page.id, snap: { ts: page.updated, title: page.title, body: page.body }, pushed: false };
  }
  function noteChange(page) {
    if (editSession && editSession.pageId === page.id && !editSession.pushed) {
      var s = editSession.snap;
      if (s.body || s.title !== "Untitled page") {
        page.history.unshift({ ts: s.ts, title: s.title, body: s.body });
        if (page.history.length > MAX_HISTORY) page.history.length = MAX_HISTORY;
      }
      editSession.pushed = true;
    }
    page.updated = Date.now();
  }

  // ---------- docs rendering entry point
  function isDocsRoute() { return /^(docs|space|page|search|trash)$/.test(route.view); }
  function docsTitle() {
    if (route.view === "page") { var p = findPage(route.pageId); return (p ? p.title : LOG_NAME) + " | " + LOG_NAME; }
    if (route.view === "space" || route.view === "trash") { var s = findSpace(route.spaceId); return (s ? s.name : LOG_NAME) + " | " + LOG_NAME; }
    return LOG_NAME;
  }
  function renderDocs() {
    if (route.view === "docs") return docsHome();
    if (route.view === "search") return docsShell(null, searchView(route.q || ""));
    var page = null, space = null;
    if (route.view === "page") { page = findPage(route.pageId); space = page && findSpace(page.spaceId); }
    else space = findSpace(route.spaceId);
    if (!space) return docsHome();
    if (page && route.mode === "edit") return pageEditor(space, page);
    var content;
    if (page && route.mode === "history") content = historyView(space, page);
    else if (page && page.deleted) content = h("div", { class: "doc-page" }, h("div", { class: "deleted-banner" }, icon("trash"),
      "This page is in the trash. ", h("a", { onclick: function () { restorePage(page); } }, "Restore it")), pageView(space, page));
    else if (page) content = pageView(space, page);
    else if (route.view === "trash") content = trashView(space);
    else content = spaceOverview(space);
    return docsShell(space, content);
  }

  function docsShell(space, content) {
    return h("div", { class: "docs" }, docsSidebar(space), h("div", { class: "docs-main" }, content));
  }

  function searchBox(value, big) {
    var inp = h("input", { class: "text-input docs-search" + (big ? " big" : ""), type: "search", placeholder: "Search pages and cards…", value: value || "" });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var v = inp.value.trim(); go("#/docs/search/" + encodeURIComponent(v)); }
    });
    return h("div", { class: "search-wrap" }, icon("search"), inp);
  }

  // ---------- sidebar with the page tree
  function docsSidebar(space) {
    var side = h("aside", { class: "docs-side" });
    var current = route.view === "page" ? findPage(route.pageId) : null;
    side.appendChild(h("button", { class: "side-link" + (route.view === "docs" ? " active" : ""), onclick: function () { go("#/docs"); } },
      icon("book"), "All spaces"));
    side.appendChild(searchBox(route.view === "search" ? route.q : ""));
    if (!space) {
      side.appendChild(h("div", { class: "side-head" }, "Spaces"));
      openSpaces().forEach(function (s) {
        side.appendChild(h("button", { class: "side-link", onclick: function () { go("#/docs/s/" + s.id); } }, spaceBadge(s), h("span", { class: "side-text" }, s.name)));
      });
      return side;
    }
    side.appendChild(h("button", { class: "space-switch", title: "Switch space", onclick: function (e) { spaceSwitcher(e.currentTarget); } },
      spaceBadge(space), h("span", { class: "side-text" }, space.name), h("span", { class: "chev" }, "▾")));
    side.appendChild(h("button", { class: "side-link" + (route.view === "space" ? " active" : ""), onclick: function () { go("#/docs/s/" + space.id); } },
      icon("home"), "Overview"));
    var head = h("div", { class: "side-head tree-root" }, h("span", null, "Pages"),
      h("button", { class: "icon-btn small", title: "Create a page", onclick: function () {
        var p = newPage(space.id, null); scheduleSave(); go("#/docs/p/" + p.id + "/edit");
      } }, icon("plus")));
    head.dataset.dropRoot = "1";
    side.appendChild(head);
    if (current) ancestors(current).forEach(function (a) { treeOpen[a.id] = 1; });
    var tree = h("div", { class: "docs-tree" });
    function branch(parentId, depth) {
      var wrap = h("div", { class: "tree-branch" });
      childPages(space.id, parentId).forEach(function (p) {
        var kids = childPages(space.id, p.id);
        var open = !!treeOpen[p.id];
        var row = h("div", { class: "tree-row" + (current && current.id === p.id ? " active" : ""), "data-page-id": p.id,
          style: { paddingLeft: (depth * 14 + 4) + "px" } },
          kids.length ? h("button", { class: "tree-toggle" + (open ? " open" : ""), title: open ? "Collapse" : "Expand",
            onclick: function (e) { e.stopPropagation(); setTreeOpen(p.id, !open); render(); } }, "▸") : h("span", { class: "tree-toggle none" }),
          h("span", { class: "tree-title" }, p.title || "Untitled page"),
          h("button", { class: "icon-btn small tree-add", title: "Add a page inside this one", onclick: function (e) {
            e.stopPropagation(); setTreeOpen(p.id, true);
            var np = newPage(space.id, p.id); scheduleSave(); go("#/docs/p/" + np.id + "/edit");
          } }, icon("plus")));
        row.addEventListener("pointerdown", function (e) { startTreeDrag(e, p, row); });
        wrap.appendChild(row);
        if (kids.length && open) wrap.appendChild(branch(p.id, depth + 1));
      });
      return wrap;
    }
    tree.appendChild(branch(null, 0));
    if (!childPages(space.id, null).length) tree.appendChild(h("div", { class: "tree-empty" }, "No pages yet."));
    side.appendChild(tree);
    side.appendChild(h("button", { class: "side-btn-new", onclick: function () {
      var p = newPage(space.id, null); scheduleSave(); go("#/docs/p/" + p.id + "/edit");
    } }, icon("plus"), "Create page"));
    side.appendChild(h("button", { class: "side-link", onclick: function (e) { pageTemplatePopover(e.currentTarget, space.id, null); } }, icon("copy"), "From template\u2026"));
    var trashed = state.pages.filter(function (p) { return p.deleted && p.spaceId === space.id; }).length;
    side.appendChild(h("button", { class: "side-link trash-link" + (route.view === "trash" ? " active" : ""), onclick: function () { go("#/docs/s/" + space.id + "/trash"); } },
      icon("trash"), "Trash" + (trashed ? " (" + trashed + ")" : "")));
    return side;
  }

  function spaceSwitcher(anchor) {
    openPopover(anchor, "Spaces", h("div", null,
      openSpaces().map(function (s) {
        return h("button", { class: "menu-item space-item", onclick: function () { closePopover(); go("#/docs/s/" + s.id); } }, spaceBadge(s), s.name);
      }),
      h("hr"),
      h("button", { class: "menu-item", onclick: function () { closePopover(); createSpacePopover(anchor); } }, "Create space…"),
      h("button", { class: "menu-item", onclick: function () { closePopover(); go("#/docs"); } }, "All spaces")));
  }

  // Drag pages in the tree: drop on the top or bottom edge of a row to put it before or after,
  // on the middle of a row to put it inside that page, or on the "Pages" heading to move it to the top level.
  function startTreeDrag(e, page, row) {
    if (e.button !== 0 || e.target.closest("button")) return;
    var sx = e.clientX, sy = e.clientY, started = false, ghost = null, target = null;
    var banned = {}; banned[page.id] = 1; descendants(page, true).forEach(function (d) { banned[d.id] = 1; });
    function clear() { $all(".drop-before, .drop-after, .drop-inside").forEach(function (x) { x.classList.remove("drop-before", "drop-after", "drop-inside"); }); }
    function move(ev) {
      if (!started) {
        if (Math.abs(ev.clientX - sx) < DRAG_THRESHOLD && Math.abs(ev.clientY - sy) < DRAG_THRESHOLD) return;
        started = true;
        ghost = h("div", { class: "tree-ghost" }, page.title);
        document.body.appendChild(ghost); document.body.classList.add("dragging");
        row.classList.add("is-dragging");
      }
      ghost.style.left = (ev.clientX + 12) + "px"; ghost.style.top = (ev.clientY + 6) + "px";
      clear(); target = null;
      var el = document.elementFromPoint(ev.clientX, ev.clientY);
      var r = el && el.closest(".tree-row, .tree-root");
      if (!r) return;
      if (r.dataset.dropRoot) { r.classList.add("drop-inside"); target = { kind: "root" }; return; }
      var id = r.dataset.pageId; if (banned[id]) return;
      var b = r.getBoundingClientRect(), y = ev.clientY - b.top;
      var kind = y < b.height * 0.28 ? "before" : y > b.height * 0.72 ? "after" : "inside";
      r.classList.add("drop-" + kind); target = { kind: kind, id: id };
    }
    function up(ev) {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!started) { if (ev.type === "pointerup") go("#/docs/p/" + page.id); return; }
      ghost.remove(); document.body.classList.remove("dragging"); clear();
      if (ev.type === "pointercancel" || !target) { render(); return; }
      movePageTo(page, target);
      commit();
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }
  function movePageTo(page, target) {
    var arr = state.pages;
    arr.splice(arr.indexOf(page), 1);
    if (target.kind === "root") { page.parentId = null; arr.push(page); return; }
    var t = findPage(target.id);
    if (target.kind === "inside") { page.parentId = t.id; setTreeOpen(t.id, true); arr.push(page); return; }
    page.parentId = t.parentId || null;
    var idx = arr.indexOf(t);
    arr.splice(target.kind === "before" ? idx : idx + 1, 0, page);
  }

  // ---------- docs home
  function docsHome() {
    var spaces = openSpaces();
    var recent = livePages().filter(function (p) { var s = findSpace(p.spaceId); return s && !s.archived; })
      .sort(function (a, b) { return b.updated - a.updated; }).slice(0, 10);
    var archived = state.spaces.filter(function (s) { return s.archived; });
    return h("div", { class: "docs-home" }, h("div", { class: "home-inner" },
      h("div", { class: "docs-hero" },
        h("h1", null, LOG_NAME),
        h("p", { class: "muted" }, "Notes and documentation written in Markdown, side by side with your boards in " + STACK_NAME + "."),
        searchBox("", true)),
      h("div", { class: "docs-row" }, h("h2", null, "Spaces"), h("div", { class: "header-spacer" }),
        h("button", { class: "btn", title: "Open a share file a co-worker sent you", onclick: function (e) { importSharePicker(e.currentTarget, null); } }, icon("restore"), "Import shared docs")),
      h("div", { class: "space-grid" },
        spaces.map(function (s) {
          var n = livePages(s.id).length;
          return h("button", { class: "space-tile", onclick: function () { go("#/docs/s/" + s.id); } },
            h("span", { class: "space-tile-band", style: { background: s.color } }, spaceBadge(s, true)),
            h("span", { class: "space-tile-name" }, s.name),
            h("span", { class: "space-tile-meta" }, n + (n === 1 ? " page" : " pages")));
        }),
        h("button", { class: "space-tile new", onclick: function (e) { createSpacePopover(e.currentTarget); } }, icon("plus"), "Create space")),
      recent.length ? [h("h2", null, "Recently updated"), h("div", { class: "page-list" }, recent.map(pageListItem))] : null,
      archived.length ? h("div", { style: { marginTop: "24px" } }, h("button", { class: "btn", onclick: function (e) { archivedSpacesPopover(e.currentTarget); } },
        "View archived spaces (" + archived.length + ")")) : null));
  }
  function pageListItem(p) {
    var s = findSpace(p.spaceId);
    var snippet = MD.plainText(p.body).slice(0, 160);
    return h("button", { class: "page-item", onclick: function () { go("#/docs/p/" + p.id); } },
      icon("doc"),
      h("span", { class: "page-item-main" },
        h("span", { class: "page-item-title" }, p.title),
        snippet ? h("span", { class: "page-item-snippet" }, snippet) : null),
      h("span", { class: "page-item-meta" }, (s ? s.name + " · " : "") + timeAgo(p.updated)));
  }
  function createSpacePopover(anchor) {
    var color = SPACE_COLORS[state.spaces.length % SPACE_COLORS.length];
    var input = h("input", { class: "text-input", placeholder: "e.g. Team handbook", maxlength: 120 });
    var grid = h("div", { class: "color-grid" });
    function drawColors() {
      grid.innerHTML = "";
      SPACE_COLORS.forEach(function (c) { grid.appendChild(h("button", { class: c === color ? "sel" : "", style: { background: c }, onclick: function () { color = c; drawColors(); } })); });
    }
    drawColors();
    var create = h("button", { class: "btn-primary", disabled: true, onclick: submit }, "Create space");
    input.addEventListener("input", function () { create.disabled = !input.value.trim(); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
    function submit() {
      var v = input.value.trim(); if (!v) return;
      var s = newSpace(v, color); closePopover(); scheduleSave(); go("#/docs/s/" + s.id);
    }
    openPopover(anchor, "Create space", h("div", null,
      h("label", { class: "field-label", style: { marginTop: 0 } }, "Space name *"), input,
      h("label", { class: "field-label" }, "Colour"), grid,
      h("div", { class: "actions" }, create)));
    input.focus();
  }
  function archivedSpacesPopover(anchor) {
    var wrap = h("div");
    function draw() {
      wrap.innerHTML = "";
      var list = state.spaces.filter(function (s) { return s.archived; });
      if (!list.length) { wrap.appendChild(h("p", { class: "muted" }, "No archived spaces.")); return; }
      list.forEach(function (s) {
        wrap.appendChild(h("div", { class: "arch-item" }, h("div", { class: "arch-title" }, s.name),
          h("div", { class: "arch-actions" },
            h("button", { onclick: function () { s.archived = false; commit(); draw(); } }, "Reopen"),
            h("button", { class: "danger", onclick: function () {
              if (!confirm("Permanently delete the space “" + s.name + "” and all its pages? This cannot be undone.")) return;
              state.spaces.splice(state.spaces.indexOf(s), 1);
              state.pages = state.pages.filter(function (p) { return p.spaceId !== s.id; });
              purgeFiles(); commit(); draw();
            } }, "Delete"))));
      });
    }
    draw();
    openPopover(anchor, "Archived spaces", wrap);
  }

  // ---------- space overview
  var spaceDescEditing = false;
  function spaceOverview(space) {
    var top = childPages(space.id, null);
    var recent = livePages(space.id).sort(function (a, b) { return b.updated - a.updated; }).slice(0, 8);
    var nameBtn = h("button", { class: "space-name", title: "Rename space", onclick: function () {
      var inp = h("input", { class: "space-name-input", value: space.name, maxlength: 120 });
      var done = false;
      function fin(save) { if (done) return; done = true; var v = inp.value.trim(); if (save && v && v !== space.name) { space.name = v; commit(); } else render(); }
      inp.addEventListener("blur", function () { fin(true); });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") fin(true); if (e.key === "Escape") fin(false); });
      nameBtn.replaceWith(inp); inp.focus(); inp.select();
    } }, space.name);
    var desc;
    if (spaceDescEditing) {
      var ta = h("textarea", { class: "text-input", rows: 5, placeholder: "What is this space for? Markdown works here." });
      ta.value = space.desc; autosize(ta);
      var save = function () { space.desc = ta.value.trim(); spaceDescEditing = false; commit(); };
      ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save(); if (e.key === "Escape") { spaceDescEditing = false; render(); } });
      desc = h("div", { class: "space-desc" }, ta, h("div", { class: "composer-actions" },
        h("button", { class: "btn-primary", onclick: save }, "Save"),
        h("button", { class: "btn subtle", onclick: function () { spaceDescEditing = false; render(); } }, "Cancel")));
      setTimeout(function () { ta.focus(); }, 0);
    } else if (space.desc) {
      desc = h("div", { class: "space-desc", title: "Click to edit", onclick: function (e) { if (e.target.closest("a")) return; spaceDescEditing = true; render(); } },
        mdView(space.desc, null, null));
    } else {
      desc = h("div", { class: "space-desc empty", onclick: function () { spaceDescEditing = true; render(); } }, "Add a short description of this space…");
    }
    return h("div", { class: "doc-page" },
      h("div", { class: "space-header" }, spaceBadge(space, true), nameBtn, h("div", { class: "header-spacer" }),
        h("button", { class: "btn-primary", onclick: function () { var p = newPage(space.id, null); scheduleSave(); go("#/docs/p/" + p.id + "/edit"); } }, icon("plus"), "Create page"),
        h("button", { class: "btn", title: "Start a page from a template, such as meeting notes", onclick: function (e) { pageTemplatePopover(e.currentTarget, space.id, null); } }, icon("copy"), "From template"),
        h("button", { class: "btn", title: "Send this space to a co-worker, or save it as a web page", onclick: function (e) { sharePopover(e.currentTarget, space, null); } }, icon("share"), "Share"),
        h("button", { class: "btn icon-only", title: "Space settings", onclick: function (e) { spaceMenu(e.currentTarget, space); } }, icon("dots"))),
      desc,
      h("h2", { class: "docs-h2" }, "Pages"),
      top.length ? h("div", { class: "page-list" }, top.map(pageListItem))
        : h("p", { class: "muted" }, "This space has no pages yet. Use “Create page” to write the first one."),
      recent.length ? [h("h2", { class: "docs-h2" }, "Recently updated"), h("div", { class: "page-list compact" }, recent.map(pageListItem))] : null);
  }
  function spaceMenu(anchor, space) {
    var body = h("div");
    function show(el) { body.innerHTML = ""; body.appendChild(el); }
    function colors() {
      return h("div", { class: "color-grid" }, SPACE_COLORS.map(function (c) {
        return h("button", { class: c === space.color ? "sel" : "", style: { background: c }, onclick: function () { space.color = c; closePopover(); commit(); } });
      }));
    }
    show(h("div", null,
      h("button", { class: "menu-item", onclick: function () { show(colors()); } }, "Change colour"),
      h("button", { class: "menu-item", onclick: function () { closePopover(); spaceDescEditing = true; render(); } }, "Edit description"),
      h("button", { class: "menu-item", onclick: function () { sharePopover(anchor, space, null); } }, "Share or export this space\u2026"),
      h("button", { class: "menu-item", onclick: function () { closePopover(); importSharePicker(anchor, space); } }, "Import shared docs into this space\u2026"),
      h("hr"),
      h("button", { class: "menu-item danger", onclick: function () {
        space.archived = true; closePopover(); scheduleSave(); go("#/docs");
        toast("Space archived.", function () { space.archived = false; commit(); });
      } }, "Archive space")));
    openPopover(anchor, "Space", body);
  }

  // ---------- page view
  function pageView(space, page) {
    var crumbs = h("div", { class: "crumbs" },
      h("a", { onclick: function () { go("#/docs/s/" + space.id); } }, space.name),
      ancestors(page).map(function (a) { return [h("span", { class: "sep" }, "/"), h("a", { onclick: function () { go("#/docs/p/" + a.id); } }, a.title)]; }));
    var linked = linkedCardsSection(page);
    var kids = childPages(space.id, page.id);
    var body = page.body.trim() ? mdView(page.body, page, page.deleted ? null : function (idx, checked) {
      page.body = MD.toggleTask(page.body, idx, checked); page.updated = Date.now(); commit();
    }, "page-body") : h("div", { class: "page-empty", onclick: function () { go("#/docs/p/" + page.id + "/edit"); } }, "This page is empty. Click here or press E to start writing.");
    if (page.body.trim()) body.addEventListener("dblclick", function (e) { if (!e.target.closest("a, input")) go("#/docs/p/" + page.id + "/edit"); });
    var versions = page.history.length, actionCount = page.deleted || page.template ? 0 : newActionItems(page).length;
    return h("div", { class: "doc-page" },
      h("div", { class: "page-top" }, crumbs, h("div", { class: "header-spacer" }),
        page.deleted ? null : h("div", { class: "page-actions" },
          h("button", { class: "btn-primary", title: "Edit (E)", onclick: function () { go("#/docs/p/" + page.id + "/edit"); } }, icon("pencil"), "Edit"),
          actionCount ? h("button", { class: "btn", title: "Turn the open action items (- [ ] lines) on this page into cards", onclick: function (e) { notesToCardsPopover(e.currentTarget, page); } }, icon("board"), "Make " + actionCount + (actionCount === 1 ? " card" : " cards")) : null,
          h("button", { class: "btn", onclick: function (e) { linkCardToPagePopover(e.currentTarget, page); } }, icon("card"), "Link card"),
          h("button", { class: "btn", title: "Send this page to a co-worker, or save it as a web page", onclick: function (e) { sharePopover(e.currentTarget, space, page); } }, icon("share"), "Share"),
          h("button", { class: "btn icon-only", title: "More actions", onclick: function (e) { pageMenu(e.currentTarget, space, page); } }, icon("dots")))),
      h("h1", { class: "page-title" }, page.title),
      h("div", { class: "page-meta" }, page.template ? h("span", { class: "tpl-badge" }, "Template") : null, "Updated " + timeAgo(page.updated), " · Created " + fmtTime(page.created).replace(/, \d+:\d+ [AP]M$/, ""),
        versions ? [" · ", h("a", { onclick: function () { go("#/docs/p/" + page.id + "/history"); } }, versions + (versions === 1 ? " earlier version" : " earlier versions"))] : null),
      linked,
      body,
      kids.length ? h("div", { class: "child-pages" }, h("h3", null, "Pages inside this page"), h("div", { class: "page-list compact" }, kids.map(pageListItem))) : null);
  }

  function linkedCardsSection(page) {
    var rows = [];
    var mentioned = {};
    var re = /#\/b\/[^\/\s)]+\/c\/([A-Za-z0-9]+)/g, m;
    while ((m = re.exec(page.body))) mentioned[m[1]] = 1;
    var ids = page.cardIds.slice();
    Object.keys(mentioned).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
    ids.forEach(function (id) {
      var f = findCard(id); if (!f) return;
      var done = isCardDone(f), explicit = page.cardIds.indexOf(id) >= 0;
      rows.push(h("div", { class: "rel-row" + (done ? " done" : "") },
        h("span", { class: "rel-status" + (done ? " on" : ""), title: done ? "Done" : "Not done" }, done ? "✓" : ""),
        h("a", { class: "rel-title", onclick: function () { go(cardHref(f)); } }, f.card.title),
        h("span", { class: "rel-where" }, f.board.title + " › " + f.list.title + (f.card.archived ? " (archived)" : "")),
        explicit && !page.deleted ? h("button", { class: "icon-btn", title: "Unlink card", onclick: function () {
          page.cardIds.splice(page.cardIds.indexOf(id), 1); commit();
        } }, icon("close")) : h("span", { class: "rel-note", title: "Mentioned in the page text" }, "mentioned")));
    });
    if (!rows.length) return null;
    return h("div", { class: "linked-cards" }, h("div", { class: "linked-head" }, icon("card"), "Linked cards"), rows);
  }

  function linkCardToPagePopover(anchor, page) {
    openPopover(anchor, "Link a card to this page", cardPicker({ selfId: null,
      filter: function (x) { return page.cardIds.indexOf(x.card.id) < 0; },
      onPick: function (x) { page.cardIds.push(x.card.id); closePopover(); commit(); toast("Linked “" + x.card.title + "”. The card now shows this page."); } }));
  }

  function pageMenu(anchor, space, page) {
    var body = h("div");
    function show(el) { body.innerHTML = ""; body.appendChild(el); }
    show(h("div", null,
      h("button", { class: "menu-item", onclick: function () { closePopover(); setTreeOpen(page.id, true); var p = newPage(space.id, page.id); scheduleSave(); go("#/docs/p/" + p.id + "/edit"); } }, "Add a page inside this one"),
      h("button", { class: "menu-item", onclick: function () { show(moveView()); } }, "Move…"),
      h("button", { class: "menu-item", onclick: function () {
        var c = newPage(space.id, page.parentId, page.title + " (copy)", page.body);
        c.cardIds = page.cardIds.slice();
        state.pages.splice(state.pages.indexOf(c), 1); state.pages.splice(state.pages.indexOf(page) + 1, 0, c);
        closePopover(); scheduleSave(); go("#/docs/p/" + c.id);
      } }, "Copy page"),
      h("button", { class: "menu-item", onclick: function () { closePopover(); go("#/docs/p/" + page.id + "/history"); } }, "Page history"),
      h("button", { class: "menu-item", onclick: function () { page.template = !page.template; closePopover(); commit();
        toast(page.template ? "Saved as a template. Pick it from \u201cFrom template\u201d when you create a page." : "No longer a template."); } },
        page.template ? "Stop using as a template" : "Use as a template"),
      h("hr"),
      h("button", { class: "menu-item", onclick: function () { sharePopover(anchor, space, page); } }, "Share or export\u2026"),
      h("button", { class: "menu-item", onclick: function () { closePopover(); window.print(); } }, "Print or save as PDF"),
      h("hr"),
      h("button", { class: "menu-item danger", onclick: function () { closePopover(); deletePage(page); } }, "Move to trash")));
    function moveView() {
      var spaceSel = h("select", null, openSpaces().map(function (s) { return h("option", { value: s.id, selected: s.id === page.spaceId ? "selected" : null }, s.name); }));
      var parentSel = h("select");
      var banned = {}; banned[page.id] = 1; descendants(page, true).forEach(function (d) { banned[d.id] = 1; });
      function fillParents() {
        parentSel.innerHTML = "";
        parentSel.appendChild(h("option", { value: "" }, "(Top level of the space)"));
        function walk(pid, depth) {
          childPages(spaceSel.value, pid).forEach(function (p) {
            if (banned[p.id]) return;
            parentSel.appendChild(h("option", { value: p.id, selected: p.id === page.parentId ? "selected" : null }, new Array(depth + 1).join("   ") + p.title));
            walk(p.id, depth + 1);
          });
        }
        walk(null, 0);
      }
      spaceSel.addEventListener("change", fillParents);
      fillParents();
      return h("div", null,
        h("label", { class: "field-label", style: { marginTop: 0 } }, "Space"), spaceSel,
        h("label", { class: "field-label" }, "Put it inside"), parentSel,
        h("div", { class: "actions" }, h("button", { class: "btn-primary", onclick: function () {
          var sid = spaceSel.value;
          page.spaceId = sid; page.parentId = parentSel.value || null;
          descendants(page, true).forEach(function (d) { d.spaceId = sid; });
          state.pages.splice(state.pages.indexOf(page), 1); state.pages.push(page);
          if (page.parentId) setTreeOpen(page.parentId, true);
          closePopover(); commit();
        } }, "Move")));
    }
    openPopover(anchor, "Page actions", body);
  }

  function deletePage(page) {
    var ts = Date.now();
    var all = [page].concat(descendants(page));
    all.forEach(function (p) { p.deleted = ts; });
    scheduleSave();
    go(page.parentId && findPage(page.parentId) && !findPage(page.parentId).deleted ? "#/docs/p/" + page.parentId : "#/docs/s/" + page.spaceId);
    toast(all.length > 1 ? "Page and " + (all.length - 1) + " page(s) inside it moved to the trash." : "Page moved to the trash.",
      function () { all.forEach(function (p) { if (p.deleted === ts) p.deleted = 0; }); scheduleSave(); go("#/docs/p/" + page.id); });
  }
  function restorePage(page) {
    var ts = page.deleted;
    [page].concat(descendants(page, true)).forEach(function (p) { if (p.deleted === ts) p.deleted = 0; });
    var parent = page.parentId ? findPage(page.parentId) : null;
    if (!parent || parent.deleted) page.parentId = null;
    commit();
  }
  function trashView(space) {
    var list = state.pages.filter(function (p) { return p.deleted && p.spaceId === space.id; })
      .sort(function (a, b) { return b.deleted - a.deleted; });
    return h("div", { class: "doc-page" },
      h("h1", { class: "page-title" }, "Trash"),
      h("p", { class: "muted" }, "Pages moved to the trash in " + space.name + ". Restore them, or delete them for good."),
      list.length ? h("div", { class: "trash-list" }, list.map(function (p) {
        return h("div", { class: "arch-item" },
          h("div", { class: "arch-title" }, p.title),
          h("div", { class: "muted" }, "Moved to trash " + timeAgo(p.deleted)),
          h("div", { class: "arch-actions" },
            h("button", { onclick: function () { restorePage(p); } }, "Restore"),
            h("button", { onclick: function () { go("#/docs/p/" + p.id); } }, "View"),
            h("button", { class: "danger", onclick: function () {
              if (!confirm("Delete “" + p.title + "” permanently? This cannot be undone.")) return;
              var gone = {}; gone[p.id] = 1; descendants(p, true).forEach(function (d) { if (d.deleted) gone[d.id] = 1; else d.parentId = null; });
              state.pages = state.pages.filter(function (x) { return !gone[x.id]; });
              purgeFiles(); commit();
            } }, "Delete forever")));
      })) : h("p", null, "The trash is empty."));
  }
  // Remove pictures that no page, space description or card description uses any more.
  function purgeFiles() {
    var text = state.pages.map(function (p) { return p.body + p.history.map(function (v) { return v.body; }).join(""); }).join("\n") +
      state.spaces.map(function (s) { return s.desc; }).join("\n") + allCards().map(function (x) { return x.card.desc; }).join("\n");
    Object.keys(state.files).forEach(function (id) { if (text.indexOf("attachment:" + id) < 0) delete state.files[id]; });
  }

  // ---------- history
  var historyPick = 0;
  function historyView(space, page) {
    var versions = [{ ts: page.updated, title: page.title, body: page.body, current: true }].concat(page.history);
    if (historyPick >= versions.length) historyPick = 0;
    var sel = versions[historyPick];
    var showDiff = historyPick > 0;
    var list = h("div", { class: "history-list" }, versions.map(function (v, i) {
      return h("button", { class: "history-item" + (i === historyPick ? " active" : ""), onclick: function () { historyPick = i; render(); } },
        h("span", { class: "history-when" }, fmtTime(v.ts)),
        h("span", { class: "history-label" }, v.current ? "Current version" : v.title));
    }));
    var view;
    if (showDiff) {
      view = h("div", null,
        h("div", { class: "history-bar" },
          h("span", null, "Changes from this version to the current one"),
          h("div", { class: "header-spacer" }),
          h("button", { class: "btn-primary", onclick: function () {
            if (!confirm("Restore this version? The current text is kept in the history.")) return;
            page.history.unshift({ ts: page.updated, title: page.title, body: page.body });
            if (page.history.length > MAX_HISTORY) page.history.length = MAX_HISTORY;
            page.title = sel.title; page.body = sel.body; page.updated = Date.now();
            historyPick = 0; scheduleSave(); go("#/docs/p/" + page.id); toast("Version restored.");
          } }, icon("restore"), "Restore this version")),
        diffView(sel.body, page.body),
        h("h3", { class: "docs-h3" }, "This version"),
        h("h1", { class: "page-title small" }, sel.title),
        mdView(sel.body, page, null, "page-body"));
    } else {
      view = h("div", null, h("div", { class: "history-bar" }, "This is the current version. Pick an earlier one to compare or restore it."),
        h("h1", { class: "page-title small" }, page.title), mdView(page.body, page, null, "page-body"));
    }
    return h("div", { class: "doc-page wide" },
      h("div", { class: "page-top" }, h("div", { class: "crumbs" },
        h("a", { onclick: function () { go("#/docs/p/" + page.id); } }, "← Back to " + page.title))),
      h("h1", { class: "page-title" }, "Page history"),
      h("div", { class: "history" }, list, h("div", { class: "history-view" }, view)));
  }
  // Line-by-line comparison (longest common subsequence).
  function diffView(a, b) {
    var A = a.split("\n"), B = b.split("\n");
    var box = h("div", { class: "diff" });
    if (A.length * B.length > 4000000) { box.appendChild(h("div", { class: "muted" }, "This page is too long to compare line by line.")); return box; }
    var n = A.length, m = B.length, dp = [], i, j;
    for (i = 0; i <= n; i++) { dp.push(new Int32Array(m + 1)); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    var rows = [], same = 0;
    i = 0; j = 0;
    function flushSame() { if (same > 0) rows.push(h("div", { class: "diff-skip" }, "⋯ " + same + " unchanged line" + (same === 1 ? "" : "s"))); same = 0; }
    while (i < n || j < m) {
      if (i < n && j < m && A[i] === B[j]) { same++; i++; j++; continue; }
      flushSame();
      if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { rows.push(h("div", { class: "diff-add" }, "+ " + B[j])); j++; }
      else { rows.push(h("div", { class: "diff-del" }, "− " + A[i])); i++; }
    }
    flushSame();
    if (!rows.some(function (r) { return r.className !== "diff-skip"; })) box.appendChild(h("div", { class: "muted" }, "The text is the same as the current version."));
    else rows.forEach(function (r) { box.appendChild(r); });
    return box;
  }

  // ---------- search
  function searchView(q) {
    var term = q.trim().toLowerCase();
    var wrap = h("div", { class: "doc-page" }, h("h1", { class: "page-title" }, "Search"), searchBox(q, true));
    if (!term) { wrap.appendChild(h("p", { class: "muted" }, "Type a word and press Enter.")); return wrap; }
    var words = term.split(/\s+/);
    function score(title, text) {
      var t = title.toLowerCase(), x = text.toLowerCase(), s = 0;
      for (var k = 0; k < words.length; k++) {
        var inT = t.indexOf(words[k]) >= 0, inX = x.indexOf(words[k]) >= 0;
        if (!inT && !inX) return 0;
        s += (inT ? 10 : 0) + (inX ? 1 : 0);
      }
      return s;
    }
    var pages = livePages().filter(function (p) { var s = findSpace(p.spaceId); return s && !s.archived; }).map(function (p) {
      var plain = MD.plainText(p.body); return { p: p, plain: plain, s: score(p.title, plain) };
    }).filter(function (r) { return r.s; }).sort(function (a, b) { return b.s - a.s || b.p.updated - a.p.updated; });
    var cards = allCards().filter(function (x) { return !x.board.archived && !x.card.archived; }).map(function (x) {
      return { x: x, s: score(x.card.title, x.card.desc) };
    }).filter(function (r) { return r.s; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 20);
    function snippet(text) {
      var low = text.toLowerCase(), at = low.indexOf(words[0]);
      var start = Math.max(0, at - 60), piece = (start ? "…" : "") + text.slice(start, start + 200) + (text.length > start + 200 ? "…" : "");
      return highlight(piece);
    }
    function highlight(text) {
      var out = [], low = text.toLowerCase(), pos = 0;
      while (pos < text.length) {
        var best = -1, len = 0;
        words.forEach(function (w) { var k = low.indexOf(w, pos); if (k >= 0 && (best < 0 || k < best)) { best = k; len = w.length; } });
        if (best < 0) { out.push(text.slice(pos)); break; }
        out.push(text.slice(pos, best), h("mark", null, text.slice(best, best + len)));
        pos = best + len;
      }
      return out;
    }
    wrap.appendChild(h("h2", { class: "docs-h2" }, "Pages (" + pages.length + ")"));
    if (!pages.length) wrap.appendChild(h("p", { class: "muted" }, "No pages match."));
    pages.slice(0, 50).forEach(function (r) {
      var s = findSpace(r.p.spaceId);
      wrap.appendChild(h("button", { class: "search-hit", onclick: function () { go("#/docs/p/" + r.p.id); } },
        h("div", { class: "search-title" }, icon("doc"), h("span", null, highlight(r.p.title))),
        h("div", { class: "search-where" }, [s ? s.name : ""].concat(ancestors(r.p).map(function (a) { return a.title; })).join(" / ") + " · updated " + timeAgo(r.p.updated)),
        r.plain ? h("div", { class: "search-snippet" }, snippet(r.plain)) : null));
    });
    wrap.appendChild(h("h2", { class: "docs-h2" }, "Cards (" + cards.length + ")"));
    if (!cards.length) wrap.appendChild(h("p", { class: "muted" }, "No cards match."));
    cards.forEach(function (r) {
      wrap.appendChild(h("button", { class: "search-hit", onclick: function () { go(cardHref(r.x)); } },
        h("div", { class: "search-title" }, icon("card"), h("span", null, highlight(r.x.card.title))),
        h("div", { class: "search-where" }, r.x.board.title + " › " + r.x.list.title),
        r.x.card.desc ? h("div", { class: "search-snippet" }, snippet(MD.plainText(r.x.card.desc))) : null));
    });
    return wrap;
  }

  // ---------- page editor
  var editorMode = "split";
  try { editorMode = localStorage.getItem("cairn-editor") || "split"; } catch (e) {}
  function pageEditor(space, page) {
    beginEdit(page);
    var titleIn = h("input", { class: "editor-title", value: page.title === "Untitled page" && !page.body ? "" : page.title, placeholder: "Page title", maxlength: 300 });
    var ta = h("textarea", { class: "editor-text", spellcheck: "true", placeholder: "Write here. Markdown works: # Heading, **bold**, - list, - [ ] task, [[Another page]]…" });
    ta.value = page.body;
    var preview = h("div", { class: "editor-preview" });
    var previewInner = h("div", { class: "md page-body" });
    preview.appendChild(previewInner);
    wireMd(previewInner, page, null);
    var counter = h("span", { class: "editor-count" });
    var timer = null;
    function drawPreview() {
      previewInner.innerHTML = MD.render(ta.value, mdOptions(page, true)).html;
      var words = (ta.value.match(/\S+/g) || []).length;
      counter.textContent = words + (words === 1 ? " word" : " words");
    }
    function changed() {
      page.body = ta.value; noteChange(page); scheduleSave();
      clearTimeout(timer); timer = setTimeout(drawPreview, 120);
    }
    titleIn.addEventListener("input", function () { page.title = titleIn.value.trim() || "Untitled page"; noteChange(page); scheduleSave(); });
    titleIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); ta.focus(); } });
    ta.addEventListener("input", changed);

    // ----- text helpers
    function sel() { return { s: ta.selectionStart, e: ta.selectionEnd, v: ta.value }; }
    function replaceRange(s, e, text, selS, selE) {
      ta.focus(); ta.setSelectionRange(s, e);
      var ok = false;
      try { ok = document.execCommand("insertText", false, text); } catch (err) { ok = false; }  // keeps Ctrl+Z working
      if (!ok || ta.value.slice(s, s + text.length) !== text) { ta.value = ta.value.slice(0, s) + text + ta.value.slice(e); changed(); }
      ta.setSelectionRange(selS === undefined ? s + text.length : selS, selE === undefined ? (selS === undefined ? s + text.length : selS) : selE);
    }
    function wrap(before, after, placeholder) {
      var c = sel(), inner = c.v.slice(c.s, c.e) || placeholder;
      if (c.v.slice(c.s - before.length, c.s) === before && c.v.slice(c.e, c.e + after.length) === after && c.e > c.s) {
        replaceRange(c.s - before.length, c.e + after.length, inner, c.s - before.length, c.s - before.length + inner.length); return;
      }
      replaceRange(c.s, c.e, before + inner + after, c.s + before.length, c.s + before.length + inner.length);
    }
    function lineRange() {
      var c = sel(), s = c.v.lastIndexOf("\n", c.s - 1) + 1, e = c.v.indexOf("\n", c.e); if (e < 0) e = c.v.length;
      return { s: s, e: e, text: c.v.slice(s, e) };
    }
    function prefixLines(prefix, numbered) {
      var r = lineRange(), lines = r.text.split("\n");
      var all = lines.every(function (l) { return numbered ? /^\d+\. /.test(l) : l.indexOf(prefix) === 0; });
      var out = lines.map(function (l, k) {
        if (all) return numbered ? l.replace(/^\d+\. /, "") : l.slice(prefix.length);
        var clean = l.replace(/^(#{1,6} |> |[-*+] \[[ xX]\] |[-*+] |\d+\. )/, "");
        return (numbered ? (k + 1) + ". " : prefix) + clean;
      }).join("\n");
      replaceRange(r.s, r.e, out, r.s, r.s + out.length);
    }
    function insertBlock(text, cursorOffset) {
      var c = sel(), before = c.v.slice(0, c.s);
      var lead = !before || /\n\n$/.test(before) ? "" : /\n$/.test(before) ? "\n" : "\n\n";
      var full = lead + text + "\n";
      replaceRange(c.s, c.e, full, c.s + lead.length + (cursorOffset === undefined ? text.length : cursorOffset));
    }
    function insertInline(text) { var c = sel(); replaceRange(c.s, c.e, text); }

    function tb(label, title, fn, cls) {
      return h("button", { class: "tb-btn" + (cls ? " " + cls : ""), title: title, onmousedown: function (e) { e.preventDefault(); }, onclick: fn }, label);
    }
    function tbIcon(name, title, fn) { return h("button", { class: "tb-btn", title: title, onmousedown: function (e) { e.preventDefault(); }, onclick: fn }, icon(name)); }
    var fileIn = h("input", { type: "file", accept: "image/*", style: { display: "none" } });
    fileIn.addEventListener("change", function () { if (fileIn.files[0]) addImage(fileIn.files[0]); fileIn.value = ""; });
    function addImage(file) {
      shrinkImage(file, function (url) {
        var id = uid(); state.files[id] = url;
        var at = ta.selectionStart, before = ta.value.slice(0, at);
        insertInline((before && !/\n$/.test(before) ? "\n\n" : "") + "![" + (file.name && !/^image\.\w+$/.test(file.name) ? file.name.replace(/\.\w+$/, "") : "picture") + "](attachment:" + id + ")");
      });
    }
    var toolbar = h("div", { class: "editor-toolbar" },
      tb(h("b", null, "B"), "Bold (Ctrl+B)", function () { wrap("**", "**", "bold text"); }),
      tb(h("i", null, "I"), "Italic (Ctrl+I)", function () { wrap("*", "*", "italic text"); }),
      tb(h("s", null, "S"), "Strikethrough", function () { wrap("~~", "~~", "struck text"); }),
      tb(h("code", null, "</>"), "Inline code", function () { wrap("`", "`", "code"); }),
      h("span", { class: "tb-sep" }),
      tb("H1", "Heading 1", function () { prefixLines("# "); }),
      tb("H2", "Heading 2", function () { prefixLines("## "); }),
      tb("H3", "Heading 3", function () { prefixLines("### "); }),
      h("span", { class: "tb-sep" }),
      tb("• List", "Bulleted list", function () { prefixLines("- "); }),
      tb("1. List", "Numbered list", function () { prefixLines("", true); }),
      tb("☑ Tasks", "Task list", function () { prefixLines("- [ ] "); }),
      tb("“ Quote", "Quote", function () { prefixLines("> "); }),
      h("span", { class: "tb-sep" }),
      tbIcon("link", "Web link (Ctrl+K)", function () { var c = sel(), t = c.v.slice(c.s, c.e) || "link text"; replaceRange(c.s, c.e, "[" + t + "](https://)", c.s + t.length + 3, c.s + t.length + 11); }),
      tbIcon("doc", "Link to another page", function (e) { pagePickerPopover(e.currentTarget, page, function (p) { insertInline("[[" + p.title + "]]"); }); }),
      tbIcon("card", "Link to a card", function (e) {
        openPopover(e.currentTarget, "Link to a card", cardPicker({ selfId: null, onPick: function (x) {
          closePopover();
          if (page.cardIds.indexOf(x.card.id) < 0) page.cardIds.push(x.card.id);
          insertInline("[" + x.card.title.replace(/[\[\]]/g, "") + "](" + cardHref(x) + ")");
        } }));
      }),
      tbIcon("image", "Add a picture (you can also paste one)", function () { fileIn.click(); }),
      h("span", { class: "tb-sep" }),
      tb("Table", "Table", function () { insertBlock("| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n| | | |", 2); }),
      tb("Code", "Code block", function () { var c = sel(), t = c.v.slice(c.s, c.e); insertBlock("```\n" + t + "\n```", 4); }),
      tb("Note", "Callout box", function (e) { calloutPopover(e.currentTarget, insertBlock); }),
      tb("—", "Divider line", function () { insertBlock("---"); }),
      tb("Contents", "Table of contents from the headings", function () { insertBlock("[TOC]"); }),
      fileIn);

    ta.addEventListener("keydown", function (e) {
      var mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "b") { e.preventDefault(); wrap("**", "**", "bold text"); return; }
      if (mod && e.key.toLowerCase() === "i") { e.preventDefault(); wrap("*", "*", "italic text"); return; }
      if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); var c = sel(), t = c.v.slice(c.s, c.e) || "link text"; replaceRange(c.s, c.e, "[" + t + "](https://)", c.s + t.length + 3, c.s + t.length + 11); return; }
      if (e.key === "Tab") {
        e.preventDefault();
        var r = lineRange();
        if (e.shiftKey) { var out = r.text.split("\n").map(function (l) { return l.replace(/^ {1,2}/, ""); }).join("\n"); replaceRange(r.s, r.e, out, r.s, r.s + out.length); }
        else if (ta.selectionStart !== ta.selectionEnd || /^\s*([-*+]|\d+\.) /.test(r.text)) { var o2 = r.text.split("\n").map(function (l) { return "  " + l; }).join("\n"); replaceRange(r.s, r.e, o2, r.s, r.s + o2.length); }
        else insertInline("  ");
        return;
      }
      if (e.key === "Enter" && !e.shiftKey && !mod) {
        var c2 = sel(); if (c2.s !== c2.e) return;
        var ls = c2.v.lastIndexOf("\n", c2.s - 1) + 1, line = c2.v.slice(ls, c2.s);
        var m = /^(\s*)((?:[-*+]|\d+[.)]) (?:\[[ xX]\] )?|> )(.*)$/.exec(line);
        if (!m) return;
        e.preventDefault();
        if (!m[3].trim()) { replaceRange(ls, c2.s, "\n"); return; }  // Enter on an empty item ends the list
        var marker = m[2].replace(/\[[xX]\]/, "[ ]");
        var num = /^(\d+)([.)])/.exec(marker);
        if (num) marker = (parseInt(num[1], 10) + 1) + num[2] + marker.slice(num[0].length);
        insertInline("\n" + m[1] + marker);
      }
      if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); doSave(); toast("Saved."); }
    });
    ta.addEventListener("paste", function (e) {
      var items = (e.clipboardData && e.clipboardData.items) || [];
      for (var k = 0; k < items.length; k++) {
        if (items[k].kind === "file" && /^image\//.test(items[k].type)) { e.preventDefault(); addImage(items[k].getAsFile()); return; }
      }
    });
    ta.addEventListener("dragover", function (e) { if (e.dataTransfer && Array.prototype.some.call(e.dataTransfer.types || [], function (t) { return t === "Files"; })) e.preventDefault(); });
    ta.addEventListener("drop", function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f && /^image\//.test(f.type)) { e.preventDefault(); addImage(f); }
    });
    // keep the preview roughly in step with the editor when scrolling
    ta.addEventListener("scroll", function () {
      if (editorMode !== "split") return;
      var ratio = ta.scrollTop / Math.max(1, ta.scrollHeight - ta.clientHeight);
      preview.scrollTop = ratio * (preview.scrollHeight - preview.clientHeight);
    });

    var panes = h("div", { class: "editor-panes mode-" + editorMode }, h("div", { class: "editor-write" }, ta), preview);
    function setMode(m) {
      editorMode = m; try { localStorage.setItem("cairn-editor", m); } catch (err) {}
      panes.className = "editor-panes mode-" + m;
      $all(".mode-btn", modeBox).forEach(function (b) { b.classList.toggle("active", b.dataset.mode === m); });
      if (m !== "preview") ta.focus();
    }
    var modeBox = h("div", { class: "mode-switch" },
      [["write", "Write"], ["split", "Side by side"], ["preview", "Preview"]].map(function (x) {
        return h("button", { class: "mode-btn" + (editorMode === x[0] ? " active" : ""), "data-mode": x[0], onclick: function () { setMode(x[0]); } }, x[1]);
      }));
    function finish() {
      if (!titleIn.value.trim() && !ta.value.trim()) {
        // nothing written: drop the empty page
        state.pages.splice(state.pages.indexOf(page), 1);
        editSession = null; scheduleSave();
        go(page.parentId ? "#/docs/p/" + page.parentId : "#/docs/s/" + space.id); return;
      }
      editSession = null; scheduleSave(); go("#/docs/p/" + page.id);
    }
    var crumbs = h("div", { class: "crumbs" }, h("span", null, space.name), ancestors(page).map(function (a) { return [h("span", { class: "sep" }, "/"), h("span", null, a.title)]; }));
    var el = h("div", { class: "editor" },
      h("div", { class: "editor-top" }, crumbs, h("div", { class: "header-spacer" }), counter, modeBox,
        h("button", { class: "btn-primary", title: "Close the editor (your changes save as you type)", onclick: finish }, "Done")),
      h("div", { class: "editor-head" }, titleIn),
      toolbar,
      panes,
      h("div", { class: "editor-help" }, "Saves as you type. ", h("b", null, "[[Page title]]"), " links to a page, ", h("b", null, "- [ ]"),
        " makes a task, paste a screenshot to add a picture. ", h("a", { onclick: function () { var g = pageByTitle("Markdown guide"); if (g) window.open(PREVIEW ? "#" : "#/docs/p/" + g.id, "_blank"); else toast("Open “All spaces” to find the Markdown guide."); } }, "Markdown guide")));
    drawPreview();
    setTimeout(function () { if (!titleIn.value) titleIn.focus(); else { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }, 0);
    return el;
  }
  function calloutPopover(anchor, insertBlock) {
    var kinds = [["NOTE", "Note"], ["TIP", "Tip"], ["IMPORTANT", "Important"], ["WARNING", "Warning"], ["CAUTION", "Caution"]];
    openPopover(anchor, "Callout box", h("div", null, kinds.map(function (k) {
      return h("button", { class: "menu-item callout-pick callout-" + k[0].toLowerCase(), onclick: function () {
        closePopover(); insertBlock("> [!" + k[0] + "]\n> ", 4 + k[0].length + 4);
      } }, k[1]);
    })));
  }
  function pagePickerPopover(anchor, page, onPick) {
    var q = h("input", { class: "text-input", placeholder: "Search pages by title…" });
    var results = h("div", { class: "pick-results" });
    function draw() {
      results.innerHTML = "";
      var t = q.value.trim().toLowerCase();
      var list = livePages().filter(function (p) { return (!page || p.id !== page.id) && (!t || p.title.toLowerCase().indexOf(t) >= 0); });
      list.sort(function (a, b) { return ((page && a.spaceId === page.spaceId) ? 0 : 1) - ((page && b.spaceId === page.spaceId) ? 0 : 1) || b.updated - a.updated; });
      if (!list.length) { results.appendChild(h("p", { class: "muted" }, "No matching pages.")); return; }
      list.slice(0, 60).forEach(function (p) {
        var s = findSpace(p.spaceId);
        results.appendChild(h("button", { class: "pick-item", onclick: function () { closePopover(); onPick(p); } },
          h("div", { class: "pick-title" }, p.title), h("div", { class: "pick-where" }, s ? s.name : "")));
      });
    }
    q.addEventListener("input", draw); draw();
    openPopover(anchor, "Pick a page", h("div", null, q, results));
    setTimeout(function () { q.focus(); }, 0);
  }
  // Shrinks a picture so it is at most 1600px wide; keeps PNG for small screenshots, JPEG otherwise.
  function shrinkImage(file, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 1600 / img.width, 2400 / img.height);
        var w = Math.max(1, Math.round(img.width * scale)), hh = Math.max(1, Math.round(img.height * scale));
        var cv = document.createElement("canvas"); cv.width = w; cv.height = hh;
        var cx = cv.getContext("2d");
        cx.fillStyle = "#fff"; if (!/png|gif|webp/.test(file.type)) cx.fillRect(0, 0, w, hh);
        cx.drawImage(img, 0, 0, w, hh);
        var png = cv.toDataURL("image/png");
        if (png.length < 700000) { done(png); return; }
        cx.globalCompositeOperation = "destination-over"; cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, hh);
        done(cv.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = function () { alert("That picture could not be read."); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function pageMarkdown(page) {
    var body = page.body.replace(/\(attachment:([A-Za-z0-9]+)\)/g, function (a, id) { return state.files[id] ? "(" + state.files[id] + ")" : a; });
    return "# " + page.title + "\n\n" + body + "\n";
  }
  function downloadText(name, text) {
    var blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    var a = h("a", { href: URL.createObjectURL(blob), download: name.replace(/[\\\/:*?"<>|]+/g, "_") });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }


  // ---------- sharing docs with another copy of the app
  // A share file holds a page, a page with the pages inside it, or a whole space, plus their pictures.
  // Pages keep a "shareId" so the same pages can later be updated in place instead of copied again.
  var SHARE_KIND = "inbrowser-kanban-docs";  // file format id: keep it so share files from older copies still import
  function shareKey(x) { return x.shareId || x.id; }
  function pageByShareKey(key) { return state.pages.filter(function (p) { return !p.deleted && shareKey(p) === key; })[0] || null; }
  function treeOrder(spaceId, parentId) {
    var out = [];
    (function walk(pid) { childPages(spaceId, pid).forEach(function (p) { out.push(p); walk(p.id); }); })(parentId);
    return out;
  }
  function sharePages(space, page, withChildren) {
    if (!page) return treeOrder(space.id, null);
    return [page].concat(withChildren ? treeOrder(space.id, page.id) : []);
  }
  // Card links only work in this copy, so they travel as [[card:Title]] (which finds a card with that title, if any).
  function portableBody(body, inSet) {
    return body
      .replace(/\[([^\]]*)\]\(#\/b\/[^)\s]+\/c\/([A-Za-z0-9]+)\)/g, function (a, t, id) {
        var f = findCard(id); return "[[card:" + (f ? f.card.title : t).replace(/[\[\]|]/g, "") + "]]";
      })
      .replace(/\[([^\]]*)\]\(#\/docs\/p\/([A-Za-z0-9]+)\)/g, function (a, t, id) {
        var p = findPage(id);
        if (p && inSet[p.id]) return "[" + t + "](#/docs/p/" + shareKey(p) + ")";
        return p ? "[[" + p.title + (t && t !== p.title ? "|" + t : "") + "]]" : t;
      });
  }
  function buildShare(space, pages) {
    var inSet = {}, files = {};
    pages.forEach(function (p) { inSet[p.id] = 1; });
    var out = pages.map(function (p) {
      var body = portableBody(p.body, inSet);
      body.replace(/\(attachment:([A-Za-z0-9]+)\)/g, function (a, id) { if (state.files[id]) files[id] = state.files[id]; return a; });
      var parent = p.parentId && inSet[p.parentId] ? shareKey(findPage(p.parentId)) : null;
      return { key: shareKey(p), parent: parent, title: p.title, body: body, created: p.created, updated: p.updated, template: p.template || undefined };
    });
    return { kind: SHARE_KIND, version: 1, exported: Date.now(),
      whole: pages.length && !pages[0].parentId && pages.length === treeOrder(space.id, null).length,
      space: { key: shareKey(space), name: space.name, color: space.color, desc: space.desc }, pages: out, files: files };
  }
  function safeName(s) { return String(s).replace(/[\\\/:*?"<>|]+/g, "_").slice(0, 80); }
  function downloadBlob(name, text, type) {
    var blob = new Blob([text], { type: type });
    var a = h("a", { href: URL.createObjectURL(blob), download: safeName(name) });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function sharePopover(anchor, space, page) {
    var kids = page ? descendants(page).length : 0;
    var withKids = kids > 0;
    var scope = null;
    if (page && kids) {
      var r1 = h("input", { type: "radio", name: "share-scope", checked: false });
      var r2 = h("input", { type: "radio", name: "share-scope", checked: true });
      r1.addEventListener("change", function () { withKids = false; });
      r2.addEventListener("change", function () { withKids = true; });
      scope = h("div", { class: "share-scope" },
        h("label", null, r2, "This page and the " + kids + (kids === 1 ? " page" : " pages") + " inside it"),
        h("label", null, r1, "Only this page"));
    }
    function pages() { return sharePages(space, page, withKids); }
    var name = page ? page.title : space.name;
    openPopover(anchor, page ? "Share page" : "Share space", h("div", null,
      scope,
      h("button", { class: "share-option", onclick: function () {
        var data = buildShare(space, pages());
        downloadBlob(name + ".docs.json", JSON.stringify(data, null, 1), "application/json");
        closePopover(); toast("Share file downloaded. The other person uses Log › Import shared docs.");
      } }, icon("doc"), h("span", null, h("b", null, "Share file"), h("span", { class: "share-hint" }, "For a co-worker who also runs " + APP_NAME + ". They import it from Log, and can import a newer copy later to update it."))),
      h("button", { class: "share-option", onclick: function () {
        downloadBlob(name + ".html", docsHtml(space, pages(), name), "text/html");
        closePopover(); toast("Web page downloaded. It opens in any browser.");
      } }, icon("book"), h("span", null, h("b", null, "Web page (.html)"), h("span", { class: "share-hint" }, "One file anyone can open in a browser and read or print. Read only."))),
      h("button", { class: "share-option", onclick: function () {
        if (page && !withKids) downloadText(page.title + ".md", pageMarkdown(page));
        else exportPagesMd(space, pages(), name);
        closePopover();
      } }, icon("desc"), h("span", null, h("b", null, "Markdown (.md)"), h("span", { class: "share-hint" }, "Plain text with Markdown formatting, for other tools.")))));
  }
  function exportPagesMd(space, pages, name) {
    var inSet = {}; pages.forEach(function (p) { inSet[p.id] = 1; });
    function depth(p) { var d = 0, c = p; while (c.parentId && inSet[c.parentId]) { d++; c = findPage(c.parentId); } return d; }
    var parts = pages.map(function (p) { return pageMarkdown(p).replace(/^# /, new Array(Math.min(depth(p) + 1, 6) + 1).join("#") + " "); });
    var head = pages.length && pages[0].parentId === null && name === space.name ? "# " + space.name + "\n\n" + (space.desc ? space.desc + "\n\n" : "") : "";
    downloadText(name + ".md", head + parts.join("\n---\n\n"));
  }

  // The Markdown styles from this app's stylesheet (light colours), for the exported web page.
  function markdownCss() {
    var out = [];
    Array.prototype.forEach.call(document.styleSheets, function (sh) {
      var rules; try { rules = sh.cssRules; } catch (e) { return; }
      Array.prototype.forEach.call(rules || [], function (r) {
        if (r.selectorText && (r.selectorText === ":root" || /\.md\b|\.callout/.test(r.selectorText))) out.push(r.cssText);
      });
    });
    return out.join("\n");
  }
  function docsHtml(space, pages, title) {
    var esc = MD.escape, inSet = {}, byTitle = {};
    pages.forEach(function (p) { inSet[p.id] = 1; byTitle[p.title.trim().toLowerCase()] = p; });
    function depth(p) { var d = 0, c = p; while (c.parentId && inSet[c.parentId]) { d++; c = findPage(c.parentId); } return d; }
    var opts = {
      readOnly: true, noCreate: true,
      resolveWiki: function (name) {
        var p = byTitle[name.trim().toLowerCase()];
        return p ? { href: "#p-" + p.id, cls: "page-ref" } : null;
      },
      resolveImage: function (u) { var m = /^attachment:(.+)$/.exec(u); return m ? (state.files[m[1]] || "") : u; },
      describeHref: function (href) { return /^#p-/.test(href) ? { cls: "page-ref" } : null; }
    };
    var nav = [], sections = [];
    pages.forEach(function (p, k) {
      var body = portableBody(p.body, inSet).replace(/\]\(#\/docs\/p\/([A-Za-z0-9]+)\)/g, function (a, key) {
        var t = pages.filter(function (x) { return shareKey(x) === key; })[0]; return t ? "](#p-" + t.id + ")" : a;
      });
      var html = MD.render(body, opts).html.replace(/(id="|href="#|data-anchor=")h-/g, "$1p" + k + "-h-");
      nav.push('<a href="#p-' + p.id + '" style="padding-left:' + (depth(p) * 14 + 10) + 'px">' + esc(p.title) + "</a>");
      sections.push('<section class="page" id="p-' + p.id + '"><h1 class="title">' + esc(p.title) + '</h1><div class="meta">Last updated ' +
        esc(fmtTime(p.updated)) + '</div><div class="md">' + html + '</div><a class="top" href="#top">Back to top</a></section>');
    });
    var whole = title === space.name;
    return "<!DOCTYPE html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
      "<title>" + esc(title) + "</title><style>\n" + markdownCss() + "\n" +
      "*{box-sizing:border-box}body{margin:0;font:15px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:var(--text);background:var(--page)}" +
      ".wrap{display:flex;min-height:100vh}.side{width:260px;flex:0 0 260px;background:var(--surface);border-right:1px solid var(--border);padding:20px 10px;position:sticky;top:0;height:100vh;overflow-y:auto}" +
      ".side .space{display:flex;gap:8px;align-items:center;font-weight:700;font-size:16px;padding:0 10px 14px}.side .badge{width:24px;height:24px;border-radius:6px;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:13px}" +
      ".side a{display:block;color:var(--text);text-decoration:none;padding:4px 10px;border-radius:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.side a:hover{background:var(--hover-strong)}" +
      "main{flex:1;min-width:0;padding:24px 40px 80px}.page{max-width:860px;margin:0 auto 56px;padding-bottom:32px;border-bottom:1px solid var(--border)}" +
      ".title{font-size:30px;line-height:1.2;margin:8px 0 4px}.meta{color:var(--text-faint);font-size:13px;margin-bottom:18px}.top{font-size:12px;color:var(--text-faint);display:inline-block;margin-top:16px}" +
      ".intro{max-width:860px;margin:0 auto 32px;color:var(--text-subtle)}.intro h1{color:var(--text);margin:0 0 6px}.foot{max-width:860px;margin:0 auto;color:var(--text-faint);font-size:12px}" +
      ".md .wiki-link.missing{color:var(--text-subtle);border:0}" +
      "@media(max-width:800px){.wrap{display:block}.side{position:static;width:auto;height:auto;border-right:0;border-bottom:1px solid var(--border)}main{padding:16px}}" +
      "@media print{.side,.top{display:none}main{padding:0}.page{page-break-after:always;border:0}}\n</style></head><body id=\"top\"><div class=\"wrap\">" +
      "<nav class=\"side\"><div class=\"space\"><span class=\"badge\" style=\"background:" + esc(space.color) + "\">" + esc((space.name.trim()[0] || "?").toUpperCase()) + "</span>" + esc(space.name) + "</div>" + nav.join("") + "</nav>" +
      "<main>" + (whole ? "<div class=\"intro\"><h1>" + esc(space.name) + "</h1>" + (space.desc ? "<div class=\"md\">" + MD.render(space.desc, opts).html + "</div>" : "") + "</div>" : "") +
      sections.join("") + "<div class=\"foot\">Exported from " + esc(LOG_NAME) + " on " + esc(fmtTime(Date.now())) + ".</div></main></div></body></html>\n";
  }

  // ---------- importing a share file
  function importSharePicker(anchor, targetSpace) {
    var inp = h("input", { type: "file", accept: ".json,application/json" });
    inp.addEventListener("change", function () {
      var f = inp.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var data = null;
        try { data = JSON.parse(r.result); } catch (e) { data = null; }
        if (data && Array.isArray(data.boards)) { alert("That is a full backup of boards. Use the board menu › Import boards from JSON instead."); return; }
        if (!data || data.kind !== SHARE_KIND || !Array.isArray(data.pages) || !data.space) { alert("That file is not a " + LOG_NAME + " share file."); return; }
        importShareDialog(anchor, data, targetSpace);
      };
      r.readAsText(f);
    });
    inp.click();
  }
  function importShareDialog(anchor, data, targetSpace) {
    var pages = data.pages.filter(function (p) { return p && p.key && typeof p.title === "string"; });
    var matched = pages.filter(function (p) { return pageByShareKey(p.key); });
    var sameSpace = state.spaces.filter(function (s) { return !s.archived && shareKey(s) === data.space.key; })[0] || null;
    var mode = matched.length ? "update" : "new";
    var defaultTarget = targetSpace ? targetSpace.id : sameSpace ? sameSpace.id : data.whole ? "__new" : (openSpaces()[0] ? openSpaces()[0].id : "__new");
    var spaceSel = h("select", null,
      h("option", { value: "__new" }, "A new space called “" + data.space.name + "”"),
      openSpaces().map(function (s) { return h("option", { value: s.id }, s.name); }));
    spaceSel.value = defaultTarget;
    var targetBox = h("div", null, h("label", { class: "field-label" }, matched.length ? "Put copies in" : "Put the pages in"), spaceSel);
    var body = h("div", null,
      h("p", { class: "share-summary" }, h("b", null, pages.length + (pages.length === 1 ? " page" : " pages")), " from “" + data.space.name + "”" +
        (data.exported ? ", shared " + fmtTime(data.exported) : "") + "."));
    if (matched.length) {
      var ru = h("input", { type: "radio", name: "imp-mode", checked: true });
      var rc = h("input", { type: "radio", name: "imp-mode" });
      ru.addEventListener("change", function () { mode = "update"; targetBox.style.display = "none"; });
      rc.addEventListener("change", function () { mode = "copy"; targetBox.style.display = ""; });
      targetBox.style.display = "none";
      body.appendChild(h("div", { class: "share-scope" },
        h("p", { class: "muted" }, "You already have " + matched.length + " of these pages from an earlier import."),
        h("label", null, ru, "Update them (the old text is kept in each page’s history) and add any new pages"),
        h("label", null, rc, "Import a separate copy")));
    }
    body.appendChild(targetBox);
    body.appendChild(h("div", { class: "actions" }, h("button", { class: "btn-primary", onclick: function () {
      var res = applyShare(data, pages, mode, spaceSel.value);
      closePopover(); scheduleSave();
      go(res.first ? "#/docs/p/" + res.first : "#/docs/s/" + res.spaceId);
      toast((res.added ? res.added + " page(s) added" : "") + (res.added && res.updated ? ", " : "") + (res.updated ? res.updated + " updated" : "") +
        (!res.added && !res.updated ? "Nothing new to import" : "") + ".");
    } }, "Import")));
    openPopover(anchor, "Import shared docs", body);
  }
  function applyShare(data, pages, mode, target) {
    var keep = mode !== "copy";   // keep the link to the original pages so a newer share file can update them
    // pictures: reuse the same id unless it is already used by a different picture
    var fileMap = {};
    Object.keys(data.files || {}).forEach(function (id) {
      var url = data.files[id];
      if (typeof url !== "string" || !/^data:image\//.test(url)) return;
      var nid = state.files[id] && state.files[id] !== url ? uid() : id;
      state.files[nid] = url; fileMap[id] = nid;
    });
    var space = null;
    if (mode === "update") {
      var first = pages.map(function (p) { return pageByShareKey(p.key); }).filter(Boolean)[0];
      space = findSpace(first.spaceId);
    } else if (target === "__new" || !findSpace(target)) {
      space = newSpace(data.space.name, data.space.color || SPACE_COLORS[0]);
      space.desc = data.space.desc || "";
      if (keep) space.shareId = data.space.key;
    } else space = findSpace(target);

    var keyToId = {}, created = [], updated = 0, now = Date.now();
    pages.forEach(function (sp) {
      var local = mode === "update" ? pageByShareKey(sp.key) : null;
      if (local) { keyToId[sp.key] = local.id; return; }
      var parentId = sp.parent && keyToId[sp.parent] ? keyToId[sp.parent] : null;
      var p = newPage(space.id, parentId, sp.title || "Untitled page", "");
      p.created = sp.created || now;
      if (keep) p.shareId = sp.key;
      p.template = !!sp.template;
      keyToId[sp.key] = p.id; created.push({ page: p, src: sp });
    });
    function localBody(b) {
      return String(b || "")
        .replace(/\(attachment:([A-Za-z0-9]+)\)/g, function (a, id) { return fileMap[id] ? "(attachment:" + fileMap[id] + ")" : a; })
        .replace(/\]\(#\/docs\/p\/([A-Za-z0-9]+)\)/g, function (a, key) {
          var id = keyToId[key] || (pageByShareKey(key) || {}).id; return id ? "](#/docs/p/" + id + ")" : a;
        });
    }
    created.forEach(function (c) { c.page.body = localBody(c.src.body); c.page.updated = c.src.updated || now; });
    if (mode === "update") {
      pages.forEach(function (sp) {
        var p = pageByShareKey(sp.key);
        if (!p || created.some(function (c) { return c.page === p; })) return;
        var nb = localBody(sp.body), nt = sp.title || p.title;
        if (nb === p.body && nt === p.title) return;
        p.history.unshift({ ts: p.updated, title: p.title, body: p.body });
        if (p.history.length > MAX_HISTORY) p.history.length = MAX_HISTORY;
        p.title = nt; p.body = nb; p.updated = now; updated++;
      });
    }
    created.forEach(function (c) { if (c.page.parentId) setTreeOpen(c.page.parentId, true); });
    var firstPage = pages.length ? keyToId[pages[0].key] : null;
    return { spaceId: space.id, added: created.length, updated: updated, first: data.whole ? null : firstPage };
  }

  // ---------- pages on a card
  function buildCardDocs(card) {
    var pages = pagesForCard(card.id);
    if (!pages.length) return null;
    return h("div", { class: "section" },
      h("div", { class: "section-head" }, h("div", { class: "sec-icon", html: ICONS.doc }), h("h3", null, "Log pages"),
        h("button", { class: "btn", onclick: function (e) { cardDocsPopover(e.currentTarget, card); } }, "Add page")),
      h("div", { class: "section-body" }, pages.map(function (p) {
        var s = findSpace(p.spaceId), explicit = p.cardIds.indexOf(card.id) >= 0;
        return h("div", { class: "rel-row doc-row" },
          h("span", { class: "rel-doc", html: ICONS.doc }),
          h("a", { class: "rel-title", onclick: function () { go("#/docs/p/" + p.id); } }, p.title),
          h("span", { class: "rel-where" }, (s ? s.name : "") + " · " + timeAgo(p.updated)),
          explicit ? h("button", { class: "icon-btn", title: "Unlink page", onclick: function () { p.cardIds.splice(p.cardIds.indexOf(card.id), 1); refreshModal(); } }, icon("close"))
            : h("span", { class: "rel-note", title: "The page mentions this card" }, "mentions"));
      })));
  }
  function cardDocsPopover(anchor, card) {
    var spaces = openSpaces();
    var spaceSel = h("select", null, spaces.map(function (s) { return h("option", { value: s.id }, s.name); }));
    var q = h("input", { class: "text-input", placeholder: "Search pages by title…" });
    var results = h("div", { class: "pick-results" });
    function draw() {
      results.innerHTML = "";
      var t = q.value.trim().toLowerCase();
      var list = livePages().filter(function (p) { return p.cardIds.indexOf(card.id) < 0 && (!t || p.title.toLowerCase().indexOf(t) >= 0); })
        .sort(function (a, b) { return b.updated - a.updated; });
      if (!list.length) { results.appendChild(h("p", { class: "muted" }, "No matching pages.")); return; }
      list.slice(0, 40).forEach(function (p) {
        var s = findSpace(p.spaceId);
        results.appendChild(h("button", { class: "pick-item", onclick: function () { p.cardIds.push(card.id); closePopover(); refreshModal(); } },
          h("div", { class: "pick-title" }, p.title), h("div", { class: "pick-where" }, s ? s.name : "")));
      });
    }
    q.addEventListener("input", draw); draw();
    openPopover(anchor, "Log page", h("div", null,
      h("label", { class: "field-label", style: { marginTop: 0 } }, "Write a new page for this card"),
      spaces.length ? spaceSel : null,
      h("button", { class: "btn-primary", style: { width: "100%", justifyContent: "center", marginTop: "6px" }, onclick: function () {
        var sid = spaces.length ? spaceSel.value : newSpace("Notes", SPACE_COLORS[0]).id;
        var f = findCard(card.id);
        var p = newPage(sid, null, card.title, "Notes for the card [" + card.title.replace(/[\[\]]/g, "") + "](" + cardHref(f) + ").\n\n");
        p.cardIds.push(card.id);
        closePopover(); scheduleSave(); go("#/docs/p/" + p.id + "/edit");
      } }, icon("plus"), "Create page"),
      h("label", { class: "field-label" }, "Or link a page you already have"), q, results));
    setTimeout(function () { q.focus(); }, 0);
  }

  // ---------- starter content
  function starterDocs(welcomeCard, boardId) {
    var s = { id: uid(), name: "Getting started", color: SPACE_COLORS[0], desc: "Start here. These pages show what Cairn Log can do. Change them or delete them whenever you like.", created: Date.now(), archived: false };
    var now = Date.now();
    function pg(title, body, parentId) {
      return { id: uid(), spaceId: s.id, parentId: parentId || null, title: title, body: body, created: now, updated: now, cardIds: [], history: [], deleted: 0 };
    }
    var cardLine = welcomeCard ? "- This page is linked to the card [" + welcomeCard.title + "](#/b/" + boardId + "/c/" + welcomeCard.id + "). Open that card and you will see this page listed on it.\n" : "";
    var welcome = pg("Welcome to Cairn Log",
      "Cairn Log is where your notes and documentation live, right next to your boards in Cairn Stack. Everything is written in **Markdown** and saved in the same data file as your boards.\n\n" +
      "[TOC]\n\n## Spaces and pages\n\n- A **space** holds a set of pages, for example one per team or project.\n- Pages can sit **inside other pages**. Drag pages in the left-hand tree to reorder them or nest them.\n- Every page keeps its **history**, so you can compare or restore an earlier version.\n\n" +
      "## Writing\n\nClick **Edit** (or press **E**) to change a page. You type Markdown on the left and see the result on the right. It saves as you type.\n\n" +
      "> [!TIP]\n> Paste a screenshot straight into the editor to add a picture.\n\n" +
      "## Linking to your boards\n\n" + cardLine +
      "- In the editor, the card button adds a link to any card. The link shows which list the card is in, and is crossed out once it is done.\n" +
      "- On a card, **Log page** creates a page for that card or links an existing one.\n\n" +
      "## Try it\n\n- [x] Open this page\n- [ ] Tick this box (it saves straight away)\n- [ ] Read the [[Markdown guide]]\n- [ ] Create your own space from **All spaces**\n");
    var guide = pg("Markdown guide",
      "A quick reference. The left column is what you type, the right is what you get.\n\n" +
      "| You type | You get |\n| --- | --- |\n| `**bold**` | **bold** |\n| `*italic*` | *italic* |\n| `~~struck~~` | ~~struck~~ |\n| `` `code` `` | `code` |\n| `[link](https://example.com)` | [link](https://example.com) |\n| `[[Welcome to Cairn Log]]` | [[Welcome to Cairn Log]] |\n\n" +
      "## Headings\n\n```\n# Biggest heading\n## Section heading\n### Smaller heading\n```\n\n" +
      "## Lists\n\n```\n- Bullet\n  - Indented bullet\n1. Numbered\n- [ ] Task to do\n- [x] Task done\n```\n\n- Bullet\n  - Indented bullet\n1. Numbered\n\n- [ ] Task to do\n- [x] Task done\n\n" +
      "## Callout boxes\n\n```\n> [!NOTE]\n> Useful information.\n```\n\n> [!NOTE]\n> Useful information.\n\n> [!WARNING]\n> Something to be careful about.\n\n" +
      "## Tables\n\n```\n| Name | Role |\n| --- | --- |\n| Sam | Lead |\n```\n\n" +
      "## Code blocks\n\nPut three back-ticks on the lines before and after:\n\n```\nCopy-Item report.xlsx \\\\server\\share\\\n```\n\n" +
      "## Other\n\n- `---` on its own line draws a divider.\n- `[TOC]` on its own line shows a table of contents built from the headings.\n- `> text` makes a quote.\n", welcome.id);
    var notes = pg("Meeting notes", "Keep one page per meeting inside this page.\n\n## Template\n\n```\n## Attendees\n- \n\n## Agenda\n1. \n\n## Decisions\n- \n\n## Actions\n- [ ] \n```\n");
    var first = pg("Example: project kickoff",
      "## Attendees\n- Me\n\n## Agenda\n1. Goals\n2. Timeline\n\n## Decisions\n- Track the work on the **Welcome board**.\n\n## Actions\n- [ ] Write up the goals\n- [x] Set up the board\n", notes.id);
    if (welcomeCard) welcome.cardIds = [welcomeCard.id];
    return { spaces: [s], pages: [welcome, guide, notes, first] };
  }

  // ---------- templates (boards and Log pages)
  // A template is an ordinary board or page with template: true, so it shares and backs up like any other.
  function boardFromTemplate(t, title) {
    var b = JSON.parse(JSON.stringify(t));
    b.id = uid(); b.title = title; b.template = false; b.starred = false; b.created = Date.now();
    b.lists = b.lists.filter(function (l) { return !l.archived; });
    b.lists.forEach(function (l) { l.id = uid(); l.cards = l.cards.filter(function (c) { return !c.archived; }); });
    var listMap = {}; t.lists.forEach(function (l, i) { if (b.lists[i]) listMap[l.id] = b.lists[i].id; });
    if (b.rules && b.rules.tasksDoneList) b.rules.tasksDoneList = listMap[b.rules.tasksDoneList] || "";
    if (b.intake) b.intake.listId = listMap[b.intake.listId] || "";
    reidCards([b], true);
    return b;
  }
  function saveAsTemplate(board) {
    var t = boardFromTemplate(board, board.title + " template");
    t.template = true;
    t.lists.forEach(function (l) { l.cards.forEach(function (c) {
      c.comments = []; c.due = ""; c.start = ""; c.dueComplete = false; c.mine = false; delete c.doneAt; delete c.ruleMoved;
      c.checklists.forEach(function (cl) { cl.items.forEach(function (i) { i.done = false; i.due = ""; }); });
    }); });
    state.boards.push(t); closePopover(); scheduleSave(); go("#/b/" + t.id);
    toast("Template saved. Change it here; new boards can start from it.");
  }
  var MEETING_TEMPLATE = { title: "Meeting notes {date}", body: "**Date:** {date}  \n**Attendees:** \n\n## Agenda\n1. \n\n## Notes\n\n\n" +
    "## Decisions\n- \n\n## Action items\n_One per line. Add @2026-01-31 for a due date and @me for " + CAMP_NAME + ", then click \u201cMake cards\u201d._\n- [ ] \n" };
  function pageTemplatePopover(anchor, spaceId, parentId) {
    var today = new Date(), date = MONTHS[today.getMonth()] + " " + today.getDate() + ", " + today.getFullYear();
    function fill(s) { return s.replace(/\{date\}/g, date); }
    function make(t) {
      var p = newPage(spaceId, parentId, fill(t.title), fill(t.body));
      closePopover(); scheduleSave(); go("#/docs/p/" + p.id + "/edit");
    }
    var mine = livePages().filter(function (p) { return p.template; });
    openPopover(anchor, "Create from template", h("div", null,
      h("button", { class: "menu-item", onclick: function () { make({ title: "Untitled page", body: "" }); } }, "Blank page"),
      mine.some(function (p) { return /^meeting notes/i.test(p.title); }) ? null :
        h("button", { class: "menu-item", onclick: function () { make(MEETING_TEMPLATE); } }, "Meeting notes (with action items)"),
      mine.map(function (p) { return h("button", { class: "menu-item", onclick: function () { make(p); } }, p.title); }),
      h("p", { class: "muted small" }, "Make your own: open a page, then ··· › Use as a template. {date} becomes today's date.")));
  }

  // ---------- meeting notes to cards: open "- [ ] " lines on a page become cards linked to it
  function newActionItems(page) {
    var have = {}, out = [], re = /^[ \t]*[-*+][ \t]+\[ \][ \t]+(.*\S)/gm, m;
    page.cardIds.forEach(function (id) { var f = findCard(id); if (f) have[f.card.title.toLowerCase()] = 1; });
    while ((m = re.exec(page.body))) {
      var c = newCard(""), t = m[1], d = /(^|\s)@(\d{4}-\d{2}-\d{2})\b/.exec(t);
      if (d) { c.due = d[2] + "T17:00"; t = t.replace(d[0], d[1]); }
      if (/(^|\s)@me\b/i.test(t)) { c.mine = true; t = t.replace(/(^|\s)@me\b/i, "$1"); }
      c.title = t.replace(/\s+/g, " ").trim();
      if (c.title && !have[c.title.toLowerCase()]) { have[c.title.toLowerCase()] = 1; out.push(c); }
    }
    return out;
  }
  var notesDest = null;
  function notesToCardsPopover(anchor, page) {
    var items = newActionItems(page);
    var last = notesDest && findBoard(notesDest.boardId), dest = destinationPicker(last || state.boards.filter(function (b) { return !b.archived && !b.template; })[0],
      last ? findList(last, notesDest.listId) : null, null);
    $all("option", dest.el).forEach(function (o) { o.textContent = o.textContent.replace(" (current)", ""); });
    var boxes = items.map(function (c) {
      var cb = h("input", { type: "checkbox", checked: true });
      return { card: c, cb: cb, el: h("label", { class: "notes-item" }, cb, h("span", null, c.title),
        c.due ? h("span", { class: "notes-meta" }, fmtDue(c.due)) : null, c.mine ? h("span", { class: "notes-meta" }, "me") : null) };
    });
    openPopover(anchor, "Make cards from action items", h("div", null,
      h("div", { class: "notes-list" }, boxes.map(function (b) { return b.el; })),
      dest.el,
      h("div", { class: "actions" }, h("button", { class: "btn-primary", onclick: function () {
        var d = dest.value(); if (!d.list) return;
        var picked = boxes.filter(function (b) { return b.cb.checked; });
        picked.forEach(function (b, i) { insertAtVisible(d.list, b.card, d.pos + i); page.cardIds.push(b.card.id); });
        notesDest = { boardId: d.board.id, listId: d.list.id };
        closePopover(); commit();
        toast(picked.length + (picked.length === 1 ? " card" : " cards") + " added to " + d.board.title + " › " + d.list.title + ". They are linked to this page.");
      } }, "Create cards"))), { wide: true });
  }

  // ---------- Cairn Ranger: small per-board rules, checked after every change and once an hour
  // board.rules = { doneDue: bool, tasksDoneList: listId, archiveDays: n }. card.doneAt marks when it reached a done list.
  function runRules() {
    var now = Date.now(), archived = 0, changed = false;
    state.boards.forEach(function (b) {
      var r = b.rules; if (!r || b.archived || b.template) return;
      var target = r.tasksDoneList ? findList(b, r.tasksDoneList) : null;
      if (target && target.archived) target = null;
      b.lists.forEach(function (l) {
        if (l.archived) return;
        var inDone = isDoneList(l);
        l.cards.slice().forEach(function (c) {
          if (c.archived) return;
          if (inDone && !c.doneAt) { c.doneAt = now; changed = true; if (r.doneDue && c.due && !c.dueComplete) c.dueComplete = true; }
          else if (!inDone && c.doneAt) { delete c.doneAt; changed = true; }
          if (r.archiveDays && c.doneAt && now - c.doneAt >= r.archiveDays * 86400000) { c.archived = true; archived++; changed = true; return; }
          if (!target || l === target) return;
          var items = [].concat.apply([], c.checklists.map(function (cl) { return cl.items; }));
          var all = items.length && items.every(function (i) { return i.done; });
          if (all && !c.ruleMoved) { l.cards.splice(l.cards.indexOf(c), 1); target.cards.unshift(c); c.ruleMoved = true; changed = true; }
          else if (!all && c.ruleMoved) { delete c.ruleMoved; changed = true; }
        });
      });
    });
    if (archived) setTimeout(function () { toast(RANGER_NAME + " archived " + archived + (archived === 1 ? " done card." : " done cards.")); }, 0);
    return changed;
  }
  function rulesPopover(anchor, board) {
    var r = board.rules || {}, lists = board.lists.filter(function (l) { return !l.archived; });
    var doneDue = h("input", { type: "checkbox", checked: r.doneDue });
    var moveOn = h("input", { type: "checkbox", checked: !!r.tasksDoneList });
    var moveTo = h("select", null, lists.map(function (l) { return h("option", { value: l.id, selected: l.id === r.tasksDoneList || (!r.tasksDoneList && isDoneList(l)) }, l.title); }));
    var archOn = h("input", { type: "checkbox", checked: !!r.archiveDays });
    var days = h("input", { type: "number", class: "text-input rule-days", min: 1, max: 365, value: r.archiveDays || 7 });
    function save() {
      var n = Math.max(1, Math.min(365, parseInt(days.value, 10) || 7));
      var nr = { doneDue: doneDue.checked, tasksDoneList: moveOn.checked ? moveTo.value : "", archiveDays: archOn.checked ? n : 0 };
      if (nr.doneDue || nr.tasksDoneList || nr.archiveDays) board.rules = nr;
      else { delete board.rules; board.lists.forEach(function (l) { l.cards.forEach(function (c) { delete c.doneAt; delete c.ruleMoved; }); }); }
      commit();
    }
    [doneDue, moveOn, moveTo, archOn, days].forEach(function (el) { el.addEventListener("change", save); });
    var doneLists = lists.filter(isDoneList).map(function (l) { return l.title; });
    openPopover(anchor, RANGER_NAME + ": board rules", h("div", { class: "rules" },
      h("label", { class: "rule" }, moveOn, h("span", null, "When every task on a card is ticked, move it to ", moveTo)),
      h("label", { class: "rule" }, doneDue, h("span", null, "When a card reaches a done list, mark its due date complete")),
      h("label", { class: "rule" }, archOn, h("span", null, "Archive cards that have been in a done list for ", days, " days")),
      h("p", { class: "muted small" }, doneLists.length ? "Done lists here: " + doneLists.join(", ") + "." :
        "A done list is one with Done, Complete, Closed or Finished in its name. This board has none yet."),
      h("p", { class: "muted small" }, "Rules run whenever something changes, and once an hour while " + APP_NAME + " is open. Archived cards can be restored from Archive.")), { wide: true });
  }

  // ---------- small tools that live in their own file and load the first time they are used
  var tools = {}, toolFiles = { trailhead: "trailhead.js" };
  function loadTool(name, done) {
    if (tools[name]) { done(tools[name]); return; }
    var sc = document.createElement("script");
    sc.src = toolFiles[name];
    sc.onload = function () { if (tools[name]) done(tools[name]); };
    sc.onerror = function () { setStatus("Could not load " + toolFiles[name] + ". Is the " + APP_NAME + " window still running?", true); };
    document.body.appendChild(sc);
  }

  // ---------- My Work, Calendar, Timeline and Backup pages
  // Their code lives in separate files (planner.js, backup.js) that the browser only loads
  // the first time one of these pages is opened, so the boards and docs stay as light as before.
  var EXTRA_TITLES = { mywork: "My Work | " + CAMP_NAME, calendar: "Calendar | " + TRAIL_NAME, timeline: "Timeline | " + TRAIL_NAME, backup: "Backup and restore | " + CACHE_NAME, tables: "Tables | " + PACK_NAME };
  var EXTRA_FILES = { mywork: ["planner.js"], calendar: ["ics.js", "planner.js"], timeline: ["ics.js", "planner.js"], backup: ["backup.js"], tables: ["pack.js"] };
  var extraViews = {};      // filled in by the extra files: extraViews[view](api) returns the page element
  var extraLoading = {}, extraLoaded = {};
  function isExtraRoute() { return !!EXTRA_TITLES[route.view]; }
  function extraHash(view, date) { return "#/" + view + (date ? "/" + date : ""); }
  function renderExtra() {
    var fn = extraViews[route.view], files = EXTRA_FILES[route.view];
    // A file counts as loaded once it has run (the preview build includes them in the page already).
    var missing = files.filter(function (f) { return !extraLoaded[f] && !(f === "ics.js" ? window.CairnICS : fn); });
    if (fn && !missing.length) {
      try { return fn(api); }
      catch (e) { console.error(e); return h("div", { class: "extra-scroll" }, h("p", { class: "extra-msg" }, "Something went wrong showing this page: " + e.message)); }
    }
    // Load the files one after another, in order, then show the page.
    var file = missing[0];
    if (file && !extraLoading[file]) {
      extraLoading[file] = true;
      var sc = document.createElement("script");
      sc.src = file;
      sc.onload = function () { extraLoaded[file] = true; if (isExtraRoute()) render(); };
      sc.onerror = function () { extraLoading[file] = false; setStatus("Could not load " + file + ". Is the " + APP_NAME + " window still running?", true); };
      document.body.appendChild(sc);
    }
    return h("div", { class: "extra-scroll" }, h("p", { class: "extra-msg" }, "Loading\u2026"));
  }
  // What the extra files may use. They never keep their own copy of the data.
  var api = {
    registerView: function (name, fn) { extraViews[name] = fn; },
    registerTool: function (name, fn) { tools[name] = fn; },
    get state() { return state; },
    get route() { return route; },
    get useLocal() { return useLocal; },
    PREVIEW: PREVIEW, APP_NAME: APP_NAME, STACK_NAME: STACK_NAME, LOG_NAME: LOG_NAME, CAMP_NAME: CAMP_NAME, TRAIL_NAME: TRAIL_NAME, CACHE_NAME: CACHE_NAME, PACK_NAME: PACK_NAME, TRAILHEAD_NAME: TRAILHEAD_NAME, MONTHS: MONTHS, ICONS: ICONS,
    h: h, $: $, $all: $all, icon: icon, uid: uid, pad: pad, ymd: ymd, go: go, render: render, commit: commit,
    scheduleSave: scheduleSave, setStatus: setStatus, toast: toast, openPopover: openPopover, closePopover: closePopover,
    findCard: findCard, findBoard: findBoard, findList: findList, safeName: safeName,
    allCards: function () { return allCards().filter(function (x) { return !x.board.template; }); }, isCardDone: isCardDone, isDoneList: isDoneList,
    labelHex: labelHex, isDarkLabel: isDarkLabel, colorName: colorName, parseDue: parseDue, fmtDue: fmtDue,
    dueState: dueState, taskDueState: taskDueState, bgCss: bgCss, newCard: newCard, openCard: openCard,
    extraHash: extraHash, normalize: normalize, mergeData: mergeData, downloadBlob: downloadBlob, timeAgo: timeAgo,
    replaceState: function (data) { state = normalize(data); purgeRefs(); filterText = ""; scheduleSave(); },
    flushSave: function () { clearTimeout(saveTimer); doSave(); }
  };
  window.CairnExtras = function (register) { register(api); };

  // ---------- light / dark theme
  var THEME_KEY = "cairn-theme";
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
  $("#nav-boards").addEventListener("click", function () { go("#/"); });
  $("#nav-docs").addEventListener("click", function () { go("#/docs"); });
  $("#nav-mywork").addEventListener("click", function () { go("#/mywork"); });
  $("#nav-calendar").addEventListener("click", function () { go(route.view === "timeline" ? "#/timeline" : "#/calendar"); });
  $("#nav-pack").addEventListener("click", function () { go("#/tables"); });
  $("#backup-btn").addEventListener("click", function () { go("#/backup"); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "e" && e.key !== "E" || e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable || currentPopover) return;
    if (route.view === "page" && !route.mode) { var p = findPage(route.pageId); if (p && !p.deleted) { e.preventDefault(); go("#/docs/p/" + p.id + "/edit"); } }
  });

  function start(data) {
    state = normalize(data);
    if (runRules()) scheduleSave();
    setInterval(function () { if (runRules()) { scheduleSave(); render(); } }, 3600000);
    parseHash();
    render();
  }
  if (PREVIEW) { start(window.CAIRN_PREVIEW_DATA || null); setStatus("Preview \u2013 changes are not saved"); return; }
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
