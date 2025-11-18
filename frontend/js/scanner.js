class QRScanner {
    constructor() {
        this.video = document.getElementById('video');
        this.canvas = document.createElement('canvas');
        this.context = this.canvas.getContext('2d');
        this.isScanning = false;
        this.stream = null;
        this.lastScannedCode = null;
        this.lastScanTime = 0;
        this.scanCooldown = 2000; // 2 segundos entre escaneos del mismo código
    }

    async start() {
        try {
            // Solicitar acceso a la cámara
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: { 
                    facingMode: 'environment',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            });
            
            this.video.srcObject = this.stream;
            this.video.setAttribute('playsinline', true);
            this.isScanning = true;
            
            // Esperar a que el video esté listo
            await new Promise((resolve) => {
                this.video.onloadedmetadata = () => {
                    this.video.play();
                    resolve();
                };
            });
            
            // Ajustar el canvas al tamaño del video
            this.canvas.width = this.video.videoWidth;
            this.canvas.height = this.video.videoHeight;
            
            // Iniciar el escaneo
            this.scan();
            
            return { success: true, message: 'Escáner iniciado correctamente' };
        } catch (error) {
            console.error('Error al acceder a la cámara:', error);
            
            let errorMessage = 'No se pudo acceder a la cámara.';
            
            if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
                errorMessage = '❌ Permiso de cámara denegado. Por favor, permite el acceso a la cámara en tu navegador.';
            } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
                errorMessage = '❌ No se encontró ninguna cámara en este dispositivo.';
            } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
                errorMessage = '❌ La cámara está siendo usada por otra aplicación.';
            } else if (error.name === 'OverconstrainedError') {
                errorMessage = '❌ La cámara no cumple con los requisitos necesarios.';
            } else if (error.name === 'SecurityError') {
                errorMessage = '❌ Error de seguridad. Asegúrate de estar usando HTTPS o localhost.';
            }
            
            return { 
                success: false, 
                message: errorMessage
            };
        }
    }

    stop() {
        this.isScanning = false;
        
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        
        this.video.srcObject = null;
        this.lastScannedCode = null;
    }

    scan() {
        if (!this.isScanning) return;
        
        if (this.video.readyState === this.video.HAVE_ENOUGH_DATA) {
            // Dibujar el frame actual del video en el canvas
            this.context.drawImage(
                this.video, 
                0, 0, 
                this.canvas.width, 
                this.canvas.height
            );
            
            // Obtener los datos de imagen del canvas
            const imageData = this.context.getImageData(
                0, 0, 
                this.canvas.width, 
                this.canvas.height
            );
            
            // Intentar detectar un código QR
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: 'dontInvert'
            });
            
            if (code) {
                this.handleQRCode(code.data);
            }
        }
        
        // Continuar escaneando
        requestAnimationFrame(() => this.scan());
    }

    handleQRCode(data) {
        const currentTime = Date.now();
        
        // Evitar escaneos duplicados rápidos
        if (data === this.lastScannedCode && 
            (currentTime - this.lastScanTime) < this.scanCooldown) {
            return;
        }
        
        this.lastScannedCode = data;
        this.lastScanTime = currentTime;
        
        // Emitir evento personalizado con los datos del QR
        const event = new CustomEvent('qrCodeScanned', { 
            detail: { code: data } 
        });
        document.dispatchEvent(event);
    }

    isActive() {
        return this.isScanning;
    }
}

// Exportar instancia global
window.qrScanner = new QRScanner();
