(function (raiz) {
  const ESTACIONES = {
    E01: "Norte", E02: "Central", E03: "Mercado", E04: "Hospital",
    E05: "Terminal", E06: "Sur", E07: "Universidad", E08: "Parque",
  };

  const RUTAS = [
    { medio: "Bus", tarifa: 1.5, estaciones: ["E01", "E02", "E03", "E04", "E05"] },
    { medio: "Metro", tarifa: 2.0, estaciones: ["E06", "E07", "E02", "E01"] },
    { medio: "Tranvia", tarifa: 1.8, estaciones: ["E08", "E07", "E03", "E05"] },
  ];

  const TIPOS = {
    "Regular": 0,
    "Estudiante": 0.3,
    "Adulto mayor": 0.5,
  };

  const DESCUENTO_TRANSBORDO = 0.5;
  const MINUTOS_TRANSBORDO = 30;

  function redondear(valor) {
    return Math.round(valor * 100) / 100;
  }

  function horaAMinutos(hora) {
    if (!/^\d{2}:\d{2}$/.test(hora)) return -1;
    const h = Number(hora.slice(0, 2));
    const m = Number(hora.slice(3, 5));
    if (h > 23 || m > 59) return -1;
    return h * 60 + m;
  }

  function fechaValida(fecha) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
    const mes = Number(fecha.slice(5, 7));
    const dia = Number(fecha.slice(8, 10));
    return mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31;
  }

  function buscarRuta(medio) {
    return RUTAS.find((r) => r.medio === medio) || null;
  }

  function contarMedios(estacion) {
    return RUTAS.filter((r) => r.estaciones.includes(estacion)).length;
  }

  function rutaValida(ruta, origen, destino) {
    return origen !== destino && ruta.estaciones.includes(origen) && ruta.estaciones.includes(destino);
  }

  function crearSistema() {
    return { usuarios: [], tarjetas: [], historial: [], recargas: [] };
  }

  function buscarTarjeta(s, codigo) {
    return s.tarjetas.find((t) => t.codigo === codigo) || null;
  }

  function buscarUsuario(s, codigo) {
    return s.usuarios.find((u) => u.codigo === codigo) || null;
  }

  function ultimoViaje(s, codigoTarjeta) {
    for (let i = s.historial.length - 1; i >= 0; i--) {
      if (s.historial[i].tarjeta === codigoTarjeta) return s.historial[i];
    }
    return null;
  }

  function registrarUsuario(s, codigo, nombre, tipo, codigoTarjeta, saldo) {
    if (buscarUsuario(s, codigo)) return { ok: false, mensaje: "Ya existe un usuario con ese código" };
    if (buscarTarjeta(s, codigoTarjeta)) return { ok: false, mensaje: "Ya existe una tarjeta con ese código" };
    if (!(tipo in TIPOS)) return { ok: false, mensaje: "Tipo de usuario no válido" };
    if (!(saldo >= 0)) return { ok: false, mensaje: "Saldo inicial no válido" };
    if (!codigo || !nombre || !codigoTarjeta) return { ok: false, mensaje: "Completa todos los datos" };
    s.usuarios.push({ codigo, nombre, tipo });
    s.tarjetas.push({ codigo: codigoTarjeta, usuario: codigo, saldo: redondear(saldo), activa: true });
    return { ok: true, mensaje: "Registrado" };
  }

  function recargar(s, codigoTarjeta, monto) {
    const t = buscarTarjeta(s, codigoTarjeta);
    if (!t) return { ok: false, mensaje: "Tarjeta no registrada" };
    if (!(monto > 0)) return { ok: false, mensaje: "El monto debe ser mayor que cero" };
    t.saldo = redondear(t.saldo + monto);
    s.recargas.push({ tarjeta: codigoTarjeta, monto: redondear(monto) });
    return { ok: true, mensaje: "Recarga aceptada" };
  }

  function cambiarEstado(s, codigoTarjeta) {
    const t = buscarTarjeta(s, codigoTarjeta);
    if (!t) return { ok: false, mensaje: "Tarjeta no registrada" };
    t.activa = !t.activa;
    return { ok: true, mensaje: t.activa ? "Tarjeta activada" : "Tarjeta desactivada" };
  }

  function esTransbordo(s, codigoTarjeta, medio, origen, fecha, hora) {
    const anterior = ultimoViaje(s, codigoTarjeta);
    if (!anterior) return false;
    if (anterior.fecha !== fecha) return false;
    const minutos = horaAMinutos(hora) - horaAMinutos(anterior.hora);
    if (minutos < 0 || minutos > MINUTOS_TRANSBORDO) return false;
    if (anterior.medio === medio) return false;
    if (anterior.destino !== origen) return false;
    if (contarMedios(origen) < 2) return false;
    return true;
  }

  function calcularTarifa(medio, tipo, transbordo) {
    const ruta = buscarRuta(medio);
    if (!ruta) return 0;
    let tarifa = redondear(ruta.tarifa - ruta.tarifa * TIPOS[tipo]);
    if (transbordo) tarifa = redondear(tarifa - tarifa * DESCUENTO_TRANSBORDO);
    return tarifa;
  }

  function cotizar(s, codigoTarjeta, medio, origen, fecha, hora) {
    const t = buscarTarjeta(s, codigoTarjeta);
    if (!t) return null;
    const u = buscarUsuario(s, t.usuario);
    const transbordo = esTransbordo(s, codigoTarjeta, medio, origen, fecha, hora);
    return { transbordo, tarifa: calcularTarifa(medio, u.tipo, transbordo), base: buscarRuta(medio) ? buscarRuta(medio).tarifa : 0 };
  }

  function registrarViaje(s, codigoTarjeta, medio, origen, destino, fecha, hora) {
    const t = buscarTarjeta(s, codigoTarjeta);
    if (!t) return { ok: false, mensaje: "Tarjeta no registrada" };
    if (!t.activa) return { ok: false, mensaje: "Tarjeta inactiva" };
    const ruta = buscarRuta(medio);
    if (!ruta) return { ok: false, mensaje: "Medio no válido" };
    if (!(origen in ESTACIONES) || !(destino in ESTACIONES)) return { ok: false, mensaje: "Estación no existe" };
    if (origen === destino) return { ok: false, mensaje: "Origen y destino iguales" };
    if (!rutaValida(ruta, origen, destino)) return { ok: false, mensaje: "Ruta no válida para el medio" };
    if (!fechaValida(fecha) || horaAMinutos(hora) === -1) return { ok: false, mensaje: "Fecha u hora no válida" };

    const u = buscarUsuario(s, t.usuario);
    const transbordo = esTransbordo(s, codigoTarjeta, medio, origen, fecha, hora);
    const tarifa = calcularTarifa(medio, u.tipo, transbordo);
    if (tarifa > t.saldo) return { ok: false, mensaje: "Saldo insuficiente", tarifa };

    t.saldo = redondear(t.saldo - tarifa);
    const viaje = { usuario: u.codigo, tarjeta: codigoTarjeta, origen, destino, medio, fecha, hora, tarifa, transbordo };
    s.historial.push(viaje);
    return { ok: true, mensaje: "Aceptado", viaje };
  }

  function estadisticas(s) {
    const porMedio = {};
    RUTAS.forEach((r) => { porMedio[r.medio] = 0; });
    const porEstacion = {};
    Object.keys(ESTACIONES).forEach((e) => { porEstacion[e] = 0; });
    let recaudacion = 0;
    let transbordos = 0;
    s.historial.forEach((v) => {
      porMedio[v.medio]++;
      porEstacion[v.origen]++;
      porEstacion[v.destino]++;
      recaudacion += v.tarifa;
      if (v.transbordo) transbordos++;
    });
    let top = "Ninguna";
    let mayor = 0;
    Object.keys(porEstacion).forEach((e) => {
      if (porEstacion[e] > mayor) { mayor = porEstacion[e]; top = e; }
    });
    return { total: s.historial.length, porMedio, recaudacion: redondear(recaudacion), porEstacion, top, topRegistros: mayor, transbordos };
  }

  function cargarDatos(s) {
    registrarUsuario(s, "U01", "Liana", "Regular", "T01", 10);
    registrarUsuario(s, "U02", "Mateo", "Estudiante", "T02", 5);
    registrarUsuario(s, "U03", "Rosa", "Adulto mayor", "T03", 0.5);
    registrarUsuario(s, "U04", "Lucía", "Regular", "T04", 8);
    registrarUsuario(s, "U05", "Diego", "Estudiante", "T05", 1.05);
    cambiarEstado(s, "T04");
  }

  const API = {
    ESTACIONES, RUTAS, TIPOS, MINUTOS_TRANSBORDO, DESCUENTO_TRANSBORDO,
    redondear, horaAMinutos, fechaValida, contarMedios, rutaValida, buscarRuta,
    crearSistema, buscarTarjeta, buscarUsuario, ultimoViaje,
    registrarUsuario, recargar, cambiarEstado, esTransbordo, calcularTarifa, cotizar,
    registrarViaje, estadisticas, cargarDatos,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = API;
  else raiz.Sistema = API;
})(this);
