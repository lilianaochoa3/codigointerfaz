import csv
import json

# Leer el CSV y convertir a JSON
with open('Base de datos.csv', 'r', encoding='utf-8') as csv_file:
    csv_reader = csv.DictReader(csv_file)
    products = []
    
    for row in csv_reader:
        # Limpiar espacios en blanco de las claves
        cleaned_row = {key.strip(): value.strip() for key, value in row.items()}
        products.append(cleaned_row)

# Guardar como JSON
with open('data/products.json', 'w', encoding='utf-8') as json_file:
    json.dump(products, json_file, indent=2, ensure_ascii=False)

print(f"✓ Convertidos {len(products)} productos a JSON")
print(f"✓ Archivo guardado en: data/products.json")
