@echo off
title Instalador - Aplicacion Web de Presentaciones
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\install-windows.ps1"
if %ERRORLEVEL% NEQ 0 (
  echo.
  echo Ocurrio un error durante la instalacion. Revisa los mensajes anteriores.
  pause
)
