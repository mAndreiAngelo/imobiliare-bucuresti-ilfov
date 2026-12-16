// Galeria și harta de pe pagina unui imobil.
(function () {
  "use strict";
  var S = window.Site;
  var div = document.querySelector(".harta-imobil");
  if (div && window.Harta) {
    window.Harta.candSeVede(div, function () {
      S.date().then(function (date) {
        var lat = Number(div.dataset.lat), lng = Number(div.dataset.lng), raza = Number(div.dataset.raza) || 0;
        var harta = window.Harta.creeaza(div, date.harta);
        harta.fitBounds(L.latLng(lat, lng).toBounds((raza || 300) * 3));
        if (raza) window.Harta.cerc(lat, lng, raza).addTo(harta);
        else L.marker([lat, lng], { keyboard: false, icon: L.divIcon({ className: "punct-exact", iconSize: [22, 22] }) }).addTo(harta);
      }).catch(function () { S.eroareDate(div); });
    });
  }

  var galerie = document.querySelector("[data-galerie]");
  if (!galerie) return;
  var mare = galerie.querySelector(".galerie-mare"), imagine = mare.querySelector("img");
  var numar = galerie.querySelector(".galerie-numar");
  var legaturi = Array.from(galerie.querySelectorAll(".miniaturi a"));
  var poze = legaturi.length
    ? legaturi.map(function (a) { return { adresa: a.getAttribute("href"), alt: a.querySelector("img").alt }; })
    : [{ adresa: mare.getAttribute("href"), alt: imagine.alt }];
  var curenta = 0, fereastra;

  function arata(i) {
    curenta = (i + poze.length) % poze.length;
    [imagine, fereastra && fereastra.querySelector("img")].forEach(function (img) {
      if (img) { img.src = poze[curenta].adresa; img.alt = poze[curenta].alt; }
    });
    mare.href = poze[curenta].adresa;
    numar.textContent = (curenta + 1) + " din " + poze.length;
    legaturi.forEach(function (a, k) {
      if (k === curenta) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  legaturi.forEach(function (a, i) {
    a.addEventListener("click", function (ev) { ev.preventDefault(); arata(i); });
  });
  galerie.addEventListener("click", function (ev) {
    if (ev.target.closest(".galerie-inapoi")) arata(curenta - 1);
    if (ev.target.closest(".galerie-inainte")) arata(curenta + 1);
  });
  mare.addEventListener("click", function (ev) {
    ev.preventDefault();
    if (!fereastra) {
      var inchide = S.el("button", { type: "button", clasa: "buton buton-alb", text: "Închide" });
      fereastra = S.el("dialog", { clasa: "poza-mare", "aria-label": "Fotografie mărită" }, S.el("img", {}), inchide);
      inchide.addEventListener("click", function () { fereastra.close(); });
      fereastra.addEventListener("click", function (e) { if (e.target === fereastra) fereastra.close(); });
      document.body.append(fereastra);
    }
    arata(curenta);
    fereastra.showModal();
  });
  document.addEventListener("keydown", function (ev) {
    if (!(fereastra && fereastra.open) && !ev.target.closest("[data-galerie]")) return;
    if (ev.key === "ArrowLeft") arata(curenta - 1);
    if (ev.key === "ArrowRight") arata(curenta + 1);
  });
  arata(0);
})();
