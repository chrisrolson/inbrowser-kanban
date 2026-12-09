/* Cairn Trailhead: a request form for co-workers that turns into cards. Plain JavaScript, no libraries.
   Loaded by app.js the first time the request form is opened from a board menu.
   The form is a single .html file you send to co-workers. They fill it in and press "Email request"
   (or "Copy request" for Teams); you paste what arrives into "Add requests" and each one becomes a card. */
(function () {
  "use strict";
  window.CairnExtras(function (A) {
    var h = A.h;
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

    // ------------------------------------------------------------ the form co-workers fill in
    function formHtml(board, email) {
      return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
        "<title>Request: " + esc(board.title) + "</title><style>" +
        "body{font:15px/1.5 -apple-system,'Segoe UI',Roboto,sans-serif;background:#eef3f2;color:#16302c;margin:0;padding:32px 16px}" +
        "main{max-width:560px;margin:auto;background:#fff;border-radius:12px;padding:24px 28px;box-shadow:0 2px 10px rgba(0,0,0,.08)}" +
        "h1{margin:0 0 4px;font-size:22px}p{margin:0 0 18px;color:#52625f}label{display:block;font-weight:600;font-size:13px;margin:14px 0 4px}" +
        "input,textarea,select{width:100%;box-sizing:border-box;font:inherit;padding:8px 10px;border:1px solid #c5d1ce;border-radius:6px}" +
        "textarea{min-height:120px}.row{display:flex;gap:12px}.row>div{flex:1}.btns{display:flex;gap:8px;margin-top:20px}" +
        "button{font:inherit;font-weight:600;padding:9px 16px;border-radius:6px;border:0;cursor:pointer;background:#e2e9e7;color:#16302c}" +
        "button.go{background:#0e7c74;color:#fff}#msg{margin-top:12px;color:#0e7c74;font-weight:600}" +
        "</style></head><body><main><h1>Request: " + esc(board.title) + "</h1>" +
        "<p>Fill this in and press <b>Email request</b>" + (email ? "" : " or <b>Copy request</b> and paste it into an email or chat") + ".</p>" +
        '<label for="t">What do you need? *</label><input id="t" maxlength="200">' +
        '<label for="f">Your name</label><input id="f" maxlength="100">' +
        '<div class="row"><div><label for="n">Needed by</label><input id="n" type="date"></div>' +
        '<div><label for="p">Priority</label><select id="p"><option>Normal</option><option>Urgent</option></select></div></div>' +
        '<label for="d">Details</label><textarea id="d"></textarea>' +
        '<div class="btns">' + (email ? '<button class="go" id="send">Email request</button>' : "") +
        '<button' + (email ? "" : ' class="go"') + ' id="copy">Copy request</button></div><div id="msg"></div></main><script>' +
        "var TO=" + JSON.stringify(email || "") + ",BOARD=" + JSON.stringify(board.title) + ";" +
        "function v(i){return document.getElementById(i).value.trim()}" +
        "function text(){if(!v('t')){alert('Please say what you need.');return null}" +
        "return 'Cairn request for: '+BOARD+'\\nTitle: '+v('t')+'\\nFrom: '+v('f')+'\\nNeeded by: '+v('n')+'\\nPriority: '+v('p')+'\\nDetails:\\n'+v('d')+'\\n---'}" +
        "var s=document.getElementById('send');if(s)s.onclick=function(){var t=text();if(!t)return;" +
        "location.href='mailto:'+TO+'?subject='+encodeURIComponent('Request: '+v('t'))+'&body='+encodeURIComponent(t);" +
        "document.getElementById('msg').textContent='Your email program should open with the request. Press Send there.'};" +
        "document.getElementById('copy').onclick=function(){var t=text();if(!t)return;var a=document.createElement('textarea');a.value=t;" +
        "document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();" +
        "document.getElementById('msg').textContent='Copied. Paste it into an email or chat to '+(TO||'the board owner')+'.'};" +
        "</" + "script></body></html>";
    }

    // ------------------------------------------------------------ reading pasted requests back
    function parse(text) {
      text = String(text || "").replace(/\r/g, "").replace(/^[ \t]*>[ \t]?/gm, "");
      var out = [];
      text.split(/^[ \t]*Title:[ \t]*/m).slice(1).forEach(function (chunk) {
        var lines = chunk.split("\n"), r = { title: lines[0].trim(), from: "", due: "", urgent: false, details: "" };
        for (var i = 1; i < lines.length; i++) {
          var m = /^\s*(From|Needed by|Priority|Details):\s*(.*)$/i.exec(lines[i]);
          if (!m) continue;
          var k = m[1].toLowerCase();
          if (k === "from") r.from = m[2].trim();
          else if (k === "needed by") r.due = /^\d{4}-\d{2}-\d{2}$/.test(m[2].trim()) ? m[2].trim() : "";
          else if (k === "priority") r.urgent = /urgent|high/i.test(m[2]);
          else {
            var rest = [m[2]].concat(lines.slice(i + 1)), end = rest.findIndex(function (l) { return /^\s*(---|Cairn request for:)/.test(l); });
            r.details = (end >= 0 ? rest.slice(0, end) : rest).join("\n").trim(); break;
          }
        }
        if (r.title) out.push(r);
      });
      return out;
    }
    function addCards(board, list, reqs) {
      var urgent = board.labels.filter(function (l) { return /urgent|high/i.test(l.name); })[0] || board.labels.filter(function (l) { return l.color === "red"; })[0];
      reqs.forEach(function (r) {
        var c = A.newCard(r.title.slice(0, 200));
        c.desc = (r.details ? r.details + "\n\n" : "") + "**Requested by:** " + (r.from || "(no name)") + " · via " + A.TRAILHEAD_NAME;
        if (r.due) c.due = r.due + "T17:00";
        if (r.urgent && urgent) c.labels = [urgent.id];
        list.cards.push(c);
      });
      A.commit();
    }

    // ------------------------------------------------------------ the popover on the board
    function open(anchor, board) {
      var it = board.intake || {}, lists = board.lists.filter(function (l) { return !l.archived; });
      var listSel = h("select", null, lists.map(function (l, i) { return h("option", { value: l.id, selected: it.listId ? l.id === it.listId : i === 0 }, l.title); }));
      var email = h("input", { class: "text-input", type: "email", placeholder: "you@county.gov (optional)", value: it.email || "" });
      var paste = h("textarea", { class: "text-input", rows: 5, placeholder: "Paste one or more request emails or chat messages here…" });
      var add = h("button", { class: "btn-primary", disabled: true }, "Add requests");
      function save() { board.intake = { listId: listSel.value, email: email.value.trim() }; A.scheduleSave(); }
      listSel.addEventListener("change", save); email.addEventListener("change", save);
      paste.addEventListener("input", function () {
        var n = parse(paste.value).length;
        add.disabled = !n; add.textContent = n ? "Add " + n + (n === 1 ? " request" : " requests") : "Add requests";
      });
      add.addEventListener("click", function () {
        save();
        var reqs = parse(paste.value), list = A.findList(board, listSel.value);
        if (!reqs.length || !list) return;
        A.closePopover(); addCards(board, list, reqs);
        A.toast(reqs.length + (reqs.length === 1 ? " request" : " requests") + " added to " + list.title + ".");
      });
      A.openPopover(anchor, A.TRAILHEAD_NAME + ": request form", h("div", null,
        h("p", { class: "muted", style: { marginTop: 0 } }, "Send co-workers a simple form. What they send back becomes cards on this board."),
        h("label", { class: "field-label" }, "New requests go to"), listSel,
        h("label", { class: "field-label" }, "Requests are emailed to"), email,
        h("div", { class: "actions" }, h("button", { class: "btn", onclick: function () {
          save(); A.downloadBlob("Request form - " + board.title + ".html", formHtml(board, email.value.trim()), "text/html");
        } }, A.icon("download"), "Download the form (.html)")),
        h("label", { class: "field-label" }, "Add requests you received"), paste,
        h("div", { class: "actions" }, add)), { wide: true });
    }
    A.registerTool("trailhead", open);
  });
})();
