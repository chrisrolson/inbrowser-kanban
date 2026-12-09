/* Cairn Cache - backup and restore page. Plain JavaScript, no libraries.
   Loaded by app.js the first time the page is opened. */
(function () {
  "use strict";
  window.CairnExtras(function (A) {
    var h = A.h, icon = A.icon, pad = A.pad;
    var SETTING_KEYS = ["theme", "tree", "editor", "mywork", "calendar"];  // browser settings that travel with a backup

    function fmtSize(n) {
      if (n < 1024) return n + " bytes";
      if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB";
      return (n / 1024 / 1024).toFixed(1) + " MB";
    }
    function fmtStamp(ts) {
      var d = new Date(ts), hr = d.getHours(), ap = hr >= 12 ? "PM" : "AM"; hr = hr % 12 || 12;
      return A.MONTHS[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear() + ", " + hr + ":" + pad(d.getMinutes()) + " " + ap;
    }
    // Size in bytes of text once saved (close enough: the data is mostly plain ASCII text).
    function sizeOf(x) { return x ? JSON.stringify(x).length : 0; }
    function counts(d) {
      var boards = 0, cards = 0, pages = 0, pictures = 0;
      (d.boards || []).forEach(function (b) {
        boards++; if (b.bgImage) pictures++;
        (b.lists || []).forEach(function (l) { cards += (l.cards || []).length; });
      });
      (d.pages || []).forEach(function (p) { if (!p.deleted) pages++; });
      pictures += Object.keys(d.files || {}).length;
      return { boards: boards, cards: cards, spaces: (d.spaces || []).length, pages: pages, pictures: pictures, calendars: (d.calendars || []).length, tables: (d.tables || []).length };
    }
    function countText(c) {
      function n(x, one, many) { return x + " " + (x === 1 ? one : many); }
      return [n(c.boards, "board", "boards"), n(c.cards, "card", "cards"), n(c.pages, "Log page", "Log pages"), n(c.pictures, "picture", "pictures")]
        .concat(c.calendars ? [n(c.calendars, "Outlook calendar", "Outlook calendars")] : [])
        .concat(c.tables ? [n(c.tables, "table", "tables")] : []).join(", ");
    }

    // ------------------------------------------------------------ download
    function downloadBackup() {
      var now = Date.now();
      A.state.lastBackupAt = now;
      var settings = {};
      try { SETTING_KEYS.forEach(function (k) { var v = localStorage.getItem("cairn-" + k); if (v !== null) settings[k] = v; }); } catch (e) {}
      var file = Object.assign({ kind: "cairn-backup", backupVersion: 1, createdAt: now, settings: settings }, A.state);
      var d = new Date(now);
      A.downloadBlob("cairn-cache-" + d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + ".json",
        JSON.stringify(file), "application/json");
      A.commit();
      A.toast("Backup downloaded. Keep it somewhere other than this laptop, such as OneDrive or a USB stick.");
    }

    // ------------------------------------------------------------ restore
    var pending = null;   // { data, from } waiting for the person to confirm
    function readBackup(raw, from) {
      if (raw && raw.kind === "inbrowser-kanban-docs") throw new Error("This is a shared docs file. Open it with \u201cImport shared docs\u201d in " + A.LOG_NAME + ".");
      if (!raw || typeof raw !== "object" || !Array.isArray(raw.boards)) throw new Error("This file is not a " + A.APP_NAME + " backup.");
      pending = { data: raw, from: from };
      A.render();
      setTimeout(function () { var el = A.$(".bk-confirm"); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 0);
    }
    function pickFile() {
      var inp = h("input", { type: "file", accept: ".json,application/json" });
      inp.addEventListener("change", function () {
        var f = inp.files[0]; if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          try { readBackup(JSON.parse(r.result), f.name); }
          catch (e) { alert(e instanceof SyntaxError ? "That file is not a " + A.APP_NAME + " backup." : e.message); }
        };
        r.readAsText(f);
      });
      inp.click();
    }
    function restoreServerBackup(b) {
      fetch("/api/backups/" + encodeURIComponent(b.name), { cache: "no-store" })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "HTTP " + r.status); return j; }); })
        .then(function (j) { readBackup(j.data, "the automatic backup from " + fmtStamp(b.mtime)); })
        .catch(function (e) { alert("Could not open that backup. " + e.message); });
    }
    function replaceEverything() {
      var p = pending; if (!p) return;
      var data = JSON.parse(JSON.stringify(p.data));
      var settings = data.settings;
      delete data.kind; delete data.backupVersion; delete data.createdAt; delete data.settings;
      function apply(note) {
        A.replaceState(data);
        if (settings && typeof settings === "object") {
          try { SETTING_KEYS.forEach(function (k) { if (typeof settings[k] === "string") localStorage.setItem("cairn-" + k, settings[k]); }); } catch (e) {}
        }
        pending = null;
        A.render();
        A.toast("Restored " + countText(counts(A.state)) + "." + (note || ""));
      }
      if (A.useLocal) { apply(""); return; }
      // Keep a copy of what is here now, so a restore can itself be undone from the list below.
      fetch("/api/restore-point", { method: "PUT" })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function () { serverInfo = null; apply(" Your previous data is kept under Automatic backups."); })
        .catch(function () {
          if (confirm("Cairn could not keep a copy of your current data first. Restore anyway?")) apply("");
        });
    }
    function confirmPanel() {
      if (!pending) return null;
      var b = counts(pending.data), cur = counts(A.state);
      return h("div", { class: "bk-confirm" },
        h("h3", null, "Restore " + pending.from + "?"),
        h("div", { class: "bk-compare" },
          h("div", null, h("b", null, "In the backup"), h("span", null, countText(b)),
            pending.data.createdAt ? h("span", { class: "muted" }, "Made " + fmtStamp(pending.data.createdAt)) : null),
          h("div", null, h("b", null, "In " + A.APP_NAME + " now"), h("span", null, countText(cur)))),
        h("p", null, h("b", null, "Replace everything"), " makes " + A.APP_NAME + " exactly match the backup. Anything added since the backup is removed" +
          (A.useLocal ? "." : ", but a copy of it is kept under Automatic backups first.")),
        h("p", null, h("b", null, "Add to what I have"), " keeps everything here and adds the backup\u2019s boards and docs as extra copies."),
        h("div", { class: "bk-actions" },
          h("button", { class: "btn danger", onclick: replaceEverything }, "Replace everything"),
          h("button", { class: "btn", onclick: function () {
            var data = JSON.parse(JSON.stringify(pending.data)); pending = null;
            A.mergeData(data);
          } }, "Add to what I have"),
          h("button", { class: "btn subtle", onclick: function () { pending = null; A.render(); } }, "Cancel")));
    }

    // ------------------------------------------------------------ server information (automatic backups, other folder)
    var serverInfo = null, serverLoading = false, serverError = "";
    function loadServerInfo() {
      if (serverLoading || A.useLocal) return;
      serverLoading = true;
      fetch("/api/backups", { cache: "no-store" })
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (j) { serverInfo = j; serverError = ""; })
        .catch(function () { serverError = "Could not reach the " + A.APP_NAME + " window. Is it still running?"; })
        .then(function () { serverLoading = false; if (A.route.view === "backup") A.render(); });
    }
    function sendSetting(path, body, btn) {
      if (btn) btn.disabled = true;
      return fetch(path, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "HTTP " + r.status); return j; }); })
        .then(function (j) { serverInfo = j; folderError = ""; A.render(); return j; })
        .catch(function (e) { folderError = e.message; if (btn) btn.disabled = false; A.render(); });
    }
    var folderError = "";

    function autoSection() {
      if (A.PREVIEW) return card("Automatic backups", "clock", h("p", null, "When " + A.APP_NAME + " runs from its window, it keeps an hourly copy of your data (the last 20) and lists them here so you can roll back."));
      if (A.useLocal) return card("Automatic backups", "clock", h("p", null, "Automatic backups need " + A.APP_NAME + " to be started with Start Cairn.bat (or server.py). Right now everything is saved in this browser only, so download a backup regularly."));
      if (!serverInfo) { loadServerInfo(); return card("Automatic backups", "clock", h("p", { class: "muted" }, serverError || "Loading\u2026")); }
      var list = serverInfo.backups || [];
      var shown = showAllBackups ? list : list.slice(0, 6);
      return card("Automatic backups on this computer", "clock",
        h("p", null, A.APP_NAME + " keeps a copy of your data every hour you use it (the last 20), plus a copy taken before each restore. They are in ",
          h("code", null, serverInfo.folder), "."),
        list.length ? h("div", { class: "bk-list" }, shown.map(function (b) {
          return h("div", { class: "bk-item" },
            h("span", { class: "bk-item-ico" }, icon(b.kind === "before-restore" ? "restore" : "clock")),
            h("span", { class: "bk-item-main" }, h("b", null, fmtStamp(b.mtime)), h("span", { class: "muted" }, (b.kind === "before-restore" ? "Taken before a restore \u00b7 " : "Hourly \u00b7 ") + fmtSize(b.size))),
            h("button", { class: "btn", onclick: function () { restoreServerBackup(b); } }, "Restore\u2026"));
        })) : h("p", { class: "muted" }, "None yet. The first one is made the next time you change something."),
        list.length > shown.length ? h("button", { class: "btn subtle", onclick: function () { showAllBackups = true; A.render(); } }, "Show all " + list.length) : null);
    }
    var showAllBackups = false;

    function folderSection() {
      if (A.PREVIEW || A.useLocal || !serverInfo) return null;
      var inp = h("input", { class: "text-input bk-path", placeholder: "For example  C:\\Users\\you\\OneDrive\\Cairn backups", value: serverInfo.copyDir || "" });
      var save = h("button", { class: "btn-primary", onclick: function () { sendSetting("/api/settings", { copyDir: inp.value }, save); } }, serverInfo.copyDir ? "Change" : "Turn on");
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") save.click(); });
      var status = null;
      if (serverInfo.copyDir) {
        status = h("div", { class: "bk-status" + (serverInfo.copyError ? " bad" : "") },
          serverInfo.copyError ? serverInfo.copyError :
            serverInfo.lastCopy ? "On. Last copied " + A.timeAgo(serverInfo.lastCopy) + " to " + serverInfo.copyFile + "." : "On. The first copy is made with your next change.",
          h("span", { class: "bk-status-actions" },
            h("button", { class: "btn subtle", onclick: function (e) { sendSetting("/api/copy-now", {}, e.currentTarget); } }, "Copy now"),
            h("button", { class: "btn subtle", onclick: function (e) { sendSetting("/api/settings", { copyDir: "" }, e.currentTarget); } }, "Turn off")));
      }
      return card("Keep a copy in another folder", "copy",
        h("p", null, "Best protection for a laptop swap or a lost laptop: " + A.APP_NAME + " copies your data into a folder of your choice, such as your OneDrive or a network drive, a few minutes after each change. One file per day, the last 14 days."),
        h("div", { class: "bk-row" }, inp, save),
        folderError ? h("div", { class: "bk-status bad" }, folderError) : null,
        status);
    }

    // ------------------------------------------------------------ storage meter
    function storageSection() {
      var s = A.state, parts = [
        { name: "Cards and lists", color: "#0e7c74", size: 0 },
        { name: "Board pictures", color: "#f5a15b", size: 0 },
        { name: "Log pages", color: "#6fa8f0", size: 0 },
        { name: "Page history", color: "#a996e8", size: 0 },
        { name: "Pictures in pages", color: "#ef7a6f", size: 0 },
        { name: "Outlook calendars", color: "#3d7fc4", size: 0 },
        { name: "Pack tables", color: "#a8cc5a", size: 0 }
      ];
      s.boards.forEach(function (b) { parts[1].size += (b.bgImage || "").length; parts[0].size += sizeOf(b) - (b.bgImage || "").length; });
      s.pages.forEach(function (p) { var hs = sizeOf(p.history); parts[3].size += hs; parts[2].size += sizeOf(p) - hs; });
      Object.keys(s.files).forEach(function (k) { parts[4].size += (s.files[k] || "").length; });
      (s.calendars || []).forEach(function (c) { parts[5].size += sizeOf(c); });
      parts[6].size = sizeOf(s.tables);
      var total = parts.reduce(function (a, p) { return a + p.size; }, 0) || 1;
      var biggest = parts.slice().sort(function (a, b) { return b.size - a.size; })[0];
      var limit = A.useLocal ? 5 * 1024 * 1024 : 0;
      return card("What\u2019s using space", "image",
        h("p", null, "Everything together is about ", h("b", null, fmtSize(total)), ". " +
          (limit ? "Browser-only saving holds about 5 MB, so " + Math.round(total / limit * 100) + "% of that is used." :
            "That is the size of your data file and of each backup.") +
          (total > 1024 * 1024 && biggest.size / total > 0.5 ? " Most of it is " + biggest.name.toLowerCase() + "." : "")),
        h("div", { class: "bk-meter", role: "img", "aria-label": "Storage breakdown" }, parts.map(function (p) {
          return p.size ? h("span", { style: { width: Math.max(0.6, p.size / total * 100) + "%", background: p.color }, title: p.name + ": " + fmtSize(p.size) }) : null;
        })),
        h("div", { class: "bk-legend" }, parts.map(function (p) {
          return h("span", null, h("i", { style: { background: p.color } }), p.name + " ", h("b", null, fmtSize(p.size)));
        })));
    }

    function card(title, ico, a, b, c, d, e) {
      return h("section", { class: "bk-card" }, h("h2", null, icon(ico), title), a, b, c, d, e);
    }

    function page() {
      var last = A.state.lastBackupAt;
      return h("div", { class: "extra-scroll" }, h("div", { class: "pl-page backup" },
        h("div", { class: "pl-head" }, h("div", null, h("div", { class: "pl-eyebrow" }, "Backup and restore"), h("h1", null, A.CACHE_NAME),
          h("p", { class: "pl-sub" }, "Your " + A.STACK_NAME + " boards, " + A.LOG_NAME + " pages and pictures, all in one file."))),
        card("Download a full backup", "archive",
          h("p", null, "One file with everything: every board, card, task and comment, every " + A.LOG_NAME + " page with its history, all pictures, and your settings. Save it to OneDrive, a network drive or a USB stick."),
          h("div", { class: "bk-row" },
            h("button", { class: "btn-primary big", onclick: downloadBackup }, icon("download"), "Download backup"),
            h("span", { class: "muted" }, last ? "Last downloaded " + A.timeAgo(last) + "." : "No backup downloaded yet.")),
          h("p", { class: "muted small" }, "Contents now: " + countText(counts(A.state)) + ".")),
        card("Restore", "restore",
          h("p", null, "Open a backup file to bring everything back, for example on a new laptop. You will see what is in it before anything changes."),
          h("div", { class: "bk-row" }, h("button", { class: "btn", onclick: pickFile }, icon("up"), "Choose backup file\u2026")),
          confirmPanel()),
        autoSection(),
        folderSection(),
        storageSection(),
        card("Moving to a new laptop", "board",
          h("ol", { class: "bk-steps" },
            h("li", null, "On the old laptop, click ", h("b", null, "Download backup"), " (or turn on the copy to another folder)."),
            h("li", null, "On the new laptop, unzip " + A.APP_NAME + " and double-click ", h("b", null, "Start Cairn.bat"), "."),
            h("li", null, "Open " + A.CACHE_NAME + " (shield button, top right), click ", h("b", null, "Choose backup file"), " and pick the backup, then ", h("b", null, "Replace everything"), ".")),
          h("p", { class: "muted small" }, serverInfo ? "Or copy the data file itself: " + serverInfo.dataFile : "Or copy the cairn_data.json file from the " + A.APP_NAME + " folder."))));
    }
    A.registerView("backup", function () { return page(); });
  });
})();
