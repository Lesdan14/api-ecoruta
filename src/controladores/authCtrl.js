import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import { conmysql } from '../db.js';
import { JWT_SECRET } from '../config.js';

// REGISTRAR USUARIO
export const registrarUsuario = async (req, res) => {
  try {
    const {
      usr_nombre,
      usr_correo,
      usr_password,
      usr_telefono,
      usr_rol
    } = req.body;

    // Validaciones básicas
    if (!usr_nombre || !usr_correo || !usr_password) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Nombre, correo y contraseña son obligatorios.'
      });
    }

    // Verificar si el correo ya existe
    const [usuariosExistentes] = await conmysql.query(
      `SELECT usr_id
       FROM usuarios
       WHERE usr_correo = ?`,
      [usr_correo]
    );

    if (usuariosExistentes.length > 0) {
      return res.status(409).json({
        ok: false,
        mensaje: 'El correo ya está registrado.'
      });
    }

    // Cifrar contraseña
    const passwordCifrada = await bcrypt.hash(
      usr_password,
      10
    );

    // Por seguridad, el registro normal siempre será ciudadano
    const rolPermitido =
      usr_rol === 'RECOLECTOR' || usr_rol === 'ADMIN'
        ? usr_rol
        : 'CIUDADANO';

    const [resultado] = await conmysql.query(
      `INSERT INTO usuarios
      (
        usr_nombre,
        usr_correo,
        usr_password,
        usr_telefono,
        usr_rol,
        usr_estado
      )
      VALUES (?, ?, ?, ?, ?, 1)`,
      [
        usr_nombre,
        usr_correo,
        passwordCifrada,
        usr_telefono || null,
        rolPermitido
      ]
    );

    return res.status(201).json({
      ok: true,
      mensaje: 'Usuario registrado correctamente.',
      usuario: {
        usr_id: resultado.insertId,
        usr_nombre,
        usr_correo,
        usr_telefono: usr_telefono || null,
        usr_rol: rolPermitido
      }
    });
  } catch (error) {
    console.error('Error al registrar usuario:', error);

    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al registrar el usuario.',
      error: error.message
    });
  }
};

// INICIAR SESIÓN
export const iniciarSesion = async (req, res) => {
  try {
    const {
      usr_correo,
      usr_password
    } = req.body;

    if (!usr_correo || !usr_password) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Correo y contraseña son obligatorios.'
      });
    }

    const [usuarios] = await conmysql.query(
      `SELECT
        usr_id,
        usr_nombre,
        usr_correo,
        usr_password,
        usr_telefono,
        usr_rol,
        usr_estado
       FROM usuarios
       WHERE usr_correo = ?`,
      [usr_correo]
    );

    if (usuarios.length === 0) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Correo o contraseña incorrectos.'
      });
    }

    const usuario = usuarios[0];

    if (Number(usuario.usr_estado) !== 1) {
      return res.status(403).json({
        ok: false,
        mensaje: 'El usuario está inactivo.'
      });
    }

    const passwordCorrecta = await bcrypt.compare(
      usr_password,
      usuario.usr_password
    );

    if (!passwordCorrecta) {
      return res.status(401).json({
        ok: false,
        mensaje: 'Correo o contraseña incorrectos.'
      });
    }

    const token = jwt.sign(
      {
        usr_id: usuario.usr_id,
        usr_correo: usuario.usr_correo,
        usr_rol: usuario.usr_rol
      },
      JWT_SECRET,
      {
        expiresIn: '8h'
      }
    );

    return res.status(200).json({
      ok: true,
      mensaje: 'Inicio de sesión correcto.',
      token,
      usuario: {
        usr_id: usuario.usr_id,
        usr_nombre: usuario.usr_nombre,
        usr_correo: usuario.usr_correo,
        usr_telefono: usuario.usr_telefono,
        usr_rol: usuario.usr_rol
      }
    });
  } catch (error) {
    console.error('Error al iniciar sesión:', error);

    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al iniciar sesión.',
      error: error.message
    });
  }
};

// OBTENER PERFIL DEL USUARIO AUTENTICADO
export const obtenerPerfil = async (req, res) => {
  try {
    const [usuarios] = await conmysql.query(
      `SELECT
        usr_id,
        usr_nombre,
        usr_correo,
        usr_telefono,
        usr_rol,
        usr_estado
       FROM usuarios
       WHERE usr_id = ?`,
      [req.usuario.usr_id]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Usuario no encontrado.'
      });
    }

    return res.status(200).json({
      ok: true,
      usuario: usuarios[0]
    });
  } catch (error) {
    return res.status(500).json({
      ok: false,
      mensaje: 'Error al obtener el perfil.',
      error: error.message
    });
  }
};