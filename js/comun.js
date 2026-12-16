// Funcții folosite de toate paginile. Textele din anunțuri intră în pagină numai prin textContent.
(function () {
  "use strict";
  var radacina = document.documentElement.dataset.radacina;

  function numar(v, zecimale) {
    var parti = (Math.round(v * 100) / 100).toString().split(".");
    var intreg = parti[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return parti[1] && zecimale !== 0 ? intreg + "," + parti[1] : intreg;
  }
  function bani(v, moneda) { return numar(v) + (moneda === "RON" ? "\u00a0lei" : "\u00a0€"); }
  function cate(n, unul, maiMulte) {
    if (n === 1) return "1 " + unul;
    return numar(n) + (n % 100 >= 20 || (n && n % 100 === 0) ? " de " : " ") + maiMulte;
  }
  // „125.000” -> 125000; pentru câmpurile cu zecimale „7,5” -> 7.5
  function citesteNumar(text, cuZecimale) {
    var curat = String(text || "").replace(/\s|€|mp/g, "");
    if (!curat) return null;
    curat = cuZecimale ? curat.replace(",", ".") : curat.replace(/[.,]/g, "");
    return /^\d+(\.\d+)?$/.test(curat) ? Number(curat) : null;
  }
  function el(nume, atribute) {
    var nod = document.createElement(nume);
    Object.keys(atribute || {}).forEach(function (cheie) {
      var v = atribute[cheie];
      if (v === null || v === undefined || v === false) return;
      if (cheie === "text") nod.textContent = v;
      else if (cheie === "clasa") nod.className = v;
      else nod.setAttribute(cheie, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) if (arguments[i]) nod.append(arguments[i]);
    return nod;
  }
  function adresa(im) { return radacina + "imobil/" + encodeURIComponent(im.id) + "/"; }
  function pret(im) {
    var p = el("p", { clasa: "pret", text: bani(im.pret, im.moneda) });
    if (im.tva_inclus !== true) p.append(" ", el("span", { clasa: "tva", text: im.tva_inclus === false ? "+ TVA" : "TVA neprecizat" }));
    return p;
  }
  // Rând compact, folosit pe hartă și la „Puțin peste buget”.
  function rand(im) {
    return el("article", { clasa: "rand" },
      el("img", { src: radacina + im.poza, alt: im.are_poze ? im.titlu : "Fără fotografie", width: 600, height: 400, loading: "lazy" }),
      el("div", {}, pret(im), el("p", { clasa: "pret-mp", text: bani(im.pret_mp, im.moneda) + "/mp, " + numar(im.sup) + " " + im.sup_unitate }),
        el("h3", {}, el("a", { href: adresa(im), text: im.titlu })), el("p", { clasa: "card-zona", text: im.zona_text })));
  }
  var cerere;
  function date() {
    cerere = cerere || fetch(radacina + document.documentElement.dataset.imobile).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
    return cerere;
  }
  function eroareDate(loc) {
    loc.append(el("p", { clasa: "atentie", role: "alert", text: "Nu am putut încărca datele anunțurilor. Reîncarcă pagina." }));
  }
  // Pune punctele de mii când cititorul termină de scris.
  document.addEventListener("focusout", function (ev) {
    if (!ev.target.matches || !ev.target.matches("[data-mii]")) return;
    var v = citesteNumar(ev.target.value);
    if (v !== null) ev.target.value = numar(v);
  });

  var buton = document.querySelector(".buton-meniu"), meniu = document.getElementById("meniu");
  function inchide() { meniu.classList.remove("deschis"); buton.setAttribute("aria-expanded", "false"); }
  buton.addEventListener("click", function () {
    buton.setAttribute("aria-expanded", String(meniu.classList.toggle("deschis")));
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && meniu.classList.contains("deschis")) { inchide(); buton.focus(); }
  });
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest(".antet")) inchide();
  });

  window.Site = { radacina: radacina, numar: numar, bani: bani, cate: cate, citesteNumar: citesteNumar, el: el,
    adresa: adresa, pret: pret, rand: rand, date: date, eroareDate: eroareDate };
})();
