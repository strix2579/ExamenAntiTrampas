// ========================================================
// Este es el servidor (Backend) que procesa el examen y genera el Excel.
// Te dejé comentarios de qué puedes editar y qué no.
// =========================================================

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(express.static(__dirname));


// QUÉ PUEDES MODIFICAR: El nombre del archivo Excel final donde se guardan los reportes.
const excelFilePath = path.join(__dirname, 'resultados_examen_70.xlsx');

// NO TOCAR: Este Set guarda en memoria los números de control que ya enviaron examen para bloquearlos.
const intentos = new Set();

app.post('/submit', (req, res) => {
    const { apellidos, nombres, gradoGrupo, numeroControl, aciertos, cambiosPestana, usoIA, respuestas } = req.body;

    // Evitar re-envíos
    if (intentos.has(numeroControl)) {
        return res.status(403).send({ message: 'Examen ya enviado para este número de control.' });
    }
    intentos.add(numeroControl);

    const nombreCompleto = `${apellidos} ${nombres}`.toUpperCase();
    const grupo = gradoGrupo.toUpperCase();
    const diagnosticoIA = usoIA ? "🚨 SÍ" : "No";

    const filaData = [
        grupo,
        nombreCompleto,
        numeroControl,
        aciertos,
        cambiosPestana,
        diagnosticoIA,
        ...respuestas // Esto insertará las 70 opciones (A, B, C...) dinámicamente
    ];

    try {
        let wb;
        let ws;
        let data = [];

        if (fs.existsSync(excelFilePath)) {
            wb = xlsx.readFile(excelFilePath);
            const sheetName = wb.SheetNames[0];
            ws = wb.Sheets[sheetName];
            data = ws ? xlsx.utils.sheet_to_json(ws, { header: 1 }) : [];
        } else {
            wb = xlsx.utils.book_new();
        }

        // Si es un archivo nuevo o vacío, generar los encabezados
        // QUÉ PUEDES MODIFICAR: El nombre de estas columnas si quieres que el Excel luzca diferente.
        if (data.length === 0) {
            const headers = ["Grado y Grupo", "Nombre (Apellidos, Nombre)", "No. Control", "Calificación", "Salidas Pestaña", "Hizo Trampa (IA)"];
            // Agregar las 70 columnas de preguntas P1, P2, P3... P70
            for (let i = 1; i <= 70; i++) headers.push(`P${i}`);
            data.push(headers);
        }

        data.push(filaData);

        // Extraer los encabezados para ordenar solo la lista de alumnos
        const headersRow = data.shift();

        // ORDENAR: 1° por Grado/Grupo y 2° alfabéticamente por Apellidos/Nombre
        data.sort((a, b) => {
            const grpA = String(a[0] || "");
            const grpB = String(b[0] || "");
            if (grpA < grpB) return -1;
            if (grpA > grpB) return 1;

            const nomA = String(a[1] || "");
            const nomB = String(b[1] || "");
            return nomA.localeCompare(nomB);
        });

        // Volver a poner los encabezados arriba
        data.unshift(headersRow);

        // Ajuste automático de tamaño de columnas (Auto-fit)
        const colWidths = headersRow.map((_, colIndex) => {
            let maxStrLen = 0;
            data.forEach(row => {
                const val = row[colIndex] ? String(row[colIndex]) : "";
                if (val.length > maxStrLen) maxStrLen = val.length;
            });
            // Añadir un pequeño margen de 2, con un mínimo de 5 caracteres de ancho
            return { wch: Math.max(maxStrLen + 2, 5) };
        });

        const newWs = xlsx.utils.aoa_to_sheet(data);
        newWs['!cols'] = colWidths;

        const sheetName = "Reporte Examen 70";

        wb.Sheets[wb.SheetNames[0] || sheetName] = newWs;
        if (wb.SheetNames.length === 0) xlsx.utils.book_append_sheet(wb, newWs, sheetName);

        xlsx.writeFile(wb, excelFilePath);

        console.log(`[EXAMEN RECIBIDO] ${nombreCompleto} (${grupo}) guardado y ordenado.`);
        res.status(200).send({ message: 'Respuestas guardadas correctamente.' });
    } catch (err) {
        console.error('Error al guardar el Excel:', err.message);
        intentos.delete(numeroControl); // Permitir reintento si falló el guardado
        res.status(500).send({ message: 'El archivo Excel está abierto en la computadora del profesor. Pídele que lo cierre y vuelve a intentar enviar.' });
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor backend honeypot (70 PREGUNTAS) corriendo en el puerto ${PORT}`);
});
