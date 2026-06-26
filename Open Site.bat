@echo off
cd /d "%~dp0"
echo Opening the room...
start /B cmd /c "npx --yes serve . -l 3456"
timeout /t 3 /nobreak >nul
start http://localhost:3456/index.html
echo.
echo  Room:  http://localhost:3456/index.html
echo  Admin: http://localhost:3456/admin.html
echo  Keep this window open while testing. Close it when done.
pause
