import { Router } from 'express';
import { pool } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { addSseClient } from '../utils/sse.js';

const router = Router();
router.use(requireAuth);

// SSE en tiempo real (protegido con JWT)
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
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
  });
});

// KPIs, gráficos, logística y alertas
router.get('/kpis', async (_req, res) => {
  try {
    const [
      summaryRes,
      modalityDistRes,
      genderRes,
      shirtsRes,
      moneyRes,
      recentRes,
      dailyRes,
      crossRes,
      repeatedPhonesRes,
    ] = await Promise.all([
      pool.query<{ atletas_unicos: string; total_inscripciones: string }>(`
        SELECT
          COUNT(DISTINCT atleta_id) FILTER (WHERE estado_pago <> 'cancelado') AS atletas_unicos,
          COUNT(*) FILTER (WHERE estado_pago <> 'cancelado') AS total_inscripciones
        FROM v_inscritos
      `),
      pool.query<{ tipo: string; cantidad: string }>(`
        WITH per_athlete AS (
          SELECT
            atleta_id,
            BOOL_OR(modalidad = '100x100') AS has_100,
            BOOL_OR(modalidad = '50x100') AS has_50
          FROM v_inscritos
          WHERE estado_pago <> 'cancelado'
          GROUP BY atleta_id
        )
        SELECT
          CASE
            WHEN has_100 AND has_50 THEN 'ambas'
            WHEN has_100 THEN 'solo_100x100'
            ELSE 'solo_50x100'
          END AS tipo,
          COUNT(*) AS cantidad
        FROM per_athlete
        GROUP BY 1
      `),
      pool.query<{ categoria: string; cantidad: string }>(`
        SELECT categoria, COUNT(DISTINCT atleta_id) AS cantidad
        FROM v_inscritos
        WHERE estado_pago <> 'cancelado'
        GROUP BY categoria
      `),
      pool.query<{ talla: string; total: string; pendientes: string }>(`
        SELECT
          talla,
          COUNT(DISTINCT atleta_id) AS total,
          COUNT(DISTINCT atleta_id) FILTER (WHERE camiseta_entregada = FALSE) AS pendientes
        FROM v_inscritos
        WHERE estado_pago <> 'cancelado'
        GROUP BY talla
      `),
      pool.query<{ esperado: string; cobrado: string; pendiente: string; cancelado: string }>(`
        SELECT
          COALESCE(SUM(precio) FILTER (WHERE estado_pago <> 'cancelado'), 0) AS esperado,
          COALESCE(SUM(precio) FILTER (WHERE estado_pago = 'pagado'), 0) AS cobrado,
          COALESCE(SUM(precio) FILTER (WHERE estado_pago = 'pendiente'), 0) AS pendiente,
          COALESCE(SUM(precio) FILTER (WHERE estado_pago = 'cancelado'), 0) AS cancelado
        FROM v_inscritos
      `),
      pool.query<{ hoy: string; ultimos_7_dias: string }>(`
        SELECT
          COUNT(*) FILTER (
            WHERE estado_pago <> 'cancelado'
              AND (inscripcion_created_at AT TIME ZONE 'America/Guayaquil')::date =
                  (NOW() AT TIME ZONE 'America/Guayaquil')::date
          ) AS hoy,
          COUNT(*) FILTER (
            WHERE estado_pago <> 'cancelado'
              AND (inscripcion_created_at AT TIME ZONE 'America/Guayaquil')::date >=
                  ((NOW() AT TIME ZONE 'America/Guayaquil')::date - INTERVAL '6 days')
          ) AS ultimos_7_dias
        FROM v_inscritos
      `),
      pool.query<{ fecha: string; cantidad: string }>(`
        SELECT
          TO_CHAR((inscripcion_created_at AT TIME ZONE 'America/Guayaquil')::date, 'YYYY-MM-DD') AS fecha,
          COUNT(*) AS cantidad
        FROM v_inscritos
        WHERE estado_pago <> 'cancelado'
        GROUP BY 1
        ORDER BY 1 ASC
      `),
      pool.query<{ modalidad: string; categoria: string; cantidad: string }>(`
        SELECT modalidad, categoria, COUNT(*) AS cantidad
        FROM v_inscritos
        WHERE estado_pago <> 'cancelado'
        GROUP BY modalidad, categoria
      `),
      pool.query<{ telefono: string; cedulas: string[] }>(`
        SELECT telefono, ARRAY_AGG(DISTINCT cedula) AS cedulas
        FROM atletas
        WHERE eliminado_at IS NULL
        GROUP BY telefono
        HAVING COUNT(DISTINCT cedula) > 1
      `),
    ]);

    const modMap = { solo_100x100: 0, solo_50x100: 0, ambas: 0 };
    for (const r of modalityDistRes.rows) {
      modMap[r.tipo as keyof typeof modMap] = Number(r.cantidad);
    }

    const genderMap = { Hombres: 0, Mujeres: 0 };
    for (const r of genderRes.rows) {
      genderMap[r.categoria as keyof typeof genderMap] = Number(r.cantidad);
    }

    let camisetasPorEntregar = 0;
    const tallasResumen: Record<string, { total: number; pendientes: number }> = {
      XS: { total: 0, pendientes: 0 },
      S: { total: 0, pendientes: 0 },
      M: { total: 0, pendientes: 0 },
      L: { total: 0, pendientes: 0 },
      XL: { total: 0, pendientes: 0 },
    };
    for (const r of shirtsRes.rows) {
      const pend = Number(r.pendientes);
      camisetasPorEntregar += pend;
      if (tallasResumen[r.talla]) {
        tallasResumen[r.talla] = { total: Number(r.total), pendientes: pend };
      }
    }

    // Días para el cierre (25 dic en America/Guayaquil)
    const nowGuayaquil = new Date(
      new Date().toLocaleString('en-US', { timeZone: 'America/Guayaquil' })
    );
    const closeDate = new Date(nowGuayaquil.getFullYear(), 11, 25, 23, 59, 59);
    const diffDays = Math.max(
      0,
      Math.ceil((closeDate.getTime() - nowGuayaquil.getTime()) / (1000 * 60 * 60 * 24))
    );

    // Acumulado diario
    let acumulado = 0;
    const porDia = dailyRes.rows.map((r) => {
      const cant = Number(r.cantidad);
      acumulado += cant;
      return { fecha: r.fecha, cantidad: cant, acumulado };
    });

    const money = moneyRes.rows[0];

    res.json({
      atletasUnicos: Number(summaryRes.rows[0]?.atletas_unicos || 0),
      totalInscripciones: Number(summaryRes.rows[0]?.total_inscripciones || 0),
      modalidades: modMap,
      categorias: genderMap,
      camisetasPorEntregar,
      tallasResumen,
      dinero: {
        esperado: Number(money?.esperado || 0),
        cobrado: Number(money?.cobrado || 0),
        pendiente: Number(money?.pendiente || 0),
        cancelado: Number(money?.cancelado || 0),
      },
      hoy: Number(recentRes.rows[0]?.hoy || 0),
      ultimos7Dias: Number(recentRes.rows[0]?.ultimos_7_dias || 0),
      diasParaCierre: diffDays,
      porDia,
      cruceModalidadCategoria: crossRes.rows.map((r) => ({
        modalidad: r.modalidad,
        categoria: r.categoria,
        cantidad: Number(r.cantidad),
      })),
      alertasTelefonosRepetidos: repeatedPhonesRes.rows,
    });
  } catch (err) {
    console.error('Error en GET /api/admin/kpis:', err);
    res.status(500).json({ error: 'Error al cargar KPIs' });
  }
});

