import { Router } from 'express';

import {
  iniciarSesion,
  registrarUsuario
} from '../controladores/authCtrl.js';

import {
  verificarJWT
} from '../middlewares/authMiddleware.js';

const router = Router();

/*
|--------------------------------------------------------------------------
| RUTAS PÚBLICAS
|--------------------------------------------------------------------------
| No necesitan token porque permiten ingresar o registrarse.
*/

router.post(
  '/login',
  iniciarSesion
);

router.post(
  '/registro',
  registrarUsuario
);

/*
|--------------------------------------------------------------------------
| RUTA PARA PROBAR EL TOKEN
|--------------------------------------------------------------------------
*/

router.get(
  '/verificar-sesion',
  verificarJWT,
  (req, res) => {
    return res.status(200).json({
      ok: true,
      mensaje: 'Token válido.',
      usuario: req.usuario
    });
  }
);

export default router;