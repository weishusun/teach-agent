@echo off
cd /d "%~dp0"
if exist "Zhiyu.exe" (
 start "" "Zhiyu.exe"
) else if exist "dist\Zhiyu\Zhiyu.exe" (
 start "" "dist\Zhiyu\Zhiyu.exe"
) else (
 start "" pythonw app.py
)
