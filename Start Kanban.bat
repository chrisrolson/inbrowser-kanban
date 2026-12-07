@echo off
title InBrowser Kanban - keep this window open
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 server.py %*
  goto end
)
where python >nul 2>nul
if %errorlevel%==0 (
  python server.py %*
  goto end
)
echo Could not find Python. Open a Command Prompt in this folder and run:  python server.py
:end
pause
