/* Cairn Camp (My Work) and Cairn Trail (calendar and timeline) pages. Plain JavaScript, no libraries.
   Loaded by app.js the first time one of these pages is opened. It reads the same data as the
   boards (nothing is copied), so a change here is a change on the board and the other way round. */
(function () {
  "use strict";
  window.CairnExtras(function (A) {
    var h = A.h, icon = A.icon, pad = A.pad, ymd = A.ymd, MONTHS = A.MONTHS;
    var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var FULL_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    // ------------------------------------------------------------ settings kept in this browser
    function loadPrefs(key, def) {
      try { var v = JSON.parse(localStorage.getItem(key) || "null"); if (v && typeof v === "object") return Object.assign({}, def, v); } catch (e) {}
      return Object.assign({}, def);
    }
    function savePrefs(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
    var workPrefs = loadPrefs("cairn-mywork", { who: "all", board: "" });
    var calPrefs = loadPrefs("cairn-calendar", { hidden: [], tasks: true, addBoard: "", hiddenCals: [], tlMeetings: false });

    // ------------------------------------------------------------ dates
    function parseYmd(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
    function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
    function dayDiff(a, b) { return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000); }
    function today() { var t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
    function shortDate(d) { return DAYS[d.getDay()] + ", " + MONTHS[d.getMonth()] + " " + d.getDate(); }
    function fmtClock(due) {
      var m = /T(\d{2}):(\d{2})/.exec(due || ""); if (!m) return "";
      var hr = +m[1], ap = hr >= 12 ? "PM" : "AM"; hr = hr % 12 || 12;
      return hr + (m[2] === "00" ? "" : ":" + m[2]) + " " + ap;
    }
    function shiftCardDates(card, days) {
      if (!days) return;
      var d = parseYmd(card.due); if (!d) return;
      card.due = ymd(addDays(d, days)) + (card.due.slice(10) || "T17:00");
      if (card.start) card.start = ymd(addDays(parseYmd(card.start), days));
    }

    // ------------------------------------------------------------ the items with dates, read live from the boards
    function boardColor(b) {
      var m = /#[0-9a-f]{6}/i.exec(b.bg || ""); return m ? m[0] : "#0e7c74";
    }
    function openBoards() { return A.state.boards.filter(function (b) { return !b.archived && !b.template; }); }
    // Every open card and task, with what the pages need to know about it.
    function collect(opts) {
      var out = [], now = Date.now();
      openBoards().forEach(function (b) {
        if (opts && opts.board && b.id !== opts.board) return;
        if (opts && opts.hidden && opts.hidden.indexOf(b.id) >= 0) return;
        b.lists.forEach(function (l) {
          if (l.archived) return;
          l.cards.forEach(function (c) {
            if (c.archived) return;
            var done = A.isCardDone({ board: b, list: l, card: c });
            var due = c.due ? A.parseDue(c.due) : null;
            out.push({ kind: "card", board: b, list: l, card: c, date: c.due ? c.due.slice(0, 10) : "", done: done,
              overdue: !done && !!due && due.getTime() < now });
            c.checklists.forEach(function (cl) {
              cl.items.forEach(function (it) {
                if (!it.due) return;
                var st = A.taskDueState(it);
                out.push({ kind: "task", board: b, list: l, card: c, task: it, date: it.due.slice(0, 10), done: it.done || done,
                  overdue: !it.done && !done && st === "overdue" });
              });
            });
          });
        });
      });
      return out;
    }
    function sortItems(a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      var ta = a.kind === "card" ? a.card.due : a.date + "T99", tb = b.kind === "card" ? b.card.due : b.date + "T99";
      return ta < tb ? -1 : ta > tb ? 1 : 0;
    }
    function itemTitle(it) { return it.kind === "task" ? it.task.text : it.card.title; }
    function setDone(it, done) {
      if (it.kind === "task") it.task.done = done; else it.card.dueComplete = done;
    }
    function completeWithUndo(it) {
      setDone(it, true); A.commit();
      A.toast("Marked “" + itemTitle(it).slice(0, 60) + "” complete.", function () { setDone(it, false); A.commit(); });
    }

    // ------------------------------------------------------------ shared bits
    function boardDot(b) { return h("span", { class: "pl-dot", style: { background: boardColor(b) } }); }
    function labelStrip(it) {
      var ls = it.board.labels.filter(function (l) { return it.card.labels.indexOf(l.id) >= 0; });
      if (!ls.length) return null;
      return h("span", { class: "pl-labels" }, ls.map(function (l) {
        return h("span", { class: "pl-label", title: l.name || A.colorName(l.color), style: { background: A.labelHex(l.color), color: A.isDarkLabel(l.color) ? "#fff" : "" } }, l.name || "");
      }));
    }
    function pageHead(title, sub, right) {
      return h("div", { class: "pl-head" }, h("div", null, h("div", { class: "pl-eyebrow" }, "My Work"), h("h1", null, title), sub ? h("p", { class: "pl-sub" }, sub) : null), h("div", { class: "pl-head-right" }, right));
    }
    function segmented(options, value, onPick) {
      return h("div", { class: "pl-seg", role: "group" }, options.map(function (o) {
        return h("button", { class: o[0] === value ? "on" : "", onclick: function () { onPick(o[0]); } }, o[1]);
      }));
    }

    // ============================================================ My Work
    function myWork() {
      var t0 = today(), todayStr = ymd(t0), weekEnd = ymd(addDays(t0, 7));
      var boards = openBoards();
      if (workPrefs.board && !A.findBoard(workPrefs.board)) workPrefs.board = "";
      var all = collect({ board: workPrefs.board });
      var mineOnly = workPrefs.who === "mine";
      var open = all.filter(function (it) { return !it.done && (!mineOnly || it.card.mine); });
      var groups = { overdue: [], today: [], week: [], later: [], nodate: [] };
      open.forEach(function (it) {
        if (!it.date) { if (it.kind === "card" && it.card.mine) groups.nodate.push(it); return; }
        if (it.overdue) groups.overdue.push(it);
        else if (it.date === todayStr) groups.today.push(it);
        else if (it.date <= weekEnd) groups.week.push(it);
        else groups.later.push(it);
      });
      Object.keys(groups).forEach(function (k) { groups[k].sort(sortItems); });
      var mineCount = all.filter(function (it) { return it.kind === "card" && it.card.mine && !it.done; }).length;

      var whoSeg = segmented([["all", "Everything"], ["mine", "Assigned to me"]], workPrefs.who, function (v) { workPrefs.who = v; savePrefs("cairn-mywork", workPrefs); A.render(); });
      var boardSel = h("select", { class: "pl-select", title: "Show one board", onchange: function (e) { workPrefs.board = e.target.value; savePrefs("cairn-mywork", workPrefs); A.render(); } },
        h("option", { value: "" }, "All boards"),
        boards.map(function (b) { var o = h("option", { value: b.id }, b.title); if (b.id === workPrefs.board) o.selected = true; return o; }));

      function stat(key, label, n, cls) {
        return h("button", { class: "pl-stat " + (cls || "") + (n ? "" : " zero"), onclick: function () {
          var sec = A.$("#mw-" + key); if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
        } }, h("span", { class: "pl-stat-n" }, String(n)), h("span", { class: "pl-stat-l" }, label));
      }
      var stats = h("div", { class: "pl-stats" },
        stat("overdue", "Overdue", groups.overdue.length, "bad"),
        stat("today", "Due today", groups.today.length, "warn"),
        stat("week", "Next 7 days", groups.week.length, ""),
        stat(mineOnly ? "nodate" : "mine", "Assigned to me", mineCount, "mine"));

      function row(it) {
        var cb = h("input", { type: "checkbox", title: it.kind === "task" ? "Mark task done" : "Mark due date complete",
          onclick: function (e) { e.stopPropagation(); }, onchange: function () { completeWithUndo(it); } });
        var when = "";
        if (it.date) {
          var d = parseYmd(it.date);
          when = (it.date === todayStr ? "Today" : it.date === ymd(addDays(t0, 1)) ? "Tomorrow" : it.date === ymd(addDays(t0, -1)) ? "Yesterday" : shortDate(d) + (d.getFullYear() !== t0.getFullYear() ? ", " + d.getFullYear() : ""));
          if (it.kind === "card" && fmtClock(it.card.due) && fmtClock(it.card.due) !== "5 PM") when += ", " + fmtClock(it.card.due);
        }
        return h("div", { class: "pl-row" + (it.kind === "task" ? " task" : ""), tabindex: "0", title: "Open the card",
          onclick: function () { A.openCard(it.card.id); },
          onkeydown: function (e) { if (e.key === "Enter") A.openCard(it.card.id); } },
          it.date ? cb : h("span", { class: "pl-cb-space" }),
          h("div", { class: "pl-row-main" },
            h("div", { class: "pl-row-title" }, it.kind === "task" ? icon("check", "pl-task-ico") : null, itemTitle(it),
              it.card.mine ? h("span", { class: "me-chip", title: "Assigned to me" }, "Me") : null),
            h("div", { class: "pl-row-where" }, boardDot(it.board), it.board.title + " › " + it.list.title + (it.kind === "task" ? " › " + it.card.title : ""))),
          labelStrip(it),
          when ? h("span", { class: "pl-when" + (it.overdue ? " bad" : it.date === todayStr ? " warn" : "") }, when) : null);
      }
      var LIMIT = 40;
      function section(key, title, items, empty, cls) {
        if (!items.length && !empty) return null;
        var sec = h("section", { class: "pl-section " + (cls || ""), id: "mw-" + key },
          h("h2", null, title, h("span", { class: "pl-count" }, String(items.length))));
        if (!items.length) sec.appendChild(h("p", { class: "pl-empty" }, empty));
        var shown = sectionOpen[key] ? items : items.slice(0, LIMIT);
        sec.appendChild(h("div", { class: "pl-rows" }, shown.map(row)));
        if (shown.length < items.length) sec.appendChild(h("button", { class: "btn subtle pl-more", onclick: function () { sectionOpen[key] = true; A.render(); } }, "Show " + (items.length - shown.length) + " more"));
        return sec;
      }
      var nothing = !open.length;
      var page = h("div", { class: "pl-page mywork" },
        pageHead(A.CAMP_NAME, mineOnly ? "Cards assigned to you, and their tasks, across your boards." : "Everything due, overdue or assigned to you across your boards.",
          [whoSeg, boardSel]),
        stats,
        backupNudge(),
        nothing ? h("div", { class: "pl-allclear" }, h("div", { class: "pl-allclear-big" }, "All clear"),
          h("p", null, mineOnly ? "Nothing is assigned to you. Open a card and choose “Assign to me” to see it here." : "Nothing is due. Give a card or a task a due date, or assign a card to yourself, to see it here.")) : null,
        section("overdue", "Overdue", groups.overdue, null, "bad"),
        section("today", "Today", groups.today, nothing ? null : "Nothing due today.", "warn"),
        section("week", "Next 7 days", groups.week, null),
        section("later", "Later", groups.later, null),
        section(mineOnly ? "nodate" : "mine", "Assigned to me, no due date", groups.nodate, null),
        h("p", { class: "pl-foot" }, "Tip: tick a box to complete it. Cards in a Done list and ticked due dates drop off this page."));
      return h("div", { class: "extra-scroll" }, page);
    }
    var sectionOpen = {};
    function backupNudge() {
      var last = A.state.lastBackupAt || 0;
      if (A.PREVIEW || Date.now() - last < 14 * 86400000) return null;
      var hasWork = A.state.boards.some(function (b) { return b.lists.some(function (l) { return l.cards.length > 5; }); });
      if (!hasWork) return null;
      return h("div", { class: "pl-nudge" }, h("span", { class: "pl-nudge-ico", html: A.ICONS.archive }),
        h("span", null, last ? "Your last full backup was " + A.timeAgo(last) + "." : "You haven’t downloaded a full backup yet."),
        h("button", { class: "btn-primary", onclick: function () { A.go("#/backup"); } }, "Back up now"));
    }

    // ============================================================ Calendar (month)
    // Calendar addresses: #/calendar/2026-12 (month), #/calendar/week/2026-12-09, #/calendar/day/2026-12-09.
    // A bare #/calendar opens the view used last, at today.
    function calRoute() {
      var m = /^(?:(day|week)\/)?(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(A.route.date || "");
      if (!m) return { mode: calPrefs.view || "month", date: today() };
      return { mode: m[1] || "month", date: new Date(+m[2], +m[3] - 1, m[4] ? +m[4] : 1) };
    }
    function calHash(mode, d) {
      if (mode === "timeline") return "#/timeline/" + ymd(addDays(d, -d.getDay() - 7));
      return "#/calendar/" + (mode === "month" ? ymd(d).slice(0, 7) : mode + "/" + ymd(d));
    }
    function sameMonth(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth(); }
    var jumpToNow = false;   // set by Today, so the page scrolls to the current time once drawn
    function boardFilterButton() {
      var hidden = calPrefs.hidden.filter(function (id) { return A.findBoard(id); });
      var boards = openBoards();
      var shownCount = boards.filter(function (b) { return hidden.indexOf(b.id) < 0; }).length;
      return h("button", { class: "btn", onclick: function (e) {
        var anchor = e.currentTarget;
        function body() {
          return h("div", { class: "pl-boardpick" },
            boards.map(function (b) {
              var on = calPrefs.hidden.indexOf(b.id) < 0;
              return h("label", { class: "pl-check" }, h("input", { type: "checkbox", checked: on, onchange: function (ev) {
                calPrefs.hidden = calPrefs.hidden.filter(function (x) { return x !== b.id; });
                if (!ev.target.checked) calPrefs.hidden.push(b.id);
                savePrefs("cairn-calendar", calPrefs); A.render();
              } }), boardDot(b), b.title);
            }),
            h("hr"),
            h("label", { class: "pl-check" }, h("input", { type: "checkbox", checked: calPrefs.tasks, onchange: function (ev) {
              calPrefs.tasks = ev.target.checked; savePrefs("cairn-calendar", calPrefs); A.render();
            } }), "Show tasks with due dates"),
            calendars().length ? [h("hr"), h("div", { class: "pl-pick-head" }, "Outlook calendars")].concat(calendars().map(function (c) {
              return h("label", { class: "pl-check" }, h("input", { type: "checkbox", checked: calPrefs.hiddenCals.indexOf(c.id) < 0, onchange: function (ev) {
                setCalendarShown(c, ev.target.checked);
              } }), h("span", { class: "pl-dot round", style: { background: c.color } }), c.name);
            }), h("label", { class: "pl-check" }, h("input", { type: "checkbox", checked: calPrefs.tlMeetings, onchange: function (ev) {
              calPrefs.tlMeetings = ev.target.checked; savePrefs("cairn-calendar", calPrefs); A.render();
            } }), "Show meetings on the timeline, not just all-day events")) : null);
        }
        A.openPopover(anchor, "Show on calendar", body());
      } }, icon("filter"), shownCount === boards.length ? "All boards" : shownCount + " of " + boards.length + " boards");
    }
    // mode is day, week, month or timeline; anchor is the date the other views open at.
    function calToolbar(mode, label, anchor, prev, next) {
      var name = { day: "Day", week: "Week", month: "Month", timeline: "Timeline" }[mode];
      function goToday() { jumpToNow = true; A.go(mode === "timeline" ? "#/timeline" : calHash(mode, today())); }
      return h("div", null, h("div", { class: "pl-eyebrow" }, A.TRAIL_NAME + " \u00b7 " + name), h("div", { class: "pl-toolbar" },
        h("div", { class: "pl-nav" },
          h("button", { class: "btn icon-only", title: "Previous (\u2190)", "data-cal-key": "arrowleft", onclick: function () { A.go(prev); } }, icon("back")),
          h("button", { class: "btn", title: "Jump to today (T)", "data-cal-key": "t", onclick: goToday }, "Today"),
          h("button", { class: "btn icon-only pl-next", title: "Next (\u2192)", "data-cal-key": "arrowright", onclick: function () { A.go(next); } }, icon("back")),
          h("button", { class: "pl-jump", title: mode === "month" ? "Pick a month" : "Pick a date", onclick: function (e) { jumpPopover(e.currentTarget, mode, anchor); } },
            h("h1", null, label), icon("back", "pl-jump-caret"))),
        h("div", { class: "pl-head-right" },
          calendarsButton(),
          boardFilterButton(),
          h("div", { class: "pl-seg", role: "group" }, [["day", "Day", "d"], ["week", "Week", "w"], ["month", "Month", "m"], ["timeline", "Timeline", "l"]].map(function (o) {
            return h("button", { class: o[0] === mode ? "on" : "", title: o[1] + " (" + o[2].toUpperCase() + ")", "data-cal-key": o[2],
              onclick: function () { if (o[0] !== mode) A.go(calHash(o[0], anchor)); } }, o[1]);
          })))));
    }

    // The date jumper: a month picker in Month view, a small calendar everywhere else
    // (click its title to pick another month or year).
    function jumpPopover(anchor, mode, cur) {
      var t0 = today(), level = mode === "month" ? "months" : "days";
      var shown = new Date(cur.getFullYear(), cur.getMonth(), 1);
      var holder = h("div", { class: "pl-mini" });
      function pick(d) {
        A.closePopover();
        if (mode === "timeline") A.go(calHash("timeline", d));
        else A.go(calHash(mode, d));
      }
      function navBtn(cls, title, fn) {
        return h("button", { class: "icon-btn" + cls, title: title, onclick: function (e) { e.stopPropagation(); fn(); draw(); } }, icon("back"));
      }
      function draw() {
        holder.innerHTML = "";
        if (level === "months") {
          var y = shown.getFullYear();
          holder.appendChild(h("div", { class: "pl-mini-head" },
            navBtn("", "Previous year", function () { shown = new Date(y - 1, shown.getMonth(), 1); }),
            h("span", { class: "pl-mini-title" }, String(y)),
            navBtn(" pl-next", "Next year", function () { shown = new Date(y + 1, shown.getMonth(), 1); })));
          holder.appendChild(h("div", { class: "pl-mini-months" }, MONTHS.map(function (mn, i) {
            var d = new Date(y, i, 1);
            return h("button", { class: (sameMonth(d, cur) ? "on" : "") + (sameMonth(d, t0) ? " today" : ""), onclick: function () {
              if (mode === "month") pick(d); else { shown = d; level = "days"; draw(); }
            } }, mn);
          })));
        } else {
          var first = addDays(shown, -shown.getDay()), curWeek = ymd(addDays(cur, -cur.getDay()));
          holder.appendChild(h("div", { class: "pl-mini-head" },
            navBtn("", "Previous month", function () { shown = new Date(shown.getFullYear(), shown.getMonth() - 1, 1); }),
            h("button", { class: "pl-mini-title link", title: "Pick a month or year", onclick: function () { level = "months"; draw(); } }, FULL_MONTHS[shown.getMonth()] + " " + shown.getFullYear()),
            navBtn(" pl-next", "Next month", function () { shown = new Date(shown.getFullYear(), shown.getMonth() + 1, 1); })));
          var grid = h("div", { class: "pl-mini-days" + (mode === "week" ? " weeks" : "") }, DAYS.map(function (d) { return h("span", { class: "pl-mini-dow" }, d.charAt(0)); }));
          for (var w = 0; w < 6; w++) {
            var sunday = addDays(first, w * 7);
            var row = h("div", { class: "pl-mini-week" + (mode === "week" && ymd(sunday) === curWeek ? " on" : "") });
            for (var i = 0; i < 7; i++) (function (d) {
              row.appendChild(h("button", { class: (d.getMonth() !== shown.getMonth() ? "other" : "") + (ymd(d) === ymd(t0) ? " today" : "") + (mode !== "week" && ymd(d) === ymd(cur) ? " on" : ""),
                title: shortDate(d), onclick: function () { pick(d); } }, String(d.getDate())));
            })(addDays(sunday, i));
            grid.appendChild(row);
          }
          holder.appendChild(grid);
        }
        holder.appendChild(h("div", { class: "pl-mini-foot" }, h("button", { class: "btn subtle", onclick: function () { A.closePopover(); jumpToNow = true; A.go(mode === "timeline" ? "#/timeline" : calHash(mode, t0)); } }, "Today")));
      }
      draw();
      A.openPopover(anchor, mode === "month" ? "Go to month" : mode === "week" ? "Go to week" : "Go to date", holder);
    }

    // Keyboard: T today, arrows previous/next, D W M L switch views (not while typing or with a card open).
    document.addEventListener("keydown", function (e) {
      if ((A.route.view !== "calendar" && A.route.view !== "timeline") || A.route.cardId || e.ctrlKey || e.metaKey || e.altKey) return;
      var tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable || A.$(".popover") || A.$(".modal-backdrop, .modal")) return;
      var btn = A.$('[data-cal-key="' + e.key.toLowerCase() + '"]');
      if (btn) { e.preventDefault(); btn.click(); }
    });

    function chip(it, where) {
      var b = it.board, el = h("div", {
        class: "pl-chip" + (it.kind === "task" ? " task" : "") + (it.done ? " done" : "") + (it.overdue ? " overdue" : ""),
        draggable: "true", tabindex: "0",
        title: itemTitle(it) + "\n" + b.title + " › " + it.list.title + (it.kind === "task" ? " › " + it.card.title : "") + (it.done ? "\n(complete)" : "") + "\nDrag to another day to change the date.",
        style: { borderLeftColor: boardColor(b) },
        onclick: function () { A.openCard(it.card.id); },
        onkeydown: function (e) { if (e.key === "Enter") A.openCard(it.card.id); }
      },
        it.kind === "task" ? icon("check", "pl-task-ico") : (it.card.cover ? h("span", { class: "pl-chip-cover", style: { background: it.card.cover } }) : null),
        it.kind === "card" && fmtClock(it.card.due) !== "5 PM" ? h("span", { class: "pl-chip-time" }, fmtClock(it.card.due)) : null,
        h("span", { class: "pl-chip-text" }, itemTitle(it)),
        where ? h("span", { class: "pl-chip-where" }, it.board.title + " › " + it.list.title) : null);
      el.addEventListener("dragstart", function (e) {
        dragItem = it; el.classList.add("dragging");
        try { e.dataTransfer.setData("text/plain", itemTitle(it)); e.dataTransfer.effectAllowed = "move"; } catch (x) {}
      });
      el.addEventListener("dragend", function () { dragItem = null; el.classList.remove("dragging"); A.$all(".pl-day.drop").forEach(function (d) { d.classList.remove("drop"); }); });
      return el;
    }
    var dragItem = null;
    // time ("HH:MM") is given when a card is dropped on the hour grid of Day or Week view.
    function moveItemTo(it, dateStr, time) {
      if (it.kind === "event") { moveLocal(it.local, dateStr, time, it.date); return; }
      if (it.kind === "task") time = "";
      if (it.date === dateStr && (!time || it.card.due.slice(11, 16) === time)) return;
      var before = it.kind === "task" ? { due: it.task.due } : { due: it.card.due, start: it.card.start };
      if (it.kind === "task") it.task.due = dateStr;
      else {
        shiftCardDates(it.card, dayDiff(parseYmd(it.date), parseYmd(dateStr)));
        if (time) it.card.due = dateStr + "T" + time;
      }
      A.commit();
      A.toast("Moved to " + shortDate(parseYmd(dateStr)) + (time ? ", " + fmtClock("T" + time) : "") + ".", function () {
        if (it.kind === "task") it.task.due = before.due; else { it.card.due = before.due; it.card.start = before.start; }
        A.commit();
      });
    }

    // Moving one day of a repeating event moves only that day: it is taken out of the series and added on its own.
    function moveLocal(e, dateStr, time, fromDate) {
      if ((fromDate || e.date) === dateStr && (!time || e.time === time)) return;
      if (e.repeat) {
        var one = Object.assign({}, e, { id: A.uid(), date: fromDate, until: e.until ? ymd(addDays(parseYmd(fromDate), spanDays(e))) : "", repeat: "", repeatEnd: "", skip: [] });
        e.skip = (e.skip || []).concat([fromDate]);
        localEvents().push(one);
        var series = e;
        e = one;
        var undoSplit = function () { series.skip = series.skip.filter(function (x) { return x !== fromDate; }); removeLocal(one); };
      }
      var before = Object.assign({}, e), shift = dayDiff(parseYmd(e.date), parseYmd(dateStr));
      e.date = dateStr;
      if (e.until) e.until = ymd(addDays(parseYmd(e.until), shift));
      if (time) {
        var len = e.time ? (e.end ? toMin(e.end) - toMin(e.time) : 60) : 60;
        e.time = time; e.end = hhmm(Math.min(1439, toMin(time) + len)); e.until = "";
      }
      A.commit();
      A.toast("Moved " + (undoSplit ? "this one " : "") + "to " + shortDate(parseYmd(dateStr)) + (time ? ", " + fmtClock("T" + time) : "") + ".", function () {
        if (undoSplit) undoSplit(); else { Object.assign(e, before); A.commit(); }
      });
    }

    // ------------------------------------------------------------ Outlook calendars (.ics files)
    // Saved in the data file as state.calendars, so they travel with Cairn Cache backups. Events are
    // read-only here: Outlook stays the place to change them, and importing the file again refreshes them.
    var CAL_COLORS = ["#3d7fc4", "#8b6bd1", "#d9822b", "#c4507e", "#3f9a5b", "#5b6b80", "#b38a1d"];
    function calendars() { return A.state.calendars || []; }
    function shownCalendars() { return calendars().filter(function (c) { return calPrefs.hiddenCals.indexOf(c.id) < 0; }); }
    function setCalendarShown(c, on) {
      calPrefs.hiddenCals = calPrefs.hiddenCals.filter(function (x) { return x !== c.id; });
      if (!on) calPrefs.hiddenCals.push(c.id);
      savePrefs("cairn-calendar", calPrefs); A.render();
    }
    var occCache = {}, occCacheSize = 0;
    function eventsBetween(from, to) {
      if (!window.CairnICS) return [];
      var out = [];
      shownCalendars().forEach(function (c) {
        var k = c.id + "|" + c.importedAt + "|" + c.events.length + "|" + (+from) + "|" + (+to);
        if (!occCache[k]) {
          if (++occCacheSize > 40) { occCache = {}; occCacheSize = 1; }
          try { occCache[k] = window.CairnICS.occurrences(c, from, to); } catch (e) { console.error(e); occCache[k] = []; }
        }
        out = out.concat(occCache[k]);
      });
      return out.concat(localBetween(from, to));
    }

    // ------------------------------------------------------------ Cairn events (on the calendar, not tied to a card)
    // Kept in the data file as state.events [{id, title, date, time ("" = all day), end, until (last day of an
    // all-day event), notes, color, repeat ("", "weekly", "biweekly", "monthly"), repeatEnd, skip [dates]}].
    // They show with Outlook events and can be dragged like cards.
    var EV_COLORS = ["#0e7c74", "#3d7fc4", "#8b6bd1", "#d9822b", "#c4507e", "#3f9a5b"];
    var LOCAL_CAL = { id: "cairn", name: "Cairn events", color: EV_COLORS[0], importedAt: 0, events: [] };
    function localEvents() { return A.state.events || (A.state.events = []); }
    function toMin(t) { return +t.slice(0, 2) * 60 + +t.slice(3, 5); }
    var REPEATS = [["", "Does not repeat"], ["weekly", "Every week"], ["biweekly", "Every 2 weeks"], ["monthly", "Every month"]];
    function spanDays(e) { return e.until && e.until > e.date ? dayDiff(parseYmd(e.date), parseYmd(e.until)) : 0; }
    function localOcc(e, ds) {
      ds = ds || e.date;
      var d = parseYmd(ds), allDay = !e.time, start, end;
      if (allDay) { start = d; end = addDays(d, spanDays(e) + 1); }
      else {
        start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, toMin(e.time));
        end = e.end && e.end > e.time ? new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, toMin(e.end)) : new Date(start.getTime() + 3600000);
      }
      return { ev: { t: e.title, d: e.notes || "", u: "cairn-" + e.id, rr: e.repeat || "" }, cal: { id: "cairn", name: "Cairn", color: e.color || EV_COLORS[0] }, start: start, end: end, allDay: allDay, local: e, occDate: ds };
    }
    // The dates a repeating event falls on from a (inclusive) to b (exclusive).
    function repeatDates(e, a, b) {
      var d0 = parseYmd(e.date), out = [], endStr = e.repeatEnd || "9999", skip = e.skip || [], d, i;
      if (e.repeat === "monthly") {
        var m = Math.max(0, (a.getFullYear() - d0.getFullYear()) * 12 + a.getMonth() - d0.getMonth() - 1);
        for (i = 0; i < 40; i++, m++) {
          d = new Date(d0.getFullYear(), d0.getMonth() + m, d0.getDate());
          if (d >= b) break;
          if (d.getDate() === d0.getDate() && d >= a) out.push(d);   // months without that day are skipped
        }
      } else {
        var step = e.repeat === "biweekly" ? 14 : 7, k = Math.max(0, Math.ceil(dayDiff(d0, a) / step));
        for (i = 0; i < 400; i++, k++) { d = addDays(d0, k * step); if (d >= b) break; out.push(d); }
      }
      return out.map(ymd).filter(function (ds) { return ds <= endStr && skip.indexOf(ds) < 0; });
    }
    function localBetween(from, to) {
      var out = [];
      localEvents().forEach(function (e) {
        var dates = e.repeat ? repeatDates(e, addDays(from, -spanDays(e)), to) : [e.date];
        dates.forEach(function (ds) { var o = localOcc(e, ds); if (o.end > from && o.start < to) out.push(o); });
      });
      return out;
    }
    // Add or edit one. ev is null for a new event on dateStr (at presetTime, or all day).
    function eventForm(anchor, ev, dateStr, presetTime) {
      var isNew = !ev, e = ev || { title: "", date: dateStr, time: presetTime || "", end: "", until: "", notes: "", color: calPrefs.evColor || EV_COLORS[0], repeat: "", repeatEnd: "", skip: [] };
      var occDate = dateStr || e.date;
      var repeatSel = h("select", null, REPEATS.map(function (r) { var o = h("option", { value: r[0] }, r[1]); if (r[0] === (e.repeat || "")) o.selected = true; return o; }));
      var repeatEnd = h("input", { type: "date", class: "text-input", value: e.repeatEnd || "", title: "Leave empty to keep repeating" });
      var title = h("input", { class: "text-input", placeholder: "Event title", maxlength: 500, value: e.title });
      var dateIn = h("input", { type: "date", class: "text-input", value: e.date });
      var allDay = h("input", { type: "checkbox", checked: !e.time });
      var from = h("input", { type: "time", class: "text-input", value: e.time || "09:00" });
      var to = h("input", { type: "time", class: "text-input", value: e.end || (e.time ? hhmm(Math.min(1439, toMin(e.time) + 60)) : "10:00") });
      var until = h("input", { type: "date", class: "text-input", value: e.until || e.date });
      var notes = h("textarea", { class: "text-input pl-ev-notes", rows: 2, placeholder: "Notes (optional)" }, e.notes || "");
      var color = e.color || EV_COLORS[0];
      var swatches = h("div", { class: "pl-ev-colors" });
      function drawSwatches() {
        swatches.innerHTML = "";
        EV_COLORS.forEach(function (c) { swatches.appendChild(h("button", { class: "pl-ev-color" + (c === color ? " on" : ""), style: { background: c }, title: "Colour", onclick: function () { color = c; drawSwatches(); } })); });
      }
      drawSwatches();
      var timeRow = h("div", { class: "row" }, from, h("span", { class: "muted" }, "to"), to);
      var untilRow = h("div", { class: "row" }, h("span", { class: "muted small" }, "Until"), until);
      var endRow = h("div", { class: "row" }, h("span", { class: "muted small" }, "Ends"), repeatEnd);
      var dateLabel = h("label", { class: "field-label" }, "Date");
      function sync() {
        timeRow.style.display = allDay.checked ? "none" : ""; untilRow.style.display = allDay.checked ? "" : "none";
        endRow.style.display = repeatSel.value ? "" : "none"; dateLabel.textContent = repeatSel.value ? "First date" : "Date";
        var pop = body && body.closest(".popover");   // keep the whole box on screen as it grows
        if (pop && pop.getBoundingClientRect().bottom > window.innerHeight - 8) pop.style.top = Math.max(8, window.innerHeight - pop.offsetHeight - 8) + "px";
      }
      allDay.addEventListener("change", sync); repeatSel.addEventListener("change", sync);
      var save = h("button", { class: "btn-primary", onclick: submit }, isNew ? "Add event" : "Save");
      title.addEventListener("keydown", function (k) { if (k.key === "Enter") submit(); });
      function submit() {
        var t = title.value.replace(/\s+/g, " ").trim();
        if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(dateIn.value)) { title.focus(); return; }
        var before = isNew ? null : Object.assign({}, e);
        e.title = t; e.date = dateIn.value; e.notes = notes.value.trim(); e.color = color;
        if (allDay.checked) { e.time = ""; e.end = ""; e.until = until.value > e.date ? until.value : ""; }
        else { e.time = from.value || "09:00"; e.end = to.value > e.time ? to.value : ""; e.until = ""; }
        e.repeat = repeatSel.value; e.repeatEnd = e.repeat && repeatEnd.value >= e.date ? repeatEnd.value : ""; e.skip = e.repeat ? (e.skip || []) : [];
        calPrefs.evColor = color; savePrefs("cairn-calendar", calPrefs);
        if (isNew) { e.id = A.uid(); localEvents().push(e); }
        A.closePopover(); A.commit();
        if (isNew) A.toast("Added “" + t.slice(0, 60) + "”.", function () { removeLocal(e); });
        else A.toast("Saved.", function () { Object.assign(e, before); A.commit(); });
      }
      var body = h("div", { class: "pl-evform" },
        isNew ? addTabs("event", anchor, dateStr, presetTime) : null,
        title,
        dateLabel, h("div", { class: "row" }, dateIn, h("label", { class: "pl-check" }, allDay, "All day")),
        timeRow, untilRow,
        h("label", { class: "field-label" }, "Repeat"), repeatSel, endRow,
        notes,
        swatches,
        h("div", { class: "actions" }, save,
          isNew ? null : h("button", { class: "btn subtle", title: "Make a card from this event", onclick: function () { A.closePopover(); quickAdd(anchor, occDate, e.title, e.time); } }, icon("card"), "Card"),
          !isNew && e.repeat ? h("button", { class: "btn subtle", title: "Take only " + shortDate(parseYmd(occDate)) + " off the calendar", onclick: function () { A.closePopover(); skipOne(e, occDate); } }, "Delete this one") : null,
          isNew ? null : h("button", { class: "icon-btn pl-ev-del", title: e.repeat ? "Delete every repeat of this event" : "Delete this event", onclick: function () { A.closePopover(); removeLocal(e, true); } }, icon("trash"))));
      sync();
      A.openPopover(anchor, isNew ? "Add to " + shortDate(parseYmd(dateStr)) : "Event", body);
      title.focus();
    }
    function skipOne(e, ds) {
      e.skip = (e.skip || []).concat([ds]); A.commit();
      A.toast("Deleted " + shortDate(parseYmd(ds)) + " only.", function () { e.skip = e.skip.filter(function (x) { return x !== ds; }); A.commit(); });
    }
    function removeLocal(e, undoable) {
      var list = localEvents(), i = list.indexOf(e); if (i < 0) return;
      list.splice(i, 1); A.commit();
      if (undoable) A.toast("Deleted “" + e.title.slice(0, 60) + "”.", function () { list.splice(i, 0, e); A.commit(); });
    }
    // "Card | Event" switch at the top of the add box.
    function addTabs(which, anchor, dateStr, time) {
      return h("div", { class: "pl-seg pl-add-tabs" },
        h("button", { class: which === "card" ? "on" : "", onclick: function () { if (which !== "card") quickAdd(anchor, dateStr, "", time); } }, "Card"),
        h("button", { class: which === "event" ? "on" : "", title: "Something on the calendar that isn't a card, like a meeting or time off", onclick: function () { if (which !== "event") eventForm(anchor, null, dateStr, time); } }, "Event"));
    }
    function eventDays(o) {   // every day (YYYY-MM-DD, this computer's calendar) an event touches
      var out = [], d = new Date(o.start.getFullYear(), o.start.getMonth(), o.start.getDate());
      var last = new Date(o.end.getTime() - (o.end > o.start ? 1 : 0));
      for (var i = 0; d <= last && i < 62; i++, d = addDays(d, 1)) out.push(ymd(d));
      return out.length ? out : [ymd(o.start)];
    }
    function fmtTime(d) {
      var hr = d.getHours(), m = d.getMinutes(), ap = hr >= 12 ? "PM" : "AM"; hr = hr % 12 || 12;
      return hr + (m ? ":" + pad(m) : "") + " " + ap;
    }
    function eventWhen(o) {
      if (o.allDay) {
        var lastDay = addDays(new Date(o.end), -1);
        return dayDiff(o.start, lastDay) > 0 ? shortDate(o.start) + " – " + shortDate(lastDay) + " (all day)" : shortDate(o.start) + " (all day)";
      }
      var sameDay = ymd(o.start) === ymd(o.end) || o.end - o.start <= 0;
      return shortDate(o.start) + ", " + fmtTime(o.start) + (o.end > o.start ? " – " + (sameDay ? "" : shortDate(o.end) + ", ") + fmtTime(o.end) : "");
    }
    function anyChip(x, ds, where) { return x.kind === "event" ? eventChip(x.occ, ds) : chip(x, where); }
    function eventChip(o, ds) {
      var ev = o.ev, firstDay = ymd(o.start) === ds;
      var el = h("div", { class: "pl-chip event" + (ev.b ? " " + ev.b : "") + (o.allDay ? " allday" : "") + (o.local ? " local" : ""), tabindex: "0",
        title: ev.t + "\n" + eventWhen(o) + (ev.l ? "\n" + ev.l : "") + (o.local ? (ev.d ? "\n" + ev.d : "") + "\nDrag to another day or time to move it." : "\n" + o.cal.name + " (Outlook)"),
        style: { borderLeftColor: o.cal.color, background: o.allDay ? "color-mix(in srgb, " + o.cal.color + " 22%, var(--surface))" : "" },
        onclick: function (e) { e.stopPropagation(); eventPopover(el, o); },
        onkeydown: function (e) { if (e.key === "Enter") eventPopover(el, o); } },
        !o.allDay && firstDay ? h("span", { class: "pl-chip-time" }, fmtTime(o.start)) : null,
        h("span", { class: "pl-chip-text" }, ev.t));
      if (o.local) {
        el.draggable = true;
        el.addEventListener("dragstart", function (e) {
          dragItem = { kind: "event", local: o.local, date: o.occDate }; el.classList.add("dragging");
          try { e.dataTransfer.setData("text/plain", ev.t); e.dataTransfer.effectAllowed = "move"; } catch (x) {}
        });
        el.addEventListener("dragend", function () { dragItem = null; el.classList.remove("dragging"); });
      }
      return el;
    }
    function eventPopover(anchor, o) {
      if (o.local) { eventForm(anchor, o.local, o.occDate); return; }
      var ev = o.ev, c = o.cal;
      var status = { tentative: "Tentative", free: "Shown as free", away: "Out of office" }[ev.b] || "";
      var body = h("div", { class: "pl-event" },
        h("div", { class: "pl-event-title" }, h("span", { class: "pl-dot round", style: { background: c.color } }), ev.t),
        h("div", { class: "pl-event-row" }, icon("clock"), h("span", null, eventWhen(o), ev.rr || o.ev.r !== undefined ? h("span", { class: "muted" }, " · repeats") : null)),
        ev.l ? h("div", { class: "pl-event-row" }, icon("home"), h("span", null, ev.l)) : null,
        status ? h("div", { class: "pl-event-row" }, icon("person"), h("span", null, status)) : null,
        ev.j ? h("div", { class: "pl-event-row" }, icon("link"), h("a", { href: ev.j, target: "_blank", rel: "noopener noreferrer" }, "Join the Teams meeting")) : null,
        ev.d ? h("div", { class: "pl-event-desc" }, ev.d) : null,
        h("div", { class: "pl-event-foot" }, "From " + c.name + ", imported " + A.timeAgo(c.importedAt) + ". Change it in Outlook, then import the file again."),
        h("div", { class: "actions" },
          h("button", { class: "btn-primary", onclick: function () {
            var t = o.allDay ? "" : pad(o.start.getHours()) + ":" + pad(o.start.getMinutes());
            quickAdd(anchor, ymd(o.start), ev.t, t);
          } }, icon("card"), "Make a card"),
          h("button", { class: "btn subtle", onclick: function () { A.closePopover(); setCalendarShown(c, false); A.toast("Hid " + c.name + ".", function () { setCalendarShown(c, true); }); } }, "Hide this calendar")));
      A.openPopover(anchor, "Outlook event", body);
    }

    function calendarsButton() {
      var n = calendars().length;
      return h("button", { class: "btn", title: "Show events from Outlook calendars (.ics files)", onclick: function (e) { calendarsPopover(e.currentTarget); } },
        icon("calendar"), n ? "Calendars (" + n + ")" : "Add Outlook calendar");
    }
    function calendarsPopover(anchor) {
      function draw() {
        var list = calendars();
        return h("div", { class: "pl-cals" },
          list.length ? list.map(function (c) {
            var on = calPrefs.hiddenCals.indexOf(c.id) < 0;
            var nameIn = h("input", { class: "text-input pl-cal-name", value: c.name, maxlength: 100, title: "Rename",
              onchange: function () { var v = nameIn.value.trim(); if (v && v !== c.name) { c.name = v; A.commit(); } } });
            return h("div", { class: "pl-cal" + (on ? "" : " off") },
              h("input", { type: "checkbox", checked: on, title: on ? "Hide on Trail" : "Show on Trail", onchange: function (ev) { setCalendarShown(c, ev.target.checked); redraw(); } }),
              h("button", { class: "pl-cal-color", title: "Change colour", style: { background: c.color }, onclick: function () {
                c.color = CAL_COLORS[(CAL_COLORS.indexOf(c.color) + 1) % CAL_COLORS.length]; A.commit(); redraw();
              } }),
              h("div", { class: "pl-cal-main" }, nameIn,
                h("span", { class: "pl-cal-meta" }, c.events.length + " event" + (c.events.length === 1 ? "" : "s") + " · updated " + A.timeAgo(c.importedAt) + (c.file ? " from " + c.file : ""))),
              h("button", { class: "btn subtle", title: "Import a newer copy of this calendar's file", onclick: function () { pickIcs(c); } }, icon("restore"), "Update"),
              h("button", { class: "icon-btn", title: "Remove this calendar from Cairn (Outlook is not changed)", onclick: function () { removeCalendar(c); redraw(); } }, icon("trash")));
          }) : h("p", { class: "muted pl-cals-empty" }, "Show your Outlook meetings and time off beside your due dates. Cairn reads a calendar file you save from Outlook; nothing connects to your mailbox."),
          h("div", { class: "pl-cals-actions" },
            h("button", { class: "btn-primary", onclick: function () { pickIcs(null); } }, icon("plus"), "Import a calendar file (.ics)")),
          h("details", { class: "pl-cals-help" }, h("summary", null, "How to save a calendar from Outlook"),
            h("ol", null,
              h("li", null, "In Outlook (classic), open Calendar and choose ", h("b", null, "File › Save Calendar"), "."),
              h("li", null, "Click ", h("b", null, "More Options"), ", pick a date range (for example the next 3 months) and ", h("b", null, "Full details"), ", then Save."),
              h("li", null, "Import the .ics file here, or drag it onto this page."),
              h("li", null, "To refresh it later, save it again and click ", h("b", null, "Update"), ". Changed meetings are updated and deleted ones disappear."))));
      }
      var pop = null;
      function redraw() { if (!pop || !pop.isConnected) return; var old = pop.querySelector(".pl-cals"); old.parentNode.replaceChild(draw(), old); }
      pop = A.openPopover(anchor, "Outlook calendars", draw());
    }
    function pickIcs(target) {
      var inp = h("input", { type: "file", accept: ".ics,.ical,.icalendar,text/calendar", multiple: target ? null : "multiple" });
      inp.addEventListener("change", function () { importFiles(Array.prototype.slice.call(inp.files), target); });
      inp.click();
    }
    function importFiles(files, target) {
      files = files.filter(function (f) { return /\.(ics|ical|icalendar|ifb)$/i.test(f.name) || f.type === "text/calendar"; });
      if (!files.length) { A.toast("That isn’t a calendar file. In Outlook use File › Save Calendar to make an .ics file."); return; }
      files.forEach(function (f) {
        var r = new FileReader();
        r.onload = function () { importText(String(r.result), f.name, target); };
        r.readAsText(f);
      });
    }
    function importText(txt, fileName, target) {
      var parsed;
      try { parsed = window.CairnICS.parse(txt, fileName); }
      catch (e) { alert("Could not read " + fileName + ". " + e.message); return; }
      if (!parsed.events.length) { A.toast(fileName + " has no events in it. In Outlook, check the date range under More Options."); return; }
      A.state.calendars = A.state.calendars || [];
      var key = parsed.name.toLowerCase();
      var cal = target || calendars().filter(function (c) { return c.name.toLowerCase() === key || (c.file && c.file === fileName); })[0];
      var now = Date.now();
      occCache = {};
      if (cal) {
        var before = {}, after = {}, added = 0, removed = 0;
        cal.events.forEach(function (e) { if (e.r === undefined) before[e.u] = 1; });
        parsed.events.forEach(function (e) { if (e.r === undefined) { after[e.u] = 1; if (!before[e.u]) added++; } });
        Object.keys(before).forEach(function (u) { if (!after[u]) removed++; });
        var old = { events: cal.events, tz: cal.tz, importedAt: cal.importedAt, file: cal.file };
        cal.events = parsed.events; cal.tz = parsed.tz; cal.importedAt = now; cal.file = fileName;
        setCalendarShown(cal, true);
        A.closePopover(); A.commit();
        A.toast("Updated " + cal.name + ": " + parsed.events.length + " events" + (added || removed ? " (" + added + " new, " + removed + " gone)" : ", no new or removed meetings") + ".",
          function () { Object.assign(cal, old); occCache = {}; A.commit(); });
      } else {
        var used = calendars().map(function (c) { return c.color; });
        var color = CAL_COLORS.filter(function (x) { return used.indexOf(x) < 0; })[0] || CAL_COLORS[calendars().length % CAL_COLORS.length];
        cal = { id: A.uid(), name: parsed.name, color: color, file: fileName, importedAt: now, events: parsed.events, tz: parsed.tz };
        A.state.calendars.push(cal);
        A.closePopover(); A.commit();
        A.toast("Added " + cal.name + " with " + parsed.events.length + " events.", function () { removeCalendar(cal, true); });
      }
    }
    function removeCalendar(c, quiet) {
      var i = calendars().indexOf(c); if (i < 0) return;
      A.state.calendars.splice(i, 1); occCache = {}; A.commit();
      if (!quiet) A.toast("Removed " + c.name + " from " + A.TRAIL_NAME + ".", function () { A.state.calendars.splice(i, 0, c); A.commit(); });
    }
    // Lets a calendar file be dropped anywhere on the page.
    function dropZone(el) {
      function hasFiles(e) { return !dragItem && e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0; }
      el.addEventListener("dragover", function (e) { if (!hasFiles(e)) return; e.preventDefault(); el.classList.add("file-drop"); });
      el.addEventListener("dragleave", function (e) { if (!el.contains(e.relatedTarget)) el.classList.remove("file-drop"); });
      el.addEventListener("drop", function (e) {
        if (!hasFiles(e)) return;
        e.preventDefault(); el.classList.remove("file-drop");
        importFiles(Array.prototype.slice.call(e.dataTransfer.files || []), null);
      });
      return el;
    }

    // Timeline rows: one group per calendar, one lane per meeting series.
    function timelineEventRows(start, end) {
      var occ = eventsBetween(start, addDays(end, 1));
      var rows = [];
      shownCalendars().concat([LOCAL_CAL]).forEach(function (c) {
        var bySeries = {}, order = [];
        occ.forEach(function (o) {
          if (o.cal.id !== c.id) return;
          if (!calPrefs.tlMeetings && !o.allDay && o.end - o.start < 20 * 3600000) return;
          if (!bySeries[o.ev.u]) { bySeries[o.ev.u] = []; order.push(o.ev.u); }
          bySeries[o.ev.u].push(o);
        });
        if (order.length) rows.push({ cal: c, series: order.map(function (u) { return bySeries[u]; }) });
      });
      return rows;
    }
    function eventBar(o, start) {
      var days = eventDays(o), from = dayDiff(start, parseYmd(days[0])), to = dayDiff(start, parseYmd(days[days.length - 1]));
      var l = Math.max(0, from), r = Math.min(SPAN - 1, to);
      var el = h("div", { class: "pl-bar event" + (from === to ? " point" : "") + (o.ev.b ? " " + o.ev.b : "") + (from < 0 ? " clip-l" : "") + (to >= SPAN ? " clip-r" : ""),
        style: { left: (l * DAY_W + 2) + "px", width: ((r - l + 1) * DAY_W - 4) + "px", background: o.cal.color },
        title: o.ev.t + "\n" + eventWhen(o) + (o.local ? "" : "\n" + o.cal.name + " (Outlook)"),
        onclick: function () { eventPopover(el, o); } },
        h("span", { class: "pl-bar-text" }, o.allDay || from !== to ? o.ev.t : fmtTime(o.start).replace(" ", "").toLowerCase()));
      return el;
    }

    function calendar() {
      var cr = calRoute();
      if (cr.mode !== calPrefs.view) { calPrefs.view = cr.mode; savePrefs("cairn-calendar", calPrefs); }
      return cr.mode === "month" ? monthView(cr.date) : timeGrid(cr.mode, cr.date);
    }
    function monthView(anchor) {
      var month = new Date(anchor.getFullYear(), anchor.getMonth(), 1), t0 = today(), todayStr = ymd(t0);
      var first = addDays(month, -month.getDay());
      var last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
      var weeks = Math.ceil((dayDiff(first, last) + 1) / 7);
      var items = collect({ hidden: calPrefs.hidden }).filter(function (it) { return it.date && (calPrefs.tasks || it.kind === "card"); });
      var byDay = {};
      items.forEach(function (it) { (byDay[it.date] = byDay[it.date] || []).push(it); });
      Object.keys(byDay).forEach(function (k) { byDay[k].sort(function (a, b) {
        if (a.kind !== b.kind) return a.kind === "card" ? -1 : 1; return sortItems(a, b); }); });
      var mKey = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
      var prev = calHash("month", new Date(month.getFullYear(), month.getMonth() - 1, 1));
      var next = calHash("month", new Date(month.getFullYear(), month.getMonth() + 1, 1));
      var MAX = 4;
      // Outlook events: after the cards and tasks of each day, all-day events first, then by time.
      var gridEnd = addDays(first, weeks * 7);
      eventsBetween(first, gridEnd).forEach(function (o) {
        eventDays(o).forEach(function (ds) { (byDay[ds] = byDay[ds] || []).push({ kind: "event", occ: o }); });
      });

      var grid = h("div", { class: "pl-month", style: { gridTemplateRows: "auto repeat(" + weeks + ", minmax(112px, 1fr))" } },
        DAYS.map(function (d) { return h("div", { class: "pl-dow" }, d); }));
      for (var i = 0; i < weeks * 7; i++) {
        (function (d) {
          var ds = ymd(d), list = byDay[ds] || [];
          var cell = h("div", { class: "pl-day" + (d.getMonth() !== month.getMonth() ? " other" : "") + (ds === todayStr ? " today" : "") + (d.getDay() === 0 || d.getDay() === 6 ? " weekend" : ""), "data-date": ds },
            h("div", { class: "pl-day-head" },
              h("button", { class: "pl-day-n", title: "Open " + shortDate(d) + " in Day view", onclick: function (e) { e.stopPropagation(); A.go(calHash("day", d)); } }, d.getDate() === 1 ? MONTHS[d.getMonth()] + " 1" : String(d.getDate())),
              h("button", { class: "pl-day-add", title: "Add a card due " + shortDate(d), onclick: function (e) { e.stopPropagation(); quickAdd(e.currentTarget, ds); } }, icon("plus"))),
            list.slice(0, list.length > MAX ? MAX - 1 : MAX).map(function (x) { return anyChip(x, ds); }),
            list.length > MAX ? h("button", { class: "pl-more-chip", onclick: function (e) {
              A.openPopover(e.currentTarget, shortDate(d), h("div", { class: "pl-pop-list" }, list.map(function (x) { return anyChip(x, ds); })));
            } }, "+" + (list.length - MAX + 1) + " more") : null);
          cell.addEventListener("dblclick", function (e) { if (e.target === cell || e.target.classList.contains("pl-day-head")) quickAdd(cell, ds); });
          cell.addEventListener("dragover", function (e) { if (!dragItem) return; e.preventDefault(); cell.classList.add("drop"); });
          cell.addEventListener("dragleave", function (e) { if (!cell.contains(e.relatedTarget)) cell.classList.remove("drop"); });
          cell.addEventListener("drop", function (e) { e.preventDefault(); cell.classList.remove("drop"); if (dragItem) { var it = dragItem; dragItem = null; A.closePopover(); moveItemTo(it, ds); } });
          grid.appendChild(cell);
        })(addDays(first, i));
      }
      var inMonth = items.filter(function (it) { return it.date.slice(0, 7) === mKey(month); });
      var overdue = inMonth.filter(function (it) { return it.overdue; }).length;
      var page = h("div", { class: "extra-scroll" }, dropZone(h("div", { class: "pl-page wide calendar" },
        calToolbar("month", FULL_MONTHS[month.getMonth()] + " " + month.getFullYear(), sameMonth(month, t0) ? t0 : month, prev, next),
        h("p", { class: "pl-sub" }, inMonth.length ? inMonth.length + " due this month" + (overdue ? ", " + overdue + " overdue" : "") + ". Drag a card to another day to change its date, or double-click a day to add one." :
          "Nothing is due this month. Double-click a day to add a card with that due date."),
        grid)));
      if (jumpToNow) { jumpToNow = false; requestAnimationFrame(function () { var el = A.$(".pl-day.today"); if (el) el.scrollIntoView({ block: "nearest" }); }); }
      return page;
    }

    // ============================================================ Calendar: Day and Week (hour grid)
    var HOUR_H = 44, wkScroll = { key: "", top: 0 };
    // Cards due at 5 PM (the default) count as "any time that day" and sit in the strip at the top,
    // like tasks and all-day events. Cards with another time are placed on the hour grid.
    function hasTime(it) { return it.kind === "card" && /T\d{2}:\d{2}/.test(it.card.due) && it.card.due.slice(11, 16) !== "17:00"; }
    function mins(d) { return d.getHours() * 60 + d.getMinutes(); }
    function hhmm(m) { return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
    // Side-by-side columns for things that overlap in time.
    function layoutBlocks(list) {
      list.sort(function (a, b) { return a.s - b.s || b.e - a.e; });
      var group = null, groupEnd = -1, groups = [];
      list.forEach(function (x) {
        if (!group || x.s >= groupEnd) { group = []; groups.push(group); groupEnd = x.e; } else groupEnd = Math.max(groupEnd, x.e);
        group.push(x);
      });
      groups.forEach(function (g) {
        var cols = [];
        g.forEach(function (x) { var c = 0; while (c < cols.length && cols[c] > x.s) c++; cols[c] = x.e; x.col = c; });
        g.forEach(function (x) { x.cols = cols.length; });
      });
    }
    function slotFrom(col, e) {   // the half hour under the mouse
      var y = e.clientY - col.getBoundingClientRect().top;
      return Math.max(0, Math.min(47, Math.floor(y / (HOUR_H / 2)))) * 30;
    }
    function timeGrid(mode, anchor) {
      var n = mode === "day" ? 1 : 7, first = mode === "day" ? anchor : addDays(anchor, -anchor.getDay());
      var days = [], t0 = today(), todayStr = ymd(t0), nowMin = mins(new Date());
      for (var i = 0; i < n; i++) days.push(addDays(first, i));
      var fromStr = ymd(first), toStr = ymd(days[n - 1]), last = days[n - 1];
      var items = collect({ hidden: calPrefs.hidden }).filter(function (it) { return it.date && it.date >= fromStr && it.date <= toStr && (calPrefs.tasks || it.kind === "card"); });
      var top = {}, timed = {};
      function add(map, ds, x) { (map[ds] = map[ds] || []).push(x); }
      items.sort(sortItems).forEach(function (it) {
        if (hasTime(it)) { var m = +it.card.due.slice(11, 13) * 60 + +it.card.due.slice(14, 16); add(timed, it.date, { it: it, s: m, e: m + 30 }); }
        else add(top, it.date, it);
      });
      Object.keys(top).forEach(function (k) { top[k].sort(function (a, b) { return a.kind === b.kind ? 0 : a.kind === "card" ? -1 : 1; }); });
      var allDayEv = {};
      eventsBetween(first, addDays(first, n)).forEach(function (o) {
        var evDays = eventDays(o);
        if (o.allDay || evDays.length > 1) evDays.forEach(function (ds) { if (ds >= fromStr && ds <= toStr) add(allDayEv, ds, { kind: "event", occ: o }); });
        else { var s = mins(o.start), e = Math.max(s + 15, ymd(o.end) === ymd(o.start) ? mins(o.end) : 1440); add(timed, evDays[0], { occ: o, s: s, e: e }); }
      });

      var cols = "56px repeat(" + n + ", minmax(0, 1fr))", MAXTOP = mode === "day" ? 99 : 4;
      var head = h("div", { class: "pl-wk-row pl-wk-heads", style: { gridTemplateColumns: cols } }, h("div", { class: "pl-wk-gutter" }));
      var strip = h("div", { class: "pl-wk-row pl-wk-strip", style: { gridTemplateColumns: cols } }, h("div", { class: "pl-wk-gutter pl-wk-allday" }, "All day"));
      var hours = h("div", { class: "pl-wk-hours" });
      for (var hr = 0; hr < 24; hr++) hours.appendChild(h("div", { class: "pl-wk-hour", style: { top: hr * HOUR_H + "px" } }, hr ? fmtClock("T" + pad(hr) + ":00") : ""));
      var body = h("div", { class: "pl-wk-body", style: { gridTemplateColumns: cols, height: 24 * HOUR_H + "px" } }, hours);
      var firstTimed = 24 * 60;
      days.forEach(function (d) {
        var ds = ymd(d), wk = d.getDay() === 0 || d.getDay() === 6, cls = (ds === todayStr ? " today" : "") + (wk ? " weekend" : "");
        head.appendChild(h("button", { class: "pl-wk-head" + cls, title: mode === "day" ? "" : "Open " + shortDate(d) + " in Day view", onclick: function () { if (mode !== "day") A.go(calHash("day", d)); } },
          h("span", { class: "pl-wk-dow" }, DAYS[d.getDay()]), h("span", { class: "pl-wk-n" }, String(d.getDate()))));
        // the strip: all-day events, then cards and tasks
        var list = (allDayEv[ds] || []).concat(top[ds] || []);
        var cell = h("div", { class: "pl-wk-cell" + cls },
          list.slice(0, list.length > MAXTOP ? MAXTOP - 1 : MAXTOP).map(function (x) { return anyChip(x, ds, mode === "day"); }),
          list.length > MAXTOP ? h("button", { class: "pl-more-chip", onclick: function (e) {
            A.openPopover(e.currentTarget, shortDate(d), h("div", { class: "pl-pop-list" }, list.map(function (x) { return anyChip(x, ds); })));
          } }, "+" + (list.length - MAXTOP + 1) + " more") : null);
        cell.addEventListener("dblclick", function (e) { if (!e.target.closest(".pl-chip, .pl-more-chip")) quickAdd(cell, ds); });
        cell.addEventListener("dragover", function (e) { if (!dragItem) return; e.preventDefault(); cell.classList.add("drop"); });
        cell.addEventListener("dragleave", function (e) { if (!cell.contains(e.relatedTarget)) cell.classList.remove("drop"); });
        cell.addEventListener("drop", function (e) { e.preventDefault(); cell.classList.remove("drop"); if (dragItem) { var it = dragItem; dragItem = null; A.closePopover(); moveItemTo(it, ds); } });
        strip.appendChild(cell);
        // the hour column
        var col = h("div", { class: "pl-wk-col" + cls });
        var blocks = timed[ds] || [];
        layoutBlocks(blocks);
        blocks.forEach(function (b) {
          firstTimed = Math.min(firstTimed, b.s);
          var el = b.occ ? eventChip(b.occ, ds) : chip(b.it, mode === "day");
          el.classList.add("pl-blk");
          if (b.occ) el.style.background = "color-mix(in srgb, " + b.occ.cal.color + " 18%, var(--surface))";
          var hgt = Math.max(20, (b.e - b.s) / 60 * HOUR_H - 2);
          if (hgt < 34) el.classList.add("short");
          el.style.top = (b.s / 60 * HOUR_H + 1) + "px";
          el.style.height = hgt + "px";
          el.style.left = "calc(" + (b.col / b.cols * 100) + "% + 2px)";
          el.style.width = "calc(" + (100 / b.cols) + "% - 5px)";
          col.appendChild(el);
        });
        if (ds === todayStr) col.appendChild(h("div", { class: "pl-now", style: { top: nowMin / 60 * HOUR_H + "px" } }));
        var ghost = null;
        col.addEventListener("dblclick", function (e) {
          if (e.target !== col) return;
          var m = slotFrom(col, e);
          if (ghost) ghost.remove();
          ghost = h("div", { class: "pl-wk-ghost", style: { top: m / 60 * HOUR_H + "px" } }, fmtClock("T" + hhmm(m)));
          col.appendChild(ghost);
          quickAdd(ghost, ds, "", hhmm(m));
          var g = ghost;   // take the marker away when the add-card box closes without adding
          document.addEventListener("pointerdown", function off(ev) {
            var pop = A.$(".popover"); if (pop && pop.contains(ev.target)) return;
            document.removeEventListener("pointerdown", off, true); g.remove(); if (ghost === g) ghost = null;
          }, true);
        });
        col.addEventListener("dragover", function (e) {
          if (!dragItem) return; e.preventDefault();
          var m = slotFrom(col, e);
          if (!ghost) { ghost = h("div", { class: "pl-wk-ghost drop" }); col.appendChild(ghost); }
          ghost.style.top = m / 60 * HOUR_H + "px"; ghost.textContent = dragItem.kind === "task" ? "Tasks keep no time" : fmtClock("T" + hhmm(m));
        });
        col.addEventListener("dragleave", function (e) { if (!col.contains(e.relatedTarget) && ghost) { ghost.remove(); ghost = null; } });
        col.addEventListener("drop", function (e) {
          e.preventDefault(); if (ghost) { ghost.remove(); ghost = null; }
          if (dragItem) { var it = dragItem; dragItem = null; A.closePopover(); moveItemTo(it, ds, hhmm(slotFrom(col, e))); }
        });
        body.appendChild(col);
      });

      var scroller = h("div", { class: "pl-wk-scroll" }, body);
      var key = mode + fromStr, showsToday = todayStr >= fromStr && todayStr <= toStr;
      var startTop = ((showsToday ? Math.max(0, nowMin - 90) : Math.min(firstTimed - 30, 7 * 60)) / 60) * HOUR_H;
      var scrollTo = wkScroll.key === key && !jumpToNow ? wkScroll.top : Math.max(0, startTop);
      jumpToNow = false;
      scroller.addEventListener("scroll", function () { wkScroll.key = key; wkScroll.top = scroller.scrollTop; });
      requestAnimationFrame(function () { scroller.scrollTop = scrollTo; });

      var label = mode === "day" ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][anchor.getDay()] + ", " + FULL_MONTHS[anchor.getMonth()] + " " + anchor.getDate() + ", " + anchor.getFullYear() :
        MONTHS[first.getMonth()] + " " + first.getDate() + " – " + (sameMonth(first, last) ? "" : MONTHS[last.getMonth()] + " ") + last.getDate() + ", " + last.getFullYear();
      if (first.getFullYear() !== last.getFullYear()) label = MONTHS[first.getMonth()] + " " + first.getDate() + ", " + first.getFullYear() + " – " + MONTHS[last.getMonth()] + " " + last.getDate() + ", " + last.getFullYear();
      var step = mode === "day" ? 1 : 7;
      var due = items.length, overdue = items.filter(function (it) { return it.overdue; }).length;
      return h("div", { class: "extra-scroll" }, dropZone(h("div", { class: "pl-page wide calendar " + mode },
        calToolbar(mode, label, showsToday && mode === "week" ? t0 : anchor, calHash(mode, addDays(anchor, -step)), calHash(mode, addDays(anchor, step))),
        h("p", { class: "pl-sub" }, (due ? due + " due " + (mode === "day" ? "this day" : "this week") + (overdue ? ", " + overdue + " overdue" : "") + ". " : "Nothing due " + (mode === "day" ? "this day" : "this week") + ". ") +
          "Drag a card onto the grid to set its day and time, or double-click an empty slot to add one."),
        h("div", { class: "pl-wk" + (mode === "day" ? " one" : "") }, h("div", { class: "pl-wk-top" }, head, strip), scroller))));
    }

    function quickAdd(anchor, dateStr, presetTitle, presetTime) {
      var boards = openBoards();
      if (!boards.length) { A.toast("Create a board first."); return; }
      var boardSel = h("select"), listSel = h("select");
      var defBoard = A.findBoard(calPrefs.addBoard) && !A.findBoard(calPrefs.addBoard).archived ? calPrefs.addBoard : boards[0].id;
      boards.forEach(function (b) { var o = h("option", { value: b.id }, b.title); if (b.id === defBoard) o.selected = true; boardSel.appendChild(o); });
      function fillLists() {
        listSel.innerHTML = "";
        var b = A.findBoard(boardSel.value), lists = b.lists.filter(function (l) { return !l.archived; });
        var pick = lists.filter(function (l) { return !A.isDoneList(l); })[0];
        lists.forEach(function (l) { var o = h("option", { value: l.id }, l.title); if (l === pick) o.selected = true; listSel.appendChild(o); });
        create.disabled = !lists.length || !input.value.trim();
      }
      var input = h("input", { class: "text-input", placeholder: "Card title", maxlength: 16384, value: presetTitle || "" });
      var timeIn = h("input", { type: "time", class: "text-input", value: presetTime || "17:00" });
      var create = h("button", { class: "btn-primary", disabled: true, onclick: submit }, "Add card");
      boardSel.addEventListener("change", fillLists);
      input.addEventListener("input", function () { create.disabled = !input.value.trim() || !listSel.value; });
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
      function submit() {
        var title = input.value.replace(/\s+/g, " ").trim(), b = A.findBoard(boardSel.value);
        var l = b && b.lists.filter(function (x) { return x.id === listSel.value; })[0];
        if (!title || !l) return;
        var c = A.newCard(title); c.due = dateStr + "T" + (timeIn.value || "17:00");
        l.cards.push(c);
        calPrefs.addBoard = b.id; savePrefs("cairn-calendar", calPrefs);
        A.closePopover(); A.commit(); A.toast("Added to " + b.title + " › " + l.title + ".");
      }
      A.openPopover(anchor, "Add to " + shortDate(parseYmd(dateStr)), h("div", null,
        presetTitle ? null : addTabs("card", anchor, dateStr, presetTime),
        input,
        h("label", { class: "field-label" }, "Board"), boardSel,
        h("label", { class: "field-label" }, "List"), listSel,
        h("label", { class: "field-label" }, "Due time"), timeIn,
        h("div", { class: "actions" }, create)));
      fillLists();
      input.focus();
    }

    // ============================================================ Timeline (Gantt-style, across boards)
    var DAY_W = 34, SPAN = 42;
    function timelineStart() {
      var d = parseYmd(A.route.date);
      if (d) return d;
      var t = today(); return addDays(t, -t.getDay() - 7);  // the Sunday a week before this one
    }
    function timeline() {
      var start = timelineStart(), end = addDays(start, SPAN - 1), t0 = today();
      var startStr = ymd(start), endStr = ymd(end);
      var cards = collect({ hidden: calPrefs.hidden }).filter(function (it) { return it.kind === "card" && it.date; });
      var rows = [];
      openBoards().forEach(function (b) {
        if (calPrefs.hidden.indexOf(b.id) >= 0) return;
        var mine = cards.filter(function (it) {
          var s = it.card.start || it.date;
          return it.board === b && s <= endStr && it.date >= startStr;
        }).sort(function (x, y) { var a = x.card.start || x.date, c = y.card.start || y.date; return a < c ? -1 : a > c ? 1 : sortItems(x, y); });
        if (mine.length) rows.push({ board: b, items: mine });
      });
      var width = SPAN * DAY_W;
      // header: months, then days
      var months = h("div", { class: "pl-tl-months", style: { width: width + "px" } });
      var days = h("div", { class: "pl-tl-days", style: { width: width + "px" } });
      var shade = h("div", { class: "pl-tl-shade", style: { width: width + "px" } });
      var runStart = 0;
      for (var i = 0; i < SPAN; i++) {
        var d = addDays(start, i);
        var isToday = dayDiff(d, t0) === 0, wk = d.getDay() === 0 || d.getDay() === 6;
        days.appendChild(h("div", { class: "pl-tl-day" + (isToday ? " today" : "") + (wk ? " weekend" : ""), style: { left: i * DAY_W + "px", width: DAY_W + "px" } },
          h("span", null, DAYS[d.getDay()].charAt(0)), h("b", null, String(d.getDate()))));
        if (wk) shade.appendChild(h("div", { class: "pl-tl-wk", style: { left: i * DAY_W + "px", width: DAY_W + "px" } }));
        var nextD = addDays(d, 1);
        if (i === SPAN - 1 || nextD.getMonth() !== d.getMonth()) {
          months.appendChild(h("div", { class: "pl-tl-month", style: { left: runStart * DAY_W + "px", width: (i - runStart + 1) * DAY_W + "px" } },
            FULL_MONTHS[d.getMonth()] + " " + d.getFullYear()));
          runStart = i + 1;
        }
      }
      var todayOff = dayDiff(start, t0);
      if (todayOff >= 0 && todayOff < SPAN) shade.appendChild(h("div", { class: "pl-tl-now", style: { left: (todayOff * DAY_W + DAY_W / 2) + "px" } }));

      var calRows = timelineEventRows(start, end);
      var names = h("div", { class: "pl-tl-names" }, h("div", { class: "pl-tl-corner" }, "Card"));
      var lanes = h("div", { class: "pl-tl-lanes", style: { width: width + "px" } });
      rows.forEach(function (r) {
        names.appendChild(h("div", { class: "pl-tl-group", title: "Open the board", onclick: function () { A.go("#/b/" + r.board.id); } }, boardDot(r.board), r.board.title,
          h("span", { class: "pl-count" }, String(r.items.length))));
        lanes.appendChild(h("div", { class: "pl-tl-lane group" }));
        r.items.forEach(function (it) {
          names.appendChild(h("div", { class: "pl-tl-name" + (it.done ? " done" : ""), title: it.card.title + "\n" + it.list.title, onclick: function () { A.openCard(it.card.id); } },
            h("span", { class: "pl-tl-name-text" }, it.card.title), h("span", { class: "pl-tl-list" }, it.list.title)));
          var lane = h("div", { class: "pl-tl-lane" });
          lane.appendChild(bar(it, start));
          lanes.appendChild(lane);
        });
      });
      calRows.forEach(function (r) {
        names.appendChild(h("div", { class: "pl-tl-group cal", title: r.cal === LOCAL_CAL ? "Events added in Cairn" : "Outlook calendar: show, hide or update it", onclick: function (e) { if (r.cal !== LOCAL_CAL) calendarsPopover(e.currentTarget); } },
          h("span", { class: "pl-dot round", style: { background: r.cal.color } }), r.cal.name,
          h("span", { class: "pl-count" }, String(r.series.length))));
        lanes.appendChild(h("div", { class: "pl-tl-lane group" }));
        r.series.forEach(function (sr) {
          var o0 = sr[0];
          names.appendChild(h("div", { class: "pl-tl-name event", title: o0.ev.t + "\n" + r.cal.name, onclick: function (e) { eventPopover(e.currentTarget, o0); } },
            h("span", { class: "pl-tl-name-text" }, o0.ev.t), h("span", { class: "pl-tl-list" }, sr.length > 1 || o0.ev.rr ? "Repeats" : o0.allDay ? "All day" : fmtTime(o0.start))));
          var lane = h("div", { class: "pl-tl-lane" });
          sr.forEach(function (o) { lane.appendChild(eventBar(o, start)); });
          lanes.appendChild(lane);
        });
      });
      var prev = "#/timeline/" + ymd(addDays(start, -14)), next = "#/timeline/" + ymd(addDays(start, 14));
      var label = MONTHS[start.getMonth()] + " " + start.getDate() + " – " + MONTHS[end.getMonth()] + " " + end.getDate() + ", " + end.getFullYear();
      var body = rows.length || calRows.length ? h("div", { class: "pl-tl" }, names,
        h("div", { class: "pl-tl-scroll" }, h("div", { class: "pl-tl-head" }, months, days), h("div", { class: "pl-tl-body", style: { width: width + "px" } }, shade, lanes))) :
        h("div", { class: "pl-allclear" }, h("div", { class: "pl-allclear-big" }, "Nothing scheduled in these weeks"),
          h("p", null, "Cards with a due date show here, grouped by board. Give a card a start date as well to draw a bar from start to due."));
      return h("div", { class: "extra-scroll" }, dropZone(h("div", { class: "pl-page wide timeline" },
        calToolbar("timeline", label, t0 >= start && t0 <= end ? t0 : addDays(start, 7), prev, next),
        h("p", { class: "pl-sub" }, "Bars run from a card’s start date to its due date. Drag a bar to move it, or drag either end to change the dates." +
          (shownCalendars().length ? " Outlook events show below the boards" + (calPrefs.tlMeetings ? "." : " (all-day events only; turn on meetings under the filter).") : "")),
        body)));
    }
    function bar(it, start) {
      var c = it.card, s = parseYmd(c.start || it.date), e = parseYmd(it.date);
      var from = dayDiff(start, s), to = dayDiff(start, e);
      var clipL = from < 0, clipR = to >= SPAN;
      var l = Math.max(0, from), r = Math.min(SPAN - 1, to);
      var col = boardColor(it.board);
      var el = h("div", { class: "pl-bar" + (it.done ? " done" : "") + (it.overdue ? " overdue" : "") + (c.start && c.start !== it.date ? "" : " point") + (clipL ? " clip-l" : "") + (clipR ? " clip-r" : ""),
        style: { left: (l * DAY_W + 2) + "px", width: ((r - l + 1) * DAY_W - 4) + "px", background: col },
        title: c.title + "\n" + (c.start ? A.fmtDue(c.start) + " – " : "Due ") + A.fmtDue(c.due) + (it.done ? " (complete)" : it.overdue ? " (overdue)" : "") },
        h("span", { class: "pl-bar-h left", title: c.start ? "Drag to change the start date" : "Drag left to add a start date" }),
        h("span", { class: "pl-bar-text" }, it.done && c.start ? "✓ " + c.title : c.title),
        h("span", { class: "pl-bar-h right", title: "Drag to change the due date" }));
      el.addEventListener("pointerdown", function (ev) { barDrag(ev, el, it, start); });
      return el;
    }
    function barDrag(ev, el, it, start) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      var mode = ev.target.classList.contains("left") ? "start" : ev.target.classList.contains("right") ? "end" : "move";
      var x0 = ev.clientX, left0 = parseFloat(el.style.left), w0 = parseFloat(el.style.width), moved = false, delta = 0;
      el.setPointerCapture(ev.pointerId);
      function onMove(e) {
        var dx = e.clientX - x0;
        if (!moved && Math.abs(dx) < 4) return;
        moved = true; el.classList.add("dragging");
        delta = Math.round(dx / DAY_W);
        if (mode === "move") el.style.left = (left0 + delta * DAY_W) + "px";
        else if (mode === "end") el.style.width = Math.max(DAY_W - 4, w0 + delta * DAY_W) + "px";
        else { var d = Math.min(delta, Math.round((w0 + 4) / DAY_W) - 1); el.style.left = (left0 + d * DAY_W) + "px"; el.style.width = (w0 - d * DAY_W) + "px"; }
      }
      function onUp() {
        el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerup", onUp); el.removeEventListener("pointercancel", onUp);
        if (!moved) { A.openCard(it.card.id); return; }
        var c = it.card, before = { due: c.due, start: c.start };
        var due = parseYmd(c.due), st = parseYmd(c.start || c.due);
        if (mode === "move") shiftCardDates(c, delta);
        else if (mode === "end") {
          var nd = addDays(due, delta); if (nd < st) nd = st;
          c.due = ymd(nd) + (c.due.slice(10) || "T17:00");
        } else {
          var ns = addDays(st, delta); if (ns > due) ns = due;
          c.start = ymd(ns) === c.due.slice(0, 10) && !before.start ? "" : ymd(ns);
        }
        if (c.due === before.due && c.start === before.start) { A.render(); return; }
        A.commit();
        A.toast("Dates changed to " + (c.start ? A.fmtDue(c.start) + " – " : "") + A.fmtDue(c.due) + ".", function () { c.due = before.due; c.start = before.start; A.commit(); });
      }
      el.addEventListener("pointermove", onMove); el.addEventListener("pointerup", onUp); el.addEventListener("pointercancel", onUp);
    }

    A.registerView("mywork", myWork);
    A.registerView("calendar", calendar);
    A.registerView("timeline", timeline);
  });
})();
