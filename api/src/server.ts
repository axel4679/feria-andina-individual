import { crearApp } from './app.js';
import { pool } from './db.js';
import { crearPoolDemo } from './demoDb.js';

const PUERTO_POR_DEFECTO = 3000;
const puertoNumero = Number(process.env.PORT ?? PUERTO_POR_DEFECTO);
const puerto = Number.isInteger(puertoNumero) && puertoNumero > 0 ? puertoNumero : PUERTO_POR_DEFECTO;

const usaBaseExterna = Boolean(process.env.PGDATABASE || process.env.PGHOST);
const poolActivo = usaBaseExterna ? pool : crearPoolDemo();
const app = crearApp(poolActivo);

app.listen(puerto, () => {
  const modo = usaBaseExterna ? 'PostgreSQL externo' : 'pg-mem (datos de demo precargados)';
  console.log(`API de Feria Andina escuchando en http://localhost:${puerto} [${modo}]`);
});
