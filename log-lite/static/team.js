/* Cairn Log Lite: the Team folder page. Plain JavaScript, no libraries.
   Loaded by app.js the first time the Team page is opened.
   Putting the data file in a folder everyone can reach (a network drive) lets the whole team
   read and edit the same pages. Each person still runs their own copy of Cairn Log Lite. */
(function () {
  "use strict";
  window.CairnLogTool("team", function (A) {
    var h = A.h, icon = A.icon;
    var info = null, busy = false, err = "", loading = false;

    function load() {
      if (loading) return;
      loading = true;
      fetch("/api/settings", { cache: "no-store" }).then(function (r) { return r.json(); })
        .then(function (j) { info = j; loading = false; A.render(); })
        .catch(function () { loading = false; err = "Could not reach the Cairn Log window."; A.render(); });
    }
    function useFolder(folder) {
      busy = true; err = ""; A.render();
      fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ folder: folder }) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "HTTP " + r.status); return j; }); })
        .then(function (j) {
          info = j; busy = false;
          A.reload(function () {
            A.toast(!folder ? "Back to the pages saved on this computer." :
              j.joined ? "Joined the team folder. You now see your team's pages." : "Team folder set up with your pages. Send your teammates the folder path.");
          });
        })
        .catch(function (e) { busy = false; err = e.message; A.render(); });
    }

    function step(n, title, body) {
      return h("div", { class: "team-step" }, h("span", { class: "team-num" }, String(n)), h("div", null, h("b", null, title), h("div", { class: "muted" }, body)));
    }

    function view() {
      var page = h("div", { class: "doc-page team-page" }, h("h1", { class: "page-title" }, "Team folder"));
      if (A.isPreview() || A.isLocal()) {
        page.appendChild(h("p", null, "The team folder needs Cairn Log to be started with server.py (or the Start Cairn Log launcher). Right now pages are only kept in this browser."));
        return page;
      }
      if (!info) { if (!err) load(); page.appendChild(h("p", { class: "muted" }, err || "Loading\u2026")); return page; }
      var shared = !info.isDefault;
      page.appendChild(h("div", { class: "team-status" + (shared ? " on" : "") },
        h("div", { class: "team-status-head" }, shared ? "Shared with your team" : "Saved on this computer only"),
        h("div", { class: "team-path" }, "Data file: ", h("code", null, info.dataFile)),
        h("div", { class: "team-path" }, "Hourly backups: ", h("code", null, info.backups))));

      if (info.fromCommandLine) {
        page.appendChild(h("p", { class: "muted" }, "The data file was chosen when Cairn Log was started (with --data). To change it, change the launcher or start it without --data."));
        return page;
      }

      var input = h("input", { class: "text-input", placeholder: "For example  S:\\Team\\Docs  or  \\\\county-fs01\\Shared\\Team Docs", value: shared ? info.folder : "" });
      var go = h("button", { class: "btn-primary", disabled: busy, onclick: function () { var v = input.value.trim(); if (v) useFolder(v); } }, busy ? "Working\u2026" : shared ? "Switch folder" : "Use this folder");
      input.addEventListener("keydown", function (e) { if (e.key === "Enter" && input.value.trim()) useFolder(input.value.trim()); });
      page.appendChild(h("h2", { class: "docs-h2" }, shared ? "Change the team folder" : "Share with your team"));
      page.appendChild(h("p", null, "Pick a folder that everyone on the team can open, such as a shared network drive. Paste its full path here."));
      page.appendChild(h("div", { class: "team-form" }, input, go));
      if (err) page.appendChild(h("div", { class: "team-error" }, err));
      page.appendChild(h("div", { class: "team-steps" },
        step(1, "The first person picks the folder", "If the folder has no Cairn Log yet, your pages are copied into it to start the team's copy."),
        step(2, "Each teammate runs their own Cairn Log Lite", "Send them the Cairn Log Lite zip. They unzip it, start it, open this page and paste the same folder path. They then see the team's pages (their own starter pages stay on their computer)."),
        step(3, "Everyone writes at the same time", "Changes from others appear within about 15 seconds. If two people change the same page at once, both versions are kept: the other one is in the page history.")));
      page.appendChild(h("p", { class: "muted" }, "Tip: a mapped network drive works best. A folder that OneDrive or Teams syncs can work, but if two people save at the exact same moment the sync may make a \u201cconflicted copy\u201d of the file instead of merging."));
      if (shared) {
        page.appendChild(h("h2", { class: "docs-h2" }, "Stop using the team folder"));
        page.appendChild(h("p", null, "Go back to the data file next to Cairn Log on this computer. It has the pages as they were before you joined the team folder. The team folder is left as it is."));
        page.appendChild(h("button", { class: "btn", disabled: busy, onclick: function () {
          if (confirm("Stop using the team folder on this computer?")) useFolder("");
        } }, icon("back"), "Use this computer only"));
      }
      return page;
    }
    return { view: view };
  });
})();
