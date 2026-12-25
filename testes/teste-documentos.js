// TESTE DOS DOCUMENTOS (Klaus 22/12): gera cada PDF de cada móvel da biblioteca, como no app. Se um não sair, reprova.
// Motivo: na 19h o manual de montagem dava erro em todo móvel sem tamponamento, e os testes de medida não viam.
const vm = require('vm'), fs = require('fs'), { raiz, gavEstante, VARIANTES } = require('./comum.js'), path = require('path');
const ctx = { console, Math, Date, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, atob, btoa, TextEncoder, TextDecoder, Blob, URL, location: { origin: 'https://exemplo', pathname: '/' }, navigator: { userAgent: 'node' } };
ctx.window = ctx.self = ctx.globalThis = ctx; vm.createContext(ctx);
['lib/jspdf.umd.min.js', 'lib/jspdf.plugin.autotable.min.js', 'lib/qrcode.js', 'calc.js', 'modelos.js', 'textos.js', 'desenho.js', 'desenho3d.js', 'seguranca.js', 'prova.js', 'ficha.js', 'pdf.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(raiz, f), 'utf8'), ctx, { filename: f }));
const { MOVEL, MODELOS, PDFS, SEGURANCA, TEXTOS, DESENHO, DESENHO3D } = vm.runInContext('({ MOVEL, MODELOS, PDFS, SEGURANCA, TEXTOS, DESENHO, DESENHO3D })', ctx), falhas = []; let n = 0;
MODELOS.lista.forEach(m => ['pronto', 'cavaReta', 'tampo', 'chapaFina', 'rasgo', 'rasgoOculta', 'rasgoCava', 'rasgoCavaOculta', 'fundoGrosso', 'fundo9'].forEach(v => {
  const p = MODELOS.criar(m.id); p.id = 'teste'; p.historico = []; [p.opt].concat((p.modulos || []).map(x => x.opt)).filter(Boolean).forEach(VARIANTES[v]); gavEstante(MOVEL, p, v);
  const R = MOVEL.ehMulti(p) ? MOVEL.calcProjeto(p) : MOVEL.calcular(p); if (R.alertas.length) return; const num = SEGURANCA.numero(R);
  // ERRO REAL de 23/12: o manual mandava riscar a linha da corrediça a 28 mm, e no móvel montado ela fica a 25. Mede no 3D e compara com o texto e o desenho
  (R.mods || [R]).filter(r => r.nGav && r.p.opt.corredica.tipo !== 'oculta').forEach(r => { const bs = DESENHO3D.caixas(r, true), l = bs.find(b => b.cod === 'glat'), c = bs.find(b => b.c === 0x6f7780 && b.y < l.y + l.h && b.y + b.h > l.y), d = String(Math.round((c.y + c.h / 2 - l.y) * 10) / 10).replace('.', ',');
    const t = JSON.stringify(TEXTOS.passos(r)), a = [...t.matchAll(/Risque uma linha a ([\d,]+) mm de baixo nas laterais/g)].map(x => x[1]); if (!a.length || a.some(x => x !== d)) falhas.push(`${m.nome} (${v}): o manual põe a corrediça a ${a[0]} mm na gaveta, e montada ela fica a ${d}`);
    const fg = JSON.stringify(DESENHO.FIGS.gaveta(r)); if (!fg.includes(`linha da corrediça a ${d} mm`)) falhas.push(`${m.nome} (${v}): o desenho da lateral não mostra a corrediça a ${d} mm`); });
  if (R.pecas.some(x => x.rasgo)) { const s = PDFS.loja(R).output(); if (!s.includes('rasgo para o fundo')) falhas.push(`${m.nome} (${v}): o pedido da loja saiu sem o rasgo`); }
  // LED e porta de vidro (Klaus 24/12): o rasgo vai para a loja de MDF e a porta vai para a vidraçaria
  if (R.pecas.some(x => x.led)) { const s = PDFS.loja(R).output(); if (!s.includes('rasgo para o LED')) falhas.push(`${m.nome} (${v}): o pedido da loja saiu sem o rasgo do LED`); }
  if ((R.vidros || []).length) { const s = PDFS.vidro(R).output(); n++; R.vidros.forEach(d => { if (!s.includes(`${MOVEL.fmt ? MOVEL.fmt(d.w) : d.w}`)) falhas.push(`${m.nome} (${v}): a folha da vidraçaria saiu sem a porta de ${d.w} mm`); }); }
  ['loja', 'pedido', 'manual', 'roteiro', 'contrato'].forEach(d => { n++; try { const s = PDFS[d](R).output(); if (d !== 'contrato' && d !== 'roteiro' && !s.includes(num)) falhas.push(`${m.nome} (${v}): ${d} sem o nº da conferência`); if (SEGURANCA.numero(R) !== num) falhas.push(`${m.nome} (${v}): gerar o ${d} mudou as peças`); } catch (e) { falhas.push(`${m.nome} (${v}): ${d} não saiu: ${e.message}`); } }); }));
falhas.slice(0, 20).forEach(f => console.log('  ✗ ' + f)); console.log(`Documentos: ${n} PDFs gerados, ${falhas.length} com problema`); process.exitCode = falhas.length || !n ? 1 : 0;
