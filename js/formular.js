// Leagă un formular de filtre de adresa paginii. Îl folosesc listele și harta.
(function () {
  "use strict";
  var S = window.Site;
  function campuri(form) { return Array.from(form.elements).filter(function (c) { return c.name; }); }
  function eBifa(c) { return c.type === "checkbox"; }

  // Citește formularul: criterii pentru filtrare și parametri pentru adresă.
  function citeste(form) {
    var criterii = [], parametri = new URLSearchParams(), grupuri = {};
    campuri(form).forEach(function (c) {
      var op = c.dataset.op;
      if (eBifa(c)) {
        if (!c.checked) return;
        if (!grupuri[c.name]) {
          grupuri[c.name] = { op: op, camp: c.dataset.camp, valoare: [] };
          criterii.push(grupuri[c.name]);
        }
        grupuri[c.name].valoare.push(c.value);
        return;
      }
      var text = c.value.trim();
      if (!text) return;
      var valoare = text;
      if (op === "min" || op === "max") {
        valoare = S.citesteNumar(text, !("mii" in c.dataset));
        c.setAttribute("aria-invalid", String(valoare === null));
        if (valoare === null) return;
      } else if (op === "una") valoare = [text];
      parametri.set(c.name, valoare);
      if (op) criterii.push({ op: op, camp: c.dataset.camp, valoare: valoare });
    });
    Object.keys(grupuri).forEach(function (nume) { parametri.set(nume, grupuri[nume].valoare.join(",")); });
    return { criterii: criterii, parametri: parametri };
  }
  function dinAdresa(form) {
    var p = new URLSearchParams(location.search);
    campuri(form).forEach(function (c) {
      var v = p.get(c.name);
      if (eBifa(c)) c.checked = v !== null && v.split(",").indexOf(c.value) >= 0;
      else if (v !== null) {
        c.value = "mii" in c.dataset && S.citesteNumar(v) !== null ? S.numar(S.citesteNumar(v)) : v.replace(".", c.dataset.op === "min" ? "," : ".");
        if (c.tagName === "SELECT" && c.selectedIndex < 0) c.selectedIndex = 0;
      } else c.value = "";
    });
  }
  function inAdresa(parametri) {
    var text = parametri.toString().replace(/%2C/g, ",");
    try { history.replaceState(null, "", location.pathname + (text ? "?" + text : "") + location.hash); } catch (e) { /* prea multe schimbări la rând */ }
  }
  function goleste(form) {
    campuri(form).forEach(function (c) {
      if (c.name === "sort") return;
      if (eBifa(c)) c.checked = false; else c.value = "";
      c.removeAttribute("aria-invalid");
    });
  }
  // Pornește formularul și cheamă `aplica` la fiecare schimbare.
  function leaga(form, aplica) {
    function schimba() { var stare = citeste(form); inAdresa(stare.parametri); aplica(stare); }
    var asteptare;
    function curand() { clearTimeout(asteptare); asteptare = setTimeout(schimba, 200); }
    form.addEventListener("submit", function (ev) { ev.preventDefault(); schimba(); });
    document.addEventListener("input", function (ev) { if (ev.target.form === form) curand(); });
    document.querySelectorAll("[data-sterge]").forEach(function (b) {
      b.addEventListener("click", function () { goleste(form); schimba(); });
    });
    window.addEventListener("popstate", function () { dinAdresa(form); aplica(citeste(form)); });
    dinAdresa(form);
    aplica(citeste(form));
    return schimba;
  }
  window.Formular = { leaga: leaga, campuri: campuri };
})();
