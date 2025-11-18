# 📷 Guía de Permisos de Cámara en macOS

## El navegador no pide permiso o la cámara no funciona

### Paso 1: Verifica los permisos del sistema (macOS)

1. Abre **Preferencias del Sistema** (o **Ajustes del Sistema** en macOS Ventura+)
2. Ve a **Privacidad y Seguridad**
3. En el menú lateral, selecciona **Cámara**
4. Asegúrate de que tu navegador tenga el ✅ activado:
   - **Google Chrome**
   - **Safari**
   - **Firefox**
   - **Microsoft Edge**

### Paso 2: Verifica la URL

La aplicación debe estar accediendo desde:
- ✅ `http://localhost:8000` (Correcto)
- ✅ `http://127.0.0.1:8000` (Correcto)
- ❌ `http://0.0.0.0:8000` (Puede causar problemas)
- ❌ Direcciones IP locales como `http://192.168.x.x` (No funcionan sin HTTPS)

**Si accediste con otra URL, cierra la pestaña y vuelve a abrir con `localhost`**

### Paso 3: Limpia los permisos del navegador

#### Chrome / Edge

1. Haz clic en el **candado** o **icono de información** a la izquierda de la URL
2. Busca **Cámara** en la lista
3. Selecciona **Permitir**
4. Recarga la página (`Cmd + R`)

**O desde configuración:**
1. Ve a `chrome://settings/content/camera`
2. Busca `localhost:8000` en la lista de bloqueados
3. Elimínalo o muévelo a permitidos
4. Recarga la página

#### Safari

1. Ve a **Safari → Preferencias** (o `Cmd + ,`)
2. Pestaña **Sitios web**
3. Selecciona **Cámara** en el menú lateral
4. Busca `localhost` y selecciona **Permitir**
5. Recarga la página

#### Firefox

1. Haz clic en el **candado** a la izquierda de la URL
2. Clic en **Conexión segura**
3. Clic en **Más información**
4. Pestaña **Permisos**
5. Busca **Usar la cámara** y desmarca "Usar los valores predeterminados"
6. Selecciona **Permitir**
7. Recarga la página

### Paso 4: Asegúrate de que ninguna otra app esté usando la cámara

Cierra aplicaciones que puedan estar usando la cámara:
- Zoom
- Google Meet / Microsoft Teams
- FaceTime
- Photo Booth
- OBS Studio
- Otras apps de videoconferencia

### Paso 5: Reinicia el navegador

1. Cierra **completamente** el navegador (no solo la pestaña)
2. Vuelve a abrirlo
3. Accede nuevamente a `http://localhost:8000`
4. Haz clic en "Iniciar Escáner"
5. Cuando aparezca el popup de permisos, haz clic en **Permitir**

## Solución de problemas comunes

### "La cámara está siendo usada por otra aplicación"
- Revisa que no tengas otra pestaña del navegador usando la cámara
- Cierra aplicaciones de videoconferencia
- Reinicia el navegador

### "No se encontró ninguna cámara"
- Verifica que tu Mac tenga cámara integrada o una externa conectada
- Si es una cámara externa USB, desconéctala y vuelve a conectarla
- Reinicia tu Mac

### El navegador no muestra el popup de permisos
1. Los permisos pueden estar guardados como "Bloqueados"
2. Sigue el Paso 3 para limpiar los permisos
3. Recarga la página e intenta de nuevo

### Safari no funciona aunque tenga permisos
- Safari en macOS a veces requiere reiniciar después de cambiar permisos
- Cierra Safari completamente (`Cmd + Q`)
- Vuelve a abrirlo

## Navegadores recomendados para este proyecto

1. **Google Chrome** ⭐ (Mejor compatibilidad)
2. **Microsoft Edge** ⭐ (Basado en Chromium)
3. **Firefox** ✅ (Buena compatibilidad)
4. **Safari** ⚠️ (Funciona, pero puede ser más restrictivo)

## ¿Sigue sin funcionar?

Prueba accediendo con `127.0.0.1` en lugar de `localhost`:

```
http://127.0.0.1:8000
```

Si usas Safari y sigue sin funcionar, considera usar Chrome o Firefox para este proyecto.

## Verificar que la cámara funciona

Antes de usar la aplicación, prueba que tu cámara funciona:
- Abre Photo Booth (aplicación integrada en macOS)
- O ve a https://webcamtests.com/ en tu navegador
- Si funciona ahí, debería funcionar en nuestra aplicación

---

**Nota:** Los navegadores requieren permisos explícitos para acceder a la cámara por razones de seguridad y privacidad. Esto es normal y esperado.
