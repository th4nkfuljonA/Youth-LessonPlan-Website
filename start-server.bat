@echo off
echo ========================================
echo   Starting Lesson Plans Server
echo ========================================
echo.

cd /d "%~dp0"

REM Check if Node.js is available
node --version >nul 2>&1
if %errorlevel% == 0 (
    echo Node.js detected. Checking dependencies...
    echo.
    
    REM Check if node_modules exists
    if not exist "node_modules" (
        echo Installing dependencies...
        echo.
        call npm install
        if %errorlevel% neq 0 (
            echo.
            echo ERROR: Failed to install dependencies!
            echo Please run 'npm install' manually.
            pause
            goto :end
        )
    )
    
    echo Starting Node.js server...
    echo.
    echo Server will be available at: http://localhost:8000
    echo API endpoints available at: http://localhost:8000/api
    echo.
    echo Press Ctrl+C to stop the server
    echo.
    
    REM Start server and open browser
    timeout /t 2 /nobreak >nul
    start http://localhost:8000
    node server.js
    goto :end
)

REM If Node.js is not available
echo.
echo ERROR: Node.js was not found!
echo.
echo Please install Node.js from https://nodejs.org/
echo.
echo Node.js is required for PDF upload functionality and API endpoints.
echo.
pause
goto :end

:end
cd /d "%~dp0"
