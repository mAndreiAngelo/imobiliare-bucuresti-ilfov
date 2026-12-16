// Filtrarea și ordonarea cardurilor deja existente în pagină.
(function () {
  "use strict";
  var S = window.Site, PE_PAGINA = 24;
  var lista = document.getElementById("lista"), form = document.getElementById("filtre");
  var panou = document.getElementById("panou-filtre"), gazda = document.querySelector(".rezultate .carduri");
  var numar = document.getElementById("numar"), gol = document.getElementById("fara-rezultate");
  var maiMulte = document.getElementById("mai-multe"), active = document.getElementById("filtre-active");
  var arata = document.getElementById("arata"), butonFiltre = document.getElementById("deschide-filtre");
  var carduri = new Map(Array.from(gazda.children).map(function (c) { return [c.dataset.id, c]; }));
  var imobile = [], vizibile = PE_PAGINA, ultimele = [], schimba;

  // Pe ecran mare filtrele stau lângă listă; pe telefon același panou se deschide peste pagină.
  var telefon = window.matchMedia("(max-width: 899px)");
  function asazaPanoul() {
    if (panou.open) panou.close();
    if (!telefon.matches) panou.setAttribute("open", "");  // show() ar muta cursorul în primul câmp
  }
  if (telefon.matches) asazaPanoul();
  telefon.addEventListener("change", asazaPanoul);
  butonFiltre.addEventListener("click", function () { if (!panou.open) panou.showModal(); });
  panou.querySelectorAll("[data-inchide]").forEach(function (b) { b.addEventListener("click", function () { panou.close(); }); });
  panou.addEventListener("cancel", function (ev) { if (!telefon.matches) ev.preventDefault(); });
  panou.addEventListener("click", function (ev) { if (ev.target === panou && telefon.matches) panou.close(); });

  function afiseaza() {
    ultimele.forEach(function (im, i) {
      var card = carduri.get(im.id);
      card.hidden = i >= vizibile;
      gazda.append(card);
    });
    maiMulte.hidden = ultimele.length <= vizibile;
  }
  function eticheta(camp) {
    var text = camp.closest("label").querySelector("span").textContent.trim();
    var grup = camp.closest("fieldset"), legenda = grup && grup.querySelector("legend").textContent.split(",")[0];
    if (camp.type === "checkbox") return camp.name === "sub" ? text.replace(/\s\d+$/, "") : text;
    if (camp.name === "q") return "„" + camp.value.trim() + "”";
    var unitate = { pret_min: " €", pret_max: " €", sup_min: " mp", sup_max: " mp" }[camp.name]
      || " " + (camp.parentNode.querySelector("span") || { textContent: "" }).textContent;
    return (legenda && /^(De la|Până la)$/.test(text) ? legenda + " " + text.toLowerCase() : text) + " " + camp.value.trim() + unitate;
  }
  function arataFiltrele() {
    active.replaceChildren();
    window.Formular.campuri(form).forEach(function (c) {
      if (c.name === "sort" || (c.type === "checkbox" ? !c.checked : !c.value.trim())) return;
      var text = eticheta(c), b = S.el("button", { type: "button", "aria-label": "Scoate filtrul " + text, text: text });
      b.addEventListener("click", function () { if (c.type === "checkbox") c.checked = false; else c.value = ""; schimba(); numar.focus(); });
      active.append(S.el("li", {}, b));
    });
    var n = active.children.length;
    butonFiltre.querySelector("span").textContent = n ? "Filtre (" + n + ")" : "Filtre";
  }
  function aplica(stare) {
    ultimele = window.Filtrare.sorteaza(window.Filtrare.filtreaza(imobile, stare.criterii), stare.parametri.get("sort"));
    vizibile = PE_PAGINA;
    carduri.forEach(function (card) { card.hidden = true; });
    afiseaza();
    var text = S.cate(ultimele.length, "anunț", "anunțuri");
    numar.textContent = stare.criterii.length ? text + " din " + imobile.length : text;
    arata.textContent = ultimele.length ? "Arată " + text : "Niciun anunț";
    gol.hidden = ultimele.length > 0 || !imobile.length;
    arataFiltrele();
    // Harta pornește cu filtrele pe care le are și ea.
    var p = new URLSearchParams({ tip: lista.dataset.categorie });
    ["pret_min", "pret_max", "sup_min"].forEach(function (k) { if (stare.parametri.get(k)) p.set(k, stare.parametri.get(k)); });
    var zona = stare.parametri.get("zona");
    if (zona && zona.indexOf(",") < 0) p.set("zona", zona);
    document.getElementById("spre-harta").href = "../harta/?" + p;
  }
  maiMulte.addEventListener("click", function () {
    var primul = ultimele[vizibile];
    vizibile += PE_PAGINA;
    afiseaza();
    carduri.get(primul.id).querySelector("a").focus();
  });
  numar.tabIndex = -1;
  S.date().then(function (date) {
    imobile = date.imobile.filter(function (im) { return im.cat === lista.dataset.categorie; });
    schimba = window.Formular.leaga(form, aplica);
  }).catch(function () { S.eroareDate(document.querySelector(".bara")); });
})();
