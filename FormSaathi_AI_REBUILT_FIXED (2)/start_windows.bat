@echo off
setlocal
cd /d "%~dp0"
where docker >nul 2>nul
if errorlevel 1 (
 echo Docker Desktop is required. Install it from https://www.docker.com/products/docker-desktop/
 pause
 exit /b 1
)
docker info >nul 2>nul
if errorlevel 1 (
 echo Docker is installed but not running. Open Docker Desktop and wait until it says Running.
 pause
 exit /b 1
)
echo Starting FormSaathi AI. The first run may download several GB of images and the AI model.
docker compose up --build
pause
