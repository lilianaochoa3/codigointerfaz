// Configuración de la API
const API_URL = 'http://localhost:8000/api';

// Elementos del DOM - Scanner
const startScanBtn = document.getElementById('startScanBtn');
const stopScanBtn = document.getElementById('stopScanBtn');
const scannerStatus = document.getElementById('scannerStatus');
const productCard = document.getElementById('productCard');

// Elementos del DOM - Material pendiente
const refreshPendingBtn = document.getElementById('refreshPendingBtn');
const pendingBody = document.getElementById('pendingBody');
const assignLocationsBtn = document.getElementById('assignLocationsBtn');

// Elementos del DOM - Layout Almacén 2
const refreshLayoutBtn = document.getElementById('refreshLayoutBtn');
const section1LayoutEl = document.getElementById('section1Layout');
const section2LayoutEl = document.getElementById('section2Layout');
const selectedLocationInfo = document.getElementById('selectedLocationInfo');

// Elementos del DOM - Warehouse 2
const warehouse2Body = document.getElementById('warehouse2Body');
const refreshWarehouse2Btn = document.getElementById('refreshWarehouse2Btn');
const searchWarehouse2 = document.getElementById('searchWarehouse2');

// Elementos del DOM - History
const historyBody = document.getElementById('historyBody');
const refreshHistoryBtn = document.getElementById('refreshHistoryBtn');
const totalScansEl = document.getElementById('totalScans');

// Elementos del DOM - Modal
const dispatchModal = document.getElementById('dispatchModal');
const closeModal = document.getElementById('closeModal');
const cancelDispatchBtn = document.getElementById('cancelDispatchBtn');
const confirmDispatchBtn = document.getElementById('confirmDispatchBtn');
const dispatchNotes = document.getElementById('dispatchNotes');
const modalLocation = document.getElementById('modalLocation');
const modalCajasRestantes = document.getElementById('modalCajasRestantes');
const cajasDispatchInput = document.getElementById('cajasDispatch');
const cajasInputGroup = document.getElementById('cajasInputGroup');

// Toast
const toast = document.getElementById('toast');

// Estado de la aplicación
let scanningEnabled = false;
let currentDispatchScan = null;
let allWarehouse2Products = [];
let pendingScans = [];
let selectedPendingScanIds = new Set();
let selectedLocations = [];

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', () => {
    loadHistory();
    loadWarehouse2();
    loadWarehouseLayout();
    loadPendingMaterials();
    setupEventListeners();
});

// Configurar listeners de eventos
function setupEventListeners() {
    // Scanner
    startScanBtn.addEventListener('click', startScanner);
    stopScanBtn.addEventListener('click', stopScanner);
    document.addEventListener('qrCodeScanned', handleQRCodeScanned);
    
    // Pending materials
    refreshPendingBtn.addEventListener('click', loadPendingMaterials);
    assignLocationsBtn.addEventListener('click', assignSelectedLocations);

    // Layout Almacén 2
    refreshLayoutBtn.addEventListener('click', () => {
        loadWarehouseLayout();
        loadPendingMaterials();
    });

    // Warehouse 2
    refreshWarehouse2Btn.addEventListener('click', () => {
        loadWarehouse2();
        loadWarehouseLayout();
    });
    searchWarehouse2.addEventListener('input', filterWarehouse2);
    
    // History
    refreshHistoryBtn.addEventListener('click', loadHistory);
    
    // Modal
    closeModal.addEventListener('click', closeDispatchModal);
    cancelDispatchBtn.addEventListener('click', closeDispatchModal);
    confirmDispatchBtn.addEventListener('click', confirmDispatch);

    // Cambio de modo de despacho (estiba vs cajas)
    document.querySelectorAll('input[name="dispatchMode"]').forEach(radio => {
        radio.addEventListener('change', () => {
            const mode = getDispatchMode();
            if (mode === 'cajas') {
                cajasInputGroup.style.display = 'block';
            } else {
                cajasInputGroup.style.display = 'none';
                cajasDispatchInput.value = '';
            }
        });
    });

    // Warning al cerrar si hay pendientes de ubicación
    window.addEventListener('beforeunload', (event) => {
        if (pendingScans.length > 0) {
            const message = 'Hay material pendiente de asignar ubicación en el Almacén 2. ¿Seguro que quieres salir?';
            event.preventDefault();
            event.returnValue = message;
            return message;
        }
    });
    
    // Cerrar modal al hacer clic fuera
    window.addEventListener('click', (event) => {
        if (event.target === dispatchModal) {
            closeDispatchModal();
        }
    });
}

