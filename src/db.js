import mysql from 'mysql2/promise';

import {
  DB_HOST,
  DB_USER,
  DB_PASSWORD,
  DB_DATABASE,
  DB_PORT
} from './config.js';

export const conmysql = mysql.createPool({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_DATABASE,
  port: DB_PORT,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

export const probarConexion = async () => {
  try {
    const conexion =
      await conmysql.getConnection();

    console.log(
      `Conexión correcta con MySQL: ${DB_HOST}:${DB_PORT}/${DB_DATABASE}`
    );

    conexion.release();

  } catch (error) {
    console.error(
      'Error de conexión con MySQL:',
      error.message
    );

    throw error;
  }
};