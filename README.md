# 🏭 Sistema de Escaneo QR - Almacén

Sistema web para escanear productos mediante códigos QR en un almacén, registrando automáticamente la información y hora de cada escaneo.

## 📋 Características

- ✅ Escaneo de códigos QR en tiempo real usando la webcam
- ✅ Búsqueda automática en base de datos de productos
- ✅ Registro de historial de escaneos con timestamp
- ✅ Interfaz web limpia y profesional
- ✅ Notificaciones de éxito/error
- ✅ Visualización completa del historial de escaneos
- ✅ Estadísticas de escaneos totales

## 🛠️ Tecnologías

### Backend
- **Flask**: Framework web de Python
- **Flask-CORS**: Manejo de CORS para peticiones HTTP
- **JSON**: Almacenamiento de datos

### Frontend
- **HTML5/CSS3**: Estructura y diseño
- **JavaScript (ES6+)**: Lógica de la aplicación
- **jsQR**: Biblioteca para detección de códigos QR
- **WebRTC**: Acceso a la cámara del dispositivo

## 📁 Estructura del Proyecto

```
proyecto_qr/
├── backend/
│   └── app.py              # Servidor Flask con API REST
├── frontend/
│   ├── index.html          # Interfaz principal
│   ├── css/
│   │   └── styles.css      # Estilos de la aplicación
│   └── js/
│       ├── scanner.js      # Módulo de escaneo QR
│       └── app.js          # Lógica principal de la aplicación
├── data/
│   ├── products.json       # Base de datos de productos
│   └── scan_history.json   # Historial de escaneos
├── requirements.txt        # Dependencias de Python
├── Base de datos.csv       # Datos originales (CSV)
└── README.md              # Este archivo
```

## 🚀 Instalación

### 1. Clonar o descargar el proyecto

```bash
cd /Users/floren/documents/small_projects/proyecto_qr
```

### 2. Instalar dependencias de Python

```bash
pip3 install -r requirements.txt
```

O instalar manualmente:

```bash
pip3 install Flask flask-cors
```

## ▶️ Cómo Ejecutar

### Iniciar el servidor Flask

```bash
cd backend
python3 app.py
```

El servidor se iniciará en: `http://localhost:8000`

### Acceder a la aplicación

Abre tu navegador y ve a:
```
http://localhost:8000
```

## 📖 Uso

1. **Iniciar el escáner**: Haz clic en "Iniciar Escáner" y permite el acceso a la cámara
2. **Escanear QR**: Apunta la cámara al código QR del producto
3. **Visualizar información**: La información del producto aparecerá automáticamente
4. **Ver historial**: Todos los escaneos se registran en la tabla de historial

## 🔧 API Endpoints

### GET `/api/product/<product_id>`
Buscar un producto por ID

**Respuesta exitosa:**
```json
{
  "success": true,
  "product": {
    "ID": "F0204865524PSACYLPSAVAC40",
    "Descripción": "MasterCyl+Reservoir Assy",
    ...
  }
}
```

### POST `/api/scan`
Registrar un escaneo de producto

**Body:**
```json
{
  "product_id": "F0204865524PSACYLPSAVAC40"
}
```

### GET `/api/history`
Obtener historial de todos los escaneos

**Respuesta:**
```json
{
  "success": true,
  "history": [...]
}
```

### GET `/api/stats`
Obtener estadísticas de escaneos

## 🗃️ Base de Datos

### Productos (`data/products.json`)
Contiene información de cada producto:
- ID único
- Número de parte
- Proveedor
- Cantidad por estiba
- Descripción
- Cliente
- Estiba
- Datos del proveedor
- Editor

### Historial (`data/scan_history.json`)
Registra cada escaneo con:
- ID del escaneo
- ID del producto
- Nombre del producto
- Número de parte
- Cliente
- Timestamp (ISO format)
- Hora formateada

## 🔒 Permisos

La aplicación requiere acceso a la cámara web. Asegúrate de:
- Usar HTTPS en producción (o localhost para desarrollo)
- Permitir el acceso a la cámara cuando el navegador lo solicite
- Habilitar los permisos de cámara en Preferencias del Sistema (macOS)

**💡 ¿Problemas con la cámara?** Lee la guía completa: [PERMISOS_CAMARA.md](PERMISOS_CAMARA.md)

## 🌐 Navegadores Compatibles

- ✅ Chrome/Edge (Recomendado)
- ✅ Firefox
- ✅ Safari (macOS/iOS)
- ⚠️ Requiere HTTPS en producción

## 📝 Notas

- Los escaneos del mismo código se ignoran durante 2 segundos para evitar duplicados rápidos
- El historial se guarda automáticamente en formato JSON
- Los escaneos más recientes aparecen primero en el historial

## 🔮 Futuras Mejoras

- [ ] Exportar historial a CSV/Excel
- [ ] Filtros y búsqueda en historial
- [ ] Gráficas y reportes
- [ ] Autenticación de usuarios
- [ ] Soporte para múltiples almacenes
- [ ] Versión responsive para tablets/móviles
- [ ] Base de datos SQL (PostgreSQL/MySQL)

## 👨‍💻 Desarrollo

Para modo desarrollo con recarga automática:

```bash
cd backend
FLASK_ENV=development python3 app.py
```

## 📄 Licencia

Proyecto interno - Uso privado
