$ErrorActionPreference = 'Stop'
$RootDir = Split-Path -Parent $PSScriptRoot
Set-Location $RootDir

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Instalador Directo para Windows - SlidesApp" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# 1. Verificar Node.js (o instalar con winget si falta)
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  Write-Host "[1/4] Node.js no detectado. Intentando instalar Node.js LTS con winget..." -ForegroundColor Yellow
  $winget = Get-Command winget -ErrorAction SilentlyContinue
  if ($winget) {
    winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
  } else {
    Write-Host "Descarga e instala Node.js 22 LTS desde https://nodejs.org y vuelve a ejecutar este instalador." -ForegroundColor Red
    exit 1
  }
}

$nodeVersion = node -v
Write-Host "[1/4] Node.js detectado: $nodeVersion" -ForegroundColor Green

# 2. Instalar dependencias
Write-Host "[2/4] Instalando dependencias del proyecto..." -ForegroundColor Cyan
if (Test-Path "package-lock.json") {
  npm.cmd ci
} else {
  npm.cmd install
}

# 3. Preparar .env.local si no existe
if (-not (Test-Path ".env.local") -and (Test-Path ".env.example")) {
  Copy-Item ".env.example" ".env.local"
  Write-Host "[3/4] Archivo .env.local creado desde .env.example (modo local listo; completa tus llaves si usaras Neon/Cloudinary)." -ForegroundColor Yellow
} else {
  Write-Host "[3/4] Configuracion .env.local verificada." -ForegroundColor Green
}

# 4. Compilar para verificar instalacion
Write-Host "[4/4] Compilando aplicacion..." -ForegroundColor Cyan
npm.cmd run build

Write-Host ""
Write-Host "Instalacion completada con exito." -ForegroundColor Green
$launch = Read-Host "Deseas iniciar la aplicacion ahora? (S/N)"
if ($launch -match '^[sSyY]') {
  Start-Process "http://localhost:5173"
  npm.cmd run dev:full
}
