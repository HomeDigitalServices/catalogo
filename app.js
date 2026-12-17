/* Catálogo Inversiones Home: pantalla, filtros, ficha y pedido. */
{
  const $ = id => document.getElementById(id);
  const P = window.Pedido;
  const POR_PAGINA = 24;
  const CLAVE = "ih_pedido_v1";
  const TIPOS = [
    ["", "Todos"], ["Perfumes", "Diseñador"], ["Árabes", "Árabes"], ["Niños", "Niños"],
    ["Estuches", "Estuches"], ["Splash y cremas", "Splash y cremas"],
    ["Victoria's Secret y Bath & Body Works", "Victoria's Secret y Bath & Body Works"], ["outlet", "Outlet"],
  ];
  const PLANES_TXT = { contado: "De contado", "4": "4 semanas", "8": "8 semanas", "12": "12 semanas" };

  let todos = [], porId = new Map(), filtrados = [], mostrados = 0;
  const f = { q: "", tipo: "", para: "", marca: "", orden: "dest", cuota: 0 };
  let pedido = { items: {}, plan: "4" };
  let fichaProd = null, fichaCant = 1;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const $$ = P.colones;

  /* ---------- Guardar pedido en el teléfono ---------- */
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(pedido)); } catch (e) { /* modo privado: sigue sin guardar */ }
  }
  function cargarGuardado() {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE) || "null");
      if (g && g.items && P.PLANES.includes(g.plan)) {
        for (const [id, c] of Object.entries(g.items)) if (porId.has(Number(id)) && c > 0) pedido.items[id] = Math.min(99, c | 0);
        pedido.plan = g.plan;
      }
    } catch (e) { /* sin memoria local */ }
  }

  /* ---------- Tarjetas ---------- */
  function foto(p, clase) {
    return `<img src="${esc(p.img)}" alt="${esc(p.n)}" loading="lazy" decoding="async" referrerpolicy="no-referrer"${clase ? ` class="${clase}"` : ""}>`;
  }
  function tarjeta(p) {
    return `<article class="card">
      <button type="button" class="ver" data-ver="${p.id}" aria-label="Ver ${esc(p.n)}">
        <div class="ph">${foto(p)}${p.o ? '<span class="tag">Outlet</span>' : ""}</div>
        <div class="b">
          <p class="marca">${esc(p.m)}</p>
          <h3>${esc(p.n)}</h3>
          <div class="precio"><small class="desde">Desde</small>${$$(p.q["12"])}<small> /semana</small></div>
          <div class="semana">o ${$$(p.p)} de contado</div>
        </div>
      </button>
      <div class="b" style="padding-top:0"><button type="button" class="agregar" data-agregar="${p.id}">Agregar</button></div>
    </article>`;
  }

  /* ---------- Filtros ---------- */
  // Entre productos del mismo perfume popular: primero el frasco solo (no estuche) y el nombre más corto.
  const porPopular = (a, b) => (a.c === "Estuches") - (b.c === "Estuches") || a.n.length - b.n.length || a._n.localeCompare(b._n);
  function aplicar() {
    const palabras = norm(f.q).split(/\s+/).filter(Boolean);
    filtrados = todos.filter(p =>
      (!f.tipo || (f.tipo === "outlet" ? p.o : p.c === f.tipo)) &&
      (!f.para || p.g === f.para) &&
      (!f.marca || p.m === f.marca) &&
      (!f.cuota || p.q["12"] <= f.cuota) &&
      palabras.every(w => p._b.includes(w)));
    const o = f.orden;
    filtrados.sort(
      o === "pmen" ? (a, b) => a.p - b.p :
      o === "pmay" ? (a, b) => b.p - a.p :
      o === "az" ? (a, b) => a._n.localeCompare(b._n) :
      (a, b) => (a.pop ?? 999) - (b.pop ?? 999) || porPopular(a, b));
    mostrados = 0;
    $("grid").innerHTML = "";
    $("conteo").textContent = filtrados.length === 1 ? "1 producto" : P.colones(filtrados.length).slice(1) + " productos";
    $("vacio").hidden = filtrados.length > 0;
    mas();
  }
  function mas() {
    const lote = filtrados.slice(mostrados, mostrados + POR_PAGINA);
    $("grid").insertAdjacentHTML("beforeend", lote.map(tarjeta).join(""));
    mostrados += lote.length;
    $("masBtn").hidden = mostrados >= filtrados.length;
    $("masBtn").textContent = `Ver más (${P.colones(filtrados.length - mostrados).slice(1)} restantes)`;
  }

  /* ---------- Ficha ---------- */
  function filasPlanes(p, cant) {
    const c = cant || 1;
    return ["4", "8", "12"].map(s => `<div class="plan semanal"><div><b>${s} pagos de ${$$(p.q[s] * c)}</b>${s === "12" ? ' <em class="facil">Cuota más baja</em>' : ""}</div><span>por semana</span></div>`).join("") +
      `<div class="plan contado"><div>De contado</div><b>${$$(p.p * c)}</b></div>`;
  }
  function abrirFicha(id) {
    fichaProd = porId.get(id); fichaCant = 1;
    if (!fichaProd) return;
    const img = $("fImg");
    img.hidden = false; img.referrerPolicy = "no-referrer"; img.src = fichaProd.img; img.alt = fichaProd.n;
    const sf = $("ficha").querySelector(".sinfoto"); if (sf) sf.remove();
    $("fMarcaT").textContent = fichaProd.m;
    $("fNombre").textContent = fichaProd.n;
    pintarFicha();
    abrir("ficha");
  }
  function pintarFicha() {
    $("fCant").textContent = fichaCant;
    $("fPlanes").innerHTML = filasPlanes(fichaProd, fichaCant);
  }

  /* ---------- Pedido ---------- */
  function itemsPedido() {
    return Object.entries(pedido.items).map(([id, cant]) => ({ prod: porId.get(Number(id)), cant })).filter(i => i.prod && i.cant > 0);
  }
  function agregar(id, cant) {
    const k = String(id);
    pedido.items[k] = Math.min(99, (pedido.items[k] || 0) + (cant || 1));
    guardar(); pintarCuenta(); avisar("Agregado a tu pedido");
  }
  function pintarCuenta() {
    const n = itemsPedido().reduce((s, i) => s + i.cant, 0);
    $("cuenta").hidden = n === 0; $("cuenta").textContent = n;
  }
  function pintarPedido() {
    const items = itemsPedido();
    $("pVacio").hidden = items.length > 0;
    $("pPago").hidden = items.length === 0;
    $("pItems").innerHTML = items.map(({ prod: p, cant }) => `<li class="item">
      ${foto(p)}
      <div>
        <div class="nm">${esc(p.n)}</div>
        <div class="pr">${pedido.plan === "contado" ? $$(p.p * cant) : `${pedido.plan} pagos de ${$$(p.q[pedido.plan] * cant)}`}</div>
        <div class="mm">
          <button type="button" data-menos="${p.id}" aria-label="Quitar uno">−</button><b>${cant}</b>
          <button type="button" data-mas="${p.id}" aria-label="Agregar uno">+</button>
          <button type="button" class="quitar" data-quitar="${p.id}">Quitar</button>
        </div>
      </div></li>`).join("");
    $("pPlanes").innerHTML = P.PLANES.map(pl => {
      const t = P.totales(items, pl);
      const der = pl === "contado" ? `<b>${$$(t.total)}</b>` : `<span><b>${$$(t.cuota)}</b> por semana</span>`;
      return `<button type="button" class="plan" role="radio" aria-checked="${pl === pedido.plan}" data-plan="${pl}"><div>${PLANES_TXT[pl]}</div>${der}</button>`;
    }).join("");
    $("pEnviar").disabled = items.length === 0;
    $("pEnviar").textContent = items.length ? "Pedir por WhatsApp" : "Agrega al menos un perfume";
  }

  /* ---------- Fotos de un pedido (link del WhatsApp) ---------- */
  function verFotos() {
    const lista = P.leerFotos(location.hash).map(x => ({ prod: porId.get(x.id), cant: x.cant })).filter(x => x.prod);
    if (!lista.length) return;
    $("vItems").innerHTML = lista.map(({ prod: p, cant }) => `<li class="item">
      <img src="${esc(p.img)}" alt="${esc(p.n)}" referrerpolicy="no-referrer" loading="lazy">
      <div><p class="marca">${esc(p.m)}</p><b>${esc(p.n)}</b><div>Cantidad: ${cant}</div></div></li>`).join("");
    abrir("verPed");
  }
  window.addEventListener("hashchange", () => { if (todos.length) verFotos(); });

  /* ---------- Capas ---------- */
  let ultimoFoco = null;
  function abrir(id) {
    ultimoFoco = document.activeElement;
    $(id).hidden = false; document.body.style.overflow = "hidden";
    $(id).querySelector(".cerrar").focus();
  }
  function cerrar(id) {
    $(id).hidden = true;
    if ($("ficha").hidden && $("pedido").hidden && $("verPed").hidden) document.body.style.overflow = "";
    if (id === "verPed" && /ver=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
    if (ultimoFoco) ultimoFoco.focus();
  }
  let tAviso;
  function avisar(txt) {
    const a = $("aviso"); a.textContent = txt; a.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(() => { a.hidden = true; }, 1800);
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-ver],[data-agregar],[data-menos],[data-mas],[data-quitar],[data-plan],[data-cerrar],[data-tipo]");
    if (e.target.classList.contains("capa")) return cerrar(e.target.id);
    if (!t) return;
    const d = t.dataset;
    if (d.ver) abrirFicha(Number(d.ver));
    else if (d.agregar) agregar(Number(d.agregar), 1);
    else if (d.mas) { pedido.items[d.mas] = Math.min(99, pedido.items[d.mas] + 1); guardar(); pintarPedido(); pintarCuenta(); }
    else if (d.menos) { pedido.items[d.menos] = Math.max(0, pedido.items[d.menos] - 1); if (!pedido.items[d.menos]) delete pedido.items[d.menos]; guardar(); pintarPedido(); pintarCuenta(); }
    else if (d.quitar) { delete pedido.items[d.quitar]; guardar(); pintarPedido(); pintarCuenta(); }
    else if (d.plan) { pedido.plan = d.plan; guardar(); pintarPedido(); }
    else if ("cerrar" in d) cerrar(t.closest(".capa").id);
    else if ("tipo" in d) {
      f.tipo = d.tipo;
      document.querySelectorAll("#tipos button").forEach(b => b.setAttribute("aria-pressed", String(b === t)));
      aplicar();
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!$("ficha").hidden) cerrar("ficha"); else if (!$("pedido").hidden) cerrar("pedido"); else if (!$("verPed").hidden) cerrar("verPed");
  });
  // Foto que no carga: recuadro con el nombre.
  document.addEventListener("error", e => {
    const img = e.target;
    if (img.tagName !== "IMG" || img.dataset.fallo) return;
    img.dataset.fallo = "1"; img.hidden = true;
    const d = document.createElement("div"); d.className = "sinfoto"; d.textContent = img.alt || "Foto no disponible";
    img.after(d);
  }, true);

  let tBuscar;
  $("q").addEventListener("input", e => {
    clearTimeout(tBuscar);
    tBuscar = setTimeout(() => {
      f.q = e.target.value; aplicar();
      if (f.q) $("secTodo").scrollIntoView({ block: "start" });
    }, 200);
  });
  $("fPara").addEventListener("change", e => { f.para = e.target.value; aplicar(); });
  $("fMarca").addEventListener("change", e => { f.marca = e.target.value; aplicar(); });
  $("fOrden").addEventListener("change", e => { f.orden = e.target.value; aplicar(); });
  $("fCuota").addEventListener("change", e => { f.cuota = Number(e.target.value) || 0; aplicar(); });
  $("navPrev").addEventListener("click", () => $("nav").scrollBy({ left: -$("nav").clientWidth * 0.9 }));
  $("navNext").addEventListener("click", () => $("nav").scrollBy({ left: $("nav").clientWidth * 0.9 }));
  $("verEstuches").addEventListener("click", () => {
    f.tipo = "Estuches";
    document.querySelectorAll("#tipos button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tipo === "Estuches")));
    aplicar();
    $("secTodo").scrollIntoView({ block: "start" });
  });
  $("dudas").href = P.enlaceWhatsApp("Hola Inversiones Home, tengo una pregunta sobre un perfume.");
  $("masBtn").addEventListener("click", mas);
  $("abrirPedido").addEventListener("click", () => { pintarPedido(); abrir("pedido"); });
  $("fMenos").addEventListener("click", () => { fichaCant = Math.max(1, fichaCant - 1); pintarFicha(); });
  $("fMas").addEventListener("click", () => { fichaCant = Math.min(99, fichaCant + 1); pintarFicha(); });
  $("fAgregar").addEventListener("click", () => { agregar(fichaProd.id, fichaCant); cerrar("ficha"); });
  $("popPrev").addEventListener("click", () => $("pop").scrollBy({ left: -$("pop").clientWidth * 0.9 }));
  $("popNext").addEventListener("click", () => $("pop").scrollBy({ left: $("pop").clientWidth * 0.9 }));

  document.querySelectorAll('input[name="entrega"]').forEach(r => r.addEventListener("change", () => { $("pError").hidden = true; }));
  $("pForm").addEventListener("submit", e => {
    e.preventDefault();
    const items = itemsPedido(), nombre = $("pNombre").value.trim();
    const err = $("pError");
    if (!items.length) { err.textContent = "Agrega al menos un perfume."; err.hidden = false; return; }
    if (!nombre) { err.textContent = "Escribe tu nombre para que sepamos quién hace el pedido."; err.hidden = false; $("pNombre").focus(); return; }
    const sel = document.querySelector('input[name="entrega"]:checked');
    if (!sel) { err.textContent = "Elige cómo quieres recibir tu pedido."; err.hidden = false; $("eaPunto").focus(); return; }
    err.hidden = true;
    try { localStorage.setItem("ih_cliente_v1", JSON.stringify({ nombre, zona: $("pZona").value.trim(), entrega: sel.value })); } catch (x) { /* sin memoria */ }
    window.location.href = P.enlaceWhatsApp(P.mensaje(items, pedido.plan, nombre, $("pZona").value, sel.value));
  });

  /* ---------- Inicio ---------- */
  const consulta = P.enlaceWhatsApp("Hola Inversiones Home, quiero información sobre un perfume.");
  $("pieWa").href = consulta; $("vacioWa").href = consulta;
  $("tipos").innerHTML = TIPOS.map(([v, t]) => `<button type="button" data-tipo="${esc(v)}" aria-pressed="${v === ""}">${esc(t)}</button>`).join("");
  try {
    const c = JSON.parse(localStorage.getItem("ih_cliente_v1") || "null");
    if (c) {
      $("pNombre").value = c.nombre || ""; $("pZona").value = c.zona || "";
      const r = c.entrega === "punto" ? $("eaPunto") : c.entrega === "envio" ? $("eaEnvio") : null;
      if (r) r.checked = true;
    }
  } catch (x) { /* sin memoria */ }

  fetch("productos.json")
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(datos => {
      todos = datos;
      for (const p of todos) { p._n = norm(p.n); p._b = norm(p.n + " " + p.m); porId.set(p.id, p); }
      const marcas = [...new Set(todos.map(p => p.m).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
      $("fMarca").insertAdjacentHTML("beforeend", marcas.map(m => `<option>${esc(m)}</option>`).join(""));
      const vistos = new Set();
      const pop = todos.filter(p => p.pop != null).sort((a, b) => a.pop - b.pop || porPopular(a, b))
        .filter(p => !vistos.has(p.pop) && vistos.add(p.pop)).slice(0, 30);
      $("pop").innerHTML = pop.map(tarjeta).join("");
      // Regalos de Navidad (temporal, diciembre 2026): estuches más buscados primero.
      const nav = todos.filter(p => p.c === "Estuches").sort((a, b) => (a.pop ?? 999) - (b.pop ?? 999) || porPopular(a, b)).slice(0, 20);
      $("nav").innerHTML = nav.map(tarjeta).join("");
      $("secNav").hidden = !nav.length;
      cargarGuardado(); pintarCuenta();
      $("estado").hidden = true; $("secPop").hidden = !pop.length; $("secTodo").hidden = false;
      aplicar();
      verFotos();
    })
    .catch(() => { $("estado").textContent = "No pudimos cargar el catálogo. Revisa tu conexión y recarga la página."; });
}
