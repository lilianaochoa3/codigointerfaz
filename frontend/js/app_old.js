// Configuración de la API
const API_URL = 'http://localhost:8000/api';

// Elementos del DOM
const startScanBtn = document.getElementById('startScanBtn');
const stopScanBtn = document.getElementById('stopScanBtn');
const scannerStatus = document.getElementById('scannerStatus');
const productCard = document.getElementById('productCard');
const historyBody = document.getElementById('historyBody');
const refreshHistoryBtn = document.getElementById('refreshHistoryBtn');
const totalScansEl = document.getElementById('totalScans');
const toast = document.getElementById('toast');

// Estado de la aplicación
let scanningEnabled = false;

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', () => {
    loadHistory();
    setupEventListeners();
});

// Configurar listeners de eventos
function setupEventListeners() {
    // Botones del escáner
    startScanBtn.addEventListener('click', startScanner);
    stopScanBtn.addEventListener('click', stopScanner);
    
    // Botón de actualizar historial
    refreshHistoryBtn.addEventListener('click', loadHistory);
    
    // Evento de código QR escaneado
    document.addEventListener('qrCodeScanned', handleQRCodeScanned);
}

// Iniciar escáner
async function startScanner() {
    const result = await qrScanner.start();
    
    if (result.success) {
        scanningEnabled = true;
        startScanBtn.disabled = true;
        stopScanBtn.disabled = false;
        updateScannerStatus('Escáner activo. Apunta la cámara al código QR...', 'info');
    } else {
        updateScannerStatus(result.message, 'error');
        showToast(result.message, 'error');
    }
}

// Detener escáner
function stopScanner() {
    qrScanner.stop();
    scanningEnabled = false;
    startScanBtn.disabled = false;
    stopScanBtn.disabled = true;
    updateScannerStatus('Escáner detenido', 'info');
}

// Manejar código QR escaneado
async function handleQRCodeScanned(event) {
    const qrCode = event.detail.code;
    console.log('QR Code detectado:', qrCode);
    
    updateScannerStatus('Código detectado. Procesando...', 'info');
    
    try {
        // Registrar el escaneo en el backend
        const response = await fetch(`${API_URL}/scan`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ product_id: qrCode })
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Mostrar información del producto
            displayProduct(data.product, data.scan);
            updateScannerStatus('✓ Producto escaneado correctamente', 'success');
            showToast('✓ Producto escaneado correctamente', 'success');
            
            // Actualizar historial
            loadHistory();
        } else {
            updateScannerStatus(`✗ ${data.message}`, 'error');
            showToast(`✗ ${data.message}`, 'error');
            hideProduct();
        }
    } catch (error) {
        console.error('Error al procesar el escaneo:', error);
        updateScannerStatus('✗ Error al conectar con el servidor', 'error');
        showToast('✗ Error al conectar con el servidor', 'error');
        hideProduct();
    }
}

// Mostrar información del producto
function displayProduct(product, scan) {
    document.getElementById('productId').textContent = product.ID;
    document.getElementById('productDesc').textContent = product['Descripción'];
    document.getElementById('productPartNumber').textContent = product['Número de parte'];
    document.getElementById('productClient').textContent = product['Cliente'];
    document.getElementById('productProvider').textContent = product['Provedor'];
    document.getElementById('productStiba').textContent = product['Estiba'];
    document.getElementById('productQuantity').textContent = product['Cantidad por estiba'];
    document.getElementById('scanTime').textContent = scan.formatted_time;
    
    productCard.style.display = 'block';
}

// Ocultar información del producto
function hideProduct() {
    productCard.style.display = 'none';
}

// Actualizar estado del escáner
function updateScannerStatus(message, type) {
    scannerStatus.textContent = message;
    scannerStatus.className = `status-message ${type}`;
}

// Cargar historial de escaneos
async function loadHistory() {
    try {
        const response = await fetch(`${API_URL}/history`);
        const data = await response.json();
        
        if (data.success) {
            displayHistory(data.history);
            updateStats(data.history.length);
        } else {
            showToast('Error al cargar el historial', 'error');
        }
    } catch (error) {
        console.error('Error al cargar historial:', error);
        showToast('Error al conectar con el servidor', 'error');
    }
}

// Mostrar historial en la tabla
function displayHistory(history) {
    if (history.length === 0) {
        historyBody.innerHTML = '<tr><td colspan="6" class="empty-message">No hay escaneos registrados</td></tr>';
        return;
    }
    
    historyBody.innerHTML = history.map((scan, index) => `
        <tr>
            <td>${history.length - index}</td>
            <td><code>${scan.product_id}</code></td>
            <td>${scan.product_name}</td>
            <td>${scan.part_number}</td>
            <td>${scan.client}</td>
            <td>${scan.formatted_time}</td>
        </tr>
    `).join('');
}

// Actualizar estadísticas
function updateStats(totalScans) {
    totalScansEl.textContent = totalScans;
}

// Mostrar notificación toast
function showToast(message, type) {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Manejo de errores globales
window.addEventListener('error', (event) => {
    console.error('Error global:', event.error);
});

// Verificar si el navegador soporta getUserMedia
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    updateScannerStatus('Tu navegador no soporta acceso a la cámara', 'error');
    startScanBtn.disabled = true;
}
