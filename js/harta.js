// Harta generală: puncte cu prețul, grupate când sunt apropiate, și lista de lângă hartă.
(function () {
  "use strict";
  var S = window.Site, div = document.getElementById("harta"), lista = document.getElementById("lista-harta");
  var numar = document.getElementById("numar"), gol = document.getElementById("fara-rezultate");

  function pretScurt(im) {
    if (im.pret < 1000000) return S.bani(im.pret, im.moneda);
    return S.numar(im.pret / 1000000) + " mil. " + (im.moneda === "RON" ? "lei" : "€");
  }
  function fereastra(im) {
    var continut = S.rand(im);
    if (im.raza_m) continut.lastChild.append(S.el("p", { clasa: "mic", text: "Locație aproximativă" }));
    return continut;
  }
  function punct(im, harta) {
    var m = L.marker([im.lat, im.lng], { title: im.titlu + ", " + S.bani(im.pret, im.moneda), riseOnHover: true,
      icon: L.divIcon({ className: "punct", iconSize: [0, 0], html: S.el("span", { text: pretScurt(im) }) }) });
    var zona = im.raza_m ? window.Harta.cerc(im.lat, im.lng, im.raza_m) : null;
    m.bindPopup(function () { return fereastra(im); }, { minWidth: 240, maxWidth: 260 });
    m.on("popupopen", function () { if (zona) zona.addTo(harta); });
    m.on("popupclose", function () { if (zona) zona.remove(); });
    return m;
  }
  function iconGrup(c) {
    return L.divIcon({ className: "grup", iconSize: [44, 44],
      html: S.el("span", { text: c.getChildCount() }, S.el("span", { clasa: "ascuns", text: " imobile apropiate, deschide grupul" })) });
  }

  S.date().then(function (date) {
    var harta = window.Harta.creeaza(div, date.harta);
    harta.setView(date.harta.centru, date.harta.zoom);
    var grup = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 56, iconCreateFunction: iconGrup }).addTo(harta);
    var puncte = new Map();
    date.imobile.forEach(function (im) { if (im.lat !== null && im.lng !== null) puncte.set(im.id, punct(im, harta)); });

    function element(im) {
      var li = S.el("li", {}, S.rand(im)), p = puncte.get(im.id);
      if (p) {
        var b = S.el("button", { type: "button", clasa: "buton-text", text: "Arată pe hartă", "aria-label": "Arată pe hartă: " + im.titlu });
        b.addEventListener("click", function () {
          div.scrollIntoView({ block: "nearest" });
          grup.zoomToShowLayer(p, function () { p.openPopup(); });
        });
        li.firstChild.lastChild.append(b);
      }
      return li;
    }
    function aplica(stare) {
      var gasite = window.Filtrare.sorteaza(window.Filtrare.filtreaza(date.imobile, stare.criterii));
      var peHarta = gasite.map(function (im) { return puncte.get(im.id); }).filter(Boolean);
      harta.closePopup();
      grup.clearLayers();
      grup.addLayers(peHarta);
      if (peHarta.length) {
        harta.fitBounds(L.latLngBounds(peHarta.map(function (p) { return p.getLatLng(); })), { padding: [40, 40], maxZoom: 13, animate: false });
      }
      numar.textContent = S.cate(gasite.length, "imobil", "imobile")
        + (peHarta.length < gasite.length ? ", din care " + peHarta.length + " cu poziție pe hartă" : " pe hartă");
      gol.hidden = gasite.length > 0;
      lista.replaceChildren.apply(lista, gasite.map(element));
    }
    window.Formular.leaga(document.getElementById("filtre"), aplica);
  }).catch(function (e) { console.error(e); S.eroareDate(div.parentNode); });
})();
