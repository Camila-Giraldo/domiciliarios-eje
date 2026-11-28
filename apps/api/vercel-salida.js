// Vercel exige un directorio de salida con contenido; la API vive en la función api/index.js.
const fs = require('fs');
fs.mkdirSync('public', { recursive: true });
fs.writeFileSync('public/index.html', '<!doctype html><meta charset="utf-8"><title>Domiciliarios Eje</title><p>API de Domiciliarios Eje.</p>\n');
