@echo off
cd /d "%~dp0"
title JURM - Local Web Server
where py >nul 2>&1
if %errorlevel%==0 (
  py -3 start_jurm.py
  goto done
)
where python >nul 2>&1
if %errorlevel%==0 (
  python start_jurm.py
  goto done
)
echo Python 3 was not found. Install Python 3 or run npm install and npm run dev in VS Code.
:done
pause
