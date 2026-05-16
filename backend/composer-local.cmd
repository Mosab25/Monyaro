@echo off
setlocal
set "ROOT=%~dp0.."
set "PHP=%ROOT%\tools\php\php.exe"
set "COMPOSER=%~dp0composer.phar"
if not exist "%PHP%" (
  echo Portable PHP was not found at "%PHP%"
  exit /b 1
)
if not exist "%COMPOSER%" (
  echo Composer was not found at "%COMPOSER%"
  exit /b 1
)
pushd "%~dp0"
"%PHP%" "%COMPOSER%" %*
set "EXITCODE=%ERRORLEVEL%"
popd
exit /b %EXITCODE%
