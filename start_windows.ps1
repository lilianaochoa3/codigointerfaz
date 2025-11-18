<#
 Script para Windows (PowerShell) que imita start.sh:
 - Crea/usa un entorno virtual venv_win
 - Instala dependencias desde requirements.txt (solo la primera vez)
 - Levanta el backend (backend/app.py) en una nueva ventana
 - Abre frontend/index.html en el navegador predeterminado
#>

$ErrorActionPreference = 'Stop'

# Ir a la carpeta donde está este script
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

Write-Host "Sistema de Escaneo QR - Almacen"
Write-Host "=================================="
Write-Host ""

# Rutas
$venvPath     = Join-Path $scriptDir 'venv_win'
$venvPython   = Join-Path $venvPath 'Scripts\\python.exe'
$requirements = Join-Path $scriptDir 'requirements.txt'
$backendDir   = Join-Path $scriptDir 'backend'
$backendApp   = 'app.py'
$frontendHtml = Join-Path (Join-Path $scriptDir 'frontend') 'index.html'
$dataDir      = Join-Path $scriptDir 'data'

# Crear entorno virtual si no existe
if (-not (Test-Path $venvPath)) {
    Write-Host "Creando entorno virtual venv_win..."
    python -m venv $venvPath

    if (-not (Test-Path $venvPython)) {
        Write-Error "No se encontro $venvPython despues de crear el entorno virtual. Revisa que Python este instalado correctamente."
        exit 1
    }

    if (Test-Path $requirements) {
        Write-Host "Instalando dependencias desde requirements.txt..."
        & $venvPython -m pip install -r $requirements
        Write-Host "Dependencias instaladas"
    }
    Write-Host ""
} else {
    Write-Host "Usando entorno virtual existente venv_win."
}

# Asegurar carpeta data
if (-not (Test-Path $dataDir)) {
    New-Item -ItemType Directory -Path $dataDir | Out-Null
}

# Iniciar backend Flask en una nueva ventana
if (-not (Test-Path $backendDir)) {
    Write-Error "No se encontro la carpeta 'backend'."
    exit 1
}

if (-not (Test-Path (Join-Path $backendDir $backendApp))) {
    Write-Error "No se encontro backend/app.py."
    exit 1
}

Write-Host "Iniciando servidor Flask..."
Write-Host "La API estara disponible en: http://localhost:8000"

Start-Process -FilePath $venvPython -ArgumentList $backendApp -WorkingDirectory $backendDir

# Abrir frontend
if (Test-Path $frontendHtml) {
    Write-Host "Abriendo interfaz web (frontend/index.html)..."
    Start-Process $frontendHtml
} else {
    Write-Host "No se encontro frontend/index.html; solo se inicio el backend."
}

Write-Host "" 
Write-Host "Cierra la ventana del backend para detener el servidor."
