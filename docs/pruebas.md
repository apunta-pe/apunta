# Validación y pruebas

Base para la sección 9e del informe final.

## Pruebas automáticas

Se ejecutan en cada push y Pull Request (GitHub Actions, `.github/workflows/ci.yml`).

| Suite | Archivo | Qué valida |
|---|---|---|
| Motor financiero | `backend/src/finanzas/casos.test.ts` | Casos 1, 2 y 3 del informe con sus valores exactos; ciclo de corte y pago, fin de mes, conteo 30/360 |
| Autenticación | `backend/src/modulos/auth/auth.test.ts` | Login, token, roles, bloqueo de usuarios, tiendas y clientes dados de baja, bitácora, límite de intentos fallidos, cabeceras de seguridad |
| Tiendas, productos y clientes | `backend/src/modulos/maestros.test.ts` | Altas, bajas, validaciones (RUC, DNI, tasas, días) y aislamiento entre tiendas |
| Créditos de punta a punta | `backend/src/modulos/creditos/creditos.test.ts` | Casos del informe recorridos por la API: compra, cronograma, listado, mora, pago e imputación; límite, meses máximos, ciclo cerrado, fecha futura |
| Frontend | `frontend/src/*.test.ts` | Formatos de montos, fechas y tasas; manejo de errores y sesión del cliente HTTP |

```bash
cd backend && npm test     # 74 pruebas
cd frontend && npm test    # 8 pruebas
```

Cada prueba del backend usa un PostgreSQL embebido en memoria (PGlite) con las migraciones reales, así que valida también el esquema de la base de datos.

## Casos del informe verificados

| Caso | Resultado esperado (informe) | Verificado |
|---|---|---|
| 1. S/ 600 en 3 cuotas, TNA 36 % cap. mensual, compra 15/09 | TEA 42,5760887 %, 11 días de gracia, S/ 606,54 capitalizado, cuota S/ 214,43, última S/ 214,44 | ✅ |
| 2. S/ 150 (05/09) y S/ 80 (15/09) a fin de mes, TEA 36 % | Intereses S/ 2,71 y S/ 0,76; total S/ 233,47 | ✅ |
| 2. Pago el 03/10, TEA mora 48 % | 7 días, mora S/ 1,79, total S/ 235,26; imputación 1,79 / 3,47 / 230,00 | ✅ |
| 3. Compra 22/09 después del corte | Pago 26/10, 34 días, interés S/ 1,18 | ✅ |
| 3. Límite, meses máximos, pago parcial | Rechazados | ✅ |

## Prueba manual en el navegador (26/11/2026)

Con los datos de demostración (`npm run db:sembrar`):

- Inicio de sesión de la tienda: el panel muestra los listados generados automáticamente tras cada corte.
- Cobro de un listado vencido: 30 días de mora sobre S/ 41,18 a TEA 48 % = S/ 1,37; imputación correcta.
- Nueva compra en cuotas el 26/11 (después del corte del 20/11): ciclo con pago el 26/12, 30 días de gracia, S/ 618,00 capitalizado, cuota S/ 218,48.
- Vista del cliente: deuda vigente y crédito disponible correctos; aviso de listado vencido.
- Administrador del sistema: alta de tienda con ayuda en cada campo.
- Consola del navegador sin errores.
