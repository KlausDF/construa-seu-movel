// TESTE DAS MEDIDAS REAIS (Klaus 22/12): em cada móvel da biblioteca, mede a chapa mais fina e mais grossa, aplica e confere:
// o móvel continua fechando, por fora não muda, a corrediça comprada não troca, o corte destranca, e tranca de novo se a corrediça ou a chapa mudar.
// Roda: node testes/teste-medidas-reais.js
const { carregar, gavEstante, VARIANTES } = require('./comum.js'), { MOVEL, MODELOS, SEGURANCA, PROVA } = carregar(), falhas = []; let n = 0;
const calc = p => MOVEL.ehMulti(p) ? MOVEL.calcProjeto(p) : MOVEL.calcular(p), ferr = R => JSON.stringify(R.ferragens.filter(f => /^Corrediça/.test(f.item)).map(f => [f.qtd, parseInt(f.esp)]));
MODELOS.lista.forEach(m => ['pronto', 'oculta', 'cavaReta', 'cavaL', 'embutida', 'tampo', 'rasgo', 'rasgoOculta', 'fundoGrosso'].forEach(v => [-0.8, -0.3, 0.3, 0.8].forEach(d => {
  const p = MODELOS.criar(m.id); [p.opt].concat((p.modulos || []).map(x => x.opt)).filter(Boolean).forEach(VARIANTES[v]); gavEstante(MOVEL, p, v); const R0 = calc(p); if (R0.alertas.length) return; n++;
  const ck = (c, t) => { if (!c) falhas.push(`${m.nome} (${v}, ${d > 0 ? '+' : ''}${d} mm): ${t}`); }, fora = [p.L, p.A, p.P].join(), vs = {};
  ck(!MOVEL.medidasOk(p, R0), 'libera o corte sem medir'); MOVEL.medirCampos(p, R0).forEach(c => vs[c.k] = c.txt ? 'Marca X' : c.esp ? Math.max(c.min, Math.min(c.max, Math.round((c.esp + d) * 10) / 10)) : c.val);
  MOVEL.aplicarMedidas(p, vs); const R = calc(p); ck(!R.alertas.length, 'alerta novo: ' + (R.alertas[0] || {}).txt); if (R.alertas.length) return; MOVEL.assinarMedidas(p, R);
  ck(MOVEL.medidasOk(p, R), 'não libera depois de medir'); ck([p.L, p.A, p.P].join() === fora, 'mudou a medida de fora'); ck(ferr(R) === ferr(R0), 'trocou a corrediça: ' + ferr(R0) + ' para ' + ferr(R));
  R.pecas.forEach(x => ck(R0.pecas.some(y => y.nome === x.nome && y.esp === x.esp), `peça com nome de chapa diferente: ${x.nome} ${x.esp}`));
  SEGURANCA.conferir(R).falhas.concat(PROVA.conferir(R).falhas, MOVEL.verificar(R).falhas).forEach(f => ck(false, f.txt));
  if (R.nGav) { const q = JSON.parse(JSON.stringify(p)); [q.opt].concat((q.modulos || []).map(x => x.opt)).filter(Boolean).forEach(o => { if (o.corredica.tipo === 'oculta') o.corredica.intOc += 1; else o.corredica.folga += 0.3; }); ck(!MOVEL.medidasOk(q, calc(q)), 'trocou a corrediça e o corte continuou liberado'); }
  { const usa = R => [...new Set(MOVEL.medirCampos(p, R).filter(c => c.esp).map(c => c.k))].sort().join(), q = JSON.parse(JSON.stringify(p)); [q.opt].concat((q.modulos || []).map(x => x.opt)).filter(Boolean).forEach(o => { o.t = o.t === 15 ? 18 : 15; }); const Q = calc(q); ck(usa(Q) === usa(R) || !MOVEL.medidasOk(q, Q), 'trocou a chapa e o corte continuou liberado'); }
  MOVEL.limparMedidas(p); const l = R => R.pecas.map(x => [x.nome, x.L, x.C, x.esp, x.qtd].join()).join('|'); ck(l(calc(p)) === l(R0), 'não volta para a medida de tabela');
})));
falhas.slice(0, 20).forEach(f => console.log('  ✗ ' + f)); console.log(`Medidas reais: ${n} móveis medidos, ${falhas.length} com problema`); process.exitCode = falhas.length || !n ? 1 : 0;
