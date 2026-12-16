/* Cairn Log Lite: sharing and exporting pages. Plain JavaScript, no libraries.
   Loaded by app.js the first time Share or Import is used.
   - Share file (.docs.json): for someone with their own copy of Cairn Log or Cairn Log Lite. Importing a
     newer copy later updates the same pages (the old text goes into each page's history).
   - Web page (.html): one read-only file anyone can open in a browser, with pictures built in.
   - Markdown (.md): plain text for other tools. */
(function () {
  "use strict";
  window.CairnLogTool("share", function (A) {
    var h = A.h, icon = A.icon, MD = A.MD;
    function S() { return A.state(); }
    var SHARE_KIND = "inbrowser-kanban-docs";  // same format as full Cairn, so files go both ways

    function shareKey(x) { return x.shareId || x.id; }
    function pageByShareKey(key) { return S().pages.filter(function (p) { return !p.deleted && shareKey(p) === key; })[0] || null; }
    function treeOrder(spaceId, parentId) {
      var out = [];
      (function walk(pid) { A.childPages(spaceId, pid).forEach(function (p) { out.push(p); walk(p.id); }); })(parentId);
      return out;
    }
    function sharePages(space, page, withChildren) {
      if (!page) return treeOrder(space.id, null);
      return [page].concat(withChildren ? treeOrder(space.id, page.id) : []);
    }
    // Links to pages outside the shared set become [[Page title]], which finds a page with that title, if any.
    function portableBody(body, inSet) {
      return body.replace(/\[([^\]]*)\]\(#\/docs\/p\/([A-Za-z0-9]+)\)/g, function (a, t, id) {
        var p = A.findPage(id);
        if (p && inSet[p.id]) return "[" + t + "](#/docs/p/" + shareKey(p) + ")";
        return p ? "[[" + p.title + (t && t !== p.title ? "|" + t : "") + "]]" : t;
      });
    }
    function buildShare(space, pages) {
      var inSet = {}, files = {}, state = S();
      pages.forEach(function (p) { inSet[p.id] = 1; });
      var out = pages.map(function (p) {
        var body = portableBody(p.body, inSet);
        body.replace(/\(attachment:([A-Za-z0-9]+)\)/g, function (a, id) { if (state.files[id]) files[id] = state.files[id]; return a; });
        var parent = p.parentId && inSet[p.parentId] ? shareKey(A.findPage(p.parentId)) : null;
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
    function pageMarkdown(page) {
      var files = S().files;
      var body = page.body.replace(/\(attachment:([A-Za-z0-9]+)\)/g, function (a, id) { return files[id] ? "(" + files[id] + ")" : a; });
      return "# " + page.title + "\n\n" + body + "\n";
    }

    function sharePopover(anchor, space, page) {
      var kids = page ? A.descendants(page).length : 0;
      var withKids = kids > 0, scope = null;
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
      A.openPopover(anchor, page ? "Share page" : "Share space", h("div", null,
        scope,
        h("button", { class: "share-option", onclick: function () {
          downloadBlob(name + ".html", docsHtml(space, pages(), name), "text/html");
          A.closePopover(); A.toast("Web page downloaded. It opens in any browser, so you can email it or put it on a shared drive.");
        } }, icon("book"), h("span", null, h("b", null, "Web page (.html)"), h("span", { class: "share-hint" }, "One file anyone can open in a browser and read or print. Read only. Good for people who do not run Cairn Log."))),
        h("button", { class: "share-option", onclick: function () {
          downloadBlob(name + ".docs.json", JSON.stringify(buildShare(space, pages()), null, 1), "application/json");
          A.closePopover(); A.toast("Share file downloaded. The other person uses Import shared docs on the Cairn Log home page.");
        } }, icon("doc"), h("span", null, h("b", null, "Share file"), h("span", { class: "share-hint" }, "For someone with their own copy of Cairn Log. They can import a newer copy later to update it. (Teammates using the same team folder already see every page.)"))),
        h("button", { class: "share-option", onclick: function () {
          if (page && !withKids) downloadBlob(page.title + ".md", pageMarkdown(page), "text/markdown;charset=utf-8");
          else exportPagesMd(space, pages(), name);
          A.closePopover();
        } }, icon("desc"), h("span", null, h("b", null, "Markdown (.md)"), h("span", { class: "share-hint" }, "Plain text with Markdown formatting, for other tools.")))));
    }
    function exportPagesMd(space, pages, name) {
      var inSet = {}; pages.forEach(function (p) { inSet[p.id] = 1; });
      function depth(p) { var d = 0, c = p; while (c.parentId && inSet[c.parentId]) { d++; c = A.findPage(c.parentId); } return d; }
      var parts = pages.map(function (p) { return pageMarkdown(p).replace(/^# /, new Array(Math.min(depth(p) + 1, 6) + 1).join("#") + " "); });
      var head = pages.length && pages[0].parentId === null && name === space.name ? "# " + space.name + "\n\n" + (space.desc ? space.desc + "\n\n" : "") : "";
      downloadBlob(name + ".md", head + parts.join("\n---\n\n"), "text/markdown;charset=utf-8");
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
      var esc = MD.escape, inSet = {}, byTitle = {}, files = S().files;
      pages.forEach(function (p) { inSet[p.id] = 1; byTitle[p.title.trim().toLowerCase()] = p; });
      function depth(p) { var d = 0, c = p; while (c.parentId && inSet[c.parentId]) { d++; c = A.findPage(c.parentId); } return d; }
      var opts = {
        readOnly: true, noCreate: true,
        resolveWiki: function (name) { var p = byTitle[name.trim().toLowerCase()]; return p ? { href: "#p-" + p.id, cls: "page-ref" } : null; },
        resolveImage: function (u) { var m = /^attachment:(.+)$/.exec(u); return m ? (files[m[1]] || "") : u; },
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
          esc(A.fmtTime(p.updated)) + (p.by ? " by " + esc(p.by) : "") + '</div><div class="md">' + html + '</div><a class="top" href="#top">Back to top</a></section>');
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
        sections.join("") + "<div class=\"foot\">Exported from " + esc(A.LOG_NAME) + " on " + esc(A.fmtTime(Date.now())) + ".</div></main></div></body></html>\n";
    }

    // ---------- importing a share file
    function importPicker(anchor, targetSpace) {
      var inp = h("input", { type: "file", accept: ".json,application/json" });
      inp.addEventListener("change", function () {
        var f = inp.files[0]; if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          var data = null;
          try { data = JSON.parse(r.result); } catch (e) { data = null; }
          if (!data || data.kind !== SHARE_KIND || !Array.isArray(data.pages) || !data.space) { alert("That file is not a " + A.LOG_NAME + " share file (.docs.json)."); return; }
          importDialog(anchor, data, targetSpace);
        };
        r.readAsText(f);
      });
      inp.click();
    }
    function importDialog(anchor, data, targetSpace) {
      var state = S();
      var pages = data.pages.filter(function (p) { return p && p.key && typeof p.title === "string"; });
      var matched = pages.filter(function (p) { return pageByShareKey(p.key); });
      var sameSpace = state.spaces.filter(function (s) { return !s.archived && shareKey(s) === data.space.key; })[0] || null;
      var mode = matched.length ? "update" : "new";
      var open = A.openSpaces();
      var defaultTarget = targetSpace ? targetSpace.id : sameSpace ? sameSpace.id : data.whole ? "__new" : (open[0] ? open[0].id : "__new");
      var spaceSel = h("select", null,
        h("option", { value: "__new" }, "A new space called “" + data.space.name + "”"),
        open.map(function (s) { return h("option", { value: s.id }, s.name); }));
      spaceSel.value = defaultTarget;
      var targetBox = h("div", null, h("label", { class: "field-label" }, matched.length ? "Put copies in" : "Put the pages in"), spaceSel);
      var body = h("div", null,
        h("p", { class: "share-summary" }, h("b", null, pages.length + (pages.length === 1 ? " page" : " pages")), " from “" + data.space.name + "”" +
          (data.exported ? ", shared " + A.fmtTime(data.exported) : "") + "."));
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
        A.closePopover(); A.scheduleSave();
        A.go(res.first ? "#/docs/p/" + res.first : "#/docs/s/" + res.spaceId);
        A.toast((res.added ? res.added + " page(s) added" : "") + (res.added && res.updated ? ", " : "") + (res.updated ? res.updated + " updated" : "") +
          (!res.added && !res.updated ? "Nothing new to import" : "") + ".");
      } }, "Import")));
      A.openPopover(anchor, "Import shared docs", body);
    }
    function applyShare(data, pages, mode, target) {
      var state = S(), keep = mode !== "copy";   // keep the link to the original pages so a newer share file can update them
      var fileMap = {};
      Object.keys(data.files || {}).forEach(function (id) {
        var url = data.files[id];
        if (typeof url !== "string" || !/^data:image\//.test(url)) return;
        var nid = state.files[id] && state.files[id] !== url ? A.uid() : id;
        state.files[nid] = url; fileMap[id] = nid;
      });
      var space = null;
      if (mode === "update") {
        var first = pages.map(function (p) { return pageByShareKey(p.key); }).filter(Boolean)[0];
        space = A.findSpace(first.spaceId);
      } else if (target === "__new" || !A.findSpace(target)) {
        space = A.newSpace(data.space.name, data.space.color || A.SPACE_COLORS[0]);
        space.desc = data.space.desc || "";
        if (keep) space.shareId = data.space.key;
      } else space = A.findSpace(target);

      var keyToId = {}, created = [], updated = 0, now = Date.now();
      pages.forEach(function (sp) {
        var local = mode === "update" ? pageByShareKey(sp.key) : null;
        if (local) { keyToId[sp.key] = local.id; return; }
        var parentId = sp.parent && keyToId[sp.parent] ? keyToId[sp.parent] : null;
        var p = A.newPage(space.id, parentId, sp.title || "Untitled page", "");
        p.created = sp.created || now; delete p.by;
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
          p.history.unshift({ ts: p.updated, title: p.title, body: p.body, by: p.by || "" });
          if (p.history.length > A.MAX_HISTORY) p.history.length = A.MAX_HISTORY;
          p.title = nt; p.body = nb; p.updated = now; delete p.by; updated++;
        });
      }
      created.forEach(function (c) { if (c.page.parentId) A.setTreeOpen(c.page.parentId, true); });
      var firstPage = pages.length ? keyToId[pages[0].key] : null;
      return { spaceId: space.id, added: created.length, updated: updated, first: data.whole ? null : firstPage };
    }

    return { sharePopover: sharePopover, importPicker: importPicker };
  });
})();
