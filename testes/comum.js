// partes usadas pelos testes de segurança: carrega o app (com ou sem um erro de propósito) e monta os móveis nas combinações que mais mudam gaveta e porta
const vm = require('vm'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..'), ARQS = ['calc.js', 'modelos.js', 'desenho.js', 'desenho3d.js', 'seguranca.js', 'prova.js', 'ficha.js'];
const fonte = {}; ARQS.forEach(f => fonte[f] = fs.readFileSync(path.join(raiz, f), 'utf8'));
function carregar(troca) {   // troca: { arq, de, para }
  const ctx = { console, Math }; vm.createContext(ctx);
  ARQS.forEach(f => { let s = fonte[f]; if (troca && troca.arq === f) { if (s.split(troca.de).length !== 2) throw new Error('o trecho para estragar não existe mais (ou aparece mais de uma vez) em ' + f + ': ' + troca.de); s = s.replace(troca.de, () => troca.para); } vm.runInContext(s, ctx, { filename: f }); });
  return { MOVEL: ctx.MOVEL || vm.runInContext('MOVEL', ctx), MODELOS: vm.runInContext('MODELOS', ctx), SEGURANCA: vm.runInContext('SEGURANCA', ctx), PROVA: vm.runInContext('PROVA', ctx), DESENHO3D: vm.runInContext('DESENHO3D', ctx) };
}
const OCULTA = { tipo: 'oculta', ficha: 'blumT', intOc: 42, menosComp: 10, rebaixo: 13, alt: 13, folgaMais: 1, amort: true };
const VARIANTES = {
  pronto: () => { },
  oculta: o => { o.corredica = Object.assign({}, OCULTA); },
  fundo9: o => { o.fundoGav = { fix: 'baixo', esp: 9 }; },   // fundo da gaveta (Klaus 23/12)
  rasgo: o => { o.fundoGav = { fix: 'rasgo', esp: 6 }; },
  fundoGrosso: o => { o.fundoGav = { fix: 'entre' }; },
  rasgoOculta: o => { o.corredica = Object.assign({}, OCULTA); o.fundoGav = { fix: 'rasgo', esp: 9 }; },
  rasgoCava: o => { o.puxador = { tipo: 'cava', h: 25, pos: 'auto', livre: true }; o.fundoGav = { fix: 'rasgo', esp: 9 }; o.reais = { 9: 9.4, 15: 14.4 }; },
  rasgoCavaOculta: o => { o.puxador = { tipo: 'cava', h: 25, pos: 'auto', livre: true }; o.corredica = Object.assign({}, OCULTA); o.fundoGav = { fix: 'rasgo', esp: 6 }; },
  fundo9Cava: o => { o.puxador = { tipo: 'cava', h: 25, pos: 'auto', livre: true }; o.fundoGav = { fix: 'baixo', esp: 9 }; },
  passante: o => { o.puxador = { tipo: 'passante', h: 25, pas: 20 }; },
  cavaReta: o => { o.puxador = { tipo: 'cava', h: 25, pos: 'auto', livre: true }; },
  cavaL: o => { o.puxador = { tipo: 'cava', modelo: 'L', h: 25, pos: 'auto', livre: true }; },
  embutida: o => { o.frentes = 'embutidas'; },
  baseSolta: o => { if (!o.parede && !(o.rodizio && o.rodizio.usa)) { o.baseSolta = { usa: true, h: 100, recuo: 30 }; o.rodape = Object.assign({}, o.rodape, { usa: false }); } },
  alto: () => { },   // mais 50 cm de altura: portas altas e gavetas maiores
  mdf18: o => { o.t = 18; },
  chapaFina: o => { o.reais = { 15: 14.3, 18: 17.3, 6: 5.6, 9: 8.5, 3: 2.7, 25: 24.3 }; o.corredica = Object.assign({}, OCULTA); },   // medidas reais: chapa mais fina que o nome
  chapaGrossa: o => { o.reais = { 15: 15.7, 18: 18.7, 6: 6.4, 9: 9.5, 3: 3.3, 25: 25.7 }; },
  encontro: o => { o.caixaDentro = false; o.baseFora = true; },   // caixas empilhadas: tampo e base de ponta a ponta
  fundoFino: o => { if (!o.parede && !(o.bau && o.bau.usa) && !(o.forro && o.forro.usa)) o.fundo = { tipo: 'embutido', esp: 9 }; },   // fundo de 9 mm por dentro
  fundoFora: o => { if (!o.parede && !(o.bau && o.bau.usa) && !(o.forro && o.forro.usa)) o.fundo = { tipo: 'sobreposto', esp: 6 }; },   // fundo por trás: na estante, o jeito antigo
  porDentro: o => { o.caixaDentro = !o.caixaDentro; },   // tampo e base entre as laterais nos que não têm; na estante, o jeito antigo
  tampo: o => { if (!o.parede && !(o.bau && o.bau.usa)) o.tamp = { usa: true, esp: 18, sobra: 10, fr: true }; }
};
// estante da sala: nas variações de corrediça e fundo de gaveta, troca a prateleira de baixo por gavetas (3 no café, 4 na cristaleira). Sem isso elas não testariam nada nela
const gavEstante = (M, p, v) => { if (p.estante && /^(oculta|fundo|rasgo|embutida|mdf18|chapa)/.test(v)) { M.estanteGavetas(p, 'cafe', 3); M.estanteGavetas(p, 'cris', 4); if (/^fundo/.test(v)) p.estante.vidro = 'tudo'; } };
function montar(A, id, variante) {
  const p = A.MODELOS.criar(id); if (variante === 'alto' && !p.modulos) p.A = Math.min(1900, p.A + 500); [p.opt].concat((p.modulos || []).map(m => m.opt)).filter(Boolean).forEach(VARIANTES[variante]); gavEstante(A.MOVEL, p, variante);
  return A.MOVEL.ehMulti(p) ? A.MOVEL.calcProjeto(p) : A.MOVEL.calcular(p);
}
module.exports = { carregar, montar, gavEstante, VARIANTES, raiz };
