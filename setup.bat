@echo off
REM ============================================================
REM  ProcessPilot AI - one-time SETUP for Windows
REM  Uses Python 3.13 explicitly via the py launcher.
REM ============================================================
echo.
echo ============================================================
echo  ProcessPilot AI - First-time setup
echo ============================================================
echo.

REM ---- Backend: Python venv + dependencies ----
echo [1/4] Creating Python virtual environment for backend...
cd backend
py -3.13 -m venv venv
if errorlevel 1 (
  echo.
  echo *** ERROR: Could not create venv with py -3.13
  echo *** Trying fallback: py -3 ...
  py -3 -m venv venv
  if errorlevel 1 (
    echo *** ERROR: Python 3 venv creation failed.
    echo *** Make sure Python 3.11+ is installed and on PATH.
    pause
    exit /b 1
  )
)
call venv\Scripts\activate.bat

echo [2/4] Upgrading pip...
python -m pip install --upgrade pip

echo [3/4] Installing backend dependencies (this takes 2-3 minutes)...
pip install -r requirements.txt
if errorlevel 1 (
  echo *** ERROR: pip install failed. See messages above.
  pause
  exit /b 1
)
cd ..

REM ---- Frontend: npm install ----
echo [4/4] Installing frontend dependencies (this takes 3-5 minutes)...
cd frontend
call npm install
if errorlevel 1 (
  echo.
  echo *** ERROR: npm install failed.
  pause
  exit /b 1
)
cd ..

echo.
echo ============================================================
echo  Setup complete!
echo ============================================================
echo.
echo  The .env files have already been created for you.
echo  The app will run WITHOUT the AI feature for now.
echo  (You can add your Anthropic API key later in backend\.env)
echo.
echo  NEXT: Double-click "start.bat" to launch the app.
echo.
pause
