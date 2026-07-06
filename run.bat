@echo off
REM ============================================================
REM  Run Pawan Tiwari's portfolio locally
REM  Starts a local web server and opens the site in your browser.
REM ============================================================

setlocal
cd /d "%~dp0"

set PORT=8000
set URL=http://localhost:%PORT%/index.html

echo.
echo   Starting portfolio at %URL%
echo   Press Ctrl+C to stop the server.
echo.

REM --- Try Python 3 (py launcher) ---
where py >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" "%URL%"
    py -3 -m http.server %PORT%
    goto :eof
)

REM --- Try plain "python" ---
where python >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" "%URL%"
    python -m http.server %PORT%
    goto :eof
)

REM --- Try Node's npx serve ---
where npx >nul 2>nul
if %ERRORLEVEL%==0 (
    start "" "http://localhost:%PORT%"
    npx --yes serve -l %PORT% .
    goto :eof
)

REM --- No server available: just open the file directly ---
echo   No Python or Node found - opening index.html directly.
echo   (Some features work best over a local server.)
start "" "%~dp0index.html"

endlocal
