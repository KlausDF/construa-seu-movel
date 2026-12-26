// TESTE DO CUSTO (Klaus 25/12): a prévia de custo soma tudo o que o móvel compra, avisa o que está sem preço e bate nos móveis copiados e juntos.
// A conta esperada é refeita aqui, direto das peças, chapas, fita e ferragens, sem usar o preco.js.
const vm = require('vm'), fs = require('fs'), path = require('path'), { raiz, gavEstante, VARIANTES } = require('./comum.js'), ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const ctx = { console, Math, Date, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, atob, btoa, TextEncoder, TextDecoder, Blob, URL, location: { origin: 'https://exemplo', pathname: '/' }, navigator: { userAgent: 'node' } };
ctx.window = ctx.self = ctx.globalThis = ctx; vm.createContext(ctx);
['lib/jspdf.umd.min.js', 'lib/jspdf.plugin.autotable.min.js', 'lib/qrcode.js', 'calc.js', 'modelos.js', 'textos.js', 'desenho.js', 'desenho3d.js', 'seguranca.js', 'prova.js', 'ficha.js', 'preco.js', 'pdf.js'].forEach(f => vm.runInContext(ler(f), ctx, { filename: f }));
const { MOVEL, MODELOS, PDFS, PRECO } = vm.runInContext('({ MOVEL, MODELOS, PDFS, PRECO })', ctx), falhas = []; let n = 0;
const ok = (c, t) => { n++; if (!c && !falhas.includes(t)) falhas.push(t); }, perto = (a, b) => Math.abs(a - b) < 0.011, cp = x => JSON.parse(JSON.stringify(x));
[['489,90', 489.9], ['1.234,56', 1234.56], ['R$ 1.234', 1234], ['489.90', 489.9], ['0', 0], ['', null], ['abc', null], ['-5', null], ['1,2,3', null], ['12.34,5', null], ['300', 300]].forEach(([s, v]) => ok(PRECO.ler(s) === v, `preço "${s}" virou ${PRECO.ler(s)}, e devia ser ${v}`));
ok(PRECO.din(1234567.5) === 'R$ 1.234.567,50' && PRECO.din(0) === 'R$ 0,00', 'valor em reais escrito errado');
const CH = 300, CORTE = 20, COLA = 1.5, ROLO = 40, PCT = 9, UNI = 7;   // preços do teste: chapa, corte por chapa, cola por metro, rolo de 20 m, caixa com 100, ferragem por unidade
const tabela = its => Object.fromEntries(its.map(i => [i.k, i.g === 'chapa' ? { v: CH } : i.k === 'sv|corte' ? { v: CORTE } : i.k === 'sv|cola' ? { v: COLA } : i.g === 'fita' ? { v: ROLO, q: 20 } : i.pac ? { v: PCT, q: 100 } : { v: UNI }]));
const pacote = /^(Parafuso|Tapa-furo|Arruela|Pino de|Cadeirinha|Calço|Suporte de prateleira)/;
function esperado(chapas, fitaPorCor, ferr) {
  let t = 0; chapas.forEach(e => e.chapas.forEach(c => t += (c.meia ? CH / 2 : CH) + CORTE)); let mm = 0;
  Object.values(fitaPorCor).forEach(v => { mm += v; t += Math.ceil(Math.ceil(v / 100) / 10 / 20 - 1e-9) * ROLO; }); t += Math.ceil(mm / 100) / 10 * COLA;
  const g = {}; ferr.forEach(f => { const k = f.item + (/^Corrediça/.test(f.item) ? parseInt(f.esp) : ''); (g[k] = g[k] || { q: 0, f }).q += f.qtd; });
  Object.values(g).forEach(({ q, f }) => { t += pacote.test(f.item) || f.un === 'm' ? Math.ceil(q / 100 - 1e-9) * PCT : q * UNI; }); return Math.round(t * 100) / 100;
}
const fitaR = R => { const o = {}, FC = R.fitaC || { x: R.fita }; Object.keys(FC).forEach(c => Object.keys(FC[c]).forEach(l => Object.values(FC[c][l]).forEach(v => { o[c + l] = (o[c + l] || 0) + v; }))); return o; };
MODELOS.lista.forEach(m => Object.keys(VARIANTES).forEach(v => {
  const p = MODELOS.criar(m.id); p.id = 'a'; p.historico = []; p.cli = { nome: 'Teste' }; [p.opt].concat((p.modulos || []).map(x => x.opt)).filter(Boolean).forEach(VARIANTES[v]); gavEstante(MOVEL, p, v);
  const R = MOVEL.ehMulti(p) ? MOVEL.calcProjeto(cp(p)) : MOVEL.calcular(cp(p)), nm = `${m.nome} (${v})`; if (R.alertas.length) return;
  const its = PRECO.itens(R), T = tabela(its), K = PRECO.conta(its, T, { mao: 200, outros: 50, lucro: 40 }), e = esperado(R.chapas, fitaR(R), R.ferragens);
  ok(new Set(its.map(i => i.k)).size === its.length, `${nm}: item repetido na lista de preços`); ok(its.every(i => i.qtd > 0 && i.nome && i.txt), `${nm}: item sem quantidade`);
  ok(perto(K.material, e), `${nm}: material ${K.material}, e a conta refeita dá ${e}`); ok(!K.faltam && perto(K.custo, e + 250) && perto(K.preco, K.custo * 1.4), `${nm}: custo, lucro ou preço não fecha`);
  const nada = PRECO.conta(its, {}, {}); ok(nada.nada && nada.faltam === its.length && nada.material === 0, `${nm}: sem preço nenhum, devia avisar tudo`);
  its.forEach(i => { const t = Object.assign({}, T); delete t[i.k]; ok(PRECO.conta(its, t, {}).faltam === 1, `${nm}: tirar o preço de ${i.nome} não foi avisado`); if (i.pac) ok(PRECO.conta(its, Object.assign({}, T, { [i.k]: { v: 5 } }), {}).faltam === 1, `${nm}: ${i.nome} sem dizer quantos vêm não foi avisado`); ok(PRECO.conta(its, Object.assign({}, T, { [i.k]: { v: 0 } }), {}).faltam === 0, `${nm}: ${i.nome} com preço 0 não foi aceito`); });
  if (!['pronto', 'rasgo', 'rasgoOculta'].includes(v)) return;
  // cópia: o mesmo valor nos dois; juntos, a conta sai das chapas, da fita e das ferragens somadas
  const q = cp(p); q.id = 'b'; const C = MOVEL.calcCliente([p, q]), kc = PRECO.itens(C), J = PRECO.conta(kc, T, {}), k2 = PRECO.conta(PRECO.itens(C.projs[1].R), T, { mao: 200, outros: 50, lucro: 40 });
  ok(perto(k2.preco, K.preco), `${nm}: a cópia saiu com outro preço`); ok(kc.length === its.length && kc.every(i => T[i.k]) && !J.faltam, `${nm}: os dois juntos pedem item que o móvel sozinho não tem`);
  const FJ = {}; Object.keys(C.fita).forEach(k => { const a = k.split('|'); FJ[a[0] + a[1]] = (FJ[a[0] + a[1]] || 0) + C.fita[k]; }); const ej = esperado(C.chapas, FJ, C.ferragens); ok(perto(J.material, ej), `${nm}: os dois juntos dão ${J.material}, e a conta refeita dá ${ej}`);
  if (v === 'pronto') { const G = { ls: [K, k2].map((k, i) => ({ letra: 'AB'[i], nome: p.nome, k })), material: K.material * 2, extra: 500, lucro: K.lucro * 2, preco: K.preco * 2, junto: J.material, faltam: 0 }, s = PDFS.custo(R, K, G).output();
    ok(s.includes(PRECO.din(K.preco)) && s.includes(PRECO.din(K.preco * 2)) && /PARA VOC/.test(s), `${nm}: o PDF de custo saiu sem o preço ou sem o aviso`); ok(PDFS.custo(R, nada, null).output().includes('PARCIAL'), `${nm}: PDF sem preços não diz que é parcial`);
    ['loja', 'pedido'].forEach(d => ok(!PDFS[d](R).output().includes('R$'), `${nm}: ${d} saiu com valor em reais`)); }
}));
// o preço nunca entra no projeto, senão iria no link do cliente
const app = ler('app.js'); ok(!/\bp\.(precos|custo)\b/.test(app) && /delete pc\.contrato/.test(app), 'o app guarda preço dentro do projeto, e ele iria no link do cliente');
falhas.slice(0, 20).forEach(f => console.log('  ✗ ' + f)); console.log(`Custo: ${n} conferências (preços, falta de preço, cópias e móveis juntos), ${falhas.length} com problema`); process.exitCode = falhas.length || !n ? 1 : 0;
