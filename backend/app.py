from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from datetime import datetime
import json
import os

app = Flask(__name__, static_folder='../frontend')
CORS(app)

# Rutas de archivos
PRODUCTS_FILE = '../data/products.json'
HISTORY_FILE = '../data/scan_history.json'

# Configuración de Almacén 2 (Secciones y ubicaciones)
SECTION1_ROWS = 26
SECTION1_COLS = [
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'
]
# En filas 18 y 19 NO existen columnas A y B
SECTION1_ROWS_WITHOUT_AB = {18, 19}

SECTION2_ROWS = 13
SECTION2_COLS = [
    'Ñ', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'
]

# Cargar productos desde JSON
def load_products():
    with open(PRODUCTS_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)

# Cargar historial
def load_history():
    if os.path.exists(HISTORY_FILE):
        with open(HISTORY_FILE, 'r', encoding='utf-8') as f:
            return json.load(f)
    return []


def is_valid_location(section, row, col):
    """Validar que una ubicación (sección, fila, columna) exista en el layout."""
    if section == 1:
        if not (1 <= row <= SECTION1_ROWS):
            return False
        if col not in SECTION1_COLS:
            return False
        # Filas 18 y 19 sin columnas A y B
        if row in SECTION1_ROWS_WITHOUT_AB and col in {'A', 'B'}:
            return False
        return True
    elif section == 2:
        if not (1 <= row <= SECTION2_ROWS):
            return False
        if col not in SECTION2_COLS:
            return False
        return True
    else:
        return False


def build_location_code(row, col):
    """Construir código de ubicación tipo F18A."""
    return f"F{row}{col}"


def get_occupied_locations(history):
    """Obtener mapa de ubicaciones ocupadas en Almacén 2.

    Considera escaneos con estado 'en_almacen_2' y cajas_restantes > 0.
    """
    occupied = {}
    for scan in history:
        if scan.get('estado') != 'en_almacen_2':
            continue
        cajas_restantes = scan.get('cajas_restantes', 1)
        if cajas_restantes <= 0:
            continue
        section = scan.get('seccion')
        row = scan.get('fila')
        col = scan.get('columna')
        if section is None or row is None or col is None:
            continue
        key = (section, row, col)
        occupied[key] = {
            'scan_id': scan.get('id'),
            'product_id': scan.get('product_id'),
            'product_name': scan.get('product_name'),
            'part_number': scan.get('part_number'),
            'client': scan.get('client'),
            'cajas_restantes': cajas_restantes,
            'timestamp_entrada': scan.get('timestamp_entrada')
        }
    return occupied


def build_layout(history):
    """Construir layout de seccion 1 y 2 con información de ocupación."""
    occupied = get_occupied_locations(history)

    section1 = []
    for row in range(1, SECTION1_ROWS + 1):
        row_cells = []
        # Iterar columnas en orden descendente N→A
        for col in reversed(SECTION1_COLS):
            if row in SECTION1_ROWS_WITHOUT_AB and col in {'A', 'B'}:
                # Celda inexistente (no se usa)
                row_cells.append({
                    'exists': False,
                    'section': 1,
                    'row': row,
                    'col': col
                })
                continue
            key = (1, row, col)
            cell = {
                'exists': True,
                'section': 1,
                'row': row,
                'col': col,
                'location_code': build_location_code(row, col),
                'occupied': key in occupied,
                'scan': occupied.get(key)
            }
            row_cells.append(cell)
        section1.append(row_cells)

    section2 = []
    for row in range(1, SECTION2_ROWS + 1):
        row_cells = []
        # Iterar columnas en orden descendente Z→Ñ
        for col in reversed(SECTION2_COLS):
            key = (2, row, col)
            cell = {
                'exists': True,
                'section': 2,
                'row': row,
                'col': col,
                'location_code': build_location_code(row, col),
                'occupied': key in occupied,
                'scan': occupied.get(key)
            }
            row_cells.append(cell)
        section2.append(row_cells)

    return {
        'section1': section1,
        'section2': section2
    }

