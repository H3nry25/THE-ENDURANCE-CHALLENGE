# Script para levantar Backend y Frontend en UNA sola terminal (Windows PowerShell)
$ErrorActionPreference = "Stop"

Write-Host "=== 100x100 The Endurance Challenge - Dev Launcher ===" -ForegroundColor Cyan

# 1. Verificar e iniciar PostgreSQL en puerto 5432 o 5433 si no está activo
$pgListening = Get-NetTCPConnection -LocalPort 5432,5433 -State Listen -ErrorAction SilentlyContinue
if (-not $pgListening) {
    Write-Host "PostgreSQL no está activo en el puerto 5432. Intentando iniciar..." -ForegroundColor Yellow
    $pgService = Get-Service -Name "*postgres*" -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($pgService) {
        try {
            Start-Service -Name $pgService.Name -ErrorAction Stop
        } catch {
            Write-Host "Solicitando permisos de administrador para iniciar $($pgService.Name)..." -ForegroundColor Yellow
            Start-Process powershell -Verb RunAs -ArgumentList "-Command", "Start-Service '$($pgService.Name)'" -Wait
        }
        Write-Host "Servicio $($pgService.Name) iniciado." -ForegroundColor Green
    } elseif (Get-Command docker -ErrorAction SilentlyContinue) {
        docker start endurance_pg 2>$null
        if ($LASTEXITCODE -ne 0) {
            docker run -d --name endurance_pg -e POSTGRES_USER=endurance_user -e POSTGRES_PASSWORD=change_this_strong_password -e POSTGRES_DB=endurance_db -p 5432:5432 postgres:17-alpine | Out-Null
        }
        Write-Host "Contenedor PostgreSQL iniciado en Docker." -ForegroundColor Green
    } else {
        Write-Host "ERROR: No se encontró PostgreSQL instalado ni Docker en este equipo." -ForegroundColor Red
        Write-Host "Instala PostgreSQL para Windows (https://www.postgresql.org/download/windows/) o Docker Desktop y vuelve a ejecutar este script." -ForegroundColor Yellow
        exit 1
    }
    Start-Sleep -Seconds 2
}

# 2. Verificar .env en backend
if (-not (Test-Path "backend\.env")) {
    Write-Host "Creando backend\.env desde .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" "backend\.env"
    (Get-Content "backend\.env") -replace "@postgres:5432", "@localhost:5432" | Set-Content "backend\.env"
}

# 2. Instalar dependencias si faltan
if (-not (Test-Path "backend\node_modules")) {
    Write-Host "Instalando dependencias del backend..." -ForegroundColor Yellow
    Push-Location backend
    npm install
    Pop-Location
}

if (-not (Test-Path "frontend\node_modules")) {
    Write-Host "Instalando dependencias del frontend..." -ForegroundColor Yellow
    Push-Location frontend
    npm install
    Pop-Location
}

# 3. Iniciar Backend y Frontend en segundo plano dentro de esta misma terminal
$root = $PWD.Path
Write-Host "Iniciando Backend (http://localhost:3000) y Frontend (http://localhost:5173)..." -ForegroundColor Green
Write-Host "Presiona Ctrl+C para detener ambos servicios." -ForegroundColor DarkGray

$backJob = Start-Job -ScriptBlock {
    param($dir)
    Set-Location "$dir\backend"
    npm run dev 2>&1
} -ArgumentList $root

$frontJob = Start-Job -ScriptBlock {
    param($dir)
    Set-Location "$dir\frontend"
    npm run dev 2>&1
} -ArgumentList $root

try {
    while ($true) {
        Receive-Job -Job $backJob -ErrorAction SilentlyContinue | ForEach-Object { Write-Host "[BACK] $_" -ForegroundColor Cyan }
        Receive-Job -Job $frontJob -ErrorAction SilentlyContinue | ForEach-Object { Write-Host "[FRONT] $_" -ForegroundColor Magenta }
        Start-Sleep -Milliseconds 300
    }
}
finally {
    Write-Host "`nDeteniendo servicios..." -ForegroundColor Yellow
    Stop-Job -Job $backJob, $frontJob -ErrorAction SilentlyContinue
    Remove-Job -Job $backJob, $frontJob -Force -ErrorAction SilentlyContinue
    Write-Host "Servicios detenidos." -ForegroundColor Green
}
