import app from './app.js';
import { PORT } from './config.js';
import { probarConexion } from './db.js';

const iniciarServidor = async () => {
  try {
    await probarConexion();

    app.listen(PORT, '::', () => {
      console.log(
        `Servidor EcoRuta ejecutándose en el puerto ${PORT}`
      );
    });
  } catch (error) {
    console.error(
      'No se pudo iniciar EcoRuta:',
      error.message
    );

    process.exit(1);
  }
};

iniciarServidor();