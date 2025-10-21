#!/usr/bin/env node
/**
 * Procesador de Títulos del Automotor (DNRPA) - PDFs (ESM, Node v22)
 * ------------------------------------------------------------------
 * Uso:
 *   node procesar_titulos.mjs --in ./entrada --out ./salidas
 *   node procesar_titulos.mjs --files "./a.pdf,./b.pdf" --out ./salidas
 *
 * Dependencias:
 *   npm i pdf-parse fs-extra
 * - Logs detallados y chequeos de existencia de rutas
 * - Soporta --debug para verbosidad
 */

import fs from "fs-extra";
import path from "node:path";


// 🔁 Por esto:
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse"); // usa CJS de forma segura en ESM


// ----------------------- Utilidades -----------------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function clean(s) {
    return (s || "")
        .replace(/\u00A0/g, " ")
        .replace(/[ \t]+/g, " ")
        .replace(/\s+(\n|$)/g, "\n")
        .trim();
}

function safeName(s) {
    return clean(s)
        .replace(/[\/\\:*?"<>|]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function m(text, re, flags = "i") {
    const rx = new RegExp(re, flags);
    const mm = rx.exec(text);
    return mm ? clean(mm[1]) : null;
}

function modeloSimpleDesdeModeloCompleto(modeloCompleto) {
    if (!modeloCompleto) return null;
    const base = modeloCompleto.replace(/^[A-Z0-9]+-/, "");
    const tokens = base.split(/\s+/);
    let nombre = [];
    for (const tk of tokens) {
        if (/\d/.test(tk)) break;
        if (!/^(4X2|4X4|DC|CC|CS|CAB|CABINA|DOBLE|SIMPLE|AT|MT)$/i.test(tk)) {
            nombre.push(tk);
        }
    }
    if (nombre.length === 0) nombre = [tokens[0]];
    const versiones = ["SRX", "SRV", "SR", "DX", "XLS", "XLT", "XL", "XLE", "LTZ", "LT", "XRX", "HGT", "TREND", "HIGHLINE", "FULL"];
    const encontrada = tokens.find(t => versiones.includes(t.toUpperCase()));
    const nombreModelo = nombre.join(" ").toUpperCase();
    return encontrada ? `${nombreModelo} ${encontrada.toUpperCase()}` : nombreModelo;
}

function extraerDatosDesdeTexto(txt) {
    const text = clean(txt);
    const dominio = m(text, String.raw`n[uú]mero\s+de\s+dominio\s+([A-Z0-9]{6,8})`)
        || m(text, String.raw`Dominio\s*:\s*([A-Z0-9]{6,8})`)
        || m(text, String.raw`patente\s*:\s*([A-Z0-9]{6,8})`, "i");
    const fechaInscripcion = m(text, String.raw`Fecha\s+Inscripci[oó]n\s+Inicial\s*:\s*([0-9]{2}\/[0-9]{2}\/[0-9]{4})`);
    const fechaAdquisicion = m(text, String.raw`Fecha\s+de\s+Adquisici[oó]n\s*:\s*([0-9]{2}\/[0-9]{2}\/[0-9]{4})`);
    const titular = m(text, String.raw`Raz[oó]n\s+Social\s*:\s*(.+)`) || m(text, String.raw`Apellido.*?:\s*(.+)`);
    const cuitTitular = m(text, String.raw`Cuit\s*:\s*([0-9\-\.]+)`) || m(text, String.raw`CUIT\s*:\s*([0-9\-\.]+)`, "i");
    const marca = m(text, String.raw`Marca\s*:\s*([0-9A-Z\-\. ]+)`);
    const modelo = m(text, String.raw`Modelo\s*:\s*([A-Z0-9\- ]+)`);
    const tipo = m(text, String.raw`Tipo\s*:\s*([0-9A-Z\- ]+)`);
    const nroMotor = m(text, String.raw`Nro\.?\s*Motor\s*:\s*([A-Z0-9\-]+)`);
    const marcaMotor = m(text, String.raw`Mca\.?\s*Motor\s*:\s*([A-Z0-9\- ]+)`);
    const nroChasis = m(text, String.raw`Nro\.?\s*Chasis\s*:\s*([A-Z0-9\-]+)`);
    const marcaChasis = m(text, String.raw`Mca\.?\s*Chasis\s*:\s*([A-Z0-9\- ]+)`);
    const anioFab = m(text, String.raw`Fabricaci[oó]n\s+A[nñ]o\s*:\s*([0-9]{4})`);
    const anioModelo = m(text, String.raw`Modelo\s+A[nñ]o\s*:\s*([0-9]{4})`);
    const uso = m(text, String.raw`Uso\s*:\s*([^\n]+)`);
    const peso = m(text, String.raw`Peso\s*:\s*([0-9\.]+)\s*KG`);
    const carga = m(text, String.raw`Carga\s*:\s*([0-9\.]+)\s*KG`);
    const calle = m(text, String.raw`Calle\s*:\s*([^\n]+)`);
    const provincia = m(text, String.raw`Provincia\s*:\s*([^\n]+)`);
    const localidad = m(text, String.raw`Localidad\s*:\s*([^\n]+)`);
    const modeloSimple = modeloSimpleDesdeModeloCompleto(modelo);

    return {
        documento: { tipo: "Titulo del Automotor (DNRPA)", fuente: "PDF" },
        dominio: dominio || null,
        titular: {
            nombre: titular || null,
            cuit: cuitTitular || null,
            domicilio: { calle: calle || null, localidad: localidad || null, provincia: provincia || null },
        },
        vehiculo: {
            marca: marca || null,
            modelo: modelo || null,
            tipo: tipo || null,
            anio_fabricacion: anioFab ? Number(anioFab) : null,
            anio_modelo: anioModelo ? Number(anioModelo) : null,
            motor: { marca: marcaMotor || null, numero: nroMotor || null },
            chasis: { marca: marcaChasis || null, numero: nroChasis || null },
            uso: uso || null,
            peso_kg: peso ? Number(peso) : null,
            carga_kg: carga ? Number(carga) : null,
            modelo_simple: modeloSimple || null,
        },
        fechas: {
            inscripcion_inicial: fechaInscripcion || null,
            adquisicion: fechaAdquisicion || null,
        },
    };
}

async function materializarSalida(baseOutDir, datos, pdfBuffer, nombreOriginal, debug = false) {
    const titular = datos.titular?.nombre || "SIN_TITULAR";
    const dominio = datos.dominio || "SIN_DOMINIO";
    const modeloSimple = datos.vehiculo?.modelo_simple || "SIN_MODELO";

    const dirTitular = path.join(baseOutDir, safeName(titular));
    const dirUnidad = path.join(dirTitular, `${safeName(dominio)} – ${safeName(modeloSimple)}`);
    await fs.ensureDir(dirUnidad);
    if (debug) console.log(`[FS] Carpeta creada/confirmada: ${dirUnidad}`);

    const pdfNombre = `TIT_${safeName(dominio)}.pdf`;
    const rutaPDF = path.join(dirUnidad, pdfNombre);
    await fs.writeFile(rutaPDF, pdfBuffer);
    if (debug) console.log(`[FS] PDF guardado: ${rutaPDF}`);

    const jsonNombre = `TIT_${safeName(dominio)}.json`;
    const rutaJSON = path.join(dirUnidad, jsonNombre);
    await fs.writeJson(rutaJSON, datos, { spaces: 2 });
    if (debug) console.log(`[FS] JSON guardado: ${rutaJSON}`);

    const meta = {
        original_filename: path.basename(nombreOriginal || ""),
        saved_pdf: pdfNombre,
        saved_json: jsonNombre,
        generated_at_iso: new Date().toISOString(),
    };
    await fs.writeJson(path.join(dirUnidad, "_meta.json"), meta, { spaces: 2 });

    return { dir: dirUnidad, pdf: rutaPDF, json: rutaJSON, meta };
}

// ----------------------- CLI -----------------------

function parseArgs() {
    console.log("[ARGS] Procesando argumentos:", process.argv.slice(2));
    const args = process.argv.slice(2);
    const out = { inDir: null, outDir: "./salidas", fileList: null, debug: false };
    for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === "--in" || a === "--input") out.inDir = args[++i];
        else if (a === "--out" || a === "--output") out.outDir = args[++i];
        else if (a === "--files") out.fileList = args[++i];
        else if (a === "--debug") out.debug = true;
    }
    console.log("[ARGS] Configuración resultante:", out);
    if (!out.inDir && !out.fileList) {
        console.error("ERROR: Debes indicar --in <carpeta> o --files \"a.pdf,b.pdf\"");
        process.exit(1);
    }
    return out;
}

