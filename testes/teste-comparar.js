// TESTE DE COMPARAR LOJAS (Klaus 30/12): o mesmo móvel em 3 lojas, com a chapa de cada uma. A conta esperada é refeita aqui, sem usar o preco.js nem o comparar.js.
// Confere: total certo, loja com algo faltando nunca vira a mais barata, valor fechado, frete, orçamento vencido, móvel mudado, preferência, histórico, cópia entre aparelhos e PDFs.
const vm = require('vm'), fs = require('fs'), path = require('path'), { raiz } = require('./comum.js'), ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const ctx = { console, Math, Date, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, atob, btoa, TextEncoder, TextDecoder, Blob, URL, location: { origin: 'https://exemplo', pathname: '/' }, navigator: { userAgent: 'node' } };
ctx.window = ctx.self = ctx.globalThis = ctx; vm.createContext(ctx);
['lib/jspdf.umd.min.js', 'lib/jspdf.plugin.autotable.min.js', 'lib/qrcode.js', 'calc.js', 'modelos.js', 'textos.js', 'desenho.js', 'desenho3d.js', 'seguranca.js', 'prova.js', 'ficha.js', 'preco.js', 'comparar.js', 'pdf.js'].forEach(f => vm.runInContext(ler(f), ctx, { filename: f }));
const { MOVEL, MODELOS, PDFS, PRECO, FICHA, COMPARAR: CP } = vm.runInContext('({ MOVEL, MODELOS, PDFS, PRECO, FICHA, COMPARAR })', ctx), falhas = [], cp = x => JSON.parse(JSON.stringify(x)); let n = 0;
const ok = (c, t) => { n++; if (!c && !falhas.includes(t)) falhas.push(t); }, perto = (a, b) => Math.abs(a - b) < 0.011, calc = p => MOVEL.ehMulti(p) ? MOVEL.calcProjeto(p) : MOVEL.calcular(p), HOJE = '2026-12-30';
const pacote = /^(Parafuso|Tapa-furo|Arruela|Pino de|Cadeirinha|Calço|Suporte de prateleira)/;
const LOJAS = [{ id: 'l1', nome: 'Loja 1', ch: 300, corte: 20, cola: 1.5, rolo: 40, pct: 9, uni: 7, frete: 80, ficha: { chapa: '2750x1850', meia: 'todas', serra: 3 } }, { id: 'l2', nome: 'Loja 2', ch: 280, corte: 25, cola: 1.2, rolo: 38, pct: 8, uni: 9, frete: 0, ficha: { chapa: '2600x1830', meia: 'nao', serra: 5 } }, { id: 'l3', nome: 'Loja 3', ch: 350, corte: 0, cola: 1, rolo: 45, pct: 12, uni: 6, frete: 150.5, ficha: { chapa: '2750x1830', meia: 'branco', fita: 0.45 } }];
const tabela = (its, x) => Object.fromEntries(its.map(i => [i.k, i.g === 'chapa' ? { v: x.ch } : i.k === 'sv|corte' ? { v: x.corte } : i.k === 'sv|cola' ? { v: x.cola } : i.g === 'fita' ? { v: x.rolo, q: 20 } : i.pac ? { v: x.pct, q: 100 } : { v: x.uni }]));
function esperado(R, x) {   // [chapas, serviço e fita ; ferragens], direto do plano de corte e da lista
  let a = 0, b = 0, mm = 0; R.chapas.forEach(e => e.chapas.forEach(c => a += (c.meia ? x.ch / 2 : x.ch) + x.corte)); const F = {}, FC = R.fitaC || { x: R.fita }; Object.keys(FC).forEach(c => Object.keys(FC[c]).forEach(l => Object.values(FC[c][l]).forEach(v => { F[c + l] = (F[c + l] || 0) + v; })));
  Object.values(F).forEach(v => { mm += v; a += Math.ceil(Math.ceil(v / 100) / 10 / 20 - 1e-9) * x.rolo; }); a += Math.ceil(mm / 100) / 10 * x.cola;
  const g = {}; R.ferragens.forEach(f => { const k = f.item + (/^Corrediça/.test(f.item) ? parseInt(f.esp) : ''); (g[k] = g[k] || { q: 0, f }).q += f.qtd; }); Object.values(g).forEach(({ q, f }) => { b += pacote.test(f.item) || f.un === 'm' ? Math.ceil(q / 100 - 1e-9) * x.pct : q * x.uni; }); return [a, b];
}
let medido = 0, mudado = 0;
MODELOS.lista.forEach(m => {
  const base = MODELOS.criar(m.id); base.id = 'm1'; base.historico = [];
  const ls = LOJAS.map(x => { const p = FICHA.aplicar(cp(base), x.ficha), R = calc(p); return { x, p, R, l: { id: x.id, nome: x.nome, ficha: x.ficha, ferr: true } }; }); if (ls.some(q => q.R.alertas.length)) return;
  const dados = q => CP.de({ lojas: { a: { itens: tabela(PRECO.itens(q.R), q.x), cond: { frete: q.x.frete, validade: '2027-01-15' } } } }, 'a'), av = (q, d, R) => CP.avaliar({ loja: q.l, dados: d, R: R || q.R, geral: {}, movel: 'm1', hoje: HOJE });
  const A = ls.map(q => av(q, dados(q))), e = ls.map(q => { const [a, b] = esperado(q.R, q.x); return Math.round((a + b + q.x.frete) * 100) / 100; }), C = CP.comparar(A);
  A.forEach((a, i) => ok(a.vale && perto(a.total, e[i]), `${m.nome}: na ${a.nome} deu ${a.total}, e a conta refeita dá ${e[i]}`)); const min = Math.min(...e); ok(C.baratas && perto(C.baratas[0].total, min) && A[e.indexOf(min)].id === C.baratas[0].id, `${m.nome}: apontou a loja errada como a mais barata`);
  // o que falta nunca vira zero: a mais barata sem um preço, sem frete ou vencida sai da disputa
  const k = e.indexOf(min), q = ls[k], tira = f => { const d = cp(dados(q)); f(d); return CP.comparar(A.map((a, i) => i === k ? av(q, d) : a)); };
  [['sem preço', d => delete d.itens[Object.keys(d.itens)[0]]], ['sem frete', d => delete d.cond.frete], ['vencida', d => { d.cond.validade = '2026-12-29'; }]].forEach(([t, f]) => { const c = tira(f); ok(c.baratas && c.baratas[0].id !== q.x.id && c.fora.length === 1, `${m.nome}: loja ${t} continuou como a mais barata`); });
  // loja que não vende ferragens: entra o preço da tabela geral
  { const d = cp(dados(q)), [a] = esperado(q.R, q.x), g = tabela(PRECO.itens(q.R), LOJAS[(k + 1) % 3]), b = esperado(q.R, LOJAS[(k + 1) % 3])[1]; d.semFerr = true; const r = CP.avaliar({ loja: q.l, dados: d, R: q.R, geral: g, movel: 'm1', hoje: HOJE }); ok(r.vale && perto(r.total, a + b + q.x.frete), `${m.nome}: ferragens de fora somadas errado`); }
  // valor fechado: troca chapa, serviço e fita; as ferragens só se a loja disse que estão nele
  [true, false].forEach(ferr => { const d = cp(dados(q)); d.cot.m1 = { valor: 1000, ferr, foto: CP.foto(q.R) }; if (ferr) d.itens = {}; const r = av(q, d), b = ferr ? 0 : esperado(q.R, q.x)[1]; ok(r.vale && perto(r.total, 1000 + b + q.x.frete), `${m.nome}: valor fechado ${ferr ? 'com' : 'sem'} ferragens deu ${r.total}`);
    const K = r.K, P2 = Object.assign({}, K, { loja: 'Loja 1', velho: [] }), s = PDFS.custo(q.R, P2, null).output(); ok(s.includes('Valor fechado da loja') && s.includes(PRECO.din(1000)) && !/undefined|NaN/.test(s), `${m.nome}: PDF de custo sem o valor fechado`);
    // medir a chapa não é mudar o móvel; mudar 5 cm é
    const pm = cp(q.p); [pm.opt].concat((pm.modulos || []).map(x => x.opt)).filter(Boolean).forEach(o => { o.reais = { 15: 14.7, 18: 17.8 }; }); const Rm = calc(pm); if (!Rm.alertas.length) { const t = CP.mudou(d.cot.m1.foto, Rm); if (!t.length) medido++; else mudado++; }
    const Rg = calc(Object.assign(cp(q.p), base.modulos ? {} : { L: q.p.L + 50 })); if (!base.modulos && !Rg.alertas.length) { const rg = av(q, d, Rg); ok(rg.velha && !rg.vale, `${m.nome}: 5 cm a mais na largura, e o app não avisou que o orçamento é do móvel antigo`); } });
  { const s = PDFS.ficha(q.R).output(); ok(s.includes('G. Pre') && s.includes('Valor fechado deste m') && PRECO.itens(q.R).length > 3 && !/undefined|NaN/.test(s), `${m.nome}: folha para levar à loja sem o lugar dos preços`); ['loja', 'pedido'].forEach(d => ok(!PDFS[d](q.R).output().includes('R$'), `${m.nome}: ${d} saiu com valor em reais`)); }
});
ok(medido > mudado * 4, `medir a chapa acusou móvel mudado em ${mudado} de ${medido + mudado}`); ok(PDFS.ficha(null).output().includes('Chapa de MDF ____ mm'), 'folha em branco sem o lugar dos preços');
// só uma loja completa: não aponta a mais barata
{ const a = { id: 'a', vale: true, total: 5, nChapas: 1, falta: [] }, b = { id: 'b', vale: false, total: 1, nChapas: 1, falta: ['x'] }; ok(!CP.comparar([a, b]).baratas && !CP.comparar([a]).baratas && !CP.comparar([]).baratas, 'apontou a mais barata com uma loja só'); const t = CP.comparar([a, Object.assign({}, a, { id: 'c' })]); ok(t.baratas.length === 2 && t.dif === 0, 'empate não foi percebido'); }
// ficha que diz "as ferragens são de outra loja"
ok(!CP.vendeFerr(CP.de({}, 'x'), { ficha: {}, vende: false }) && CP.vendeFerr(CP.de({}, 'x'), { ficha: {}, ferr: false, vende: true }) && CP.vendeFerr(CP.de({}, 'x'), {}) && CP.vendeFerr({ semFerr: false }, { ficha: {}, vende: false }), 'quem vende as ferragens');
// preferência, histórico e cópia
{ let O = { lojas: {} }; CP.preferir(O, 'a', 1); CP.preferir(O, 'b', 1); ok(O.lojas.a.pref.n === 0 && O.lojas.b.pref.n === 1, 'duas lojas com a mesma preferência');
  CP.fechar(O, 'a', 'm1', { nome: 'M', prev: 10 }); CP.fechar(O, 'a', 'm1', { nome: 'M', prev: 12 }); ok(CP.compras(O.lojas.a).length === 1 && CP.compras(O.lojas.a)[0].prev === 12, 'fechar duas vezes repetiu a linha'); CP.fechar(O, 'b', 'm1', { nome: 'M', prev: 9 }); ok(!CP.compras(O.lojas.a).length && CP.compras(O.lojas.b).length === 1, 'trocou de loja e a compra que não houve ficou no histórico');
  O.lojas.b.hist[0].entrega = 'atraso'; CP.fechar(O, 'a', 'm1', { nome: 'M' }); ok(CP.compras(O.lojas.b).length === 1, 'apagou uma compra que aconteceu');
  const x = { lojas: { a: { itens: { k: { v: 1, em: 1 }, z: { v: 5, em: 1 } }, cond: { frete: 10, em: 5 }, pref: { n: 1, em: 1 } } } }, y = { lojas: { a: { itens: { k: { v: 2, em: 2 } }, cond: { frete: 20, em: 4 } }, b: { itens: {}, pref: { n: 1, em: 9 } } } }, j = CP.juntar(cp(x), cp(y)), j2 = CP.juntar(cp(y), cp(x));
  [j, j2].forEach(o => ok(o.lojas.a.itens.k.v === 2 && o.lojas.a.itens.z.v === 5 && o.lojas.a.cond.frete === 10 && o.lojas.a.pref.n === 0 && o.lojas.b.pref.n === 1, 'a cópia entre aparelhos perdeu ou trocou um dado da loja')); ok(CP.juntar(cp(x), undefined).lojas.a.itens.k.v === 1, 'cópia antiga, sem comparação, apagou os dados'); }
// preço, nota e histórico nunca entram no projeto nem na loja, que vão no link do cliente
const app = ler('app.js'); ok(!/\bp\.(orcam|cot|notas)\b/.test(app) && !/lojaFoto\([^)]*orc/.test(app) && /orcam: orcs\(\)/.test(app), 'dado da comparação dentro do projeto, ou fora da cópia de tudo');
falhas.slice(0, 20).forEach(f => console.log('  ✗ ' + f)); console.log(`Comparar lojas: ${n} conferências (3 lojas, valor fechado, falta, validade, móvel mudado, cópia e PDFs), ${falhas.length} com problema`); process.exitCode = falhas.length || !n ? 1 : 0;
