import { pool } from '../src/db.js';

const FIRST_NAMES = [
  'Carlos', 'María', 'Juan', 'Ana', 'Luis', 'Sofía', 'Pedro', 'Lucía',
  'Diego', 'Valentina', 'Andrés', 'Camila', 'Mateo', 'Paula', 'Javier',
  'Gabriela', 'Fernando', 'Daniela', 'Sebastián', 'Nicole', 'Ricardo', 'Elena',
];
const LAST_NAMES = [
  'Mendoza', 'Pérez', 'Gómez', 'Rodríguez', 'Vargas', 'Castro', 'Morales',
  'Ortega', 'Silva', 'Rojas', 'Navarro', 'Herrera', 'Cedeño', 'Zambrano',
];
const TALLAS = ['XS', 'S', 'M', 'L', 'XL'] as const;
const ESTADOS = ['pendiente', 'pagado', 'pagado', 'pendiente', 'cancelado'] as const;

function validCedulaFromSeed(index: number): string {
  const base = `09${String(1000000 + index).padStart(7, '0')}`;
  const coef = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let val = Number(base[i]) * coef[i];
    if (val >= 10) val -= 9;
    sum += val;
  }
  const digit = (10 - (sum % 10)) % 10;
  return `${base}${digit}`;
}

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let createdInscriptions = 0;
    for (let i = 0; i < 24 && createdInscriptions < 30; i++) {
      const nombres = `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[i % LAST_NAMES.length]}`;
      const cedula = validCedulaFromSeed(i + 1);
      const telefono = `09${String(80000000 + i * 12345).slice(0, 8)}`;
      const correo = `seed.${i + 1}@endurance.test`;
      const categoria = i % 2 === 0 ? 'Hombres' : 'Mujeres';
      const talla = TALLAS[i % TALLAS.length];

      const res = await client.query<{ id: string }>(
        `INSERT INTO atletas (nombres, cedula, telefono, correo, categoria, talla, camiseta_entregada, notas)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (cedula) DO UPDATE SET nombres = EXCLUDED.nombres
         RETURNING id`,
        [nombres, cedula, telefono, correo, categoria, talla, i % 4 === 0, 'SEED_TEST']
      );
      const atletaId = res.rows[0].id;

      // Los primeros 6 atletas van en DOBLE RETO (12 inscripciones)
      const mods: ('100x100' | '50x100')[] =
        i < 6 ? ['100x100', '50x100'] : [i % 3 === 0 ? '50x100' : '100x100'];

      for (const mod of mods) {
        if (createdInscriptions >= 30) break;
        const precio = mod === '100x100' ? 15 : 10;
        const estado = ESTADOS[(i + createdInscriptions) % ESTADOS.length];
        const daysAgo = (i % 7);

        await client.query(
          `INSERT INTO inscripciones (atleta_id, modalidad, precio, estado_pago, created_at)
           VALUES ($1, $2, $3, $4, NOW() - ($5 || ' days')::interval)
           ON CONFLICT (atleta_id, modalidad) DO NOTHING`,
          [atletaId, mod, precio, estado, String(daysAgo)]
        );
        createdInscriptions++;
      }
    }

    await client.query('COMMIT');
    console.log(`Seed completado: ${createdInscriptions} inscripciones de prueba cargadas.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

async function clean() {
  const res = await pool.query(`DELETE FROM atletas WHERE notas = 'SEED_TEST'`);
  console.log(`Seed limpiado: ${res.rowCount} atletas de prueba eliminados.`);
  await pool.end();
}

const isClean = process.argv.includes('--clean');
(isClean ? clean() : seed()).catch((err) => {
  console.error('Error en seed:', err);
  process.exit(1);
});
