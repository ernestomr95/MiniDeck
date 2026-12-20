@echo off
chcp 65001 >nul
title MiniDeck - Conectar USB

set "ADB=adb"
where adb >nul 2>nul && set "ADB=adb"
if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" set "ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"
if exist "%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe" set "ADB=%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe"
if exist "%~dp0platform-tools\adb.exe" set "ADB=%~dp0platform-tools\adb.exe"

echo Conectando telefono por USB (adb reverse)...
"%ADB%" reverse tcp:47823 tcp:47823
if errorlevel 1 (
  echo.
  echo No se pudo conectar. Revisa:
  echo  - El telefono esta conectado por USB
  echo  - La depuracion USB esta activada
  echo  - ADB (Android Platform Tools) esta instalado
  echo.
  pause
  exit /b 1
)

echo.
echo OK. En el movil abre: http://127.0.0.1:47823
echo (deja el USB conectado)
echo.
pause

