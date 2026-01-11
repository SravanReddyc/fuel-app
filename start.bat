@echo off
echo ========================================
echo Invoice PDF Generator - Starting...
echo ========================================
echo.

if not exist "node_modules\" (
    echo Installing backend dependencies...
    call npm install
)

if not exist "client\node_modules\" (
    echo Installing frontend dependencies...
    cd client
    call npm install
    cd ..
)

if not exist ".env" (
    echo Creating .env file...
    copy .env.example .env
)

echo.
echo Starting application...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.

npm run dev
