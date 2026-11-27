# Plan de trabajo (Hito 2)

## Estado al 26/11/2026

El software está completo en `main`: motor financiero, base de datos, API (tiendas, productos, clientes, compras, listados, pagos, mi cuenta, bitácora) y frontend con todas las pantallas. Hay 80 pruebas automáticas (ver `docs/pruebas.md`). Por el atraso del Sprint 1, el desarrollo pendiente se reasignó a Diego; la rama de Juan (layout y pantalla de clientes) se integró y su diseño es la base del frontend.

**Pendiente con el equipo:**

| Tarea | Responsable sugerido |
|---|---|
| Desplegar (Neon, Render, Vercel) siguiendo `docs/despliegue.md` | Diego con Mamuttean |
| Probar la aplicación desplegada con la lista de verificación y reportar defectos en Issues | Mamuttean, Jhoan |
| Informe final, sección 9: a) conectividad, c) código fuente | Diego |
| Informe final, sección 9: b) base de datos (modelo en `backend/src/db/esquema.ts`) | Jeffrey |
| Informe final, sección 9: d) ayuda y asistencia (página Ayuda de la app) | Jhoan |
| Informe final, sección 9: e) validación y pruebas (`docs/pruebas.md`) | Mamuttean |
| Revisar los cálculos en pantalla contra el Excel del Hito 1 | Mateo |
| Presentación final y video (máx. 20 min) | Mamuttean, Juan |
| Completar `docs/uso-ia.md` con el uso real de cada uno | Todos |

Todos deben poder explicar el sistema en la exposición: correr el proyecto en local (README) y repasar `docs/reglas-de-negocio.md`.

## Plan original

Dos sprints de una semana. Confirmar la fecha exacta de entrega de la semana 15; si es antes del 29/11, todo se adelanta.

## Sprint 1 (16 al 22 de noviembre): la base

| Integrante | Actividades | Listo cuando |
|---|---|---|
| Diego (Scrum Master) | Repositorio, CI, tablero en GitHub Projects; módulo de autenticación (login, JWT, roles, middleware) | Un usuario inicia sesión y la API protege las rutas según su rol |
| Jhoan (Product Owner) | Backlog en Issues con criterios de aceptación; pantallas de login, tiendas y productos | Backlog completo y pantallas conectadas a la API |
| Jeffrey | `schema.prisma` con las 11 entidades, migraciones y seed; API de tiendas, productos y clientes; bitácora | Base de datos desplegada y CRUD funcionando |
| Juan | Layout base con menú por rol; pantalla de clientes; componente de ayuda por campo | Navegación completa y formulario de clientes con tooltips |
| Mateo | Motor `finanzas/`: tasas, ciclo, interés por días, capitalización, cronograma francés y mora | Las pruebas de `casos.test.ts` pasan con los números del informe |
| Mamuttean | Pruebas de API con Supertest; despliegue en Vercel y Render | Aplicación desplegada y suite de pruebas ejecutable |

**Punto de control (viernes 20):** el motor financiero pasa los tres casos y el login funciona en producción.

## Sprint 2 (23 al 29 de noviembre): flujos completos y entrega

| Integrante | Actividades | Listo cuando |
|---|---|---|
| Diego | Integración y revisión de PRs; informe final (secciones 9a y 9c); consolidar el uso de IA; presentación final | Versión final desplegada; informe y presentación entregados |
| Jhoan | Pantalla de consulta del cliente; ayuda y manual de usuario (sección 9d); validar historias | El cliente consulta su cuenta y el manual está listo |
| Jeffrey | API de listados (generación al corte) y de pagos (mora, pago total, prelación); documentar la base de datos (sección 9b) | Un listado se genera y se paga con mora de punta a punta |
| Juan | Pantallas de registro de compra, plan de pagos, listado de pago y registro de pago | Flujos de compra y pago completos en la interfaz |
| Mateo | API de compras (límite, meses, motor financiero); revisar cálculos en pantalla contra el Excel | Una compra genera el mismo cronograma que el informe |
| Mamuttean | Pruebas de punta a punta con los casos del informe; defectos en Issues; validación y pruebas (sección 9e); video | Cero defectos críticos y video listo |

**Congelamiento (jueves 26):** no se agregan funciones nuevas; solo correcciones y documentación.

## Entregables del Hito 2 (según el enunciado)

- Presentación en PowerPoint (herramientas, lenguajes, base de datos, alojamiento, URL y requerimientos de hardware).
- Informe en Word del Hito 1, corregido según la retroalimentación del profesor, más la sección 9 (sistema de información).
- Anexos.
- Código fuente comprimido.
- Video demostrativo de máximo 20 minutos.
