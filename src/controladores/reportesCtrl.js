import { conmysql } from '../db.js';

/*
|--------------------------------------------------------------------------
| FUNCIONES AUXILIARES
|--------------------------------------------------------------------------
*/

/**
 * Obtiene el ID del usuario autenticado.
 * Soporta diferentes nombres por si el middleware usa:
 * req.usuario.usr_id, req.usuario.id o req.user.usr_id.
 */
const obtenerUsuarioId = (req) => {
  return Number(
    req.usuario?.usr_id ??
    req.usuario?.id ??
    req.user?.usr_id ??
    req.user?.id ??
    0
  );
};

/**
 * Obtiene el rol del usuario autenticado.
 */
const obtenerRolUsuario = (req) => {
  return String(
    req.usuario?.usr_rol ??
    req.usuario?.rol ??
    req.user?.usr_rol ??
    req.user?.rol ??
    ''
  )
    .trim()
    .toUpperCase();
};

/**
 * Comprueba si el usuario es administrador o recolector.
 */
const esAdministradorORecolector = (req) => {
  const rol = obtenerRolUsuario(req);

  return [
    'ADMIN',
    'ADMINISTRADOR',
    'RECOLECTOR'
  ].includes(rol);
};

/**
 * Estados permitidos para un reporte.
 */
const ESTADOS_PERMITIDOS = [
  'PENDIENTE',
  'ASIGNADO',
  'EN_RUTA',
  'ATENDIDO',
  'CANCELADO'
];

/*
|--------------------------------------------------------------------------
| LISTAR TIPOS DE REPORTE
|--------------------------------------------------------------------------
*/

/**
 * GET /api/reportes/tipos
 */
export const listarTiposReporte = async (req, res) => {
  try {
    const [tipos] = await conmysql.query(
      `SELECT
        tip_id,
        tip_nombre
      FROM tipos_reporte
      ORDER BY tip_nombre ASC`
    );

    return res.status(200).json({
      ok: true,
      cantidad: tipos.length,
      tipos
    });

  } catch (error) {
    console.error(
      'Error al listar tipos de reporte:',
      error
    );

    return res.status(500).json({
      ok: false,
      mensaje:
        'No fue posible consultar los tipos de reporte.',
      error: error.message
    });
  }
};

/*
|--------------------------------------------------------------------------
| REGISTRAR REPORTE
|--------------------------------------------------------------------------
*/

/**
 * POST /api/reportes
 */
export const registrarReporte = async (req, res) => {
  try {
    const usrId = obtenerUsuarioId(req);

    if (!usrId) {
      return res.status(401).json({
        ok: false,
        mensaje:
          'No se pudo identificar al usuario autenticado.'
      });
    }

    const {
      tip_id,
      rep_descripcion,
      rep_foto,
      rep_latitud,
      rep_longitud,
      rep_direccion,
      rep_prioridad
    } = req.body;

    if (!tip_id) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'Debe seleccionar un tipo de reporte.'
      });
    }

    if (
      !rep_descripcion ||
      !String(rep_descripcion).trim()
    ) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'La descripción del reporte es obligatoria.'
      });
    }

    const latitud = Number(rep_latitud);
    const longitud = Number(rep_longitud);

    if (
      !Number.isFinite(latitud) ||
      !Number.isFinite(longitud)
    ) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'Las coordenadas del reporte no son válidas.'
      });
    }

    if (
      latitud < -90 ||
      latitud > 90 ||
      longitud < -180 ||
      longitud > 180
    ) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'La latitud o longitud está fuera del rango permitido.'
      });
    }

    const prioridad = String(
      rep_prioridad || 'MEDIA'
    )
      .trim()
      .toUpperCase();

    if (
      !['BAJA', 'MEDIA', 'ALTA'].includes(
        prioridad
      )
    ) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'La prioridad debe ser BAJA, MEDIA o ALTA.'
      });
    }

    /*
     * Verificar que el tipo seleccionado exista.
     */
    const [tipos] = await conmysql.query(
      `SELECT tip_id
       FROM tipos_reporte
       WHERE tip_id = ?
       LIMIT 1`,
      [Number(tip_id)]
    );

    if (tipos.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje:
          'El tipo de reporte seleccionado no existe.'
      });
    }

    const [resultado] = await conmysql.query(
      `INSERT INTO reportes
      (
        usr_id,
        tip_id,
        rep_descripcion,
        rep_foto,
        rep_latitud,
        rep_longitud,
        rep_direccion,
        rep_prioridad,
        rep_estado,
        rep_fecha
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', NOW())`,
      [
        usrId,
        Number(tip_id),
        String(rep_descripcion).trim(),
        rep_foto || null,
        latitud,
        longitud,
        rep_direccion
          ? String(rep_direccion).trim()
          : null,
        prioridad
      ]
    );

    return res.status(201).json({
      ok: true,
      mensaje:
        'Reporte registrado correctamente.',
      rep_id: resultado.insertId
    });
  } catch (error) {
    console.error(
      'Error al registrar el reporte:',
      error
    );

    return res.status(500).json({
      ok: false,
      mensaje:
        'No fue posible registrar el reporte.',
      error: error.message
    });
  }
};

