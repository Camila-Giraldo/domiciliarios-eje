/** Configuración de Jest para la API. Las pruebas de cada módulo viven en src/modulos/<modulo>/pruebas. */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  testTimeout: 120000,
};
