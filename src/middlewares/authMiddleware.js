import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config.js';

export const verificarJWT = (req, res, next) => {
  try {
    const authorization =
      req.headers.authorization;

    if (!authorization) {
      return res.status(401).json({
        ok: false,
        mensaje:
          'No se proporcionó el token de autenticación.'
      });
    }

    const partes =
      authorization.split(' ');

    if (
      partes.length !== 2 ||
      partes[0] !== 'Bearer'
    ) {
      return res.status(401).json({
        ok: false,
        mensaje:
          'Formato inválido. Debe utilizar Bearer Token.'
      });
    }

    const token = partes[1];

    if (!token) {
      return res.status(401).json({
        ok: false,
        mensaje: 'El token está vacío.'
      });
    }

    const usuarioDecodificado =
      jwt.verify(
        token,
        JWT_SECRET
      );

    req.usuario =
      usuarioDecodificado;

    next();

  } catch (error) {
    console.error(
      'Error al verificar el token:',
      error.message
    );

    if (
      error.name ===
      'TokenExpiredError'
    ) {
      return res.status(401).json({
        ok: false,
        mensaje:
          'El token expiró. Inicie sesión nuevamente.'
      });
    }

    return res.status(401).json({
      ok: false,
      mensaje: 'Token inválido.'
    });
  }
};

/*
 * Alias para mantener compatibilidad
 * con archivos antiguos.
 */
export const verificarToken =
  verificarJWT;

export default verificarJWT;