// Vista "Por categoría" (4 grupos + cancelados aparte)
router.get('/por-categoria', async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        inscripcion_id,
        atleta_id,
        nombres,
        cedula,
        telefono,
        talla,
        categoria,
        modalidad,
        precio,
        estado_pago,
        camiseta_entregada,
        es_doble_reto,
        inscripcion_created_at
      FROM v_inscritos
      ORDER BY inscripcion_created_at DESC
    `);

    const grupos: Record<string, typeof rows> = {
      '100x100_Hombres': [],
      '100x100_Mujeres': [],
      '50x100_Hombres': [],
      '50x100_Mujeres': [],
    };
    const cancelados: typeof rows = [];

    for (const row of rows) {
      if (row.estado_pago === 'cancelado') {
        cancelados.push(row);
        continue;
      }
      const key = `${row.modalidad}_${row.categoria}`;
      if (grupos[key]) {
        grupos[key].push(row);
      }
    }

    res.json({ grupos, cancelados });
  } catch (err) {
    console.error('Error en GET /api/admin/por-categoria:', err);
    res.status(500).json({ error: 'Error al cargar grupos por categoría' });
  }
});

// Tabla completa con búsqueda, filtros, orden y paginación
router.get('/inscripciones', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const modalidad = typeof req.query.modalidad === 'string' ? req.query.modalidad : '';
    const categoria = typeof req.query.categoria === 'string' ? req.query.categoria : '';
    const talla = typeof req.query.talla === 'string' ? req.query.talla : '';
    const estadoPago = typeof req.query.estado_pago === 'string' ? req.query.estado_pago : '';
    const dobleReto = req.query.doble_reto === 'true';

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 25));
    const offset = (page - 1) * limit;

    const allowedSort: Record<string, string> = {
      fecha: 'inscripcion_created_at',
      nombres: 'nombres',
      modalidad: 'modalidad',
      categoria: 'categoria',
      talla: 'talla',
      estado_pago: 'estado_pago',
      precio: 'precio',
    };
    const sortCol = allowedSort[String(req.query.sort || 'fecha')] || 'inscripcion_created_at';
    const sortDir = req.query.dir === 'asc' ? 'ASC' : 'DESC';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (search) {
      const tokens = search.split(/\s+/).filter(Boolean);
      for (const token of tokens) {
        const norm = token.toLowerCase();
        if (norm === 'doble' || norm === 'reto' || norm === 'doble_reto') {
          conditions.push(`es_doble_reto = TRUE`);
          continue;
        }
        params.push(`%${token}%`);
        const p = `$${params.length}`;
        conditions.push(
          `(
            unaccent(lower(nombres)) ILIKE unaccent(lower(${p}))
            OR cedula ILIKE ${p}
            OR telefono ILIKE ${p}
            OR unaccent(lower(COALESCE(correo, ''))) ILIKE unaccent(lower(${p}))
            OR unaccent(lower(categoria)) ILIKE unaccent(lower(${p}))
            OR lower(modalidad) ILIKE lower(${p})
            OR lower(talla) ILIKE lower(${p})
            OR lower(estado_pago) ILIKE lower(${p})
            OR unaccent(lower(COALESCE(notas, ''))) ILIKE unaccent(lower(${p}))
          )`
        );
      }
    }
    if (modalidad) {
      params.push(modalidad);
      conditions.push(`modalidad = $${params.length}`);
    }
    if (categoria) {
      params.push(categoria);
      conditions.push(`categoria = $${params.length}`);
    }
    if (talla) {
      params.push(talla);
      conditions.push(`talla = $${params.length}`);
    }
    if (estadoPago) {
      params.push(estadoPago);
      conditions.push(`estado_pago = $${params.length}`);
    }
    if (dobleReto) {
      conditions.push(`es_doble_reto = TRUE`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await pool.query<{
      total: string;
      dinero: string;
      doble_reto: string;
    }>(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(precio) FILTER (WHERE estado_pago <> 'cancelado'), 0) AS dinero,
         COUNT(*) FILTER (WHERE es_doble_reto = TRUE) AS doble_reto
       FROM v_inscritos ${whereClause}`,
      params
    );
    const total = Number(countRes.rows[0]?.total || 0);
    const dineroFiltrado = Number(countRes.rows[0]?.dinero || 0);
    const dobleRetoFiltrado = Number(countRes.rows[0]?.doble_reto || 0);

    params.push(limit, offset);
    const dataRes = await pool.query(
      `SELECT * FROM v_inscritos ${whereClause}
       ORDER BY ${sortCol} ${sortDir}
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      items: dataRes.rows,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      summary: {
        totalFiltrado: total,
        dineroFiltrado,
        dobleRetoFiltrado,
      },
    });
  } catch (err) {
    console.error('Error en GET /api/admin/inscripciones:', err);
    res.status(500).json({ error: 'Error al listar inscripciones' });
  }
});

// Lista de eliminados (borrado lógico)
router.get('/eliminados', async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        i.id AS inscripcion_id,
        i.atleta_id,
        i.modalidad,
        i.precio,
        i.estado_pago,
        i.eliminado_at AS inscripcion_eliminado_at,
        a.nombres,
        a.cedula,
        a.telefono,
        a.categoria,
        a.talla,
        a.eliminado_at AS atleta_eliminado_at
      FROM inscripciones i
      JOIN atletas a ON a.id = i.atleta_id
      WHERE i.eliminado_at IS NOT NULL OR a.eliminado_at IS NOT NULL
      ORDER BY COALESCE(i.eliminado_at, a.eliminado_at) DESC
    `);
    res.json({ items: rows });
  } catch (err) {
    console.error('Error en GET /api/admin/eliminados:', err);
    res.status(500).json({ error: 'Error al cargar eliminados' });
  }
});