// === SCANNER FUNCTIONS ===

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

function stopScanner() {
    qrScanner.stop();
    scanningEnabled = false;
    startScanBtn.disabled = false;
    stopScanBtn.disabled = true;
    updateScannerStatus('Escáner detenido', 'info');
}

async function handleQRCodeScanned(event) {
    const qrCode = event.detail.code;
    console.log('QR Code detectado:', qrCode);
    
    updateScannerStatus('Código detectado. Procesando...', 'info');
    
    try {
        const response = await fetch(`${API_URL}/scan`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ product_id: qrCode })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayProduct(data.product, data.scan);
            updateScannerStatus('✓ QR registrado. Pendiente de ubicación en Almacén 2', 'success');
            showToast('✓ QR registrado. Asigna ubicación en la sección de pendientes.', 'success');
            
            loadHistory();
            loadWarehouse2();
            loadWarehouseLayout();
            loadPendingMaterials();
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

function displayProduct(product, scan) {
    document.getElementById('productId').textContent = product.ID;
    document.getElementById('productDesc').textContent = product['Descripción'];
    document.getElementById('productPartNumber').textContent = product['Número de parte'];
    document.getElementById('productClient').textContent = product['Cliente'];
    document.getElementById('productProvider').textContent = product['Provedor'];
    document.getElementById('productStiba').textContent = product['Estiba'];
    document.getElementById('productQuantity').textContent = product['Cantidad por estiba'];
    document.getElementById('scanTime').textContent = scan.formatted_time_entrada;
    
    productCard.style.display = 'block';
}

function hideProduct() {
    productCard.style.display = 'none';
}

function updateScannerStatus(message, type) {
    scannerStatus.textContent = message;
    scannerStatus.className = `status-message ${type}`;
}

// === WAREHOUSE 2 FUNCTIONS ===

// === PENDING MATERIALS FUNCTIONS ===

async function loadPendingMaterials() {
    try {
        const response = await fetch(`${API_URL}/warehouse2/pending`);
        const data = await response.json();

        if (data.success) {
            pendingScans = data.pending || [];
            renderPendingTable();
        } else {
            showToast('Error al cargar material pendiente', 'error');
        }
    } catch (error) {
        console.error('Error al cargar material pendiente:', error);
        showToast('Error al conectar con el servidor', 'error');
    }
}

function renderPendingTable() {
    selectedPendingScanIds.clear();

    if (!pendingScans.length) {
        pendingBody.innerHTML = '<tr><td colspan="7" class="empty-message">No hay material pendiente de asignar ubicación</td></tr>';
        return;
    }

    pendingBody.innerHTML = pendingScans.map(scan => {
        return `
            <tr>
                <td><input type="checkbox" class="pending-checkbox" data-scan-id="${scan.id}"></td>
                <td>${scan.id}</td>
                <td><code>${scan.product_id}</code></td>
                <td>${scan.product_name}</td>
                <td>${scan.part_number}</td>
                <td>${scan.client}</td>
                <td>${scan.formatted_time_entrada}</td>
            </tr>
        `;
    }).join('');

    // Listeners de selección de escaneos
    pendingBody.querySelectorAll('.pending-checkbox').forEach(cb => {
        cb.addEventListener('change', () => {
            const id = parseInt(cb.getAttribute('data-scan-id'), 10);
            if (cb.checked) {
                selectedPendingScanIds.add(id);
            } else {
                selectedPendingScanIds.delete(id);
            }
        });
    });
}

async function assignSelectedLocations() {
    const scanIds = Array.from(selectedPendingScanIds);
    if (!scanIds.length) {
        showToast('Selecciona al menos un QR pendiente en la tabla para asignar ubicación.', 'error');
        return;
    }
    if (!selectedLocations.length) {
        showToast('Selecciona una o varias celdas libres en el layout para asignar ubicación.', 'error');
        return;
    }
    if (scanIds.length !== selectedLocations.length) {
        showToast('La cantidad de escaneos seleccionados y de ubicaciones seleccionadas debe ser la misma.', 'error');
        return;
    }

    try {
        const payload = {
            scan_ids: scanIds,
            locations: selectedLocations.map(loc => ({
                seccion: loc.section,
                fila: loc.row,
                columna: loc.col
            }))
        };
        const response = await fetch(`${API_URL}/warehouse2/assign_locations_batch`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        const data = await response.json();

        if (data.success) {
            showToast('Ubicaciones asignadas correctamente', 'success');
            selectedPendingScanIds.clear();
            selectedLocations = [];
            document.querySelectorAll('.location-cell.selected').forEach(el => el.classList.remove('selected'));
            selectedLocationInfo.style.display = 'none';
            selectedLocationInfo.textContent = '';
            loadPendingMaterials();
            loadWarehouseLayout();
            loadWarehouse2();
            loadHistory();
        } else {
            showToast(`✗ ${data.message}`, 'error');
        }
    } catch (error) {
        console.error('Error al asignar ubicaciones en lote:', error);
        showToast('✗ Error al conectar con el servidor', 'error');
    }
}

// === WAREHOUSE LAYOUT FUNCTIONS ===

async function loadWarehouseLayout() {
    try {
        const response = await fetch(`${API_URL}/warehouse2/layout`);
        const data = await response.json();

        if (data.success) {
            renderSectionLayout(section1LayoutEl, data.layout.section1);
            renderSectionLayout(section2LayoutEl, data.layout.section2);
            highlightPendingLocationSelection();
        } else {
            showToast('Error al cargar layout de Almacén 2', 'error');
        }
    } catch (error) {
        console.error('Error al cargar layout:', error);
        showToast('Error al conectar con el servidor', 'error');
    }
}

function renderSectionLayout(container, sectionData) {
    if (!sectionData || sectionData.length === 0) {
        container.innerHTML = '<p class="empty-message">Sin datos de layout</p>';
        return;
    }

    // Construir tabla HTML manualmente
    let html = '<table class="warehouse-grid">';

    // Suponemos que todas las filas tienen las mismas columnas en el payload
    const firstRow = sectionData[0];
    const cols = firstRow.map(cell => cell.col);

    // Encabezado: columnas (letras)
    html += '<thead><tr><th>Fila</th>';
    cols.forEach(col => {
        html += `<th>${col}</th>`;
    });
    html += '</tr></thead><tbody>';

    sectionData.forEach(rowCells => {
        if (!rowCells || rowCells.length === 0) return;
        const rowNumber = rowCells[0].row;
        html += `<tr><th>${rowNumber}</th>`;
        rowCells.forEach(cell => {
            const classes = ['location-cell'];
            let content = '';

            if (!cell.exists) {
                classes.push('not-exists');
                content = '';
            } else if (cell.occupied) {
                classes.push('occupied');
                content = 'X';
            } else {
                classes.push('free');
                content = '';
            }

            const attrs = cell.exists
                ? `data-section="${cell.section}" data-row="${cell.row}" data-col="${cell.col}" data-location="${cell.location_code}"`
                : '';

            html += `<td class="${classes.join(' ')}" ${attrs}></td>`;
        });
        html += '</tr>';
    });

    html += '</tbody></table>';
    container.innerHTML = html;

    // Añadir listeners de click para seleccionar celdas (libres u ocupadas)
    container.querySelectorAll('.location-cell').forEach(cellEl => {
        cellEl.addEventListener('click', () => {
            handleLocationCellClick(cellEl);
        });
    });
}

function handleLocationCellClick(cellEl) {
    const exists = !cellEl.classList.contains('not-exists');
    const occupied = cellEl.classList.contains('occupied');

    if (!exists) {
        return; // celda inexistente, no hace nada
    }

    if (occupied) {
        showToast('La ubicación seleccionada ya está ocupada.', 'error');
        return;
    }

    // Debe haber al menos un QR pendiente seleccionado
    if (selectedPendingScanIds.size === 0) {
        showToast('Primero selecciona uno o varios QR pendientes en la tabla superior.', 'error');
        return;
    }

    const section = cellEl.getAttribute('data-section');
    const row = cellEl.getAttribute('data-row');
    const col = cellEl.getAttribute('data-col');
    const locationCode = cellEl.getAttribute('data-location');

    // Toggle selección de la celda
    const key = `${section}-${row}-${col}`;
    const existingIndex = selectedLocations.findIndex(loc => loc.key === key);

    if (existingIndex >= 0) {
        // Quitar selección
        selectedLocations.splice(existingIndex, 1);
        cellEl.classList.remove('selected');
    } else {
        selectedLocations.push({ key, section, row, col, locationCode });
        cellEl.classList.add('selected');
    }

    if (selectedLocations.length) {
        selectedLocationInfo.style.display = 'block';
        selectedLocationInfo.textContent = `Ubicaciones seleccionadas: ${selectedLocations.map(l => l.locationCode).join(', ')}`;
    } else {
        selectedLocationInfo.style.display = 'none';
        selectedLocationInfo.textContent = '';
    }
}

function highlightPendingLocationSelection() {
    // Si no hay ubicaciones seleccionadas, ocultamos el resumen
    if (!selectedLocations.length) {
        selectedLocationInfo.style.display = 'none';
        selectedLocationInfo.textContent = '';
        return;
    }

    // Limpiar selecciones previas en el layout
    document.querySelectorAll('.location-cell.selected').forEach(el => {
        el.classList.remove('selected');
    });

    // Volver a marcar las ubicaciones que tengamos en selectedLocations
    selectedLocations.forEach(loc => {
        const selector = `.location-cell[data-location="${loc.locationCode}"]`;
        const cellEl = document.querySelector(selector);
        if (cellEl) {
            cellEl.classList.add('selected');
        }
    });

    // Actualizar el texto informativo
    selectedLocationInfo.style.display = 'block';
    selectedLocationInfo.textContent = `Ubicaciones seleccionadas: ${selectedLocations.map(l => l.locationCode).join(', ')}`;
}

// === WAREHOUSE 2 FUNCTIONS ===

async function loadWarehouse2() {
    try {
        const response = await fetch(`${API_URL}/warehouse2/available`);
        const data = await response.json();
        
        if (data.success) {
            allWarehouse2Products = data.available;
            displayWarehouse2(data.available);
        } else {
            showToast('Error al cargar productos de Almacén 2', 'error');
        }
    } catch (error) {
        console.error('Error al cargar Almacén 2:', error);
        showToast('Error al conectar con el servidor', 'error');
    }
}

function displayWarehouse2(products) {
    if (products.length === 0) {
        warehouse2Body.innerHTML = '<tr><td colspan="7" class="empty-message">No hay productos disponibles en Almacén 2</td></tr>';
        return;
    }
    
    // Agrupar por product_id y encontrar el más antiguo
    const fifoMap = {};
    products.forEach(scan => {
        const pid = scan.product_id;
        if (!fifoMap[pid] || scan.timestamp_entrada < fifoMap[pid].timestamp_entrada) {
            fifoMap[pid] = scan;
        }
    });
    
    warehouse2Body.innerHTML = products.map(scan => {
        const isOldest = fifoMap[scan.product_id].id === scan.id;
        const rowClass = isOldest ? 'fifo-available' : 'fifo-blocked';
        const ubicacion = scan.ubicacion || '-';
        const cajasRestantes = scan.cajas_restantes != null ? scan.cajas_restantes : '-';
        
        return `
            <tr class="${rowClass}">
                <td>${scan.id}</td>
                <td><code>${scan.product_id}</code></td>
                <td>${scan.product_name}</td>
                <td>${scan.part_number}</td>
                <td>${scan.client}</td>
                <td>${ubicacion}</td>
                <td>${cajasRestantes}</td>
                <td>${scan.formatted_time_entrada}</td>
                <td>
                    <button 
                        class="btn-dispatch" 
                        onclick="openDispatchModal(${scan.id})"
                        ${!isOldest ? 'disabled title="Debe despachar primero el producto más antiguo"' : ''}
                    >
                        ${isOldest ? '✓ Despachar' : '🔒 Bloqueado'}
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function filterWarehouse2() {
    const searchTerm = searchWarehouse2.value.toLowerCase();
    
    if (!searchTerm) {
        displayWarehouse2(allWarehouse2Products);
        return;
    }
    
    const filtered = allWarehouse2Products.filter(scan => {
        return scan.product_id.toLowerCase().includes(searchTerm) ||
               scan.product_name.toLowerCase().includes(searchTerm) ||
               scan.part_number.toLowerCase().includes(searchTerm) ||
               scan.client.toLowerCase().includes(searchTerm);
    });
    
    displayWarehouse2(filtered);
}

// === DISPATCH MODAL FUNCTIONS ===

function openDispatchModal(scanId) {
    const scan = allWarehouse2Products.find(s => s.id === scanId);
    
    if (!scan) {
        showToast('Error: Producto no encontrado', 'error');
        return;
    }
    
    currentDispatchScan = scan;
    
    document.getElementById('modalProductId').textContent = scan.product_id;
    document.getElementById('modalProductName').textContent = scan.product_name;
    document.getElementById('modalEntryTime').textContent = scan.formatted_time_entrada;
    const ubicacion = scan.ubicacion || '-';
    const cajasRestantes = scan.cajas_restantes != null ? scan.cajas_restantes : '-';
    modalLocation.textContent = ubicacion;
    modalCajasRestantes.textContent = cajasRestantes;

    // Resetear modo de despacho
    const estibaRadio = document.querySelector('input[name="dispatchMode"][value="estiba"]');
    if (estibaRadio) estibaRadio.checked = true;
    cajasInputGroup.style.display = 'none';
    cajasDispatchInput.value = '';

    dispatchNotes.value = '';
    
    dispatchModal.classList.add('show');
}

function closeDispatchModal() {
    dispatchModal.classList.remove('show');
    currentDispatchScan = null;
    dispatchNotes.value = '';
}

async function confirmDispatch() {
    if (!currentDispatchScan) return;
    
    confirmDispatchBtn.disabled = true;

    const modo = getDispatchMode();
    let cajas = null;
    if (modo === 'cajas') {
        cajas = parseInt(cajasDispatchInput.value, 10);
        if (isNaN(cajas) || cajas <= 0) {
            showToast('Ingresa una cantidad válida de cajas a sacar (1 a 4)', 'error');
            confirmDispatchBtn.disabled = false;
            return;
        }
        if (cajas > 4) {
            showToast('Solo puedes despachar entre 1 y 4 cajas. Para la estiba completa usa la opción correspondiente.', 'error');
            confirmDispatchBtn.disabled = false;
            return;
        }
    }
    
    try {
        const response = await fetch(`${API_URL}/warehouse2/dispatch`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                scan_id: currentDispatchScan.id,
                notas: dispatchNotes.value,
                modo,
                cajas
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('✓ Producto despachado correctamente', 'success');
            closeDispatchModal();
            loadWarehouse2();
            loadHistory();
            loadWarehouseLayout();
        } else {
            showToast(`✗ ${data.message}`, 'error');
            if (data.oldest_scan) {
                showToast(`Debe despachar primero el producto del ${data.oldest_scan.formatted_time_entrada}`, 'error');
            }
        }
    } catch (error) {
        console.error('Error al despachar:', error);
        showToast('✗ Error al conectar con el servidor', 'error');
    } finally {
        confirmDispatchBtn.disabled = false;
    }
}

// === HISTORY FUNCTIONS ===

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

function displayHistory(history) {
    if (history.length === 0) {
        historyBody.innerHTML = '<tr><td colspan="7" class="empty-message">No hay escaneos registrados</td></tr>';
        return;
    }
    
    historyBody.innerHTML = history.map((scan, index) => {
        let estado;
        let estadoClass;
        if (scan.estado === 'en_almacen_2') {
            estado = 'En Almacén 2';
            estadoClass = 'en-almacen';
        } else if (scan.estado === 'pendiente_ubicacion') {
            estado = 'Pendiente de ubicación';
            estadoClass = 'pendiente';
        } else {
            estado = 'Despachado';
            estadoClass = 'despachado';
        }
        const salida = scan.formatted_time_salida || '-';
        
        return `
            <tr>
                <td>${history.length - index}</td>
                <td><code>${scan.product_id}</code></td>
                <td>${scan.product_name}</td>
                <td>${scan.client}</td>
                <td>${scan.formatted_time_entrada}</td>
                <td>${salida}</td>
                <td><span class="status-badge ${estadoClass}">${estado}</span></td>
            </tr>
        `;
    }).join('');
}

function updateStats(totalScans) {
    totalScansEl.textContent = totalScans;
}

function getDispatchMode() {
    const checked = document.querySelector('input[name="dispatchMode"]:checked');
    return checked ? checked.value : 'estiba';
}

// === UTILITY FUNCTIONS ===

function showToast(message, type) {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// === ERROR HANDLING ===

window.addEventListener('error', (event) => {
    console.error('Error global:', event.error);
});

// Verificar soporte de cámara
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    updateScannerStatus('Tu navegador no soporta acceso a la cámara', 'error');
    startScanBtn.disabled = true;
}

// Exponer función para HTML
window.openDispatchModal = openDispatchModal;
