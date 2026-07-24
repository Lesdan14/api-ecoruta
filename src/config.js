import dotenv from 'dotenv';

dotenv.config();

export const DB_HOST =
  process.env.DB_HOST || 'localhost';

export const DB_USER =
  process.env.DB_USER || 'root';

export const DB_PASSWORD =
  process.env.DB_PASSWORD || '';

export const DB_DATABASE =
  process.env.DB_DATABASE || 'ecoroute_db';

export const DB_PORT =
  Number(process.env.DB_PORT) || 3306;

export const PORT =
  Number(process.env.PORT) || 3000;

export const JWT_SECRET =
  process.env.JWT_SECRET ||
  'ecoroute_clave_local_2026';