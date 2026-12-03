/* AI & Ethics Literacy — attività interattive per lo studio autonomo.
   Tre widget: quiz (scelta singola o multipla), sort (assegnazione a categorie),
   sheet (schede e tracce da compilare, stampare o scaricare).
   Nessuna dipendenza esterna. Gli esiti non lasciano il browser. */
(function () {
  "use strict";

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function data(node) {
    var src = document.querySelector(node.getAttribute("data-src"));
    if (!src) return null;
    try { return JSON.parse(src.textContent); } catch (e) { return null; }
  }
  function store(key, val) {
    try {
      if (val === undefined) return window.localStorage.getItem("ael:" + key);
      window.localStorage.setItem("ael:" + key, val);
    } catch (e) { /* niente storage: l'attività funziona comunque */ }
    return null;
  }
  function same(a, b) {
    return a.length === b.length && a.every(function (x) { return b.indexOf(x) >= 0; });
  }

  /* ---------------------------------------------------------- quiz */
  function quiz(root) {
    var q = data(root);
    if (!q || !q.questions || !q.questions.length) return;
    var i = 0, score = 0, picked = [], locked = false;

    var box = el("div", "qbox");
    var prog = el("p", "progress");
    var stem = el("p", "qstem");
    var opts = el("div", "opts");
    var verdict = el("div", "verdict");
    var bar = el("div", "actbar");
    var act = el("button", "btn");
    act.type = "button";
    bar.appendChild(act);
    box.appendChild(prog); box.appendChild(stem); box.appendChild(opts);
    box.appendChild(verdict); box.appendChild(bar);
    root.appendChild(box);

    function draw() {
      var d = q.questions[i], multi = d.right.length > 1;
      picked = []; locked = false;
      prog.textContent = "Domanda " + (i + 1) + " di " + q.questions.length +
        (multi ? " · più risposte corrette" : "");
      stem.textContent = d.stem;
      verdict.className = "verdict";
      verdict.innerHTML = "";
      opts.innerHTML = "";
      d.opts.forEach(function (text, k) {
        var b = el("button", "opt", text);
        b.type = "button";
        b.addEventListener("click", function () {
          if (locked) return;
          if (multi) {
            var at = picked.indexOf(k);
            if (at >= 0) { picked.splice(at, 1); b.classList.remove("picked"); }
            else { picked.push(k); b.classList.add("picked"); }
            act.textContent = "Verifica";
            act.hidden = picked.length === 0;
          } else {
            picked = [k];
            judge();
          }
        });
        opts.appendChild(b);
      });
      act.textContent = multi ? "Verifica" : "Avanti";
      act.hidden = true;
      act.onclick = multi ? judge : next;
    }

    function judge() {
      var d = q.questions[i];
      locked = true;
      Array.prototype.forEach.call(opts.children, function (b, k) {
        b.classList.remove("picked");
        if (d.right.indexOf(k) >= 0) b.classList.add("right");
        else if (picked.indexOf(k) >= 0) b.classList.add("wrong");
      });
      var ok = same(picked, d.right);
      if (ok) score++;
      verdict.className = "verdict " + (ok ? "ok" : "no");
      verdict.innerHTML = "<strong>" + (ok ? "Sì." : "Non ancora.") + "</strong> " + d.why;
      act.textContent = i + 1 < q.questions.length ? "Domanda successiva" : "Vedi l’esito";
      act.hidden = false;
      act.onclick = next;
    }

    function next() {
      i++;
      if (i < q.questions.length) { draw(); box.scrollIntoView({ block: "nearest" }); }
      else end();
    }

    function end() {
      var pct = Math.round((score / q.questions.length) * 100);
      var note = pct === 100 ? (q.full || "Il quadro è chiaro: prova a rifare il percorso scegliendo, per ogni domanda, la ragione per cui l’alternativa è sbagliata.")
        : pct >= 60 ? (q.mid || "Le risposte motivate contano più del punteggio: torna ai passaggi del modulo che riguardano le domande sbagliate.")
          : (q.low || "Conviene rileggere il modulo e riprovare: le domande sono costruite sui passaggi della lezione, non su nozioni esterne.");
      box.innerHTML = "";
      box.appendChild(el("p", "progress", "Esito"));
      box.appendChild(el("p", "qstem", score + " risposte corrette su " + q.questions.length));
      box.appendChild(el("p", "", note));
      var again = el("button", "btn", "Ricomincia");
      again.type = "button";
      again.addEventListener("click", function () {
        i = 0; score = 0;
        box.innerHTML = "";
        box.appendChild(prog); box.appendChild(stem); box.appendChild(opts);
        box.appendChild(verdict); box.appendChild(bar);
        draw();
      });
      var b = el("div", "actbar"); b.appendChild(again);
      box.appendChild(b);
    }

    draw();
  }

  /* ---------------------------------------------------------- sort */
  function sort(root) {
    var d = data(root);
    if (!d || !d.items || !d.buckets) return;
    var wrap = el("div", "qbox");
    var prog = el("p", "progress", "Assegna ogni voce alla categoria giusta, poi verifica.");
    wrap.appendChild(prog);
    var rows = [];
    d.items.forEach(function (it, k) {
      var row = el("div", "sortrow");
      row.appendChild(el("p", "sortitem", it.text));
      var sel = document.createElement("select");
      sel.setAttribute("aria-label", "Categoria per: " + it.text);
      sel.appendChild(new Option("— scegli —", ""));
      d.buckets.forEach(function (b, j) { sel.appendChild(new Option(b, String(j))); });
      row.appendChild(sel);
      var fb = el("p", "sortwhy");
      row.appendChild(fb);
      wrap.appendChild(row);
      rows.push({ sel: sel, fb: fb, it: it, row: row });
    });
    var bar = el("div", "actbar");
    var go = el("button", "btn", "Verifica");
    go.type = "button";
    bar.appendChild(go);
    wrap.appendChild(bar);
    var out = el("div", "verdict");
    wrap.appendChild(out);
    root.appendChild(wrap);

    go.addEventListener("click", function () {
      var ok = 0, done = 0;
      rows.forEach(function (r) {
        r.row.classList.remove("ok", "no");
        if (r.sel.value === "") { r.fb.textContent = ""; return; }
        done++;
        var right = Number(r.sel.value) === r.it.bucket;
        if (right) ok++;
        r.row.classList.add(right ? "ok" : "no");
        r.fb.innerHTML = "<strong>" + (right ? "Sì." : "No.") + "</strong> " + r.it.why;
      });
      out.className = "verdict " + (ok === rows.length ? "ok" : "no");
      out.textContent = done === 0 ? "Scegli almeno una categoria."
        : ok + " assegnazioni corrette su " + rows.length + ".";
    });
  }

  /* --------------------------------------------------------- sheet */
  function sheet(root) {
    var d = data(root);
    if (!d || !d.fields) return;
    var form = el("form", "sheet");
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    var key = d.id || "sheet";
    var saved = {};
    try { saved = JSON.parse(store(key) || "{}") || {}; } catch (e) { saved = {}; }

    var inputs = [];
    d.fields.forEach(function (f, k) {
      var id = key + "-" + k;
      var lab = el("label", "field");
      lab.setAttribute("for", id);
      lab.appendChild(el("span", "flab", f.label));
      if (f.hint) lab.appendChild(el("span", "fhint", f.hint));
      var inp = f.lines === 1 ? document.createElement("input") : document.createElement("textarea");
      if (f.lines === 1) inp.type = "text"; else inp.rows = f.lines || 3;
      inp.id = id;
      inp.name = f.label;
      if (f.placeholder) inp.placeholder = f.placeholder;
      if (saved[f.label]) inp.value = saved[f.label];
      inp.addEventListener("input", function () {
        var o = {};
        inputs.forEach(function (x) { o[x.name] = x.value; });
        store(key, JSON.stringify(o));
      });
      lab.appendChild(inp);
      form.appendChild(lab);
      inputs.push(inp);
    });

    var bar = el("div", "actbar");
    var pr = el("button", "btn", "Stampa la scheda");
    pr.type = "button";
    pr.addEventListener("click", function () { window.print(); });
    var dl = el("button", "btn ghost", "Scarica in testo");
    dl.type = "button";
    dl.addEventListener("click", function () {
      var lines = [d.title || "Scheda", ""];
      inputs.forEach(function (x) { lines.push(x.name.toUpperCase(), x.value || "—", ""); });
      var blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = (d.id || "scheda") + ".txt";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
    var cl = el("button", "btn ghost", "Svuota");
    cl.type = "button";
    cl.addEventListener("click", function () {
      inputs.forEach(function (x) { x.value = ""; });
      store(key, "{}");
    });
    bar.appendChild(pr); bar.appendChild(dl); bar.appendChild(cl);
    form.appendChild(bar);
    form.appendChild(el("p", "src", "Quello che scrivi resta su questo dispositivo, nel browser: non viene inviato a nessuno. Per conservarlo, stampalo o scaricalo."));
    root.appendChild(form);
  }

  function start() {
    document.querySelectorAll("[data-ael=quiz]").forEach(quiz);
    document.querySelectorAll("[data-ael=sort]").forEach(sort);
    document.querySelectorAll("[data-ael=sheet]").forEach(sheet);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
