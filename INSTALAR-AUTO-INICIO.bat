@echo off
chcp 65001 >nul
title MiniDeck - Instalar auto-inicio
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
copy /Y "%~dp0INICIAR-OCULTO.vbs" "%STARTUP%\MiniDeck.vbs" >nul
if errorlevel 1 (
  echo No se pudo instalar el auto-inicio.
  pause
  exit /b 1
)
echo Auto-inicio instalado.
echo Se iniciara oculto al iniciar sesion en Windows.
echo.
echo Para quitarlo: ejecuta QUITAR-AUTO-INICIO.bat
pause

