@echo off
cd /d "%~dp0"
echo.
echo  Opening Flipbook Admin in your browser...
echo  Keep this window open while you work.
echo  (Close it when you are done.)
echo.
start /B cmd /c "npx --yes serve . -l 3456"
timeout /t 4 /nobreak >nul
start http://localhost:3456/admin.html
echo.
echo  Admin dashboard: http://localhost:3456/admin.html
echo  (Use admin.html — /admin alone will also work after serve.json loads.)
pause
