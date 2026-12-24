@echo off
setlocal
echo Lance Spearman v0.2.0 - local Windows build and playtest
echo Requires an existing Unreal Engine 5.4 and Visual Studio 2022 C++ installation.
echo No game files will be published.
powershell.exe -NoLogo -NoProfile -File "%~dp0Scripts\Validate-Windows.ps1" -Play
set "LS_RESULT=%ERRORLEVEL%"
if not "%LS_RESULT%"=="0" echo No verified playtest. Check the message above and validation.log if it was created.
pause
exit /b %LS_RESULT%
