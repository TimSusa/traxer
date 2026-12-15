@echo off
cd /d "%~dp0"
where bun >nul 2>nul
if errorlevel 1 (
  echo Traxer needs Bun 1.3+ - install it from https://bun.sh
  exit /b 1
)
start "" http://127.0.0.1:8787
bun server/index.ts
