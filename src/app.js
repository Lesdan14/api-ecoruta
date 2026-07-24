import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth.routes.js';
import reportesRoutes from './routes/reportes.routes.js';
import notificacionesRoutes from './routes/notificaciones.routes.js';
const app = express();

app.use(cors());

app.use(
  express.json({
    limit: '10mb'
  })
);

app.get('/', (req, res) => {
  res.status(200).json({
    ok: true,
    mensaje: 'API EcoRuta funcionando correctamente'
  });
});

app.use('/api', authRoutes);
app.use('/api', reportesRoutes);
app.use('/api', notificacionesRoutes);

app.use((req, res) => {
  res.status(404).json({
    ok: false,
    mensaje: 'Endpoint no encontrado'
  });
});

export default app;