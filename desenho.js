// Desenhos 2D (vistas e figuras dos passos) como listas de formas em mm, y para cima.
// Renderizados em SVG (tela) e em jsPDF (PDFs) pelo mesmo código.
(function (root) {
'use strict';
const C = { mdf: '#f3efe6', mdf2: '#e6dfd0', linha: '#33302a', frente: '#ffffff', perfil: '#9aa3ad', forno: '#2f3440', vidro: '#59606d', rod: '#444', cota: '#1f6fd1', red: '#d0021b', casa: '#d0021b', casaF: '#f8d4d4', rodC: '#ef6c00', rodF: '#fde3c8', blue: '#1565c0', orange: '#ef6c00', cinza: '#8a8a8a' };
const n = v => String(Math.round(v * 10) / 10).replace('.', ',');

// guarda-roupa encaixado na parede: as pilhas de módulos desenhadas como ficam no quarto
function parede(R) {
  const it = [], pw = R.p.parede && R.p.parede.L ? R.p.parede : null, pl = R.p.pilha, n = R.nPil || R.mods[0].mod.qtd, L = R.mods[0].p.L;
  const Wp = pw ? pw.L : n * L, x0 = pw ? (pw.L - n * L) / 2 : 0;
  const lay = R.layout || [].concat(...Array.from({ length: n }, (_, c) => R.mods.map((r, k) => ({ torre: c, nivel: k, r }))));
  const cache = new Map(); const vis = r => { if (!cache.has(r)) cache.set(r, vistas(r)); return cache.get(r); };
  const alturas = {}; lay.forEach(e => { if (e.torre === 0) alturas[e.nivel] = e.r.p.A; });
  const yDe = nv => Object.keys(alturas).filter(k => +k < nv).reduce((s, k) => s + alturas[k], 0);
  // porta alta fechada na frente: a medida do que está atrás dela não aparece
  const atras = (i, dx, yoff) => !DES.abertas && (R.altas || []).some(d => { const g = R.mods[0], x = i.x + dx - Math.floor((i.x + dx) / L) * L - g.sob - g.t, y = i.y + yoff - g.hRod; return x > d.x && x < d.x + d.w && y > d.y && y < d.y + d.h; });
  lay.forEach(e => {
    const v = vis(e.r), dx = x0 + e.torre * L, yoff = yDe(e.nivel);
    v.items.filter(i => i.k !== 'd' && (i.k !== 't' || i.med && !atras(i, dx - x0, yoff)) && i.k !== 'q').filter(i => { const x = i.x !== undefined ? i.x : i.x1; return x !== undefined && x <= e.r.p.L + 60; }).forEach(i => {
      const j = Object.assign({}, i); if (j.cy !== undefined) j.cy += yoff;
      if (j.x !== undefined) j.x += dx; if (j.x1 !== undefined) { j.x1 += dx; j.x2 += dx; } if (j.y !== undefined) j.y += yoff; if (j.y1 !== undefined) { j.y1 += yoff; j.y2 += yoff; } it.push(j); });
  });
  const szL = Math.max(9, Math.round(((pl && pl.pe) || 1200) / 140));
  lay.filter(e => e.torre === n - 1).forEach(e => it.push({ k: 't', x: Wp + 60, y: yDe(e.nivel) + e.r.p.A / 2, s: `${R.layout ? 'Andar ' + (e.nivel + 1) : e.r.mod.nome} ${String(e.r.p.A / 10).replace('.', ',')} cm`, sz: szL, szp: 9, a: 'start', b: true }));
  if (R.layout) for (let c = 0; c < n; c++) it.push({ k: 't', x: x0 + c * L + L / 2, y: -150, s: R.nomeTorre ? R.nomeTorre(c) : `Portas ${2 * c + 1}-${2 * c + 2}`, sz: szL * 0.8, szp: 8, a: 'middle', b: true });
  const yoff = Object.keys(alturas).reduce((s, k) => s + alturas[k], 0);
  const top = pl && pl.pe ? pl.pe : yoff;
  const g0 = R.mods[0];
  (DES.abertas ? [] : R.altas || []).forEach(d => { for (let c = 0; c < n; c++) {
    const x = x0 + c * L + g0.sob + g0.t + d.x, y = g0.hRod + d.y;
    const xc = x - d.x + chapaX(d), wc = chapaW(d), q = vaoCava(d);
    it.push({ k: 'r', x: xc, y, w: wc, h: d.h, f: C.frente, s: C.linha }); if (q) it.push({ k: 'r', x: x - d.x + q.x, y, w: q.w, h: q.h, f: CAVA_F, s: C.linha });
    it.push({ k: 'l', x1: d.lado === 'esq' ? x + 2 : x + d.w - 2, y1: y + d.h * 0.5, x2: d.lado === 'esq' ? xc + wc - 4 : xc + 4, y2: y + d.h - 4, col: C.cinza, dash: true });
    it.push({ k: 'l', x1: d.lado === 'esq' ? x + 2 : x + d.w - 2, y1: y + d.h * 0.5, x2: d.lado === 'esq' ? xc + wc - 4 : xc + 4, y2: y + 4, col: C.cinza, dash: true });
    if (!d.cav) it.push({ k: 'c', x: d.lado === 'esq' ? x + d.w - 40 : x + 40, y: y + 1000, r: 12, f: C.perfil });
  } });
  if (R.pecas.some(x => x.cod === 'tira')) { it.push({ k: 'r', x: x0, y: yoff + 3, w: n * L, h: top - yoff - 3, f: C.frente }); it.push({ k: 't', x: Wp + 60, y: yoff + (top - yoff) / 2 - 20, s: 'tira', sz: 16, szp: 8, a: 'start' }); }
  it.push({ k: 'l', x1: -40, y1: 0, x2: Wp + 40, y2: 0, col: '#6b7280' });
  if (pl && pl.pe) { it.push({ k: 'l', x1: -40, y1: top, x2: Wp + 40, y2: top, col: C.casa }); it.push({ k: 't', x: Wp / 2, y: top + 25, s: 'teto', sz: 16, szp: 8, a: 'middle', col: C.casa, b: true }); }
  if (pw) { it.push({ k: 'l', x1: 0, y1: 0, x2: 0, y2: top, col: '#6b7280', dash: true }); it.push({ k: 'l', x1: Wp, y1: 0, x2: Wp, y2: top, col: '#6b7280', dash: true }); }
  it.push({ k: 'd', x1: 0, y1: 0, x2: Wp, y2: 0, txt: (pl && pl.pe ? 'parede ' : 'total ') + Wp, off: -90 });
  for (let c = 0; c < n; c++) it.push({ k: 'd', x1: x0 + c * L, y1: 0, x2: x0 + (c + 1) * L, y2: 0, txt: String(L), off: -40 });
  if (pl && pl.pe) it.push({ k: 'd', x1: 0, y1: 0, x2: 0, y2: top, txt: 'pé-direito ' + top, off: -90 });
  return { w: Wp + 700, h: top + 80, x0: -260, y0: R.layout ? -220 : -170, items: it };
}
// estante da sala (Klaus 24/12): sempre o móvel inteiro, no espaço do cliente. Parede, teto e piso são da casa (vermelho e cinza); as medidas ficam em volta
function estante(R) {
  const it = [], e = R.p.estante, W = e.larg, H = e.alt, t = (r, k) => r.mod.grupo === k, pos = k => R.pos.filter(q => t(q.r, k));
  R.pos.forEach(q => vistas(q.r).items.filter(i => i.k !== 'd' && i.k !== 'q' && (i.k !== 't' || i.med)).filter(i => { const x = i.x !== undefined ? i.x : i.x1; return x !== undefined && x <= q.r.p.L + 10 && x >= -5 && (i.pw === undefined); }).forEach(i => {
    const j = Object.assign({}, i); if (j.cy !== undefined) j.cy += q.y; if (j.x !== undefined) j.x += q.x; if (j.x1 !== undefined) { j.x1 += q.x; j.x2 += q.x; } if (j.y !== undefined) j.y += q.y; if (j.y1 !== undefined) { j.y1 += q.y; j.y2 += q.y; } it.push(j); }));
  it.push({ k: 'l', x1: -60, y1: 0, x2: W + 60, y2: 0, col: '#6b7280' });
  it.push({ k: 'l', x1: -14, y1: 0, x2: -14, y2: H + 14, col: C.casa, lw: 3.5 }, { k: 'l', x1: W + 14, y1: 0, x2: W + 14, y2: H + 14, col: C.casa, lw: 3.5 }, { k: 'l', x1: -14, y1: H + 14, x2: W + 14, y2: H + 14, col: C.casa, lw: 3.5 });
  const D = (x1, y1, x2, y2, txt, off) => it.push({ k: 'd', x1, y1, x2, y2, txt, off });
  ['cafe', 'tv', 'cris'].forEach((g, i) => { const l = pos(g); if (!l.length) return; const q = l[0], cx = q.x + q.r.p.L / 2; D(q.x, 0, q.x + q.r.p.L, 0, n(q.r.p.L), -60); it.push({ k: 't', x: cx, y: -350, s: MOVEL.EST_NOMES[g].split(', ').join(': '), ss: ['Módulo ' + (i + 1)], sz: 26, szp: 8, a: 'middle', b: true }); });
  D(0, 0, W, 0, 'espaço ' + n(W), -170);
  const cima = pos('tv').filter(q => q.r.mod.parte !== 'baixo').sort((a, b) => a.y - b.y);
  D(0, 0, 0, e.buffet, 'buffet ' + n(e.buffet), -90); if (cima[1]) D(0, e.buffet, 0, H, n(H - e.buffet), -90); D(0, 0, 0, H, 'teto ' + n(H), -230);
  return { w: W + 90, h: H + 60, x0: -330, y0: -420, items: it, fc: 52 };   // móvel grande: medida em letra maior
}
// imagem de referência para outra IA: só o desenho de frente, sem medidas nem textos, com cada módulo no lugar dele (Klaus 24/12)
function referencia(r) {
  const ab = DES.abertas; DES.abertas = false; let it = [], W, H; const lim = i => i.k !== 'd' && i.k !== 't' && i.col !== C.casa;
  if (!r.mods) { it = vistas(r).items.filter(i => lim(i) && (i.x === undefined || i.x < r.p.L + 30) && (i.x1 === undefined || i.x1 < r.p.L + 30)); W = r.p.L; H = r.p.A; }
  else { const ps = MOVEL.posicoes(r); W = Math.max(...ps.map(q => q.x + q.r.p.L)); H = ps.tot.A;
    if (r.layout) it = parede(r).items.filter(i => lim(i) && (i.x === undefined || i.x < W + 5 && i.x > -5) && (i.x1 === undefined || i.x1 < W + 5 && i.x1 > -5));
    else ps.forEach(q => vistas(q.r).items.filter(i => lim(i) && (i.x === undefined || i.x < q.r.p.L + 5) && (i.x1 === undefined || i.x1 < q.r.p.L + 5)).forEach(i => { const j = Object.assign({}, i); if (j.x !== undefined) j.x += q.x; if (j.x1 !== undefined) { j.x1 += q.x; j.x2 += q.x; } if (j.y !== undefined) j.y += q.y; if (j.y1 !== undefined) { j.y1 += q.y; j.y2 += q.y; } it.push(j); })); }
  DES.abertas = ab; return { w: W + 40, h: H + 40, x0: -40, y0: -20, items: it };
}
function conjunto(R) {
  if (R.pos) return estante(R);
  if (R.p.parede && R.p.parede.L || R.p.pilha && R.p.pilha.pe) return parede(R);
  let off = 0, hMax = 0; const it = [];
  R.mods.forEach(rk => {
    const v = vistas(rk), L = rk.p.L;
    v.items.filter(i => { const x = i.x !== undefined ? i.x : i.x1; return x !== undefined && x <= L + 60 && !(i.k === 't' && i.s === 'Vista de frente'); }).forEach(i => {
      const j = Object.assign({}, i); if (j.x !== undefined) j.x += off; if (j.x1 !== undefined) { j.x1 += off; j.x2 += off; } it.push(j); });
    it.push({ k: 't', x: off + L / 2, y: -85, s: rk.mod.nome + (rk.mod.qtd > 1 ? ' (' + rk.mod.qtd + ' iguais)' : ''), sz: 10, a: 'middle', b: true });
    off += L + 320; hMax = Math.max(hMax, rk.p.A);
  });
  return { w: off - 320 + 60, h: hMax + 90, x0: -150, y0: -110, items: it };
}
// puxador cava reto (Klaus 22/12): x da chapa da porta (na lateral, ela é mais estreita que a abertura) e o vão da cava, em mm da caixa
const CAVA_F = '#cbbfa8';
const chapaX = d => d.cavPos === 'lado' && d.lado === 'dir' ? d.x + d.w - d.wc : d.x, chapaW = d => d.cavPos === 'lado' ? d.wc : d.w;
function vaoCava(d) { if (!d.cav) return null; const x = d.fx !== undefined ? d.fx : d.x, y = d.fy !== undefined ? d.fy : d.y, w = d.fw !== undefined ? d.fw : d.w;
  return d.cavPos === 'lado' ? { x: d.lado === 'dir' ? x : x + d.wc, y, w: d.cav, h: d.h } : { x, y: d.cavPos === 'topo' ? y + (d.fh !== undefined ? d.fh : d.h) : y - d.cav, w, h: d.cav }; }
function vistas(r) {
  if (r.mods) return conjunto(r);
  const p = r.p, o = p.opt, t = r.t, hR = r.hRod, sob = r.sob, it = [];
  const R = (x, y, w, h, f, extra) => it.push(Object.assign({ k: 'r', x, y, w, h, f: f || C.mdf }, extra || {}));
  const T = (x, y, s, sz, a, extra) => it.push(Object.assign({ k: 't', x, y, s, sz: sz || 9, a: a || 'middle' }, extra || {}));
  const D = (x1, y1, x2, y2, txt, off) => it.push({ k: 'd', x1, y1, x2, y2, txt, off });
  const gap = 260;
  // parede atrás (corte lateral): linha vermelha grossa encostada no fundo do móvel, por fora (Klaus 19/12)
  const PAREDE = (xb, ytop) => { it.push({ k: 'l', x1: xb + 14, y1: 0, x2: xb + 14, y2: ytop, col: C.casa, lw: 3.5, pw: xb, pd: 1 }); T(xb + 22, ytop - 20, 'parede', 8, 'start', { col: C.casa, b: true, casa: true }); };
  // códigos das peças (P01…) em azul, como as medidas (Klaus 19/12); ficam por cima de tudo (empurrados no fim da vista de frente)
  const near = (a, b) => Math.abs(a - b) < 1.1, lab = [];
  const idP = (cod, a, b) => { const c = (r.pecas || []).filter(x => x.cod === cod); if (!c.length) return ''; const dist = x => Math.abs(x.L - Math.max(a, b)) + Math.abs(x.C - Math.min(a, b)), m = a == null ? null : c.filter(x => near(x.L, Math.max(a, b)) && near(x.C, Math.min(a, b))).sort((x, y) => dist(x) - dist(y))[0]; return (m || c[0]).id; };
  const PL = (x, y, s, a) => { if (s) lab.push({ k: 't', x, y, s, sz: 8, a: a || 'middle', col: C.cota, b: true, pc: true }); };
  // peça com chapa de outra cor: pintada com a cor dela, para avisar (Klaus 19/12)
  const CC = typeof MOVEL !== 'undefined' && MOVEL.coresDe ? MOVEL.coresDe(o) : null, TINT = { Branco: '#ffffff', Preto: '#a3a3a6', Cinza: '#cfd1d6', Fendi: '#dccfc5', 'Cor lisa': '#bccde0', Amadeirado: '#e6cba6' };
  const fillDe = k => CC && CC.duas && CC[k] && CC[k].txt !== CC.caixa.txt ? (TINT[CC[k].tipo] || C.frente) : C.frente;
  // medida da frente de cada gaveta, dentro dela, e de cada vão (Klaus 22/12): largura × altura, em mm; sem lugar para as duas, fica a altura
  const MG = d => T(fx + sob + t + d.fx + d.fw / 2, by + d.fy + d.fh / 2 - 9, `${n(d.fw)} × ${n(d.fh)}`, 8, 'middle', { col: C.cota, ss: ['alt. ' + n(d.fh), n(d.fh)], med: 'gav', md: d, cy: by + d.fy + d.fh / 2 });
  const MV = v => T(fx + sob + t + v.x + v.larg / 2, by + (v.y0 + v.y1) / 2 - 9, v.prat ? 'alt. ' + n(v.alt) : `${v.larg < 380 ? '' : 'vão '}${n(v.larg)} × ${n(v.alt)}`, 8, 'middle', { col: C.cota, ss: v.prat ? [n(v.alt)] : [`${n(v.larg)} × ${n(v.alt)}`, 'alt. ' + n(v.alt), n(v.alt)], med: 'vao', md: v, cy: by + (v.y0 + v.y1) / 2 });
  const CV = d => { const q = vaoCava(d); if (q) R(fx + sob + t + q.x, by + q.y, q.w, q.h, CAVA_F); };
  const fPorta = fillDe('frente'), fGav = fillDe('gaveta');
  // ---------- FRENTE ----------
  const fx = 0, by = hR;
  if (o.rodizio.usa) [sob + 60, sob + r.W - 60].forEach(cx => { R(cx - 36, hR - 8, 72, 8, C.rod); it.push({ k: 'c', x: cx, y: o.rodizio.roda / 2, r: o.rodizio.roda / 2, f: C.rod }); });
  const tt = r.td ? 0 : t;   // caixa fechada por dentro: a lateral vai até em cima
  if (r.rp) { R(fx + sob, 0, t, r.H - tt + hR); R(fx + sob + r.W - t, 0, t, r.H - tt + hR); R(fx + sob + t, 0, r.Wi, hR, C.mdf2); D(fx + sob + r.W, 0, fx + sob + r.W, hR, n(hR), 30); }
  else { R(fx + sob, by + r.lb, t, r.H - tt - r.lb); R(fx + sob + r.W - t, by + r.lb, t, r.H - tt - r.lb); }
  if (r.bs) { const b = r.bs; R(fx + sob + b.recL, 0, b.Wb, b.h, C.mdf2); T(fx + sob + b.recL + b.Wb / 2 - 30, b.h / 2 - 4, 'base solta', 8, 'end'); PL(fx + sob + b.recL + b.Wb / 2, b.h / 2 - 4, idP('bsF')); D(fx + sob + r.W, 0, fx + sob + r.W, b.h, n(b.h), 30); }
  const bz = r.bau;   // baú: a tampa no lugar do tampo e a frente fixa no andar de cima
  R(fx + sob + (r.td ? t : 0), by + r.H - t, r.td ? r.Wi : r.W, t, bz ? C.frente : undefined);
  R(fx + sob + (r.lb ? 0 : t), by, r.lb ? r.W : r.Wi, t);
  if (bz) { R(fx + sob + t, by + bz.a.y0, r.Wi, bz.hF, C.frente); T(fx + sob + r.W / 2, by + bz.a.y0 + bz.hF / 2, 'baú: a tampa abre para cima', 8, 'middle', { col: C.cinza });
    if (!bz.pega) it.push({ k: 'c', x: fx + sob + r.W / 2, y: by + r.H - t / 2, r: 10, f: C.perfil }); }
  // forro interno: cada chapa fina é uma linha firme encostada na caixa, na cor dela
  const fo = r.forro, corFo = fo && CC ? ({ Preto: '#111111', Branco: '#c9c9c4', Cinza: '#7d8188', Fendi: '#b5a294', 'Cor lisa': '#5f7f9c', Amadeirado: '#b98552' }[CC.dentro.tipo] || C.cinza) : C.cinza, F = (x, y, w, h) => it.push({ k: 'r', x, y, w, h, f: corFo, s: corFo });
  if (fo) { const xi = fx + sob + t, yi = by + t; F(xi, yi, fo.e, r.Hi); F(xi + r.Wi - fo.e, yi, fo.e, r.Hi); F(xi + fo.e, yi, r.WiF, fo.e); F(xi + fo.e, yi + r.Hi - fo.e, r.WiF, fo.e); }
  (r.nichos || []).forEach(q => q.divX.forEach(cx => R(fx + sob + t + q.x0 + cx - t / 2, by + q.andar.y0, t, q.andar.hh)));
  (r.divCol || []).forEach(cx => R(fx + sob + t + cx - t / 2, by + t, t, r.Hi));
  r.andares.forEach(a => {
    if (a.pratY !== undefined) R(fx + sob + t + a.x0, by + a.pratY, a.w, t);
    if (a.tipo === 'gavetas') {
      const g = r.gav.find(g => g.andar === a) || r.gav.find(g => g.andar.idx === a.idx);   // pelo próprio andar: colunas vizinhas têm gavetas na mesma altura
      g.divX.forEach(cx => R(fx + sob + t + g.x0 + cx - t / 2, by + a.y0, t, a.hh));
      g.gavs.filter(d => !d.sem).forEach(d => { R(fx + sob + t + d.fx, by + d.fy, d.fw, d.fh, fGav); const lg = d.fw >= 260; PL(fx + sob + t + d.fx + (lg ? 14 : d.fw / 2), by + d.fy + d.fh / 2 + (lg ? -9 : 12), idP('frente', d.fw, d.fh), lg ? 'start' : 'middle'); MG(d); if (d.perf) R(fx + sob + t + d.fx, by + d.fy + d.fh, d.fw, d.perf, C.perfil); CV(d); });
    }
    if (a.tipo === 'forno') {
      const fl = a.fL, fa = a.fA, x0 = fx + sob + t + a.x0 + (a.w - fl) / 2;
      R(x0, by + a.y0, fl, fa, C.forno); R(x0 + 30, by + a.y0 + 40, fl * 0.62, fa - 90, C.vidro);
      T(x0 + fl / 2, by + a.y0 + fa + 18, `forno ${n(fl / 10)} × ${n(fa / 10)}`, 8);
    }
    const ver = a.tipo === 'vao' || (DES.abertas && a.tipo === 'portas');
    const pi = (r.pints || []).find(x => x.andar === a); if (pi && ver) { pi.ys.forEach(y => R(fx + sob + t + a.x0 + (a.w - pi.larg) / 2, by + y, pi.larg, t, C.mdf2)); }
    const cb = (r.cabs || []).find(x => x.andar === a); if (cb && ver) it.push({ k: 'l', x1: fx + sob + t + a.x0 + 2, y1: by + cb.y, x2: fx + sob + t + a.x0 + a.w - 2, y2: by + cb.y, col: C.perfil });
  });
  MOVEL.vaosDe(r).filter(v => !v.porta || DES.abertas).forEach(MV);
  if (DES.abertas) (r.gav || []).filter(g => g.andar.interno).forEach(g => {
    const a = g.andar, x = (r.gis || []).find(k => k.sg === a), X = v => fx + sob + t + v;
    if (x) {   // calços (afastam da dobradiça) + caixa do gaveteiro interno
      [x.andar.x0, x.andar.x0 + x.andar.w - x.rl].forEach(cx => R(X(cx), by + x.y0, x.rl, x.hg, C.mdf));   // espelhos (a face aparece na frente)
      R(X(x.x0), by + x.y0, t, x.hg, C.mdf2); R(X(x.x0 + x.wg - t), by + x.y0, t, x.hg, C.mdf2);
      R(X(x.x0 + t), by + x.y0, x.wg - 2 * t, t, C.mdf2); R(X(x.x0 + t), by + x.y0 + x.hg - t, x.wg - 2 * t, t, C.mdf2);
      if (x.prat) R(X(x.andar.x0 + 1), by + x.prat.y, x.prat.larg, t, C.mdf2);
    }
    g.gavs.filter(d => !d.sem).forEach(d => { R(fx + sob + t + d.fx, by + d.fy, d.fw, d.fh, C.frente); it.push({ k: 'c', x: fx + sob + t + d.fx + d.fw / 2, y: by + d.fy + d.fh - 30, r: 17, f: '#ffffff' }); MG(d); });
  });
  (DES.abertas ? [] : r.portas || []).forEach(d => {
    const x = fx + sob + t + d.x, y = by + d.y;
    if (d.vidro) {   // porta de vidro com moldura: por ela se veem as prateleiras; não é MDF e não tem código P
      R(x, y, d.w, d.h, '#8a7a66'); R(x + 20, y + 20, d.w - 40, d.h - 40, '#e8f1f2');
      (r.pints || []).filter(q => q.andar === d.andar).forEach(q => q.ys.forEach(v => R(x + 20, by + v, d.w - 40, t, C.mdf2)));
      (r.gav || []).filter(g => g.andar.pai === d.andar).forEach(g => g.gavs.filter(q => !q.sem).forEach(q => { const a = Math.max(x + 20, fx + sob + t + q.fx), b = Math.min(x + d.w - 20, fx + sob + t + q.fx + q.fw); if (b > a) R(a, Math.max(y + 20, by + q.fy), b - a, Math.min(y + d.h - 20, by + q.fy + q.fh) - Math.max(y + 20, by + q.fy), C.mdf2); }));   // gavetas atrás do vidro
      T(x + d.w / 2, y + d.h * 0.52, `vidro ${n(d.w)} × ${n(d.h)}`, 8, 'middle', { col: C.cota, ss: [`${n(d.w)} × ${n(d.h)}`, 'vidro'], med: 'vidro', md: { fw: d.w, fh: 200 } });
      return; }
    PL(x + d.w / 2, y + d.h / 2 - 4, idP('porta', d.wc || d.w, d.h));
    if (d.cav) { R(fx + sob + t + chapaX(d), y, chapaW(d), d.h, fPorta); CV(d); }
    else if (d.perfPos === 'lado') { const xc = d.lado === 'esq' ? x : x + d.perf; R(xc, y, d.wc, d.h, fPorta); R(d.lado === 'esq' ? x + d.wc : x, y, d.perf, d.h, C.perfil); }
    else { R(x, y, d.w, d.h, fPorta); if (d.perf) R(x, y + d.h, d.w, d.perf, C.perfil); }
    // d.lado = lado da dobradiça. O tracejado converge para a dobradiça; o puxador fica do outro lado.
    it.push({ k: 'l', x1: d.lado === 'esq' ? x + 2 : x + d.w - 2, y1: y + d.h * 0.5, x2: d.lado === 'esq' ? x + chapaW(d) - 4 : x + d.w - chapaW(d) + 4, y2: y + d.h - 4, col: C.cinza, dash: true });
    it.push({ k: 'l', x1: d.lado === 'esq' ? x + 2 : x + d.w - 2, y1: y + d.h * 0.5, x2: d.lado === 'esq' ? x + chapaW(d) - 4 : x + d.w - chapaW(d) + 4, y2: y + 4, col: C.cinza, dash: true });
    if (!d.perf && r.p.opt.puxador.tipo === 'botao') it.push({ k: 'c', x: d.lado === 'esq' ? x + d.w - 40 : x + 40, y: y + d.h / 2, r: 12, f: C.perfil });
  });
  // fita de LED: linha amarela onde a luz sai (some atrás de porta de MDF fechada)
  ((r.led || {}).luz || []).forEach(q => { const h = q.h > q.w, X = fx + sob + t; it.push({ k: 'l', x1: X + q.x + (h ? q.w / 2 : 30), y1: by + q.y + (h ? 30 : -6), x2: X + q.x + (h ? q.w / 2 : q.w - 30), y2: by + q.y + (h ? q.h - 30 : -6), col: '#e8a200', lw: 2.4, led: true }); });
  if (o.tamp.usa) R(fx, by + r.H, p.L, r.tE, C.mdf2);
  // códigos das peças da caixa: lateral, tampo (ou tampa do baú), base, prateleiras à vista
  // lateral: o código vai num ponto que não está coberto por frente, porta ou perfil; se não houver, fica sem
  const cob = DES.abertas ? [] : (r.portas || []).map(d => [d.x, d.y, d.w, d.h + (d.perf || 0)]).concat(...(r.gav || []).filter(g => !g.andar.interno).map(g => g.gavs.filter(d => !d.sem).map(d => [d.fx, d.fy, d.fw, d.fh + (d.perf || 0)])));
  if (!DES.abertas) (r.portas || []).concat(...(r.gav || []).filter(g => !g.andar.interno).map(g => g.gavs)).map(vaoCava).forEach(q => { if (q) cob.push([q.x, q.y, q.w, q.h]); });
  const yLat = [0.62, 0.45, 0.8, 0.3, 0.15].map(k => r.H * k).find(y => !cob.some(c => c[0] < 45 && c[0] + c[2] > 0 && y > c[1] - 14 && y < c[1] + c[3] + 4));
  if (yLat !== undefined) PL(fx + sob + t + 8, by + yLat, idP('lat'), 'start');
  const topoCoberto = !DES.abertas && (r.portas || []).concat(...(r.gav || []).filter(g => !g.andar.interno).map(g => g.gavs.filter(d => !d.sem).map(d => ({ y: d.fy, h: d.fh + (d.perf || 0), cav: d.cav, cavPos: d.cavPos })))).some(d => d.y + d.h + (d.perf || 0) + (d.cavPos === 'topo' ? d.cav : 0) >= r.H - t - 30);
  if (bz || !topoCoberto) PL(fx + sob + r.W / 4, by + r.H - t - 22, bz ? idP('bauT') : idP('tampo'));
  if (!(r.andares || []).some(a => a.y0 <= t + 1 && (a.tipo === 'gavetas' && !a.interno || a.tipo === 'portas') && !DES.abertas)) PL(fx + sob + r.W / 2, by + t + 8, idP('base'));
  if (bz) PL(fx + sob + r.W / 2, by + bz.a.y0 + bz.hF / 2 - 44, idP('bauF'));
  if (r.rp) PL(fx + sob + r.W / 2, hR / 2 - 4, idP('rodape'));
  if (fo) { PL(fx + sob + r.W - t - fo.e - 8, by + r.H * 0.8, idP('foLat'), 'end'); PL(fx + sob + r.W * 0.75, by + r.H - t - fo.e - 22, idP('foHor')); }
  if (o.tamp.usa && !((r.nCol || 1) > 1)) PL(fx + p.L / 2, by + r.H + r.tE + 6, idP('tamp'));
  (r.andares || []).forEach(a => { if (a.pratY === undefined) return; const cima = (r.colunas[a.col] || {}).andares || [], prox = cima[cima.indexOf(a) + 1]; if (prox && (prox.tipo === 'vao' || DES.abertas)) PL(fx + sob + t + a.x0 + a.w / 2, by + a.pratY + t + 8, idP('prat', a.w - (fo ? fo.fg : 0), r.Din)); });
  if (CC && CC.duas) T(fx - 60, -110, 'Cores: ' + MOVEL.corResumo(o), 8, 'start', { col: C.cota });
  lab.forEach(i => it.push(i));
  // parede encostada do lado (opção "Olhando o móvel de frente, tem parede encostada do lado?"): faixa cinza; as cotas desse lado vão para fora dela
  const ep = ((r.portas || []).length && o.frentes !== 'embutidas') || (r.bs && (r.bs.parE || r.bs.parD)) ? o.encParede : '', pE = ep === 'esq' || ep === 'ambos' ? 70 : 0, pD = ep === 'dir' || ep === 'ambos' ? 70 : 0;
  // a parede é uma linha vermelha grossa, encostada no móvel pelo lado de fora (Klaus 19/12: sem caixinha)
  [[pE, fx - 14, 'end', fx, -1], [pD, fx + p.L + 14, 'start', fx + p.L, 1]].forEach(([on, x, an, pw, pd]) => { if (on) { it.push({ k: 'l', x1: x, y1: -10, x2: x, y2: p.A + 20, col: C.casa, lw: 3.5, pw, pd }); T(x, p.A + 34, 'parede', 8, 'middle', { col: C.casa, b: true, casa: true }); } });
  D(fx, p.A, fx + p.L, p.A, n(p.L), 40);
  const nC = r.nCol || 1, ult = r.colunas ? r.colunas[nC - 1].andares : r.andares;
  D(fx, 0, fx, p.A, n(p.A), (nC > 1 ? -95 : -40) - pE);
  ult.forEach(a => { D(fx + p.L, by + a.y0, fx + p.L, by + a.y1, n(a.hh), 34 + pD); });
  if (nC > 1) { r.colunas[0].andares.forEach(a => D(fx, by + a.y0, fx, by + a.y1, n(a.hh), -22 - pE)); r.colunas.forEach(k => D(fx + sob + t + k.x0, p.A, fx + sob + t + k.x0 + k.w, p.A, n(k.w), 14)); }
  T(fx + p.L / 2, -50, 'Vista de frente', 10, 'middle', { b: true });

  // ---------- LADO (corte) ----------
  const sx = p.L + gap, D0 = sx + sob + (bz ? bz.pega : 0); // frente à esquerda (baú: a caixa começa atrás da pega da tampa)
  if (o.rodizio.usa) [D0 + 50, D0 + r.Dcx - 50].forEach(cx => { R(cx - 25, hR - 8, 50, 8, C.rod); it.push({ k: 'c', x: cx, y: o.rodizio.roda / 2, r: o.rodizio.roda / 2, f: C.rod }); });
  if (r.rp) { const rec = r.recorte; it.push({ k: 'r', x: D0, y: 0, w: r.Dcx - (rec ? rec.e : 0), h: hR, f: '#faf8f3' }); if (rec) R(D0 + r.Dcx - rec.e, rec.h, rec.e, hR - rec.h, '#faf8f3'); R(D0 + r.p.opt.rodape.recuo, 0, t, hR, C.mdf2); R(D0 + r.Dcx - (rec ? rec.e : 0) - t, 0, t, hR, C.mdf2); }
  if (r.bs) { const b = r.bs, xf = D0 + r.Dcx + (r.emb ? 0 : r.tf), rc = o.rodCasa || {};   // base solta no corte: quadro recuado; atrás, a parede e o rodapé da casa
    it.push({ k: 'r', x: D0 + b.recF, y: 0, w: b.Db, h: b.h, f: '#faf8f3' }); R(D0 + b.recF, 0, t, b.h, C.mdf2); R(D0 + b.recF + b.Db - t, 0, t, b.h, C.mdf2);
    // o que é da casa (parede, rodapé, teto) sai em vermelho, como ponto de atenção (Klaus 19/12); o texto fica do lado de fora da parede, sem cobrir o móvel
    if (!o.costas) { if (b.temRc) { R(xf - rc.e, 0, rc.e, rc.h, C.rodF, { s: C.rodC }); T(xf + 26, rc.h / 2 + 40, 'rodapé', 7, 'start', { col: C.rodC, b: true, grp: 'rod' }); T(xf + 26, rc.h / 2 + 4, 'da casa', 7, 'start', { col: C.rodC, b: true, grp: 'rod' }); T(xf + 26, rc.h / 2 - 32, `${n(rc.h / 10)} × ${n(rc.e / 10)} cm`, 7, 'start', { col: C.rodC, b: true, grp: 'rod' }); } if (!(bz && bz.recB)) PAREDE(xf, by + r.H + 40); } }
  else if (!o.costas && !o.parede && o.rodCasa && o.rodCasa.h > 0 && o.rodCasa.e > 0) {   // rodapé do móvel, rodízio ou chão: a parede e o rodapé da casa atrás, em vermelho
    const rc = o.rodCasa, xf = D0 + r.Dcx + (r.emb ? 0 : r.tf), xw = r.rp && r.recorte ? xf : xf + (o.rodizio.usa && hR > rc.h ? 0 : rc.e);
    R(xw - rc.e, 0, rc.e, rc.h, C.rodF, { s: C.rodC }); T(xw + 26, rc.h / 2 + 40, 'rodapé', 7, 'start', { col: C.rodC, b: true, grp: 'rod' }); T(xw + 26, rc.h / 2 + 4, 'da casa', 7, 'start', { col: C.rodC, b: true, grp: 'rod' }); T(xw + 26, rc.h / 2 - 32, `${n(rc.h / 10)} × ${n(rc.e / 10)} cm`, 7, 'start', { col: C.rodC, b: true, grp: 'rod' });
    if (!(bz && bz.recB)) PAREDE(xw, by + r.H + 40); }
  R(D0, by, r.Dcx, r.H, '#faf8f3');
  R(D0, by, r.Dcx, t);
  if (bz) {
    if (!DES.abertas) R(sx + sob, by + r.H - t, r.Dcx + bz.pega + (r.emb ? 0 : r.tf) - bz.recB, t, C.frente);
    R(D0, by + bz.a.y0, t, bz.hF, C.frente);
    const xf = D0 + r.Dcx + (r.emb ? 0 : r.tf), xb = xf - bz.recB;   // xf: face de trás do móvel; xb: borda de trás da tampa (5 mm para dentro se encosta na parede)
    it.push({ k: 'c', x: xb - 8, y: by + r.H - t - 12, r: 8, f: C.perfil });
    if (bz.recB) PAREDE(xf, by + r.H + 60);
    // pistão (ou compasso): da lateral, por dentro, até a tampa (aberta, ele estica)
    const ps = bz.pis, th = DES.abertas ? 1.45 : 0, ax = xf - r.tf - ps.sA, ay = by + ps.yA;
    const bx = xb - ps.sB * Math.cos(th) - t * Math.sin(th), byy = by + r.H + ps.sB * Math.sin(th) - t * Math.cos(th);
    it.push({ k: 'l', x1: ax, y1: ay, x2: bx, y2: byy, col: C.orange }); it.push({ k: 'c', x: ax, y: ay, r: 7, f: C.orange }); it.push({ k: 'c', x: bx, y: byy, r: 7, f: C.orange });
    T(ax - 10, ay - 22, bz.abre === 'pistao' ? 'pistão' : 'compasso', 8, 'end', { col: C.orange });
    if (DES.abertas) { R(xb - t, by + r.H, t, bz.Dt, '#ffffff', { s: C.cota }); T(xb - t - 14, by + r.H + bz.Dt / 2, 'tampa aberta', 8, 'end', { col: C.cota }); }
    else T(D0 + r.Dcx / 2, by + r.H - t - 45, 'tampa abre', 8, 'middle', { col: C.cota });
  } else R(D0, by + r.H - t, r.Dcx, t);
  if (fo) { F(D0 + fo.rec, by + t, fo.prof, fo.e); F(D0 + fo.rec, by + r.H - t - fo.e, fo.prof, fo.e); }
  const rcF = fo ? fo.rec : 0;   // filete da frente: tudo de dentro começa 1 cm para trás
  if (r.emb) R(D0 + r.Dcx - r.tf, by + t, r.tf, r.Hi);
  if (fo) F(D0 + r.Dcx - (r.emb ? r.tf : 0) - fo.ff, by + t, fo.ff, r.Hi);
  else R(D0 + r.Dcx, by, r.tf, r.H);
  (r.colunas ? r.colunas[0].andares : r.andares).forEach(a => {
    if (a.pratY !== undefined) R(D0 + rcF, by + a.pratY, r.Din, t);
    if (a.tipo === 'gavetas') {
      const g = r.gav.find(g => g.andar === a) || r.gav.find(g => g.andar.idx === a.idx);   // pelo próprio andar: colunas vizinhas têm gavetas na mesma altura
      g.gavs.filter(d => d.col === 0).forEach(d => {
        const fz = o.frentes === 'embutidas' ? D0 : D0 - d.eF;
        if (!d.sem) { R(fz, by + d.fy, d.eF, d.fh, C.frente); if (d.perf) R(fz, by + d.fy + d.fh, d.eF, d.perf, C.perfil); }
        (d.cavS || []).forEach(q => R(o.frentes === 'embutidas' ? D0 + d.eF : D0, by + q.y, t, q.h, C.mdf2));
        if (d.cavL) { const z0 = D0 + d.cavL.z; R(z0, by + d.cavL.h.y, d.cavL.h.d, t, C.mdf2); R(z0 + t, by + d.cavL.v.y, t, d.cavL.v.h, C.mdf2); }
        const bz = D0 + d.recuo; if (d.cavT) R(bz - t, by + d.cavT.y, t, d.cavT.h);
        const dl = d.cl || d.cor, yg = by + (d.yb !== undefined ? d.yb : d.y0 + 15), fg = d.fg; R(bz + dl - fg.z0 - fg.L, yg + fg.y, fg.L, fg.er, C.mdf2); if (!d.cavT) R(bz, yg + fg.sobe, t, d.bh - fg.sobe); R(bz + dl - t, yg + fg.sobe, t, d.bh - fg.sobe);
        if (d.corr !== '') it.push({ k: 'l', x1: bz, y1: by + d.y0 + d.g.cf.linha, x2: bz + d.cor, y2: by + d.y0 + d.g.cf.linha, col: C.cinza, dash: true });
      });
    }
    if (a.tipo === 'forno') { R(D0 + 10, by + a.y0, a.fP, a.fA, C.forno); }
    const pi = (r.pints || []).find(x => x.andar === a); if (pi) pi.ys.forEach(y => R(D0 + rcF + r.Din - pi.prof, by + y, pi.prof, t, C.mdf2));
    const cb = (r.cabs || []).find(x => x.andar === a); if (cb) it.push({ k: 'c', x: D0 + rcF + r.Din / 2, y: by + cb.y, r: 14, f: C.perfil });
    if (a.tipo === 'portas') (r.portas || []).filter(d => d.andar === a).slice(0, 1).forEach(d => { const fz = o.frentes === 'embutidas' ? D0 : D0 - d.eF; R(fz, by + d.y, d.eF, d.h, C.frente); if (d.perf && d.perfPos !== 'lado') R(fz, by + d.y + d.h, d.eF, d.perf, C.perfil); (d.cavS || []).forEach(q => R(fz + d.eF + q.k * t, by + q.y, t, q.h, C.mdf2)); });
  });
  if (o.tamp.usa) { const tp = r.tampP || p.P; R(sx + p.P - tp, by + r.H, tp, r.tE, C.mdf2); }
  { const pz = Math.max(p.P, o.tamp.usa ? r.tampP : 0); D(sx + p.P - pz, p.A, sx + p.P, p.A, n(pz), 40); }   // com o tamponamento passando das frentes, a cota é a dele
  T(sx + p.P / 2, -50, nC > 1 ? 'Corte da coluna 1 (frente à esquerda)' : 'Corte lateral (frente à esquerda)', 10, 'middle', { b: true });

  // ---------- TRÁS ----------
  const tx = sx + p.P + gap;
  if (o.rodizio.usa) [tx + sob + 60, tx + sob + r.W - 60].forEach(cx => { R(cx - 36, hR - 8, 72, 8, C.rod); it.push({ k: 'c', x: cx, y: o.rodizio.roda / 2, r: o.rodizio.roda / 2, f: C.rod }); });
  if (r.bs) R(tx + sob + r.bs.recR, 0, r.bs.Wb, r.bs.h, C.mdf2);   // vista de trás: o lado direito do móvel fica à esquerda
  if (r.rp) { R(tx + sob, 0, r.W, hR, C.linha); R(tx + sob + t, 0, r.Wi, hR, C.mdf2); if (r.recorte) { R(tx + sob, 0, t, r.recorte.h, '#ffffff'); R(tx + sob + r.W - t, 0, t, r.recorte.h, '#ffffff'); } }   // rodapé do móvel: laterais até o chão e a travessa de trás
  R(tx + sob, by, r.W, r.H, r.emb ? C.linha : undefined);   // fundo embutido: as bordas da caixa em volta viram uma linha firme
  if (r.emb) R(tx + sob + t, by + t, r.Wi, r.Hi, C.mdf2);
  if (r.forno) {
    const f = r.forno, gL = o.grelha.L, gA = o.grelha.A;
    const bx = r.Wi - (f.x0 + f.w);  // a coluna do forno vista de trás
    R(tx + sob + t + bx + (f.w - gL) / 2, by + f.y1 - 40 - gA, gL, gA, '#ffffff', { s: C.cota });
    T(tx + sob + t + bx + f.w / 2, by + f.y1 - 40 - gA / 2 - 3, 'grelha', 8, 'middle', { col: C.cota });
    // tomada: atrás à direita de quem olha de frente = à esquerda vista de trás
    it.push({ k: 'c', x: tx + sob + t + bx + 100, y: by + f.y0 + 80, r: 40, f: '#ffffff' });
    T(tx + sob + t + bx + 100, by + f.y0 + 80 - 60, 'plugue Ø80', 8);
  }
  if (r.paredeFix) { r.paredeFix.ys.forEach(y => r.paredeFix.xs.forEach(x => it.push({ k: 'c', x: tx + sob + r.W - t - x, y: by + y, r: 14, f: C.red }))); T(tx + p.L / 2, by + r.H / 2 - 4, 'parafusos na parede', 8, 'middle', { col: C.red }); }
  if (o.tamp.usa) R(tx, by + r.H, p.L, r.tE, C.mdf2);
  T(tx + p.L / 2, -50, 'Vista de trás', 10, 'middle', { b: true });
  let wFim = tx + p.L + 40;
  if (r.bs) { const fb = figBase(r), bx = tx + p.L + gap + 40, dy = 110; fb.items.forEach(i => { if (i.k === 't' && i.y < -110) return; const j = Object.assign({}, i); if (j.x !== undefined) j.x += bx; if (j.x1 !== undefined) { j.x1 += bx; j.x2 += bx; } if (j.y !== undefined) j.y += dy; if (j.y1 !== undefined) { j.y1 += dy; j.y2 += dy; } it.push(j); }); T(bx + r.bs.Wb / 2, -50, 'Base solta vista de cima', 10, 'middle', { b: true }); wFim = bx + r.bs.Wb + 220; }
  return { w: wFim, h: p.A + 90 + (bz && DES.abertas ? bz.Dt : 0) + (CC && CC.duas ? 45 : 0), x0: (nC > 1 ? -150 : -90) - pE - (pE ? 25 : 0), y0: CC && CC.duas ? -125 : -80, items: it };
}

// ---------- figuras dos passos ----------
function figFaixas(r, lado) {
  // lado: 'esq' (lateral esquerda), 'dir' (lateral direita) ou o nº da divisória entre colunas (0, 1...)
  const t = r.t, it = [], esp = r.fix.esp, nb = MOVEL.nPar(r.Dcx, esp), np = MOVEL.nPar(r.Din, esp);
  const cols = r.colunas || [{ andares: r.andares }], nC = cols.length;
  const div = typeof lado === 'number', L = div ? r.Din : r.Dcx, lb = div ? 0 : r.lb, Hh = div ? r.Hi : r.H - (r.td ? 0 : t) - lb, y0 = div ? t : lb;   // lb: a base fica embaixo da lateral, e a medida começa em cima dela
  it.push({ k: 'r', x: 0, y: 0, w: L, h: Hh, f: C.mdf });
  if (!div && !lb) { it.push({ k: 'r', x: 0, y: 0, w: L, h: t, f: '#fde8e8' }); MOVEL.pos(L, nb).forEach(z => it.push({ k: 'c', x: z, y: t / 2, r: 9, f: C.red })); it.push({ k: 't', x: L + 20, y: 0, s: '0 a ' + t + ' (base)', sz: 8, a: 'start' }); }
  if (!div && r.td) { it.push({ k: 'r', x: 0, y: Hh - t, w: L, h: t, f: '#fde8e8' }); MOVEL.pos(L, nb).forEach(z => it.push({ k: 'c', x: z, y: Hh - t / 2, r: 9, f: C.red })); it.push({ k: 't', x: L + 20, y: Hh - t, s: n(Hh - t) + ' a ' + n(Hh) + ' (tampo)', sz: 8, a: 'start' }); }
  const rot = {}, rc = r.forro ? r.forro.rec : 0;
  const marca = (lst, furo, txtLado) => lst.forEach(a => { if (a.pratY === undefined) return; const y = a.pratY - y0;
    if (!rot[y]) it.push({ k: 'r', x: rc, y, w: r.Din, h: t, f: furo ? '#fde8e8' : '#e3eefc' });
    if (furo) MOVEL.pos(r.Din, np).forEach(z => it.push({ k: 'c', x: z + rc, y: y + t / 2, r: 9, f: C.red }));
    else MOVEL.pos(r.Din, MOVEL.nCad(r.Din)).forEach(z => it.push({ k: 'q', x: z, y: y - 12, a: 22, f: C.blue }));
    rot[y] = rot[y] ? rot[y].replace(')', ' e DIR)') : n(y) + ' a ' + n(y + t) + (txtLado ? ' ' + txtLado : ''); });
  if (lado === 'esq') marca(cols[0].andares, true);
  else if (lado === 'dir') marca(cols[nC - 1].andares, true);
  else { marca(cols[lado].andares, true, '(face ESQ)'); marca(cols[lado + 1].andares, false, '(face DIR)'); }
  Object.keys(rot).forEach(y => it.push({ k: 't', x: L + 20, y: +y, s: rot[y], sz: 8, a: 'start' }));
  it.push({ k: 't', x: 0, y: Hh + 25, s: 'FRENTE', sz: 8, a: 'start', b: true });
  const tit = lado === 'esq' ? (nC > 1 ? 'Lateral ESQ, face de dentro (frente à esquerda)' : 'Lateral, face de dentro (frente à esquerda)') : lado === 'dir' ? 'Lateral DIR, face de dentro (frente à esquerda)' : 'Divisória ' + (nC > 2 ? (lado + 1) + ' ' : '') + 'entre colunas, face ESQ';
  it.push({ k: 't', x: L / 2, y: -75, s: tit, sz: 9, b: true, a: 'middle' });
  it.push({ k: 'd', x1: 0, y1: 0, x2: L, y2: 0, txt: n(L), off: -22 });
  return { w: L + 300, h: Hh + 60, x0: -10, y0: -95, items: it };
}
const figLateral = r => figFaixas(r, 'esq');
// encontro das peças do forro, ampliado 10 vezes: canto de cima e ponta da prateleira, vistos de frente em corte
function figForro(r) {
  const fo = r.forro, t = r.t * 10, e = fo.e * 10, it = [], gp = 14, cL = r.fix.compL * 10, id = c => (r.idDe ? r.idDe(c) : '') || '';
  const R = (x, y, w, h, f) => it.push({ k: 'r', x, y, w, h, f }), T = (x, y, s, a, ex) => it.push(Object.assign({ k: 't', x, y, s, sz: 8, a: a || 'start' }, ex || {}));
  const m = '#e6cba6', p = '#8b8b90', alt = 620, comp = 560;
  const canto = (x0, tit) => { R(x0, 0, t, alt - t, m); T(x0 + t / 2, -40, id('lat'), 'middle', { col: C.cota, b: true }); T(x0 + (t + comp) / 2, -110, tit, 'middle', { b: true }); };
  // canto de cima: tampo por cima da lateral; forro da lateral inteiro; forro do tampo entre os forros
  canto(0, 'Canto de cima (tampo)');
  R(0, alt - t, t + comp, t, m); R(t, 0, e, alt - t - 5, p); R(t + e + gp / 2, alt - t - e, comp - e - gp / 2, e, p);
  T(t + comp + 16, alt - t / 2 - 8, id('tampo') + ' caixa'); T(t + comp + 16, alt - t - e / 2 - 8, id('foHor') + ' forro'); T(t + e + 30, 120, id('foLat') + ' forro inteiro');
  T(t + e + 30, alt - t - e - 70, 'folga de 0,5 mm'); it.push({ k: 'l', x1: t + e + 26, y1: alt - t - e - 60, x2: t + e + 3, y2: alt - t - e / 2, col: C.cinza });
  // prateleira: encosta no forro, parafuso passa pela lateral e pelo forro
  const x2 = t + comp + 560, yp = 260; canto(x2, 'Prateleira');
  R(x2 + t, 0, e, alt - t, p); R(x2 + t + e, yp, comp - e, t, p);
  it.push({ k: 'l', x1: x2, y1: yp + t / 2, x2: x2 + cL, y2: yp + t / 2, col: C.red, lw: 2 }); it.push({ k: 'c', x: x2 + 6, y: yp + t / 2, r: 16, f: C.red });
  T(x2 + t + e + 30, yp + t + 40, `parafuso 4,0 × ${r.fix.compL}`, 'start', { col: C.red }); T(x2 + t + comp + 16, yp + t / 2 - 8, id('prat') || 'prateleira');
  T(x2 + t + e + 30, 90, `lateral ${n(r.t)} + forro ${n(fo.e)} = ${n(r.t + fo.e)} mm`);
  // canto de baixo: a base entra entre as laterais; o forro da lateral começa em cima dela e o da base encosta ao lado
  const x3 = x2 + t + comp + 420, yb = 200; canto(x3, 'Canto de baixo (base)');
  R(x3 + t, yb, comp, t, m); R(x3 + t, yb + t + 5, e, alt - 2 * t - yb - 5, p); R(x3 + t + e + gp / 2, yb + t, comp - e - gp / 2, e, p);
  T(x3 + t + comp + 16, yb + t / 2 - 8, id('base') + ' caixa'); T(x3 + t + comp + 16, yb + t + e / 2 - 8, id('foHor') + ' forro'); T(x3 + t + e + 30, yb + t + e + 60, id('foLat') + ' em cima da base');
  // canto de trás visto de cima: o fundo da caixa entre as laterais, o fundo do forro na frente dele e o forro da lateral por último, escondendo a borda
  const x4 = x3 + t + comp + 420, tf = r.tf * 10, ff = fo.ff * 10; canto(x4, 'Canto de trás, visto de cima');
  R(x4 + t, 0, comp, tf, m); R(x4 + t + 5, tf, comp - 5, ff, p); R(x4 + t, tf + ff + 10, e, alt - t - tf - ff - 10 - fo.rec * 10, p);
  T(x4 + t + comp + 16, tf / 2 - 8, id('fundo') + ' caixa'); T(x4 + t + comp + 16, tf + ff / 2 - 8, id('foFun') + ' forro do fundo'); T(x4 + t + e + 30, alt - t - 230, id('foLat') + ' forro da lateral');
  T(x4 + t + 30, alt - t - 60, `filete: ${n(fo.rec)} mm até a frente`);
  return { w: x4 + t + comp + 330, h: alt + 40, x0: -30, y0: -140, items: it };
}
// linha do meio das divisórias dos nichos, na peça de baixo
function figNicho(r, k) {
  const q = (r.nichos || [])[+k || 0], it = [], W = q.andar.w, Dd = r.Din, np = MOVEL.nPar(Dd, r.fix.esp);
  it.push({ k: 'r', x: 0, y: 0, w: W, h: Dd, f: C.mdf });
  q.divX.forEach((cx, i) => { const yy = Dd + 22 + (i % 2) * 32; it.push({ k: 'l', x1: cx, y1: 0, x2: cx, y2: yy - 8, col: C.cota }); MOVEL.pos(Dd, np).forEach(z => it.push({ k: 'c', x: cx, y: Dd - z, r: 9, f: C.red })); it.push({ k: 't', x: cx, y: yy, s: n(cx) + ' mm', sz: 8, a: 'middle' }); });
  it.push({ k: 't', x: W / 2, y: Dd + 100, s: r.forro ? 'Medidas a partir do forro da lateral ESQ' : 'Medidas a partir da ponta esquerda do vão', sz: 8, a: 'middle' });
  it.push({ k: 't', x: W / 2, y: -40, s: 'Linha do meio da divisória do nicho (frente em cima)', sz: 9, b: true, a: 'middle' });
  return { w: W + 20, h: Dd + 120, x0: -10, y0: -60, items: it };
}
function figFundo(r) {
  const o = r.p.opt, it = [], W = r.Wi, Hh = r.Hi, f = r.forno;
  it.push({ k: 'r', x: 0, y: 0, w: W, h: Hh, f: C.mdf });
  const bx = W - (f.x0 + f.w), gx = bx + (f.w - o.grelha.L) / 2, gy = f.y1 - r.t - 40 - o.grelha.A, px = bx + 100;
  it.push({ k: 'r', x: gx, y: gy, w: o.grelha.L, h: o.grelha.A, f: '#fff', s: C.cota });
  it.push({ k: 'c', x: px, y: f.y0 - r.t + 80, r: 40, f: '#fff' });
  it.push({ k: 'd', x1: 0, y1: Hh, x2: gx, y2: Hh, txt: n(gx), off: 20 });
  it.push({ k: 'd', x1: W + 10, y1: gy + o.grelha.A, x2: W + 10, y2: Hh, txt: '40', off: 20 });
  it.push({ k: 'd', x1: -10, y1: 0, x2: -10, y2: f.y0 - r.t + 80, txt: n(f.y0 - r.t + 80), off: -20 });
  it.push({ k: 'd', x1: 0, y1: -10, x2: px, y2: -10, txt: n(px), off: -20 });
  it.push({ k: 't', x: W / 2, y: -70, s: 'Fundo visto pela face TRÁS', sz: 9, b: true });
  return { w: W + 120, h: Hh + 60, x0: -90, y0: -90, items: it };
}
function figCad(r) {
  const it = [], W = r.Wi, Hh = r.Hi;
  it.push({ k: 'r', x: 0, y: 0, w: W, h: Hh, f: C.mdf2 });
  const q = (x, y) => it.push({ k: 'q', x, y, a: 22, f: C.blue });
  const e = r.forro ? r.forro.e : 0;
  MOVEL.pos(W, MOVEL.nCad(W)).forEach(x => { q(x, e + 12); q(x, Hh - e - 12); });
  MOVEL.pos(Hh, MOVEL.nCad(Hh)).forEach(y => { q(e + 12, y); q(W - e - 12, y); });
  r.andares.forEach(a => { if (a.pratY !== undefined) MOVEL.pos(a.w, MOVEL.nCad(a.w)).forEach(x => q(a.x0 + x, a.pratY - r.t - 12)); });
  (r.divCol || []).forEach(cx => MOVEL.pos(Hh, MOVEL.nCad(Hh)).forEach(y => q(cx, y)));
  r.gav.forEach(g => g.divX.forEach(cx => MOVEL.pos(g.andar.hh, MOVEL.nCad(g.andar.hh)).forEach(y => q(g.x0 + cx, g.andar.y0 - r.t + y))));
  it.push({ k: 't', x: W / 2, y: -50, s: 'Cadeirinhas vistas por dentro, contra o fundo (' + (r.cadFundo === undefined ? r.cad : r.cadFundo) + ')', sz: 9, b: true });
  return { w: W + 20, h: Hh + 20, x0: -10, y0: -70, items: it };
}
function figTamp(r) {
  const it = [], tg = r.tGrid, W = r.Wi, Dd = r.Dcx;
  it.push({ k: 'r', x: 0, y: 0, w: W, h: Dd, f: C.mdf });
  const xs = tg.xs || Array.from({ length: tg.nx }, (_, i) => (W - (tg.nx - 1) * 190) / 2 + i * 190);
  (r.divCol || []).forEach(cx => it.push({ k: 'r', x: cx - r.t / 2, y: 0, w: r.t, h: Dd, f: C.mdf2 }));
  const zs = Array.from({ length: tg.nz }, (_, i) => (Dd - (tg.nz - 1) * 210) / 2 + i * 210);
  xs.forEach(x => zs.forEach(z => it.push({ k: 'c', x, y: Dd - z, r: 10, f: C.red })));
  it.push({ k: 't', x: W / 2, y: Dd + 20, s: 'FRENTE', sz: 8, b: true, a: 'middle' });
  it.push({ k: 't', x: W / 2, y: -50, s: 'Tampo da caixa visto por baixo, por dentro', sz: 9, b: true, a: 'middle' });
  return { w: W + 20, h: Dd + 50, x0: -10, y0: -70, items: it };
}
// base solta vista de cima (Klaus 19/12): moldura fechada de 4 peças e travessas por dentro a cada 30 cm, com as medidas
function figBase(r) {
  // códigos das peças por fora da moldura (sem cobrir linha nem medida); medidas e códigos em azul (Klaus 19/12)
  const b = r.bs, t = r.t, it = [], id = c => (r.idDe ? r.idDe(c) : '') || '';
  const R = (x, y, w, h, f) => it.push({ k: 'r', x, y, w, h, f: f || C.mdf2 });
  const T = (x, y, s, sz, a, extra) => it.push(Object.assign({ k: 't', x, y, s, sz: sz || 8, a: a || 'middle' }, extra || {}));
  const P = (x, y, s, a) => { if (s) T(x, y, s, 8, a || 'middle', { col: C.cota, b: true, pc: true }); };
  it.push({ k: 'r', x: 0, y: 0, w: b.Wb, h: b.Db, f: '#faf8f3' });
  R(0, 0, b.Wb, t); R(0, b.Db - t, b.Wb, t); R(0, t, t, b.Ls); R(b.Wb - t, t, t, b.Ls);
  b.xTr.forEach(x => R(x - t / 2, t, t, b.Ls, C.mdf));
  [t / 2, b.Wb - t / 2].concat(b.xTr).forEach(x => [t / 2, b.Db - t / 2].forEach(y => it.push({ k: 'c', x, y, r: 6, f: C.red })));
  P(b.Wb / 2, -24, id('bsF')); P(b.Wb / 2, b.Db + 12, id('bsT'));
  P(-10, b.Db / 2 - 4, id('bsLE'), 'end'); P(b.Wb + 10, b.Db / 2 - 4, id('bsLD'), 'start');
  b.xTr.forEach(x => P(x + t / 2 + 6, b.Db - t - 26, id('bsTr'), 'start'));
  const marcas = [0].concat(b.xTr, [b.Wb]);   // todos os espaços, do primeiro ao último (centro das travessas)
  if (b.xTr.length) marcas.slice(1).forEach((x, i) => it.push({ k: 'd', x1: marcas[i], y1: 0, x2: x, y2: 0, txt: n(x - marcas[i]), off: -72 }));
  it.push({ k: 'd', x1: 0, y1: b.Db, x2: b.Wb, y2: b.Db, txt: n(b.Wb), off: 80 });
  it.push({ k: 'd', x1: b.Wb, y1: 0, x2: b.Wb, y2: b.Db, txt: n(b.Db), off: 120 });
  T(-14, -14, 'FRENTE', 8, 'end', { b: true });
  T(b.Wb / 2, -128, `Base solta vista de cima (altura ${n(b.h)} mm): 4 peças em volta${b.nTr ? ' + ' + b.nTr + ' travessas (medidas até o centro delas)' : ''}. Ponto vermelho = 2 parafusos`, 9, 'middle', { b: true });
  return { w: b.Wb + 200, h: b.Db + 120, x0: -100, y0: -142, items: it };
}
function figRod(r) {
  const it = [], W = r.W, Dd = r.Dcx;
  it.push({ k: 'r', x: 0, y: 0, w: W, h: Dd, f: C.mdf });
  [[60, 50], [W - 60, 50], [60, Dd - 50], [W - 60, Dd - 50]].forEach(([x, y]) => { it.push({ k: 'r', x: x - 36, y: y - 25, w: 72, h: 50, f: '#ddd' }); [[-26, -17], [26, -17], [-26, 17], [26, 17]].forEach(([dx, dy]) => it.push({ k: 'c', x: x + dx, y: y + dy, r: 7, f: C.orange })); });
  it.push({ k: 't', x: W / 2, y: -20, s: 'FRENTE', sz: 8, b: true });
  it.push({ k: 't', x: W / 2, y: Dd + 30, s: 'Base vista por baixo: centro das placas a 60 mm do lado e 50 mm da frente/trás', sz: 9, b: true });
  return { w: W + 20, h: Dd + 60, x0: -10, y0: -40, items: it };
}
function figGaveta(r) {
  const g0 = r.gavs[0], oc = g0.g.cf.tipo === 'oculta', g = Object.assign({}, g0, { cor: g0.cl || g0.cor }), fg = g0.fg, lc = g0.g.cf.linha - (g0.yb !== undefined ? g0.yb - g0.y0 : 15), it = [], t = r.t, nn = MOVEL.nPar(g.bh, r.fix.esp);
  it.push({ k: 'r', x: 0, y: 0, w: g.cor, h: g.bh, f: C.mdf });
  const cT = g.cavT;   // cava: a frente da caixa é larga e vai por fora das pontas das laterais
  MOVEL.pos(g.bh, nn).forEach(y => { if (!cT) it.push({ k: 'c', x: t / 2, y, r: 9, f: C.red }); it.push({ k: 'c', x: g.cor - t / 2, y, r: 9, f: C.red }); });
  if (oc) { it.push({ k: 'l', x1: 0, y1: fg.sobe, x2: g.cor, y2: fg.sobe, col: C.orange, dash: true }); it.push({ k: 't', x: g.cor / 2, y: fg.sobe + 10, s: `${fg.fix === 'rasgo' ? 'rasgo do fundo' : 'fundo'} ${n(g0.g.cf.rebaixo)} mm acima da borda`, sz: 8, a: 'middle', col: C.orange }); it.push({ k: 't', x: g.cor / 2, y: -20, s: '(a corrediça passa por baixo do fundo)', sz: 8, a: 'middle', col: C.orange }); }
  else { it.push({ k: 'l', x1: 0, y1: lc, x2: g.cor, y2: lc, col: C.orange, dash: true }); it.push({ k: 't', x: g.cor / 2, y: lc + 8, s: `linha da corrediça a ${n(lc)} mm`, sz: 8, a: 'middle', col: C.orange }); }
  it.push({ k: 't', x: g.cor / 2, y: -45, s: 'Lateral da gaveta ' + g.cor + ' × ' + n(g.bh), sz: 9, b: true });
  if (cT) { const ex = g.cor + 90, dy = Math.round((cT.y - g.yb) * 10) / 10, lx = (cT.w - g.bw) / 2, id = c => (r.idDe ? r.idDe(c) : '') || '';
    it.push({ k: 'r', x: ex, y: dy, w: cT.w, h: cT.h, f: C.mdf });
    [lx, cT.w - lx - t].forEach(x => { it.push({ k: 'r', x: ex + x, y: 0, w: t, h: g.bh, f: C.mdf2 }); MOVEL.pos(g.bh, nn).forEach(y => it.push({ k: 'c', x: ex + x + t / 2, y, r: 9, f: C.red })); });
    it.push({ k: 't', x: ex + cT.w / 2, y: Math.min(0, dy) - 45, s: `Frente larga ${id('cavT')} por trás: onde vão as laterais`, sz: 9, b: true, a: 'middle' });
    return { w: ex + cT.w + 20, h: Math.max(g.bh, dy + cT.h) + 20, x0: -10, y0: Math.min(0, dy) - 70, items: it }; }
  const ex = g.cor + 90, w9 = g.bw - 2 * t, fu = Math.min(60, Math.round(g.bh / 4));
  it.push({ k: 'r', x: ex, y: 0, w: w9, h: g.bh, f: C.mdf });
  [50, w9 - 50].forEach(x => [fu, g.bh - fu].forEach(y => it.push({ k: 'c', x: ex + x, y, r: 9, f: C.red })));
  it.push({ k: 't', x: ex + w9 / 2, y: -45, s: 'Frente interna: 4 parafusos para a frente', sz: 9, b: true });
  return { w: ex + w9 + 20, h: g.bh + 20, x0: -10, y0: -70, items: it };
}
// canto de baixo da gaveta em corte, ampliado 5 vezes: como o fundo se prende na lateral (Klaus 23/12)
function figFundoGav(r) {
  const d = (r.gavs || [])[0]; if (!d || !d.fg) return null;
  const e = 5, f = d.fg, t = r.t, it = [], id = c => (r.idDe ? r.idDe(c) : '') || '', lc = d.g.cf.linha - (d.yb !== undefined ? d.yb - d.y0 : 15), alt = 62, dir = t + 75, ent = f.fix === 'rasgo' ? f.prof - 1 : 0;
  const R = (x, y, w, h, c) => it.push({ k: 'r', x: x * e, y: y * e, w: w * e, h: h * e, f: c }), T = (x, y, s, ex) => it.push(Object.assign({ k: 't', x: x * e, y: y * e, s, sz: 8, a: 'start' }, ex || {})), D = (x1, y1, x2, y2, txt, off) => it.push({ k: 'd', x1: x1 * e, y1: y1 * e, x2: x2 * e, y2: y2 * e, txt, off });
  const P = (x1, y1, x2, y2) => it.push({ k: 'l', x1: x1 * e, y1: y1 * e, x2: x2 * e, y2: y2 * e, col: C.red, lw: 2 }, { k: 'c', x: x1 * e, y: y1 * e, r: 9, f: C.red }), xf = f.fix === 'baixo' ? 0 : t - ent, tx = dir + 14;
  R(0, 0, t, alt, C.mdf); if (f.fix === 'rasgo') R(t - f.prof, f.y, f.prof, f.larg, '#ffffff'); R(xf, f.y, dir - xf, f.er, C.mdf2);
  if (f.oc) R(t + 1, f.y - 13, 12, 12, '#b8c0c8'); else R(-12, lc - d.g.cf.alt / 2, 11, d.g.cf.alt, '#b8c0c8');
  if (f.fix === 'baixo') P(t / 2, f.y, t / 2, f.y + (f.esp > 6 ? 25 : 16)); if (f.fix === 'entre') P(0, f.y + f.er / 2, 40, f.y + f.er / 2);
  T(t + 6, alt - 8, `${id('glat')} lateral da gaveta`); T(-18, f.oc ? alt / 2 : lc, f.oc ? 'lado de fora' : 'corrediça', { a: 'end' });
  T(tx, f.y + f.er / 2 - 1.5, `${id('gfun')} fundo de ${n(f.esp)} mm`, { b: true });
  if (f.oc) T(tx, f.y - 11, 'cinza: trilho da corrediça, por baixo');
  if (f.fix === 'rasgo') { T(tx, f.y + f.er / 2 + 11, `rasgo de ${n(f.larg)} × ${n(f.prof)} mm (largura × fundura)`); T(tx, f.y + f.er / 2 + 23, `o fundo entra ${n(ent)} mm`); }
  else T(tx, f.y + f.er / 2 + 11, f.fix === 'baixo' ? `parafuso ${f.esp > 6 ? '3,5 × 25' : '3,5 × 16'}, por baixo, a cada 10 cm` : 'parafuso 4,0 × 40, pela lateral, a cada 15 cm', { col: C.red });
  if (f.y > 0) D(dir, 0, dir, f.y, n(f.y), 30);
  D(0, alt, t, alt, n(t), 40);
  T(60, -26, `Fundo da gaveta em corte: ${({ baixo: 'parafusado por baixo', rasgo: 'encaixado no rasgo', entre: 'chapa entre as laterais' })[f.fix]}`, { a: 'middle', b: true, sz: 9 });
  return { w: 1000, h: alt * e + 90, x0: -200, y0: -190, items: it };
}
// gaveta vista de cima: a caixa pronta (4 lados e fundo) e, solta na frente dela, a frente que é aplicada por último (Klaus 22/12). k: 'gfi' mostra a gaveta interna
function figFrenteGav(r, k) {
  const vis = (r.gavs || []).filter(x => !x.sem), d = vis.find(x => k === 'gfi' ? x.g.andar.interno : !x.g.andar.interno) || vis[0]; if (!d || !d.cor) return null;
  const it = [], t = r.t, dc = d.cl || d.cor, W = Math.max(d.fw, d.bw, d.cavT ? d.cavT.w : 0), xB = (W - d.bw) / 2, xF = (W - d.fw) / 2, id = c => (r.idDe ? r.idDe(c) : '') || '', int = d.g.andar.interno, solta = 110, dir = W + 60;
  const R = (x, y, w, h, f) => it.push({ k: 'r', x, y, w, h, f }), T = (x, y, s, ex) => it.push(Object.assign({ k: 't', x, y, s, sz: 8, a: 'start' }, ex || {}));
  R(xB, 0, t, dc, C.mdf2); R(xB + d.bw - t, 0, t, dc, C.mdf2); R(xB + t, dc - t, d.bw - 2 * t, t, C.mdf2);
  if (d.cavT) R((W - d.cavT.w) / 2, -t, d.cavT.w, t, C.mdf2); else R(xB + t, 0, d.bw - 2 * t, t, C.mdf2);
  const y0 = d.cavT ? -t : 0, yC = y0 - (d.cavS ? solta : 0), yF = yC - solta - d.eF - (d.cavS ? t : 0);
  if (d.cavS) R((W - d.cavS[0].w) / 2, yC - t, d.cavS[0].w, t, C.mdf2);
  R(xF, yF, d.fw, d.eF, C.frente);
  [xB + 50, xB + d.bw - 50].forEach(x => it.push({ k: 'l', x1: x, y1: y0 + t + 25, x2: x, y2: yF + d.eF, col: C.red, dash: true }, { k: 'c', x, y: y0 + t + 25, r: 7, f: C.red }));
  const fino = d.bw < 330, cx = fino ? dir : W / 2, al = fino ? 'start' : 'middle';   // caixa estreita (porta-temperos): o texto vai do lado
  T(cx, dc / 2 + 20, '1. Caixa pronta', { a: al, b: true, sz: 9 }); T(cx, dc / 2 - 30, `${n(d.bw)} × ${n(dc + (d.cavT ? t : 0))} mm`, { a: al });
  T(dir, y0 + t / 2 - 8, `${id(d.cavT ? 'cavT' : 'gfr')} frente da caixa`); if (d.cavS) T(dir, yC - t / 2 - 8, `${id('cavG')} calço da cava`);
  T(dir, yF + d.eF / 2 - 8, `2. ${id(int ? 'gfi' : 'frente')} frente aplicada`, { b: true });
  T(W / 2, yF - 60, 'Vista de cima. Vermelho = parafusos, de dentro da caixa para a frente', { a: 'middle', b: true, sz: 9 });
  return { w: W + 420, h: dc + 20, x0: -20, y0: yF - 90, items: it };
}
function figDiv(r, gi) {
  const g = r.gav.filter(x => x.nc > 1)[gi || 0] || r.gav[0];
  const it = [], W = g.andar.w, Dd = r.Din, np = MOVEL.nPar(Dd, r.fix.esp);
  it.push({ k: 'r', x: 0, y: 0, w: W, h: Dd, f: C.mdf });
  g.divX.forEach((cx, kq) => { const yy = Dd + 22 + (kq % 2) * 32; it.push({ k: 'l', x1: cx, y1: 0, x2: cx, y2: Dd, col: C.cota }); MOVEL.pos(Dd, np).forEach(z => it.push({ k: 'c', x: cx, y: Dd - z, r: 9, f: C.red })); it.push({ k: 'l', x1: cx, y1: Dd, x2: cx, y2: yy - 8, col: C.cota }); it.push({ k: 't', x: cx, y: yy, s: n(cx) + ' mm', sz: 8, a: 'middle' }); });
  it.push({ k: 't', x: W / 2, y: Dd + 100, s: (r.nCol > 1 ? 'Medidas a partir da ponta esquerda da peça' : 'Medidas a partir da lateral ESQ'), sz: 8, a: 'middle' });
  it.push({ k: 't', x: W / 2, y: -40, s: 'Linha do meio da divisória (frente em cima)', sz: 9, b: true, a: 'middle' });
  return { w: W + 20, h: Dd + 120, x0: -10, y0: -60, items: it };
}
function figPorta(r, k) {
  const d = (r.portas || [])[+k || 0], it = [];
  if (!d) return { w: 10, h: 10, x0: 0, y0: 0, items: [] };
  const W = d.wc || d.w, Hh = d.h, dir = d.lado === 'esq', ex = dir ? W - 22 : 22;   // vista pela face de dentro, a porta fica espelhada: dobradiça à esquerda aparece à direita
  it.push({ k: 'r', x: 0, y: 0, w: W, h: Hh, f: C.frente });
  d.dy.forEach(y => { it.push({ k: 'c', x: ex, y, r: 17.5, f: '#fff' }); it.push({ k: 'c', x: ex, y, r: 4, f: C.orange }); it.push({ k: 't', x: dir ? ex - 30 : ex + 30, y: y - 4, s: n(y), sz: 8, a: dir ? 'end' : 'start' }); });
  it.push({ k: 'd', x1: dir ? W - 22 : 0, y1: Hh + 10, x2: dir ? W : 22, y2: Hh + 10, txt: '22', off: 14 });
  it.push({ k: 't', x: W / 2, y: -40, s: `Porta vista por dentro: furos de 35 mm (${d.nd}), medidas de baixo`, sz: 9, b: true, a: 'middle' });
  return { w: W + 60, h: Hh + 60, x0: -60, y0: -60, items: it };
}
// puxador cava reto em corte, ampliado 5 vezes: a frente, o calço e o que fecha a cava por trás (k: 'gav' ou 'porta')
function figCava(r, k) {
  const dL = k === 'gav' && (r.gavs || []).find(x => x.cavL); if (dL) return figCavaL(r, dL);
  const e = 5, t = r.t * e, it = [], id = c => (r.idDe ? r.idDe(c) : '') || '', g = k === 'gav', o = r.p.opt;
  const d = (g ? r.gavs || [] : (r.portas || []).concat(r.portasExt || [])).find(x => x.cavS && !x.sem); if (!d) return null;
  const R = (x, y, w, h, f) => it.push({ k: 'r', x, y, w, h, f }), T = (x, y, s, ex) => it.push(Object.assign({ k: 't', x, y, s, sz: 8, a: 'start' }, ex || {})), D = (x1, y1, x2, y2, txt, off) => it.push({ k: 'd', x1, y1, x2, y2, txt, off });
  const canal = g ? d.canal : MOVEL.CAVA_CANAL, cav = d.cav, tr = g ? Math.min(d.cavS[d.cavS.length - 1].h, 60) : Math.min(d.cavS[0].w, d.cavS[0].h), eF = d.eF * e;
  // desenhado com a abertura para cima; no aéreo a mesma figura vale de cabeça para baixo, e na porta alta ela é vista de cima
  const alt = (canal + tr + 45) * e, topo = alt + cav * e, y0c = alt - (canal + tr) * e;
  R(0, 0, eF, alt, C.frente); R(eF, y0c, t, tr * e, C.mdf2);
  if (g) R(eF + t, 0, t, topo + 8 * e, C.mdf); else R(eF + t, y0c, t, topo - 3 * e - y0c, C.mdf);
  const yp = y0c + tr * e / 2, cP = r.fix.compCav * e; it.push({ k: 'l', x1: eF + 2 * t, y1: yp, x2: eF + 2 * t - cP, y2: yp, col: C.red, lw: 2 }, { k: 'c', x: eF + 2 * t, y: yp, r: 14, f: C.red });
  const xt = eF + 2 * t + 60;
  T(xt, topo - 90, g ? `${id('cavT')} frente larga da caixa, fecha o vão` : `${id('cavF')} fundo da cava`); T(xt, yp + 34, `parafuso 4,0 × ${r.fix.compCav}, por dentro`, { col: C.red }); T(xt, yp - 60, `${id(g ? 'cavG' : 'cavC')} calço`);
  T(-250, 60, `${id(g ? 'frente' : 'porta')} ${g ? 'frente' : 'porta'}`, { a: 'end' });
  D(0, alt, 0, topo, n(cav), -60); D(0, y0c + tr * e, 0, alt, n(canal), -60); D(eF, topo, eF + t, topo, n(r.t), 40);
  T(-250, topo - 60, 'abertura', { a: 'end' }); T(-250, alt - canal * e / 2 - 20, 'dedos', { a: 'end' });
  const vira = d.cavPos === 'baixo' ? ' (no móvel, virado para baixo)' : d.cavPos === 'lado' ? ' (visto de cima)' : '';
  T((eF + 2 * t) / 2 + 100, -90, `Puxador cava reto ${g ? 'da gaveta' : 'da porta'}, em corte${vira}`, { a: 'middle', b: true, sz: 9 });
  return { w: 1000, h: topo + 130, x0: -620, y0: -140, items: it };
}
// cava em L em corte, ampliada 5 vezes: as 2 tiras presas no móvel, a frente encostada nelas e a caixa da gaveta passando por baixo
function figCavaL(r, d) {
  const e = 5, t = r.t * e, it = [], id = c => (r.idDe ? r.idDe(c) : '') || '', L = d.cavL, f = d.sem ? d.g.gavs.find(x => !x.sem && x.col === d.col) : d, eF = d.eF * e;
  const R = (x, y, w, h, c) => it.push({ k: 'r', x, y, w, h, f: c }), T = (x, y, s, ex) => it.push(Object.assign({ k: 't', x, y, s, sz: 8, a: 'start' }, ex || {})), D = (x1, y1, x2, y2, txt, off) => it.push({ k: 'd', x1, y1, x2, y2, txt, off });
  const y0 = L.h.y - 40, Y = y => (y - y0) * e, topo = Y(f.fy + f.fh), yh = Y(L.h.y), yv = Y(L.v.y), wH = L.h.d * e, cav = (f.cav || r.cava.h) * e, cx = Y(d.yb + d.bh);
  R(0, 0, eF, topo, C.frente); R(eF, 0, t, cx, C.mdf); R(eF, yh, wH, t, C.mdf2); R(eF + t, yv, t, L.v.h * e, C.mdf2);
  const xp = eF + 1.5 * t; it.push({ k: 'l', x1: xp, y1: yh, x2: xp, y2: yh + 40 * e, col: C.red, lw: 2 }, { k: 'c', x: xp, y: yh, r: 14, f: C.red });
  R(eF + 2 * t, yv + 3 * e, 13 * e, 13 * e, C.orange);
  const xt = eF + Math.max(wH, 2 * t + 13 * e) + 60;
  T(xt, Y(L.v.y + L.v.h) - 50, `${id('cavV')} tira em pé, fecha o vão`); T(xt, yv + 8 * e, 'cadeirinha, 2 em cada ponta', { col: C.orange }); T(xt, yh + 10, `${id('cavH')} tira deitada`); T(xt, yh - 75, 'parafuso 4,0 × 40, por baixo', { col: C.red }); T(xt, 30, 'caixa da gaveta');
  T(-250, 40, `${id('frente')} frente`, { a: 'end' }); D(0, topo, 0, topo + cav, n(cav / e), -60); D(0, yv, 0, topo, n(L.canal), -60);
  T(-250, topo + cav / 2 - 20, 'abertura', { a: 'end' }); T(-250, yv + L.canal * e / 2 - 20, 'dedos', { a: 'end' });
  T(eF + 100, -90, 'Cava em L da gaveta, em corte (as 2 tiras ficam presas no móvel)', { a: 'middle', b: true, sz: 9 });
  return { w: 1100, h: Math.max(Y(L.v.y + L.v.h), topo + cav) + 90, x0: -620, y0: -140, items: it };
}
const DES = { abertas: false };
// rasgo do LED em corte: a peça vista de lado, com a borda de trás à direita (3 vezes o tamanho)
function figLed(r) {
  const x = (r.pecas || []).find(q => q.led && !q.led.fio); if (!x) return null; const e = 3, l = x.led, W = 480, t = r.t * e, y = l.y * e, w = l.larg * e, h = l.prof * e, it = [], em = /lat/.test(x.cod);
  const R = (a, b, c, d, f) => it.push({ k: 'r', x: a, y: b, w: c, h: d, f }), T = (a, b, s, ex) => it.push(Object.assign({ k: 't', x: a, y: b, s, sz: 8, a: 'middle' }, ex || {}));
  R(0, h, W, t - h, '#efe6d6'); R(0, 0, W - y - w, h, '#efe6d6'); R(W - y, 0, y, h, '#efe6d6'); R(W - y - w + 3, 0, w - 6, h - 3, '#ffd98a');
  it.push({ k: 'd', x1: W - y, y1: 0, x2: W, y2: 0, txt: n(l.y), off: -50 }, { k: 'd', x1: W - y - w, y1: 0, x2: W - y, y2: 0, txt: n(l.larg), off: -50 }, { k: 'd', x1: W, y1: 0, x2: W, y2: h, txt: 'fundura ' + n(l.prof), off: 40 });
  T(0, t + 40, 'frente do móvel', { a: 'start' }); T(W, t + 40, 'trás (parede)', { a: 'end' }); T(W / 2, -150, `Rasgo do LED na peça ${x.id}, em corte${em ? ' (vista de cima)' : ', virado para baixo'}`, { b: true, sz: 9 });
  return { w: W + 260, h: t + 100, x0: -80, y0: -200, items: it };
}
const FIGS = { led: figLed, forro: figForro, nicho: figNicho, baseSolta: figBase, lateral: figLateral, lateralDir: r => figFaixas(r, 'dir'), dcol: (r, k) => figFaixas(r, +k || 0), fundo: figFundo, cadeirinhas: figCad, tamp: figTamp, rodizios: figRod, gaveta: figGaveta, frenteGav: figFrenteGav, fundoGav: figFundoGav, divisoria: figDiv, porta: figPorta, cava: figCava };

// ---------- textos sem encavalar (Klaus 19/12) ----------
// Nenhum texto pode ficar em cima de linha, de medida ou de outro texto, em nenhum móvel.
// Na tela, as linhas têm espessura fixa: num celular (~340 px para o desenho inteiro) uma linha ocupa vários mm do desenho,
// então a folga (m) é calculada para essa largura. No PDF, o texto tem tamanho fixo em pontos: tudo é medido na escala da página (s).
function metrica(fig, s) {
  const W = fig._W || fig.w - fig.x0;   // a largura de antes de arrumar (o quadro pode crescer depois)
  const u = W / (fig._px || 340);   // mm do desenho por pixel da tela (sem saber a tela: a de um celular, ~340 px)
  if (!s) return { fs: i => i.sz * 3.2, fc: fig.fc || 26, cH: Math.max(7, u * 2.4), cV: Math.max(8, u * 2.6), cVy: 9, m: Math.max(6, u * 2.27), lw: lw => (lw - 1.2) * 0.5 * u, u };
  const pt = 0.3528 / s; return { fs: i => (i.szp || i.sz) * 0.85 * pt, fc: 7 * pt, cH: 0.8 / s, cV: 1 / s, cVy: 1 / s, m: 0.9 / s, lw: lw => lw * 0.11 / s };
}
// afastamento da linha da parede: meia linha do móvel + meia linha vermelha + ~0,5 px (tela) ou 0,3 mm (PDF) de branco
function paredeAfast(fig, s) { return s ? (0.125 + 3.5 * 0.11 + 0.3) / s : Math.max(3, (0.7 + 1.75 + 0.5) * metrica(fig).u); }
// chapa (MDF) fina desenhada como uma linha firme só, cheia, sem a "caixinha" de duas linhas (Klaus 19/12, regra para todo móvel)
const corR = i => (i.f === C.mdf || i.f === C.mdf2 || !i.f) && Math.min(i.w, i.h) <= 26 && Math.max(i.w, i.h) > 26 ? C.linha : (i.f || C.mdf);
function caixaTexto(i, M) {
  const fs = M.fs(i), w = String(i.s).length * fs * (i.b ? 0.62 : 0.57);
  const x0 = i.a === 'middle' ? i.x - w / 2 : i.a === 'end' ? i.x - w : i.x;
  return { x0, x1: x0 + w, y0: i.y - fs * 0.22, y1: i.y + fs * 0.74 };
}
function partesCota(i, M) {   // linha da cota + caixa do texto (mesma conta do svg e do pdf)
  const hor = Math.abs(i.y1 - i.y2) < 0.01, o = i.off, s = String(i.txt), F = M.fc * (i.fsc || 1), w = s.length * F * 0.57;
  if (hor) { const y = i.y1 + o, xm = (i.x1 + i.x2) / 2, yb = y + M.cH; return { seg: [Math.min(i.x1, i.x2), y, Math.max(i.x1, i.x2), y], cx: { x0: xm - w / 2, x1: xm + w / 2, y0: yb - F * 0.22, y1: yb + F * 0.74 } }; }
  const x = i.x1 + o, ym = (i.y1 + i.y2) / 2 - M.cVy, xa = x + (o < 0 ? -M.cV : M.cV);
  return { seg: [x, Math.min(i.y1, i.y2), x, Math.max(i.y1, i.y2)], cx: { x0: o < 0 ? xa - w : xa, x1: o < 0 ? xa : xa + w, y0: ym - F * 0.22, y1: ym + F * 0.74 } };
}
// duas linhas de medida na mesma reta (corrente de medidas, ex.: 870 + 100) não contam como encavaladas
const colin = (a, b) => (Math.abs(a[0] - a[2]) < 0.01 && Math.abs(b[0] - b[2]) < 0.01 && Math.abs(a[0] - b[0]) < 0.5) || (Math.abs(a[1] - a[3]) < 0.01 && Math.abs(b[1] - b[3]) < 0.01 && Math.abs(a[1] - b[1]) < 0.5);
// o caminho do texto (do lugar original ao novo) não pode atravessar linha: o texto fica do mesmo lado, junto da peça dele
const corta = (p, q) => { const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const A = [p[0], p[1]], B = [p[2], p[3]], C2 = [q[0], q[1]], D2 = [q[2], q[3]];
  return d(A, B, C2) * d(A, B, D2) < 0 && d(C2, D2, A) * d(C2, D2, B) < 0; };
const cruzaCx = (a, b, m) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m;
function cruzaSeg(c, s, m) {   // o segmento (x1,y1,x2,y2) passa pela caixa c alargada de m
  const [x1, y1, x2, y2] = s, X0 = c.x0 - m, X1 = c.x1 + m, Y0 = c.y0 - m, Y1 = c.y1 + m, dx = x2 - x1, dy = y2 - y1; let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, x1 - X0], [dx, X1 - x1], [-dy, y1 - Y0], [dy, Y1 - y1]]) {
    if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
    const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}
