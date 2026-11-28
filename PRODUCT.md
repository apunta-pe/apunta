# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Administrador de tienda (usuario principal):** dueño o encargado de un pequeño negocio de barrio en el Perú (bodega, panadería, carnicería, pollería, peluquería, spa, etc.) que fía a sus vecinos. Usa la app **tanto en el celular, en el mostrador mientras atiende, como en una computadora** para revisar y administrar cuentas. Suele ser **poco experto con la tecnología**, a veces mayor, y hoy lleva un cuaderno de fiados.
- **Cliente (vecino):** consulta su saldo, compras, cuotas y listados de pago. También poco experto.
- **Administrador del sistema:** da de alta y de baja las tiendas de la plataforma.
- **Evaluadores:** el profesor del curso SI642 (UPC) revisa la app en la exposición final; los cálculos deben poder verificarse contra el informe.

## Product Purpose

Reemplazar el cuaderno de fiados por una cuenta corriente digital con reglas financieras exactas: límite de crédito por cliente, compras a fin de mes con interés por días, compras en cuotas por método francés con periodo de gracia total, mora por atraso y listados de pago generados en cada fecha de corte. Éxito: el comerciante registra un fiado y cobra sin calcular nada a mano, y el cliente entiende cuánto debe y cuándo.

## Positioning

Cálculo financiero riguroso (base 360, tasas nominales o efectivas, método francés, mora no capitalizada, prelación mora → interés → capital) presentado en el lenguaje del barrio: "fiado", "cuenta", "lo que debe pagar el 26". Multi-tienda y genérica para cualquier giro.

## Operating Context

- Ciclo mensual por cliente: día y hora de corte, día de pago.
- Flujos frecuentes en el mostrador: registrar una compra, ver cuánto le queda de crédito a un cliente, cobrar un listado.
- Flujos de escritorio: alta de clientes y productos, revisión de listados, pagos y bitácora.
- Moneda de la tienda: soles (S/) o dólares (US$). Fechas y horas en hora de Lima.

## Capabilities and Constraints

- Stack: React + Vite + TypeScript con CSS propio (frontend); Express + Drizzle + PostgreSQL (backend). API documentada en `docs/api.md`.
- Pantallas: login; panel; tiendas; productos; clientes y cuenta del cliente; nueva compra con simulación; detalle de compra y cronograma; listados de pago y cobro; pagos; bitácora; mi cuenta (cliente); ayuda.
- Requisito del curso: ayuda o indicación de uso en **cada campo** de los formularios.
- Montos con 2 decimales y tasas con 7 decimales visibles.

## Brand Commitments

- Nombre: **Apunta**. Lema: "El cuaderno de fiados de tu negocio, con intereses calculados al día".
- Identidad visual libre (el usuario descartó atarla a la presentación del Hito 1 o a la paleta azul inicial).
- Idioma: español del Perú, trato de "usted" en la interfaz.

## Evidence on Hand

- Casos de prueba del informe del Hito 1 (`docs/pruebas.md`) y datos de demostración (`npm run db:sembrar`).
- No hay testimonios, clientes reales, logos ni fotos de productos: no inventarlos.

## Product Principles

1. Claridad antes que densidad: una tarea por pantalla, números grandes donde importan (deuda, disponible, total a pagar).
2. El cálculo se muestra antes de confirmar: el comerciante ve el interés o el plan de pagos y luego confirma.
3. Lenguaje del barrio sobre jerga financiera, con la fórmula a un clic para quien la necesite.
4. Funciona igual de bien en el celular del mostrador que en la computadora.

## Accessibility & Inclusion

Usuarios poco expertos y a veces mayores: textos legibles (cuerpo ≥ 16 px en celular), áreas táctiles amplias, contraste AA, etiquetas visibles (no solo íconos) y mensajes de error que digan qué hacer.
