import { Router } from 'express';

import {
  verificarJWT
} from '../middlewares/authMiddleware.js';

import {
  listarTiposReporte,
  registrarReporte,
  listarMisReportes,
  obtenerReporte,
  eliminarReporte,
  listarTodosLosReportes,
  cambiarEstadoReporte
} from '../controladores/reportesCtrl.js';

const router = Router();

/*
 * Todas las rutas siguientes requieren JWT.
 */
router.use(verificarJWT);

/*
 * Las rutas específicas deben estar antes
 * de /reportes/:id.
 */

router.get(
  '/reportes/tipos',
  listarTiposReporte
);

router.get(
  '/reportes/mis-reportes',
  listarMisReportes
);

router.get(
  '/reportes',
  listarTodosLosReportes
);

router.post(
  '/reportes',
  registrarReporte
);

router.patch(
  '/reportes/:id/estado',
  cambiarEstadoReporte
);

router.get(
  '/reportes/:id',
  obtenerReporte
);

router.delete(
  '/reportes/:id',
  eliminarReporte
);

export default router;