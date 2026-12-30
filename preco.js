// PRÉVIA DE CUSTO (Klaus 25/12): a pessoa digita os preços da loja uma vez, aos poucos, e o app soma o custo de cada móvel.
// Regra: o que está sem preço nunca vira zero escondido. Aparece como "falta preço", e o total sai como parcial.
// Os preços ficam só no aparelho (csm_precos_v1). Nunca entram no projeto (p), para não irem no link do cliente nem no pedido para a loja.
(function (root) {
'use strict';
const M = root.MOVEL, n1 = v => Math.round(v * 100) / 100, nf = v => String(n1(v)).replace('.', ',');
const GRUPOS = [['chapa', 'Chapas de MDF'], ['loja', 'Serviço da loja'], ['fita', 'Fita de borda'], ['ferr', 'Ferragens e acessórios']];
// peças vendidas em caixa, pacote ou cartela: sem dizer quantas vêm, a conta sairia muito errada
const PACOTE = /^(Parafuso|Tapa-furo|Arruela|Pino de|Cadeirinha|Calço|Suporte de prateleira)/;
const cent = v => Math.round(v * 100) / 100;
// "1.234,56", "R$ 489,90", "489.90" e "1.234" viram número; vazio ou texto estranho vira null
function ler(s) {
  s = String(s === undefined || s === null ? '' : s).replace(/R\$|\s/g, ''); if (!s) return null;
  if (s.includes(',')) { if (!/^(\d+|\d{1,3}(\.\d{3})+),\d{0,2}$/.test(s)) return null; s = s.replace(/\./g, '').replace(',', '.'); }
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); else if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const v = parseFloat(s); return isFinite(v) && v >= 0 && v < 1e7 ? v : null;
}
const din = v => 'R$ ' + (Math.round(v * 100) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
// o que comprar. x = um móvel (R) ou o plano junto (C de calcCliente)
function itens(x) {
  const T = x.projs ? x.tJun : M.totalChapas(x), out = [];
  T.cores.forEach(c => c.esps.forEach(e => out.push({ k: `ch|${e.esp}|${c.cor}`, g: 'chapa', nome: `Chapa de MDF ${nf(e.esp)} mm ${c.cor}`, un: 'chapa', qtd: e.i + e.m / 2, txt: e.txt, meia: true })));
  out.push({ k: 'sv|corte', g: 'loja', nome: 'Corte das chapas', un: 'chapa', qtd: T.i + T.m, txt: `${T.i + T.m} chapa${T.i + T.m > 1 ? 's' : ''} para cortar` });
  let mm = 0; const F = {};
  if (x.projs) Object.keys(x.fita).forEach(q => { const a = q.split('|'), k = `ft|${a[1]}|${a[0]}`; F[k] = (F[k] || 0) + x.fita[q]; });
  else { const FC = x.fitaC || { [M.coresDe(x.p.opt).caixa.txt]: x.fita }; Object.keys(FC).forEach(c => Object.keys(FC[c]).forEach(l => Object.values(FC[c][l]).forEach(v => { const k = `ft|${l}|${c}`; F[k] = (F[k] || 0) + v; }))); }
  Object.keys(F).forEach(k => { if (!F[k]) return; const a = k.split('|'), m = Math.ceil(F[k] / 100) / 10; mm += F[k]; out.push({ k, g: 'fita', nome: `Fita de borda ${a[1]} mm ${a[2]}`, un: 'm', qtd: m, txt: nf(m) + ' m', pac: true, dica: 'metros no rolo (1 = por metro)' }); });
  if (mm) out.splice(out.findIndex(i => i.k === 'sv|corte') + 1, 0, { k: 'sv|cola', g: 'loja', nome: 'Colagem da fita', un: 'm', qtd: Math.ceil(mm / 100) / 10, txt: nf(Math.ceil(mm / 100) / 10) + ' m' });
  x.ferragens.forEach(f => {
    const tam = /^Corrediça/.test(f.item) && (/^(\d+) mm/.exec(f.esp || '') || [])[1], nome = f.item + (tam ? `, ${tam} mm` : ''), k = 'fe|' + nome, un = /^par/.test(f.un || '') ? 'par' : /^barra/.test(f.un || '') ? 'barra' : f.un === 'm' ? 'm' : 'un', ja = out.find(i => i.k === k);
    if (ja) { ja.qtd += f.qtd; ja.txt = txtQ(ja); return; }
    const i = { k, g: 'ferr', nome: nome + (un === 'barra' ? ` (${f.un})` : ''), un, qtd: f.qtd, pac: PACOTE.test(f.item) || un === 'm', dica: un === 'm' ? 'metros no rolo (1 = por metro)' : 'quantos vêm' }; i.txt = txtQ(i); out.push(i);
  });
  return out;
}
const UN = { par: ['par', 'pares'], barra: ['barra', 'barras'], un: ['unidade', 'unidades'], m: ['m', 'm'], chapa: ['chapa', 'chapas'] };
const txtQ = i => `${nf(i.qtd)} ${UN[i.un][i.qtd > 1 ? 1 : 0]}`;
// tab = { chave: { v: preço, q: quantos vêm } }. Compra embalagem inteira; meia chapa custa metade
function linha(i, tab) {
  const t = (tab || {})[i.k] || {}, v = typeof t.v === 'number' ? t.v : null, q = i.pac ? (t.q > 0 ? t.q : null) : 1;
  if (v === null) return Object.assign({}, i, { v, q, falta: 'falta preço' });
  if (v > 0 && q === null) return Object.assign({}, i, { v, q, falta: i.un === 'm' ? 'falta dizer quantos metros vêm' : 'falta dizer quantos vêm' });
  const emb = !i.pac ? i.qtd : Math.ceil(i.qtd / (q || 1) - 1e-9);
  return Object.assign({}, i, { v, q, emb, sub: cent(emb * v) });
}
// ex = { mao, outros, lucro }: mão de obra e outros custos em R$, lucro em % sobre o custo
// ex.fech = { v, ferr }: valor fechado que a loja passou, no lugar dos preços de chapa, serviço e fita (e das ferragens, se ferr). ex.frete: frete da loja (Klaus 30/12)
function conta(its, tab, ex) {
  ex = ex || {}; const F = ex.fech || null, cob = i => F && (i.g !== 'ferr' || F.ferr), ls = its.map(i => cob(i) ? Object.assign({}, i, { v: null, q: null, cob: true }) : linha(i, tab)), soma = l => cent(l.reduce((s, x) => s + (x.sub || 0), 0)), material = cent(soma(ls) + (F ? F.v : 0)), frete = ex.frete || 0, faltam = ls.filter(l => l.falta).length;
  const mao = ex.mao || 0, outros = ex.outros || 0, custo = cent(material + mao + outros + frete), lucro = cent(custo * (ex.lucro || 0) / 100);
  return { linhas: ls, grupos: GRUPOS.map(([g, t]) => { const l = ls.filter(x => x.g === g); return { g, t, linhas: l, total: soma(l), faltam: l.filter(x => x.falta).length, cob: l.length > 0 && l.every(x => x.cob) }; }).filter(x => x.linhas.length), material, faltam, nada: faltam === ls.length, fech: F, frete, mao, outros, custo, pct: ex.lucro || 0, lucro, preco: cent(custo + lucro) };
}
root.PRECO = { GRUPOS, itens, linha, conta, ler, din, nf, UN };
})(typeof window !== 'undefined' ? window : globalThis);
