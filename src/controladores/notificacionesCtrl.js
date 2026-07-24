import { conmysql } from '../db.js';

export const listarMisNotificaciones = async (req, res) => {
  try {
    const usrId = req.usuario.usr_id;

    const [notificaciones] = await conmysql.query(
      `SELECT
        n.not_id,
        n.usr_id,
        n.rep_id,
        n.not_titulo,
        n.not_mensaje,
        n.not_fecha,
        n.not_leida
      FROM notificaciones n
      WHERE n.usr_id = ?
      ORDER BY n.not_fecha DESC`,
      [usrId]
    );

    res.json({
      ok: true,
      cantidad: notificaciones.length,
      notificaciones
    });
  } catch (error) {
    console.error('Error al listar notificaciones:', error);

    res.status(500).json({
      ok: false,
      mensaje: 'No fue posible consultar las notificaciones.'
    });
  }
};

export const marcarComoLeida = async (req, res) => {
  try {
    const usrId = req.usuario.usr_id;
    const notId = Number(req.params.id);

    const [resultado] = await conmysql.query(
      `UPDATE notificaciones
       SET not_leida = 1
       WHERE not_id = ?
       AND usr_id = ?`,
      [notId, usrId]
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Notificación no encontrada.'
      });
    }

    res.json({
      ok: true,
      mensaje: 'Notificación marcada como leída.'
    });
  } catch (error) {
    console.error('Error al actualizar notificación:', error);

    res.status(500).json({
      ok: false,
      mensaje: 'No fue posible actualizar la notificación.'
    });
  }
};