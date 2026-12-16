// Căutarea de pe prima pagină duce la lista categoriei, cu filtrele în adresă.
(function () {
  "use strict";
  var S = window.Site, form = document.getElementById("cautare"), tip = document.getElementById("cautare-tip");
  var zone = Array.from(form.elements.zona.querySelectorAll("option[data-tipuri]"));
  function potriveste() {
    zone.forEach(function (o) {
      var are = o.dataset.tipuri.split(" ").indexOf(tip.value) >= 0;
      o.hidden = o.disabled = !are;
      if (!are && o.selected) form.elements.zona.value = "";
    });
  }
  tip.addEventListener("change", potriveste);
  potriveste();
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var p = new URLSearchParams(), suma = S.citesteNumar(form.elements.pret_max.value);
    if (form.elements.zona.value) p.set("zona", form.elements.zona.value);
    if (suma) p.set("pret_max", suma);
    location.href = tip.selectedOptions[0].dataset.folder + "/" + (p.toString() ? "?" + p : "");
  });
})();
