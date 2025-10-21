# 🧾 Procesador de Títulos del Automotor (DNRPA)

Automatiza la **lectura, extracción de datos y organización** de documentos PDF emitidos por el Registro Nacional de la Propiedad del Automotor (DNRPA).  
Ideal para concesionarias, empresas con flota o gestores automotores que reciben múltiples títulos digitales y necesitan estructurar la información.

---

## 📘 Descripción General

El script lee archivos PDF de **Títulos del Automotor**, extrae los datos principales (vehículo, titular, fechas, etc.), y genera:

- Carpeta estructurada por **Titular → Dominio–Modelo**
- Copia del PDF con nombre normalizado (`TIT_<DOMINIO>.pdf`)
- Archivo **JSON** con los datos clave
- Archivo `_meta.json` con metadatos del procesamiento
- Archivo resumen `resumen_lote.json` con todos los resultados del lote

Soporta procesamiento por lotes, rutas personalizadas y modo debug.

---

## ⚙️ Características Principales

- 📂 **Procesamiento por lotes** de múltiples PDFs en una carpeta.  
- 🧠 **Extracción inteligente** de datos mediante expresiones regulares.  
- 🗂️ **Organización jerárquica**: `Titular/Dominio–Modelo/`.  
- 🧾 **Exportación JSON estructurada** (ideal para integraciones posteriores).  
- ✏️ **Renombrado automático** → `TIT_<DOMINIO>.pdf`.  
- 🧮 **Resumen general** de cada ejecución (`resumen_lote.json`).  
- 🧰 **Modo debug** para visualizar rutas, archivos leídos y pasos del flujo.

---

## 🧩 Requisitos

- **Node.js v22 o superior**
- **npm** (incluido con Node)
- Dependencias:
  - [`pdf-parse`](https://www.npmjs.com/package/pdf-parse)
  - [`fs-extra`](https://www.npmjs.com/package/fs-extra)

---

## 🔧 Instalación

```bash
# Clonar el repositorio
git clone https://github.com/tuusuario/procesar-titulos.git
cd procesar-titulos

# Instalar dependencias
npm install
```

---

## 🚀 Uso Básico

Colocá tus archivos PDF en una carpeta llamada `entrada/` al nivel del proyecto.

```bash
npm start
```

Esto ejecuta el comando:

```bash
node ./procesar_titulos.mjs --in ./entrada --out ./salidas
```

Por defecto, creará una estructura así:

```
salidas/
└── KOMPAS SRL/
    └── AF997GN–HILUX SR/
        ├── TIT_AF997GN.pdf
        ├── TIT_AF997GN.json
        ├── _meta.json
        └── resumen_lote.json
```

---

## 💻 Uso Interactivo / Personalizado

Podés ejecutar el script con argumentos:

```bash
node procesar_titulos.mjs --in ./mis_pdfs --out ./salidas --debug
```

### Parámetros disponibles

| Flag | Descripción | Ejemplo |
|------|--------------|---------|
| `--in` | Carpeta de entrada con PDFs | `--in ./entrada` |
| `--out` | Carpeta donde se generarán resultados | `--out ./salidas` |
| `--files` | Lista específica de PDFs separados por coma | `--files "./A.pdf,./B.pdf"` |
| `--debug` | Activa logs detallados del proceso | `--debug` |

---

## 🧾 Salida Esperada

### Ejemplo de `TIT_AF997GN.json`

```json
{
  "documento": { "tipo": "Titulo del Automotor (DNRPA)", "fuente": "PDF" },
  "dominio": "AF997GN",
  "titular": {
    "nombre": "KOMPAS SRL",
    "cuit": "30-71643821-6",
    "domicilio": {
      "calle": "Av. Ex Combatientes de Malvinas 3571",
      "localidad": "SALTA",
      "provincia": "SALTA"
    }
  },
  "vehiculo": {
    "marca": "68-TOYOTA",
    "modelo": "BL-HILUX 4X4 DC SR 2.8 TDI 6 MT",
    "modelo_simple": "HILUX SR",
    "tipo": "20-PICK-UP",
    "anio_fabricacion": 2023,
    "anio_modelo": 2023,
    "motor": { "marca": "TOYOTA", "numero": "1GD-G380595" },
    "chasis": { "marca": "TOYOTA", "numero": "8AJKA3CD9P3110901" },
    "uso": "Priv.-Serv. alquil.s/conduct",
    "peso_kg": 2100,
    "carga_kg": 810
  },
  "fechas": {
    "inscripcion_inicial": "17/05/2023",
    "adquisicion": "27/03/2023"
  }
}
```

---

## 🧠 Notas Técnicas

- El proyecto está escrito en **ESM puro** (compatible con Node ≥22).  
- Internamente usa `createRequire()` para importar `pdf-parse` de forma segura.  
- Cada PDF se parsea con `pdf-parse`, se analiza mediante expresiones regulares (`RegExp`) y se vuelca en objetos JavaScript.  
- La estructura de carpetas y nombres se sanitiza automáticamente con `safeName()` para evitar errores de caracteres especiales.  
- La función `modeloSimpleDesdeModeloCompleto()` detecta versiones típicas de vehículos (`SR, SRV, SRX, LTZ, etc.`) para nombrar carpetas más limpias.

---

## ⚠️ Problemas Conocidos

| Tipo | Descripción | Solución |
|------|--------------|-----------|
| 🧩 `pdf-parse` ENOENT `test/data/...` | Bug de importación en ESM | Solucionado con `createRequire()` |
| 📄 PDFs escaneados (sin texto embebido) | OCR no implementado | Convertir a PDF con texto o aplicar OCR previo |
| 🧾 Campos faltantes | Cambios en formato del PDF | Ajustar regex en `extraerDatosDesdeTexto()` |

---

## 💡 Casos de Uso Ideales

- 📂 Procesar grandes lotes de títulos digitales DNRPA.  
- 🏢 Integrar con sistemas ERP, flota o CRM.  
- 🧮 Indexar datos automotores en bases JSON/SQL.  
- 📊 Control documental y verificación de titularidades.  
- ⚙️ Pipeline automatizado con scripts o CI/CD.

---

## 🚫 Limitaciones Conocidas

- No procesa PDFs sin texto (escaneos o imágenes puras).  
- No interpreta **códigos QR** ni **firmas digitales** (solo texto).  
- No realiza OCR (requiere texto extraíble).  
- Solo pensado para **Títulos del Automotor DNRPA** (no cédulas ni RTOs).  
- Los nombres de modelos se interpretan heurísticamente; pueden requerir ajuste en casos atípicos.  

---

## 🧰 Desarrollo y Contribución

Contribuciones son bienvenidas 🙌

1. Forkeá el repo.  
2. Creá una rama (`feature/nueva-funcionalidad`).  
3. Hacé tus commits.  
4. Abrí un Pull Request.

---

## 🪪 Licencia

[MIT License](LICENSE)

---

## 👤 Autor

**Max**  
📍 Salta, Argentina  
💬 Proyecto personal de automatización documental  
📧 *(podés añadir tu contacto o enlace a GitHub)*

---

### ⭐ ¡Si te fue útil, dejá una estrella en GitHub!
