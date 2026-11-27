/**
 * Candado de la carpeta de datos de PGlite.
 *
 * PGlite no admite que dos procesos abran la misma carpeta: si ocurre (p. ej. dos backends a la vez,
 * o `npm run db:sembrar` con el servidor encendido), la base de datos se daña. El candado es un
 * archivo `<carpeta>.lock` con el PID del proceso dueño; si ese proceso ya no existe, se reemplaza.
 */
import { closeSync, openSync, readFileSync, rmSync, writeSync } from 'node:fs';

function procesoVivo(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
}

/** Toma el candado o lanza un error claro si otro proceso tiene abierta la carpeta. Devuelve cómo soltarlo. */
export function tomarCandado(carpeta: string): () => void {
  const archivo = `${carpeta}.lock`;
  for (let intento = 0; intento < 2; intento++) {
    try {
      const fd = openSync(archivo, 'wx');
      writeSync(fd, String(process.pid));
      closeSync(fd);
      let suelto = false;
      const soltar = () => {
        if (suelto) return;
        suelto = true;
        rmSync(archivo, { force: true });
      };
      process.once('exit', soltar);
      return soltar;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      const pid = Number(readFileSync(archivo, 'utf8'));
      if (pid && pid !== process.pid && procesoVivo(pid)) {
        throw new Error(
          `La base de datos local (${carpeta}) ya está abierta por otro proceso (PID ${pid}). ` +
            'Cierre el otro backend o el comando que la usa (Ctrl + C) e intente de nuevo.',
        );
      }
      rmSync(archivo, { force: true }); // candado de un proceso que ya terminó
    }
  }
  throw new Error(`No se pudo tomar el candado de ${carpeta}`);
}
