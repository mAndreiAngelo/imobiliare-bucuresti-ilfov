// Recomandările după buget, după regulile din docs/pagina-buget.md.
// Fără legătură cu pagina, ca să poată fi testate cu Node. Nu trimite și nu salvează nimic.
(function (radacina, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else radacina.BugetLogica = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var MINIM_GRUP = 8, MAXIM = 6, MAXIM_PESTE = 2, TOLERANTA = 1.05, PRAG_MIC = -35, ZILE = 60, BONUS = 10, KM_VECIN = 20;
  var PONDERI = { pret: 40, suprafata: 25, complet: 20, noutate: 15 };
  // „Anunț complet”: procentul completat din aceste câmpuri, la care se adaugă pozele.
  var PRINCIPALE = {
    apartament: ["zona", "are_descriere", "tva_inclus", "d.camere", "d.compartimentare", "d.etaj", "d.etaje_total",
      "d.an_constructie", "d.tip_cladire", "d.stare", "d.bai", "d.incalzire", "d.lift", "d.parcare"],
    teren: ["zona", "are_descriere", "tva_inclus", "d.destinatie", "d.deschidere_m", "d.acces", "d.utilitati",
      "d.certificat_urbanism", "d.cadastru_intabulare", "d.constructii_existente"],
    "spatiu-comercial": ["zona", "are_descriere", "tva_inclus", "d.amplasare", "d.inaltime_m", "d.grupuri_sanitare",
      "d.putere_electrica_kw", "d.an_constructie", "d.stare", "d.inchiriat_in_prezent", "d.parcare_locuri"],
    hala: ["zona", "are_descriere", "tva_inclus", "d.suprafata_teren_mp", "d.inaltime_libera_m", "d.structura",
      "d.rampe", "d.porti_acces", "d.acces_tir", "d.putere_electrica_kw", "d.gaz", "d.an_constructie"]
  };
  var GATA_DE_MUTAT = ["nou", "renovat", "locuibil"];

  function exista(v) { return v !== null && v !== undefined; }
  function rotund(v) { return Math.floor(v + 0.5); }
  function intre(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function minim(v) { return v.reduce(function (a, b) { return Math.min(a, b); }, Infinity); }
  function maxim(v) { return v.reduce(function (a, b) { return Math.max(a, b); }, -Infinity); }
  function mediana(valori) {
    var v = valori.slice().sort(function (a, b) { return a - b; }), m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }
  function active(imobile, tip) {
    return imobile.filter(function (im) { return im.status === "activ" && im.cat === tip && exista(im.pret_eur); });
  }
  function preturi(lista) { return lista.map(function (im) { return im.pret_eur; }); }
  function limite(imobile, tip) {
    var p = preturi(active(imobile, tip));
    return p.length ? { min: minim(p), max: maxim(p) } : null;
  }

  // Grupul: aceeași categorie, subcategorie și zonă; sub 8 se trece la sector sau localitate, apoi la
  // categorie. La terenuri încadrarea nu se amestecă niciodată. Aceeași regulă ca în genereaza.py.
  function comparatie(im, imobile, etichete) {
    if (!exista(im.pret_mp_eur)) return null;
    var similare = active(imobile, im.cat).filter(function (a) { return a.baza === im.baza && exista(a.pret_mp_eur); });
    var sub = similare.filter(function (a) { return a.sub === im.sub; });
    var regiune = sub.filter(function (a) { return a.zona_cod === im.zona_cod; });
    var teren = im.cat === "teren";
    var nivel = [
      { grup: im.zona ? regiune.filter(function (a) { return a.zona === im.zona; }) : [], sub: true, loc: im.zona },
      { grup: regiune, sub: true, loc: im.zona_nume.replace("Sector ", "Sectorul ") },
      { grup: teren ? sub : similare, sub: teren, loc: "București și Ilfov" }
    ].find(function (n) { return n.grup.length >= MINIM_GRUP; });
    if (!nivel) return null;
    var m = mediana(nivel.grup.map(function (a) { return a.pret_mp_eur; }));
    var dif = (im.pret_mp_eur - m) / m * 100, procent = rotund(Math.abs(dif));
    var nume = nivel.sub ? etichete.genitiv[im.sub] : etichete.cat[im.cat].genitiv;
    var fata = procent === 0 ? "La nivelul medianei" : "Cu " + procent + "% " + (dif < 0 ? "sub" : "peste") + " mediana";
    return { dif: dif, numar: nivel.grup.length, mic: dif < PRAG_MIC, 
      // Un preț fără TVA pare mai mic decât este față de restul grupului.
      text: fata + " " + nume + " din " + nivel.loc + (im.tva_inclus === false && dif < 0 ? ", dar prețul nu include TVA" : "") };
  }

  function punctePret(dif) { return dif < PRAG_MIC ? 0 : intre(50 - dif * 2.5, 0, 100); }
  function puncteSuprafata(im, ramase) {
    if (ramase.length < 2) return 100;
    return ramase.filter(function (a) { return a.sup < im.sup; }).length / (ramase.length - 1) * 100;
  }
  function puncteComplet(im) {
    var campuri = PRINCIPALE[im.cat], pline = campuri.filter(function (c) {
      var v = c.indexOf("d.") === 0 ? im.d[c.slice(2)] : im[c];
      return c === "are_descriere" ? v === true : exista(v);
    }).length;
    return (pline + (im.are_poze ? 1 : 0)) / (campuri.length + 1) * 100;
  }
  function zile(im, data) { return Math.round((Date.parse(data) - Date.parse(im.aparut)) / 86400000); }
  function puncteNoutate(im, data) { return intre(100 - zile(im, data) / ZILE * 100, 0, 100); }
  function bonus(im, scop) {
    var da = (scop === "investitie" && im.d.chirie_lunara_eur > 0)
      || (scop === "locuit" && im.cat === "apartament" && GATA_DE_MUTAT.indexOf(im.d.stare) >= 0)
      || (scop === "afacere" && im.pretabil.length > 0);
    return da ? BONUS : 0;
  }
  // Fără comparație de preț, celelalte ponderi se împart proporțional la 100.
  function punctaj(im, ramase, comp, scop, data) {
    var puncte = { suprafata: puncteSuprafata(im, ramase), complet: puncteComplet(im), noutate: puncteNoutate(im, data) };
    if (comp) puncte.pret = punctePret(comp.dif);
    var total = 0, ponderi = 0;
    Object.keys(puncte).forEach(function (k) { total += puncte[k] * PONDERI[k]; ponderi += PONDERI[k]; });
    return Math.min(100, total / ponderi + bonus(im, scop));
  }

  function bani(v) { return String(rotund(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "\u00a0€"; }
  function propozitii(im, comp, ramase, buget, data) {
    var prima, ramas = buget - im.pret_eur, vechime = zile(im, data);
    var ceaMaiMare = ramase.length > 1 && ramase.every(function (a) { return a === im || a.sup < im.sup; });
    if (comp && comp.mic) prima = "Preț neobișnuit de mic, verifică anunțul.";
    else if (comp) prima = comp.text + ".";
    else if (ceaMaiMare) prima = "Cea mai mare suprafață dintre anunțurile potrivite.";
    else if (vechime <= 7) {
      prima = vechime < 1 ? "Anunț adăugat la ultima actualizare."
        : "Anunț nou, adăugat cu " + (vechime === 1 ? "o zi" : vechime + " zile") + " înainte de ultima actualizare.";
    } else prima = "Încă nu avem destule anunțuri similare pentru o comparație de preț.";
    return [prima, ramas > 0 ? "Îți rămân " + bani(ramas) + " din buget."
      : ramas === 0 ? "Folosește tot bugetul." : "Depășește bugetul cu " + bani(-ramas) + "."];
  }

  function potrivite(lista, c, fara) {
    return lista.filter(function (im) {
      return (fara === "zona" || !c.zone.length || c.zone.indexOf(im.zona_cod) >= 0)
        && (fara === "suprafata" || !c.suprafata || im.sup >= c.suprafata)
        && (fara === "camere" || !c.camere || (c.camere >= 4 ? im.d.camere >= 4 : im.d.camere === c.camere))
        && (fara === "buget" || im.pret_eur <= c.buget);
    });
  }

  // Zonele vecine se află din pozițiile publice ale anunțurilor, fără o hartă scrisă de mână.
  function centru(imobile, cod) {
    var p = imobile.filter(function (im) {
      return im.status === "activ" && im.zona_cod === cod && exista(im.lat) && exista(im.lng);
    });
    function medie(k) { return p.reduce(function (s, im) { return s + im[k]; }, 0) / p.length; }
    return p.length ? { lat: medie("lat"), lng: medie("lng") } : null;
  }
  function km(a, b) {
    var dy = (a.lat - b.lat) * 111.32, dx = (a.lng - b.lng) * 111.32 * Math.cos(a.lat * Math.PI / 180);
    return Math.sqrt(dx * dx + dy * dy);
  }
  function zoneVecine(imobile, lista, c) {
    var alese = c.zone.map(function (z) { return centru(imobile, z); }).filter(Boolean), gasite = {};
    potrivite(lista, c, "zona").forEach(function (im) {
      var z = gasite[im.zona_cod] = gasite[im.zona_cod] || { tip: "zona", cod: im.zona_cod, nume: im.zona_nume, numar: 0 };
      z.numar += 1;
    });
    return Object.keys(gasite).map(function (cod) {
      var aici = centru(imobile, cod);
      gasite[cod].km = aici ? minim(alese.map(function (a) { return km(a, aici); })) : Infinity;
      return gasite[cod];
    }).filter(function (z) { return z.km <= KM_VECIN; }).sort(function (a, b) { return a.km - b.km; }).slice(0, 3);
  }

  // Ce oprește căutarea și ce se poate schimba, în ordinea din document. Nimic nu se schimbă singur.
  function blocaj(imobile, lista, c) {
    var puse = { zona: c.zone.length > 0, suprafata: !!c.suprafata, camere: !!c.camere, buget: true };
    var filtre = Object.keys(puse).filter(function (f) { return puse[f] && potrivite(lista, c, f).length; });
    var sugestii = puse.zona ? zoneVecine(imobile, lista, c) : [];
    if (filtre.indexOf("suprafata") >= 0) {
      sugestii.push({ tip: "suprafata", valoare: Math.floor(maxim(potrivite(lista, c, "suprafata").map(function (im) { return im.sup; }))) });
    }
    if (filtre.indexOf("camere") >= 0) sugestii.push({ tip: "camere" });
    var fara_buget = preturi(potrivite(lista, c, "buget")), buget_minim = fara_buget.length ? Math.ceil(minim(fara_buget)) : null;
    if (buget_minim !== null) sugestii.push({ tip: "buget", valoare: buget_minim });
    if (!sugestii.length && lista.length) sugestii.push({ tip: "toate" });
    return { filtre: filtre, sugestii: sugestii, buget_minim: buget_minim, minim_tip: lista.length ? minim(preturi(lista)) : null };
  }

  // criterii: {tip, buget, zone, suprafata, camere, scop}; optiuni: {data, etichete}
  function recomanda(imobile, criterii, optiuni) {
    var c = { tip: criterii.tip, buget: criterii.buget, zone: criterii.zone || [], suprafata: criterii.suprafata || null,
      camere: criterii.tip === "apartament" && criterii.camere || null, scop: criterii.scop || null };
    var lista = active(imobile, c.tip), ramase = potrivite(lista, c);
    function pregateste(im, grup) {
      var comp = comparatie(im, imobile, optiuni.etichete);
      return { imobil: im, comparatie: comp, suspect: !!(comp && comp.mic), ramas: c.buget - im.pret_eur,
        punctaj: punctaj(im, grup, comp, c.scop, optiuni.data), propozitii: propozitii(im, comp, grup, c.buget, optiuni.data) };
    }
    function ordine(a, b) {
      if (Math.abs(b.punctaj - a.punctaj) > 1e-9) return b.punctaj - a.punctaj;
      return b.imobil.aparut.localeCompare(a.imobil.aparut) || a.imobil.id.localeCompare(b.imobil.id);
    }
    var rezultate = ramase.map(function (im) { return pregateste(im, ramase); }).sort(ordine);
    // Un preț suspect de mic nu poate deschide lista dacă există altă variantă.
    var bun = rezultate.findIndex(function (r) { return !r.suspect; });
    if (bun > 0) rezultate.unshift(rezultate.splice(bun, 1)[0]);
    var peste = potrivite(lista, c, "buget").filter(function (im) {
      return im.pret_eur > c.buget && im.pret_eur <= c.buget * TOLERANTA + 1e-6;
    });
    return {
      potrivite: ramase.length, recomandari: rezultate.slice(0, MAXIM),
      peste: peste.map(function (im) { return pregateste(im, peste); })
        .sort(function (a, b) { return a.imobil.pret_eur - b.imobil.pret_eur || ordine(a, b); }).slice(0, MAXIM_PESTE),
      blocaj: ramase.length ? null : blocaj(imobile, lista, c)
    };
  }

  return { recomanda: recomanda, comparatie: comparatie, limite: limite, punctaj: punctaj, punctePret: punctePret,
    puncteSuprafata: puncteSuprafata, puncteComplet: puncteComplet, puncteNoutate: puncteNoutate };
});
