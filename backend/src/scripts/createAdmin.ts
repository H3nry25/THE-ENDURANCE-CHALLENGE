import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const username = (await rl.question('Usuario admin: ')).trim();
    const password = (await rl.question('Contraseña (mín. 6 caracteres): ')).trim();

    if (!username || password.length < 6) {
      console.error('Usuario inválido o contraseña muy corta (mínimo 6 caracteres).');
      process.exit(1);
    }

    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO admins (username, password_hash)
       VALUES ($1, $2)
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [username, hash]
    );

    console.log(`Admin "${username}" creado/actualizado correctamente.`);
  } finally {
    rl.close();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Error al crear admin:', err);
  process.exit(1);
});
