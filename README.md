# 100×100 THE ENDURANCE CHALLENGE

Plataforma de inscripciones y panel administrativo en tiempo real con **React + TypeScript + Vite**, **Express + PostgreSQL** (`pg`).

---

## 1. Instalar PostgreSQL

### Windows
1. Descarga el instalador oficial desde [postgresql.org/download/windows](https://www.postgresql.org/download/windows/).
2. Durante la instalación, define una contraseña para el usuario `postgres` y deja el puerto por defecto `5432`.
3. Abre **SQL Shell (psql)** o PowerShell y verifica:
   ```powershell
   psql -U postgres
   ```

### Ubuntu / Debian
```bash
sudo apt update
sudo apt install -y postgresql postgresql-contrib
sudo systemctl enable --now postgresql
sudo -u postgres psql
```

---

## 2. Crear base de datos y usuario en `psql`

Dentro de `psql`:
```sql
CREATE USER endurance_user WITH PASSWORD 'tu_clave_segura';
CREATE DATABASE endurance100 OWNER endurance_user;
\q
```
*(Si prefieres usar el usuario `postgres` directamente en desarrollo, solo crea la base `CREATE DATABASE endurance100;`.)*

---

## 3. Configurar `.env`

Edita el archivo `.env` en la raíz del proyecto y coloca tu contraseña real de PostgreSQL en `DATABASE_URL`:
```env
DATABASE_URL=postgres://postgres:TU_CLAVE@localhost:5432/endurance100
```

---

## 4. Instalar dependencias, migrar y crear admin

En la raíz del proyecto:
```powershell
npm --prefix backend install
npm --prefix frontend install
npm run migrate
npm run crear-admin
```

### Cargar datos de prueba (opcional)
```powershell
# Carga 30 inscripciones de prueba (incluyendo atletas en doble reto)
npm run seed

# Elimina los datos de prueba
npm run seed:limpiar
```

---

## 5. Arrancar en desarrollo

Un solo comando levanta backend (`http://localhost:3000`) y frontend (`http://localhost:5173`):
```powershell
npm run dev
```

- **Landing pública**: `http://localhost:5173`
- **Panel administrativo**: `http://localhost:5173/admin`
