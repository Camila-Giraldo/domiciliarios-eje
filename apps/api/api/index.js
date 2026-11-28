// Función serverless de Vercel (ADR-001): toda petición entra aquí (ver vercel.json) y la atiende NestJS.
module.exports = require('../dist/vercel.js').default;
