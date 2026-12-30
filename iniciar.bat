@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Instale o Node.js 20 ou mais novo em https://nodejs.org e abra este arquivo de novo. & pause & exit /b 1)
if not exist node_modules call npm install || (pause & exit /b 1)
start "" http://localhost:3210/painel.html
node servidor.js
pause
