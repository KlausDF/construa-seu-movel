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
  lay.forEach(e => {
    const v = vis(e.r), dx = x0 + e.torre * L, yoff = yDe(e.nivel);
    v.items.filter(i => i.k !== 'd' && i.k !== 't' && i.k !== 'q').filter(i => { const x = i.x !== undefined ? i.x : i.x1; return x !== undefined && x <= e.r.p.L + 60; }).forEach(i => {
      const j = Object.assign({}, i);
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
    it.push({ k: 'r', x, y, w: d.w, h: d.h, f: C.frente, s: C.linha });
    it.push({ k: 'l', x1: d.lado === 'esq' ? x + 2 : x + d.w - 2, y1: y + d.h * 0.5, x2: d.lado === 'esq' ? x + d.w - 4 : x + 4, y2: y + d.h - 4, col: C.cinza, dash: true });
    it.push({ k: 'l', x1: d.lado === 'esq' ? x + 2 : x + d.w - 2, y1: y + d.h * 0.5, x2: d.lado === 'esq' ? x + d.w - 4 : x + 4, y2: y + 4, col: C.cinza, dash: true });
    it.push({ k: 'c', x: d.lado === 'esq' ? x + d.w - 40 : x + 40, y: y + 1000, r: 12, f: C.perfil });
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
function conjunto(R) {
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
function vistas(r) {
  if (r.mods) return conjunto(r);
  const p = r.p, o = p.opt, t = r.t, hR = r.hRod, sob = r.sob, it = [];
  const R = (x, y, w, h, f, extra) => it.push(Object.assign({ k: 'r', x, y, w, h, f: f || C.mdf }, extra || {}));
  const T = (x, y, s, sz, a, extra) => it.push(Object.assign({ k: 't', x, y, s, sz: sz || 9, a: a || 'middle' }, extra || {}));
  const D = (x1, y1, x2, y2, txt, off) => it.push({ k: 'd', x1, y1, x2, y2, txt, off });
  const gap = 260;
  // códigos das peças (P01…) em azul, como as medidas (Klaus 19/12); ficam por cima de tudo (empurrados no fim da vista de frente)
  const near = (a, b) => Math.abs(a - b) < 1.1, lab = [];
  const idP = (cod, a, b) => { const c = (r.pecas || []).filter(x => x.cod === cod); if (!c.length) return ''; const m = a == null ? null : c.find(x => near(x.L, Math.max(a, b)) && near(x.C, Math.min(a, b))); return (m || c[0]).id; };
  const PL = (x, y, s, a) => { if (s) lab.push({ k: 't', x, y, s, sz: 8, a: a || 'middle', col: C.cota, b: true }); };
  // peça com chapa de outra cor: pintada com a cor dela, para avisar (Klaus 19/12)
  const CC = typeof MOVEL !== 'undefined' && MOVEL.coresDe ? MOVEL.coresDe(o) : null, TINT = { Branco: '#ffffff', Preto: '#a3a3a6', Cinza: '#cfd1d6', 'Cor lisa': '#bccde0', Amadeirado: '#e6cba6' };
  const fillDe = k => CC && CC.duas && CC[k] && CC[k].txt !== CC.caixa.txt ? (TINT[CC[k].tipo] || C.frente) : C.frente;
  const fPorta = fillDe('frente'), fGav = fillDe('gaveta');
  // ---------- FRENTE ----------
  const fx = 0, by = hR;
  if (o.rodizio.usa) [sob + 60, sob + r.W - 60].forEach(cx => { R(cx - 36, hR - 8, 72, 8, C.rod); it.push({ k: 'c', x: cx, y: o.rodizio.roda / 2, r: o.rodizio.roda / 2, f: C.rod }); });
  if (r.rp) { R(fx + sob, 0, t, r.H - t + hR); R(fx + sob + r.W - t, 0, t, r.H - t + hR); R(fx + sob + t, 0, r.Wi, hR, C.mdf2); D(fx + sob + r.W, 0, fx + sob + r.W, hR, n(hR), 30); }
  else { R(fx + sob, by, t, r.H - t); R(fx + sob + r.W - t, by, t, r.H - t); }
  if (r.bs) { const b = r.bs; R(fx + sob + b.recL, 0, b.Wb, b.h, C.mdf2); T(fx + sob + b.recL + b.Wb / 2 - 30, b.h / 2 - 4, 'base solta', 8, 'end'); PL(fx + sob + b.recL + b.Wb / 2, b.h / 2 - 4, idP('bsF')); D(fx + sob + r.W, 0, fx + sob + r.W, b.h, n(b.h), 30); }
  const bz = r.bau;   // baú: a tampa no lugar do tampo e a frente fixa no andar de cima
  R(fx + sob, by + r.H - t, r.W, t, bz ? C.frente : undefined);
  R(fx + sob + t, by, r.Wi, t);
  if (bz) { R(fx + sob + t, by + bz.a.y0, r.Wi, bz.hF, C.frente); T(fx + sob + r.W / 2, by + bz.a.y0 + bz.hF / 2, 'baú: a tampa abre para cima', 8, 'middle', { col: C.cinza });
    if (!bz.pega) it.push({ k: 'c', x: fx + sob + r.W / 2, y: by + r.H - t / 2, r: 10, f: C.perfil }); }
  (r.divCol || []).forEach(cx => R(fx + sob + t + cx - t / 2, by + t, t, r.Hi));
  r.andares.forEach(a => {
    if (a.pratY !== undefined) R(fx + sob + t + a.x0, by + a.pratY, a.w, t);
    if (a.tipo === 'gavetas') {
      const g = r.gav.find(g => g.andar === a || g.andar.y0 === a.y0);
      g.divX.forEach(cx => R(fx + sob + t + g.x0 + cx - t / 2, by + a.y0, t, a.hh));
      g.gavs.forEach(d => { R(fx + sob + t + d.fx, by + d.fy, d.fw, d.fh, fGav); PL(fx + sob + t + d.fx + d.fw / 2, by + d.fy + d.fh / 2 - 4, idP('frente', d.fw, d.fh)); if (d.perf) R(fx + sob + t + d.fx, by + d.fy + d.fh, d.fw, d.perf, C.perfil); });
    }
    if (a.tipo === 'forno') {
      const fl = a.fL, fa = a.fA, x0 = fx + sob + t + a.x0 + (a.w - fl) / 2;
      R(x0, by + a.y0, fl, fa, C.forno); R(x0 + 30, by + a.y0 + 40, fl * 0.62, fa - 90, C.vidro);
      T(x0 + fl / 2, by + a.y0 + fa + 18, `forno ${n(fl / 10)} × ${n(fa / 10)}`, 8);
    }
    if (a.tipo === 'vao' && !a.pint && !a.cab && !(bz && bz.a === a)) T(fx + sob + t + a.x0 + a.w / 2, by + a.y0 + a.hh / 2, a.w < 300 ? 'vão' : 'vão aberto', 8, 'middle', { col: C.cinza });
    const ver = a.tipo === 'vao' || (DES.abertas && a.tipo === 'portas');
    const pi = (r.pints || []).find(x => x.andar === a); if (pi && ver) { pi.ys.forEach(y => R(fx + sob + t + a.x0 + (a.w - pi.larg) / 2, by + y, pi.larg, t, C.mdf2)); if (DES.abertas) { const ys = [pi.yb || a.y0].concat(pi.ys.map(y => y + t)); ys.forEach((y0, k) => { const y1 = k < pi.ys.length ? pi.ys[k] : a.y1; T(fx + sob + t + a.x0 + a.w / 2, by + (y0 + y1) / 2 - 3, n(y1 - y0), 8, 'middle', { col: C.cota }); }); } }
    if (DES.abertas && a.tipo === 'portas' && !pi && !a.gi) { const cb0 = (r.cabs || []).find(x => x.andar === a); T(fx + sob + t + a.x0 + a.w / 2, by + a.y0 + a.hh / 2 - (cb0 ? 60 : 0), (cb0 ? 'cabideiro, vão de ' : 'vão de ') + n(a.hh), 8, 'middle', { col: C.cota }); }
    const cb = (r.cabs || []).find(x => x.andar === a); if (cb && ver) it.push({ k: 'l', x1: fx + sob + t + a.x0 + 2, y1: by + cb.y, x2: fx + sob + t + a.x0 + a.w - 2, y2: by + cb.y, col: C.perfil });
  });
  if (DES.abertas) (r.gav || []).filter(g => g.andar.interno).forEach(g => {
    const a = g.andar, x = (r.gis || []).find(k => k.sg === a), X = v => fx + sob + t + v;
    if (x) {   // calços (afastam da dobradiça) + caixa do gaveteiro interno
      [x.andar.x0, x.andar.x0 + x.andar.w - x.rl].forEach(cx => R(X(cx), by + x.y0, x.rl, x.hg, C.mdf));   // espelhos (a face aparece na frente)
      R(X(x.x0), by + x.y0, t, x.hg, C.mdf2); R(X(x.x0 + x.wg - t), by + x.y0, t, x.hg, C.mdf2);
      R(X(x.x0 + t), by + x.y0, x.wg - 2 * t, t, C.mdf2); R(X(x.x0 + t), by + x.y0 + x.hg - t, x.wg - 2 * t, t, C.mdf2);
      if (x.prat) R(X(x.andar.x0 + 1), by + x.prat.y, x.prat.larg, t, C.mdf2);
    }
    g.gavs.forEach(d => { R(fx + sob + t + d.fx, by + d.fy, d.fw, d.fh, C.frente); it.push({ k: 'c', x: fx + sob + t + d.fx + d.fw / 2, y: by + d.fy + d.fh - 30, r: 17, f: '#ffffff' }); T(fx + sob + t + d.fx + d.fw / 2, by + d.fy + d.fh / 2 - 12, 'gaveta ' + n(d.fh), 8, 'middle', { col: C.cota }); });
  });
  (DES.abertas ? [] : r.portas || []).forEach(d => {
    const x = fx + sob + t + d.x, y = by + d.y;
    PL(x + d.w / 2, y + d.h / 2 - 4, idP('porta', d.wc || d.w, d.h));
    if (d.perfPos === 'lado') { const xc = d.lado === 'esq' ? x : x + d.perf; R(xc, y, d.wc, d.h, fPorta); R(d.lado === 'esq' ? x + d.wc : x, y, d.perf, d.h, C.perfil); }
    else { R(x, y, d.w, d.h, fPorta); if (d.perf) R(x, y + d.h, d.w, d.perf, C.perfil); }
    // d.lado = lado da dobradiça. O tracejado converge para a dobradiça; o puxador fica do outro lado.
    it.push({ k: 'l', x1: d.lado === 'esq' ? x + 2 : x + d.w - 2, y1: y + d.h * 0.5, x2: d.lado === 'esq' ? x + d.w - 4 : x + 4, y2: y + d.h - 4, col: C.cinza, dash: true });
    it.push({ k: 'l', x1: d.lado === 'esq' ? x + 2 : x + d.w - 2, y1: y + d.h * 0.5, x2: d.lado === 'esq' ? x + d.w - 4 : x + 4, y2: y + 4, col: C.cinza, dash: true });
    if (!d.perf && r.p.opt.puxador.tipo === 'botao') it.push({ k: 'c', x: d.lado === 'esq' ? x + d.w - 40 : x + 40, y: y + d.h / 2, r: 12, f: C.perfil });
  });
  if (o.tamp.usa) R(fx, by + r.H, p.L, r.tE, C.mdf2);
  // códigos das peças da caixa: lateral, tampo (ou tampa do baú), base, prateleiras à vista
  // lateral: o código vai num ponto que não está coberto por frente, porta ou perfil; se não houver, fica sem
  const cob = DES.abertas ? [] : (r.portas || []).map(d => [d.x, d.y, d.w, d.h + (d.perf || 0)]).concat(...(r.gav || []).filter(g => !g.andar.interno).map(g => g.gavs.map(d => [d.fx, d.fy, d.fw, d.fh + (d.perf || 0)])));
  const yLat = [0.62, 0.45, 0.8, 0.3, 0.15].map(k => r.H * k).find(y => !cob.some(c => c[0] < 45 && c[0] + c[2] > 0 && y > c[1] - 14 && y < c[1] + c[3] + 4));
  if (yLat !== undefined) PL(fx + sob + t + 8, by + yLat, idP('lat'), 'start');
  const topoCoberto = !DES.abertas && (r.portas || []).concat(...(r.gav || []).filter(g => !g.andar.interno).map(g => g.gavs.map(d => ({ y: d.fy, h: d.fh + (d.perf || 0) })))).some(d => d.y + d.h + (d.perf || 0) >= r.H - t - 30);
  if (bz || !topoCoberto) PL(fx + sob + r.W / 4, by + r.H - t - 22, bz ? idP('bauT') : idP('tampo'));
  if (!(r.andares || []).some(a => a.y0 <= t + 1 && (a.tipo === 'gavetas' && !a.interno || a.tipo === 'portas') && !DES.abertas)) PL(fx + sob + r.W / 2, by + t + 8, idP('base'));
  if (bz) PL(fx + sob + r.W / 2, by + bz.a.y0 + bz.hF / 2 - 44, idP('bauF'));
  if (r.rp) PL(fx + sob + r.W / 2, hR / 2 - 4, idP('rodape'));
  if (o.tamp.usa && !((r.nCol || 1) > 1)) PL(fx + p.L / 2, by + r.H + r.tE + 6, idP('tamp'));
  (r.andares || []).forEach(a => { if (a.pratY === undefined) return; const cima = (r.colunas[a.col] || {}).andares || [], prox = cima[cima.indexOf(a) + 1]; if (prox && (prox.tipo === 'vao' || DES.abertas)) PL(fx + sob + t + a.x0 + a.w / 2, by + a.pratY + t + 8, idP('prat', a.w, r.Din)); });
  if (CC && CC.duas) T(fx - 60, -88, 'Cores: ' + MOVEL.corResumo(o), 8, 'start', { col: C.cota });
  lab.forEach(i => it.push(i));
  // parede encostada do lado (opção "Olhando o móvel de frente, tem parede encostada do lado?"): faixa cinza; as cotas desse lado vão para fora dela
  const ep = ((r.portas || []).length && o.frentes !== 'embutidas') || (r.bs && (r.bs.parE || r.bs.parD)) ? o.encParede : '', pE = ep === 'esq' || ep === 'ambos' ? 70 : 0, pD = ep === 'dir' || ep === 'ambos' ? 70 : 0;
  [[pE, fx - 62], [pD, fx + p.L + 2]].forEach(([on, x]) => { if (on) { it.push({ k: 'r', x, y: -10, w: 60, h: p.A + 20, f: C.casaF, s: C.casa }); T(x + 30, -28, 'parede', 9, 'middle', { col: C.casa, b: true }); } });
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
    if (!o.costas) { if (b.temRc) { R(xf - rc.e, 0, rc.e, rc.h, C.rodF, { s: C.rodC }); T(xf + 36, rc.h / 2 + 18, 'rodapé da casa', 7, 'start', { col: C.rodC, b: true }); T(xf + 36, rc.h / 2 - 18, `${n(rc.h / 10)} × ${n(rc.e / 10)} cm`, 7, 'start', { col: C.rodC, b: true }); } if (!(bz && bz.recB)) { it.push({ k: 'r', x: xf + 3, y: 0, w: 30, h: by + r.H + 40, f: C.casaF, s: C.casa }); T(xf + 36, by + r.H + 20, 'parede', 8, 'start', { col: C.casa, b: true }); } } }
  else if (!o.costas && !o.parede && o.rodCasa && o.rodCasa.h > 0 && o.rodCasa.e > 0) {   // rodapé do móvel, rodízio ou chão: a parede e o rodapé da casa atrás, em vermelho
    const rc = o.rodCasa, xf = D0 + r.Dcx + (r.emb ? 0 : r.tf), xw = r.rp && r.recorte ? xf : xf + (o.rodizio.usa && hR > rc.h ? 0 : rc.e);
    R(xw - rc.e, 0, rc.e, rc.h, C.rodF, { s: C.rodC }); T(xw + 36, rc.h / 2 + 18, 'rodapé da casa', 7, 'start', { col: C.rodC, b: true }); T(xw + 36, rc.h / 2 - 18, `${n(rc.h / 10)} × ${n(rc.e / 10)} cm`, 7, 'start', { col: C.rodC, b: true });
    if (!(bz && bz.recB)) { it.push({ k: 'r', x: xw + 3, y: 0, w: 30, h: by + r.H + 40, f: C.casaF, s: C.casa }); T(xw + 36, by + r.H + 20, 'parede', 8, 'start', { col: C.casa, b: true }); } }
  R(D0, by, r.Dcx, r.H, '#faf8f3');
  R(D0, by, r.Dcx, t);
  if (bz) {
    if (!DES.abertas) R(sx + sob, by + r.H - t, r.Dcx + bz.pega + (r.emb ? 0 : r.tf) - bz.recB, t, C.frente);
    R(D0, by + bz.a.y0, t, bz.hF, C.frente);
    const xf = D0 + r.Dcx + (r.emb ? 0 : r.tf), xb = xf - bz.recB;   // xf: face de trás do móvel; xb: borda de trás da tampa (5 mm para dentro se encosta na parede)
    it.push({ k: 'c', x: xb - 8, y: by + r.H - t - 12, r: 8, f: C.perfil });
    if (bz.recB) { it.push({ k: 'r', x: xf + 3, y: 0, w: 30, h: by + r.H + 60, f: C.casaF, s: C.casa }); T(xf + 36, by + r.H + 30, 'parede', 8, 'start', { col: C.casa, b: true }); }
    // pistão (ou compasso): da lateral, por dentro, até a tampa (aberta, ele estica)
    const ps = bz.pis, th = DES.abertas ? 1.45 : 0, ax = xf - r.tf - ps.sA, ay = by + ps.yA;
    const bx = xb - ps.sB * Math.cos(th) - t * Math.sin(th), byy = by + r.H + ps.sB * Math.sin(th) - t * Math.cos(th);
    it.push({ k: 'l', x1: ax, y1: ay, x2: bx, y2: byy, col: C.orange }); it.push({ k: 'c', x: ax, y: ay, r: 7, f: C.orange }); it.push({ k: 'c', x: bx, y: byy, r: 7, f: C.orange });
    T(ax - 10, ay - 22, bz.abre === 'pistao' ? 'pistão' : 'compasso', 8, 'end', { col: C.orange });
    if (DES.abertas) { R(xb - t, by + r.H, t, bz.Dt, '#ffffff', { s: C.cota }); T(xb - t - 14, by + r.H + bz.Dt / 2, 'tampa aberta', 8, 'end', { col: C.cota }); }
    else T(D0 + r.Dcx / 2, by + r.H - t - 45, 'tampa abre', 8, 'middle', { col: C.cota });
  } else R(D0, by + r.H - t, r.Dcx, t);
  if (r.emb) R(D0 + r.Dcx - r.tf, by + t, r.tf, r.Hi);
  else R(D0 + r.Dcx, by, r.tf, r.H);
  (r.colunas ? r.colunas[0].andares : r.andares).forEach(a => {
    if (a.pratY !== undefined) R(D0, by + a.pratY, r.Din, t);
    if (a.tipo === 'gavetas') {
      const g = r.gav.find(g => g.andar === a || g.andar.y0 === a.y0);
      g.gavs.filter(d => d.col === 0).forEach(d => {
        const fz = o.frentes === 'embutidas' ? D0 : D0 - d.eF;
        R(fz, by + d.fy, d.eF, d.fh, C.frente); if (d.perf) R(fz, by + d.fy + d.fh, d.eF, d.perf, C.perfil);
        const bz = D0 + d.recuo;
        const dl = d.cl || d.cor; R(bz, by + d.y0 + 6, dl, 6, C.mdf2); R(bz, by + d.y0 + 12, t, d.bh); R(bz + dl - t, by + d.y0 + 12, t, d.bh);
        it.push({ k: 'l', x1: bz, y1: by + d.y0 + d.g.cf.linha, x2: bz + d.cor, y2: by + d.y0 + d.g.cf.linha, col: C.cinza, dash: true });
      });
    }
    if (a.tipo === 'forno') { R(D0 + 10, by + a.y0, a.fP, a.fA, C.forno); }
    const pi = (r.pints || []).find(x => x.andar === a); if (pi) pi.ys.forEach(y => R(D0 + r.Din - pi.prof, by + y, pi.prof, t, C.mdf2));
    const cb = (r.cabs || []).find(x => x.andar === a); if (cb) it.push({ k: 'c', x: D0 + r.Din / 2, y: by + cb.y, r: 14, f: C.perfil });
    if (a.tipo === 'portas') (r.portas || []).filter(d => d.andar === a).slice(0, 1).forEach(d => { const fz = o.frentes === 'embutidas' ? D0 : D0 - d.eF; R(fz, by + d.y, d.eF, d.h, C.frente); if (d.perf && d.perfPos !== 'lado') R(fz, by + d.y + d.h, d.eF, d.perf, C.perfil); });
  });
  if (o.tamp.usa) { const tp = r.tampP || p.P; R(sx + p.P - tp, by + r.H, tp, r.tE, C.mdf2); }
  D(sx, p.A, sx + p.P, p.A, n(p.P), 40);
  T(sx + p.P / 2, -50, nC > 1 ? 'Corte da coluna 1 (frente à esquerda)' : 'Corte lateral (frente à esquerda)', 10, 'middle', { b: true });

  // ---------- TRÁS ----------
  const tx = sx + p.P + gap;
  if (o.rodizio.usa) [tx + sob + 60, tx + sob + r.W - 60].forEach(cx => { R(cx - 36, hR - 8, 72, 8, C.rod); it.push({ k: 'c', x: cx, y: o.rodizio.roda / 2, r: o.rodizio.roda / 2, f: C.rod }); });
  if (r.bs) R(tx + sob + r.bs.recR, 0, r.bs.Wb, r.bs.h, C.mdf2);   // vista de trás: o lado direito do móvel fica à esquerda
  R(tx + sob, by, r.W, r.H);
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
  if (r.bs) { const fb = figBase(r), bx = tx + p.L + gap + 40, dy = 110; fb.items.forEach(i => { if (i.k === 't' && i.y < -110) return; const j = Object.assign({}, i); if (j.x !== undefined) j.x += bx; if (j.x1 !== undefined) { j.x1 += bx; j.x2 += bx; } if (j.y !== undefined) j.y += dy; if (j.y1 !== undefined) { j.y1 += dy; j.y2 += dy; } it.push(j); }); T(bx + r.bs.Wb / 2, -50, 'Base solta vista de cima', 10, 'middle', { b: true }); wFim = bx + r.bs.Wb + 160; }
  return { w: wFim, h: p.A + 90 + (bz && DES.abertas ? bz.Dt : 0) + (CC && CC.duas ? 20 : 0), x0: (nC > 1 ? -150 : -90) - pE - (pE ? 25 : 0), y0: CC && CC.duas ? -100 : -80, items: it };
}

// ---------- figuras dos passos ----------
function figFaixas(r, lado) {
  // lado: 'esq' (lateral esquerda), 'dir' (lateral direita) ou o nº da divisória entre colunas (0, 1...)
  const t = r.t, it = [], esp = r.fix.esp, nb = MOVEL.nPar(r.Dcx, esp), np = MOVEL.nPar(r.Din, esp);
  const cols = r.colunas || [{ andares: r.andares }], nC = cols.length;
  const div = typeof lado === 'number', L = div ? r.Din : r.Dcx, Hh = div ? r.Hi : r.H - t, y0 = div ? t : 0;
  it.push({ k: 'r', x: 0, y: 0, w: L, h: Hh, f: C.mdf });
  if (!div) { it.push({ k: 'r', x: 0, y: 0, w: L, h: t, f: '#fde8e8' }); MOVEL.pos(L, nb).forEach(z => it.push({ k: 'c', x: z, y: t / 2, r: 9, f: C.red })); it.push({ k: 't', x: L + 20, y: 0, s: '0 a ' + t + ' (base)', sz: 8, a: 'start' }); }
  const rot = {};
  const marca = (lst, furo, txtLado) => lst.forEach(a => { if (a.pratY === undefined) return; const y = a.pratY - y0;
    if (!rot[y]) it.push({ k: 'r', x: 0, y, w: r.Din, h: t, f: furo ? '#fde8e8' : '#e3eefc' });
    if (furo) MOVEL.pos(r.Din, np).forEach(z => it.push({ k: 'c', x: z, y: y + t / 2, r: 9, f: C.red }));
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
  MOVEL.pos(W, MOVEL.nCad(W)).forEach(x => { q(x, 12); q(x, Hh - 12); });
  MOVEL.pos(Hh, MOVEL.nCad(Hh)).forEach(y => { q(12, y); q(W - 12, y); });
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
  const P = (x, y, s, a) => { if (s) T(x, y, s, 8, a || 'middle', { col: C.cota, b: true }); };
  it.push({ k: 'r', x: 0, y: 0, w: b.Wb, h: b.Db, f: '#faf8f3' });
  R(0, 0, b.Wb, t); R(0, b.Db - t, b.Wb, t); R(0, t, t, b.Ls); R(b.Wb - t, t, t, b.Ls);
  b.xTr.forEach(x => R(x - t / 2, t, t, b.Ls, C.mdf));
  [t / 2, b.Wb - t / 2].concat(b.xTr).forEach(x => [t / 2, b.Db - t / 2].forEach(y => it.push({ k: 'c', x, y, r: 6, f: C.red })));
  P(b.Wb / 2, -24, id('bsF')); P(b.Wb / 2, b.Db + 12, id('bsT'));
  P(-10, b.Db / 2 - 4, id('bsLE'), 'end'); P(b.Wb + 10, b.Db / 2 - 4, id('bsLD'), 'start');
  b.xTr.forEach(x => P(x + t / 2 + 6, b.Db - t - 26, id('bsTr'), 'start'));
  const marcas = [0].concat(b.xTr, [b.Wb]);   // todos os espaços, do primeiro ao último (centro das travessas)
  if (b.xTr.length) marcas.slice(1).forEach((x, i) => it.push({ k: 'd', x1: marcas[i], y1: 0, x2: x, y2: 0, txt: n(x - marcas[i]), off: -72 }));
  it.push({ k: 'd', x1: 0, y1: b.Db, x2: b.Wb, y2: b.Db, txt: n(b.Wb), off: 42 });
  it.push({ k: 'd', x1: b.Wb, y1: 0, x2: b.Wb, y2: b.Db, txt: n(b.Db), off: 70 });
  T(b.Wb / 2, -96, 'FRENTE', 8, 'middle', { b: true });
  T(b.Wb / 2, -128, `Base solta vista de cima (altura ${n(b.h)} mm): 4 peças em volta${b.nTr ? ' + ' + b.nTr + ' travessas (medidas até o centro delas)' : ''}. Ponto vermelho = 2 parafusos`, 9, 'middle', { b: true });
  return { w: b.Wb + 110, h: b.Db + 70, x0: -60, y0: -142, items: it };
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
  const g0 = r.gavs[0], oc = g0.g.cf.tipo === 'oculta', g = Object.assign({}, g0, { cor: g0.cl || g0.cor }), it = [], t = r.t, nn = MOVEL.nPar(g.bh, r.fix.esp);
  it.push({ k: 'r', x: 0, y: 0, w: g.cor, h: g.bh, f: C.mdf });
  MOVEL.pos(g.bh, nn).forEach(y => { it.push({ k: 'c', x: t / 2, y, r: 9, f: C.red }); it.push({ k: 'c', x: g.cor - t / 2, y, r: 9, f: C.red }); });
  if (oc) { it.push({ k: 'l', x1: 0, y1: g0.g.cf.rebaixo + t, x2: g.cor, y2: g0.g.cf.rebaixo + t, col: C.orange, dash: true }); it.push({ k: 't', x: g.cor / 2, y: g0.g.cf.rebaixo + t + 10, s: `fundo ${n(g0.g.cf.rebaixo)} mm acima da borda (a corrediça passa por baixo)`, sz: 8, col: C.orange }); }
  else { it.push({ k: 'l', x1: 0, y1: 28, x2: g.cor, y2: 28, col: C.orange, dash: true }); it.push({ k: 't', x: g.cor / 2, y: 36, s: 'linha da corrediça a 28 mm', sz: 8, col: C.orange }); }
  it.push({ k: 't', x: g.cor / 2, y: -45, s: 'Lateral da gaveta ' + g.cor + ' × ' + n(g.bh), sz: 9, b: true });
  const ex = g.cor + 90, w9 = g.bw - 2 * t;
  it.push({ k: 'r', x: ex, y: 0, w: w9, h: g.bh, f: C.mdf });
  [50, w9 - 50].forEach(x => [60, g.bh - 60].forEach(y => it.push({ k: 'c', x: ex + x, y, r: 9, f: C.red })));
  it.push({ k: 't', x: ex + w9 / 2, y: -45, s: 'Frente interna: 4 parafusos para a frente', sz: 9, b: true });
  return { w: ex + w9 + 20, h: g.bh + 20, x0: -10, y0: -70, items: it };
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
  const W = d.w, Hh = d.h, dir = d.lado === 'esq', ex = dir ? W - 22 : 22;   // vista pela face de dentro, a porta fica espelhada: dobradiça à esquerda aparece à direita
  it.push({ k: 'r', x: 0, y: 0, w: W, h: Hh, f: C.frente });
  d.dy.forEach(y => { it.push({ k: 'c', x: ex, y, r: 17.5, f: '#fff' }); it.push({ k: 'c', x: ex, y, r: 4, f: C.orange }); it.push({ k: 't', x: dir ? ex - 30 : ex + 30, y: y - 4, s: n(y), sz: 8, a: dir ? 'end' : 'start' }); });
  it.push({ k: 'd', x1: dir ? W - 22 : 0, y1: Hh + 10, x2: dir ? W : 22, y2: Hh + 10, txt: '22', off: 14 });
  it.push({ k: 't', x: W / 2, y: -40, s: `Porta vista por dentro: furos de 35 mm (${d.nd}), medidas de baixo`, sz: 9, b: true, a: 'middle' });
  return { w: W + 60, h: Hh + 60, x0: -60, y0: -60, items: it };
}
const DES = { abertas: false };
const FIGS = { baseSolta: figBase, lateral: figLateral, lateralDir: r => figFaixas(r, 'dir'), dcol: (r, k) => figFaixas(r, +k || 0), fundo: figFundo, cadeirinhas: figCad, tamp: figTamp, rodizios: figRod, gaveta: figGaveta, divisoria: figDiv, porta: figPorta };

function svg(fig, cls) {
  const W = fig.w - fig.x0, H = fig.h - fig.y0, Y = y => fig.h - y;
  const out = [`<svg class="${cls || ''}" viewBox="${fig.x0} 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img">`];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  fig.items.forEach(i => {
    if (i.k === 'r') out.push(`<rect x="${i.x}" y="${Y(i.y + i.h)}" width="${Math.max(i.w, 0.1)}" height="${Math.max(i.h, 0.1)}" fill="${i.f}" stroke="${i.s || C.linha}" stroke-width="${i.lw || 1.4}" vector-effect="non-scaling-stroke"/>`);
    else if (i.k === 'c') out.push(`<circle cx="${i.x}" cy="${Y(i.y)}" r="${i.r}" fill="${i.f}" stroke="${C.linha}" stroke-width="1" vector-effect="non-scaling-stroke"/>`);
    else if (i.k === 'q') out.push(`<rect x="${i.x - i.a / 2}" y="${Y(i.y) - i.a / 2}" width="${i.a}" height="${i.a}" fill="${i.f}"/>`);
    else if (i.k === 'l') out.push(`<line x1="${i.x1}" y1="${Y(i.y1)}" x2="${i.x2}" y2="${Y(i.y2)}" stroke="${i.col || C.linha}" stroke-width="1.2" ${i.dash ? 'stroke-dasharray="6 4"' : ''} vector-effect="non-scaling-stroke"/>`);
    else if (i.k === 't') out.push(`<text x="${i.x}" y="${Y(i.y)}" font-size="${i.sz * 3.2}" text-anchor="${i.a}" fill="${i.col || C.linha}" ${i.b ? 'font-weight="700"' : ''}>${esc(i.s)}</text>`);
    else if (i.k === 'd') {
      const hor = Math.abs(i.y1 - i.y2) < 0.01, o = i.off;
      if (hor) { const y = Y(i.y1 + o); out.push(`<line x1="${i.x1}" y1="${y}" x2="${i.x2}" y2="${y}" stroke="${C.cota}" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="${i.x1}" y1="${y - 8}" x2="${i.x1}" y2="${y + 8}" stroke="${C.cota}" vector-effect="non-scaling-stroke"/><line x1="${i.x2}" y1="${y - 8}" x2="${i.x2}" y2="${y + 8}" stroke="${C.cota}" vector-effect="non-scaling-stroke"/><text x="${(i.x1 + i.x2) / 2}" y="${y - 7}" font-size="26" text-anchor="middle" fill="${C.cota}">${esc(i.txt)}</text>`); }
      else { const x = i.x1 + o; out.push(`<line x1="${x}" y1="${Y(i.y1)}" x2="${x}" y2="${Y(i.y2)}" stroke="${C.cota}" stroke-width="1" vector-effect="non-scaling-stroke"/><line x1="${x - 8}" y1="${Y(i.y1)}" x2="${x + 8}" y2="${Y(i.y1)}" stroke="${C.cota}" vector-effect="non-scaling-stroke"/><line x1="${x - 8}" y1="${Y(i.y2)}" x2="${x + 8}" y2="${Y(i.y2)}" stroke="${C.cota}" vector-effect="non-scaling-stroke"/><text x="${x + (o < 0 ? -8 : 8)}" y="${Y((i.y1 + i.y2) / 2) + 9}" font-size="26" text-anchor="${o < 0 ? 'end' : 'start'}" fill="${C.cota}">${esc(i.txt)}</text>`); }
    }
  });
  out.push('</svg>');
  return out.join('');
}

// Desenha a figura no jsPDF dentro da caixa (x, y, largura máx., altura máx.) em mm de página.
function pdf(doc, fig, X, Yt, maxW, maxH) {
  const W = fig.w - fig.x0, H = fig.h - fig.y0, s = Math.min(maxW / W, maxH / H);
  const px = x => X + (x - fig.x0) * s, py = y => Yt + (fig.h - y) * s;
  const rgb = h => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  doc.setLineDashPattern([], 0);
  fig.items.forEach(i => {
    if (i.k === 'r') { doc.setFillColor(...rgb(i.f)); doc.setDrawColor(...rgb(i.s || C.linha)); doc.setLineWidth(0.25); doc.rect(px(i.x), py(i.y + i.h), Math.max(i.w * s, 0.05), Math.max(i.h * s, 0.05), 'FD'); }
    else if (i.k === 'c') { doc.setFillColor(...rgb(i.f)); doc.setDrawColor(...rgb(C.linha)); doc.setLineWidth(0.15); doc.circle(px(i.x), py(i.y), Math.max(i.r * s, 0.9), 'FD'); }
    else if (i.k === 'q') { doc.setFillColor(...rgb(i.f)); const a = Math.max(i.a * s, 1.6); doc.rect(px(i.x) - a / 2, py(i.y) - a / 2, a, a, 'F'); }
    else if (i.k === 'l') { doc.setDrawColor(...rgb(i.col || C.linha)); doc.setLineWidth(0.25); if (i.dash) doc.setLineDashPattern([1.5, 1], 0); doc.line(px(i.x1), py(i.y1), px(i.x2), py(i.y2)); doc.setLineDashPattern([], 0); }
    else if (i.k === 't') { doc.setFont('helvetica', i.b ? 'bold' : 'normal'); doc.setFontSize((i.szp || i.sz) * 0.85); doc.setTextColor(...rgb(i.col || C.linha)); doc.text(String(i.s), px(i.x), py(i.y), { align: i.a === 'middle' ? 'center' : i.a === 'end' ? 'right' : 'left' }); }
    else if (i.k === 'd') {
      doc.setDrawColor(...rgb(C.cota)); doc.setTextColor(...rgb(C.cota)); doc.setLineWidth(0.2); doc.setFont('helvetica', 'normal'); doc.setFontSize(7);
      const hor = Math.abs(i.y1 - i.y2) < 0.01;
      if (hor) { const y = py(i.y1 + i.off); doc.line(px(i.x1), y, px(i.x2), y); doc.line(px(i.x1), y - 1, px(i.x1), y + 1); doc.line(px(i.x2), y - 1, px(i.x2), y + 1); doc.text(i.txt, (px(i.x1) + px(i.x2)) / 2, y - 0.8, { align: 'center' }); }
      else { const x = px(i.x1 + i.off); doc.line(x, py(i.y1), x, py(i.y2)); doc.line(x - 1, py(i.y1), x + 1, py(i.y1)); doc.line(x - 1, py(i.y2), x + 1, py(i.y2)); doc.text(i.txt, x + (i.off < 0 ? -1 : 1), (py(i.y1) + py(i.y2)) / 2 + 1, { align: i.off < 0 ? 'right' : 'left' }); }
    }
  });
  doc.setTextColor(0, 0, 0);
  return H * s;
}

root.DESENHO = { vistas, FIGS, svg, pdf, C, DES };
})(this);