/*
|--------------------------------------------------------------------------
| LISTAR LOS REPORTES DEL CIUDADANO
|--------------------------------------------------------------------------
*/

/**
 * GET /api/reportes/mis-reportes
 */
export const listarMisReportes = async (req, res) => {
  try {
    const usrId = obtenerUsuarioId(req);

    if (!usrId) {
      return res.status(401).json({
        ok: false,
        mensaje:
          'No se pudo identificar al usuario autenticado.'
      });
    }

    const [reportes] = await conmysql.query(
      `SELECT
        r.rep_id,
        r.usr_id,
        r.tip_id,
        t.tip_nombre,
        r.rep_descripcion,
        r.rep_foto,
        r.rep_latitud,
        r.rep_longitud,
        r.rep_direccion,
        r.rep_prioridad,
        r.rep_estado,
        r.rep_fecha
      FROM reportes r
      INNER JOIN tipos_reporte t
        ON t.tip_id = r.tip_id
      WHERE r.usr_id = ?
      ORDER BY r.rep_fecha DESC,
               r.rep_id DESC`,
      [usrId]
    );

    return res.status(200).json({
      ok: true,
      cantidad: reportes.length,
      reportes
    });
  } catch (error) {
    console.error(
      'Error al listar los reportes del usuario:',
      error
    );

    return res.status(500).json({
      ok: false,
      mensaje:
        'No fue posible consultar sus reportes.',
      error: error.message
    });
  }
};

/*
|--------------------------------------------------------------------------
| OBTENER UN REPORTE POR ID
|--------------------------------------------------------------------------
*/

/**
 * GET /api/reportes/:id
 */
export const obtenerReporte = async (req, res) => {
  try {
    const usrId = obtenerUsuarioId(req);
    const repId = Number(req.params.id);

    if (!repId) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'El identificador del reporte no es válido.'
      });
    }

    let consulta = `
      SELECT
        r.rep_id,
        r.usr_id,
        r.tip_id,
        t.tip_nombre,
        r.rep_descripcion,
        r.rep_foto,
        r.rep_latitud,
        r.rep_longitud,
        r.rep_direccion,
        r.rep_prioridad,
        r.rep_estado,
        r.rep_fecha
      FROM reportes r
      INNER JOIN tipos_reporte t
        ON t.tip_id = r.tip_id
      WHERE r.rep_id = ?
    `;

    const parametros = [repId];

    /*
     * Un ciudadano solamente puede consultar
     * sus propios reportes.
     */
    if (!esAdministradorORecolector(req)) {
      consulta += ' AND r.usr_id = ?';
      parametros.push(usrId);
    }

    consulta += ' LIMIT 1';

    const [reportes] = await conmysql.query(
      consulta,
      parametros
    );

    if (reportes.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje:
          'Reporte no encontrado.'
      });
    }

    return res.status(200).json({
      ok: true,
      reporte: reportes[0]
    });
  } catch (error) {
    console.error(
      'Error al consultar el reporte:',
      error
    );

    return res.status(500).json({
      ok: false,
      mensaje:
        'No fue posible consultar el reporte.',
      error: error.message
    });
  }
};

/*
|--------------------------------------------------------------------------
| ELIMINAR REPORTE PENDIENTE
|--------------------------------------------------------------------------
*/

