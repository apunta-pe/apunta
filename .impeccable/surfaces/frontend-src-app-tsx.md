---
version: 1
slug: "frontend-src-app-tsx"
primary_target: "frontend/src/App.tsx"
related_targets: []
---

# Surface: aplicación web Apunta (todas las pantallas)

Mode: operate. Audiencia: dueños de bodega poco expertos, en el celular del mostrador y en la computadora; clientes del barrio; administrador del sistema. Tarea: apuntar fiados, ver crédito disponible, cobrar listados con mora. Restricciones: ayuda en cada campo; montos 2 decimales, tasas 7; cuerpo ≥16 px en celular; lenguaje del barrio.

## Direction contract

THESIS: Cada cálculo del fiado se emite como una boleta numerada del talonario de la tienda, con su total en grande; rechaza el panel SaaS gris con tarjetas de indicadores iguales.

OWN-WORLD: Barra de navegación violeta carbón (#2f2a6b) como papel carbón; fondo claro neutro; boletas blancas con serie roja (N.º 001-000123), separadores punteados, borde perforado abajo y total en cifra monoespaciada grande. El rojo de numeración (#c8102e) es el único acento: acción principal y estado vencido. Estados estampados como sello girado: VENCIDO en rojo, PAGADO en carbón. Archivo para texto, JetBrains Mono solo para cifras y series.

STORY: El comerciante entiende de un vistazo quién debe, cuánto y desde cuándo; cree en el número porque lo ve desglosado como en su talonario; apunta una compra o cobra un listado.

FIRST VIEWPORT: Panel de la tienda: barra carbón a la izquierda (arriba en celular); saludo y fecha; botón rojo "Apuntar compra" arriba a la derecha; franja resumen de lo por cobrar; grilla de boletas por cobrar, vencidas primero, cada una con su botón Cobrar.

FORM: Talonario de boletas, candidato 7 de 7 de la lista propia; seed:c4aea2d0325d0c2f.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
