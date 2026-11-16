import express from 'express';
import cors from 'cors';

export const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL ?? '*' }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', servicio: 'apunta-backend' });
});

// Aquí se montan los routers de cada módulo (auth, tiendas, productos, clientes, compras, listados, pagos).
