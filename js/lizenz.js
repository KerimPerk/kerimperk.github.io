// Freischaltung bezahlter Produkte über Gumroad-Lizenzschlüssel.
// Gumroad erlaubt die Prüfung direkt aus dem Browser (api.gumroad.com/v2/licenses/verify).
// IDs stehen in js/config.js unter FUNNEL.shop. Ist eine ID leer, läuft das Produkt im Vorschaumodus.
(function () {
  const F = window.FUNNEL || {};
  const shop = F.shop || {};
  async function verify(productId, key) {
    const body = new URLSearchParams({ product_id: productId, license_key: key, increment_uses_count: "false" });
    const r = await fetch("https://api.gumroad.com/v2/licenses/verify", { method: "POST", body });
    const j = await r.json().catch(() => ({}));
    if (!j.success) return false;
    const p = j.purchase || {};
    return !(p.refunded || p.chargebacked || p.disputed);
  }
  window.LIZENZ = {
    // name: "nein21" | "tagebuch" | "reset"
    isUnlocked(name) { try { return localStorage.getItem("lz-" + name) === "1"; } catch (e) { return false; } },
    isPreview(name) { return !(shop[name] && shop[name].id); },
    buyUrl(name) { return (shop[name] && shop[name].url) || "shop.html"; },
    async unlock(name, key) {
      key = (key || "").trim();
      if (!key) return { ok: false, msg: "Bitte gib deinen Schlüssel ein." };
      const ids = [shop[name] && shop[name].id, shop.bundle && shop.bundle.id].filter(Boolean);
      if (!ids.length) return { ok: false, msg: "Der Shop ist noch nicht freigeschaltet." };
      try {
        for (const id of ids) if (await verify(id, key)) { try { localStorage.setItem("lz-" + name, "1"); } catch (e) {} return { ok: true }; }
        return { ok: false, msg: "Dieser Schlüssel passt nicht. Du findest ihn in deiner Kaufbestätigung von Gumroad." };
      } catch (e) { return { ok: false, msg: "Keine Verbindung. Versuch es gleich nochmal." }; }
    }
  };
})();
