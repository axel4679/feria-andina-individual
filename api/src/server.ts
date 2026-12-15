import { crearApp } from './app.js';
import { completarTecnicasProductos, pool } from './db.js';
import { crearPoolDemo } from './demoDb.js';

const PUERTO_POR_DEFECTO = 3000;
const puertoNumero = Number(process.env.PORT ?? PUERTO_POR_DEFECTO);
const puerto = Number.isInteger(puertoNumero) && puertoNumero > 0 ? puertoNumero : PUERTO_POR_DEFECTO;

const usaBaseExterna = Boolean(process.env.PGDATABASE || process.env.PGHOST);
const poolActivo = usaBaseExterna ? pool : crearPoolDemo();
const app = crearApp(poolActivo);

async function iniciarServidor(): Promise<void> {
  if (usaBaseExterna) {
    await completarTecnicasProductos(pool);
  }

  const modo = usaBaseExterna ? 'PostgreSQL externo' : 'pg-mem (datos de demo precargados)';
  app.listen(puerto, () => {
    console.log(`API de Feria Andina escuchando en http://localhost:${puerto} [${modo}]`);
  });
}

void iniciarServidor().catch((error: unknown) => {
  console.error('No se pudo preparar el catálogo antes de iniciar la API:', error);
  process.exitCode = 1;
});
