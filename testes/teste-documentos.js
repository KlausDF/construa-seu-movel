// TESTE DOS DOCUMENTOS (Klaus 22/12): gera cada PDF de cada móvel da biblioteca, como no app. Se um não sair, reprova.
// Motivo: na 19h o manual de montagem dava erro em todo móvel sem tamponamento, e os testes de medida não viam.
const vm = require('vm'), fs = require('fs'), { raiz, VARIANTES } = require('./comum.js'), path = require('path');
const ctx = { console, Math, Date, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, atob, btoa, TextEncoder, TextDecoder, Blob, URL, location: { origin: 'https://exemplo', pathname: '/' }, navigator: { userAgent: 'node' } };
ctx.window = ctx.self = ctx.globalThis = ctx; vm.createContext(ctx);
['lib/jspdf.umd.min.js', 'lib/jspdf.plugin.autotable.min.js', 'lib/qrcode.js', 'calc.js', 'modelos.js', 'textos.js', 'desenho.js', 'desenho3d.js', 'seguranca.js', 'ficha.js', 'pdf.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(raiz, f), 'utf8'), ctx, { filename: f }));
const { MOVEL, MODELOS, PDFS, SEGURANCA } = vm.runInContext('({ MOVEL, MODELOS, PDFS, SEGURANCA })', ctx), falhas = []; let n = 0;
MODELOS.lista.forEach(m => ['pronto', 'cavaReta', 'tampo', 'chapaFina'].forEach(v => {
  const p = MODELOS.criar(m.id); p.id = 'teste'; p.historico = []; [p.opt].concat((p.modulos || []).map(x => x.opt)).filter(Boolean).forEach(VARIANTES[v]);
  const R = MOVEL.ehMulti(p) ? MOVEL.calcProjeto(p) : MOVEL.calcular(p); if (R.alertas.length) return; const num = SEGURANCA.numero(R);
  ['loja', 'pedido', 'manual', 'roteiro', 'contrato'].forEach(d => { n++; try { const s = PDFS[d](R).output(); if (d !== 'contrato' && d !== 'roteiro' && !s.includes(num)) falhas.push(`${m.nome} (${v}): ${d} sem o nº da conferência`); if (SEGURANCA.numero(R) !== num) falhas.push(`${m.nome} (${v}): gerar o ${d} mudou as peças`); } catch (e) { falhas.push(`${m.nome} (${v}): ${d} não saiu: ${e.message}`); } }); }));
falhas.slice(0, 20).forEach(f => console.log('  ✗ ' + f)); console.log(`Documentos: ${n} PDFs gerados, ${falhas.length} com problema`); process.exitCode = falhas.length || !n ? 1 : 0;
