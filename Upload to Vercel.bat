@echo off
cd /d "%~dp0"
echo.
echo  ============================================
echo   Upload flipbook to Vercel
echo  ============================================
echo.
echo  First time: your browser will open to log in.
echo  Questions: press Enter for defaults, or N for "no".
echo.
echo  When finished, copy the https://....vercel.app link.
echo.
pause
npx --yes vercel --prod
echo.
echo  Done. Test: YOUR-LINK/viewer.html?book=2026-06^&embed=1
echo.
pause
