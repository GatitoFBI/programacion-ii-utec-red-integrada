const S = require("./sistema.js");
const assert = require("assert");

const matriz = [
  ["Bus", "Regular", false, 1.5], ["Metro", "Regular", false, 2.0], ["Tranvia", "Regular", false, 1.8],
  ["Bus", "Estudiante", false, 1.05], ["Metro", "Estudiante", false, 1.4], ["Tranvia", "Estudiante", false, 1.26],
  ["Bus", "Adulto mayor", false, 0.75], ["Metro", "Adulto mayor", false, 1.0], ["Tranvia", "Adulto mayor", false, 0.9],
  ["Bus", "Regular", true, 0.75], ["Metro", "Regular", true, 1.0], ["Tranvia", "Regular", true, 0.9],
  ["Bus", "Estudiante", true, 0.53], ["Metro", "Estudiante", true, 0.7], ["Tranvia", "Estudiante", true, 0.63],
  ["Bus", "Adulto mayor", true, 0.38], ["Metro", "Adulto mayor", true, 0.5], ["Tranvia", "Adulto mayor", true, 0.45],
];
matriz.forEach(([m, t, tr, esp]) => assert.strictEqual(S.calcularTarifa(m, t, tr), esp, `${m} ${t} ${tr}`));

const s = S.crearSistema();
S.cargarDatos(s);
const d1 = "2026-11-02";
const d2 = "2026-11-03";
const saldo = (c) => S.buscarTarjeta(s, c).saldo;
const casos = [
  [() => S.registrarViaje(s, "T01", "Bus", "E01", "E03", d1, "08:00"), "Aceptado", "T01", 8.5],
  [() => S.registrarViaje(s, "T02", "Metro", "E06", "E07", d1, "08:10"), "Aceptado", "T02", 3.6],
  [() => S.registrarViaje(s, "T03", "Metro", "E06", "E01", d1, "08:15"), "Saldo insuficiente", "T03", 0.5],
  [() => S.registrarViaje(s, "T02", "Bus", "E02", "E01", d1, "08:30"), "Aceptado", "T02", 2.55],
  [() => S.registrarViaje(s, "T01", "Tranvia", "E03", "E05", d1, "08:31"), "Aceptado", "T01", 6.7],
  [() => S.registrarViaje(s, "T02", "Metro", "E01", "E06", d1, "08:45"), "Aceptado", "T02", 1.85],
  [() => S.registrarViaje(s, "T01", "Bus", "E05", "E04", d1, "09:01"), "Aceptado", "T01", 5.95],
  [() => S.registrarViaje(s, "T01", "Tranvia", "E01", "E08", d1, "09:10"), "Ruta no válida para el medio", "T01", 5.95],
  [() => S.registrarViaje(s, "T04", "Bus", "E01", "E02", d1, "09:15"), "Tarjeta inactiva", "T04", 8],
  [() => S.registrarViaje(s, "T01", "Bus", "E03", "E03", d1, "09:20"), "Origen y destino iguales", "T01", 5.95],
  [() => S.registrarViaje(s, "T99", "Bus", "E01", "E02", d1, "09:25"), "Tarjeta no registrada", null, 0],
  [() => S.registrarViaje(s, "T05", "Bus", "E01", "E02", d1, "10:00"), "Aceptado", "T05", 0],
  [() => S.recargar(s, "T03", 5), "Recarga aceptada", "T03", 5.5],
  [() => S.registrarViaje(s, "T03", "Bus", "E01", "E02", d1, "23:50"), "Aceptado", "T03", 4.75],
  [() => S.registrarViaje(s, "T03", "Metro", "E02", "E01", d2, "00:10"), "Aceptado", "T03", 3.75],
  [() => S.registrarViaje(s, "T01", "Bus", "E01", "E09", d2, "09:00"), "Estación no existe", "T01", 5.95],
  [() => S.recargar(s, "T01", 0), "El monto debe ser mayor que cero", "T01", 5.95],
  [() => S.registrarViaje(s, "T03", "Bus", "E01", "E03", d2, "00:25"), "Aceptado", "T03", 3.37],
  [() => S.registrarViaje(s, "T03", "Tranvia", "E03", "E08", d2, "00:40"), "Aceptado", "T03", 2.92],
  [() => S.registrarViaje(s, "T03", "Tranvia", "E08", "E07", d2, "00:50"), "Aceptado", "T03", 2.02],
  [() => S.registrarViaje(s, "T01", "Bus", "E01", "E02", d2, "25:00"), "Fecha u hora no válida", "T01", 5.95],
  [() => S.cambiarEstado(s, "T04"), "Tarjeta activada", "T04", 8],
  [() => S.registrarViaje(s, "T04", "Bus", "E01", "E02", d2, "09:30"), "Aceptado", "T04", 6.5],
  [() => S.registrarUsuario(s, "U01", "Otro", "Regular", "T09", 5), "Ya existe un usuario con ese código", null, 0],
  [() => S.recargar(s, "T99", 5), "Tarjeta no registrada", null, 0],
];
casos.forEach(([op, msg, tarjeta, sal], i) => {
  const r = op();
  assert.strictEqual(r.mensaje, msg, `caso ${i + 1}`);
  if (tarjeta) assert.strictEqual(saldo(tarjeta), sal, `saldo caso ${i + 1}`);
});

const e = S.estadisticas(s);
assert.strictEqual(e.total, 13);
assert.deepStrictEqual(e.porMedio, { Bus: 7, Metro: 3, Tranvia: 3 });
assert.strictEqual(e.recaudacion, 13.23);
assert.strictEqual(e.top, "E01");
assert.strictEqual(e.topRegistros, 8);
assert.strictEqual(e.transbordos, 4);
console.log("OK: 18 tarifas, 25 casos y 5 estadísticas coinciden con el informe");
