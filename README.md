# Red Integrada · Sistema Integrado de Gestión de Transporte Público

Proyecto final de **Programación II (CS6003)** · UTEC · 2026-II · Lab 18

- Prototipo web: https://red-integrada-lab18.vercel.app
- Presentación: https://red-integrada-lab18.vercel.app/presentacion

## Integrantes
Trabajo en grupo de seis integrantes. Repositorio publicado por Ricapa Pérez Roca Fabricio Raúl.

Profesor: Jorge Buzzio

## Prototipo web
Muestra cómo se vería en la vida real el sistema. Usa las mismas reglas que el programa en C++:
tarifas, descuentos, transbordo de 30 minutos, saldo nunca negativo y las cinco estadísticas.

### Pantallas
- **Validador**: el torniquete de una estación. Se elige tarjeta, medio, origen y destino, y se pasa la tarjeta.
- **Tarjeta**: saldo, recarga, activar o desactivar e historial de la tarjeta.
- **Red**: mapa de las 8 estaciones y tarifas por tipo de usuario.
- **Operador**: estadísticas, registro de usuarios e historial completo. El botón
  «Cargar los 25 casos del informe» reproduce los casos de prueba (13 viajes, S/ 13.23, 4 transbordos, E01 Norte).

El reloj de la barra superior es simulado: con +5, +15 y +31 min se prueban los transbordos.

## Archivos
- `sistema.js`: reglas del sistema (equivalente a CSistema, CTarjeta, CRuta y CUsuario).
- `app.js`, `index.html`, `styles.css`: interfaz del prototipo.
- `pruebas.test.js`: `node pruebas.test.js` comprueba las 18 tarifas, los 25 casos y las estadísticas.
- `presentacion.html`: presentación de la entrega final (un solo archivo, funciona sin internet).
  Teclas: ← → para avanzar, **F** pantalla completa, **P** notas del presentador.

## Desplegar
```
npx vercel --prod
```
