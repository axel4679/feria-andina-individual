import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { crearHashContrasena } from './autenticacion.js';

async function leerContrasenaOculta(): Promise<string> {
  if (!stdin.isTTY) throw new Error('Ejecutá este comando desde una terminal interactiva');
  stdin.setRawMode(true);
  stdin.setEncoding('utf8');
  stdin.resume();
  stdout.write('Contraseña nueva (mínimo 12 caracteres; entrada oculta): ');

  return new Promise((resolver, rechazar) => {
    let contrasena = '';
    const finalizar = (error?: Error) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off('data', recibir);
      stdout.write('\n');
      if (error) rechazar(error);
      else resolver(contrasena);
    };
    const recibir = (fragmento: string) => {
      for (const caracter of fragmento) {
        if (caracter === '\u0003') {
          finalizar(new Error('Operación cancelada'));
          return;
        }
        if (caracter === '\r' || caracter === '\n') {
          finalizar();
          return;
        }
        if (caracter === '\u007f' || caracter === '\b') {
          contrasena = contrasena.slice(0, -1);
        } else if (caracter >= ' ') {
          contrasena += caracter;
        }
      }
    };
    stdin.on('data', recibir);
  });
}

async function main(): Promise<void> {
  const terminal = createInterface({ input: stdin, output: stdout });
  const identificador = (await terminal.question('ID de cooperativa: ')).trim();
  terminal.close();
  if (!/^\d+$/.test(identificador) || Number(identificador) < 1 || Number(identificador) > 2_147_483_647) {
    throw new Error('El ID debe ser un entero positivo de 32 bits');
  }

  const contrasena = await leerContrasenaOculta();
  if (contrasena.length < 12 || contrasena.length > 200) {
    throw new Error('La contraseña debe tener entre 12 y 200 caracteres');
  }
  const hash = await crearHashContrasena(contrasena);
  stdout.write(`Hash generado (no contiene la contraseña):\n${hash}\n`);
  stdout.write(`Sentencia para ejecutar en la base destino:\nINSERT INTO cuentas_cooperativa (cooperativa_id, hash_contrasena, rol) VALUES (${Number(identificador)}, '${hash}', 'vendedor');\n`);
}

void main().catch((error: unknown) => {
  const mensaje = error instanceof Error ? error.message : 'No se pudo generar el hash';
  console.error(mensaje);
  process.exitCode = 1;
});