// Cambiar estado de pago de una inscripción
router.patch('/inscripciones/:id/pago', async (req, res) => {
  const { id } = req.params;
  const { estado_pago } = req.body || {};
  if (!['pendiente', 'pagado', 'cancelado'].includes(estado_pago)) {
    return res.status(400).json({ error: 'Estado de pago inválido' });
  }
  try {
    const result = await pool.query(
      `UPDATE inscripciones SET estado_pago = $1 WHERE id = $2 AND eliminado_at IS NULL RETURNING id`,
      [estado_pago, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Inscripción no encontrada' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Error en PATCH /inscripciones/:id/pago:', err);
    return res.status(500).json({ error: 'Error al actualizar estado de pago' });
  }
});

// Borrado lógico de inscripción
router.delete('/inscripciones/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `UPDATE inscripciones SET eliminado_at = NOW() WHERE id = $1 AND eliminado_at IS NULL RETURNING id`,
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Inscripción no encontrada' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Error en DELETE /inscripciones/:id:', err);
    return res.status(500).json({ error: 'Error al eliminar inscripción' });
  }
});

// Restaurar inscripción
router.post('/inscripciones/:id/restaurar', async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const ins = await client.query<{ atleta_id: string }>(
      `UPDATE inscripciones SET eliminado_at = NULL WHERE id = $1 RETURNING atleta_id`,
      [id]
    );
    if (ins.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Inscripción no encontrada' });
    }
    await client.query(`UPDATE atletas SET eliminado_at = NULL WHERE id = $1`, [
      ins.rows[0].atleta_id,
    ]);
    await client.query('COMMIT');
    return res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error en POST /inscripciones/:id/restaurar:', err);
    return res.status(500).json({ error: 'Error al restaurar inscripción' });
  } finally {
    client.release();
  }
});

