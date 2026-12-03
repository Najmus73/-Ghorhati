@echo off
cd /d D:\Ghorhati
call pm2 describe ghorhati >nul 2>&1 || call pm2 start server.js --name ghorhati
timeout /t 2 >nul
start http://localhost:3001
