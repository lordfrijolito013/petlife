// Carga datos.js y nucleo.js del sitio en Node, para comparar sus cálculos con los del SQL
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..', '..', '..');
global.window = {}; global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
global.addEventListener = () => {}; global.document = {}; global.location = { href: '' }; global.navigator = {}; global.matchMedia = () => ({ matches: false });
(0, eval)(fs.readFileSync(path.join(raiz, 'datos.js'), 'utf8'));
(0, eval)(fs.readFileSync(path.join(raiz, 'nucleo.js'), 'utf8'));
module.exports = window.PetlifeNucleo;
