@echo off
rem BG Matura - Setup. Double-click to run. The work is done by scripts\windows\setup.ps1.
rem PowerShell 7 is used when installed, otherwise Windows PowerShell 5.1 (part of Windows 10 and 11).
rem The execution policy is bypassed for this one process only; no system setting is changed.
setlocal
chcp 65001 >nul
set "BGM_PS=powershell.exe"
where pwsh.exe >nul 2>nul && set "BGM_PS=pwsh.exe"
%BGM_PS% -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\windows\setup.ps1" %*
set "BGM_EXIT=%ERRORLEVEL%"
if "%BGM_EXIT%"=="10" (
  call "%~dp0Start.bat"
  exit /b
)
if "%BGM_EXIT%"=="0" exit /b 0
if "%BGM_EXIT%"=="130" exit /b 130
echo.
echo   Setup did not finish. The messages above say why; press any key to close this window.
pause >nul
exit /b %BGM_EXIT%