function obstaculos(fig, M) {   // tudo o que não é texto: linhas (bordas dos retângulos, linhas, cotas) e caixas (círculos, texto das cotas)
  const seg = [], cx = [], S = (s, de) => { s.de = de; seg.push(s); };
  fig.items.forEach(i => {
    if (i.k === 'r') { const a = i.x, b = i.y, c = i.x + i.w, d = i.y + i.h; [[a, b, c, b], [a, d, c, d], [a, b, a, d], [c, b, c, d]].forEach(s => S(s, i)); }
    else if (i.k === 'l') { const q = [i.x1, i.y1, i.x2, i.y2]; if (i.lw) q.extra = M.lw(i.lw); S(q, i); }
    else if (i.k === 'c') cx.push({ x0: i.x - i.r, x1: i.x + i.r, y0: i.y - i.r, y1: i.y + i.r });
    else if (i.k === 'q') cx.push({ x0: i.x - i.a / 2, x1: i.x + i.a / 2, y0: i.y - i.a / 2, y1: i.y + i.a / 2 });
    else if (i.k === 'd') { const p = partesCota(i, M); S(p.seg, i); cx.push(p.cx); }
  });
  return { seg, cx };
}
const ehTitulo = i => i.b && i.sz >= 9 && !i.col && !i.pc;
// Lista o que está encavalado (o teste TB-BIB R13 usa): texto × texto, texto × linha, texto × medida e medida × medida.
function encavalados(fig, s) {
  const M = metrica(fig, s), m = M.m * 0.5, ob = obstaculos(fig, M), txt = fig.items.filter(i => i.k === 't'), out = [], cbs = txt.map(i => caixaTexto(i, M));
  const det = (i, o) => DES.dbg ? ' ' + JSON.stringify([i.x, i.y, o]) : '';
  txt.forEach((i, a) => {
    const sg = ob.seg.find(q => cruzaSeg(cbs[a], q, m + (q.extra || 0))); if (sg) out.push('texto "' + i.s + '" em cima de uma linha' + det(i, sg.slice(0, 4).concat([sg.de && sg.de.k])));
    const c = ob.cx.find(q => cruzaCx(cbs[a], q, m)); if (c) out.push('texto "' + i.s + '" em cima de medida ou furo' + det(i, c));
    for (let b = a + 1; b < txt.length; b++) if (!(i.grp && i.grp === txt[b].grp) && cruzaCx(cbs[a], cbs[b], m)) out.push('textos "' + i.s + '" e "' + txt[b].s + '" encavalados');
  });
  const cs = fig.items.filter(i => i.k === 'd').map(i => [i.txt, partesCota(i, M)]);
  cs.forEach(([t, p], a) => { for (let b = a + 1; b < cs.length; b++) if (cruzaCx(p.cx, cs[b][1].cx, 0)) out.push('medidas ' + t + ' e ' + cs[b][0] + ' encavaladas');
    const q = ob.seg.find(q => !colin(q, p.seg) && cruzaSeg(p.cx, q, m * 0.2 + (q.extra || 0))); if (q) out.push('medida ' + t + ' em cima de uma linha' + det({ x: 0, y: 0 }, q.slice(0, 4).concat([q.de && q.de.k]))); });
  return out;
}
// Arruma os textos: cada um procura o lugar livre mais perto do original. Um código P que não cabe sai do desenho.
function arrumar(fig, s) {
  if (fig._arr) return fig; fig._arr = true; fig._W = fig.w - fig.x0;
  // parede: um filete branco fino entre o móvel e a linha vermelha, do tamanho certo na tela e no PDF (Klaus 19/12)
  fig.items.filter(i => i.pw !== undefined).forEach(i => { const x = i.pw + i.pd * paredeAfast(fig, s); i.x1 = i.x2 = x; });
  const M = metrica(fig, s), m = M.m, postos = [];
  // medidas que se encavalam: a de baixo na lista vai um pouco mais para fora, até ficar livre
  // (nem o texto de uma medida em cima de linha, nem medida em cima de medida)
  const cotas = fig.items.filter(i => i.k === 'd'), linhas = obstaculos({ items: fig.items.filter(i => i.k !== 'd') }, M).seg;
  // na ordem do desenho: cada medida só anda para fora (nunca as de antes), até o texto dela ficar livre
  cotas.forEach((i, n) => { const antes = cotas.slice(0, n);
    const bate = () => { const p = partesCota(i, M); return antes.some(j => { const o = partesCota(j, M); return cruzaCx(p.cx, o.cx, m * 0.3) || (!colin(o.seg, p.seg) && (cruzaSeg(p.cx, o.seg, m * 0.3) || cruzaSeg(o.cx, p.seg, m * 0.3))); }) || linhas.some(q => cruzaSeg(p.cx, q, m * 0.3 + (q.extra || 0))); };
    const o0 = i.off;   // sem saída: volta para o lugar e tenta com a letra um pouco menor
    for (const f of [1, 0.8, 0.65]) { i.off = o0; i.fsc = f; let k = 0; for (; k < 24 && bate(); k++) i.off += (i.off < 0 ? -1 : 1) * M.fc * 1.1; if (k < 24) return; }
    i.off = o0; i.fsc = 1; });
  // medidas de gaveta e de vão: letra maior na tela quando o móvel é grande (celular), do mesmo tamanho em todas, até onde a menor delas deixa
  const meds = fig.items.filter(i => i.med);
  if (!s && meds.length) { const f = Math.min(9.5 * M.u / 25.6, 2.6, ...meds.map(i => { const w = i.md.fw || i.md.larg, h = i.md.fh || i.md.alt, l = String(i.s).length * 25.6 * 0.57; return Math.min((w >= 260 && i.med === 'gav' ? w - 150 : w * 0.86) / l, h * 0.42 / 25.6); })); if (f > 1) meds.forEach(i => { i.sz *= f; }); }
  const ob = obstaculos(fig, M), dentro = c => c.x0 >= fig.x0 && c.x1 <= fig.w && c.y0 >= fig.y0 && c.y1 <= fig.h;
  const livre = c => !ob.seg.some(q => cruzaSeg(c, q, m * 0.5 + (q.extra || 0))) && !ob.cx.some(b => cruzaCx(c, b, m * 0.5)) && !postos.some(b => cruzaCx(c, b, m * 0.5));
  const txt = fig.items.filter(i => i.k === 't'), sai = new Set();
  // textos do mesmo grupo (ex.: "rodapé / da casa / 9 × 2 cm") andam juntos, na mesma ordem
  const grupo = i => i.grp ? txt.filter(j => j.grp === i.grp) : [i];
  txt.filter(ehTitulo).concat(txt.filter(i => !ehTitulo(i) && !i.pc), txt.filter(i => i.pc)).forEach(i => {
    if (i.grp && grupo(i)[0] !== i) return;
    const G = grupo(i);
    if (i.fixo) { G.forEach(j => postos.push(caixaTexto(j, M))); return; }
    const sz0 = G.map(j => [j.sz, j.szp]);
    // procura perto do lugar original; se não achar, diminui um pouco a letra (só textos explicativos, nunca abaixo de 55%)
    // medida de gaveta e de vão: antes de ficar pequena demais, troca por um texto mais curto (i.ss)
    const s0 = i.s, FS = [1, 0.88, 0.76, 0.65, 0.55], tenta = i.pc ? [[s0, 1]] : i.ss ? [...FS.slice(0, 3).map(f => [s0, f]), ...i.ss.flatMap(s => FS.map(f => [s, f]))] : FS.map(f => [s0, f]);
    for (const [s1, f] of tenta) { i.s = s1;
      G.forEach((j, k) => { j.sz = sz0[k][0] * f; if (sz0[k][1]) j.szp = sz0[k][1] * f; });
      if (i.cy !== undefined) i.y = i.cy - M.fs(i) * 0.26;   // medida bem no meio da altura da gaveta ou do vão, em qualquer tamanho de letra
      G.forEach((j, k) => { if (k) j.y = G[k - 1].y - M.fs(G[k - 1]) * 1.1; j.x = i.x; });   // linhas do grupo, uma embaixo da outra, no tamanho da letra
      const cs = G.map(j => caixaTexto(j, M)), c0 = { x0: Math.min(...cs.map(c => c.x0)), x1: Math.max(...cs.map(c => c.x1)), y0: Math.min(...cs.map(c => c.y0)), y1: Math.max(...cs.map(c => c.y1)) };
      const hh = caixaTexto(i, M).y1 - caixaTexto(i, M).y0, ww = c0.x1 - c0.x0, st = Math.max(m * 0.5, hh * 0.3), cand = [];
      for (let k = 0; k <= 26; k++) for (let j = -14; j <= 14; j++) { const dy = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * st, dx = j * st; cand.push([dx, dy, Math.hypot(dx * 0.7, dy)]); }
      cand.sort((a, b) => a[2] - b[2]);
      const lim = i.pc ? hh * 2.5 : ehTitulo(i) ? hh * 4 : Math.max(hh * 4.5, ww), mv = (c, [dx, dy]) => ({ x0: c.x0 + dx, x1: c.x1 + dx, y0: c.y0 + dy, y1: c.y1 + dy });
      // texto que está embaixo do desenho (títulos, legenda) continua embaixo: nunca entra no desenho
      const xm = (c0.x0 + c0.x1) / 2, ym = (c0.y0 + c0.y1) / 2, mesmoLado = q => !ob.seg.some(g => corta([xm, ym, xm + q[0], ym + q[1]], g));
      const emb = i.y < 0, pode = q => q[2] <= lim && (!emb || c0.y1 + q[1] <= 0) && (ehTitulo(i) || mesmoLado(q));
      const todos = q => cs.every(c => livre(mv(c, q))), dentroG = q => cs.every(c => dentro(mv(c, q)));
      const ok = cand.find(q => pode(q) && dentroG(q) && todos(q)) || cand.find(q => pode(q) && todos(q));
      if (ok) { G.forEach((j, k) => { j.x += ok[0]; j.y += ok[1]; postos.push(mv(cs[k], ok)); }); return; }
    }
    i.s = s0; G.forEach((j, k) => { j.sz = sz0[k][0]; if (sz0[k][1]) j.szp = sz0[k][1]; if (k) j.y = G[k - 1].y - M.fs(G[k - 1]) * 1.1; });
    // sem lugar livre: código P e texto explicativo pequeno saem; título e o que é da casa (parede, rodapé) ficam
    if (i.pc || (!ehTitulo(i) && !i.casa)) G.forEach(j => sai.add(j)); else G.forEach(j => postos.push(caixaTexto(j, M)));
  });
  if (sai.size) fig.items = fig.items.filter(i => !sai.has(i));
  // o quadro cresce para caber os textos que foram para fora
  postos.concat(fig.items.filter(i => i.k === 'd').map(i => partesCota(i, M).cx)).forEach(c => { const g = m * 0.3;
    if (c.x0 - g < fig.x0) fig.x0 = c.x0 - g; if (c.x1 + g > fig.w) fig.w = c.x1 + g; if (c.y0 - g < fig.y0) fig.y0 = c.y0 - g; if (c.y1 + g > fig.h) fig.h = c.y1 + g; });
  return fig;
}

