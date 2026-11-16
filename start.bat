@echo off
title Lutwama Metal Works - E-Commerce System
cd /d "%~dp0"

echo ===================================================
echo   Starting Lutwama Metal Works E-Commerce System
echo ===================================================
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5000
echo Admin:    http://localhost:5173/admin  (password: see first-run message below)
echo ===================================================
echo.

start "" http://localhost:5173
cmd.exe /c "npm.cmd run dev"

pause
