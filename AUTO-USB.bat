@echo off
chcp 65001 >nul
title MiniDeck - Auto USB

set "ADB=adb"
where adb >nul 2>nul && set "ADB=adb"
if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" set "ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe"
if exist "%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe" set "ADB=%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe"
if exist "%~dp0platform-tools\adb.exe" set "ADB=%~dp0platform-tools\adb.exe"

echo Manteniendo conexion USB con el telefono (adb reverse)...
echo Cierra esta ventana para detener.
:loop
"%ADB%" reverse tcp:47823 tcp:47823 >nul 2>nul
timeout /t 10 /nobreak >nul
goto loop