# Guardar productos
def save_products(products):
    with open(PRODUCTS_FILE, 'w', encoding='utf-8') as f:
        json.dump(products, f, indent=2, ensure_ascii=False)

# Guardar historial
def save_history(history):
    # Asegurar que el directorio de historial exista
    history_dir = os.path.dirname(HISTORY_FILE)
    if history_dir and not os.path.exists(history_dir):
        os.makedirs(history_dir, exist_ok=True)
    with open(HISTORY_FILE, 'w', encoding='utf-8') as f:
        json.dump(history, f, indent=2, ensure_ascii=False)

# Endpoint: Buscar producto por ID
@app.route('/api/product/<product_id>', methods=['GET'])
def get_product(product_id):
    products = load_products()
    product = next((p for p in products if p['ID'] == product_id), None)
    
    if product:
        return jsonify({'success': True, 'product': product})
    else:
        return jsonify({'success': False, 'message': 'Producto no encontrado en la base de datos'}), 404

# Endpoint: Registrar escaneo (Entrada a Almacén 2)
@app.route('/api/scan', methods=['POST'])
def register_scan():
    data = request.json
    product_id = data.get('product_id')
    
    if not product_id:
        return jsonify({'success': False, 'message': 'ID de producto no proporcionado'}), 400
    
    # Buscar producto
    products = load_products()
    product = next((p for p in products if p['ID'] == product_id), None)
    
    if not product:
        return jsonify({'success': False, 'message': 'Producto no encontrado en la base de datos'}), 404
    
    # Verificar inventario en Almacén 1
    inventario = product.get('inventario_almacen_1', 0)
    if inventario <= 0:
        return jsonify({'success': False, 'message': 'No hay inventario disponible en Almacén 1'}), 400
    
    # Datos de cantidades por estiba/cajas
    # Suposición: 1 estiba = 5 cajas (40 piezas). Si en el JSON existe otra lógica, se puede ajustar aquí.
    ESTIBA_CAJAS = 5
    cajas_totales = ESTIBA_CAJAS

    # Registrar escaneo
    history = load_history()
    scan_entry = {
        'id': len(history) + 1,
        'product_id': product_id,
        'product_name': product['Descripción'],
        'part_number': product['Número de parte'],
        'client': product['Cliente'],
        'timestamp_entrada': datetime.now().isoformat(),
        'formatted_time_entrada': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        # Nuevo flujo: primero queda pendiente de asignar ubicación
        'estado': 'pendiente_ubicacion',
        # Información de almacén / ubicación (se llenará cuando el usuario elija la celda)
        'almacen': 2,
        'seccion': None,
        'fila': None,
        'columna': None,
        'ubicacion': None,
        # Cantidades por estiba/cajas
        'cajas_totales': cajas_totales,
        'cajas_restantes': cajas_totales,
        'timestamp_salida': None,
        'formatted_time_salida': None,
        'notas_salida': None
    }
    
    history.append(scan_entry)
    save_history(history)
    
    # Decrementar inventario de Almacén 1
    product['inventario_almacen_1'] = inventario - 1
    save_products(products)
    
    return jsonify({
        'success': True,
        'message': 'Producto registrado en Almacén 2',
        'product': product,
        'scan': scan_entry
    })

# Endpoint: Obtener historial de escaneos
@app.route('/api/history', methods=['GET'])
def get_history():
    history = load_history()
    # Ordenar por timestamp descendente (más reciente primero)
    history.reverse()
    return jsonify({'success': True, 'history': history})

# Endpoint: Obtener estadísticas
@app.route('/api/stats', methods=['GET'])
def get_stats():
    history = load_history()
    
    # Contar escaneos por producto
    product_counts = {}
    for scan in history:
        pid = scan['product_id']
        if pid in product_counts:
            product_counts[pid]['count'] += 1
        else:
            product_counts[pid] = {
                'product_id': pid,
                'product_name': scan['product_name'],
                'count': 1
            }
    
    stats = {
        'total_scans': len(history),
        'product_counts': list(product_counts.values())
    }
    
    return jsonify({'success': True, 'stats': stats})

