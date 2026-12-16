// Harta de bază: plăcile, atribuirea, mesajul fără internet și derularea pe telefon.
(function () {
  "use strict";
  var S = window.Site;
  var ATRIBUIRE = 'Date hartă © <a href="https://www.openstreetmap.org/copyright" rel="noopener">contribuitorii OpenStreetMap</a>'
    + ' | <a href="https://www.openstreetmap.org/fixthemap" rel="noopener">Corectează harta</a>';

  function creeaza(div, config) {
    // Pe ecran tactil un singur deget derulează pagina; harta se mișcă și se mărește cu două.
    var tactil = window.matchMedia("(pointer: coarse)").matches;
    var linistit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var harta = L.map(div, { dragging: !tactil, scrollWheelZoom: false, zoomControl: false, maxZoom: config.zoom_maxim,
      zoomAnimation: !linistit, fadeAnimation: !linistit, markerZoomAnimation: !linistit });
    harta.attributionControl.setPrefix('<a href="https://leafletjs.com" rel="noopener">Leaflet</a>');
    L.control.zoom({ zoomInTitle: "Mărește harta", zoomOutTitle: "Micșorează harta" }).addTo(harta);
    // Rotița mărește harta numai după un clic pe ea; altfel derulează pagina.
    harta.on("click", function () { harta.scrollWheelZoom.enable(); });
    div.addEventListener("mouseleave", function () { harta.scrollWheelZoom.disable(); });
    harta.on("popupopen", function (ev) {
      var x = ev.popup.getElement().querySelector(".leaflet-popup-close-button");
      if (x) x.setAttribute("aria-label", "Închide");
    });

    var mesaj = S.el("p", { clasa: "harta-mesaj", role: "status", hidden: true,
      text: "Imaginea hărții nu s-a putut încărca. Verifică legătura la internet. Restul paginii funcționează." });
    div.append(mesaj);
    var incarcate = 0;
    L.tileLayer(config.placi, { maxZoom: config.zoom_maxim, attribution: ATRIBUIRE, referrerPolicy: "strict-origin-when-cross-origin" })
      .on("tileload", function () { incarcate += 1; mesaj.hidden = true; })
      .on("tileerror", function () { if (!incarcate) mesaj.hidden = false; })
      .addTo(harta);

    if (tactil) {
      var indiciu = S.el("p", { clasa: "harta-indiciu", "aria-hidden": "true", text: "Folosește două degete ca să miști harta" }), ceas;
      div.append(indiciu);
      div.addEventListener("touchmove", function (ev) {
        if (ev.touches.length !== 1 || ev.target.closest(".leaflet-popup")) return;
        indiciu.classList.add("vizibil");
        clearTimeout(ceas);
        ceas = setTimeout(function () { indiciu.classList.remove("vizibil"); }, 900);
      }, { passive: true });
    }
    return harta;
  }

  // Harta pornește abia când ajunge pe ecran, ca să nu ceară imagini degeaba.
  function candSeVede(div, functie) {
    if (!("IntersectionObserver" in window)) { functie(); return; }
    var o = new IntersectionObserver(function (intrari) {
      if (intrari.some(function (i) { return i.isIntersecting; })) { o.disconnect(); functie(); }
    }, { rootMargin: "100px" });
    o.observe(div);
  }

  function cerc(lat, lng, raza) {
    return L.circle([lat, lng], { radius: raza, className: "cerc-zona", interactive: false });
  }

  window.Harta = { creeaza: creeaza, candSeVede: candSeVede, cerc: cerc };
})();
