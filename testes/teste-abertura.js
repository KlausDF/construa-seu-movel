// TESTE DAS PORTAS ABRINDO (Klaus 27/12): "as portas do meio vão bater quando as duas abrirem juntas?" Nenhum teste girava duas portas ao mesmo tempo.
// 1. O aéreo dele, com o ângulo certo. 2. Todo móvel com porta, em todas as combinações: nenhuma raspa, e no 3D aberto nenhuma porta entra na outra (conta refeita aqui, pelos cantos).
// 3. Erros de propósito: portas apertadas demais têm que ser pegas.
// Roda: node testes/teste-abertura.js [--lista]     --lista mostra os móveis com portas de costas uma para a outra
const { carregar, montar, VARIANTES } = require('./comum.js'), A = carregar(), { MODELOS, MOVEL, SEGURANCA, DESENHO3D } = A, falhas = [], linhas = []; let n = 0, est = 0, pegou = 0;
const ok = (c, t) => { n++; if (!c && !falhas.includes(t)) falhas.push(t); };
// vista de cima: os 4 cantos da porta girada na dobradiça, como o 3D desenha
const cantos = b => { const dir = b.porta.lado === 'dir', s = dir ? -1 : 1, c = Math.cos(b.porta.ang), e = Math.sin(b.porta.ang), px = dir ? b.x + b.w : b.x, pz = b.z + b.d; return [[0, 0], [b.w, 0], [b.w, -b.d], [0, -b.d]].map(([u, v]) => [px + s * (u * c - v * e), pz + u * e + v * c]); };
const cruzam = (P, Q) => [P, Q].every(F => F.every((p, i) => { const q = F[(i + 1) % 4], nx = q[1] - p[1], nz = p[0] - q[0], l = Math.hypot(nx, nz), pr = K => K.map(k => (k[0] * nx + k[1] * nz) / l), a = pr(P), b = pr(Q); return Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)) > 0.05; }));
const batem = l => { const ps = l.filter(b => b.porta && b.porta.ang), r = []; ps.forEach((a, i) => ps.slice(i + 1).forEach(b => { if (Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 5 && cruzam(cantos(a), cantos(b))) r.push([a, b]); })); return r; };
// o aéreo do Klaus: 130 × 41 × 25 cm, 4 portas, divisória no meio, porta passando 1 cm embaixo
const aereo = (pux, B) => { const X = B || A, p = X.MODELOS.criar('aereoQuarto'); delete p.modulos; delete p.mi; Object.assign(p, { L: 1300, A: 410, P: 250, colL: [0, 0] }); p.opt.puxador = pux; p.andares = [0, 1].map(col => ({ tipo: 'portas', np: 0, h: 0, col, pint: 1 })); return X.MOVEL.calcular(p); };
{ const R = aereo({ tipo: 'passante', h: 25, pas: 10 }), g = SEGURANCA.aberturas(R), q = g.costas[0] || {}; ok(!R.alertas.length && g.portas === 4 && g.costas.length === 1 && !g.raspa.length && q.ang === 90 && q.outra === 70 && Math.abs(q.vao - 3) < 0.01, 'aéreo do Klaus: ' + JSON.stringify([g.portas, g.costas.length, g.raspa.length, q.ang, q.outra, q.vao]));
  ok(/portas 2 e 3 /.test(SEGURANCA.txtGiro(R)) && /até 90°/.test(SEGURANCA.txtGiro(R)), 'aéreo do Klaus: texto ' + SEGURANCA.txtGiro(R)); ok(!batem(DESENHO3D.caixas(R, true)).length, 'aéreo do Klaus: as portas se cruzam no 3D aberto');
  const l = DESENHO3D.caixas(R, true); l.forEach(b => { if (b.porta) b.porta.ang = 110 * Math.PI / 180; }); est++; if (batem(l).length === 1) pegou++; else falhas.push('escapou: as duas do meio em 110° ao mesmo tempo');
  const b = SEGURANCA.aberturas(aereo({ tipo: 'botao', h: 25 })).costas[0]; ok(b && b.ang >= 83 && b.ang <= 87, 'aéreo do Klaus com botão: ' + (b && b.ang)); }
