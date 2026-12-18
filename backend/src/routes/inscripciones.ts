import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { inscriptionSchema, MODALITY_PRICES, type Modalidad } from '../utils/validation.js';
import { broadcastSseEvent } from '../utils/sse.js';
import { invalidatePublicCache } from './publico.js';

const router = Router();

const publicPostLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Intenta de nuevo en unos minutos.' },
});

const formatMod = (m: Modalidad) => (m === '100x100' ? '100×100' : '50×100');

router.post('/', publicPostLimiter, async (req, res) => {
  const parsed = inscriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return res.status(400).json({
      error: firstIssue?.message || 'Datos de inscripción inválidos',
    });
  }

  const { nombres, cedula, telefono, correo, modalidades, categoria, talla } = parsed.data;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existingAthlete = await client.query<{ id: string }>(
      'SELECT id FROM atletas WHERE cedula = $1 FOR UPDATE',
      [cedula]
    );

    let atletaId: string;
    const isExistingAthlete = existingAthlete.rows.length > 0;

    if (isExistingAthlete) {
      atletaId = existingAthlete.rows[0].id;
      // Conservamos los datos originales del atleta sin sobrescribirlos.
    } else {
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO atletas (nombres, cedula, telefono, correo, categoria, talla)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [nombres, cedula, telefono, correo, categoria, talla]
      );
      atletaId = inserted.rows[0].id;
    }

    const existingInscriptions = await client.query<{ modalidad: Modalidad }>(
      `SELECT modalidad FROM inscripciones
       WHERE atleta_id = $1 AND eliminado_at IS NULL`,
      [atletaId]
    );
    const alreadyInscribed = new Set(existingInscriptions.rows.map((r) => r.modalidad));

    const toInsert: Modalidad[] = [];
    const duplicates: Modalidad[] = [];

    for (const mod of modalidades) {
      if (alreadyInscribed.has(mod)) {
        duplicates.push(mod);
      } else {
        toInsert.push(mod);
      }
    }

    if (toInsert.length === 0) {
      await client.query('ROLLBACK');
      const dupText = duplicates.map(formatMod).join(' y ');
      return res.status(409).json({
        error: `Ya estás inscrito en ${dupText}`,
      });
    }

    for (const mod of toInsert) {
      const precio = MODALITY_PRICES[mod];
      await client.query(
        `INSERT INTO inscripciones (atleta_id, modalidad, precio)
         VALUES ($1, $2, $3)`,
        [atletaId, mod, precio]
      );
    }

    await client.query('COMMIT');
    invalidatePublicCache();

    const total = toInsert.reduce((sum, m) => sum + MODALITY_PRICES[m], 0);
    const addedText = toInsert.map(formatMod).join(' y ');

    broadcastSseEvent('nueva_inscripcion', {
      modalidades: toInsert,
      timestamp: new Date().toISOString(),
    });

    const message = isExistingAthlete
      ? `Se agregó el reto ${addedText} a tu inscripción`
      : '¡Inscripción registrada con éxito!';

    return res.status(201).json({
      message,
      agregado: isExistingAthlete,
      modalidades: toInsert,
      total,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error en POST /api/inscripciones:', err);
    return res.status(500).json({ error: 'Error interno al procesar la inscripción' });
  } finally {
    client.release();
  }
});

export default router;
