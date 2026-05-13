const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf-8');

// 1. Reemplazar la generación de bancoPreguntas y trampas
let newPreguntas = "const bancoPreguntas = [\n";
for(let i=1; i<=70; i++) {
    newPreguntas += `            { \n                q: "/* AQUÍ VA LA PREGUNTA ${i} */", \n                options: ["A) /* OPCIÓN A */", "B) /* OPCIÓN B */", "C) /* OPCIÓN C */", "D) /* OPCIÓN D */"], \n                answer: "A) /* OPCIÓN A */"\n            },\n`;
}
newPreguntas += "        ];\n\n";

newPreguntas += `        let trampaActivada = false;\n\n        document.addEventListener('copy', (e) => {\n            let copiedText = window.getSelection().toString().trim();\n            if(copiedText.length < 5) return;\n            \n            for (let i = 0; i < bancoPreguntas.length; i++) {\n                let cleanQ = bancoPreguntas[i].q;\n                if (cleanQ.length > 5 && (copiedText.includes(cleanQ) || cleanQ.includes(copiedText))) {\n                    let indiceCruzado = (bancoPreguntas.length - 1) - i;\n                    let pCruzada = bancoPreguntas[indiceCruzado];\n                    let textoFalso = pCruzada.q + '\\n' + pCruzada.options.join('\\n');\n                    \n                    e.clipboardData.setData('text/plain', textoFalso);\n                    e.preventDefault();\n                    trampaActivada = true;\n                    break;\n                }\n            }\n        });\n`;

// Extraer parte 1 (antes de bancoPreguntas)
const p1 = html.indexOf('const bancoPreguntas = [');
const p2 = html.indexOf('// MONITOREO DE PESTAÑAS');
html = html.substring(0, p1) + newPreguntas + '        ' + html.substring(p2);

// 2. Reemplazar logic de enviarExamen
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
console.log("Updated index.html");
