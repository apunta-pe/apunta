# Apunta

**El cuaderno de fiados de tu negocio, con intereses calculados al día.**

Aplicación web multi-tienda para que pequeños comercios (bodegas, panaderías, carnicerías, peluquerías, etc.) controlen la cuenta corriente de los créditos que dan a sus clientes: compras a fin de mes o en cuotas (método francés vencido ordinario), intereses compensatorios y moratorios, y listados de pago en cada fecha de corte.

Trabajo final del curso **SI642 Finanzas e Ingeniería Económica**, UPC, ciclo 2026-20.

## Aplicación publicada

- Aplicación: <https://apunta-five.vercel.app>
- API: <https://apunta-api.onrender.com/api/health>

Cada push a `main` publica el cambio solo. El plan gratuito de Render suspende la API tras 15 minutos sin uso: la primera petición puede tardar hasta un minuto.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React + Vite + TypeScript, React Router, CSS propio (diseño "Talonario de boletas", ver `DESIGN.md`), íconos Lucide, fuentes Archivo y JetBrains Mono servidas por la app |
| Backend | Node.js 20 + Express + TypeScript, Zod, JWT + bcrypt |
| Lógica financiera | Módulo propio `backend/src/finanzas/` con `decimal.js` y `date-fns` |
| Base de datos | PostgreSQL con Drizzle ORM: PGlite (PostgreSQL embebido) en local y en pruebas, Neon en producción |
| Pruebas | Vitest + Supertest |
| Despliegue | Vercel (frontend), Render (backend) |

## Estructura

```
apunta/
├── frontend/              React + Vite
├── backend/
│   ├── src/
│   │   ├── finanzas/      Motor financiero puro y sus pruebas
│   │   ├── db/            Esquema (Drizzle) y conexión
│   │   ├── modulos/       auth, tiendas, productos, clientes, compras, listados, pagos
│   │   └── comun/         middlewares, errores, bitácora
│   └── drizzle/           Migraciones SQL generadas
├── docs/                  reglas de negocio, decisiones, plan de trabajo, uso de IA
└── .github/               CI y plantillas
```

## Cómo correrlo en local

Requisitos: Node.js 22 o superior.

```bash
# Backend (http://localhost:3000)
cd backend
cp .env.example .env      # completar los valores
npm install
npm run dev

# Frontend (http://localhost:5173)
cd frontend
cp .env.example .env
npm install
npm run dev
```

No hace falta instalar PostgreSQL: en local los datos se guardan en `backend/.datos` con PGlite. Esa carpeta solo puede abrirla un proceso a la vez: detenga el backend (Ctrl + C) antes de correr `npm run db:sembrar`. Si la base local se daña, borre `backend/.datos` y vuelva a sembrar. En el primer arranque se crea el administrador del sistema con `ADMIN_USERNAME` y `ADMIN_PASSWORD`.

Datos de demostración con los casos del informe: `cd backend && npm run db:sembrar`. Crea la tienda (`rosa` / `rosa12345`) y dos clientes (`maria` / `maria12345`, `juan` / `juan12345`). Son claves de demostración: no usarlas en producción.

Pruebas: `cd backend && npm test` (cada prueba usa una base de datos en memoria) y `cd frontend && npm test`.

Si cambias `src/db/esquema.ts`, genera la migración con `npm run db:generar` y súbela junto con el cambio.

## Forma de trabajo

- Nadie sube directo a `main`. Cada tarea va en su rama (`feat/compras`, `fix/mora`) y entra por Pull Request con al menos una aprobación.
- Mensajes de commit con [Conventional Commits](https://www.conventionalcommits.org/es/): `feat:`, `fix:`, `docs:`, `test:`.
- Las tareas viven en GitHub Issues y en el tablero del proyecto.
- Nunca subir claves ni contraseñas: van en `.env`, que está ignorado por git.
- Todo uso de IA se registra en [`docs/uso-ia.md`](docs/uso-ia.md); el informe lo exige.

## Documentación

- [Producto](PRODUCT.md) y [sistema de diseño](DESIGN.md)
- [Reglas de negocio](docs/reglas-de-negocio.md)
- [Decisiones de diseño](docs/decisiones.md)
- [Plan de trabajo](docs/plan-de-trabajo.md)
- [API](docs/api.md)
- [Validación y pruebas](docs/pruebas.md)
- [Despliegue](docs/despliegue.md)
- [Registro de uso de IA](docs/uso-ia.md)

## Equipo

| Integrante | Rol Scrum | Enfoque |
|---|---|---|
| Diego | Scrum Master | Integración, autenticación y despliegue |
| Jhoan | Product Owner | Backlog, pantallas de administración y ayuda |
| Jeffrey | Developer | Base de datos y API |
| Juan | Developer | Frontend |
| Mateo | Developer | Motor financiero |
| Mamuttean | Developer | Pruebas y despliegue |
