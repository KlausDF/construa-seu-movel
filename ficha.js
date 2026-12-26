// FICHA DA LOJA (código FICHA, Klaus 22/12): o que perguntar na marcenaria, uma vez por loja, para o app se ajustar ao que ela entrega.
// A folha impressa (PDFS.ficha) e a tela do app saem desta mesma lista, com os mesmos números. Pergunta nova entra aqui e aparece nas duas.
// ops = [valor, texto]; outra = [unidade, mínimo, máximo] para escrever um número; multi = pode marcar mais de uma; usa = o que o projeto usa hoje; muda = o que o app faz com a resposta
(function (root) {
'use strict';
const M = root.MOVEL, nf = v => String(Math.round(v * 100) / 100).replace('.', ','), cj = o => M.corrDe(o);
const ITENS = [
  { k: 'chapa', g: 'corte', t: 'Qual é o tamanho da chapa de MDF?', ops: [['2750x1850', '2750 × 1850'], ['2750x1830', '2750 × 1830'], ['2750x1840', '2750 × 1840']], outraTxt: 'Outra (comprimento x largura, em mm)', usa: p => M.mmChapa(M.chapaDe(p)), muda: 'Refaz o plano de corte e a conta de chapas.' },
  { k: 'esps', g: 'corte', multi: true, t: 'Quais espessuras a loja tem, na cor que você quer?', ops: [3, 6, 9, 15, 18, 25].map(v => [v, v + ' mm']), usa: (p, r) => r ? [...new Set(r.pecas.map(x => x.esp))].sort((a, b) => a - b).join(', ') + ' mm' : '6, 15 e 18 mm', muda: 'Avisa se o móvel usa uma chapa que a loja não tem.' },
  { k: 'meia', g: 'corte', t: 'Vende meia chapa?', ops: [['branco', 'Só no branco'], ['todas', 'Em todas as cores'], ['nao', 'Não vende']], usa: p => ({ todas: 'em todas as cores', nao: 'não' })[(p.corte || {}).meia] || 'só no branco', muda: 'Acerta quantas chapas comprar.' },
  { k: 'serra', g: 'corte', t: 'Quanto a serra come em cada corte?', ops: [[3, '3 mm'], [4, '4 mm']], outra: ['mm', 2, 8], usa: p => nf(M.chapaDe(p).k) + ' mm', muda: 'Deixa esse espaço entre as peças no plano de corte.' },
  { k: 'tiraCorte', g: 'corte', t: 'Qual é a tira mais estreita que cortam?', ops: [[15, '1,5 cm'], [20, '2 cm'], [30, '3 cm'], [50, '5 cm']], outra: ['mm', 5, 200], usa: p => (p.corte || {}).tiraCorte ? nf(p.corte.tiraCorte) + ' mm' : 'ainda não sabe', muda: 'Mostra as peças estreitas demais (o gabarito da corrediça tem 17,5 mm) e o que fazer.' },
  { k: 'fita', g: 'corte', t: 'Qual é a espessura da fita de borda?', ops: [[0.45, '0,45 mm'], [1, '1 mm'], [2, '2 mm']], outra: ['mm', 0.3, 3], usa: p => nf(p.opt.fita) + ' mm', muda: 'Muda o desconto da fita em todas as peças.' },
  { k: 'fitaLarg', g: 'corte', t: 'Qual é a largura da fita para chapa de 15 e 18 mm?', ops: [[22, '22 mm']], outra: ['mm', 19, 35], usa: p => nf(p.opt.fitaLarg) + ' mm', muda: 'Muda a lista de compra da fita.' },
  { k: 'fitaMin', g: 'corte', t: 'A máquina passa fita em chapa a partir de quantos mm?', ops: [3, 6, 9, 15].map(v => [v, v + ' mm']), usa: p => M.fitaMinDe(p.opt) + ' mm', muda: 'Troca o forro e o fundo por uma chapa que a loja consegue fitar.' },
  { k: 'tiraFita', g: 'corte', t: 'Qual é a tira mais estreita em que a máquina passa fita?', ops: [[40, '4 cm'], [60, '6 cm'], [80, '8 cm']], outra: ['mm', 10, 200], usa: p => (p.corte || {}).tiraFita ? nf(p.corte.tiraFita) + ' mm' : 'ainda não sabe', muda: 'Alarga as tiras do puxador cava e avisa das outras peças.' },
  { k: 'desconta', g: 'corte', t: 'O programa deles já desconta a fita sozinho?', ops: [['sim', 'Sim: querem a peça pronta'], ['nao', 'Não: querem a medida de corte']], usa: p => (p.corte || {}).desconta === 'nao' ? 'medida de corte' : 'peça pronta', muda: 'O pedido sai com a medida que a loja usa, para não descontar a fita duas vezes.' },
  { k: 'furos', g: 'corte', t: 'Fazem o furo da dobradiça (35 mm) e recortes?', ops: [['sim', 'Sim'], ['nao', 'Não']], usa: p => ({ sim: 'sim', nao: 'não' })[(p.corte || {}).furos] || 'ainda não sabe', muda: 'O pedido diz se o furo é com a loja ou com você.' },
  { k: 'corrTipo', g: 'ferr', t: 'Qual corrediça você vai comprar?', ops: [['tele', 'Telescópica (no lado)'], ['oculta', 'Oculta (por baixo)']], usa: p => cj(p.opt).tipo === 'oculta' ? 'oculta' : 'telescópica', muda: 'Refaz as caixas das gavetas.' },
  { k: 'corrMarca', g: 'ferr', txt: true, t: 'Marca e modelo da corrediça', usa: p => cj(p.opt).marca || 'não informada', muda: 'Sai no pedido, para ninguém trocar por outra.' },
  { k: 'corrTem', g: 'ferr', multi: true, t: 'Quais comprimentos de corrediça a loja tem?', ops: M.CORREDICAS.map(v => [v, v + ' mm']), usa: (p, r) => r && r.nGav ? [...new Set((r.mods || [r]).flatMap(m => m.gavs.map(g => g.cor)))].sort().join(', ') + ' mm neste móvel' : 'todos', muda: 'Só usa os comprimentos que a loja tem.' },
  { k: 'corrf', g: 'ferr', so: 'tele', t: 'Telescópica: folga de cada lado da gaveta', ops: [[12.7, '12,7 mm'], [13, '13 mm']], outra: ['mm', 12, 14], usa: p => cj(p.opt).tipo === 'oculta' ? '-' : nf(cj(p.opt).folga) + ' mm', muda: 'Muda a largura das gavetas.' },
  { k: 'corrA', g: 'ferr', so: 'tele', t: 'Telescópica: altura do trilho', ops: [[45, '45 mm'], [35, '35 mm']], outra: ['mm', 15, 80], usa: p => cj(p.opt).tipo === 'oculta' ? '-' : nf(cj(p.opt).alt) + ' mm', muda: 'Muda o gabarito e a marcação no manual.' },
  { k: 'corrOc', g: 'ferr', so: 'oculta', t: 'Oculta: gaveta por dentro, quanto menor que o vão', ops: [[42, '42 mm (Blum)']], outra: ['mm', 30, 60], usa: p => cj(p.opt).tipo === 'oculta' ? nf(cj(p.opt).intOc) + ' mm' : '-', muda: 'Muda a largura das gavetas.' },
  { k: 'corrMC', g: 'ferr', so: 'oculta', t: 'Oculta: gaveta mais curta que a corrediça', ops: [[10, '10 mm (Blum)']], outra: ['mm', 0, 30], usa: p => cj(p.opt).tipo === 'oculta' ? nf(cj(p.opt).menosComp || 0) + ' mm' : '-', muda: 'Muda o comprimento das gavetas.' },
  { k: 'corrRb', g: 'ferr', so: 'oculta', t: 'Oculta: fundo da gaveta acima da borda de baixo', ops: [[13, '13 mm (Blum)']], outra: ['mm', 5, 30], usa: p => cj(p.opt).tipo === 'oculta' ? nf(cj(p.opt).rebaixo) + ' mm' : '-', muda: 'Muda a altura do fundo da gaveta.' },
  { k: 'rodH', g: 'ferr', t: 'Rodízio: altura do chão até a chapinha', ops: [[55, '55 mm'], [70, '70 mm'], [100, '100 mm']], outra: ['mm', 25, 200], usa: p => nf(p.opt.rodizio.h) + ' mm', muda: 'A caixa muda, e a altura do móvel fica igual.' },
  { k: 'perfH', g: 'ferr', t: 'Perfil puxador: quanto sai da chapa', ops: [[25, '25 mm']], outra: ['mm', 5, 60], usa: p => nf(p.opt.puxador.h || 25) + ' mm', muda: 'Muda a altura das frentes.' },
  // no fim da lista de propósito: quem já imprimiu a folha não perde a numeração das outras
  { k: 'rasgo', g: 'corte', t: 'Fazem rasgo (canal) para encaixar o fundo da gaveta?', ops: [['sim', 'Sim'], ['nao', 'Não']], usa: p => ({ baixo: 'não usa: fundo parafusado', entre: 'não usa: chapa entre as laterais', rasgo: 'usa rasgo de 7 mm de fundura' })[M.fundoGavDe(p.opt).fix], muda: 'Se não fazem, o app prende o fundo de outro jeito.' }
];
ITENS.forEach((x, i) => x.n = i + 1);
// só para ticar no papel: não mudam as peças, mas podem estragar a montagem
const CONFERIR = [
  ['Dobradiça', 'Caneco de 35 mm, com amortecedor. Centro do furo a 22 mm da borda da porta, 12 mm de fundo.'],
  ['Tipos de dobradiça', 'Reta (porta cobre quase toda a chapa), curva (cobre só parte dela) e supercurva (porta embutida).'],
  ['Pino de prateleira', '5 mm, em furo de 5 mm.'],
  ['Suporte redondo de prateleira', 'Para prateleira acima de 80 cm, preso no fundo.'],
  ['Parafusos da caixa', '4,0 × 40, 4,0 × 30 e 4,0 × 25 mm, cabeça chata.'],
  ['Parafusos das ferragens', '3,5 × 14, 3,5 × 16 e 3,5 × 25 mm.'],
  ['Cadeirinha', 'Zamac, 13 × 13 mm, 2 furos.'],
  ['Móvel na parede', 'Parafuso 5 × 60 mm, bucha 8 e arruela.'],
  ['Cabideiro', 'Tubo oblongo e 2 suportes.'],
  ['Grelha do forno', 'Recorte de 598 × 124 mm. Se for outra, mude no app, em Grelha.'],
  ['Tapa-furo e cola', 'Tapa-furo na cor da chapa e cola branca para madeira.']
];
const it = k => ITENS.find(x => x.k === k);
// texto digitado em "outra" vira número (ou tamanho de chapa); devolve null se não servir
function ler(x, s) {
  if (x.k === 'chapa') { const m = String(s).match(/^\s*(\d{3,4})\s*[x×X*]\s*(\d{3,4})\s*$/); if (!m) return null; const L = Math.max(+m[1], +m[2]), C = Math.min(+m[1], +m[2]); return L >= 1000 && L <= 4000 && C >= 600 && C <= 2500 ? L + 'x' + C : null; }
  if (!/^\s*\d+([.,]\d+)?\s*$/.test(String(s))) return null; const v = parseFloat(String(s).replace(',', '.')); return x.outra && v >= x.outra[1] && v <= x.outra[2] ? v : null;
}
// passa as respostas para o projeto; o que ficou em branco não mexe em nada
function aplicar(p, v) {
  const tem = k => v[k] !== undefined && v[k] !== '' && !(Array.isArray(v[k]) && !v[k].length), os = [p.opt].concat((p.modulos || []).map(m => m.opt).filter(Boolean));
  if (tem('chapa')) { const [L, C] = v.chapa.split('x').map(Number); p.chapa = { L, C, outra: !M.CHAPAS.some(([a, b]) => a === L && b === C) }; }
  const c = Object.assign({}, p.corte); ['serra', 'tiraCorte', 'tiraFita', 'esps', 'meia', 'desconta', 'furos', 'rasgo'].forEach(k => { if (tem(k)) c[k] = v[k]; }); if (Object.keys(c).length) p.corte = c;
  os.forEach(o => {
    if (tem('fita')) o.fita = v.fita; if (tem('fitaLarg')) o.fitaLarg = v.fitaLarg; if (tem('fitaMin')) M.ajustaFita(o, v.fitaMin); if (tem('tiraFita')) M.ajustaTira(o, v.tiraFita);
    const q = o.corredica || {}, tipo = tem('corrTipo') ? v.corrTipo : q.tipo === 'oculta' ? 'oculta' : 'tele';
    if ((q.tipo === 'oculta' ? 'oculta' : 'tele') !== tipo) o.corredica = Object.assign(JSON.parse(JSON.stringify(M.CORR_FICHAS[tipo])), { ficha: tipo, amort: q.amort, marca: '' });
    const w = o.corredica; if (tem('corrMarca')) w.marca = v.corrMarca; if (tem('corrTem')) w.tem = v.corrTem.slice();
    if (tipo === 'tele') { if (tem('corrf')) w.folga = v.corrf; if (tem('corrA')) w.alt = v.corrA; }
    else { if (tem('corrOc')) { w.intOc = v.corrOc; delete w.folgaOc; } if (tem('corrMC')) w.menosComp = v.corrMC; if (tem('corrRb')) w.rebaixo = v.corrRb; }
    if (tem('rodH') && o.rodizio) o.rodizio.h = v.rodH; if (tem('perfH')) o.puxador.h = v.perfH;
  }); return p;
}
// o que o projeto usa agora, com as mesmas chaves das respostas (para saber se alguém mudou uma medida depois de escolher a loja)
function atual(p) {
  const o = p.opt, c = p.corte || {}, f = M.corrDe(o), q = o.corredica || {}, ch = M.chapaDe(p), oc = f.tipo === 'oculta';
  return { chapa: ch.L + 'x' + ch.C, esps: c.esps, meia: c.meia, serra: c.serra, tiraCorte: c.tiraCorte, tiraFita: c.tiraFita, desconta: c.desconta, furos: c.furos, rasgo: c.rasgo, fita: o.fita, fitaLarg: o.fitaLarg, fitaMin: M.fitaMinDe(o),
    corrTipo: oc ? 'oculta' : 'tele', corrMarca: q.marca || '', corrTem: q.tem, corrf: oc ? undefined : f.folga, corrA: oc ? undefined : f.alt, corrOc: oc ? f.intOc : undefined, corrMC: oc ? f.menosComp || 0 : undefined, corrRb: oc ? f.rebaixo : undefined, rodH: o.rodizio.h, perfH: o.puxador.h || 25 };
}
const doGrupo = (v, g) => { const r = {}; ITENS.forEach(x => { if (x.g === g && v[x.k] !== undefined) r[x.k] = v[x.k]; }); return r; };
root.FICHA = { ITENS, CONFERIR, it, ler, aplicar, atual, doGrupo };
})(typeof window !== 'undefined' ? window : globalThis);