// o mesmo aéreo em 2 módulos unidos (Klaus 27/12): cada porta do meio na sua lateral. A divisa entre módulos conta igual, e a largura total não muda
[['passante', 90], ['botao', 85]].forEach(([tipo, ang]) => { const p = JSON.parse(JSON.stringify(aereo({ tipo, h: 25, pas: 10 }).p)), R = MOVEL.calcProjeto(MOVEL.dividir(p, 2)), g = SEGURANCA.aberturas(R), q = g.costas[0] || {}; ok(!R.alertas.length && R.mods.length === 2 && p.modulos.reduce((s, m) => s + m.L, 0) === 1300 && g.portas === 4 && g.costas.length === 1 && !g.raspa.length && q.ang === ang, `aéreo do Klaus em 2 módulos (${tipo}): ` + JSON.stringify([g.portas, g.costas.length, q.ang]));
  ok(!batem(DESENHO3D.caixas(R, true)).length, 'aéreo do Klaus em 2 módulos: as portas se cruzam no 3D aberto'); });
MODELOS.lista.forEach(m => { let pares = 0, ang = 0, gav = 0; Object.keys(VARIANTES).forEach(v => { const R = montar(A, m.id, v); if (R.alertas.length || !(R.portas || []).length) return; const g = SEGURANCA.aberturas(R), l = DESENHO3D.caixas(R, true);
    ok(g.portas === l.filter(b => b.porta && b.frente).length, `${m.nome} (${v}): porta sem conferir`); g.raspa.forEach(q => ok(false, `${m.nome} (${v}): fresta de ${q.vao} mm, pede ${q.pede}`)); batem(l).forEach(([a, b]) => ok(false, `${m.nome} (${v}): portas em x ${a.x} e ${b.x} se cruzam no 3D aberto`)); n++;
    if (v === 'pronto') { pares = g.costas.length; ang = Math.min(...g.costas.map(q => q.ang)); gav = g.costas.some(q => q.gaveta); } }); if (pares) linhas.push(`${m.nome}: ${pares} par(es), juntas até ${ang}°${gav ? ', com gaveta por dentro' : ''}`); });
// erros de propósito, direto na conta: portas soltas lado a lado
const pt = (x, w, lado, d) => ({ frente: true, x, y: 0, z: 0, w, h: 400, d: d || 18, porta: { lado } }), caso = (nome, bx, quer) => { est++; const g = SEGURANCA.giro(bx, 'nenhum'); if (quer(g)) pegou++; else falhas.push('escapou: ' + nome + ' ' + JSON.stringify([g.raspa.length, g.costas.length])); };
caso('de costas com 2 mm de fresta, porta de 18 mm', [pt(0, 400, 'dir'), pt(402, 400, 'esq')], g => g.raspa.length === 1);
caso('de costas com 3 mm, porta de 22 mm', [pt(0, 400, 'dir', 22), pt(403, 400, 'esq', 22)], g => g.raspa.length === 1);
caso('dobradiça ao lado de uma porta fechada, com 1 mm', [pt(0, 400, 'esq'), pt(401, 400, 'esq')], g => g.raspa.length === 1);
caso('porta estreita e grossa, canto raspando no meio', [pt(0, 60, 'esq', 25), pt(63, 60, 'dir', 25)], g => g.raspa.length > 0);
caso('porta raspando numa frente de gaveta', [Object.assign(pt(0, 400), { porta: null }), pt(400.5, 400, 'esq')], g => g.raspa.length === 1);
caso('fresta certa de 3 mm não é erro', [pt(0, 400, 'dir'), pt(403, 400, 'esq')], g => !g.raspa.length && g.costas.length === 1);
{ const B = carregar({ arq: 'calc.js', de: 'meia = t / 2 - 1.5,', para: 'meia = t / 2,' }); est++; const S = B.SEGURANCA.conferir(aereo({ tipo: 'passante', h: 25, pas: 10 }, B)); if (S.falhas.some(f => f.grupo === 'giro')) pegou++; else falhas.push('escapou: portas do meio quase encostadas, na conta'); }
if (process.argv.includes('--lista')) console.log(linhas.join('\n')); falhas.slice(0, 20).forEach(f => console.log('  ✗ ' + f));
console.log(`Portas abrindo: ${MODELOS.lista.length} móveis, ${n} conferências, ${linhas.length} móveis com portas de costas uma para a outra, ${est} erros de propósito, ${pegou} pegos, ${falhas.length} com problema`); process.exitCode = falhas.length ? 1 : 0;
