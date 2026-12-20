@echo off
chcp 65001 >nul
title MiniDeck
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js no esta instalado o no esta en PATH.
  echo Descargalo en https://nodejs.org
  echo.
  pause
  exit /b 1
)
echo Iniciando MiniDeck en http://127.0.0.1:47823
echo.
echo Para el movil por USB: ejecuta CONECTAR-USB.bat
echo.
node server.js
pause