async function leerPDF(ruta) {
    const buffer = await fs.readFile(ruta);
    const data = await pdfParse(buffer);
    return { buffer, text: data.text };
}

async function main() {
    console.log("[INIT] Iniciando procesador de títulos...");
    const { inDir, outDir, fileList, debug } = parseArgs();

    const cwd = process.cwd();
    const inDirAbs = inDir ? path.resolve(cwd, inDir) : null;
    const outDirAbs = path.resolve(cwd, outDir);
    if (debug) {
        console.log(`[CFG] cwd: ${cwd}`);
        console.log(`[CFG] inDir (abs): ${inDirAbs}`);
        console.log(`[CFG] outDir (abs): ${outDirAbs}`);
    }

    // Validación de rutas
    if (inDirAbs) {
        const exists = await fs.pathExists(inDirAbs);
        if (!exists) {
            console.error(`ERROR: La carpeta de entrada no existe: ${inDirAbs}`);
            process.exit(1);
        }
    }

    await fs.ensureDir(outDirAbs);

    // Construir lista de archivos
    const archivos = [];
    if (fileList) {
        fileList.split(",").map(s => s.trim()).forEach(f => archivos.push(path.resolve(cwd, f)));
    }
    if (inDirAbs) {
        const todos = await fs.readdir(inDirAbs);
        for (const f of todos) {
            if (f.toLowerCase().endsWith(".pdf")) archivos.push(path.join(inDirAbs, f));
        }
    }

    console.log(`[INFO] PDFs encontrados: ${archivos.length}`);
    if (debug) archivos.forEach((f, i) => console.log(`  [${i + 1}] ${f}`));

    if (archivos.length === 0) {
        console.error("ERROR: No se encontraron PDFs para procesar. Verifica la carpeta de entrada y la extensión .pdf");
        process.exit(1);
    }

    const resumen = [];
    let ok = 0, fail = 0;

    for (const ruta of archivos) {
        try {
            if (debug) console.log(`[PDF] Leyendo: ${ruta}`);
            const { buffer, text } = await leerPDF(ruta);
            const datos = extraerDatosDesdeTexto(text);

            if (!datos.dominio) throw new Error("No se pudo extraer el DOMINIO.");
            if (!datos.vehiculo?.marca || !datos.vehiculo?.modelo) {
                console.warn(`AVISO: Marca/Modelo incompletos en ${path.basename(ruta)} (se guarda igual).`);
            }

            const mat = await materializarSalida(outDirAbs, datos, buffer, ruta, debug);
            resumen.push({
                archivo_entrada: ruta,
                salida_dir: mat.dir,
                salida_pdf: mat.pdf,
                salida_json: mat.json,
                dominio: datos.dominio,
                titular: datos.titular?.nombre || null,
                modelo: datos.vehiculo?.modelo || null,
                marca: datos.vehiculo?.marca || null,
            });
            ok++;
            console.log(`[OK] ${path.basename(ruta)} → ${datos.dominio}`);
            await sleep(20);
        } catch (e) {
            console.error(`[ERROR] ${path.basename(ruta)}: ${e.message}`);
            resumen.push({ archivo_entrada: ruta, error: e.message });
            fail++;
        }
    }

    const indexPath = path.join(outDirAbs, "resumen_lote.json");
    await fs.writeJson(indexPath, { procesados_ok: ok, procesados_error: fail, items: resumen }, { spaces: 2 });

    console.log("--------------------------------------------------");
    console.log(`Listo. OK: ${ok} | Error: ${fail}`);
    console.log(`Resumen lote: ${indexPath}`);
}

// Ejecutar main si este archivo es el punto de entrada
main().catch((e) => {
    console.error("ERROR general:", e);
    process.exit(1);
});

export { extraerDatosDesdeTexto, materializarSalida, modeloSimpleDesdeModeloCompleto };
