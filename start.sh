#!/bin/bash

# Script para iniciar el Sistema de Escaneo QR

echo "🏭 Sistema de Escaneo QR - Almacén"
echo "=================================="
echo ""

# Verificar si el entorno virtual existe
if [ ! -d "venv" ]; then
    echo "📦 Creando entorno virtual..."
    python3 -m venv venv
    
    echo "📥 Instalando dependencias..."
    source venv/bin/activate
    pip install -r requirements.txt
    echo "✅ Dependencias instaladas"
    echo ""
else
    source venv/bin/activate
fi

# Iniciar el servidor Flask
echo "🚀 Iniciando servidor Flask..."
echo "📱 La aplicación estará disponible en: http://localhost:8000"
echo ""
echo "Presiona Ctrl+C para detener el servidor"
echo ""

cd backend
python3 app.py
