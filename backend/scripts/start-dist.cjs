'use strict';
/**
 * Entrada estável para produção: o Nest CLI em alguns ambientes invoca `node …/dist/main`
 * sem extensão, o que falha no Node 20+. Este script sempre carrega `dist/main.js`.
 */
const fs = require('fs');
const path = require('path');

const mainJs = path.join(__dirname, '..', 'dist', 'main.js');
if (!fs.existsSync(mainJs)) {
  console.error(
    '[backend] Arquivo não encontrado: dist/main.js\n' +
      'Rode antes: npm run build   (no diretório backend)\n',
  );
  process.exit(1);
}
require(mainJs);