/**
 * DELETE /api/reportes/:id
 */
export const eliminarReporte = async (req, res) => {
  try {
    const usrId = obtenerUsuarioId(req);
    const repId = Number(req.params.id);

    if (!repId) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'El identificador del reporte no es válido.'
      });
    }

    const [reportes] = await conmysql.query(
      `SELECT
        rep_id,
        usr_id,
        rep_estado
      FROM reportes
      WHERE rep_id = ?
      LIMIT 1`,
      [repId]
    );

    if (reportes.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje:
          'Reporte no encontrado.'
      });
    }

    const reporte = reportes[0];

    if (
      !esAdministradorORecolector(req) &&
      Number(reporte.usr_id) !== usrId
    ) {
      return res.status(403).json({
        ok: false,
        mensaje:
          'No tiene permiso para eliminar este reporte.'
      });
    }

    if (
      String(reporte.rep_estado).toUpperCase() !==
      'PENDIENTE'
    ) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'Solo se pueden eliminar reportes pendientes.'
      });
    }

    await conmysql.query(
      `DELETE FROM reportes
       WHERE rep_id = ?`,
      [repId]
    );

    return res.status(200).json({
      ok: true,
      mensaje:
        'Reporte eliminado correctamente.'
    });
  } catch (error) {
    console.error(
      'Error al eliminar el reporte:',
      error
    );

    return res.status(500).json({
      ok: false,
      mensaje:
        'No fue posible eliminar el reporte.',
      error: error.message
    });
  }
};

/*
|--------------------------------------------------------------------------
| LISTAR TODOS LOS REPORTES
|--------------------------------------------------------------------------
*/

/**
 * GET /api/reportes
 *
 * Esta función es para administradores y recolectores.
 */
export const listarTodosLosReportes = async (
  req,
  res
) => {
  try {
    if (!esAdministradorORecolector(req)) {
      return res.status(403).json({
        ok: false,
        mensaje:
          'Solo el administrador o recolector puede consultar todos los reportes.'
      });
    }

    const [reportes] = await conmysql.query(
      `SELECT
        r.rep_id,
        r.usr_id,
        u.usr_nombre,
        u.usr_correo,
        u.usr_telefono,
        r.tip_id,
        t.tip_nombre,
        r.rep_descripcion,
        r.rep_foto,
        r.rep_latitud,
        r.rep_longitud,
        r.rep_direccion,
        r.rep_prioridad,
        r.rep_estado,
        r.rep_fecha
      FROM reportes r
      INNER JOIN usuarios u
        ON u.usr_id = r.usr_id
      INNER JOIN tipos_reporte t
        ON t.tip_id = r.tip_id
      ORDER BY
        CASE r.rep_prioridad
          WHEN 'ALTA' THEN 1
          WHEN 'MEDIA' THEN 2
          ELSE 3
        END,
        r.rep_fecha ASC`
    );

    return res.status(200).json({
      ok: true,
      cantidad: reportes.length,
      reportes
    });
  } catch (error) {
    console.error(
      'Error al listar todos los reportes:',
      error
    );

    return res.status(500).json({
      ok: false,
      mensaje:
        'No fue posible consultar los reportes.',
      error: error.message
    });
  }
};

/*
|--------------------------------------------------------------------------
| CAMBIAR ESTADO Y GENERAR NOTIFICACIÓN
|--------------------------------------------------------------------------
*/

/**
 * PATCH /api/reportes/:id/estado
 */
