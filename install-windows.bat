@echo off
title Instalador Directo - SlidesApp
setlocal

if exist "%~dp0package.json" if exist "%~dp0scripts\install-windows.ps1" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-windows.ps1"
  goto :check_error
)

echo Descargando la ultima version desde GitHub (rama main)...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference = 'Stop'; ^
   $dest = Join-Path $env:USERPROFILE 'SlidesApp'; ^
   $zip = Join-Path $env:TEMP 'slidesapp-main.zip'; ^
   $tmpExtract = Join-Path $env:TEMP 'slidesapp-extract'; ^
   Invoke-WebRequest -Uri 'https://github.com/Rubick05/Proyecto_web_rodriguez_condori/archive/refs/heads/main.zip' -OutFile $zip; ^
   if (Test-Path $tmpExtract) { Remove-Item $tmpExtract -Recurse -Force }; ^
   Expand-Archive -Path $zip -DestinationPath $tmpExtract -Force; ^
   $src = Join-Path $tmpExtract 'Proyecto_web_rodriguez_condori-main'; ^
   if (-not (Test-Path $dest)) { New-Item -ItemType Directory -Path $dest | Out-Null }; ^
   Get-ChildItem -Path $src -Force | ForEach-Object { Copy-Item -Path $_.FullName -Destination $dest -Recurse -Force }; ^
   Remove-Item $zip -Force -ErrorAction SilentlyContinue; ^
   Remove-Item $tmpExtract -Recurse -Force -ErrorAction SilentlyContinue; ^
   & (Join-Path $dest 'scripts\install-windows.ps1')"

:check_error
if %ERRORLEVEL% NEQ 0 (
  echo.
  echo Ocurrio un error durante la instalacion. Revisa los mensajes anteriores.
  pause
  exit /b %ERRORLEVEL%
)
