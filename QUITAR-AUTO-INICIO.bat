@echo off
chcp 65001 >nul
title MiniDeck - Quitar auto-inicio
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
if exist "%STARTUP%\MiniDeck.vbs" del "%STARTUP%\MiniDeck.vbs"
echo Auto-inicio quitado.
pause

