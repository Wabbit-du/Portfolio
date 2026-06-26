@echo off
cd /d "%~dp0"
echo Opening your content folder...
echo.
echo  Edit:
echo    flipbooks\              - practice archive flipbooks (see README inside)
echo    content\site.json       - your name, links
echo.
start "" "%~dp0content"
start "" "%~dp0content\README.md"
pause