# Endpoint: Obtener productos disponibles en Almacén 2 (FIFO)
@app.route('/api/warehouse2/available', methods=['GET'])
def get_warehouse2_available():
    history = load_history()
    
    # Filtrar solo productos en Almacén 2 con cajas restantes
    available = [
        scan for scan in history
        if scan.get('estado') == 'en_almacen_2' and scan.get('cajas_restantes', 1) > 0
    ]
    
    # Agrupar por product_id y obtener el más antiguo de cada uno (FIFO global entre secciones)
    fifo_products = {}
    for scan in available:
        pid = scan['product_id']
        if pid not in fifo_products:
            fifo_products[pid] = scan
        else:
            # Mantener el más antiguo
            if scan['timestamp_entrada'] < fifo_products[pid]['timestamp_entrada']:
                fifo_products[pid] = scan
    
    return jsonify({
        'success': True,
        'available': available,
        'fifo_products': list(fifo_products.values())
    })

# Endpoint: Obtener layout de ubicaciones de Almacén 2 (sección 1 y 2)
@app.route('/api/warehouse2/layout', methods=['GET'])
def get_warehouse2_layout():
    history = load_history()
    layout = build_layout(history)
    return jsonify({'success': True, 'layout': layout})


# Endpoint: Obtener escaneos pendientes de asignar ubicación
@app.route('/api/warehouse2/pending', methods=['GET'])
def get_pending_locations():
    history = load_history()
    pending = [
        scan for scan in history
        if scan.get('estado') == 'pendiente_ubicacion'
    ]
    return jsonify({'success': True, 'pending': pending})


# Endpoint: Asignar ubicación a un producto escaneado en Almacén 2 (uno a uno)
@app.route('/api/warehouse2/assign_location', methods=['POST'])
def assign_location():
    data = request.json
    scan_id = data.get('scan_id')
    section = data.get('seccion')
    row = data.get('fila')
    col = data.get('columna')

    if not scan_id:
        return jsonify({'success': False, 'message': 'ID de escaneo no proporcionado'}), 400
    if section is None or row is None or col is None:
        return jsonify({'success': False, 'message': 'Sección, fila y columna son obligatorios'}), 400

    try:
        section = int(section)
        row = int(row)
    except (TypeError, ValueError):
        return jsonify({'success': False, 'message': 'Sección y fila deben ser numéricos'}), 400

    col = str(col).upper()

    if not is_valid_location(section, row, col):
        return jsonify({'success': False, 'message': 'Ubicación no válida en el layout del almacén'}), 400

    history = load_history()

    # Buscar el escaneo
    scan_index = next((i for i, s in enumerate(history) if s['id'] == scan_id), None)
    if scan_index is None:
        return jsonify({'success': False, 'message': 'Escaneo no encontrado'}), 404

    scan = history[scan_index]

    # Solo se puede asignar ubicación a escaneos pendientes
    if scan.get('estado') != 'pendiente_ubicacion':
        return jsonify({'success': False, 'message': 'El producto no está pendiente de ubicación'}), 400

    # Verificar que el escaneo no tenga ya ubicación asignada
    if scan.get('ubicacion'):
        return jsonify({'success': False, 'message': 'Este producto ya tiene una ubicación asignada'}), 400

    # Verificar que la ubicación no esté ocupada por otro producto
    occupied = get_occupied_locations(history)
    key = (section, row, col)
    if key in occupied:
        return jsonify({'success': False, 'message': 'La ubicación seleccionada ya está ocupada'}), 400

    # Asignar ubicación y marcar como en almacén 2
    location_code = build_location_code(row, col)
    scan['almacen'] = 2
    scan['seccion'] = section
    scan['fila'] = row
    scan['columna'] = col
    scan['ubicacion'] = location_code
    scan['estado'] = 'en_almacen_2'

    history[scan_index] = scan
    save_history(history)

    return jsonify({
        'success': True,
        'message': 'Ubicación asignada correctamente',
        'scan': scan
    })


