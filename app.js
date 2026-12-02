(function () {
  const S = window.Sistema;
  const CLAVE = "red-integrada-v1";
  const COLORES = { Bus: "var(--bus)", Metro: "var(--metro)", Tranvia: "var(--tranvia)" };
  const NOMBRE_MEDIO = { Bus: "Bus", Metro: "Metro", Tranvia: "Tranvía" };

  let sis = cargar();
  let medioElegido = "Bus";
  const $ = (id) => document.getElementById(id);

  function cargar() {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE));
      if (guardado && Array.isArray(guardado.tarjetas)) return guardado;
    } catch (e) { }
    const nuevo = S.crearSistema();
    S.cargarDatos(nuevo);
    return nuevo;
  }

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(sis)); } catch (e) { }
  }

  function soles(n) {
    return "S/ " + n.toFixed(2);
  }

  function esc(t) {
    return String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function nombreEst(c) {
    return c + " " + S.ESTACIONES[c];
  }

  /* ---------- Reloj simulado ---------- */
  function pad(n) { return String(n).padStart(2, "0"); }
  function iniciarReloj() {
    const ahora = new Date();
    $("relojFecha").value = ahora.getFullYear() + "-" + pad(ahora.getMonth() + 1) + "-" + pad(ahora.getDate());
    $("relojHora").value = pad(ahora.getHours()) + ":" + pad(ahora.getMinutes());
    document.querySelectorAll(".avanzar button").forEach((b) => {
      b.addEventListener("click", () => avanzar(Number(b.dataset.min)));
    });
    $("relojFecha").addEventListener("change", pintarCotizacion);
    $("relojHora").addEventListener("change", pintarCotizacion);
  }
  function avanzar(min) {
    const d = new Date($("relojFecha").value + "T" + $("relojHora").value + ":00");
    d.setMinutes(d.getMinutes() + min);
    $("relojFecha").value = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    $("relojHora").value = pad(d.getHours()) + ":" + pad(d.getMinutes());
    pintarCotizacion();
  }
  const fecha = () => $("relojFecha").value;
  const hora = () => $("relojHora").value;

  /* ---------- Pestañas ---------- */
  function iniciarPestanas() {
    document.querySelectorAll(".pestanas button").forEach((b) => {
      b.addEventListener("click", () => {
        document.querySelectorAll(".pestanas button").forEach((x) => x.setAttribute("aria-selected", x === b));
        document.querySelectorAll(".vista").forEach((v) => v.classList.toggle("activa", v.id === "vista-" + b.dataset.vista));
        pintarTodo();
      });
    });
  }

  /* ---------- Selectores ---------- */
  function opcionesTarjetas(sel) {
    const actual = sel.value;
    sel.innerHTML = sis.tarjetas.map((t) => {
      const u = S.buscarUsuario(sis, t.usuario);
      return `<option value="${esc(t.codigo)}">${esc(t.codigo)} · ${esc(u.nombre)} (${esc(u.tipo)})</option>`;
    }).join("");
    if (sis.tarjetas.some((t) => t.codigo === actual)) sel.value = actual;
  }

  function pintarMedios() {
    $("vMedios").innerHTML = S.RUTAS.map((r) => `
      <button class="medio" role="radio" aria-checked="${r.medio === medioElegido}" data-medio="${r.medio}" style="--color:${COLORES[r.medio]}">
        <span class="nombre">${NOMBRE_MEDIO[r.medio]}</span>
        <span class="precio">Tarifa base ${soles(r.tarifa)}</span>
      </button>`).join("");
    $("vMedios").querySelectorAll(".medio").forEach((b) => {
      b.addEventListener("click", () => {
        medioElegido = b.dataset.medio;
        pintarMedios();
        pintarEstacionesMedio();
      });
    });
  }

  function pintarEstacionesMedio() {
    const ruta = S.buscarRuta(medioElegido);
    const o = $("vOrigen");
    const d = $("vDestino");
    const prevO = o.value;
    const prevD = d.value;
    const opts = ruta.estaciones.map((e) => `<option value="${e}">${nombreEst(e)}</option>`).join("");
    o.innerHTML = opts;
    d.innerHTML = opts;
    if (ruta.estaciones.includes(prevO)) o.value = prevO;
    if (ruta.estaciones.includes(prevD)) d.value = prevD;
    if (o.value === d.value) {
      d.value = ruta.estaciones.find((e) => e !== o.value);
    }
    pintarCotizacion();
  }

  /* ---------- Validador ---------- */
  function pintarCotizacion() {
    const t = $("vTarjeta").value;
    const tarjeta = S.buscarTarjeta(sis, t);
    if (!tarjeta) { $("vCotizacion").textContent = "Registra una tarjeta en la pestaña Operador."; return; }
    const u = S.buscarUsuario(sis, tarjeta.usuario);
    const c = S.cotizar(sis, t, medioElegido, $("vOrigen").value, fecha(), hora());
    const anterior = S.ultimoViaje(sis, t);
    let linea2 = "";
    if (c.transbordo) {
      linea2 = `<span class="etiqueta">Transbordo válido</span> viene de ${NOMBRE_MEDIO[anterior.medio]} en ${nombreEst(anterior.destino)} a las ${anterior.hora}`;
    } else if (anterior) {
      linea2 = `<span class="etiqueta gris">Sin transbordo</span> último viaje: ${NOMBRE_MEDIO[anterior.medio]} a ${nombreEst(anterior.destino)}, ${anterior.fecha} ${anterior.hora}`;
    } else {
      linea2 = `<span class="etiqueta gris">Sin transbordo</span> es su primer viaje`;
    }
    $("vCotizacion").innerHTML = `Pagaría <b>${soles(c.tarifa)}</b> · ${esc(u.tipo)} (${Math.round(S.TIPOS[u.tipo] * 100)} % de descuento) · saldo ${soles(tarjeta.saldo)}${tarjeta.activa ? "" : ` <span class="etiqueta roja">Tarjeta inactiva</span>`}<br>${linea2}`;
  }

  function pasar() {
    const t = $("vTarjeta").value;
    const antes = S.buscarTarjeta(sis, t);
    const u = antes ? S.buscarUsuario(sis, antes.usuario) : null;
    const origen = $("vOrigen").value;
    const destino = $("vDestino").value;
    const r = S.registrarViaje(sis, t, medioElegido, origen, destino, fecha(), hora());
    guardar();
    const p = $("vPantalla");
    if (r.ok) {
      const v = r.viaje;
      const ruta = S.buscarRuta(v.medio);
      const conUsuario = S.redondear(ruta.tarifa - ruta.tarifa * S.TIPOS[u.tipo]);
      p.innerHTML = `
        <div class="resultado ok">
          <div class="icono">✓</div>
          <p class="titulo">Buen viaje, ${esc(u.nombre)}</p>
          <p class="detalle">${NOMBRE_MEDIO[v.medio]} · ${nombreEst(v.origen)} → ${nombreEst(v.destino)}</p>
          <p class="monto">${soles(v.tarifa)}</p>
          <div class="desglose">
            <span>Tarifa base ${NOMBRE_MEDIO[v.medio]}</span><span>${soles(ruta.tarifa)}</span>
            <span>Descuento ${esc(u.tipo)} (${Math.round(S.TIPOS[u.tipo] * 100)} %)</span><span>− ${soles(S.redondear(ruta.tarifa - conUsuario))}</span>
            ${v.transbordo ? `<span>Transbordo (50 %)</span><span>− ${soles(S.redondear(conUsuario - v.tarifa))}</span>` : ""}
            <span><b>Total cobrado</b></span><span><b>${soles(v.tarifa)}</b></span>
          </div>
          <p class="saldo">Saldo restante: <b>${soles(S.buscarTarjeta(sis, t).saldo)}</b></p>
        </div>`;
    } else {
      let extra = "";
      if (r.mensaje === "Saldo insuficiente") extra = `Necesita ${soles(r.tarifa)} y tiene ${soles(antes.saldo)}. Recargue en la pestaña Mi tarjeta.`;
      if (r.mensaje === "Tarjeta inactiva") extra = "Acérquese a un módulo de atención para activarla.";
      p.innerHTML = `
        <div class="resultado no">
          <div class="icono">✕</div>
          <p class="titulo">Viaje rechazado</p>
          <p class="detalle">${esc(r.mensaje)}</p>
          ${extra ? `<p class="saldo">${extra}</p>` : ""}
          <p class="saldo">No se cobró nada.</p>
        </div>`;
    }
    pintarTodo();
  }

  function tablaViajes(lista, conTarjeta) {
    if (lista.length === 0) return `<p class="vacio">Todavía no hay viajes.</p>`;
    return `<div class="tabla-scroll"><table class="tabla">
      <thead><tr><th>Fecha</th><th>Hora</th>${conTarjeta ? "<th>Tarjeta</th>" : ""}<th>Medio</th><th>Recorrido</th><th>Transbordo</th><th class="num">Tarifa</th></tr></thead>
      <tbody>${lista.map((v) => `<tr>
        <td>${v.fecha}</td><td>${v.hora}</td>${conTarjeta ? `<td>${esc(v.tarjeta)}</td>` : ""}
        <td><span class="punto" style="background:${COLORES[v.medio]}"></span>${NOMBRE_MEDIO[v.medio]}</td>
        <td>${S.ESTACIONES[v.origen]} → ${S.ESTACIONES[v.destino]}</td>
        <td>${v.transbordo ? '<span class="etiqueta">Sí</span>' : "No"}</td>
        <td class="num">${soles(v.tarifa)}</td></tr>`).join("")}</tbody></table></div>`;
  }

  /* ---------- Mi tarjeta ---------- */
  function pintarTarjeta() {
    opcionesTarjetas($("tTarjeta"));
    const t = S.buscarTarjeta(sis, $("tTarjeta").value);
    if (!t) { $("tVisual").innerHTML = ""; $("tHistorial").innerHTML = ""; return; }
    const u = S.buscarUsuario(sis, t.usuario);
    $("tVisual").innerHTML = `
      <div class="tarjeta-visual ${t.activa ? "" : "inactiva"}">
        <div class="arriba"><span>Red Integrada</span><span>${t.activa ? "Activa" : "Inactiva"}</span></div>
        <div><small>Saldo disponible</small><div class="saldo">${soles(t.saldo)}</div></div>
        <div class="abajo"><div><strong>${esc(u.nombre)}</strong><small>${esc(u.tipo)} · ${Math.round(S.TIPOS[u.tipo] * 100)} % de descuento</small></div><span>${esc(t.codigo)}</span></div>
      </div>`;
    $("tEstado").textContent = t.activa ? "Desactivar tarjeta (pérdida o robo)" : "Activar tarjeta";
    $("tHistorial").innerHTML = tablaViajes(sis.historial.filter((v) => v.tarjeta === t.codigo).slice().reverse(), false);
  }

  function recargarTarjeta(monto) {
    const r = S.recargar(sis, $("tTarjeta").value, monto);
    guardar();
    $("tMensaje").textContent = r.ok ? `${r.mensaje}: ${soles(monto)}` : r.mensaje;
    $("tMensaje").className = "mensaje " + (r.ok ? "ok" : "no");
    $("tMonto").value = "";
    pintarTodo();
  }

  /* ---------- Red ---------- */
  function pintarMapa() {
    const P = { E01: [80, 90], E02: [270, 90], E03: [460, 90], E04: [650, 90], E05: [840, 90], E06: [80, 300], E07: [360, 300], E08: [650, 300] };
    const st = (c, d) => `stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"${d ? ` transform="translate(0,${d})"` : ""}`;
    const linea = (ests, color, d) => `<polyline points="${ests.map((e) => P[e].join(",")).join(" ")}" ${st(color, d)}/>`;
    let svg = `<svg viewBox="0 0 920 390" role="img" aria-label="Mapa de la red: bus, metro y tranvía">`;
    svg += linea(["E01", "E02", "E03", "E04", "E05"], "#d9730d", -6);
    svg += linea(["E06", "E07", "E02", "E01"], "#2e75b6", 6);
    svg += `<polyline points="${P.E08.join(",")} ${P.E07.join(",")} ${P.E03[0]},${P.E03[1] + 6} 560,200 760,200 ${P.E05[0]},${P.E05[1] + 6}" ${st("#1e8a5a", 0)}/>`;
    Object.keys(P).forEach((e) => {
      const [x, y] = P[e];
      const con = S.contarMedios(e) >= 2;
      svg += con
        ? `<circle cx="${x}" cy="${y}" r="17" fill="#fff" stroke="#0b1f3a" stroke-width="5"/><circle cx="${x}" cy="${y}" r="7" fill="#0b1f3a"/>`
        : `<circle cx="${x}" cy="${y}" r="12" fill="#fff" stroke="#0b1f3a" stroke-width="4"/>`;
      const arriba = y < 200;
      const medios = S.RUTAS.filter((r) => r.estaciones.includes(e)).map((r) => NOMBRE_MEDIO[r.medio]).join(" · ");
      svg += `<text x="${x}" y="${arriba ? y - 46 : y + 46}" text-anchor="middle" font-size="18" font-weight="700" fill="#0b1f3a">${S.ESTACIONES[e]}</text>`;
      svg += `<text x="${x}" y="${arriba ? y - 26 : y + 66}" text-anchor="middle" font-size="13" fill="#4a5568">${e} · ${medios}</text>`;
    });
    svg += `</svg>`;
    $("mapa").innerHTML = svg;

    $("redTarifas").innerHTML = S.RUTAS.map((r) => `
      <div class="panel">
        <h3><span class="punto" style="background:${COLORES[r.medio]}"></span>${NOMBRE_MEDIO[r.medio]} · ${soles(r.tarifa)}</h3>
        <p class="ayuda">${r.estaciones.map((e) => S.ESTACIONES[e]).join(" ↔ ")}</p>
        <table class="tabla"><tbody>
          ${Object.keys(S.TIPOS).map((tp) => `<tr><td>${tp}</td><td class="num">${soles(S.calcularTarifa(r.medio, tp, false))}</td><td class="num"><span class="etiqueta">${soles(S.calcularTarifa(r.medio, tp, true))}</span></td></tr>`).join("")}
        </tbody></table>
        <p class="ayuda" style="margin:10px 0 0">Columna verde: con transbordo.</p>
      </div>`).join("");
  }

  /* ---------- Operador ---------- */
  function barras(datos, max, colorDe, etiquetaDe) {
    return `<div class="barras">${Object.keys(datos).map((k) => `
      <div class="barra-fila"><span>${etiquetaDe(k)}</span>
        <div class="barra-pista"><div class="barra-relleno" style="width:${max ? (datos[k] / max) * 100 : 0}%;background:${colorDe(k)}"></div></div>
        <span class="num">${datos[k]}</span></div>`).join("")}</div>`;
  }

  function pintarOperador() {
    const e = S.estadisticas(sis);
    $("oKpis").innerHTML = `
      <div class="kpi"><span>Total de viajes</span><strong>${e.total}</strong></div>
      <div class="kpi"><span>Recaudación total</span><strong>${soles(e.recaudacion)}</strong></div>
      <div class="kpi"><span>Transbordos</span><strong>${e.transbordos}</strong></div>
      <div class="kpi"><span>Estación con más viajes</span><strong>${e.top === "Ninguna" ? "—" : S.ESTACIONES[e.top]}</strong><small>${e.top === "Ninguna" ? "sin viajes" : e.top + " · " + e.topRegistros + " registros"}</small></div>`;
    const maxM = Math.max(1, ...Object.values(e.porMedio));
    $("oMedios").innerHTML = barras(e.porMedio, maxM, (k) => COLORES[k], (k) => NOMBRE_MEDIO[k]);
    const maxE = Math.max(1, ...Object.values(e.porEstacion));
    $("oEstaciones").innerHTML = barras(e.porEstacion, maxE, (k) => (k === e.top && e.total ? "var(--marca)" : "#b4bfd1"), (k) => k + " " + S.ESTACIONES[k]);

    $("oUsuarios").innerHTML = `<div class="tabla-scroll"><table class="tabla">
      <thead><tr><th>Usuario</th><th>Tipo</th><th>Tarjeta</th><th class="num">Saldo</th><th>Estado</th></tr></thead>
      <tbody>${sis.tarjetas.map((t) => {
        const u = S.buscarUsuario(sis, t.usuario);
        return `<tr><td>${esc(u.codigo)} ${esc(u.nombre)}</td><td>${esc(u.tipo)}</td><td>${esc(t.codigo)}</td><td class="num">${soles(t.saldo)}</td>
          <td>${t.activa ? '<span class="etiqueta">Activa</span>' : '<span class="etiqueta roja">Inactiva</span>'}</td></tr>`;
      }).join("")}</tbody></table></div>`;
    $("oHistorial").innerHTML = tablaViajes(sis.historial.slice().reverse(), true);
  }

  function cargarCasosInforme() {
    sis = S.crearSistema();
    S.cargarDatos(sis);
    const d1 = "2026-11-02";
    const d2 = "2026-11-03";
    const pasos = [
      ["T01", "Bus", "E01", "E03", d1, "08:00"], ["T02", "Metro", "E06", "E07", d1, "08:10"], ["T03", "Metro", "E06", "E01", d1, "08:15"],
      ["T02", "Bus", "E02", "E01", d1, "08:30"], ["T01", "Tranvia", "E03", "E05", d1, "08:31"], ["T02", "Metro", "E01", "E06", d1, "08:45"],
      ["T01", "Bus", "E05", "E04", d1, "09:01"], ["T01", "Tranvia", "E01", "E08", d1, "09:10"], ["T04", "Bus", "E01", "E02", d1, "09:15"],
      ["T01", "Bus", "E03", "E03", d1, "09:20"], ["T99", "Bus", "E01", "E02", d1, "09:25"], ["T05", "Bus", "E01", "E02", d1, "10:00"],
      "recarga", ["T03", "Bus", "E01", "E02", d1, "23:50"], ["T03", "Metro", "E02", "E01", d2, "00:10"], ["T01", "Bus", "E01", "E09", d2, "09:00"],
      ["T03", "Bus", "E01", "E03", d2, "00:25"], ["T03", "Tranvia", "E03", "E08", d2, "00:40"], ["T03", "Tranvia", "E08", "E07", d2, "00:50"],
      ["T01", "Bus", "E01", "E02", d2, "25:00"], "activar", ["T04", "Bus", "E01", "E02", d2, "09:30"],
    ];
    pasos.forEach((p) => {
      if (p === "recarga") S.recargar(sis, "T03", 5);
      else if (p === "activar") S.cambiarEstado(sis, "T04");
      else S.registrarViaje(sis, ...p);
    });
    guardar();
  }

  /* ---------- Eventos ---------- */
  function pintarTodo() {
    opcionesTarjetas($("vTarjeta"));
    pintarCotizacion();
    $("vUltimos").innerHTML = tablaViajes(sis.historial.slice(-5).reverse(), true);
    pintarTarjeta();
    pintarOperador();
  }

  function iniciar() {
    iniciarReloj();
    iniciarPestanas();
    pintarMedios();
    opcionesTarjetas($("vTarjeta"));
    pintarEstacionesMedio();
    pintarMapa();

    $("vTarjeta").addEventListener("change", pintarCotizacion);
    $("vOrigen").addEventListener("change", pintarCotizacion);
    $("vDestino").addEventListener("change", pintarCotizacion);
    $("vPasar").addEventListener("click", pasar);

    $("tTarjeta").addEventListener("change", () => { $("tMensaje").textContent = ""; pintarTarjeta(); });
    $("tChips").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => recargarTarjeta(Number(b.dataset.monto))));
    $("tRecargar").addEventListener("click", () => recargarTarjeta(Number($("tMonto").value)));
    $("tEstado").addEventListener("click", () => {
      const r = S.cambiarEstado(sis, $("tTarjeta").value);
      guardar();
      $("tMensaje").textContent = r.mensaje;
      $("tMensaje").className = "mensaje ok";
      pintarTodo();
    });

    $("oForm").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const r = S.registrarUsuario(sis, f.get("codigo").trim().toUpperCase(), f.get("nombre").trim(), f.get("tipo"), f.get("tarjeta").trim().toUpperCase(), Number(f.get("saldo")));
      $("oMensaje").textContent = r.ok ? "Usuario y tarjeta registrados" : r.mensaje;
      $("oMensaje").className = "mensaje " + (r.ok ? "ok" : "no");
      if (r.ok) { ev.target.reset(); guardar(); }
      pintarTodo();
    });
    $("oDemo").addEventListener("click", () => {
      sis = S.crearSistema();
      S.cargarDatos(sis);
      guardar();
      $("vPantalla").innerHTML = `<div class="pantalla-vacia"><p>Acerque su tarjeta</p></div>`;
      pintarTodo();
    });
    $("oCasos").addEventListener("click", () => { cargarCasosInforme(); pintarTodo(); });

    pintarTodo();
  }

  iniciar();
})();
