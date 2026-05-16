@echo off
setlocal
set "ROOT=%~dp0.."
set "PHP=%ROOT%\tools\php\php.exe"
if not exist "%PHP%" (
  echo Portable PHP was not found at "%PHP%"
  exit /b 1
)
echo Starting Monyaro backend on http://localhost:8000
echo Keep this terminal open while using the app.
"%PHP%" -S localhost:8000 -t "%~dp0"
