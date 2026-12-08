/* Reads calendar files (.ics, the iCalendar format that Outlook's "Save Calendar" writes) and works
   out when each event happens, including repeating meetings, time zones and changed or cancelled
   occurrences. Plain JavaScript, no libraries. Loaded only when Cairn Trail is opened.

   CairnICS.parse(text, fileName) -> { name, events, tz, skipped }   (compact, safe to save)
   CairnICS.occurrences(calendar, from, to) -> [{ ev, start, end, allDay, key }] in this computer's time */
(function (root) {
  "use strict";

  var DAY_MS = 86400000;
  var WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  // Outlook usually writes its own time-zone rules into the file. When it doesn't, these common
  // Windows names are matched to the names browsers know.
  var WINDOWS_TZ = {
    "Eastern Standard Time": "America/New_York", "Central Standard Time": "America/Chicago",
    "Mountain Standard Time": "America/Denver", "US Mountain Standard Time": "America/Phoenix",
    "Pacific Standard Time": "America/Los_Angeles", "Alaskan Standard Time": "America/Anchorage",
    "Hawaiian Standard Time": "Pacific/Honolulu", "Atlantic Standard Time": "America/Halifax",
    "US Eastern Standard Time": "America/Indiana/Indianapolis", "Newfoundland Standard Time": "America/St_Johns",
    "GMT Standard Time": "Europe/London", "Greenwich Standard Time": "Atlantic/Reykjavik",
    "W. Europe Standard Time": "Europe/Berlin", "Romance Standard Time": "Europe/Paris",
    "Central Europe Standard Time": "Europe/Budapest", "Central European Standard Time": "Europe/Warsaw",
    "E. Europe Standard Time": "Europe/Chisinau", "FLE Standard Time": "Europe/Kiev",
    "India Standard Time": "Asia/Kolkata", "China Standard Time": "Asia/Shanghai", "Tokyo Standard Time": "Asia/Tokyo",
    "AUS Eastern Standard Time": "Australia/Sydney", "UTC": "UTC", "Coordinated Universal Time": "UTC"
  };

  // ------------------------------------------------------------ reading the file
  function unescapeText(v) {
    return v.replace(/\\([\\;,nN])/g, function (a, c) { return c === "n" || c === "N" ? "\n" : c; });
  }
  function parseLine(line) {
    // NAME;PARAM=a;PARAM2="x:y":value   (a colon inside quotes is not the separator)
    var q = false, i;
    for (i = 0; i < line.length; i++) {
      var ch = line.charAt(i);
      if (ch === '"') q = !q;
      else if (ch === ":" && !q) break;
    }
    var head = line.slice(0, i), value = line.slice(i + 1);
    var parts = head.match(/("[^"]*"|[^;])+/g) || [""];
    var params = {};
    parts.slice(1).forEach(function (p) {
      var eq = p.indexOf("=");
      if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
    });
    return { name: parts[0].toUpperCase(), params: params, value: value };
  }
  // Turns the text into nested components: { type, props: {NAME: [prop...]}, children: [] }
  function readComponents(text) {
    var lines = String(text).replace(/^﻿/, "").replace(/\r\n|\r/g, "\n").replace(/\n[ \t]/g, "").split("\n");
    var top = { type: "ROOT", props: {}, children: [] }, stack = [top];
    lines.forEach(function (raw) {
      if (!raw.trim()) return;
      var p = parseLine(raw), cur = stack[stack.length - 1];
      if (p.name === "BEGIN") { var c = { type: p.value.trim().toUpperCase(), props: {}, children: [] }; cur.children.push(c); stack.push(c); }
      else if (p.name === "END") { if (stack.length > 1) stack.pop(); }
      else (cur.props[p.name] = cur.props[p.name] || []).push(p);
    });
    return top;
  }
  function first(comp, name) { var l = comp.props[name]; return l && l.length ? l[0] : null; }
  function text(comp, name) { var p = first(comp, name); return p ? unescapeText(p.value).trim() : ""; }

  // "20261208T093000Z", "20261208T093000", "20261208" -> { s: "20261208T093000", date: false, utc: true }
  function readDate(v) {
    var m = /^(\d{8})(?:T(\d{6})(Z?))?/i.exec(String(v || "").trim());
    if (!m) return null;
    return m[2] ? { s: m[1] + "T" + m[2], date: false, utc: !!m[3] } : { s: m[1], date: true, utc: false };
  }
  function fields(s) {   // "20261208T093000" -> [2026, 11, 8, 9, 30, 0]  (month counted from 0)
    return [+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8), +(s.slice(9, 11) || 0), +(s.slice(11, 13) || 0), +(s.slice(13, 15) || 0)];
  }
  function wall(s) { var f = fields(s); return Date.UTC(f[0], f[1], f[2], f[3], f[4], f[5]); }   // clock time as a number
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function wallStr(ms, dateOnly) {
    var d = new Date(ms);
    var s = d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());
    return dateOnly ? s : s + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds());
  }
  function offsetMinutes(v) {
    var m = /^([+-])(\d{2})(\d{2})/.exec(String(v || "").trim());
    return m ? (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + +m[3]) : 0;
  }
  function parseDuration(v) {
    var m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(String(v || "").trim());
    if (!m) return null;
    var ms = (((+m[2] || 0) * 7 + (+m[3] || 0)) * 24 * 3600 + (+m[4] || 0) * 3600 + (+m[5] || 0) * 60 + (+m[6] || 0)) * 1000;
    return m[1] === "-" ? -ms : ms;
  }

  // ------------------------------------------------------------ time zones
  function readTimezone(comp) {
    var obs = [];
    comp.children.forEach(function (c) {
      if (c.type !== "STANDARD" && c.type !== "DAYLIGHT") return;
      var st = readDate(text(c, "DTSTART"));
      obs.push({ to: offsetMinutes(text(c, "TZOFFSETTO")), from: offsetMinutes(text(c, "TZOFFSETFROM")),
        s: st ? st.s : "16010101T000000", rr: text(c, "RRULE") });
    });
    return obs;
  }
  function nthWeekday(y, m, n, wd) {   // the nth (or nth-from-last when n < 0) weekday of a month, as a wall time
    if (n > 0) {
      var d1 = new Date(Date.UTC(y, m, 1)).getUTCDay();
      return Date.UTC(y, m, 1 + (wd - d1 + 7) % 7 + (n - 1) * 7);
    }
    var last = new Date(Date.UTC(y, m + 1, 0)), ld = last.getUTCDay();
    return Date.UTC(y, m, last.getUTCDate() - (ld - wd + 7) % 7 + (n + 1) * 7);
  }
  // When an observance (standard or daylight time) last began on or before the wall time w.
  function onsetBefore(o, w) {
    var start = wall(o.s);
    if (!o.rr) return start <= w ? start : null;
    var r = parseRule(o.rr), sf = fields(o.s), y = new Date(w).getUTCFullYear(), best = null;
    for (var yy = y; yy >= y - 1; yy--) {
      var month = r.bymonth.length ? r.bymonth[0] - 1 : sf[1];
      var day = r.byday.length ? nthWeekday(yy, month, r.byday[0].n || 1, r.byday[0].wd) :
        Date.UTC(yy, month, r.bymonthday.length ? r.bymonthday[0] : sf[2]);
      var t = day + (sf[3] * 3600 + sf[4] * 60 + sf[5]) * 1000;
      if (t <= w && t >= start && (!r.until || t <= r.until.wall)) { best = t; break; }
    }
    if (best === null && r.until && r.until.wall <= w) best = r.until.wall;
    return best;
  }
  var intlCache = {};
  function intlZone(name) {
    if (intlCache[name] !== undefined) return intlCache[name];
    var z = null;
    try {
      z = new Intl.DateTimeFormat("en-US", { timeZone: name, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
    } catch (e) { z = null; }
    return (intlCache[name] = z);
  }
  function intlOffset(fmt, instant) {   // minutes east of UTC in that zone at that moment
    var p = {}; fmt.formatToParts(new Date(instant)).forEach(function (x) { p[x.type] = x.value; });
    return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(instant / 1000) * 1000) / 60000;
  }
  // The real moment (ms since 1970, UTC) of a clock time in a calendar's time zone.
  function toInstant(w, zone, tzTable) {
    if (zone === "Z") return w;
    if (zone) {
      var obs = tzTable && tzTable[zone];
      if (obs && obs.length) {
        var bestO = null, bestT = -Infinity;
        obs.forEach(function (o) { var t = onsetBefore(o, w); if (t !== null && t > bestT) { bestT = t; bestO = o; } });
        if (!bestO) bestO = obs.reduce(function (a, b) { return wall(a.s) <= wall(b.s) ? a : b; });
        return w - (bestO === null ? 0 : bestO.to) * 60000;
      }
      var name = WINDOWS_TZ[zone] || zone.replace(/^\/+/, "");
      var fmt = intlZone(name);
      if (fmt) {
        var guess = w - intlOffset(fmt, w) * 60000;
        return w - intlOffset(fmt, guess) * 60000;
      }
    }
    var f = new Date(w);   // no zone: the time as written, on this computer's clock
    return new Date(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate(), f.getUTCHours(), f.getUTCMinutes(), f.getUTCSeconds()).getTime();
  }

  // ------------------------------------------------------------ repeat rules
  function parseRule(rr) {
    var r = { freq: "", interval: 1, count: 0, until: null, byday: [], bymonthday: [], bymonth: [], bysetpos: [], wkst: 1 };
    String(rr || "").split(";").forEach(function (part) {
      var kv = part.split("="), k = (kv[0] || "").toUpperCase(), v = (kv[1] || "").toUpperCase();
      if (k === "FREQ") r.freq = v;
      else if (k === "INTERVAL") r.interval = Math.max(1, +v || 1);
      else if (k === "COUNT") r.count = +v || 0;
      else if (k === "UNTIL") { var d = readDate(v); if (d) r.until = { wall: d.date ? wall(d.s) + DAY_MS - 1000 : wall(d.s), utc: d.utc }; }
      else if (k === "BYDAY") v.split(",").forEach(function (x) { var m = /^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(x); if (m) r.byday.push({ n: m[1] ? +m[1] : 0, wd: WD[m[2]] }); });
      else if (k === "BYMONTHDAY") r.bymonthday = v.split(",").map(Number).filter(Boolean);
      else if (k === "BYMONTH") r.bymonth = v.split(",").map(Number).filter(Boolean);
      else if (k === "BYSETPOS") r.bysetpos = v.split(",").map(Number).filter(Boolean);
      else if (k === "WKST" && WD[v] !== undefined) r.wkst = WD[v];
    });
    return r;
  }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
  function monthDays(y, m, r, dayOfStart) {   // the days of one month that the rule picks
    var n = daysInMonth(y, m), out = [];
    if (r.byday.length || r.bymonthday.length) {
      for (var d = 1; d <= n; d++) {
        var t = Date.UTC(y, m, d), wd = new Date(t).getUTCDay();
        if (r.bymonthday.length && !r.bymonthday.some(function (x) { return x > 0 ? x === d : n + x + 1 === d; })) continue;
        if (r.byday.length && !r.byday.some(function (b) {
          if (b.wd !== wd) return false;
          if (!b.n) return true;
          return b.n > 0 ? Math.ceil(d / 7) === b.n : Math.ceil((n - d + 1) / 7) === -b.n;
        })) continue;
        out.push(t);
      }
    } else if (dayOfStart <= n) out.push(Date.UTC(y, m, dayOfStart));
    return out;
  }
  // Calls emit(wallStart) for each occurrence in order until it returns false.
  function expandRule(r, startWall, isDate, zone, tzTable, emit) {
    var sf = fields(wallStr(startWall)), timeOfDay = startWall - Date.UTC(sf[0], sf[1], sf[2]);
    var count = 0, guard = 0, untilInstant = r.until ? (r.until.utc && !isDate ? r.until.wall : null) : null;
    function pass(t) {   // false when the rule has ended
      if (t < startWall) return true;
      if (r.until) {
        if (untilInstant !== null ? toInstant(t, zone, tzTable) > untilInstant : t > r.until.wall) return false;
      }
      count++;
      if (r.count && count > r.count) return false;
      return emit(t) !== false;
    }
    function setpos(list) {
      if (!r.bysetpos.length) return list;
      return r.bysetpos.map(function (p) { return p > 0 ? list[p - 1] : list[list.length + p]; })
        .filter(function (x) { return x !== undefined; }).sort(function (a, b) { return a - b; });
    }
    var monthOk = function (t) { return !r.bymonth.length || r.bymonth.indexOf(new Date(t).getUTCMonth() + 1) >= 0; };
    for (var k = 0; guard < 50000; k++, guard++) {
      var days = [];
      if (r.freq === "DAILY") {
        var t = Date.UTC(sf[0], sf[1], sf[2] + k * r.interval);
        var wd = new Date(t).getUTCDay(), dom = new Date(t).getUTCDate();
        if (monthOk(t) && (!r.byday.length || r.byday.some(function (b) { return b.wd === wd; })) &&
            (!r.bymonthday.length || r.bymonthday.indexOf(dom) >= 0)) days.push(t);
      } else if (r.freq === "WEEKLY") {
        var sd = new Date(Date.UTC(sf[0], sf[1], sf[2])).getUTCDay();
        var wkStart = Date.UTC(sf[0], sf[1], sf[2] - (sd - r.wkst + 7) % 7 + k * 7 * r.interval);
        var wds = r.byday.length ? r.byday.map(function (b) { return b.wd; }) : [sd];
        for (var i = 0; i < 7; i++) {
          var tw = wkStart + i * DAY_MS;
          if (wds.indexOf(new Date(tw).getUTCDay()) >= 0 && monthOk(tw)) days.push(tw);
        }
      } else if (r.freq === "MONTHLY") {
        var mm = sf[1] + k * r.interval, y = sf[0] + Math.floor(mm / 12); mm = ((mm % 12) + 12) % 12;
        if (!r.bymonth.length || r.bymonth.indexOf(mm + 1) >= 0) days = monthDays(y, mm, r, sf[2]);
      } else if (r.freq === "YEARLY") {
        var yy = sf[0] + k * r.interval;
        var months = r.bymonth.length ? r.bymonth.map(function (x) { return x - 1; }) : [sf[1]];
        months.forEach(function (m) { days = days.concat(monthDays(yy, m, r, sf[2])); });
      } else { pass(startWall); return; }
      days = setpos(days);
      for (var j = 0; j < days.length; j++) if (!pass(days[j] + timeOfDay)) return;
    }
  }

  // ------------------------------------------------------------ turning a file into saved events
  function teamsLink(s) {
    var m = /https:\/\/teams\.microsoft\.com\/l\/meetup-join\/[^\s<>"]+/.exec(s || "");
    return m ? m[0] : "";
  }
  function cleanDesc(s) {
    // Outlook adds a long block of meeting-join text under a line of underscores; drop it.
    s = String(s || "").split(/\n?_{10,}/)[0].replace(/\n{3,}/g, "\n\n").trim();
    return s.length > 1200 ? s.slice(0, 1200) + "…" : s;
  }
  function parse(textIn, fileName) {
    var root = readComponents(textIn);
    var cal = root.children.filter(function (c) { return c.type === "VCALENDAR"; });
    if (!cal.length) throw new Error("This file is not a calendar (.ics) file.");
    var tz = {}, events = [], skipped = 0, name = "";
    cal.forEach(function (vc) {
      name = name || text(vc, "X-WR-CALNAME");
      vc.children.forEach(function (c) { if (c.type === "VTIMEZONE") { var id = text(c, "TZID"); if (id) tz[id] = readTimezone(c); } });
    });
    function zoneOf(p, d) { return d.utc ? "Z" : d.date ? "" : (p.params.TZID || ""); }
    function instantKey(p) {   // the identity of an occurrence: its real moment, or its date for all-day events
      var d = readDate(p.value); if (!d) return null;
      return d.date ? d.s : toInstant(wall(d.s), zoneOf(p, d), tz);
    }
    cal.forEach(function (vc) {
      vc.children.forEach(function (c) {
        if (c.type !== "VEVENT") return;
        var ps = first(c, "DTSTART"), sd = ps && readDate(ps.value);
        if (!sd) { skipped++; return; }
        var status = text(c, "STATUS").toUpperCase();
        var ev = { u: text(c, "UID") || ("x" + events.length), t: text(c, "SUMMARY") || "(No title)", a: sd.date, s: sd.s, z: zoneOf(ps, sd) };
        var pe = first(c, "DTEND"), ed = pe && readDate(pe.value);
        if (ed) {
          var dur = toInstant(wall(ed.s), zoneOf(pe, ed), tz) - toInstant(wall(sd.s), ev.z, tz);
          if (!sd.date && ed.date) dur = 0;
          ev.e = wallStr(wall(sd.s) + Math.max(0, dur), sd.date);
        } else {
          var du = parseDuration(text(c, "DURATION"));
          ev.e = wallStr(wall(sd.s) + (du !== null ? Math.max(0, du) : sd.date ? DAY_MS : 0), sd.date);
        }
        var loc = text(c, "LOCATION"); if (loc) ev.l = loc.slice(0, 300);
        var desc = text(c, "DESCRIPTION"), d2 = cleanDesc(desc); if (d2) ev.d = d2;
        var join = text(c, "X-MICROSOFT-SKYPETEAMSMEETINGURL") || teamsLink(desc); if (join) ev.j = join;
        var busy = text(c, "X-MICROSOFT-CDO-BUSYSTATUS").toUpperCase();
        if (busy === "TENTATIVE" || status === "TENTATIVE") ev.b = "tentative";
        else if (busy === "FREE" || text(c, "TRANSP").toUpperCase() === "TRANSPARENT") ev.b = "free";
        else if (busy === "OOF") ev.b = "away";
        if (status === "CANCELLED") ev.c = 1;
        var rid = first(c, "RECURRENCE-ID");
        if (rid) { var key = instantKey(rid); if (key !== null) ev.r = key; }
        var rr = text(c, "RRULE");
        if (rr && !rid) {
          ev.rr = rr;
          var ex = [];
          (c.props.EXDATE || []).forEach(function (p) {
            p.value.split(",").forEach(function (v) { var k = instantKey({ value: v, params: p.params }); if (k !== null) ex.push(k); });
          });
          if (ex.length) ev.x = ex;
          var rd = [];
          (c.props.RDATE || []).forEach(function (p) {
            p.value.split(",").forEach(function (v) { var d = readDate(v); if (d && !/PERIOD/i.test(p.params.VALUE || "")) rd.push(d.s); });
          });
          if (rd.length) ev.rd = rd;
        }
        if (ev.c && !ev.r) { skipped++; return; }   // a whole cancelled meeting: nothing to show
        events.push(ev);
      });
    });
    // Keep only the time zones the events use.
    var used = {};
    events.forEach(function (e) { if (e.z && e.z !== "Z" && tz[e.z]) used[e.z] = tz[e.z]; });
    return { name: name || String(fileName || "Calendar").replace(/\.(ics|ical|ifb|icalendar)$/i, ""), events: events, tz: used, skipped: skipped };
  }

  // ------------------------------------------------------------ when things happen
  function localDayStart(ms) { var d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
  function occurrences(cal, from, to) {
    var tzTable = cal.tz || {}, out = [];
    var fromMs = +from, toMs = +to;
    var overrides = {};   // uid -> { key: true } for occurrences that were moved, changed or cancelled
    cal.events.forEach(function (e) { if (e.r !== undefined) (overrides[e.u] = overrides[e.u] || {})[e.r] = true; });
    function add(e, sWall) {
      var dur = wall(e.e) - wall(e.s);
      var start, end, key;
      if (e.a) {
        var f = fields(wallStr(sWall, true)), g = fields(wallStr(sWall + Math.max(dur, DAY_MS), true));
        start = new Date(f[0], f[1], f[2]).getTime(); end = new Date(g[0], g[1], g[2]).getTime(); key = wallStr(sWall, true);
      } else {
        start = toInstant(sWall, e.z, tzTable); end = toInstant(sWall + dur, e.z, tzTable); key = start;
      }
      if (end < fromMs || start >= toMs) return;
      out.push({ ev: e, cal: cal, start: new Date(start), end: new Date(Math.max(end, start)), allDay: !!e.a, key: key });
    }
    cal.events.forEach(function (e) {
      if (e.r !== undefined) { if (!e.c) add(e, wall(e.s)); return; }
      var own = overrides[e.u] || {}, ex = {};
      (e.x || []).forEach(function (k) { ex[k] = true; });
      function keyOf(w) { return e.a ? wallStr(w, true) : toInstant(w, e.z, tzTable); }
      if (!e.rr) { add(e, wall(e.s)); return; }
      var dur = wall(e.e) - wall(e.s), stopWall = toMs + 2 * DAY_MS, startFromWall = fromMs - dur - 2 * DAY_MS;
      expandRule(parseRule(e.rr), wall(e.s), e.a, e.z, tzTable, function (w) {
        if (w > stopWall) return false;
        if (w + dur < startFromWall) return true;
        var k = keyOf(w);
        if (!ex[k] && !own[k]) add(e, w);
        return true;
      });
      (e.rd || []).forEach(function (s) { var k = keyOf(wall(s)); if (!ex[k] && !own[k]) add(e, wall(s)); });
    });
    out.sort(function (a, b) { return a.start - b.start || (b.allDay ? 1 : 0) - (a.allDay ? 1 : 0); });
    return out;
  }

  var api = { parse: parse, occurrences: occurrences, localDayStart: localDayStart, _toInstant: toInstant, _parseRule: parseRule };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CairnICS = api;
})(typeof window !== "undefined" ? window : this);
