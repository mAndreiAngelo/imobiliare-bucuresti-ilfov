// Logica filtrelor, fără legătură cu pagina, ca să poată fi testată cu Node.
(function (radacina, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else radacina.Filtrare = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  function simplu(text) {
    return String(text === null || text === undefined ? "" : text).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }
  function citeste(imobil, camp) {
    return camp.split(".").reduce(function (o, c) { return o === null || o === undefined ? undefined : o[c]; }, imobil);
  }
  // O informație care lipsește din anunț nu trece de filtru: nu știm dacă se potrivește.
  function trece(imobil, criteriu) {
    if (criteriu.op === "text") {
      var fan = simplu([imobil.titlu, imobil.zona_text, imobil.zona_nume, imobil.id].join(" "));
      return simplu(criteriu.valoare).split(/\s+/).filter(Boolean).every(function (c) { return fan.indexOf(c) >= 0; });
    }
    var v = citeste(imobil, criteriu.camp), dorit = criteriu.valoare;
    if (v === null || v === undefined) return false;
    switch (criteriu.op) {
      case "min": return v >= dorit;
      case "max": return v <= dorit;
      case "una": return dorit.indexOf(String(v)) >= 0;
      case "toate": return dorit.every(function (x) { return v.indexOf(x) >= 0; });
      case "da": return v === true;
      case "nu": return v === false;
      default: throw new Error("Operație necunoscută: " + criteriu.op);
    }
  }
  function filtreaza(imobile, criterii) {
    return imobile.filter(function (im) {
      return im.status === "activ" && criterii.every(function (c) { return trece(im, c); });
    });
  }
  function sorteaza(imobile, ordine) {
    var cheie = { pret: "pret_eur", "-pret": "pret_eur", mp: "pret_mp_eur", "-mp": "pret_mp_eur" }[ordine];
    var semn = ordine && ordine.charAt(0) === "-" ? -1 : 1;
    return imobile.slice().sort(function (a, b) {
      if (cheie) {
        // Prețurile în lei fără conversie rămân la sfârșit, în orice ordine.
        if ((a[cheie] === null) !== (b[cheie] === null)) return a[cheie] === null ? 1 : -1;
        if (a[cheie] !== b[cheie]) return semn * (a[cheie] - b[cheie]);
      }
      return b.aparut.localeCompare(a.aparut) || a.id.localeCompare(b.id);
    });
  }
  return { filtreaza: filtreaza, sorteaza: sorteaza, trece: trece, simplu: simplu };
});
