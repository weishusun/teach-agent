$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (Test-Path .build-tools/PyInstaller) { $env:PYTHONPATH = (Resolve-Path .build-tools).Path }
$env:PYINSTALLER_CONFIG_DIR = Join-Path $PSScriptRoot 'build/cache'
python -m PyInstaller --noconfirm --clean --onefile --windowed --name Zhiyu --icon 'ui\zhiyu.ico' --distpath . --add-data 'ui;ui' --add-data 'skills;skills' --exclude-module numpy --exclude-module tkinter --exclude-module PIL.ImageQt app.py
exit $LASTEXITCODE