# Endpoint: Asignar ubicaciones en lote a varios escaneos
@app.route('/api/warehouse2/assign_locations_batch', methods=['POST'])
def assign_locations_batch():
    data = request.json
    scan_ids = data.get('scan_ids') or []
    locations = data.get('locations') or []

    if not scan_ids or not locations:
        return jsonify({'success': False, 'message': 'Debe seleccionar escaneos y ubicaciones'}), 400

    if len(scan_ids) != len(locations):
        return jsonify({'success': False, 'message': 'La cantidad de escaneos y de ubicaciones debe ser la misma'}), 400

    # Normalizar y validar ubicaciones
    normalized_locations = []
    seen_keys = set()
    for loc in locations:
        try:
            section = int(loc.get('seccion'))
            row = int(loc.get('fila'))
        except (TypeError, ValueError):
            return jsonify({'success': False, 'message': 'Sección y fila de ubicación deben ser numéricos'}), 400
        col = str(loc.get('columna')).upper()
        if not is_valid_location(section, row, col):
            return jsonify({'success': False, 'message': 'Una de las ubicaciones no es válida en el layout del almacén'}), 400
        key = (section, row, col)
        if key in seen_keys:
            return jsonify({'success': False, 'message': 'Hay ubicaciones repetidas en la selección'}, 400)
        seen_keys.add(key)
        normalized_locations.append({'seccion': section, 'fila': row, 'columna': col, 'key': key})

    history = load_history()

    # Índice rápido por id de escaneo
    scans_by_id = {scan['id']: (idx, scan) for idx, scan in enumerate(history)}

    # Validar escaneos y estado
    for scan_id in scan_ids:
        if scan_id not in scans_by_id:
            return jsonify({'success': False, 'message': f'Escaneo con ID {scan_id} no encontrado'}), 400
        idx, scan = scans_by_id[scan_id]
        if scan.get('estado') != 'pendiente_ubicacion':
            return jsonify({'success': False, 'message': f'El escaneo {scan_id} no está pendiente de ubicación'}), 400
        if scan.get('ubicacion'):
            return jsonify({'success': False, 'message': f'El escaneo {scan_id} ya tiene una ubicación asignada'}), 400

    # Verificar ocupación actual en el historial
    occupied = get_occupied_locations(history)
    for loc in normalized_locations:
        if loc['key'] in occupied:
            return jsonify({'success': False, 'message': 'Alguna de las ubicaciones seleccionadas ya está ocupada'}, 400)

    # Asignar en el orden recibido: scan_ids[i] -> locations[i]
    updated_scans = []
    for scan_id, loc in zip(scan_ids, normalized_locations):
        idx, scan = scans_by_id[scan_id]
        location_code = build_location_code(loc['fila'], loc['columna'])
        scan['almacen'] = 2
        scan['seccion'] = loc['seccion']
        scan['fila'] = loc['fila']
        scan['columna'] = loc['columna']
        scan['ubicacion'] = location_code
        scan['estado'] = 'en_almacen_2'
        history[idx] = scan
        updated_scans.append(scan)

    save_history(history)

    return jsonify({
        'success': True,
        'message': 'Ubicaciones asignadas correctamente',
        'scans': updated_scans
    })


