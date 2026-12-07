/* InBrowser Kanban - a small Markdown renderer written for this app (no libraries).
 *
 * Safety: raw HTML in the source is never passed through. Every piece of text is escaped and
 * only the tags written below are produced. Link and image addresses go through safeUrl(), which
 * blocks javascript: and other script-capable schemes.
 *
 * Supports: headings (# and underlined), paragraphs, line breaks, **bold**, *italic*, ~~strike~~,
 * `code`, fenced code blocks, links, images, bare URLs, [[Page links]], block quotes,
 * callouts (> [!NOTE] / [!TIP] / [!WARNING] / [!IMPORTANT] / [!CAUTION]), bulleted, numbered and
 * nested lists, task lists (- [ ] / - [x]), tables with alignment, horizontal rules and [TOC].
 */
(function () {
  "use strict";

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // Returns a safe address, or null when the address must not be used.
  function safeUrl(u, forImage) {
    u = String(u || "").trim();
    if (!u) return null;
    var low = u.replace(/[\x00-\x20\x7f]+/g, "").toLowerCase();
    if (/^data:/.test(low)) return forImage && /^data:image\/(png|jpe?g|gif|webp|bmp);base64,/.test(low) ? u : null;
    if (/^(https?|mailto|tel|file|attachment):/.test(low)) return u;
    if (/^[a-z][a-z0-9+.\-]*:/.test(low)) return null;  // javascript:, vbscript: and anything else unknown
    return u;  // relative address or #anchor
  }

  function slug(text, used) {
    var base = text.toLowerCase().replace(/<[^>]*>/g, "").replace(/&[a-z#0-9]+;/g, "")
      .replace(/[^a-z0-9\s\-]/g, "").trim().replace(/\s+/g, "-") || "section";
    var s = base, n = 2;
    while (used[s]) s = base + "-" + n++;
    used[s] = true;
    return "h-" + s;
  }

  // ------------------------------------------------------------------ inline
  var PUNCT = /[!-\/:-@\[-`{-~]/;

  function findClose(s, i) {  // s[i] === "[" ; returns index of the matching "]"
    var depth = 0;
    for (var j = i; j < s.length; j++) {
      var c = s[j];
      if (c === "\\") { j++; continue; }
      if (c === "`") { var run = /^`+/.exec(s.slice(j))[0], e = s.indexOf(run, j + run.length); if (e > 0) { j = e + run.length - 1; continue; } }
      if (c === "[") depth++;
      else if (c === "]") { depth--; if (depth === 0) return j; }
    }
    return -1;
  }

  // [text](url "title") starting at s[i] === "["
  function parseLink(s, i) {
    var close = findClose(s, i);
    if (close < 0 || s[close + 1] !== "(") return null;
    var j = close + 2, n = s.length, url = "", title = "";
    while (j < n && (s[j] === " " || s[j] === "\t")) j++;
    if (s[j] === "<") {
      var e = s.indexOf(">", j); if (e < 0) return null;
      url = s.slice(j + 1, e); j = e + 1;
    } else {
      var depth = 0, st = j;
      while (j < n) {
        var c = s[j];
        if (c === "\\" && j + 1 < n) { j += 2; continue; }
        if (c === "(") depth++;
        else if (c === ")") { if (depth === 0) break; depth--; }
        else if (/\s/.test(c)) break;
        j++;
      }
      url = s.slice(st, j);
    }
    while (j < n && (s[j] === " " || s[j] === "\t")) j++;
    if (s[j] === '"' || s[j] === "'") {
      var q = s[j], e2 = s.indexOf(q, j + 1); if (e2 < 0) return null;
      title = s.slice(j + 1, e2); j = e2 + 1;
      while (j < n && (s[j] === " " || s[j] === "\t")) j++;
    }
    if (s[j] !== ")") return null;
    return { text: s.slice(i + 1, close), url: url.replace(/\\([!-\/:-@\[-`{-~])/g, "$1"), title: title, end: j + 1 };
  }

  function emphasis(s, i, ctx) {
    var c = s[i], two = s[i + 1] === c, d;
    if (c === "~") { if (!two) return null; d = "~~"; } else d = two ? c + c : c;
    var start = i + d.length;
    if (start >= s.length || /\s/.test(s[start]) || s[start] === c && d.length === 2 && s[start + 1] === c && s[start + 2] === c) return null;
    if (c === "_" && i > 0 && /[A-Za-z0-9]/.test(s[i - 1])) return null;
    var j = start + 1;
    while (true) {
      j = s.indexOf(d, j); if (j < 0) return null;
      if (d.length === 1 && s[j + 1] === c) { j += 2; continue; }       // skip over a ** pair inside *...*
      if (d.length === 2) while (s[j + 2] === c) j++;                     // ***x*** -> **<em>x</em>**
      var ok = !/\s/.test(s[j - 1]) && s[j - 1] !== "\\";
      if (c === "_" && /[A-Za-z0-9]/.test(s[j + d.length] || "")) ok = false;
      if (ok) break;
      j++;
    }
    var inner = inline(s.slice(start, j), ctx);
    var tag = c === "~" ? "del" : d.length === 2 ? "strong" : "em";
    return { html: "<" + tag + ">" + inner + "</" + tag + ">", end: j + d.length };
  }

  function wikiLink(raw, ctx) {
    var parts = raw.split("|"), target = parts[0].trim(), label = (parts[1] || "").trim() || target;
    var r = ctx.resolveWiki ? ctx.resolveWiki(target) : null;
    if (r && r.href) {
      return '<a class="wiki-link' + (r.cls ? " " + esc(r.cls) : "") + '" href="' + esc(r.href) + '"' +
        (r.title ? ' title="' + esc(r.title) + '"' : "") + ">" + esc(label) + (r.suffix ? '<span class="ref-status">' + esc(r.suffix) + "</span>" : "") + "</a>";
    }
    if (ctx.noCreate || /^card:/i.test(target)) return '<span class="wiki-link missing" title="Not found here">' + esc(label.replace(/^card:\s*/i, "")) + "</span>";
    return '<a class="wiki-link missing" href="#" data-create="' + esc(target) + '" title="No page called “' + esc(target) + '” yet. Click to create it.">' + esc(label) + "</a>";
  }

  function linkHtml(url, title, innerHtml, ctx) {
    var u = safeUrl(url, false);
    if (!u) return innerHtml;
    var extra = "", cls = "";
    var ref = ctx.describeHref ? ctx.describeHref(u) : null;
    if (ref) { cls = ' class="' + esc(ref.cls) + '"'; if (ref.suffix) innerHtml += '<span class="ref-status">' + esc(ref.suffix) + "</span>"; }
    if (/^(https?|file):/i.test(u)) extra = ' target="_blank" rel="noopener noreferrer"';
    return '<a href="' + esc(u) + '"' + cls + (title ? ' title="' + esc(title) + '"' : "") + extra + ">" + innerHtml + "</a>";
  }

  function inline(s, ctx) {
    var out = "", i = 0, n = s.length, text = "";
    function flush() { if (text) { out += esc(text); text = ""; } }
    while (i < n) {
      var c = s[i], m, L;
      if (c === "\\" && i + 1 < n) {
        if (s[i + 1] === "\n") { flush(); out += "<br>\n"; i += 2; continue; }
        if (PUNCT.test(s[i + 1])) { text += s[i + 1]; i += 2; continue; }
      }
      if (c === "`") {
        var run = /^`+/.exec(s.slice(i))[0], j = i + run.length;
        while ((j = s.indexOf(run, j)) >= 0 && (s[j + run.length] === "`" || s[j - 1] === "`")) j++;
        if (j >= 0) {
          var code = s.slice(i + run.length, j).replace(/\n/g, " ");
          if (/^ .* $/.test(code)) code = code.slice(1, -1);
          flush(); out += "<code>" + esc(code) + "</code>"; i = j + run.length; continue;
        }
        text += run; i += run.length; continue;
      }
      if (c === "\n") {
        flush(); out += "<br>\n"; i++; continue;
      }
      if (c === "<") {
        m = /^<br\s*\/?>/i.exec(s.slice(i, i + 6));
        if (m) { flush(); out += "<br>"; i += m[0].length; continue; }
        m = /^<((?:https?:\/\/|mailto:)[^\s<>]+)>/i.exec(s.slice(i));
        if (m) { flush(); out += linkHtml(m[1], "", esc(m[1].replace(/^mailto:/i, "")), ctx); i += m[0].length; continue; }
      }
      if (c === "!" && s[i + 1] === "[" && (L = parseLink(s, i + 1))) {
        var src = ctx.resolveImage ? ctx.resolveImage(L.url) : L.url, su = safeUrl(src, true);
        flush();
        out += su ? '<img src="' + esc(su) + '" alt="' + esc(L.text) + '"' + (L.title ? ' title="' + esc(L.title) + '"' : "") + ' loading="lazy">'
          : '<span class="img-missing">[image: ' + esc(L.text || L.url) + "]</span>";
        i = L.end; continue;
      }
      if (c === "[" && s[i + 1] === "[") {
        var e = s.indexOf("]]", i + 2);
        if (e > i + 2 && s.slice(i + 2, e).indexOf("\n") < 0) { flush(); out += wikiLink(s.slice(i + 2, e), ctx); i = e + 2; continue; }
      }
      if (c === "[" && (L = parseLink(s, i))) {
        flush(); out += linkHtml(L.url, L.title, inline(L.text, ctx), ctx); i = L.end; continue;
      }
      if ((c === "h" || c === "H" || c === "w" || c === "W") && (i === 0 || /[\s(\[*_~]/.test(s[i - 1]))) {
        m = /^(?:https?:\/\/|www\.)[^\s<]+/i.exec(s.slice(i));
        if (m) {
          var url = m[0].replace(/[.,;:!?'"*_~]+$/, "");
          if (/\)$/.test(url) && (url.match(/\(/g) || []).length < (url.match(/\)/g) || []).length) url = url.slice(0, -1);
          flush(); out += linkHtml(/^www\./i.test(url) ? "https://" + url : url, "", esc(url), ctx); i += url.length; continue;
        }
      }
      if ((c === "*" || c === "_" || c === "~") && (m = emphasis(s, i, ctx))) {
        flush(); out += m.html; i = m.end; continue;
      }
      text += c; i++;
    }
    flush();
    return out;
  }

  // ------------------------------------------------------------------ blocks
  var RE = {
    fence: /^( {0,3})(`{3,}|~{3,})[ \t]*([^`\s]*)[^`]*$/,
    heading: /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/,
    hr: /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/,
    quote: /^ {0,3}>/,
    list: /^( *)([-*+]|\d{1,9}[.)])([ \t]+|$)(.*)$/,
    toc: /^ {0,3}\[TOC\][ \t]*$/i,
    tableSep: /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/,
    setext: /^ {0,3}(=+|-+)[ \t]*$/
  };

  function isBlockStart(line) {
    return RE.fence.test(line) || RE.heading.test(line) || RE.hr.test(line) || RE.quote.test(line) || RE.toc.test(line) ||
      (RE.list.test(line) && /^ {0,3}([-*+]|1[.)])[ \t]+\S/.test(line));
  }

  function splitRow(line) {
    var s = line.trim();
    if (s[0] === "|") s = s.slice(1);
    if (s[s.length - 1] === "|" && s[s.length - 2] !== "\\") s = s.slice(0, -1);
    var cells = [], cur = "", inCode = false;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c === "\\" && s[i + 1] === "|") { cur += "|"; i++; continue; }
      if (c === "`") inCode = !inCode;
      if (c === "|" && !inCode) { cells.push(cur.trim()); cur = ""; continue; }
      cur += c;
    }
    cells.push(cur.trim());
    return cells;
  }

  var CALLOUTS = { NOTE: "Note", TIP: "Tip", IMPORTANT: "Important", WARNING: "Warning", CAUTION: "Caution", INFO: "Info" };

  function blocks(lines, ctx, tight) {
    var out = [], i = 0, n = lines.length, m;
    while (i < n) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }

      // fenced code
      if ((m = RE.fence.exec(line))) {
        var indent = m[1].length, fence = m[2], lang = m[3], body = [];
        i++;
        while (i < n) {
          var fl = lines[i];
          var cm = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(fl);
          if (cm && cm[1][0] === fence[0] && cm[1].length >= fence.length) { i++; break; }
          var k = 0; while (k < indent && fl[k] === " ") k++;
          body.push(fl.slice(k)); i++;
        }
        out.push('<pre class="code-block">' + (lang ? '<span class="code-lang">' + esc(lang) + "</span>" : "") +
          "<code>" + esc(body.join("\n")) + "</code></pre>");
        continue;
      }

      if (RE.toc.test(line)) { out.push("\u0000TOC\u0000"); i++; continue; }

      if ((m = RE.heading.exec(line))) {
        out.push(heading(m[1].length, m[2] || "", ctx)); i++; continue;
      }

      if (RE.hr.test(line)) { out.push("<hr>"); i++; continue; }

      // block quote / callout
      if (RE.quote.test(line)) {
        var q = [];
        while (i < n) {
          var ql = lines[i];
          if (RE.quote.test(ql)) q.push(ql.replace(/^ {0,3}> ?/, ""));
          else if (ql.trim() && q.length && q[q.length - 1].trim() && !isBlockStart(ql)) q.push(ql);  // lazy continuation
          else break;
          i++;
        }
        var cmatch = /^\s*\[!(\w+)\][ \t]*(.*)$/.exec(q[0] || "");
        if (cmatch && CALLOUTS[cmatch[1].toUpperCase()]) {
          var kind = cmatch[1].toUpperCase();
          var title = cmatch[2].trim() || CALLOUTS[kind];
          out.push('<div class="callout callout-' + kind.toLowerCase() + '"><div class="callout-title">' + inline(title, ctx) + "</div>" +
            blocks(q.slice(1), ctx) + "</div>");
        } else {
          out.push("<blockquote>" + blocks(q, ctx) + "</blockquote>");
        }
        continue;
      }

      // table
      if (line.indexOf("|") >= 0 && i + 1 < n && RE.tableSep.test(lines[i + 1]) && lines[i + 1].indexOf("-") >= 0) {
        var head = splitRow(line), aligns = splitRow(lines[i + 1]).map(function (c) {
          var l = c[0] === ":", r = c[c.length - 1] === ":";
          return l && r ? "center" : r ? "right" : l ? "left" : "";
        });
        if (aligns.length === head.length || lines[i + 1].indexOf("|") >= 0) {
          i += 2;
          var rows = [];
          while (i < n && lines[i].trim() && lines[i].indexOf("|") >= 0) { rows.push(splitRow(lines[i])); i++; }
          var cell = function (tag, txt, k) {
            return "<" + tag + (aligns[k] ? ' style="text-align:' + aligns[k] + '"' : "") + ">" + inline(txt || "", ctx) + "</" + tag + ">";
          };
          var t = '<div class="table-wrap"><table><thead><tr>' + head.map(function (c, k) { return cell("th", c, k); }).join("") + "</tr></thead>";
          if (rows.length) t += "<tbody>" + rows.map(function (r) {
            var cells = []; for (var k = 0; k < head.length; k++) cells.push(cell("td", r[k], k));
            return "<tr>" + cells.join("") + "</tr>";
          }).join("") + "</tbody>";
          out.push(t + "</table></div>");
          continue;
        }
      }

      // list
      if ((m = RE.list.exec(line)) && m[1].length <= 3 && (m[4].trim() || m[3] === "")) {
        var res = list(lines, i, ctx);
        out.push(res.html); i = res.end; continue;
      }

      // paragraph (and underlined headings)
      var para = [line.replace(/^\s+/, "")];
      i++;
      var setext = 0;
      while (i < n && lines[i].trim()) {
        var sm = RE.setext.exec(lines[i]);
        if (sm) { setext = sm[1][0] === "=" ? 1 : 2; i++; break; }
        if (isBlockStart(lines[i])) break;
        if (lines[i].indexOf("|") >= 0 && i + 1 < n && RE.tableSep.test(lines[i + 1]) && lines[i + 1].indexOf("-") >= 0) break;
        para.push(lines[i].replace(/^\s+/, ""));
        i++;
      }
      var txt = para.join("\n").replace(/[ \t]+$/, "");
      if (setext) out.push(heading(setext, txt.replace(/\n/g, " "), ctx));
      else out.push(tight ? inline(txt, ctx) : "<p>" + inline(txt, ctx) + "</p>");
    }
    return out.join(tight ? "\n" : "\n");
  }

  function heading(level, text, ctx) {
    var html = inline(text.trim(), ctx);
    var id = slug(html, ctx.ids);
    ctx.headings.push({ level: level, id: id, html: html });
    return "<h" + level + ' id="' + id + '">' + html + "</h" + level + ">";
  }

  function list(lines, i, ctx) {
    var n = lines.length, m = RE.list.exec(lines[i]);
    var base = m[1].length, ordered = /\d/.test(m[2]), marker = ordered ? m[2].slice(-1) : m[2];
    var start = ordered ? parseInt(m[2], 10) : 1;
    var items = [], loose = false;
    while (i < n) {
      m = RE.list.exec(lines[i]);
      if (!m || m[1].length < base || m[1].length > base + 3) break;
      var isOrd = /\d/.test(m[2]);
      if (isOrd !== ordered || (isOrd ? m[2].slice(-1) : m[2]) !== marker) break;
      var spaces = m[3].length;
      var contentIndent = m[1].length + m[2].length + (spaces >= 1 && spaces <= 4 ? spaces : 1);
      var childIndent = contentIndent, firstChild = true;
      var body = [m[4]];
      i++;
      var blankRun = 0;
      while (i < n) {
        var L = lines[i];
        if (!L.trim()) { body.push(""); blankRun++; i++; continue; }
        var ind = /^ */.exec(L)[0].length;
        if (firstChild && ind > base && ind < contentIndent) { childIndent = ind; }
        if (ind >= childIndent) { body.push(L.slice(childIndent)); firstChild = false; blankRun = 0; i++; continue; }
        if (ind > base && !blankRun) { body.push(L.slice(ind)); firstChild = false; i++; continue; }
        if (ind > base && blankRun && RE.list.test(L)) { body.push(L.slice(ind)); firstChild = false; blankRun = 0; i++; continue; }
        if (blankRun) break;
        if (RE.list.test(L) || isBlockStart(L)) break;
        body.push(L.replace(/^\s+/, "")); i++;   // lazy continuation of the paragraph
      }
      var trailing = 0;
      while (body.length > 1 && body[body.length - 1] === "") { body.pop(); trailing++; }
      if (trailing && i < n) { var nm = RE.list.exec(lines[i]); if (nm && nm[1].length === base && /\d/.test(nm[2]) === ordered && (ordered ? nm[2].slice(-1) : nm[2]) === marker) loose = true; }
      // a blank line between two paragraphs of the same item also makes the list loose
      for (var b = 1; b < body.length - 1; b++) if (body[b] === "" && body[b + 1] && !RE.list.test(body[b + 1]) && !/^\s/.test(body[b + 1])) loose = true;
      var task = /^\[([ xX])\](?:[ \t]+|$)/.exec(body[0]);
      if (task) body[0] = body[0].slice(task[0].length);
      items.push({ body: body, task: task ? (task[1] !== " " ? "x" : " ") : null });
    }
    var hasTasks = items.some(function (it) { return it.task; });
    var tag = ordered ? "ol" : "ul";
    var html = "<" + tag + (ordered && start !== 1 ? ' start="' + start + '"' : "") + (hasTasks ? ' class="task-list"' : "") + ">";
    items.forEach(function (it) {
      var check = "";
      if (it.task) {
        var idx = ctx.taskIndex++;
        check = '<input type="checkbox" class="task-check" data-task="' + idx + '"' + (it.task === "x" ? " checked" : "") + (ctx.readOnly ? " disabled" : "") + "> ";
      }
      html += "<li" + (it.task ? ' class="task-item' + (it.task === "x" ? " done" : "") + '"' : "") + ">" + check + blocks(it.body, ctx, !loose) + "</li>";
    });
    return { html: html + "</" + tag + ">", end: i };
  }

  function tocHtml(headings) {
    if (!headings.length) return '<div class="toc muted">No headings yet.</div>';
    var min = Math.min.apply(null, headings.map(function (x) { return x.level; }));
    return '<nav class="toc"><div class="toc-title">Contents</div>' + headings.map(function (x) {
      return '<a class="toc-item" style="padding-left:' + ((x.level - min) * 14 + 4) + 'px" href="#' + x.id + '" data-anchor="' + x.id + '">' + x.html.replace(/<a [^>]*>|<\/a>|<span class="ref-status">.*?<\/span>/g, "") + "</a>";
    }).join("") + "</nav>";
  }

  // opts: { resolveWiki(name) -> {href, cls, title, suffix} | null, resolveImage(src) -> url,
  //         describeHref(href) -> {cls, suffix} | null, readOnly }
  function render(src, opts) {
    opts = opts || {};
    var ctx = { resolveWiki: opts.resolveWiki, resolveImage: opts.resolveImage, describeHref: opts.describeHref,
      readOnly: !!opts.readOnly, noCreate: !!opts.noCreate, headings: [], ids: {}, taskIndex: 0 };
    var lines = String(src || "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
    var html = blocks(lines, ctx, false);
    if (html.indexOf("\u0000TOC\u0000") >= 0) html = html.split("\u0000TOC\u0000").join(tocHtml(ctx.headings));
    return { html: html, headings: ctx.headings };
  }

  // Tick or untick the n-th task box ("- [ ]") in the source, skipping code blocks.
  function toggleTask(src, index, checked) {
    var lines = String(src).split("\n"), count = 0, fence = null;
    for (var i = 0; i < lines.length; i++) {
      var f = /^ {0,3}(`{3,}|~{3,})/.exec(lines[i]);
      if (f) { if (!fence) fence = f[1]; else if (f[1][0] === fence[0] && f[1].length >= fence.length && !lines[i].replace(/^ *[`~]+/, "").trim()) fence = null; continue; }
      if (fence) continue;
      var m = /^(\s*(?:>\s?)*\s*(?:[-*+]|\d{1,9}[.)])[ \t]+)\[([ xX])\]/.exec(lines[i]);
      if (m) {
        if (count === index) {
          lines[i] = m[1] + "[" + (checked ? "x" : " ") + "]" + lines[i].slice(m[0].length);
          return lines.join("\n");
        }
        count++;
      }
    }
    return src;
  }

  // Rough plain text for search results and snippets.
  function plainText(src) {
    return String(src || "")
      .replace(/```[\s\S]*?```/g, function (b) { return b.replace(/```\w*/g, ""); })
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/\[\[([^\]|]+)\|?([^\]]*)\]\]/g, function (a, t, l) { return l || t; })
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s*(\[[ xX]\]\s*)?/gm, "")
      .replace(/\[!\w+\]/g, "").replace(/[*_~`|]+/g, "").replace(/\s+/g, " ").trim();
  }

  window.InBrowserMarkdown = { render: render, toggleTask: toggleTask, plainText: plainText, escape: esc, safeUrl: safeUrl };
})();
