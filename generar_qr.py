"""
Script para generar códigos QR de prueba para los productos
Instala primero: pip install qrcode[pil]
"""

try:
    import qrcode
    import json
    import os
except ImportError:
    print("⚠️  Instala la biblioteca qrcode primero:")
    print("   pip install qrcode[pil]")
    exit(1)

# Crear carpeta para QR codes
os.makedirs('qr_codes', exist_ok=True)

# Leer productos
with open('data/products.json', 'r', encoding='utf-8') as f:
    products = json.load(f)

print(f"🎯 Generando códigos QR para {len(products)} productos...\n")

for product in products:
    product_id = product['ID']
    product_name = product['Descripción']
    
    # Crear código QR
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    
    qr.add_data(product_id)
    qr.make(fit=True)
    
    # Crear imagen
    img = qr.make_image(fill_color="black", back_color="white")
    
    # Guardar imagen
    filename = f"qr_codes/{product_id}.png"
    img.save(filename)
    
    print(f"✅ {product_name}")
    print(f"   ID: {product_id}")
    print(f"   Archivo: {filename}\n")

print(f"🎉 ¡Listo! Códigos QR guardados en la carpeta 'qr_codes/'")
print(f"\n💡 Consejo: Abre los archivos PNG y escanéalos con tu aplicación")