export const cambiarEstadoReporte = async (
  req,
  res
) => {
  const conexion =
    await conmysql.getConnection();

  try {
    if (!esAdministradorORecolector(req)) {
      return res.status(403).json({
        ok: false,
        mensaje:
          'Solo el administrador o recolector puede cambiar el estado.'
      });
    }

    const repId = Number(req.params.id);

    const nuevoEstado = String(
      req.body.rep_estado || ''
    )
      .trim()
      .toUpperCase();

    if (!repId) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'El identificador del reporte no es válido.'
      });
    }

    if (
      !ESTADOS_PERMITIDOS.includes(
        nuevoEstado
      )
    ) {
      return res.status(400).json({
        ok: false,
        mensaje:
          'El estado enviado no es válido.',
        estadosPermitidos:
          ESTADOS_PERMITIDOS
      });
    }

    await conexion.beginTransaction();

    /*
     * Bloqueamos el reporte durante la transacción
     * para evitar actualizaciones simultáneas.
     */
    const [reportes] = await conexion.query(
      `SELECT
        rep_id,
        usr_id,
        rep_estado
      FROM reportes
      WHERE rep_id = ?
      LIMIT 1
      FOR UPDATE`,
      [repId]
    );

    if (reportes.length === 0) {
      await conexion.rollback();

      return res.status(404).json({
        ok: false,
        mensaje:
          'Reporte no encontrado.'
      });
    }

    const reporte = reportes[0];

    const estadoAnterior = String(
      reporte.rep_estado || ''
    ).toUpperCase();

    /*
     * Si el estado ya es el mismo, no repetimos
     * la actualización ni la notificación.
     */
    if (estadoAnterior === nuevoEstado) {
      await conexion.commit();

      return res.status(200).json({
        ok: true,
        mensaje:
          `El reporte ya se encontraba en estado ${nuevoEstado}.`,
        rep_id: repId,
        rep_estado: nuevoEstado
      });
    }

    await conexion.query(
      `UPDATE reportes
       SET rep_estado = ?
       WHERE rep_id = ?`,
      [
        nuevoEstado,
        repId
      ]
    );

    /*
     * Cuando el vehículo pasa a EN_RUTA,
     * generamos el aviso para el ciudadano.
     */
    if (nuevoEstado === 'EN_RUTA') {
      const titulo =
        'Vehículo recolector en camino';

      const mensaje =
        'El carro recolector está por llegar al lugar de su reporte. Por favor, prepare los residuos para su recolección.';

      /*
       * Evita crear la misma notificación más de una vez.
       */
      const [notificacionesExistentes] =
        await conexion.query(
          `SELECT not_id
           FROM notificaciones
           WHERE rep_id = ?
             AND usr_id = ?
             AND not_titulo = ?
           LIMIT 1`,
          [
            repId,
            reporte.usr_id,
            titulo
          ]
        );

      if (
        notificacionesExistentes.length === 0
      ) {
        await conexion.query(
          `INSERT INTO notificaciones
          (
            usr_id,
            rep_id,
            not_titulo,
            not_mensaje,
            not_fecha,
            not_leida
          )
          VALUES (?, ?, ?, ?, NOW(), 0)`,
          [
            reporte.usr_id,
            repId,
            titulo,
            mensaje
          ]
        );
      }
    }

    /*
     * Opcionalmente también avisamos
     * cuando el reporte fue atendido.
     */
    if (nuevoEstado === 'ATENDIDO') {
      const titulo =
        'Reporte atendido';

      const mensaje =
        'El servicio de recolección atendió correctamente su reporte.';

      const [notificacionesExistentes] =
        await conexion.query(
          `SELECT not_id
           FROM notificaciones
           WHERE rep_id = ?
             AND usr_id = ?
             AND not_titulo = ?
           LIMIT 1`,
          [
            repId,
            reporte.usr_id,
            titulo
          ]
        );

      if (
        notificacionesExistentes.length === 0
      ) {
        await conexion.query(
          `INSERT INTO notificaciones
          (
            usr_id,
            rep_id,
            not_titulo,
            not_mensaje,
            not_fecha,
            not_leida
          )
          VALUES (?, ?, ?, ?, NOW(), 0)`,
          [
            reporte.usr_id,
            repId,
            titulo,
            mensaje
          ]
        );
      }
    }

    await conexion.commit();

    return res.status(200).json({
      ok: true,
      mensaje:
        `El reporte cambió de ${estadoAnterior} a ${nuevoEstado}.`,
      rep_id: repId,
      estado_anterior: estadoAnterior,
      rep_estado: nuevoEstado,
      notificacionCreada:
        nuevoEstado === 'EN_RUTA' ||
        nuevoEstado === 'ATENDIDO'
    });
  } catch (error) {
    await conexion.rollback();

    console.error(
      'Error al cambiar el estado:',
      error
    );

    return res.status(500).json({
      ok: false,
      mensaje:
        'No fue posible cambiar el estado del reporte.',
      error: error.message
    });
  } finally {
    conexion.release();
  }
};