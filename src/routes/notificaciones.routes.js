import { Router } from 'express';

import {
  verificarJWT
} from '../middlewares/authMiddleware.js';

import {
  listarMisNotificaciones,
  marcarComoLeida
} from '../controladores/notificacionesCtrl.js';

const router = Router();

router.use(verificarJWT);

router.get(
  '/notificaciones/mis-notificaciones',
  listarMisNotificaciones
);

router.patch(
  '/notificaciones/:id/leida',
  marcarComoLeida
);

export default router;