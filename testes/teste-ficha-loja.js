// TESTE DA FICHA DA LOJA (Klaus 22/12): passa as respostas de 4 lojas bem diferentes em cada móvel da biblioteca e confere se o app se ajustou:
// o móvel continua fechando, por fora não muda, o plano usa a chapa e a serra da loja, a corrediça existe na loja, e o que ela não entrega vira aviso.
// Roda: node testes/teste-ficha-loja.js
const vm = require('vm'), fs = require('fs'), path = require('path'), { raiz } = require('./comum.js');
const ARQS = ['lib/jspdf.umd.min.js', 'lib/jspdf.plugin.autotable.min.js', 'lib/qrcode.js', 'calc.js', 'modelos.js', 'textos.js', 'desenho.js', 'desenho3d.js', 'seguranca.js', 'prova.js', 'ficha.js', 'preco.js', 'comparar.js', 'pdf.js'], FONTE = ARQS.map(f => fs.readFileSync(path.join(raiz, f), 'utf8'));
function carregar(troca) {
  const ctx = { console, Math, Date, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, atob, btoa, TextEncoder, TextDecoder, Blob, URL, location: { origin: 'https://exemplo', pathname: '/' }, navigator: { userAgent: 'node' } }; ctx.window = ctx.self = ctx.globalThis = ctx; vm.createContext(ctx);
  ARQS.forEach((f, i) => { let s = FONTE[i]; if (troca && troca[0] === f) { if (s.split(troca[1]).length !== 2) throw new Error('trecho para estragar não existe: ' + troca[1]); s = s.replace(troca[1], () => troca[2]); } vm.runInContext(s, ctx, { filename: f }); });
  return vm.runInContext('({ MOVEL, MODELOS, PDFS, SEGURANCA, FICHA })', ctx);
}
const LOJAS = {
  completa: { chapa: '2750x1830', esps: [3, 6, 9, 15, 18, 25], meia: 'todas', serra: 3, tiraCorte: 15, fita: 0.45, fitaLarg: 22, fitaMin: 3, tiraFita: 40, desconta: 'sim', furos: 'sim', rasgo: 'sim', corrTipo: 'tele', corrMarca: 'Marca X', corrTem: [250, 300, 350, 400, 450, 500, 550, 600], corrf: 12.7, corrA: 45, rodH: 70, perfH: 25 },
  limitada: { chapa: '2600x1830', esps: [6, 15], meia: 'nao', serra: 5, tiraCorte: 50, fita: 1, fitaMin: 15, tiraFita: 80, desconta: 'nao', furos: 'nao', rasgo: 'nao', corrTipo: 'tele', corrTem: [300, 400, 500], corrf: 13, corrA: 35, rodH: 55, perfH: 30 },
  oculta: { serra: 3.2, meia: 'branco', corrTipo: 'oculta', corrTem: [300, 350, 450], corrOc: 42, corrMC: 10, corrRb: 13 },
  soCorte: { serra: 6, tiraFita: 60, meia: 'nao' }
};
function testar(A, comPdf) {
  const { MOVEL, MODELOS, PDFS, SEGURANCA, FICHA } = A, falhas = [], calc = p => MOVEL.ehMulti(p) ? MOVEL.calcProjeto(p) : MOVEL.calcular(p), foto = R => JSON.stringify(R.pecas.map(x => [x.id, x.nome, x.L, x.C, x.cL, x.cC, x.esp, x.qtd])); let n = 0;
  MODELOS.lista.forEach(m => { const base = MODELOS.criar(m.id); base.id = 'teste'; base.historico = []; const R0 = calc(base), f0 = foto(R0);
    { const p = JSON.parse(JSON.stringify(base)); FICHA.aplicar(p, {}); if (JSON.stringify(p) !== JSON.stringify(base)) falhas.push(m.nome + ': ficha em branco mudou o projeto'); }
    ['', 'cava'].forEach(pux => Object.entries(LOJAS).forEach(([nl, v]) => { n++; const p = JSON.parse(JSON.stringify(base)), ck = (c, t) => { if (!c) falhas.push(`${m.nome} (${nl}${pux && ', cava'}): ${t}`); };
      if (pux) [p.opt].concat((p.modulos || []).map(x => x.opt)).filter(Boolean).forEach(o => { o.puxador = { tipo: 'cava', h: 25, pos: 'auto', livre: true }; });
      const fora = [p.L, p.A, p.P].join(), Ra = calc(p); FICHA.aplicar(p, v); const R = calc(p), a = FICHA.atual(p);
      ck([p.L, p.A, p.P].join() === fora, 'mudou a medida de fora'); Object.keys(v).forEach(k => ck(JSON.stringify(a[k]) === JSON.stringify(v[k]), `não guardou a resposta ${k}: ${a[k]}`));
      R.alertas.forEach(al => ck(Ra.alertas.length || al.op || al.fix || al.id, 'alerta sem solução no app: ' + al.txt)); if (R.alertas.length) return;
      SEGURANCA.conferir(R).falhas.concat(MOVEL.verificar(R).falhas).forEach(f => ck(false, f.txt));
      const CH = R.chapas.ch; if (v.serra) ck(CH.k === v.serra, `o plano usa serra de ${CH.k}`); if (v.chapa) ck(CH.L + 'x' + CH.C === v.chapa, 'o plano não usa a chapa da loja');
      const todas = R.chapas.flatMap(e => e.chapas); if (v.meia === 'nao') ck(!todas.some(c => c.meia), 'conta meia chapa numa loja que não vende');
      if (v.corrTem) (R.mods || [R]).forEach(r => (r.gavs || []).forEach(g => ck(!g.cor || v.corrTem.includes(g.cor), `usa corrediça de ${g.cor}, que a loja não tem`)));
      const av = R.avisos.join(' '), tem = (l, re) => !l.length || re.test(av);
      if (v.esps) ck(tem(R.pecas.filter(x => !v.esps.includes(x.esp)), /não tem chapa de/), 'não avisou da espessura que a loja não tem');
      if (v.tiraCorte) ck(tem(R.pecas.filter(x => Math.min(x.cL, x.cC) < v.tiraCorte), /não corta tira/), 'não avisou da tira estreita');
      if (v.tiraFita) { ck(tem(R.pecas.filter(x => x.mais + x.menos > 0 && Math.min(x.cL, x.cC) < v.tiraFita), /não passa fita em tira/), 'não avisou da fita em tira estreita'); }
      if (comPdf && !pux) ['ficha', 'loja', 'pedido', 'roteiro', 'manual'].forEach(d => { try { const s = PDFS[d](R).output(); if (d === 'loja') ck(s.includes('Medidas de CORTE') === (v.desconta === 'nao'), 'o pedido não segue o jeito da loja descontar a fita'); } catch (e) { ck(false, `${d} não saiu: ${e.message}`); } });
      if (foto(calc(JSON.parse(JSON.stringify(base)))) !== f0) ck(false, 'mexeu no projeto original'); })); });
  return { n, falhas };
}
const A = carregar(), { n, falhas } = testar(A, true);
try { if (A.PDFS.ficha(null).output().length < 5000) falhas.push('folha em branco vazia'); } catch (e) { falhas.push('folha em branco não saiu: ' + e.message); }
if (A.FICHA.ler(A.FICHA.it('chapa'), '1830 x 2750') !== '2750x1830' || A.FICHA.ler(A.FICHA.it('serra'), '3,2') !== 3.2 || A.FICHA.ler(A.FICHA.it('serra'), '30') !== null) falhas.push('leitura do número digitado');
// loja que não faz rasgo (Klaus 23/12): o app avisa, e o conserto resolve nos dois tipos de corrediça
['tele', 'oculta'].forEach(tipo => { const p = A.MODELOS.criar('gaveteiro'); p.opt.corredica = Object.assign({}, A.MOVEL.CORR_FICHAS[tipo], { ficha: tipo }); p.opt.fundoGav = { fix: 'rasgo', esp: 6 }; const l = () => A.MOVEL.calcular(p).alertas.map(a => a.id).join();
  if (l()) falhas.push('rasgo: alerta sem motivo: ' + l()); A.FICHA.aplicar(p, { rasgo: 'nao' }); if (l() !== 'fgLoja') falhas.push('loja sem rasgo: o app não avisou'); p.opt.fundoGav = tipo === 'oculta' ? { fix: 'entre' } : { fix: 'baixo', esp: 6 }; if (l()) falhas.push('loja sem rasgo: o conserto não resolveu'); });
[['calc.js', 'k = +l.serra >= 2 && +l.serra <= 8 ? +l.serra : CHAPA.k', 'k = CHAPA.k'], ['calc.js', 'CORREDICAS.filter(c => o.corredica.tem.includes(c))', 'CORREDICAS'], ['calc.js', "CH.meia === 'todas'", 'true'], ['seguranca.js', 'CH.k !== REF.serra ? CH.k : REF.serra', 'CH.k !== REF.serra ? CH.k + 1 : REF.serra']]
  .forEach(s => { if (!testar(carregar(s), false).falhas.length) falhas.push('erro de propósito passou sem ninguém ver: ' + s[1]); });
[...new Set(falhas)].slice(0, 25).forEach(f => console.log('  ✗ ' + f)); console.log(`Ficha da loja: ${n} móveis ajustados a 4 lojas, ${falhas.length} com problema`); process.exitCode = falhas.length || !n ? 1 : 0;