// Editar atleta (datos, talla, notas, camiseta_entregada)
router.patch('/atletas/:id', async (req, res) => {
  const { id } = req.params;
  const { nombres, telefono, correo, categoria, talla, camiseta_entregada, notas } = req.body || {};

  try {
    const result = await pool.query(
      `UPDATE atletas
       SET
         nombres = COALESCE($1, nombres),
         telefono = COALESCE($2, telefono),
         correo = COALESCE($3, correo),
         categoria = COALESCE($4, categoria),
         talla = COALESCE($5, talla),
         camiseta_entregada = COALESCE($6, camiseta_entregada),
         notas = COALESCE($7, notas)
       WHERE id = $8 AND eliminado_at IS NULL
       RETURNING id`,
      [
        nombres ?? null,
        telefono ?? null,
        correo ?? null,
        categoria ?? null,
        talla ?? null,
        typeof camiseta_entregada === 'boolean' ? camiseta_entregada : null,
        notas ?? null,
        id,
      ]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Atleta no encontrado' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Error en PATCH /atletas/:id:', err);
    return res.status(500).json({ error: 'Error al actualizar atleta' });
  }
});

// Borrado lógico de atleta y sus inscripciones
router.delete('/atletas/:id', async (req, res) => {
  const { id } = req.params;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`UPDATE atletas SET eliminado_at = NOW() WHERE id = $1`, [id]);
    await client.query(`UPDATE inscripciones SET eliminado_at = NOW() WHERE atleta_id = $1`, [id]);
    await client.query('COMMIT');
    return res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error en DELETE /atletas/:id:', err);
    return res.status(500).json({ error: 'Error al eliminar atleta' });
  } finally {
    client.release();
  }
});

export default router;
