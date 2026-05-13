const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf-8');

// 1. Reemplazar la generación de bancoPreguntas y trampas
let newPreguntas = "const bancoPreguntas = [\n";
for(let i=1; i<=70; i++) {
    newPreguntas += `            { 
                q: "/* PREGUNTA ${i} REAL */", 
                options: ["A) /* OPCIÓN A */", "B) /* OPCIÓN B */", "C) /* OPCIÓN C */", "D) /* OPCIÓN D */"], 
                answer: "A) /* RESPUESTA CORRECTA */",
                trapCopy: "/* PREGUNTA ${i} FALSA (TRAMPA PARA IA) */",
                trapAnswer: "B) /* RESPUESTA QUE DARÁ LA IA */"
            },\n`;
}
newPreguntas += "        ];\n\n";

newPreguntas += `        let trampaActivada = false;

        document.addEventListener('copy', (e) => {
            let copiedText = window.getSelection().toString().trim();
            if(copiedText.length < 5) return;
            
            for (let i = 0; i < bancoPreguntas.length; i++) {
                let cleanQ = bancoPreguntas[i].q.replace(/\\/\\*.*?\\*\\//g, '').trim(); // Limpiar comentarios si quedan
                if(!cleanQ) cleanQ = bancoPreguntas[i].q;

                if (cleanQ.length > 5 && (copiedText.includes(cleanQ) || cleanQ.includes(copiedText))) {
                    let p = bancoPreguntas[i];
                    
                    if(p.trapCopy && p.trapCopy !== "") {
                        let textoFalso = p.trapCopy + '\\n' + p.options.join('\\n');
                        e.clipboardData.setData('text/plain', textoFalso);
                        e.preventDefault();
                        trampaActivada = true;
                        break;
                    }
                }
            }
        });\n`;

// Extraer parte 1 (antes de bancoPreguntas)
const p1 = html.indexOf('const bancoPreguntas = [');
const p2 = html.indexOf('// MONITOREO DE PESTAÑAS');
html = html.substring(0, p1) + newPreguntas + '        ' + html.substring(p2);

// Actualizar enviarExamen (añadir chequeo de trapAnswer también por seguridad)
const p3 = html.indexOf('        async function enviarExamen() {');
const p4 = html.indexOf('            try {');

let newEnviar = `        async function enviarExamen() {
            clearInterval(timerInterval);
            examStarted = false;

            let aciertos = 0;
            let respuestasAlumno = [];

            bancoPreguntas.forEach((p, index) => {
                const selected = document.querySelector(\`input[name="q\${index}"]:checked\`);
                if (selected) {
                    const optionValue = selected.value;
                    respuestasAlumno.push(optionValue.charAt(0)); 
                    
                    if (optionValue === p.answer) {
                        aciertos++;
                    } else if (p.trapAnswer && optionValue === p.trapAnswer) {
                        trampaActivada = true; // Si eligió la respuesta trampa, ¡lo agarramos!
                    }
                } else {
                    respuestasAlumno.push("-");
                }
            });

            const data = {
                apellidos: document.getElementById('studentLastNames').value,
                nombres: document.getElementById('studentNames').value,
                gradoGrupo: document.getElementById('studentGroup').value,
                numeroControl: document.getElementById('studentId').value,
                aciertos: \`\${aciertos} / 70\`,
                cambiosPestana: tabChanges,
                usoIA: trampaActivada,
                respuestas: respuestasAlumno
            };

`;

html = html.substring(0, p3) + newEnviar + html.substring(p4);

fs.writeFileSync('index.html', html);
console.log("Updated index.html con Honeypot Perfecto");
