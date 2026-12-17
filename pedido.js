/* Lógica del pedido (sin pantalla): totales y mensaje de WhatsApp.
   La usan la página (app.js) y las pruebas (pruebas/test_pedido.js). */
(function (global) {
  const WHATSAPP = "50660969455";
  const PLANES = ["4", "8", "12", "contado"];

  function colones(n) {
    return "₡" + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  // items: [{prod, cant}] ; plan: "contado" | "4" | "8" | "12"
  function totales(items, plan) {
    let contado = 0, cuota = 0;
    for (const it of items) {
      contado += it.prod.p * it.cant;
      if (plan !== "contado") cuota += it.prod.q[plan] * it.cant;
    }
    if (plan === "contado") return { plan, contado, total: contado };
    const semanas = Number(plan);
    return { plan, contado, semanas, cuota, total: cuota * semanas };
  }

  function textoPlan(t) {
    if (t.plan === "contado") return "De contado: " + colones(t.total);
    return t.semanas + " pagos semanales de " + colones(t.cuota);
  }

  const ENTREGAS = { punto: "Coordinar un punto de entrega", envio: "Envío a domicilio (costo aparte)" };

  const SITIO = "https://perfumes.homedigital.vip/";

  // Link para ver las fotos del pedido: #ver=ID-cantidad.ID-cantidad
  function enlaceFotos(items) {
    return SITIO + "#ver=" + items.map(it => it.prod.id + "-" + it.cant).join(".");
  }
  function leerFotos(hash) {
    const m = /(?:^|#|&)ver=([\d.\-]+)/.exec(hash || "");
    if (!m) return [];
    return m[1].split(".").map(x => x.split("-").map(Number))
      .filter(([id, c]) => id > 0 && c > 0).map(([id, c]) => ({ id, cant: Math.min(99, c) }));
  }

  function mensaje(items, plan, nombre, zona, entrega) {
    const t = totales(items, plan);
    const L = ["¡Hola, Inversiones Home! 👋", "Quiero hacer este pedido:", "", "🛍️ *Mi pedido*"];
    items.forEach(it => {
      const precio = plan === "contado"
        ? colones(it.prod.p * it.cant)
        : plan + " pagos de " + colones(it.prod.q[plan] * it.cant);
      L.push("• *" + it.prod.n.trim() + "*", "   x" + it.cant + " · " + precio);
    });
    L.push("", "💳 *Forma de pago*", textoPlan(t));
    const z = (zona || "").trim();
    if (ENTREGAS[entrega] || z) {
      L.push("", "🚚 *Entrega*");
      if (ENTREGAS[entrega]) L.push(ENTREGAS[entrega]);
      if (z) L.push(z);
    }
    L.push("", "👤 *Nombre*", (nombre || "").trim());
    L.push("", "📸 *Ver fotos del pedido*", enlaceFotos(items));
    return L.join("\n");
  }

  function enlaceWhatsApp(texto) {
    return "https://api.whatsapp.com/send?phone=" + WHATSAPP + "&text=" + encodeURIComponent(texto);
  }

  const api = { WHATSAPP, PLANES, ENTREGAS, SITIO, enlaceFotos, leerFotos, colones, totales, textoPlan, mensaje, enlaceWhatsApp };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.Pedido = api;
})(this);
