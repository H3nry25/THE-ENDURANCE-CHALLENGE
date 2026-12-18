CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS atletas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  nombres TEXT NOT NULL,
  cedula VARCHAR(10) NOT NULL UNIQUE,
  telefono VARCHAR(10) NOT NULL,
  correo TEXT,
  categoria VARCHAR(10) NOT NULL CHECK (categoria IN ('Hombres', 'Mujeres')),
  talla VARCHAR(5) NOT NULL CHECK (talla IN ('XS', 'S', 'M', 'L', 'XL')),
  camiseta_entregada BOOLEAN NOT NULL DEFAULT FALSE,
  notas TEXT,
  eliminado_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS inscripciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  atleta_id UUID NOT NULL REFERENCES atletas(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  modalidad VARCHAR(10) NOT NULL CHECK (modalidad IN ('100x100', '50x100')),
  precio NUMERIC(10, 2) NOT NULL CHECK (precio IN (10, 15)),
  estado_pago VARCHAR(15) NOT NULL DEFAULT 'pendiente' CHECK (estado_pago IN ('pendiente', 'pagado', 'cancelado')),
  eliminado_at TIMESTAMPTZ,
  UNIQUE (atleta_id, modalidad)
);

CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_atletas_cedula ON atletas(cedula);
CREATE INDEX IF NOT EXISTS idx_atletas_telefono ON atletas(telefono);
CREATE INDEX IF NOT EXISTS idx_atletas_eliminado_at ON atletas(eliminado_at);

CREATE INDEX IF NOT EXISTS idx_inscripciones_created_at ON inscripciones(created_at);
CREATE INDEX IF NOT EXISTS idx_inscripciones_modalidad ON inscripciones(modalidad);
CREATE INDEX IF NOT EXISTS idx_inscripciones_estado_pago ON inscripciones(estado_pago);
CREATE INDEX IF NOT EXISTS idx_inscripciones_eliminado_at ON inscripciones(eliminado_at);

CREATE OR REPLACE VIEW v_inscritos AS
SELECT
  i.id AS inscripcion_id,
  i.atleta_id,
  i.created_at AS inscripcion_created_at,
  i.modalidad,
  i.precio,
  i.estado_pago,
  a.created_at AS atleta_created_at,
  a.nombres,
  a.cedula,
  a.telefono,
  a.correo,
  a.categoria,
  a.talla,
  a.camiseta_entregada,
  a.notas,
  (
    SELECT COUNT(*) > 1
    FROM inscripciones i2
    WHERE i2.atleta_id = a.id
      AND i2.eliminado_at IS NULL
      AND i2.estado_pago <> 'cancelado'
  ) AS es_doble_reto
FROM inscripciones i
JOIN atletas a ON a.id = i.atleta_id
WHERE i.eliminado_at IS NULL
  AND a.eliminado_at IS NULL;
