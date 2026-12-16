// Pagina „Găsește după buget”: formularul și afișarea rezultatelor.
(function () {
  "use strict";
  var S = window.Site, B = window.BugetLogica, el = S.el;
  var form = document.getElementById("buget"), suma = document.getElementById("suma"), cursor = document.getElementById("cursor");
  var limite = document.getElementById("limite"), eroare = document.getElementById("eroare-suma");
  var rezultate = document.getElementById("rezultate"), casetaZone = document.getElementById("zone");
  var date;
  var CAUZE = { zona: "zona aleasă", suprafata: "suprafața minimă", camere: "numărul de camere", buget: "bugetul" };

  function tip() { return form.elements.tip.value; }
  function pasPentru(maxim) { return maxim > 1000000 ? 10000 : maxim > 300000 ? 1000 : 500; }

  function puneTipul(zoneAlese) {
    var l = B.limite(date.imobile, tip()), zone = {};
    document.getElementById("camp-camere").hidden = tip() !== "apartament";
    cursor.disabled = !l;
    limite.textContent = l ? "Pe site: între " + S.bani(l.min) + " și " + S.bani(l.max) + "." : "Momentan nu avem anunțuri de acest tip.";
    if (l) {
      var pas = pasPentru(l.max);
      cursor.min = Math.floor(l.min / pas) * pas;
      cursor.max = Math.ceil(l.max / pas) * pas;
      cursor.step = pas;
      sincronizeazaCursorul();
    }
    date.imobile.forEach(function (im) { if (im.cat === tip()) zone[im.zona_cod] = im.zona_nume; });
    function rang(c) { return (c === "bucuresti" ? "0" : c.indexOf("sector-") === 0 ? "1" : "2") + c; }
    casetaZone.replaceChildren.apply(casetaZone, Object.keys(zone).sort(function (a, b) { return rang(a) < rang(b) ? -1 : 1; }).map(function (cod) {
      return el("label", { clasa: "bifa" },
        el("input", { type: "checkbox", name: "zona", value: cod, checked: zoneAlese.indexOf(cod) >= 0 }), el("span", { text: zone[cod] }));
    }));
  }
  function sincronizeazaCursorul() {
    var v = S.citesteNumar(suma.value), jos = Number(cursor.min), sus = Number(cursor.max);
    cursor.value = v === null ? (jos + sus) / 2 : v;
    cursor.setAttribute("aria-valuetext", S.bani(Number(cursor.value)));
    cursor.style.setProperty("--plin", (cursor.value - jos) / (sus - jos || 1) * 100 + "%");
  }
  function criterii() {
    return { tip: tip(), buget: S.citesteNumar(suma.value), suprafata: S.citesteNumar(form.elements.suprafata.value),
      zone: Array.from(casetaZone.querySelectorAll("input:checked")).map(function (c) { return c.value; }),
      camere: Number(form.elements.camere.value) || null, scop: form.elements.scop.value || null };
  }

  function card(r) {
    var im = r.imobil;
    return el("article", { clasa: "recomandare" },
      el("img", { src: S.radacina + im.poza, alt: im.are_poze ? im.titlu : "Fără fotografie", width: 600, height: 400, loading: "lazy" }),
      el("div", { clasa: "recomandare-corp" }, S.pret(im),
        el("p", { clasa: "pret-mp", text: S.bani(im.pret_mp, im.moneda) + "/mp" }),
        el("h3", {}, el("a", { href: S.adresa(im), text: im.titlu })), el("p", { clasa: "card-zona", text: im.zona_text }),
        el("ul", { clasa: "fapte" }, ...im.fapte.map(function (f) { return el("li", { text: f }); })),
        el("p", { clasa: r.suspect ? "motiv motiv-atentie" : "motiv", text: r.propozitii.join(" ") })));
  }

  function butonSugestie(text, schimbare) {
    var b = el("button", { type: "button", clasa: "buton buton-doi", text: text });
    b.addEventListener("click", function () { schimbare(); arata(true); });
    return el("li", {}, b);
  }
  function sugestie(s) {
    var c = form.elements;
    if (s.tip === "zona") {
      return butonSugestie("Adaugă " + s.nume + " (" + S.cate(s.numar, "anunț", "anunțuri") + ")", function () {
        casetaZone.querySelectorAll("input").forEach(function (x) { if (x.value === s.cod) x.checked = true; });
      });
    }
    if (s.tip === "suprafata") {
      return butonSugestie("Coboară suprafața la " + S.numar(s.valoare) + " mp", function () { c.suprafata.value = S.numar(s.valoare); });
    }
    if (s.tip === "camere") return butonSugestie("Orice număr de camere", function () { c.camere.value = ""; });
    if (s.tip === "buget") {
      return butonSugestie("Mărește bugetul la " + S.bani(s.valoare), function () { suma.value = S.numar(s.valoare); sincronizeazaCursorul(); });
    }
    return butonSugestie("Scoate zona, suprafața și camerele", function () {
      casetaZone.querySelectorAll("input").forEach(function (x) { x.checked = false; });
      c.suprafata.value = c.camere.value = "";
    });
  }
  function faraRezultate(b, c) {
    var nume = date.etichete.cat[c.tip], text;
    if (b.minim_tip === null) text = "Momentan nu avem " + nume.mai_multe + " pe site.";
    else if (!b.filtre.length) text = "Nu ajunge să schimbi un singur filtru, pentru că împreună exclud toate anunțurile.";
    else if (b.filtre.length === 1) text = "Un singur filtru oprește căutarea: " + CAUZE[b.filtre[0]] + ".";
    else text = "Ajunge să schimbi unul dintre filtre: " + b.filtre.map(function (f) { return CAUZE[f]; }).join(" sau ") + ".";
    var caseta = el("div", { clasa: "stare-goala" }, el("h2", { text: "Nu avem anunțuri pentru căutarea ta" }), el("p", { text: text }));
    if (b.buget_minim !== null) {
      caseta.append(el("p", { text: "Pentru ce ai ales, prețurile încep de la " + S.bani(b.buget_minim) + "." }));
    } else if (b.minim_tip !== null) {
      caseta.append(el("p", { text: "Pe site, prețurile pentru " + nume.mai_multe + " încep de la " + S.bani(b.minim_tip) + "." }));
    }
    if (b.sugestii.length) caseta.append(el("ul", { clasa: "sugestii" }, ...b.sugestii.map(sugestie)));
    return caseta;
  }

  // Linkul se construiește numai la cerere, iar ce este după „#” nu ajunge la server.
  function butonCopiaza(c) {
    var p = new URLSearchParams({ tip: c.tip, buget: c.buget });
    if (c.zone.length) p.set("zona", c.zone.join(","));
    ["suprafata", "camere", "scop"].forEach(function (k) { if (c[k]) p.set(k, c[k]); });
    var link = location.href.split("#")[0] + "#" + p.toString().replace(/%2C/g, ",");
    var b = el("button", { type: "button", clasa: "buton-text", text: "Copiază linkul căutării" });
    b.addEventListener("click", function () {
      var copiere = navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject(new Error("fără clipboard"));
      copiere.then(function () { b.textContent = "Link copiat"; }, function () {
        b.replaceWith(el("input", { type: "text", readonly: true, value: link, "aria-label": "Linkul căutării" }));
      });
    });
    return b;
  }

  function arata(muta) {
    var c = criterii();
    eroare.hidden = !!c.buget;
    suma.setAttribute("aria-invalid", String(!c.buget));
    if (!c.buget) {
      eroare.textContent = "Scrie bugetul maxim, în euro, de exemplu 120.000.";
      suma.focus();
      return;
    }
    var r = B.recomanda(date.imobile, c, { data: date.data, etichete: date.etichete }), n = r.recomandari.length;
    rezultate.replaceChildren();
    if (n) {
      rezultate.append(
        el("div", { clasa: "bara" }, el("h2", { text: n === 1 ? "O recomandare" : S.cate(n, "recomandare", "recomandări") }), butonCopiaza(c)),
        el("p", { clasa: "discret" }, r.potrivite > n ? "Alese din " + S.cate(r.potrivite, "anunț potrivit", "anunțuri potrivite") + ". " : "",
          el("a", { href: "#cum-alegem", text: "Cum alegem" })));
      r.recomandari.forEach(function (x) { rezultate.append(card(x)); });
    } else rezultate.append(faraRezultate(r.blocaj, c));
    if (r.peste.length) {
      rezultate.append(el("h2", { text: "Puțin peste buget" }));
      r.peste.forEach(function (x) { rezultate.append(card(x)); });
    }
    if (r.recomandari.concat(r.peste).some(function (x) { return x.comparatie; })) {
      rezultate.append(el("p", { clasa: "mic", text: "Comparat cu mediana anunțurilor similare de pe site. Valoare orientativă." }));
    }
    rezultate.append(el("div", { clasa: "obligatoriu" },
      el("p", { text: "Recomandările sunt orientative și nu înlocuiesc o evaluare sau consultanță financiară." }),
      el("p", { text: "Bugetul nu include taxele notariale, comisionul, TVA-ul neinclus și eventualele renovări." })));
    if (muta) { rezultate.focus({ preventScroll: true }); rezultate.scrollIntoView({ block: "start" }); }
  }

  S.date().then(function (d) {
    date = d;
    var p = new URLSearchParams(location.hash.indexOf("=") > 0 ? location.hash.slice(1) : ""), c = form.elements;
    if (d.etichete.cat[p.get("tip")]) c.tip.value = p.get("tip");
    var b = S.citesteNumar(p.get("buget")), s = S.citesteNumar(p.get("suprafata"));
    if (b) suma.value = S.numar(b);
    if (s) c.suprafata.value = S.numar(s);
    ["camere", "scop"].forEach(function (k) {
      if (p.get(k)) c[k].value = p.get(k);
      if (c[k].selectedIndex < 0) c[k].value = "";
    });
    puneTipul((p.get("zona") || "").split(","));
    if (b) arata(false);
    form.addEventListener("change", function (ev) {
      if (ev.target.name !== "tip") return;
      suma.value = "";
      puneTipul([]);
      rezultate.replaceChildren(el("div", { clasa: "stare-goala" }, el("h2", { text: "Recomandările apar aici" }),
        el("p", { text: "Alege bugetul pentru tipul nou, apoi apasă „Arată recomandările”." })));
    });
    cursor.addEventListener("input", function () {
      suma.value = S.numar(Number(cursor.value));
      eroare.hidden = true;
      sincronizeazaCursorul();
    });
    suma.addEventListener("input", sincronizeazaCursorul);
    form.addEventListener("submit", function (ev) { ev.preventDefault(); arata(true); });
  }).catch(function (e) { console.error(e); S.eroareDate(rezultate); });
})();
