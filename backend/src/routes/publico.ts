import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool } from '../db.js';
import { addSseClient } from '../utils/sse.js';

const router = Router();

const publicGetLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas consultas. Intenta en unos segundos.' },
});

interface PublicAthleteItem {
  nombre: string;
  categoria: 'Hombres' | 'Mujeres';
  modalidad: '100x100' | '50x100';
  esDobleReto: boolean;
}

interface CachedResponse {
  expiresAt: number;
  data: {
    totalAtletas: number;
    metaInscritos: number;
    grupos: {
      '100x100_Hombres': PublicAthleteItem[];
      '100x100_Mujeres': PublicAthleteItem[];
      '50x100_Hombres': PublicAthleteItem[];
      '50x100_Mujeres': PublicAthleteItem[];
    };
  };
}

let cache: CachedResponse | null = null;
const CACHE_TTL_MS = 8000;

export function invalidatePublicCache() {
  cache = null;
}

router.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  res.write('event: connected\ndata: {"ok":true}\n\n');
  addSseClient(res);

  const keepAlive = setInterval(() => {
    res.write(': ping\n\n');
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAlive);
  });
});

function formatPublicName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Atleta';
  if (parts.length === 1) return parts[0];
  const firstName = parts[0];
  const lastInitial = parts[parts.length - 1][0]?.toUpperCase() || '';
  return lastInitial ? `${firstName} ${lastInitial}.` : firstName;
}

router.get('/inscritos', publicGetLimiter, async (_req, res) => {
  const now = Date.now();
  if (cache && cache.expiresAt > now) {
    res.setHeader('Cache-Control', 'public, max-age=8');
    return res.json(cache.data);
  }

  try {
    const { rows } = await pool.query<{
      atleta_id: string;
      nombres: string;
      categoria: 'Hombres' | 'Mujeres';
      modalidad: '100x100' | '50x100';
      es_doble_reto: boolean;
    }>(
      `SELECT atleta_id, nombres, categoria, modalidad, es_doble_reto
       FROM v_inscritos
       WHERE estado_pago <> 'cancelado'
       ORDER BY inscripcion_created_at DESC`
    );

    const uniqueAthletes = new Set<string>();
    const grupos: CachedResponse['data']['grupos'] = {
      '100x100_Hombres': [],
      '100x100_Mujeres': [],
      '50x100_Hombres': [],
      '50x100_Mujeres': [],
    };

    for (const row of rows) {
      uniqueAthletes.add(row.atleta_id);
      const key = `${row.modalidad}_${row.categoria}` as keyof typeof grupos;
      if (grupos[key]) {
        grupos[key].push({
          nombre: formatPublicName(row.nombres),
          categoria: row.categoria,
          modalidad: row.modalidad,
          esDobleReto: Boolean(row.es_doble_reto),
        });
      }
    }

    const data = {
      totalAtletas: uniqueAthletes.size,
      metaInscritos: Number(process.env.META_INSCRITOS) || 100,
      grupos,
    };

    cache = { expiresAt: now + CACHE_TTL_MS, data };
    res.setHeader('Cache-Control', 'public, max-age=8');
    return res.json(data);
  } catch (err) {
    console.error('Error en GET /api/publico/inscritos:', err);
    return res.status(500).json({ error: 'No se pudo cargar la lista de inscritos' });
  }
});

export default router;
