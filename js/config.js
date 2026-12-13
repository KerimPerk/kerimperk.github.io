// Einstellungen für den ganzen Funnel. Sobald die Konten stehen, nur hier eintragen.
// brevoForm: Adresse des Brevo-Formulars (Formular → Einbetten → "action"-Adresse). Leer = Vorschau, es wird nichts gespeichert.
window.FUNNEL = {
  brevoForm: "https://e53b6855.sibforms.com/serve/MUIFAMXxQtIXIT6slu74eMcIf27S2JzmQbyGbvvP1O4AC76ID98I8jCJ7q6-oRkZF0bY9XN-7N3Uz2vrjPkVG9bN4vnFL6Q47KzHEM2fN7DHZAhxTHkr9kEE7dHp-2axzcME_GU5J8yeZGrEcKwvl7atQsd3N02FOj9BDZPe1mAThz61j002Ys9TfSIIRJyy5_TsA_p3oHynVZTJ",
  brevoFormBuch: "",
  brevoFormNein: "https://e53b6855.sibforms.com/serve/MUIFAEJiCg5gQ5PjrvfWtwH-vGLY0BX6B4RchcPcCOg1jGD1hpH5mW_q4RSCtbZAJBLVQZrjLNB6Oz6zlRhxZzxN-OSQ0gDUuC4DOgT1Pcy1wavqafdo64UOM8PQ462Q4V8BKEahMkcp1gD_K5fLRHHiD76YwYzVtIZqsGcklshSFc9fxYHBPp2a4ArMaZUv-ELzMY2cHJS1gazj",
  // Bezahlprodukte (Gumroad). id = Produkt-ID (für Lizenzprüfung), url = Kauflink. Leer = noch nicht im Verkauf.
  shop: {
    nein21:   { id: "nj5uLBIaXKr8GRTQsndbcQ==", url: "https://kerimperk.gumroad.com/l/21-tage-nein", price: "19 €" },
    tagebuch: { id: "Hz2Wibwt5TMTzPNi7Erquw==", url: "https://kerimperk.gumroad.com/l/echt-tagebuch", price: "12 €" },
    reset:    { id: "", url: "", price: "29 €" },
    bundle:   { id: "", url: "", price: "39 €" }
  },
  instagram: "https://www.instagram.com/kerim.perk/",
  tiktok: ""
};
// Vorschau, solange die Seiten nicht auf kerimperk.github.io laufen (z. B. in der Claude-Vorschau): dann wird nichts an Brevo geschickt.
window.FUNNEL.preview = !window.FUNNEL.brevoForm || location.hostname !== "kerimperk.github.io";
window.FUNNEL.save = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
window.FUNNEL.load = function (k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
// Formular an Brevo schicken (normaler POST in ein unsichtbares Fenster, danach weiter zur Danke-Seite).
window.FUNNEL.send = function (action, fields, next) {
  if (!action || window.FUNNEL.preview) { location.href = next; return; }
  var f = document.createElement("form"), fr = document.createElement("iframe");
  fr.name = "brevo-sink"; fr.hidden = true; document.body.appendChild(fr);
  f.method = "POST"; f.action = action; f.target = "brevo-sink"; f.hidden = true;
  fields = Object.assign({ email_address_check: "", locale: "de", html_type: "simple" }, fields);
  Object.keys(fields).forEach(function (k) { var i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = fields[k]; f.appendChild(i); });
  document.body.appendChild(f); f.submit();
  setTimeout(function () { location.href = next; }, 900);
};