function svg(fig, cls, px) {
  if (px && !fig._arr) { const W = fig.w - fig.x0, H = fig.h - fig.y0; fig._px = Math.min(px.w, px.h ? px.h * W / H : px.w); }   // tamanho real do desenho na tela
  arrumar(fig); const MT = metrica(fig);   // folga do texto das medidas: as linhas ficam grossas no celular
  const W = fig.w - fig.x0, H = fig.h - fig.y0, Y = y => fig.h - y;
  const out = [`<svg class="${cls || ''}" viewBox="${fig.x0} 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img">`];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  fig.items.forEach(i => {
    if (i.k === 'r') out.push(`<rect x="${i.x}" y="${Y(i.y + i.h)}" width="${Math.max(i.w, 0.1)}" height="${Math.max(i.h, 0.1)}" fill="${corR(i)}" stroke="${i.s || C.linha}" stroke-width="${i.lw || 1.4}" vector-effect="non-scaling-stroke"/>`);
    else if (i.k === 'c') out.push(`<circle cx="${i.x}" cy="${Y(i.y)}" r="${i.r}" fill="${i.f}" stroke="${C.linha}" stroke-width="1" vector-effect="non-scaling-stroke"/>`);
    else if (i.k === 'q') out.push(`<rect x="${i.x - i.a / 2}" y="${Y(i.y) - i.a / 2}" width="${i.a}" height="${i.a}" fill="${i.f}"/>`);
    else if (i.k === 'l') out.push(`<line x1="${i.x1}" y1="${Y(i.y1)}" x2="${i.x2}" y2="${Y(i.y2)}" stroke="${i.col || C.linha}" stroke-width="${i.lw || 1.2}" ${i.dash ? 'stroke-dasharray="6 4"' : ''} vector-effect="non-scaling-stroke"/>`);
    else if (i.k === 't') out.push(`<text x="${i.x}" y="${Y(i.y)}" font-size="${i.sz * 3.2}" text-anchor="${i.a}" fill="${i.col || C.linha}" ${i.b ? 'font-weight="700"' : ''}>${esc(i.s)}</text>`);
    else if (i.k === 'd') {
      const hor = Math.abs(i.y1 - i.y2) < 0.01, o = i.off;
      if (hor) { const y = Y(i.y1 + o); out.push(`<line x1="${i.x1}" y1="${y}" x2="${i.x2}" y2="${y}" stroke="${C.cota}" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="${i.x1}" y1="${y - 8}" x2="${i.x1}" y2="${y + 8}" stroke="${C.cota}" vector-effect="non-scaling-stroke"/><line x1="${i.x2}" y1="${y - 8}" x2="${i.x2}" y2="${y + 8}" stroke="${C.cota}" vector-effect="non-scaling-stroke"/><text x="${(i.x1 + i.x2) / 2}" y="${y - MT.cH}" font-size="${MT.fc * (i.fsc || 1)}" text-anchor="middle" fill="${C.cota}">${esc(i.txt)}</text>`); }
      else { const x = i.x1 + o; out.push(`<line x1="${x}" y1="${Y(i.y1)}" x2="${x}" y2="${Y(i.y2)}" stroke="${C.cota}" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="${x - 8}" y1="${Y(i.y1)}" x2="${x + 8}" y2="${Y(i.y1)}" stroke="${C.cota}" vector-effect="non-scaling-stroke"/><line x1="${x - 8}" y1="${Y(i.y2)}" x2="${x + 8}" y2="${Y(i.y2)}" stroke="${C.cota}" vector-effect="non-scaling-stroke"/><text x="${x + (o < 0 ? -MT.cV : MT.cV)}" y="${Y((i.y1 + i.y2) / 2) + 9}" font-size="${MT.fc * (i.fsc || 1)}" text-anchor="${o < 0 ? 'end' : 'start'}" fill="${C.cota}">${esc(i.txt)}</text>`); }
    }
  });
  out.push('</svg>');
  return out.join('');
}

