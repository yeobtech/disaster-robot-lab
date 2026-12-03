@echo off
setlocal
cd /d "%~dp0so101-tabletop"
if /i "%~1"=="stop" (
  powershell -NoProfile -Command "$ErrorActionPreference='Stop'; $exe=(Resolve-Path '.venv/Scripts/python.exe').Path; $listener=Get-NetTCPConnection -State Listen -LocalPort 7860 -ErrorAction SilentlyContinue | Select-Object -First 1; if (!$listener) { Write-Output 'Server already stopped.'; exit }; $proc=Get-CimInstance Win32_Process -Filter ('ProcessId='+$listener.OwningProcess); $owner=Get-CimInstance Win32_Process -Filter ('ProcessId='+$proc.ParentProcessId); if ($owner.ExecutablePath -eq $exe -and $owner.CommandLine -match ' -m demo\.app$') { taskkill.exe /PID $owner.ProcessId /T /F } else { throw 'Port 7860 belongs to a different application.' }"
  exit /b
)
set "PYTHONUTF8=1"
set "HOST=0.0.0.0"
set "PORT=7860"
set "DEMO_MAX_SESSIONS=40"
echo Teacher: http://127.0.0.1:7860/
powershell -NoProfile -Command "Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.IPv4Address } | ForEach-Object { 'Students: http://' + $_.IPv4Address[0].IPAddress + ':7860/' }"
curl.exe --noproxy "*" -fsS --max-time 2 http://127.0.0.1:7860/health 2>nul | findstr /C:"max_sessions" >nul
if not errorlevel 1 (
  echo The simulator is already running.
  start "" http://127.0.0.1:7860/
  pause
  exit /b 0
)
if not exist ".venv\Scripts\python.exe" (
  uv venv --python 3.12 .venv
  if errorlevel 1 goto failed
)
".venv\Scripts\python.exe" -c "import mujoco, uvicorn, fastapi, gymnasium, websockets" 2>nul
if errorlevel 1 (
  uv pip install --python ".venv\Scripts\python.exe" -r demo\requirements.txt
  if errorlevel 1 goto failed
)
echo Keep this window open during class. Press Ctrl+C to stop.
".venv\Scripts\python.exe" -m demo.app
if not errorlevel 1 exit /b 0
:failed
echo Check the message above. First-time setup requires uv and an Internet connection.
pause
exit /b 1
