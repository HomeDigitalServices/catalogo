/* Lógica del pedido (sin pantalla): totales y mensaje de WhatsApp.
   La usan la página (app.js) y las pruebas (pruebas/test_pedido.js). */
(function (global) {
  const WHATSAPP = "50660969455";
  const PLANES = ["contado", "4", "8", "12"];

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
    return t.semanas + " pagos semanales de " + colones(t.cuota) + " (total " + colones(t.total) + ")";
  }

  const ENTREGAS = { punto: "Coordinar un punto de entrega", envio: "Envío a domicilio (costo aparte)" };

  function mensaje(items, plan, nombre, zona, entrega) {
    const t = totales(items, plan);
    const lineas = ["Hola Inversiones Home, quiero hacer este pedido:", ""];
    items.forEach((it, i) => {
      const precio = plan === "contado"
        ? colones(it.prod.p * it.cant)
        : plan + " pagos de " + colones(it.prod.q[plan] * it.cant);
      lineas.push((i + 1) + ". " + it.prod.n + " x" + it.cant + " - " + precio);
    });
    lineas.push("", "Forma de pago: " + textoPlan(t));
    lineas.push("", "Nombre: " + (nombre || "").trim());
    if (ENTREGAS[entrega]) lineas.push("Entrega: " + ENTREGAS[entrega]);
    if ((zona || "").trim()) lineas.push("Zona de entrega: " + zona.trim());
    return lineas.join("\n");
  }

  function enlaceWhatsApp(texto) {
    return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(texto);
  }

  const api = { WHATSAPP, PLANES, ENTREGAS, colones, totales, textoPlan, mensaje, enlaceWhatsApp };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.Pedido = api;
})(this);
