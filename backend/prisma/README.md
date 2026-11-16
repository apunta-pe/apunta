# Base de datos (Prisma + PostgreSQL)

Responsable: Jeffrey.

1. Instalar Prisma: `npm install -D prisma` y `npm install @prisma/client`.
2. Inicializar: `npx prisma init` (crea `schema.prisma`; usar `DATABASE_URL` del `.env`).
3. Modelar las 11 entidades del informe (sección 8): Usuario, Tienda, Cliente, Producto, Compra,
   DetalleCompra, Cuota, ListadoPago, DetalleListado, Pago y Bitacora.
4. Usar `Decimal` (`@db.Decimal(12, 2)` para montos y `@db.Decimal(12, 7)` o más para tasas). Nunca `Float`.
5. Bajas lógicas con un campo `estado`, no `DELETE`.
6. Crear un `seed.ts` con los datos de los casos de prueba del informe.
