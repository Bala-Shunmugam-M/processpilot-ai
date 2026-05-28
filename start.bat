@echo off
REM ============================================================
REM  ProcessPilot AI - LAUNCH (run this every time)
REM ============================================================
echo.
echo ============================================================
echo  Starting ProcessPilot AI...
echo ============================================================
echo.
echo  Backend will open in one window.
echo  Frontend will open in another window and auto-launch your browser.
echo.
echo  Close both windows to stop the app.
echo  ------------------------------------------------------------
echo.

REM Sanity check: backend .env exists
if not exist "backend\.env" (
  echo *** ERROR: backend\.env not found.
  echo *** Copy backend\.env.example to backend\.env and add your API key.
  pause
  exit /b 1
)

REM Start backend in a new window
start "ProcessPilot Backend" cmd /k "cd backend && venv\Scripts\activate.bat && uvicorn server:app --host 0.0.0.0 --port 8000 --reload"

REM Wait 3 seconds for backend to spin up
timeout /t 3 /nobreak >nul

REM Start frontend in a new window (auto-opens browser at http://localhost:3000)
start "ProcessPilot Frontend" cmd /k "cd frontend && npm start"

echo.
echo  Two windows opened. The dashboard will appear in your browser shortly.
echo  If your browser doesn't open automatically, go to: http://localhost:3000
echo.