# Endpoint: Registrar salida de Almacén 2 (con validación FIFO y cantidades)
@app.route('/api/warehouse2/dispatch', methods=['POST'])
def dispatch_from_warehouse2():
    data = request.json
    scan_id = data.get('scan_id')
    notas = data.get('notas', '')
    modo = data.get('modo', 'estiba')  # 'estiba' o 'cajas'
    cajas_a_sacar = data.get('cajas', None)
    
    if not scan_id:
        return jsonify({'success': False, 'message': 'ID de escaneo no proporcionado'}), 400
    
    history = load_history()
    
    # Buscar el escaneo
    scan_index = next((i for i, s in enumerate(history) if s['id'] == scan_id), None)
    
    if scan_index is None:
        return jsonify({'success': False, 'message': 'Escaneo no encontrado'}), 404
    
    scan = history[scan_index]
    
    # Verificar que esté en Almacén 2
    if scan.get('estado') != 'en_almacen_2':
        return jsonify({'success': False, 'message': 'Este producto ya fue despachado'}), 400
    
    # Cantidades actuales
    cajas_restantes = scan.get('cajas_restantes', 1)
    if cajas_restantes <= 0:
        return jsonify({'success': False, 'message': 'Este producto ya no tiene cajas disponibles en almacén'}, 400)
    
    # Validación FIFO: verificar que sea el más antiguo de su tipo entre todas las secciones
    product_id = scan['product_id']
    available_same_product = [
        s for s in history
        if s['product_id'] == product_id and s.get('estado') == 'en_almacen_2' and s.get('cajas_restantes', 1) > 0
    ]
    
    # Ordenar por timestamp de entrada
    available_same_product.sort(key=lambda x: x['timestamp_entrada'])
    
    # El primero debe ser el que estamos intentando despachar
    if available_same_product and available_same_product[0]['id'] != scan_id:
        oldest = available_same_product[0]
        return jsonify({
            'success': False,
            'message': f'Debe despachar primero el producto registrado el {oldest["formatted_time_entrada"]} (ID: {oldest["id"]})',
            'oldest_scan': oldest
        }), 400
    
    # Aplicar salida según modo
    if modo == 'cajas':
        if cajas_a_sacar is None:
            return jsonify({'success': False, 'message': 'Debe especificar la cantidad de cajas a sacar'}), 400
        try:
            cajas_a_sacar = int(cajas_a_sacar)
        except (TypeError, ValueError):
            return jsonify({'success': False, 'message': 'La cantidad de cajas debe ser un número entero'}), 400
        if cajas_a_sacar <= 0:
            return jsonify({'success': False, 'message': 'La cantidad de cajas debe ser mayor a 0'}), 400
        # Limitar salida parcial entre 1 y 4 cajas
        if cajas_a_sacar > 4:
            return jsonify({'success': False, 'message': 'Solo puede despachar entre 1 y 4 cajas. Para sacar la estiba completa use la opción de estiba completa.'}), 400
        if cajas_a_sacar > cajas_restantes:
            return jsonify({'success': False, 'message': 'No hay suficientes cajas en esta ubicación'}, 400)
        cajas_restantes -= cajas_a_sacar
    else:
        # modo estiba: sacar todas las cajas restantes
        cajas_restantes = 0

    scan['cajas_restantes'] = cajas_restantes

    # Si ya no quedan cajas, marcar como despachado y liberar ubicación
    if cajas_restantes <= 0:
        scan['estado'] = 'despachado'
        scan['timestamp_salida'] = datetime.now().isoformat()
        scan['formatted_time_salida'] = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        scan['notas_salida'] = notas
    else:
        # Si aún quedan cajas, registrar nota pero mantener estado en almacén
        scan['notas_salida'] = notas

    history[scan_index] = scan
    save_history(history)
    
    return jsonify({
        'success': True,
        'message': 'Salida registrada correctamente',
        'scan': scan
    })

# Servir frontend
@app.route('/')
def index():
    return send_from_directory('../frontend', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('../frontend', path)

if __name__ == '__main__':
    # Crear archivo de historial si no existe
    if not os.path.exists(HISTORY_FILE):
        save_history([])
    
    print("🚀 Servidor Flask iniciado")
    print("📱 Accede a: http://localhost:8000")
    app.run(debug=True, host='0.0.0.0', port=8000)
