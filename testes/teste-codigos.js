// TESTE DOS CÓDIGOS E DA QUANTIDADE FINAL (Klaus 23/12): o código da peça é o mesmo na tela, nos PDFs e na etiqueta, e o plano junto soma tudo.
// Motivo: a etiqueta dizia A11 e o app dizia P11; no guarda-roupa, o módulo aberto recomeçava no P01 e o PDF dizia P18; e o plano junto saía sem os furos e rasgos.
const vm = require('vm'), fs = require('fs'), path = require('path'), { raiz, gavEstante, VARIANTES } = require('./comum.js'), ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const ctx = { console, Math, Date, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, atob, btoa, TextEncoder, TextDecoder, Blob, URL, location: { origin: 'https://exemplo', pathname: '/' }, navigator: { userAgent: 'node' }, document: { addEventListener() { } } };
ctx.window = ctx.self = ctx.globalThis = ctx; vm.createContext(ctx);
['lib/jspdf.umd.min.js', 'lib/jspdf.plugin.autotable.min.js', 'lib/qrcode.js', 'calc.js', 'modelos.js', 'textos.js', 'desenho.js', 'desenho3d.js', 'seguranca.js', 'prova.js', 'ficha.js', 'pdf.js', 'ajuda.js', 'manual.js'].forEach(f => vm.runInContext(ler(f), ctx, { filename: f }));
const { MOVEL, MODELOS, PDFS, AJUDA, MANUAL } = vm.runInContext('({ MOVEL, MODELOS, PDFS, AJUDA, MANUAL })', ctx), falhas = [], cp = x => JSON.parse(JSON.stringify(x)); let n = 0;
const ok = (c, t) => { n++; if (!c && !falhas.includes(t)) falhas.push(t); }, soma = l => l.reduce((s, x) => s + x.qtd, 0);
MODELOS.lista.forEach(m => ['pronto', 'rasgo'].forEach(v => {
  const p = MODELOS.criar(m.id); p.id = 'pteste1'; p.historico = []; p.cli = { nome: 'Teste' }; [p.opt].concat((p.modulos || []).map(x => x.opt)).filter(Boolean).forEach(VARIANTES[v]); gavEstante(MOVEL, p, v);
  const e = MOVEL.espelhar(p); e.id = 'pteste2'; e.historico = []; const C = MOVEL.calcCliente([p, e]), R = C.projs[0].R, nm = `${m.nome} (${v})`; if (C.projs.some(x => x.R.alertas.length)) return;
  C.pecas.forEach(x => ok(x.id === x.movel + '-' + x.idOrig && C.projs.find(q => q.letra === x.movel).R.pecas.some(y => y.id === x.idOrig && y.nome === x.nome), `${nm}: a peça ${x.id} do plano junto não é a ${x.idOrig} do móvel ${x.movel}`));
  const tot = C.projs.reduce((s, x) => s + soma(x.R.pecas), 0); ok(soma(C.pecas) === tot && soma(C.separa) === tot, `${nm}: a quantidade final do plano junto não é a soma dos móveis`);
  const s = PDFS.cliente(C, { cli: 'Teste', prof: {}, etiquetas: true }).output(), J = { letra: 'A', n: 2, cod: PDFS.codJunto('Teste', [p, e]), cli: 'Teste' };
  ok(s.includes(`QUANTIDADE FINAL: ${tot} pe`), `${nm}: o plano junto saiu sem a quantidade final`); ok(s.includes(J.cod), `${nm}: o código do plano junto do PDF não é o que o app mostra`);
  // nome do móvel ao lado do código (Klaus 27/12): embaixo de cada chapa, em "Vai para" e no alto da lista de cada móvel
  { const chs = C.chapas.reduce((a, E) => a + E.chapas.length, 0), nv = t => s.split(t).length - 1; ok(C.projs.every(x => C.nomes[x.letra] === x.p.nome), `${nm}: letra com o nome de outro móvel`); ok(nv('veis desta chapa: ') === chs, `${nm}: chapa do plano junto sem o nome dos móveis`); C.projs.forEach(x => ok(nv(`vel ${x.letra}: `) >= 1 && nv(` para ${x.letra} \\(`) >= 1, `${nm}: lista do plano junto sem o nome do móvel ${x.letra}`)); }
  C.pecas.forEach(x => ok(s.split('(' + x.id + ')').length - 1 >= x.qtd + 1, `${nm}: falta etiqueta da peça ${x.id}`));
  [[null, ''], [J, 'A-']].forEach(([j, pre]) => { const t = PDFS.etiquetas(R, j).output(), q = soma(R.pecas); R.pecas.forEach(x => ok(t.split('(' + pre + x.id + ')').length - 1 === x.qtd, `${nm}: etiquetas da ${pre + x.id} não são ${x.qtd}`)); ok((t.match(/\/Type \/Page\b/g) || []).length === Math.ceil(q / 24), `${nm}: folha de etiquetas a mais ou a menos`); });
  const L = PDFS.loja(R).output(), us = t => t.split('. Usinagem').length - 1; ok(us(s) === us(L) + us(PDFS.loja(C.projs[1].R).output()), `${nm}: o plano junto não leva todas as usinagens (furos, recortes e rasgos)`);
  if (v === 'pronto') { ok(!/1 M.VEL S/.test(L), `${nm}: aviso de plano junto num móvel sozinho`); ['loja', 'pedido', 'manual', 'roteiro'].forEach(d => { const t = PDFS[d](R, J).output(); ok(t.includes(J.cod) && (d === 'manual' ? /VEL A\./ : /1 M.VEL S/).test(t), `${nm}: ${d} sem o aviso de onde está a quantidade final`); }); }
  // total de chapas (Klaus 24/12): por cor e no geral, contado de novo direto do plano de corte e escrito nos PDFs
  { const conta = (chs, pad) => { const o = {}; chs.forEach(E => E.chapas.forEach(c => { const k = E.cor || pad; o[k] = (o[k] || 0) + (c.meia ? 0.5 : 1); })); return o; }, val = x => x.i + x.m / 2, s2 = o => Object.values(o).reduce((a, b) => a + b, 0);
    [[MOVEL.totalChapas(R), conta(R.chapas, MOVEL.coresDe(p.opt).caixa.txt), 'móvel'], [C.tJun, conta(C.chapas), 'plano junto']].forEach(([T, o, q]) => {
      ok(val(T) === s2(o) && val(T) > 0, `${nm}: total de chapas do ${q} (${T.txt}) não é o do plano de corte (${s2(o)})`); ok(T.cores.length === Object.keys(o).length && T.cores.every(c => val(c) === o[c.cor] && c.esps.reduce((a, e) => a + val(e), 0) === val(c)), `${nm}: total de chapas por cor do ${q} não bate`); });
    ok(val(C.tJun) === C.nJun && val(C.tSep) === C.nSep, `${nm}: total do plano junto diferente da comparação`);
    const T = MOVEL.totalChapas(R); [['loja', L], ['pedido', PDFS.pedido(R).output()]].forEach(([d, t]) => ok(t.includes(`vel: ${T.txt}`) && t.includes('(TOTAL)'), `${nm}: ${d} sem o total de chapas`)); ok(s.includes('(TOTAL)') && s.includes(`(${C.tJun.txt})`), `${nm}: o plano junto saiu sem o total de chapas`); }
  // módulo aberto na tela = mesmo código do PDF
  if (p.modulos) { const RP = MOVEL.calcProjeto(cp(p)); p.modulos.forEach((mm, k) => { const q = cp(p); ['L', 'A', 'P', 'opt', 'andares', 'colL'].forEach(c => { if (mm[c] === undefined) delete q[c]; else q[c] = cp(mm[c]); }); q.mi = k;
    const pl = q.pilha; if (pl && pl.alta && (MOVEL.emTorres(q) ? mm.nivel < pl.alta : k < pl.alta && q.modulos.length > pl.alta)) q.opt.semPorta = true; else delete q.opt.semPorta;
    const r = MOVEL.calcular(q); ok(MOVEL.codigosDoProjeto(r, RP), `${nm}: o módulo ${k + 1} aberto não acha as peças dele no projeto`);
    r.pecas.forEach(x => ok(RP.pecas.some(y => y.id === x.id && y.nome === x.nome && y.L === x.L && y.C === x.C), `${nm}: módulo ${k + 1}, a ${x.id} da tela não é a ${x.id} do PDF`));
    const ids = r.pecas.map(x => x.id); r.chapas.forEach(E => E.chapas.forEach(c => c.pecas.forEach(x => ok(ids.includes(x.id), `${nm}: módulo ${k + 1}, o plano de corte mostra ${x.id}, que não está na lista`)))); ok(RP.indiceDe(RP.modDe(k).mod.k) >= 0, `${nm}: módulo ${k + 1} sem volta para a tela`); }); }
}));
// ajuda: todo botão "Entenda" abre uma pergunta que existe, e todo botão da resposta funciona
const ids = AJUDA.ITENS.map(x => x.id), app = ler('app.js'); ok(new Set(ids).size === ids.length, 'Ajuda: pergunta repetida');
[...app.matchAll(/ajudaBt\('(\w+)'\)/g)].forEach(x => ok(ids.includes(x[1]), 'Ajuda: falta a pergunta ' + x[1])); AJUDA.ITENS.forEach(x => (x.vai || []).forEach(v => ok(AJUDA.IR[v], `Ajuda: botão ${v} não existe`)));
// manual do usuário (Klaus 26/12): todo botão do app abre um assunto que existe, todo assunto está completo, e o exemplo de chapas é o que o app calcula
{ const T = MANUAL.TEMAS, mi = T.map(x => x.id); ok(new Set(mi).size === mi.length, 'Manual: assunto repetido');
  [...app.matchAll(/manualBt\('(\w+)'/g)].forEach(x => ok(mi.includes(x[1]), 'Manual: falta o assunto ' + x[1]));
  T.forEach(x => { ok(x.t && x.oque && (x.passos || x.html), `Manual: ${x.id} incompleto`); ok(!x.des || MANUAL.DES[x.des], `Manual: ${x.id} sem o desenho`); (x.vai || []).forEach(v => ok(AJUDA.IR[v], `Manual: botão ${v} não existe`)); (x.faq || []).forEach(v => ok(ids.includes(v), `Manual: pergunta ${v} não existe`)); });
  ['plano', 'prova', 'recados'].forEach(k => ok(mi.includes(k), 'Manual: falta ' + k)); AJUDA.ITENS.forEach(x => ok(x.id === 'manual' || T.some(t => (t.faq || []).includes(x.id)), `Manual: a pergunta ${x.id} não aparece em nenhum assunto`));
  const ex = ['ilha2', 'armarioP'].map(id => { const p = MODELOS.criar(id); p.id = 'ex' + id; p.historico = []; return p; }), C = MOVEL.calcCliente(ex), pl = T.find(x => x.id === 'plano').html, nt = v => String(Math.floor(v)) + (v % 1 ? ' e meia' : '');
  ok(pl.includes(`<td>${nt(C.nSep)}</td>`) && pl.includes(`<b>${nt(C.nJun)}</b>`), `Manual: o exemplo do plano junto mudou (${nt(C.nSep)} sozinhos, ${nt(C.nJun)} juntos)`); }
// versão igual em todo lugar, e todo arquivo da página guardado para funcionar sem internet
const ver = PDFS.APP.ver, sw = ler('sw.js'), ix = ler('index.html'); ok(sw.includes(`'csm-v1-${ver}'`), 'versão do sw.js diferente da do pdf.js');
[...ix.matchAll(/<script src="([^"?]+)(?:\?v=(\w+))?"/g)].forEach(x => { ok(sw.includes(`'${x[1]}'`), `${x[1]} não fica guardado para usar sem internet`); if (x[2]) ok(ver.endsWith(x[2]), `${x[1]} com versão antiga no index.html`); });
falhas.slice(0, 20).forEach(f => console.log('  ✗ ' + f)); console.log(`Códigos: ${n} conferências (tela, PDFs, etiquetas, quantidade final e ajuda), ${falhas.length} com problema`); process.exitCode = falhas.length ? 1 : 0;