// Desenha a figura no jsPDF dentro da caixa (x, y, largura máx., altura máx.) em mm de página.
function pdf(doc, fig, X, Yt, maxW, maxH) {
  arrumar(fig, Math.min(maxW / (fig.w - fig.x0), maxH / (fig.h - fig.y0)));   // textos sem encavalar, na escala da página
  const W = fig.w - fig.x0, H = fig.h - fig.y0, s = Math.min(maxW / W, maxH / H);
  const px = x => X + (x - fig.x0) * s, py = y => Yt + (fig.h - y) * s;
  const rgb = h => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  doc.setLineDashPattern([], 0);
  fig.items.forEach(i => {
    if (i.k === 'r') { doc.setFillColor(...rgb(corR(i))); doc.setDrawColor(...rgb(i.s || C.linha)); doc.setLineWidth(0.25); doc.rect(px(i.x), py(i.y + i.h), Math.max(i.w * s, 0.05), Math.max(i.h * s, 0.05), 'FD'); }
    else if (i.k === 'c') { doc.setFillColor(...rgb(i.f)); doc.setDrawColor(...rgb(C.linha)); doc.setLineWidth(0.15); doc.circle(px(i.x), py(i.y), Math.max(i.r * s, 0.9), 'FD'); }
    else if (i.k === 'q') { doc.setFillColor(...rgb(i.f)); const a = Math.max(i.a * s, 1.6); doc.rect(px(i.x) - a / 2, py(i.y) - a / 2, a, a, 'F'); }
    else if (i.k === 'l') { doc.setDrawColor(...rgb(i.col || C.linha)); doc.setLineWidth(i.lw ? i.lw * 0.22 : 0.25); if (i.dash) doc.setLineDashPattern([1.5, 1], 0); doc.line(px(i.x1), py(i.y1), px(i.x2), py(i.y2)); doc.setLineDashPattern([], 0); }
    else if (i.k === 't') { doc.setFont('helvetica', i.b ? 'bold' : 'normal'); doc.setFontSize((i.szp || i.sz) * 0.85); doc.setTextColor(...rgb(i.col || C.linha)); doc.text(String(i.s), px(i.x), py(i.y), { align: i.a === 'middle' ? 'center' : i.a === 'end' ? 'right' : 'left' }); }
    else if (i.k === 'd') {
      doc.setDrawColor(...rgb(C.cota)); doc.setTextColor(...rgb(C.cota)); doc.setLineWidth(0.2); doc.setFont('helvetica', 'normal'); doc.setFontSize(7 * (i.fsc || 1));
      const hor = Math.abs(i.y1 - i.y2) < 0.01;
      if (hor) { const y = py(i.y1 + i.off); doc.line(px(i.x1), y, px(i.x2), y); doc.line(px(i.x1), y - 1, px(i.x1), y + 1); doc.line(px(i.x2), y - 1, px(i.x2), y + 1); doc.text(i.txt, (px(i.x1) + px(i.x2)) / 2, y - 0.8, { align: 'center' }); }
      else { const x = px(i.x1 + i.off); doc.line(x, py(i.y1), x, py(i.y2)); doc.line(x - 1, py(i.y1), x + 1, py(i.y1)); doc.line(x - 1, py(i.y2), x + 1, py(i.y2)); doc.text(i.txt, x + (i.off < 0 ? -1 : 1), (py(i.y1) + py(i.y2)) / 2 + 1, { align: i.off < 0 ? 'right' : 'left' }); }
    }
  });
  doc.setTextColor(0, 0, 0);
  return H * s;
}

root.DESENHO = { vistas, referencia, FIGS, svg, pdf, C, DES, arrumar, encavalados };
})(this);
