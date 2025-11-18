# 🚀 Inicio Rápido

## Método 1: Script automático (Recomendado)

```bash
./start.sh
```

Este script:
1. Crea el entorno virtual (si no existe)
2. Instala las dependencias automáticamente
3. Inicia el servidor Flask

## Método 2: Manual

### 1. Activar entorno virtual

```bash
source venv/bin/activate
```

### 2. Iniciar el servidor

```bash
cd backend
python3 app.py
```

### 3. Abrir en el navegador

Abre tu navegador y ve a: **http://localhost:8000**

## Uso de la Aplicación

1. **Permitir acceso a la cámara** cuando el navegador lo solicite
2. Clic en **"Iniciar Escáner"**
3. **Apunta la cámara** al código QR del producto
4. La información aparecerá automáticamente

## Detener el Servidor

Presiona `Ctrl + C` en la terminal

## Solución de Problemas

### La cámara no funciona
- Verifica que diste permisos de cámara al navegador
- Usa Chrome o Firefox (recomendado)
- Revisa que ninguna otra aplicación esté usando la cámara

### Error "Puerto en uso"
Si el puerto 8000 está ocupado, edita `backend/app.py` línea 129:
```python
app.run(debug=True, host='0.0.0.0', port=5001)  # Cambiar puerto
```

### No detecta el QR
- Asegúrate de que el QR esté bien iluminado
- Mantén el código QR dentro del cuadro azul
- Acerca o aleja la cámara para mejor enfoque

## Estructura de ID de Producto

Los códigos QR deben contener el ID exacto del producto, ejemplo:
```
F0204865524PSACYLPSAVAC40
```

## Más Información

Lee el **README.md** para documentación completa.
