@echo off
rem Starts the API (port 8000) and the website (port 5173) together. Sign in at http://localhost:5173
cd /d "%~dp0"
start "Agnes API" cmd /k php -S localhost:8000 -t public public/index.php
cd lms-frontend
start "Agnes Website" cmd /k npm run dev
