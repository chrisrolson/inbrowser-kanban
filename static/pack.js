/* Cairn Pack: simple tables for inventories, contacts and other lists. Plain JavaScript, no libraries.
   Loaded by app.js the first time Pack is opened. Tables live in the same data file (state.tables):
   { id, name, cols: [{ id, name, type: text|number|date|check }], rows: [{ id, v: { colId: value } }] } */
(function () {
  "use strict";
  window.CairnExtras(function (A) {
    var h = A.h, icon = A.icon;
    var TYPES = { text: "Text", number: "Number", date: "Date", check: "Checkbox" };
    var STARTERS = {
      Inventory: [["Item", "text"], ["Tag / serial", "text"], ["Location", "text"], ["Assigned to", "text"], ["Qty", "number"], ["Purchased", "date"], ["In use", "check"]],
      Contacts: [["Name", "text"], ["Department", "text"], ["Role", "text"], ["Phone", "text"], ["Email", "text"], ["Notes", "text"]]
    };
    var sort = { id: "", col: "", dir: 1 }, query = "";

    var css = document.createElement("style");
    css.textContent =
      ".pk-grid-wrap{overflow:auto;border:1px solid var(--border);border-radius:10px;background:var(--surface);max-height:calc(100vh - 230px)}" +
      ".pk-grid{border-collapse:separate;border-spacing:0;min-width:100%;font-size:14px}" +
      ".pk-grid th{position:sticky;top:0;z-index:1;background:var(--surface-sunken);text-align:left;font-weight:600;border-bottom:1px solid var(--border);padding:0;white-space:nowrap}" +
      ".pk-grid th button{all:unset;cursor:pointer;display:flex;gap:6px;align-items:center;padding:8px 10px;color:var(--text-subtle);width:100%;box-sizing:border-box}" +
      ".pk-grid th button:hover{background:var(--hover)}.pk-grid th .pk-type{font-size:11px;font-weight:400;color:var(--text-faint)}" +
      ".pk-grid td{border-bottom:1px solid var(--border);border-right:1px solid var(--border);padding:0}" +
      ".pk-grid td input{all:unset;box-sizing:border-box;width:100%;min-width:150px;padding:7px 10px;color:var(--text)}" +
      ".pk-grid td input[type=number]{min-width:80px;text-align:right}.pk-grid td input[type=date]{min-width:130px}" +
      ".pk-grid td input[type=checkbox]{all:revert;margin:0 auto;display:block}.pk-grid td input:focus{box-shadow:inset 0 0 0 2px var(--accent)}" +
      ".pk-grid tr:hover td{background:var(--hover)}.pk-grid td.pk-x{border-right:0;width:28px;text-align:center}" +
      ".pk-grid td.pk-x button{opacity:0}.pk-grid tr:hover td.pk-x button{opacity:.7}.pk-grid th.pk-add,.pk-grid td.pk-x{width:36px}" +
      ".pk-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}.pk-search{width:220px;margin:0}.pl-page.pk-wide{max-width:1400px}" +
      ".pk-foot{display:flex;gap:12px;align-items:center;margin-top:10px;color:var(--text-faint);font-size:13px}" +
      ".pk-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}" +
      ".pk-tile{all:unset;cursor:pointer;background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px 16px;display:flex;flex-direction:column;gap:4px}" +
      ".pk-tile:hover{border-color:var(--accent)}.pk-tile b{font-size:15px}.pk-tile span{font-size:12px;color:var(--text-faint)}" +
      ".pk-name{all:unset;cursor:text;font-size:26px;font-weight:700}.pk-empty{padding:28px;text-align:center;color:var(--text-faint)}";
    document.head.appendChild(css);

    function tables() { return A.state.tables; }
    function find(id) { return tables().filter(function (t) { return t.id === id; })[0] || null; }
    function touch(t) { t.updated = Date.now(); }
    function newTable(name, cols) {
      var t = { id: A.uid(), name: name, cols: cols.map(function (c) { return { id: A.uid(), name: c[0], type: c[1] || "text" }; }), rows: [], created: Date.now(), updated: Date.now() };
      tables().push(t); return t;
    }

    // ------------------------------------------------------------ CSV in and out (opens in Excel)
    function csvCell(v) { v = v === true ? "yes" : v === false || v == null ? "" : String(v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    function toCsv(t) {
      return [t.cols.map(function (c) { return csvCell(c.name); }).join(",")].concat(t.rows.map(function (r) {
        return t.cols.map(function (c) { return csvCell(r.v[c.id]); }).join(",");
      })).join("\r\n");
    }
    function parseCsv(text) {
      var rows = [], row = [], cell = "", q = false, sep = /^[^\n]*;/.test(text) && !/^[^\n]*,/.test(text) ? ";" : ",";
      text = text.replace(/^﻿/, "");
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
        else if (ch === '"') q = true;
        else if (ch === sep) { row.push(cell); cell = ""; }
        else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
        else cell += ch;
      }
      if (cell || row.length) { row.push(cell); rows.push(row); }
      return rows.filter(function (r) { return r.some(function (c) { return c.trim(); }); });
    }
    function importCsv(t, text) {
      var rows = parseCsv(text); if (!rows.length) return 0;
      var head = rows.shift(), map = head.map(function (name) {
        name = name.trim() || "Column";
        var c = t.cols.filter(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })[0];
        if (!c) { c = { id: A.uid(), name: name, type: "text" }; t.cols.push(c); }
        return c;
      });
      rows.forEach(function (r) {
        var row = { id: A.uid(), v: {} };
        map.forEach(function (c, i) {
          var v = (r[i] || "").trim();
          row.v[c.id] = c.type === "check" ? /^(yes|y|true|x|1)$/i.test(v) : c.type === "number" ? (v === "" || isNaN(+v) ? v : +v) : v;
        });
        t.rows.push(row);
      });
      touch(t); return rows.length;
    }
    function pickCsv(done) {
      var inp = h("input", { type: "file", accept: ".csv,text/csv" });
      inp.addEventListener("change", function () {
        var f = inp.files[0]; if (!f) return;
        var rd = new FileReader(); rd.onload = function () { done(String(rd.result), f.name.replace(/\.csv$/i, "")); }; rd.readAsText(f);
      });
      inp.click();
    }

    // ------------------------------------------------------------ all tables
    function createPopover(anchor) {
      var name = h("input", { class: "text-input", placeholder: "Table name", maxlength: 120 });
      function make(cols) {
        var t = newTable(name.value.trim() || "Untitled table", cols); A.closePopover(); A.scheduleSave(); A.go("#/tables/" + t.id);
      }
      A.openPopover(anchor, "Create table", h("div", null, h("label", { class: "field-label", style: { marginTop: 0 } }, "Name"), name,
        h("label", { class: "field-label" }, "Start with"),
        h("button", { class: "menu-item", onclick: function () { make([["Name", "text"], ["Notes", "text"]]); } }, "Blank table"),
        Object.keys(STARTERS).map(function (k) {
          return h("button", { class: "menu-item", onclick: function () { if (!name.value.trim()) name.value = k; make(STARTERS[k]); } },
            k + " (" + STARTERS[k].map(function (c) { return c[0]; }).join(", ") + ")");
        }),
        h("button", { class: "menu-item", onclick: function () {
          pickCsv(function (text, fname) {
            var t = newTable(name.value.trim() || fname, []), n = importCsv(t, text);
            A.closePopover(); A.scheduleSave(); A.go("#/tables/" + t.id); A.toast(n + " rows imported.");
          });
        } }, "A CSV file from Excel…")));
      name.focus();
    }
    function home() {
      var list = tables().slice().sort(function (a, b) { return b.updated - a.updated; });
      return h("div", { class: "extra-scroll" }, h("div", { class: "pl-page" },
        h("div", { class: "pl-head" }, h("div", null, h("div", { class: "pl-eyebrow" }, "Tables"), h("h1", null, A.PACK_NAME),
          h("p", { class: "pl-sub" }, "Light tables for inventories, contacts and other lists. They open in Excel as CSV.")),
          h("button", { class: "btn-primary", onclick: function (e) { createPopover(e.currentTarget); } }, icon("plus"), "Create table")),
        list.length ? h("div", { class: "pk-tiles" }, list.map(function (t) {
          return h("button", { class: "pk-tile", onclick: function () { A.go("#/tables/" + t.id); } }, h("b", null, t.name),
            h("span", null, t.rows.length + (t.rows.length === 1 ? " row" : " rows") + " · " + t.cols.length + " columns · updated " + A.timeAgo(t.updated)));
        })) : h("div", { class: "pk-empty" }, "No tables yet. Create one for an equipment inventory, a contact list or anything else you track in rows.")));
    }

    // ------------------------------------------------------------ one table
    function colPopover(anchor, t, c) {
      var name = h("input", { class: "text-input", value: c.name, maxlength: 80 });
      var type = h("select", null, Object.keys(TYPES).map(function (k) { return h("option", { value: k, selected: k === c.type }, TYPES[k]); }));
      var i = t.cols.indexOf(c);
      function done() { c.name = name.value.trim() || c.name; c.type = type.value; touch(t); A.closePopover(); A.commit(); }
      name.addEventListener("keydown", function (e) { if (e.key === "Enter") done(); });
      A.openPopover(anchor, "Column", h("div", null, h("label", { class: "field-label", style: { marginTop: 0 } }, "Name"), name,
        h("label", { class: "field-label" }, "Type"), type,
        h("div", { class: "actions" }, h("button", { class: "btn-primary", onclick: done }, "Save")),
        h("hr"),
        h("button", { class: "menu-item", onclick: function () { sort = { id: t.id, col: c.id, dir: 1 }; A.closePopover(); A.render(); } }, "Sort A → Z"),
        h("button", { class: "menu-item", onclick: function () { sort = { id: t.id, col: c.id, dir: -1 }; A.closePopover(); A.render(); } }, "Sort Z → A"),
        i > 0 ? h("button", { class: "menu-item", onclick: function () { t.cols.splice(i, 1); t.cols.splice(i - 1, 0, c); A.closePopover(); A.commit(); } }, "Move left") : null,
        i < t.cols.length - 1 ? h("button", { class: "menu-item", onclick: function () { t.cols.splice(i, 1); t.cols.splice(i + 1, 0, c); A.closePopover(); A.commit(); } }, "Move right") : null,
        h("button", { class: "menu-item danger", onclick: function () {
          if (!confirm("Delete the column “" + c.name + "” and everything in it?")) return;
          t.cols.splice(i, 1); t.rows.forEach(function (r) { delete r.v[c.id]; }); touch(t); A.closePopover(); A.commit();
        } }, "Delete column")));
      name.focus(); name.select();
    }
    function menu(anchor, t) {
      A.openPopover(anchor, "Table", h("div", null,
        h("button", { class: "menu-item", onclick: function () { A.closePopover(); A.downloadBlob(A.safeName(t.name) + ".csv", "﻿" + toCsv(t), "text/csv"); } }, "Download as CSV (Excel)"),
        h("button", { class: "menu-item", onclick: function () { pickCsv(function (text) { var n = importCsv(t, text); A.closePopover(); A.commit(); A.toast(n + " rows added."); }); } }, "Add rows from a CSV file…"),
        h("hr"),
        h("button", { class: "menu-item danger", onclick: function () {
          if (!confirm("Delete the table “" + t.name + "”? This cannot be undone (except from a " + A.CACHE_NAME + " backup).")) return;
          tables().splice(tables().indexOf(t), 1); A.closePopover(); A.scheduleSave(); A.go("#/tables");
        } }, "Delete table")));
    }
    function cellInput(t, r, c) {
      var v = r.v[c.id], inp;
      if (c.type === "check") inp = h("input", { type: "checkbox", checked: !!v });
      else inp = h("input", { type: c.type === "number" ? "number" : c.type === "date" ? "date" : "text", value: v == null ? "" : String(v), step: c.type === "number" ? "any" : null });
      inp.addEventListener("change", function () {
        r.v[c.id] = c.type === "check" ? inp.checked : c.type === "number" ? (inp.value === "" ? "" : +inp.value) : inp.value;
        touch(t); A.scheduleSave();
      });
      inp.addEventListener("keydown", function (e) {
        if (e.key !== "Enter") return;
        var td = inp.closest("td"), tr = td.parentNode, next = tr.nextElementSibling;
        if (!next && !query) { inp.blur(); addRow(t, td.cellIndex); return; }
        if (next) { var n = next.children[td.cellIndex].querySelector("input"); if (n) n.focus(); }
      });
      return inp;
    }
    function addRow(t, focusCol) {
      t.rows.push({ id: A.uid(), v: {} }); touch(t); A.commit();
      var rows = A.$all(".pk-grid tbody tr"), last = rows[rows.length - 1];
      if (last) { var c = last.children[focusCol || 0].querySelector("input"); if (c) c.focus(); }
    }
    function shown(t) {
      var q = query.toLowerCase();
      var rows = t.rows.filter(function (r) { return !q || t.cols.some(function (c) { return String(r.v[c.id] == null ? "" : r.v[c.id]).toLowerCase().indexOf(q) >= 0; }); });
      if (sort.id === t.id && sort.col) {
        rows = rows.slice().sort(function (a, b) {
          var x = a.v[sort.col], y = b.v[sort.col];
          x = x == null ? "" : x; y = y == null ? "" : y;
          if (typeof x === "number" && typeof y === "number") return (x - y) * sort.dir;
          return String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: "base" }) * sort.dir;
        });
      }
      return rows;
    }
    function view(t) {
      var nameBtn = h("button", { class: "pk-name", title: "Rename table", onclick: function () {
        var inp = h("input", { class: "text-input", value: t.name, maxlength: 120, style: { fontSize: "22px", fontWeight: 700, maxWidth: "420px" } }), ended = false;
        function fin(save) { if (ended) return; ended = true; var v = inp.value.trim(); if (save && v) { t.name = v; touch(t); A.commit(); } else A.render(); }
        inp.addEventListener("blur", function () { fin(true); });
        inp.addEventListener("keydown", function (e) { if (e.key === "Enter") fin(true); if (e.key === "Escape") fin(false); });
        nameBtn.replaceWith(inp); inp.focus(); inp.select();
      } }, t.name);
      var search = h("input", { class: "text-input pk-search", placeholder: "Search this table…", value: query });
      var body = h("tbody");
      function fillBody() {
        body.innerHTML = "";
        shown(t).forEach(function (r) {
          body.appendChild(h("tr", null, t.cols.map(function (c) { return h("td", null, cellInput(t, r, c)); }),
            h("td", { class: "pk-x" }, h("button", { class: "icon-btn small", title: "Delete row", onclick: function () {
              var i = t.rows.indexOf(r); t.rows.splice(i, 1); touch(t); A.commit();
              A.toast("Row deleted.", function () { t.rows.splice(i, 0, r); A.commit(); });
            } }, icon("close")))));
        });
        count.textContent = (query ? body.children.length + " of " : "") + t.rows.length + (t.rows.length === 1 ? " row" : " rows");
      }
      var count = h("span");
      search.addEventListener("input", function () { query = search.value; fillBody(); });
      var sorted = sort.id === t.id && sort.col;
      var grid = h("table", { class: "pk-grid" },
        h("thead", null, h("tr", null, t.cols.map(function (c) {
          return h("th", null, h("button", { onclick: function (e) { colPopover(e.currentTarget, t, c); } }, c.name,
            h("span", { class: "pk-type" }, sorted === c.id ? (sort.dir > 0 ? "▲" : "▼") : TYPES[c.type])));
        }), h("th", { class: "pk-add" }, h("button", { title: "Add column", onclick: function () {
          var c = { id: A.uid(), name: "Column " + (t.cols.length + 1), type: "text" }; t.cols.push(c); touch(t); A.commit();
          var ths = A.$all(".pk-grid th button"); colPopover(ths[ths.length - 2], t, c);
        } }, icon("plus"))))),
        body);
      fillBody();
      return h("div", { class: "extra-scroll" }, h("div", { class: "pl-page pk-wide" },
        h("div", { class: "pk-bar" }, h("button", { class: "btn subtle", onclick: function () { A.go("#/tables"); } }, icon("back"), "All tables")),
        h("div", { class: "pk-bar" }, nameBtn, h("div", { class: "header-spacer" }), search,
          sorted ? h("button", { class: "btn subtle", onclick: function () { sort = { id: "", col: "", dir: 1 }; A.render(); } }, "Clear sort") : null,
          h("button", { class: "btn-primary", onclick: function () { addRow(t, 0); } }, icon("plus"), "Add row"),
          h("button", { class: "btn icon-only", title: "Table menu", onclick: function (e) { menu(e.currentTarget, t); } }, icon("dots"))),
        h("div", { class: "pk-grid-wrap" }, grid),
        h("div", { class: "pk-foot" }, count, h("span", null, "Press Enter to go down a row. Changes save on their own."))));
    }

    A.registerView("tables", function () {
      var t = A.route.tableId ? find(A.route.tableId) : null;
      return t ? view(t) : home();
    });
  });
})();
