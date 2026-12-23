// TESTE DAS FOTOS (Klaus 22/12): cada modelo da biblioteca tem foto, e a foto foi feita com as peças que o modelo tem hoje.
// Se um modelo mudar, a foto fica velha e este teste reprova. Para refazer: ferramentas/fotos/LEIA.md; depois rode: node testes/teste-fotos.js --aceitar
const fs = require('fs'), path = require('path'), vm = require('vm'), { raiz } = require('./comum.js'), ARQ = path.join(raiz, 'fotos/modelos.json');
const ctx = { console, Math }; vm.createContext(ctx); ['calc.js', 'modelos.js', 'desenho.js', 'desenho3d.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(raiz, f), 'utf8'), ctx, { filename: f }));
const { MOVEL, MODELOS, DESENHO3D } = vm.runInContext('({ MOVEL, MODELOS, DESENHO3D })', ctx), falhas = [], agora = {};
const conta = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
MODELOS.lista.filter(m => m.id !== 'livre').forEach(m => { const p = MODELOS.criar(m.id), R = MOVEL.ehMulti(p) ? MOVEL.calcProjeto(p) : MOVEL.calcular(p);
  agora[m.id] = conta(JSON.stringify([DESENHO3D.caixas(R, false).filter(b => !b.casa).map(b => [b.cod || '', b.x, b.y, b.z, b.w, b.h, b.d, b.c, b.porta && [b.porta.lado, b.porta.perf]].map(v => typeof v === 'number' ? Math.round(v) : v)), (p.opt.puxador || {}).tipo])); });
if (process.argv.includes('--aceitar')) { fs.writeFileSync(ARQ, JSON.stringify(agora, null, 1) + '\n'); console.log('Fotos: registro atualizado, ' + Object.keys(agora).length + ' modelos'); }
else { const reg = fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ, 'utf8')) : {};
  Object.keys(agora).forEach(id => { const f = path.join(raiz, 'fotos', id + '.jpg'); if (!fs.existsSync(f)) falhas.push(id + ': falta a foto'); else if (fs.statSync(f).size < 5000 || fs.statSync(f).size > 120000) falhas.push(id + ': foto vazia ou pesada demais'); else if (reg[id] !== agora[id]) falhas.push(id + ': o modelo mudou e a foto é antiga'); });
  falhas.forEach(f => console.log('  ✗ ' + f)); console.log(`Fotos: ${Object.keys(agora).length} modelos com foto conferida, ${falhas.length} com problema`); process.exitCode = falhas.length ? 1 : 0; }
