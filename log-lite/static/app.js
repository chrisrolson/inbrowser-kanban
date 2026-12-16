/* Cairn Log Lite - team notes and running documentation. Plain JavaScript, no libraries.
   The docs part of Cairn on its own, without boards or cards. Sharing/exporting and the
   Team folder page live in share.js and team.js, which load the first time they are used. */
(function () {
  "use strict";

  var ICONS = {
    desc: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 5h16v2H4zm0 4h16v2H4zm0 4h16v2H4zm0 4h10v2H4z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
    restore: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 2h13v-4"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></svg>'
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
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtTime(ts) {
    var d = new Date(ts);
    var hr = d.getHours(), ap = hr >= 12 ? "PM" : "AM"; hr = hr % 12 || 12;
    return MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() + ", " + hr + ":" + pad(d.getMinutes()) + " " + ap;
  }
  function fmtDate(ts) { return fmtTime(ts).replace(/, \d+:\d+ [AP]M$/, ""); }
  function timeAgo(ts) {
    var s = Math.round((Date.now() - ts) / 1000);
    if (s < 45) return "just now";
    if (s < 90) return "1 minute ago";
    if (s < 3600) return Math.round(s / 60) + " minutes ago";
    if (s < 5400) return "1 hour ago";
    if (s < 86400) return Math.round(s / 3600) + " hours ago";
    if (s < 172800) return "yesterday";
    if (s < 7 * 86400) return Math.round(s / 86400) + " days ago";
    return fmtDate(ts);
  }

  // ------------------------------------------------------------------ data
  var LOG_NAME = "Cairn Log";
  var PREVIEW = !!window.CAIRN_PREVIEW;
  var useLocal = PREVIEW;  // true when the page was opened without the Python server
  var LS_KEY = "cairn-log-lite-data";
  var NAME_KEY = "cairn-log-name";
  var MD = window.CairnMarkdown;
  var SPACE_COLORS = ["#0e7c74", "#3d5a80", "#b5651d", "#2e7d4f", "#a23b3b", "#6b4f9e", "#c0567f", "#2f8fae", "#5f6b69"];
  var MAX_HISTORY = 50;
  var TREE_KEY = "cairn-log-tree";
  var state = null;
  var myName = "";
  try { myName = localStorage.getItem(NAME_KEY) || ""; } catch (e) {}

  function normalize(data) {
    // Anything else in the file (for example boards, if it is a full Cairn data file) is kept as it is.
    if (!data || typeof data !== "object" || Array.isArray(data)) data = {};
    if (!Array.isArray(data.spaces)) {
      var starter = starterDocs();
      data.spaces = starter.spaces; data.pages = (Array.isArray(data.pages) ? data.pages : []).concat(starter.pages);
    }
    data.version = data.version || 1;
    data.pages = Array.isArray(data.pages) ? data.pages : [];
    data.files = data.files && typeof data.files === "object" && !Array.isArray(data.files) ? data.files : {};
    data.spaces.forEach(function (s) {
      s.id = s.id || uid(); s.name = s.name || "Untitled space"; s.color = s.color || SPACE_COLORS[0];
      s.desc = s.desc || ""; s.archived = !!s.archived; s.created = s.created || Date.now();
    });
    data.pages.forEach(function (p) {
      p.id = p.id || uid(); p.title = p.title || "Untitled page"; p.body = typeof p.body === "string" ? p.body : "";
      p.parentId = p.parentId || null;
      p.history = Array.isArray(p.history) ? p.history : []; p.deleted = p.deleted || 0; p.template = !!p.template;
      p.created = p.created || Date.now(); p.updated = p.updated || p.created;
    });
    return data;
  }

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
      created: now, updated: now, history: [], deleted: 0 };
    if (myName) p.by = myName;
    state.pages.push(p);
    return p;
  }
  function newSpace(name, color) {
    var s = { id: uid(), name: name, color: color || SPACE_COLORS[0], desc: "", created: Date.now(), archived: false };
    state.spaces.push(s);
    return s;
  }
  function spaceBadge(s, big) {
    return h("span", { class: "space-badge" + (big ? " big" : ""), style: { background: s.color } }, (s.name.trim()[0] || "?").toUpperCase());
  }
  // Remove pictures that no page or space description uses any more.
  function purgeFiles() {
    var text = state.pages.map(function (p) { return p.body + p.history.map(function (v) { return v.body; }).join(""); }).join("\n") +
      state.spaces.map(function (s) { return s.desc; }).join("\n");
    Object.keys(state.files).forEach(function (id) { if (text.indexOf("attachment:" + id) < 0) delete state.files[id]; });
  }

  // ------------------------------------------------------------------ team sync
  // Several people can save into one shared data file. Each browser remembers a fingerprint of
  // every page and space as it last saw them on disk ("base"). When the file has changed in the
  // meantime, the two versions are merged one page at a time: whoever changed a page wins, and if
  // both changed the same page the newer one wins and the other is kept in the page's history.
  var rev = "", base = null;
  function fp(obj) {  // small fast fingerprint of an object (cyrb53)
    var str = JSON.stringify(obj), h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
  }
  function snapshot(data) {
    var b = { s: {}, p: {}, so: "", po: "" };
    data.spaces.forEach(function (x) { b.s[x.id] = fp(x); });
    data.pages.forEach(function (x) { b.p[x.id] = fp(x); });
    b.so = data.spaces.map(function (x) { return x.id; }).join(",");
    b.po = data.pages.map(function (x) { return x.id; }).join(",");
    return b;
  }
  var conflicts = 0, editedElsewhere = false, editorText = null;
  function mergeList(local, remote, baseMap, baseOrder, isPage) {
    var lm = {}, rm = {}, ids = [], seen = {};
    local.forEach(function (x) { lm[x.id] = x; });
    remote.forEach(function (x) { rm[x.id] = x; });
    var localOrder = local.map(function (x) { return x.id; });
    var first = localOrder.join(",") === baseOrder ? remote : local, second = first === local ? remote : local;
    first.concat(second).forEach(function (x) { if (!seen[x.id]) { seen[x.id] = 1; ids.push(x.id); } });
    var out = [];
    ids.forEach(function (id) {
      var L = lm[id], R = rm[id], b = baseMap[id];
      var l = L && fp(L), r = R && fp(R), pick;
      if (!L) pick = b === undefined || r !== b ? R : null;           // new there, or I deleted it and they did not change it
      else if (!R) pick = b === undefined || l !== b ? L : null;      // new here, or they deleted it and I did not change it
      else if (l === r || r === b) pick = L;
      else if (l === b) pick = Object.assign(L, R);                   // only they changed it (keep the same object for open views)
      else pick = isPage ? resolve(L, R) : L;
      if (pick) out.push(pick);
      if (isPage && editSession && editSession.pageId === id && pick === L && L.body !== editorText) editedElsewhere = true;
    });
    return out;
  }
  function resolve(L, R) {
    // Both people changed this page: the newer change stays on top, the other goes into the history.
    var keepLocal = (L.updated || 0) >= (R.updated || 0);
    var win = keepLocal ? L : R, lose = keepLocal ? R : L;
    var hist = win.history.slice(), have = {};
    hist.forEach(function (v) { have[v.ts + "|" + v.title + "|" + v.body.length] = 1; });
    (lose.history || []).forEach(function (v) { if (!have[v.ts + "|" + v.title + "|" + v.body.length]) hist.push(v); });
    if (lose.body !== win.body || lose.title !== win.title) {
      hist.unshift({ ts: lose.updated, title: lose.title, body: lose.body, by: lose.by || "", conflict: true });
      conflicts++;
    }
    hist.sort(function (a, b) { return b.ts - a.ts; });
    if (hist.length > MAX_HISTORY) hist.length = MAX_HISTORY;
    if (keepLocal) { L.history = hist; return L; }
    return Object.assign(L, R, { history: hist });
  }
  // Brings what is on disk into this browser, keeping any changes made here.
  function mergeRemote(remote, newRev) {
    remote = normalize(remote);
    var ta = $(".editor-text");
    editorText = ta ? ta.value : null; editedElsewhere = false;
    var b = base || { s: {}, p: {}, so: "", po: "" };
    state.spaces = mergeList(state.spaces, remote.spaces, b.s, b.so, false);
    state.pages = mergeList(state.pages, remote.pages, b.p, b.po, true);
    Object.keys(remote.files).forEach(function (id) { if (!state.files[id]) state.files[id] = remote.files[id]; });
    Object.keys(remote).forEach(function (k) { if (!/^(spaces|pages|files)$/.test(k)) state[k] = remote[k]; });
    purgeFiles();
    base = snapshot(remote); rev = newRev;
    return JSON.stringify(snapshot(state)) !== JSON.stringify(base);  // true when this browser has changes to save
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
    saveTimer = null;
    if (PREVIEW) { setStatus("Preview – changes are not saved"); return; }
    if (useLocal) {
      try { localStorage.setItem(LS_KEY, JSON.stringify(state)); setStatus("Saved in this browser only"); }
      catch (e) { setStatus("Could not save – browser storage is full. Start the app with server.py to save pictures.", true); }
      return;
    }
    if (saving) { pendingSave = true; return; }
    saving = true;
    var body = JSON.stringify({ data: state, rev: rev });
    var sentBase = snapshot(state);
    fetch("/api/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: body })
      .then(function (r) {
        if (r.status === 409) return r.json().then(function (cur) {
          // A teammate saved first: merge their changes in, then save again.
          conflicts = 0;
          mergeRemote(cur.data, cur.rev);
          pendingSave = true;
          afterRemoteChange();
        });
        if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.error || "HTTP " + r.status); });
        return r.json().then(function (j) { rev = j.rev; base = sentBase; setStatus("All changes saved"); });
      })
      .catch(function (err) {
        setStatus("Not saved – " + (err && /Could not|busy/.test(err.message) ? err.message : "is the Cairn Log window still running?"), true);
        try { localStorage.setItem(LS_KEY + "-unsaved", JSON.stringify(state)); } catch (e) {}
      })
      .then(function () {
        saving = false;
        if (pendingSave) { pendingSave = false; doSave(); }
      });
  }
  window.addEventListener("beforeunload", function (e) {
    if (saveTimer || saving) { if (saveTimer) { clearTimeout(saveTimer); doSave(); } e.preventDefault(); e.returnValue = ""; }
  });
  // Every change goes through commit(): it saves and redraws.
  function commit() { scheduleSave(); render(); }

  // Look for teammates' changes every 15 seconds, and when this window comes back into focus.
  var deferredRender = false;
  function afterRemoteChange() {
    if (conflicts) { toast(conflicts === 1 ? "A teammate changed a page you also changed. Both versions are in its page history." : conflicts + " pages were changed by you and a teammate. Both versions are in each page's history."); conflicts = 0; }
    if (route.view === "page" && !findPage(route.pageId)) { go("#/docs"); return; }
    if (editedElsewhere && route.view === "page" && route.mode === "edit") {
      // A teammate's newer text for the page open in the editor: show it, keeping the cursor where it was.
      editedElsewhere = false;
      var ep = findPage(route.pageId);
      if (!$(".toast")) toast((ep && ep.by && ep.by !== myName ? ep.by : "A teammate") + " changed this page while you had it open. The editor now shows the latest text; earlier versions are in the page history.");
      var ta = $(".editor-text"), at = ta ? [ta.selectionStart, ta.selectionEnd, ta.scrollTop, document.activeElement === ta] : null;
      render();
      ta = $(".editor-text");
      if (ta && at) setTimeout(function () { if (at[3]) ta.focus(); ta.setSelectionRange(Math.min(at[0], ta.value.length), Math.min(at[1], ta.value.length)); ta.scrollTop = at[2]; }, 0);
      return;
    }
    if (isBusy()) { deferredRender = true; return; }
    render();
  }
  function isBusy() {
    return (route.view === "page" && route.mode === "edit") || !!currentPopover || spaceDescEditing ||
      (document.activeElement && /^(input|textarea|select)$/i.test(document.activeElement.tagName));
  }
  function checkRemote() {
    if (useLocal || saving || saveTimer || document.hidden) return;
    fetch("/api/rev", { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || j.rev === rev || saving || saveTimer) return;
      return fetch("/api/data", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (cur) {
        if (saving || saveTimer || !cur || !cur.rev) return;
        conflicts = 0;
        if (mergeRemote(cur.data, cur.rev)) scheduleSave();
        afterRemoteChange();
      });
    }).catch(function () {});
  }
  setInterval(checkRemote, 15000);
  window.addEventListener("focus", checkRemote);
  setInterval(function () { if (deferredRender && !isBusy()) { deferredRender = false; render(); } }, 2000);

  // ------------------------------------------------------------------ routing
  var route = { view: "docs" };
  function parseHash() {
    var hs = getHash(), m;
    if ((m = /^#\/docs\/p\/([^\/?]+)(?:\/(edit|history))?/.exec(hs)) && findPage(m[1])) route = { view: "page", pageId: m[1], mode: m[2] || "" };
    else if ((m = /^#\/docs\/s\/([^\/?]+)(\/trash)?/.exec(hs)) && findSpace(m[1])) route = { view: m[2] ? "trash" : "space", spaceId: m[1] };
    else if ((m = /^#\/docs\/search(?:\/(.*))?$/.exec(hs))) { var q = ""; try { q = decodeURIComponent(m[1] || ""); } catch (e) { q = m[1] || ""; } route = { view: "search", q: q }; }
    else if (/^#\/team/.test(hs)) route = { view: "team" };
    else route = { view: "docs" };
    if (!(route.view === "page" && route.mode === "edit")) editSession = null;
  }
  var memHash = "";
  function getHash() { return PREVIEW ? memHash : location.hash; }
  function go(hash) {
    if (PREVIEW) { memHash = hash; closePopover(); parseHash(); render(); return; }
    if (location.hash !== hash) location.hash = hash; else { parseHash(); render(); }
  }
  window.addEventListener("hashchange", function () { closePopover(); parseHash(); render(); });

  // ------------------------------------------------------------------ rendering
  var lastRouteKey = "";
  function render() {
    deferredRender = false;
    var app = $("#app");
    var routeKey = JSON.stringify(route);
    document.title = docsTitle();
    $("#team-btn").classList.toggle("active", route.view === "team");
    drawName();
    var same = routeKey === lastRouteKey;
    var mainEl = $(".docs-main"), treeEl = $(".docs-side");
    var keepMain = same && mainEl ? mainEl.scrollTop : 0, keepTree = treeEl ? treeEl.scrollTop : 0;
    app.innerHTML = "";
    app.appendChild(route.view === "team" ? docsShell(null, teamView()) : renderDocs());
    lastRouteKey = routeKey;
    if ($(".docs-main")) $(".docs-main").scrollTop = keepMain;
    if ($(".docs-side")) $(".docs-side").scrollTop = keepTree;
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
    if (e.key === "Escape" && currentPopover) { closePopover(); e.preventDefault(); }
  });

  // ------------------------------------------------------------------ markdown
  function mdOptions(page, readOnly) {
    return {
      readOnly: !!readOnly,
      resolveWiki: function (name) {
        if (/^card:/i.test(name)) return null;  // card links from full Cairn show as plain text here
        var p = pageByTitle(name, page && page.spaceId);
        return p ? { href: "#/docs/p/" + p.id, cls: "page-ref", title: p.title } : null;
      },
      resolveImage: function (u) { var m = /^attachment:(.+)$/.exec(u); return m ? (state.files[m[1]] || "") : u; },
      describeHref: function (href) {
        var m = /^#\/docs\/p\/([^\/]+)$/.exec(href);
        if (m) { var pg = findPage(m[1]); return { cls: "page-ref" + (pg && !pg.deleted ? "" : " missing") }; }
        if (/^#\/b\//.test(href)) return { cls: "missing" };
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
      if (/^#\/b\//.test(href)) { e.preventDefault(); toast("That link points to a card on a Cairn board, which is not part of Cairn Log Lite."); return; }
      if (href.indexOf("#/") === 0) { e.preventDefault(); e.stopPropagation(); go(href); }
      else if (href[0] === "#") { e.preventDefault(); var t2 = el.querySelector(href); if (t2) t2.scrollIntoView({ behavior: "smooth" }); }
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
    editSession = { pageId: page.id, snap: { ts: page.updated, title: page.title, body: page.body, by: page.by || "" }, pushed: false };
  }
  function noteChange(page) {
    if (editSession && editSession.pageId === page.id && !editSession.pushed) {
      var s = editSession.snap;
      if (s.body || s.title !== "Untitled page") {
        page.history.unshift(s);
        if (page.history.length > MAX_HISTORY) page.history.length = MAX_HISTORY;
      }
      editSession.pushed = true;
    }
    page.updated = Date.now();
    if (myName) page.by = myName; else delete page.by;
  }

  // ---------- your name (shown on pages you change, so the team sees who wrote what)
  function drawName() {
    var b = $("#name-btn");
    b.innerHTML = ""; append(b, [icon("person"), h("span", null, myName || "Add your name")]);
    b.classList.toggle("unset", !myName);
  }
  function namePopover(anchor) {
    var inp = h("input", { class: "text-input", value: myName, placeholder: "e.g. Sam Rivera", maxlength: 60 });
    function save() {
      myName = inp.value.trim();
      try { localStorage.setItem(NAME_KEY, myName); } catch (e) {}
      closePopover(); render();
    }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") save(); });
    openPopover(anchor, "Your name", h("div", null,
      h("p", { class: "muted", style: { marginTop: 0 } }, "Shown as “Updated by” on pages you change, so your team knows who wrote what. Kept in this browser only."),
      inp, h("div", { class: "actions" }, h("button", { class: "btn-primary", onclick: save }, "Save"))));
    setTimeout(function () { inp.focus(); inp.select(); }, 0);
  }
  function byLine(x) { return x && x.by ? " by " + x.by : ""; }

  // ------------------------------------------------------------------ docs
  function docsTitle() {
    if (route.view === "page") { var p = findPage(route.pageId); return (p ? p.title : LOG_NAME) + " | " + LOG_NAME; }
    if (route.view === "space" || route.view === "trash") { var s = findSpace(route.spaceId); return (s ? s.name : LOG_NAME) + " | " + LOG_NAME; }
    if (route.view === "team") return "Team folder | " + LOG_NAME;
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
    var inp = h("input", { class: "text-input docs-search" + (big ? " big" : ""), type: "search", placeholder: "Search pages…", value: value || "" });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { var v = inp.value.trim(); go("#/docs/search/" + encodeURIComponent(v)); }
    });
    return h("div", { class: "search-wrap" }, icon("search"), inp);
  }
  function newPageAndEdit(spaceId, parentId) {
    if (parentId) setTreeOpen(parentId, true);
    var p = newPage(spaceId, parentId); scheduleSave(); go("#/docs/p/" + p.id + "/edit");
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
      h("button", { class: "icon-btn small", title: "Create a page", onclick: function () { newPageAndEdit(space.id, null); } }, icon("plus")));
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
            e.stopPropagation(); newPageAndEdit(space.id, p.id);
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
    side.appendChild(h("button", { class: "side-btn-new", onclick: function () { newPageAndEdit(space.id, null); } }, icon("plus"), "Create page"));
    side.appendChild(h("button", { class: "side-link", onclick: function (e) { pageTemplatePopover(e.currentTarget, space.id, null); } }, icon("copy"), "From template…"));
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
  var DRAG_THRESHOLD = 5;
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

  // ---------- home
  function docsHome() {
    var spaces = openSpaces();
    var recent = livePages().filter(function (p) { var s = findSpace(p.spaceId); return s && !s.archived; })
      .sort(function (a, b) { return b.updated - a.updated; }).slice(0, 10);
    var archived = state.spaces.filter(function (s) { return s.archived; });
    return h("div", { class: "docs-home" }, h("div", { class: "home-inner" },
      h("div", { class: "docs-hero" },
        h("h1", null, LOG_NAME),
        h("p", { class: "muted" }, "Your team's notes, how-tos and running documentation, written in Markdown."),
        searchBox("", true)),
      h("div", { class: "docs-row" }, h("h2", null, "Spaces"), h("div", { class: "header-spacer" }),
        h("button", { class: "btn", title: "Open a share file a co-worker sent you (from Cairn Log or Cairn Log Lite)", onclick: function (e) { withShare(function (S) { S.importPicker(e.target.closest("button"), null); }); } }, icon("restore"), "Import shared docs")),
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
      h("span", { class: "page-item-meta" }, (s ? s.name + " · " : "") + timeAgo(p.updated) + byLine(p)));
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
        h("button", { class: "btn-primary", onclick: function () { newPageAndEdit(space.id, null); } }, icon("plus"), "Create page"),
        h("button", { class: "btn", title: "Start a page from a template, such as meeting notes", onclick: function (e) { pageTemplatePopover(e.currentTarget, space.id, null); } }, icon("copy"), "From template"),
        h("button", { class: "btn", title: "Send this space to someone, or save it as a web page", onclick: function (e) { var b = e.currentTarget; withShare(function (S) { S.sharePopover(b, space, null); }); } }, icon("share"), "Share"),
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
      h("button", { class: "menu-item", onclick: function () { withShare(function (S) { S.sharePopover(anchor, space, null); }); } }, "Share or export this space…"),
      h("button", { class: "menu-item", onclick: function () { closePopover(); withShare(function (S) { S.importPicker(anchor, space); }); } }, "Import shared docs into this space…"),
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
    var kids = childPages(space.id, page.id);
    var body = page.body.trim() ? mdView(page.body, page, page.deleted ? null : function (idx, checked) {
      page.body = MD.toggleTask(page.body, idx, checked); page.updated = Date.now(); if (myName) page.by = myName; commit();
    }, "page-body") : h("div", { class: "page-empty", onclick: function () { go("#/docs/p/" + page.id + "/edit"); } }, "This page is empty. Click here or press E to start writing.");
    if (page.body.trim()) body.addEventListener("dblclick", function (e) { if (!e.target.closest("a, input")) go("#/docs/p/" + page.id + "/edit"); });
    var versions = page.history.length;
    return h("div", { class: "doc-page" },
      h("div", { class: "page-top" }, crumbs, h("div", { class: "header-spacer" }),
        page.deleted ? null : h("div", { class: "page-actions" },
          h("button", { class: "btn-primary", title: "Edit (E)", onclick: function () { go("#/docs/p/" + page.id + "/edit"); } }, icon("pencil"), "Edit"),
          h("button", { class: "btn", title: "Send this page to someone, or save it as a web page", onclick: function (e) { var b = e.currentTarget; withShare(function (S) { S.sharePopover(b, space, page); }); } }, icon("share"), "Share"),
          h("button", { class: "btn icon-only", title: "More actions", onclick: function (e) { pageMenu(e.currentTarget, space, page); } }, icon("dots")))),
      h("h1", { class: "page-title" }, page.title),
      h("div", { class: "page-meta" }, page.template ? h("span", { class: "tpl-badge" }, "Template") : null,
        "Updated " + timeAgo(page.updated) + byLine(page), " · Created " + fmtDate(page.created),
        versions ? [" · ", h("a", { onclick: function () { go("#/docs/p/" + page.id + "/history"); } }, versions + (versions === 1 ? " earlier version" : " earlier versions"))] : null),
      body,
      kids.length ? h("div", { class: "child-pages" }, h("h3", null, "Pages inside this page"), h("div", { class: "page-list compact" }, kids.map(pageListItem))) : null);
  }
  function pageMenu(anchor, space, page) {
    var body = h("div");
    function show(el) { body.innerHTML = ""; body.appendChild(el); }
    show(h("div", null,
      h("button", { class: "menu-item", onclick: function () { closePopover(); newPageAndEdit(space.id, page.id); } }, "Add a page inside this one"),
      h("button", { class: "menu-item", onclick: function () { show(moveView()); } }, "Move…"),
      h("button", { class: "menu-item", onclick: function () {
        var c = newPage(space.id, page.parentId, page.title + " (copy)", page.body);
        state.pages.splice(state.pages.indexOf(c), 1); state.pages.splice(state.pages.indexOf(page) + 1, 0, c);
        closePopover(); scheduleSave(); go("#/docs/p/" + c.id);
      } }, "Copy page"),
      h("button", { class: "menu-item", onclick: function () { closePopover(); go("#/docs/p/" + page.id + "/history"); } }, "Page history"),
      h("button", { class: "menu-item", onclick: function () { page.template = !page.template; closePopover(); commit();
        toast(page.template ? "Saved as a template. Pick it from “From template” when you create a page." : "No longer a template."); } },
        page.template ? "Stop using as a template" : "Use as a template"),
      h("hr"),
      h("button", { class: "menu-item", onclick: function () { withShare(function (S) { S.sharePopover(anchor, space, page); }); } }, "Share or export…"),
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
            parentSel.appendChild(h("option", { value: p.id, selected: p.id === page.parentId ? "selected" : null }, new Array(depth + 1).join("   ") + p.title));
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

  // ---------- history
  var historyPick = 0;
  function historyView(space, page) {
    var versions = [{ ts: page.updated, title: page.title, body: page.body, by: page.by, current: true }].concat(page.history);
    if (historyPick >= versions.length) historyPick = 0;
    var sel = versions[historyPick];
    var list = h("div", { class: "history-list" }, versions.map(function (v, i) {
      return h("button", { class: "history-item" + (i === historyPick ? " active" : ""), onclick: function () { historyPick = i; render(); } },
        h("span", { class: "history-when" }, fmtTime(v.ts) + byLine(v)),
        h("span", { class: "history-label" }, v.current ? "Current version" : (v.conflict ? "Saved at the same time: " : "") + v.title));
    }));
    var view;
    if (historyPick > 0) {
      view = h("div", null,
        h("div", { class: "history-bar" },
          h("span", null, "Changes from this version to the current one"),
          h("div", { class: "header-spacer" }),
          h("button", { class: "btn-primary", onclick: function () {
            if (!confirm("Restore this version? The current text is kept in the history.")) return;
            page.history.unshift({ ts: page.updated, title: page.title, body: page.body, by: page.by || "" });
            if (page.history.length > MAX_HISTORY) page.history.length = MAX_HISTORY;
            page.title = sel.title; page.body = sel.body; page.updated = Date.now(); if (myName) page.by = myName;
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
    function snippet(text) {
      var at = text.toLowerCase().indexOf(words[0]);
      var start = Math.max(0, at - 60);
      return highlight((start ? "…" : "") + text.slice(start, start + 200) + (text.length > start + 200 ? "…" : ""));
    }
    wrap.appendChild(h("h2", { class: "docs-h2" }, "Pages (" + pages.length + ")"));
    if (!pages.length) wrap.appendChild(h("p", { class: "muted" }, "No pages match."));
    pages.slice(0, 50).forEach(function (r) {
      var s = findSpace(r.p.spaceId);
      wrap.appendChild(h("button", { class: "search-hit", onclick: function () { go("#/docs/p/" + r.p.id); } },
        h("div", { class: "search-title" }, icon("doc"), h("span", null, highlight(r.p.title))),
        h("div", { class: "search-where" }, [s ? s.name : ""].concat(ancestors(r.p).map(function (a) { return a.title; })).join(" / ") + " · updated " + timeAgo(r.p.updated) + byLine(r.p)),
        r.plain ? h("div", { class: "search-snippet" }, snippet(r.plain)) : null));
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
      replaceRange(c.s, c.e, lead + text + "\n", c.s + lead.length + (cursorOffset === undefined ? text.length : cursorOffset));
    }
    function insertInline(text) { var c = sel(); replaceRange(c.s, c.e, text); }
    function insertLink() { var c = sel(), t = c.v.slice(c.s, c.e) || "link text"; replaceRange(c.s, c.e, "[" + t + "](https://)", c.s + t.length + 3, c.s + t.length + 11); }

    function tb(label, title, fn) {
      return h("button", { class: "tb-btn", title: title, onmousedown: function (e) { e.preventDefault(); }, onclick: fn }, label);
    }
    function tbIcon(name, title, fn) { return tb(icon(name), title, fn); }
    var fileIn = h("input", { type: "file", accept: "image/*", style: { display: "none" } });
    fileIn.addEventListener("change", function () { if (fileIn.files[0]) addImage(fileIn.files[0]); fileIn.value = ""; });
    function addImage(file) {
      shrinkImage(file, function (url) {
        var id = uid(); state.files[id] = url;
        var before = ta.value.slice(0, ta.selectionStart);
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
      tbIcon("link", "Web link (Ctrl+K)", insertLink),
      tbIcon("doc", "Link to another page", function (e) { pagePickerPopover(e.currentTarget, page, function (p) { insertInline("[[" + p.title + "]]"); }); }),
      tbIcon("image", "Add a picture (you can also paste one)", function () { fileIn.click(); }),
      h("span", { class: "tb-sep" }),
      tb("Table", "Table", function () { insertBlock("| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n| | | |", 2); }),
      tb("Code", "Code block", function () { var c = sel(), t = c.v.slice(c.s, c.e); insertBlock("```\n" + t + "\n```", 4); }),
      tb("Note", "Callout box", function (e) { calloutPopover(e.currentTarget, insertBlock); }),
      tb("—", "Divider line", function () { insertBlock("---"); }),
      tb("Contents", "Table of contents from the headings", function () { insertBlock("[TOC]"); }),
      fileIn);

    ta.addEventListener("keydown", function (e) {
      var mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (mod && k === "b") { e.preventDefault(); wrap("**", "**", "bold text"); return; }
      if (mod && k === "i") { e.preventDefault(); wrap("*", "*", "italic text"); return; }
      if (mod && k === "k") { e.preventDefault(); insertLink(); return; }
      if (mod && k === "s") { e.preventDefault(); clearTimeout(saveTimer); doSave(); toast("Saved."); return; }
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
    var modeBox = h("div", { class: "mode-switch" },
      [["write", "Write"], ["split", "Side by side"], ["preview", "Preview"]].map(function (x) {
        return h("button", { class: "mode-btn" + (editorMode === x[0] ? " active" : ""), "data-mode": x[0], onclick: function () { setMode(x[0]); } }, x[1]);
      }));
    function setMode(m) {
      editorMode = m; try { localStorage.setItem("cairn-editor", m); } catch (err) {}
      panes.className = "editor-panes mode-" + m;
      $all(".mode-btn", modeBox).forEach(function (b) { b.classList.toggle("active", b.dataset.mode === m); });
      if (m !== "preview") ta.focus();
    }
    function finish() {
      editSession = null;
      if (!titleIn.value.trim() && !ta.value.trim()) {
        // nothing written: drop the empty page
        state.pages.splice(state.pages.indexOf(page), 1);
        scheduleSave();
        go(page.parentId ? "#/docs/p/" + page.parentId : "#/docs/s/" + space.id); return;
      }
      scheduleSave(); go("#/docs/p/" + page.id);
    }
    var crumbs = h("div", { class: "crumbs" }, h("span", null, space.name), ancestors(page).map(function (a) { return [h("span", { class: "sep" }, "/"), h("span", null, a.title)]; }));
    var el = h("div", { class: "editor" },
      h("div", { class: "editor-top" }, crumbs, h("div", { class: "header-spacer" }), counter, modeBox,
        h("button", { class: "btn-primary", title: "Close the editor (your changes save as you type)", onclick: finish }, "Done")),
      h("div", { class: "editor-head" }, titleIn),
      toolbar,
      panes,
      h("div", { class: "editor-help" }, "Saves as you type. ", h("b", null, "[[Page title]]"), " links to a page, ", h("b", null, "- [ ]"),
        " makes a task, paste a screenshot to add a picture. ",
        h("a", { onclick: function () { var g = pageByTitle("Markdown guide"); if (g) window.open(PREVIEW ? "#" : "#/docs/p/" + g.id, "_blank"); else toast("The Markdown guide page has been deleted."); } }, "Markdown guide"),
        myName ? null : [" · ", h("a", { onclick: function (e) { namePopover(e.currentTarget); } }, "Add your name"), " so your team sees who changed this page."]));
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

  // ---------- templates
  // A template is an ordinary page with template: true, so it shares and backs up like any other.
  var MEETING_TEMPLATE = { title: "Meeting notes {date}", body: "**Date:** {date}  \n**Attendees:** \n\n## Agenda\n1. \n\n## Notes\n\n\n" +
    "## Decisions\n- \n\n## Action items\n- [ ] \n" };
  var HOWTO_TEMPLATE = { title: "How to: ", body: "> [!NOTE]\n> Who this is for and when to use it.\n\n## Before you start\n- \n\n## Steps\n1. \n2. \n3. \n\n## If something goes wrong\n- \n\n_Last checked {date}._\n" };
  function pageTemplatePopover(anchor, spaceId, parentId) {
    var today = new Date(), date = MONTHS[today.getMonth()] + " " + today.getDate() + ", " + today.getFullYear();
    function fill(s) { return s.replace(/\{date\}/g, date); }
    function make(t) {
      var p = newPage(spaceId, parentId, fill(t.title), fill(t.body));
      closePopover(); scheduleSave(); go("#/docs/p/" + p.id + "/edit");
    }
    var mine = livePages().filter(function (p) { return p.template; });
    function has(re) { return mine.some(function (p) { return re.test(p.title); }); }
    openPopover(anchor, "Create from template", h("div", null,
      h("button", { class: "menu-item", onclick: function () { make({ title: "Untitled page", body: "" }); } }, "Blank page"),
      has(/^meeting notes/i) ? null : h("button", { class: "menu-item", onclick: function () { make(MEETING_TEMPLATE); } }, "Meeting notes"),
      has(/^how to/i) ? null : h("button", { class: "menu-item", onclick: function () { make(HOWTO_TEMPLATE); } }, "How-to / procedure"),
      mine.map(function (p) { return h("button", { class: "menu-item", onclick: function () { make(p); } }, p.title); }),
      h("p", { class: "muted small" }, "Make your own: open a page, then ··· › Use as a template. {date} becomes today's date.")));
  }

  // ---------- starter content
  function starterDocs() {
    var s = { id: uid(), name: "Getting started", color: SPACE_COLORS[0], desc: "Start here. These pages show what Cairn Log can do. Change them or delete them whenever you like.", created: Date.now(), archived: false };
    var now = Date.now();
    function pg(title, body, parentId) {
      return { id: uid(), spaceId: s.id, parentId: parentId || null, title: title, body: body, created: now, updated: now, history: [], deleted: 0 };
    }
    var welcome = pg("Welcome to Cairn Log",
      "Cairn Log is where your team's notes, how-tos and running documentation live. Everything is written in **Markdown** and saved in one data file.\n\n" +
      "[TOC]\n\n## Spaces and pages\n\n- A **space** holds a set of pages, for example one per team, program or system.\n- Pages can sit **inside other pages**. Drag pages in the left-hand tree to reorder them or nest them.\n- Every page keeps its **history**, so you can compare or restore an earlier version.\n\n" +
      "## Writing\n\nClick **Edit** (or press **E**) to change a page. You type Markdown on the left and see the result on the right. It saves as you type.\n\n" +
      "> [!TIP]\n> Paste a screenshot straight into the editor to add a picture.\n\n" +
      "## Working as a team\n\n- Click the **people** button at the top right to put Cairn Log in a **team folder** (a shared network drive). Everyone who points their Cairn Log at the same folder sees and edits the same pages.\n" +
      "- Changes from teammates show up on their own within about 15 seconds. If two people change the same page at once, nothing is lost: the other version is kept in the page history.\n" +
      "- Click **Add your name** at the top so pages show who last changed them.\n" +
      "- **Share** on a page or space saves a web page anyone can open, or a share file for someone with their own copy of Cairn Log.\n\n" +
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
    var notes = pg("Meeting notes", "Keep one page per meeting inside this page. Use **From template › Meeting notes** to start one.\n");
    var first = pg("Example: project kickoff",
      "## Attendees\n- Me\n\n## Agenda\n1. Goals\n2. Timeline\n\n## Decisions\n- Keep the project notes in this space.\n\n## Action items\n- [ ] Write up the goals\n- [x] Set up Cairn Log\n", notes.id);
    return { spaces: [s], pages: [welcome, guide, notes, first] };
  }

  // ------------------------------------------------------------------ tools that load on first use
  // share.js (share files, web page and Markdown export, import) and team.js (team folder page).
  var tools = {};
  window.CairnLogTool = function (name, factory) { tools[name] = factory(api); };
  function loadTool(name, done) {
    if (tools[name]) { done(tools[name]); return; }
    var sc = document.createElement("script");
    sc.src = name + ".js";
    sc.onload = function () { if (tools[name]) done(tools[name]); };
    sc.onerror = function () { setStatus("Could not load " + name + ".js. Is the Cairn Log window still running?", true); };
    document.body.appendChild(sc);
  }
  function withShare(fn) { loadTool("share", fn); }
  function teamView() {
    if (tools.team) return tools.team.view();
    var box = h("div", { class: "doc-page" }, h("p", { class: "muted" }, "Loading…"));
    loadTool("team", function (T) { box.replaceWith(T.view()); });
    return box;
  }
  var api = {
    h: h, icon: icon, $: $, toast: toast, go: go, render: render, commit: commit, scheduleSave: scheduleSave, setStatus: setStatus,
    openPopover: openPopover, closePopover: closePopover, fmtTime: fmtTime, uid: uid, MD: MD, LOG_NAME: LOG_NAME, MAX_HISTORY: MAX_HISTORY,
    SPACE_COLORS: SPACE_COLORS, findPage: findPage, findSpace: findSpace, openSpaces: openSpaces, childPages: childPages,
    descendants: descendants, newPage: newPage, newSpace: newSpace, setTreeOpen: setTreeOpen,
    state: function () { return state; }, isLocal: function () { return useLocal; }, isPreview: function () { return PREVIEW; },
    // After switching to another data file: load it fresh.
    reload: function (done) { loadFromServer(function () { go("#/docs"); if (done) done(); }); }
  };

  // ------------------------------------------------------------------ theme, keys, startup
  var THEME_KEY = "cairn-theme";
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function applyTheme(dark) {
    document.documentElement.classList.toggle("dark", dark);
    var btn = $("#theme-btn");
    btn.innerHTML = dark ? ICON_SUN : ICON_MOON; btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
  }
  (function () {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    applyTheme(saved ? saved === "dark" : !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches));
    $("#theme-btn").addEventListener("click", function () {
      var d = !document.documentElement.classList.contains("dark"); applyTheme(d);
      try { localStorage.setItem(THEME_KEY, d ? "dark" : "light"); } catch (e) {}
    });
  })();
  $("#home-btn").addEventListener("click", function () { go("#/docs"); });
  $("#team-btn").addEventListener("click", function () { go("#/team"); });
  $("#name-btn").addEventListener("click", function (e) { namePopover(e.currentTarget); });
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable || currentPopover) return;
    if ((e.key === "e" || e.key === "E") && route.view === "page" && !route.mode) {
      var p = findPage(route.pageId); if (p && !p.deleted) { e.preventDefault(); go("#/docs/p/" + p.id + "/edit"); }
    } else if (e.key === "/") {
      var s = $(".docs-search"); if (s) { e.preventDefault(); s.focus(); }
    }
  });

  function start(data, newRev) {
    state = normalize(data);
    rev = newRev || ""; base = data ? snapshot(state) : null;
    parseHash();
    render();
  }
  function loadFromServer(done) {
    fetch("/api/data", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) {
        start(j.data, j.rev);
        if (!j.data) scheduleSave();  // first run: save the starter pages
        else setStatus("");
        if (done) done();
      })
      .catch(function () {
        // Opened straight from the file (no server): keep the data in this browser instead.
        useLocal = true;
        var saved = null;
        try { saved = JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch (e) {}
        start(saved);
        setStatus("Saving in this browser only. Start Cairn Log with server.py to save to a file.", true);
      });
  }
  if (PREVIEW) { start(window.CAIRN_PREVIEW_DATA || null); setStatus("Preview – changes are not saved"); return; }
  loadFromServer();
})();
