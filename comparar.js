// COMPARAR LOJAS (Klaus 30/12): cada loja guarda os preços, as condições, as notas e o histórico dela, e o mesmo móvel é somado em cada uma.
// Regras: o que falta nunca vira zero escondido; só entra na disputa da mais barata a loja com a conta completa e valendo; quem decide é a pessoa.
// Tudo fica só no aparelho (csm_orcam_v1), fora da loja e fora do projeto: a loja vai dentro do projeto, e o projeto vai no link do cliente.
(function (root) {
'use strict';
const P = root.PRECO, cent = v => Math.round(v * 100) / 100, plural = (n, a, b) => `${n} ${n > 1 ? b : a}`;
const NOTAS = [['corte', 'Corte'], ['fita', 'Fita'], ['atend', 'Atendimento']], TOL = 3;   // medir a chapa muda as peças em 1 ou 2 mm: isso não é outro móvel
const vazio = () => ({ itens: {}, cond: {}, notas: {}, pref: {}, cot: {}, hist: [] });
const de = (O, id) => Object.assign(vazio(), (O.lojas || {})[id]);
// a loja vende as ferragens? Vale o que foi marcado nos preços; sem marcar, vale a caixinha da ficha. Sem resposta, conta que vende: aí o preço que falta aparece
const vendeFerr = (d, l) => d.semFerr !== undefined ? !d.semFerr : !(l && l.vende === false);
// tabela que vale nesta loja. Se ela não vende ferragens, entra o preço da tabela geral, igual em todas
function tabela(d, geral, ferr) { if (ferr) return d.itens; const t = {}; Object.keys(d.itens).forEach(k => { if (!/^fe\|/.test(k)) t[k] = d.itens[k]; }); Object.keys(geral || {}).forEach(k => { if (/^fe\|/.test(k)) t[k] = geral[k]; }); return t; }
// retrato do que foi orçado, para saber depois se o móvel mudou
function foto(R) { const q = {}; P.itens(R).forEach(i => { q[i.k] = [i.nome, i.txt]; }); return { pecas: R.pecas.map(x => [x.nome, x.L, x.C, x.esp, x.qtd, x.corTxt || '']), q }; }
function mudou(f, R) {
  if (!f) return []; const g = foto(R), out = [], lb = g.pecas.slice(); let n = 0;
  f.pecas.forEach(a => { const i = lb.findIndex(b => a[0] === b[0] && a[3] === b[3] && a[4] === b[4] && a[5] === b[5] && Math.abs(a[1] - b[1]) <= TOL && Math.abs(a[2] - b[2]) <= TOL); if (i >= 0) lb.splice(i, 1); else n++; });
  n = Math.max(n, lb.length); if (n) out.push(plural(n, 'tipo de peça mudou', 'tipos de peça mudaram'));
  // metro de fita muda um pouco ao medir a chapa: quem diz se o móvel mudou são as peças, as chapas e as ferragens
  [...new Set(Object.keys(f.q).concat(Object.keys(g.q)))].filter(k => /^(ch|fe)\|/.test(k)).forEach(k => { const a = f.q[k], b = g.q[k]; if (!a) out.push(`${b[0]}: entrou, ${b[1]}`); else if (!b) out.push(`${a[0]}: saiu`); else if (a[1] !== b[1]) out.push(`${a[0]}: ${a[1]} → ${b[1]}`); });
  return out;
}
const fechado = (d, movel) => { const c = d.cot[movel]; return c && typeof c.valor === 'number' ? c : null; };
const vencida = (cond, hoje) => !!(cond.validade && cond.validade < hoje);
const media = d => { const v = NOTAS.map(([k]) => d.notas[k]).filter(x => x > 0); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; };
const compras = d => d.hist.filter(h => !h.x).sort((a, b) => b.em - a.em);
// o que a conta do móvel leva desta loja: a tabela, o valor fechado e o frete
function extras(d, movel) { const c = fechado(d, movel); return { fech: c ? { v: c.valor, ferr: !!c.ferr } : null, frete: d.cond.frete }; }
// uma loja: x = { loja, dados, R (o móvel refeito com as medidas da loja), geral, movel, hoje, erro }
function avaliar(x) {
  const d = x.dados, l = x.loja, ferr = vendeFerr(d, l), o = { id: l.id, nome: l.nome, ferr, falta: [], avisos: [], nota: media(d), pref: d.pref.n || 0, cond: d.cond };
  const al = x.R && x.R.alertas[0]; if (x.erro || al) { o.erro = x.erro || al.txt; o.vale = false; return o; }
  const T = x.R.chapas ? root.MOVEL.totalChapas(x.R) : null, e = extras(d, x.movel), K = o.K = P.conta(P.itens(x.R), tabela(d, x.geral, ferr), e); o.chapas = T ? T.txt : ''; o.nChapas = T ? T.i + T.m / 2 : 0;
  o.frete = typeof d.cond.frete === 'number' ? d.cond.frete : null; o.total = cent(K.material + (o.frete || 0)); o.fech = e.fech; o.nada = K.nada && !e.fech;
  if (K.faltam) o.falta.push(plural(K.faltam, 'preço', 'preços')); if (o.frete === null) o.falta.push('o frete (0 se não cobra)');
  if (e.fech) o.mudou = mudou(d.cot[x.movel].foto, x.R); o.velha = !!(o.mudou && o.mudou.length); o.vencida = vencida(d.cond, x.hoje);
  o.vale = !o.falta.length && !o.velha && !o.vencida; return o;
}
// só compara o que dá para comparar: conta completa, orçamento no prazo e do móvel de agora
function comparar(l) {
  const ok = l.filter(x => x.vale), r = { ok: ok.length, fora: l.filter(x => !x.vale) }, min = Math.min(...ok.map(x => x.total));
  if (ok.length > 1) { r.baratas = ok.filter(x => x.total === min); const dep = ok.filter(x => x.total > min).sort((a, b) => a.total - b.total)[0]; r.dif = dep ? cent(dep.total - min) : 0; r.dep = dep || null; }
  r.pref = l.filter(x => x.pref).sort((a, b) => a.pref - b.pref)[0] || null; if (r.pref && r.pref.vale && r.baratas) r.mais = cent(r.pref.total - min);
  // chapa mais barata que sai mais cara: a loja usa mais chapas, porque a chapa dela é outra
  const c = l.filter(x => x.nChapas); r.chapasDif = c.some(x => x.nChapas !== c[0].nChapas); return r;
}
// preferência: a 1ª, a 2ª e a 3ª são uma loja só cada
function preferir(O, id, n) { const em = Date.now(); Object.keys(O.lojas).forEach(k => { const d = O.lojas[k]; if (k !== id && n && d.pref && d.pref.n === n) d.pref = { n: 0, em }; }); O.lojas[id] = Object.assign(de(O, id), { pref: { n, em } }); return O; }
// fechou com a loja: entra no histórico dela. Se tinha fechado este móvel com outra e nada foi comprado lá, aquela linha sai
function fechar(O, id, movel, h) {
  const em = Date.now(); Object.keys(O.lojas).forEach(k => { if (k !== id) (O.lojas[k].hist || []).forEach(y => { if (y.movel === movel && !y.x && typeof y.valor !== 'number' && !y.entrega && !y.corte) { y.x = true; y.em = em; } }); });
  const d = O.lojas[id] = de(O, id), ja = d.hist.find(y => y.movel === movel && !y.x && !y.entrega && !y.corte); if (ja) Object.assign(ja, h, { em }); else d.hist.push(Object.assign({ id: 'h' + em.toString(36) + Math.random().toString(36).slice(2, 5), movel, data: em, em }, h)); return O;
}
// junta a cópia do outro aparelho: em cada parte, vale a mais nova
function juntar(a, b) {
  const O = { lojas: Object.assign({}, a.lojas) }, novo = (x, y) => (y && y.em || 0) > (x && x.em || 0) ? y : x, porK = (x, y) => { const o = Object.assign({}, x); Object.keys(y || {}).forEach(k => { o[k] = o[k] ? novo(o[k], y[k]) : y[k]; }); return o; };
  Object.keys((b && b.lojas) || {}).forEach(id => { if (!O.lojas[id]) { O.lojas[id] = b.lojas[id]; return; } const x = de(O, id), y = de(b, id), h = {}; x.hist.concat(y.hist).forEach(k => { h[k.id] = h[k.id] ? novo(h[k.id], k) : k; });
    const f = (y.ferrEm || 0) > (x.ferrEm || 0) ? y : x; O.lojas[id] = { itens: porK(x.itens, y.itens), cond: novo(x.cond, y.cond), notas: novo(x.notas, y.notas), pref: novo(x.pref, y.pref), cot: porK(x.cot, y.cot), hist: Object.values(h), semFerr: f.semFerr, ferrEm: f.ferrEm }; });
  // duas lojas com a mesma preferência, uma de cada aparelho: fica a escolha mais nova
  [1, 2, 3].forEach(n => { const l = Object.values(O.lojas).filter(d => d.pref && d.pref.n === n).sort((p, q) => q.pref.em - p.pref.em); l.slice(1).forEach(d => { d.pref = { n: 0, em: d.pref.em }; }); }); return O;
}
root.COMPARAR = { NOTAS, de, vendeFerr, tabela, foto, mudou, fechado, vencida, media, compras, extras, avaliar, comparar, preferir, fechar, juntar };
})(typeof window !== 'undefined' ? window : globalThis);
