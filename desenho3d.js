// Visualização 3D do móvel (three.js, carregado só quando a pessoa abre o 3D).
// As peças saem das mesmas contas do desenho 2D: medidas em mm, x da esquerda, y do chão, z de trás para a frente.
(function (root) {
  const CORES = { Branco: 0xf2f1ec, Preto: 0x2a2a2c, Cinza: 0x8d9096, Fendi: 0xb5a294, 'Cor lisa': 0x5f7f9c, Amadeirado: 0xb98552 };
  const laco = {}; let zoom = false, THREE = null, tamMov = null, cena, cam, rend, grupo, alvo, desl, esf = { th: -0.6, ph: 1.15, r: 3000 }, el = null, rodando = true, ultimo = null, aberto = false;

  function carregar() {
    if (root.THREE) { THREE = root.THREE; return Promise.resolve(); }
    return new Promise((ok, erro) => { const s = document.createElement('script'); s.src = 'lib/three.min.js'; s.onload = () => { THREE = root.THREE; ok(); }; s.onerror = erro; document.head.appendChild(s); });
  }

  // ---------- peças de um módulo (caixas) ----------
  function caixas(r, ox, oy, abertas) {
    const p = r.p, o = p.opt, t = r.t, hR = r.hRod, sob = r.sob || 0, out = [];
    const emb = r.emb, tf = r.tf || 6, Dcx = r.Dcx, Din = r.Din || Dcx - (emb ? tf : 0), eP = r.eP || t;
    const CC = MOVEL.coresDe(o), cor = CORES[CC.caixa.tipo] || CORES.Branco, corF = CORES[CC.frente.tipo] || cor, corG = CORES[CC.gaveta.tipo] || cor, corIn = CORES[CC.dentro.tipo] || cor;
    const B = (x, y, z, w, h, d, c, extra) => { if (w > 0.5 && h > 0.5 && d > 0.5) out.push(Object.assign({ x: ox + x, y: oy + y, z, w, h, d, c: c === undefined ? cor : c }, extra || {})); };
    const X = v => sob + t + v, by = hR, fg = r.forro ? r.forro.fg : 0, rec = r.forro ? r.forro.rec : 0;   // rec: filete da frente, tudo de dentro para 1 cm antes
    // rodízios ou rodapé
    if (o.rodizio && o.rodizio.usa) [[sob + 60, 60], [sob + r.W - 60, 60], [sob + 60, Dcx - 60], [sob + r.W - 60, Dcx - 60]].forEach(([cx, cz]) => { B(cx - 35, hR - 8, cz - 35, 70, 8, 70, 0x555555); out.push({ roda: true, x: ox + cx, y: oy + (o.rodizio.roda || 50) / 2, z: cz, r: (o.rodizio.roda || 50) / 2 }); });
    // cod: a peça da lista que a caixa 3D mostra; o teste confere que a cor do 3D é a cor da peça (Klaus 19/12)
    const L = { cod: 'lat' };
    const tt = r.td ? 0 : t;   // caixa fechada por dentro: a lateral vai até em cima
    if (r.rp) { B(sob, 0, 0, t, r.H - tt + hR, Dcx, undefined, L); B(sob + r.W - t, 0, 0, t, r.H - tt + hR, Dcx, undefined, L); B(X(0), 0, Dcx - (o.rodape && o.rodape.recuo != null ? +o.rodape.recuo : 30) - t, r.Wi, hR, t, CC.rod ? corF : cor, { cod: 'rodape' }); B(X(0), 0, r.recorte ? r.recorte.e : 0, r.Wi, hR, t, o.costas ? cor : corIn, { cod: 'rodapeT' }); }
    else { const lb = r.lb || 0; B(sob, by + lb, 0, t, r.H - tt - lb, Dcx, undefined, L); B(sob + r.W - t, by + lb, 0, t, r.H - tt - lb, Dcx, undefined, L); }
    if (r.bs) { const b = r.bs, cb = CC.rod ? corF : cor, x0 = sob + b.recL, z0 = (emb ? 0 : -tf) + b.recT;   // base solta: quadro recuado embaixo da caixa (frente, trás, lados e travessas)
      B(x0, 0, z0, b.Wb, b.h, t, cb, { cod: 'bsT' }); B(x0, 0, z0 + b.Db - t, b.Wb, b.h, t, cb, { cod: 'bsF' }); B(x0, 0, z0 + t, t, b.h, b.Ls, cb, { cod: 'bsLE' }); B(x0 + b.Wb - t, 0, z0 + t, t, b.h, b.Ls, cb, { cod: 'bsLD' });
      b.xTr.forEach(x => B(x0 + x - t / 2, 0, z0 + t, t, b.h, b.Ls, corIn, { cod: 'bsTr' })); }
    // tampo, base, fundo
    const bz = r.bau;
    if (bz) {   // baú: a tampa gira na dobradiça de trás (pivô no canto de cima, atrás) e a frente fixa fecha o andar de cima
      const zt = (emb ? 0 : -tf) + (bz.recB || 0); out.push({ cod: 'bauT', x: ox + sob, y: oy + by + r.H - t, z: zt, w: r.W, h: t, d: bz.Dt, c: cor, frente: true, tampa: { ang: abertas ? 1.45 : 0 } });
      // pistões (ou compassos): um em cada lateral, por dentro; a ponta de cima anda junto com a tampa
      const ps = bz.pis; if (ps) [sob + t + 12, sob + r.W - t - 12].forEach(px => out.push({ pistao: { A: [ox + px, oy + by + ps.yA, tf + ps.sA], piv: [oy + by + r.H, zt], B: [ox + px, -t, ps.sB], ang: abertas ? 1.45 : 0, r: bz.abre === 'pistao' ? 9 : 6 }, x: ox + px, y: oy + by + ps.yA, z: tf + ps.sA, w: 0, h: 0, d: 0 }));
      B(X(0), by + bz.a.y0, Dcx - t, r.Wi, bz.hF, t, undefined, { cod: 'bauF' });
    }
    else if (o.travessas) { B(sob, by + r.H - t, 0, r.W, t, 100, undefined, { cod: 'tampo' }); B(sob, by + r.H - t, Dcx - 100, r.W, t, 100, undefined, { cod: 'tampo' }); }
    else B(r.td ? X(0) : sob, by + r.H - t, 0, r.td ? r.Wi : r.W, t, Dcx, undefined, { cod: 'tampo' });
    B(r.lb ? sob : X(0), by, 0, r.lb ? r.W : r.Wi, t, Dcx, undefined, { cod: 'base' });
    // fundo, com o recorte da grelha e o furo do plugue atrás do forno (mesmas medidas do desenho 2D)
    const furos = [], f = r.forno;
    if (f && o.grelha) {
      const gL = o.grelha.L, gA = o.grelha.A;
      furos.push({ ret: true, x: f.x0 + (f.w - gL) / 2, y: f.y1 - 40 - gA - t, w: gL, h: gA });
      furos.push({ x: f.x0 + f.w - 100, y: f.y0 - t + 80, r: 40 });
    }
    // fundo: cor de dentro ("Por dentro: igual à caixa" = cor da caixa). Antes era um bege fixo (erro visto pelo Klaus em 19/12)
    if (emb) B(X(0), by + t, 0, r.Wi, r.Hi, tf, r.forro ? cor : corIn, { furos, fx: 0, fy: 0, cod: 'fundo' }); else B(sob, by, -tf, r.W, r.H, tf, r.forro ? cor : corIn, { furos, fx: t, fy: t, cod: 'fundo' });
    furos.filter(q => q.ret).forEach(q => {   // grelha de alumínio no recorte: moldura + aletas
      const gx = X(q.x), gy = by + t + q.y, gz = (emb ? 0 : -tf) - 4, al = 0xb9c0c8;
      B(gx - 8, gy - 8, gz, q.w + 16, 8, 4, al); B(gx - 8, gy + q.h, gz, q.w + 16, 8, 4, al); B(gx - 8, gy, gz, 8, q.h, 4, al); B(gx + q.w, gy, gz, 8, q.h, 4, al);
      for (let y = 12; y < q.h - 4; y += 14) B(gx, gy + y, gz + 1, q.w, 3, 3, al);
    });
    // forro interno: laterais inteiras, base e tampo entre elas, recuado na frente
    if (r.forro) { const q = r.forro, zf0 = Dcx - Din - rec, L2 = { cod: 'foLat' }, H2 = { cod: 'foHor' };
      B(X(0.5), by + t + 0.5, emb ? tf : 0, q.funL, q.funA, q.ff, corIn, { cod: 'foFun' });
      B(X(0), by + t + 0.5, zf0, q.e, q.altL, q.prof, corIn, L2); B(X(r.Wi - q.e), by + t + 0.5, zf0, q.e, q.altL, q.prof, corIn, L2);
      B(X(q.e + 0.5), by + t, zf0, q.comp, q.e, q.prof, corIn, H2); B(X(q.e + 0.5), by + r.H - t - q.e, zf0, q.comp, q.e, q.prof, corIn, H2); }
    (r.nichos || []).forEach(q => q.divX.forEach(cx => { const x = X(q.x0 + cx - t / 2), y = by + q.andar.y0; B(x, y + fg / 2, Dcx - Din - rec, t, q.andar.hh - fg, Din, corIn, { cod: 'div' }); if (q.fora) B(x, y, Dcx - rec, t, q.andar.hh, 1, cor); }));
    const z0 = Dcx - Din - rec;   // divisórias e prateleiras ficam na frente do fundo embutido
    (r.divCol || []).forEach(cx => B(X(cx - t / 2), by + t, z0, t, r.Hi, Din, corIn, { cod: 'dcol' }));
    (r.andares || []).forEach(a => {
      if (a.pratY !== undefined) B(X(a.x0 + fg / 2), by + a.pratY, z0, a.w - fg, t, Din, corIn, { cod: 'prat' });
      if (a.tipo === 'forno') { const fl = a.fL, fa = a.fA, fp = a.fP || 450; const x0 = X(a.x0 + (a.w - fl) / 2); B(x0, by + a.y0, Dcx - fp - 5, fl, fa, fp, 0x2f3440); B(x0 + 30, by + a.y0 + 40, Dcx - 4, fl * 0.62, fa - 90, 3, 0x111418); }
      const pi = (r.pints || []).find(k => k.andar === a); if (pi) pi.ys.forEach(y => B(X(a.x0 + (a.w - pi.larg) / 2), by + y, Dcx - rec - (pi.prof || Din) - (a.tipo === 'portas' && o.frentes === 'embutidas' ? eP + 3 : 0) - (pi.recCav || 0), pi.larg, t, pi.prof || Din, corIn, { cod: 'pint' }));
      const cb = (r.cabs || []).find(k => k.andar === a); if (cb) out.push({ tubo: true, x: ox + X(a.x0) + 5, y: oy + by + cb.y, z: z0 + Din / 2, w: a.w - 10 });
    });
    // gavetas: a caixa é uma peça pronta (2 laterais, frente, traseira e fundo) e a frente que aparece vai por fora dela, aplicada por último (Klaus 22/12)
    const zf = o.frentes === 'embutidas' ? Dcx - eP : Dcx;
    // caixote das gavetas de dentro (gaveteiro interno): caixa própria, afastada das laterais por espelhos para a gaveta não bater na dobradiça
    (r.gis || []).forEach(x => { if (!abertas && !x.andar.vidro) return;
      // fio: sobra atrás para os fios do LED; o espelho de trás fica 25 mm mais à frente, para o furo dos fios na lateral cair atrás dele
      const zF = Dcx - x.recP, zT = zF - x.dg, y = by + x.y0, w = x.wg - 2 * t, P = (cod, a, b, c, l, h, d) => B(X(a), b, c, l, h, d, corIn, { cod });
      [x.x0, x.x0 + x.wg - t].forEach(v => P('gil', v, y, zT, t, x.hg, x.dg));
      [y, y + x.hg - t].forEach(v => { if (x.andar.gtira) { P('gtf', x.x0 + t, v, zF - 100, w, t, 100); P('gtt', x.x0 + t, v, zT, w, t, 100); } else P('git', x.x0 + t, v, zT, w, t, x.dg); });
      [x.andar.x0, x.x0 + x.wg].forEach(v => { P('gef', v, y, Dcx - x.zEsp - t, x.rl, x.hg, t); P('get', v, y, zT + (x.fio ? 25 : 0), x.rl, x.hg, t); });
      if (x.prat) P('gpr', x.andar.x0 + 1, by + x.prat.y, zT, x.prat.larg, t, x.prat.prof); });
    (r.gav || []).forEach(g => {
      (g.divX || []).forEach(cx => B(X(g.x0 + cx - t / 2), by + g.andar.y0, z0, t, g.andar.hh, Din, corIn, { cod: 'div' }));
      const interno = g.andar && g.andar.interno, zc = !interno && r.cava && !(g.gavs[0] || {}).semRec ? 2 * t : 0;   // cava reta: o calço e a frente larga da caixa ficam entre a frente e a caixa
      g.gavs.forEach(d => {
        const sai = abertas ? Math.min(d.cor || 400, 450) * 0.6 : 0;
        if (interno && !abertas && !g.andar.pai.vidro) return;
        const fz = interno ? Dcx - d.recuo : zf;   // fz: onde a caixa (ou o calço) encontra a frente aplicada
        if (d.cavL) [d.cavL.h, d.cavL.v].forEach(q => B(X(q.x), by + q.y, zf - (q.cod === 'cavV' ? t : 0) - q.d, q.w, q.h, q.d, corG, { cod: q.cod }));   // cava em L: fixa no móvel, não corre com a gaveta
        const ini = out.length, vis = !!interno && !!g.andar.pai.vidro, mv = { gav: sai, interno: !!interno, vis };   // tudo o que corre com a gaveta (para o movimento de abrir)
        if (!d.sem) B(X(d.fx), by + d.fy, fz + sai, d.fw, d.fh, interno ? t : eP, interno ? corIn : corG, { frente: true, cod: interno ? 'gfi' : 'frente' });
        if (d.perf && !d.sem) B(X(d.fx), by + d.fy + d.fh, fz + sai, d.fw, d.perf, eP, 0x9aa3ad);
        if (abertas && d.bw) { const bh = d.bh || d.fh - 60, dc = d.cl || d.cor || 400, bx = X(d.fx + (d.fw - d.bw) / 2), bz = fz - zc - dc + sai, yb = by + (d.yb !== undefined ? d.yb : d.y0 + 15);
          B(bx, yb, bz, t, bh, dc, corIn, { cod: 'glat' }); B(bx + d.bw - t, yb, bz, t, bh, dc, corIn, { cod: 'glat' }); 
          // com a cava reta, a frente larga (cavT) é a frente da caixa; nas outras há uma frente igual à traseira. Quando o fundo fica entre as laterais (e sempre na oculta) as duas se apoiam nele
          const oc = o.corredica && o.corredica.tipo === 'oculta', reb = oc ? d.g.cf.rebaixo : 0, fg = d.fg, yF = fg.sobe;
          (d.cavT ? [bz] : [bz, bz + dc - t]).forEach(z => B(bx + t, yb + yF, z, d.bw - 2 * t, bh - yF, t, corIn, { cod: 'gfr' })); if (d.cavT) B(X(d.cavT.x), by + d.cavT.y, fz - 2 * t + sai, d.cavT.w, d.cavT.h, t, corG, { cod: 'cavT' }); B(bx + (d.bw - fg.C) / 2, yb + fg.y, bz + fg.z0, fg.C, fg.er, fg.L, corIn, { cod: 'gfun' });
          // corrediças: a parte fixa presa na lateral e a parte que corre junto com a gaveta
          const fo = (bx - X(d.x0)), yc = by + d.y0 + 40, z0c = fz - zc - dc;
          (d.cavS || []).forEach(q => B(X(q.x), by + q.y, fz - t + sai, q.w, q.h, t, corG, { cod: 'cavG' }));
          const lados = d.corr === 'esq' ? [0] : d.corr === 'dir' ? [1] : d.corr === '' ? [] : [0, 1];   // porta-temperos em diagonal: só um lado por cesto
          if (oc) [bx + t, bx + d.bw - t - 12].filter((v, k) => lados.includes(k)).forEach(cx => { B(cx, yb + reb - 14, z0c, 12, 14, dc, 0x6f7780); B(cx + 2, yb + reb - 10, bz, 8, 10, dc, 0xb8c0c8); });
          else [[X(d.x0), 1], [bx + d.bw, 1]].filter((v, k) => lados.includes(k)).forEach(([cx]) => { const w = Math.max(fo, 6); B(cx, yc - 22.5, z0c, w * 0.5, 45, dc, 0x6f7780); B(cx + w * 0.5, yc - 17.5, bz, w * 0.5, 35, dc, 0xb8c0c8); });
        }
        for (let k = ini; k < out.length; k++) if (out[k].c !== 0x6f7780) Object.assign(out[k], mv); else if (interno) Object.assign(out[k], { interno: true, vis });
        // vista explodida: a caixa anda inteira (mesmo centro para todas as peças dela) e a frente se solta para a frente; o calço da cava fica no meio do caminho
        if (abertas && d.bw) { const dc = d.cl || d.cor || 400, cc = [ox + X(d.fx + d.fw / 2), oy + by + d.y0 + d.hr / 2, fz - zc - dc / 2 + sai], sol = 0.4 * dc + 60;
          for (let k = ini; k < out.length; k++) { const q = out[k]; if (q.c === 0x6f7780) continue; const fr = q.frente || q.c === 0x9aa3ad;
            q.bloco = { c: fr && d.unica ? [cc[0], q.y + q.h / 2, cc[2]] : cc, sol: fr ? sol : q.cod === 'cavG' ? sol / 2 : 0 }; } }
      });
    });
    // portas (abertas giram na dobradiça)
    // fita de LED acesa (não é peça de MDF: sem cod, não entra na lista de corte)
    ((r.led || {}).luz || []).forEach(q => { const deitada = q.w > q.h, topo = by + q.y, chao = Math.max(by, ...out.filter(b => b.cod && !b.frente && b.w > 60 && b.d > 60 && b.y + b.h < oy + topo - 20 && b.x < ox + X(q.x) + q.w - 20 && b.x + b.w > ox + X(q.x) + 20).map(b => b.y + b.h - oy));
      B(X(q.x), topo, q.z, q.w, q.h, q.d, 0xffd27a, { luz: true, brilho: { z: (r.emb ? r.tf : 0) + 1.5, h: deitada ? Math.min(520, topo - chao) : 0 } }); });
    (r.portas || []).forEach(d => {
      if (d.vidro) { out.push({ cod: 'vidro', x: ox + X(d.x), y: oy + by + d.y, z: zf, w: d.w, h: d.h, d: eP, c: 0x6b5a44, frente: true, porta: { lado: d.lado, ang: abertas ? 1.75 : 0, vidro: true } }); return; }
      if (d.cav) { out.push(portaCava(d, ox + X(0), oy + by, zf, eP, corF, t, abertas)); return; }
      const x = X(d.x), y = by + d.y, h = d.h + (d.perf || 0);
      out.push({ cod: 'porta', x: ox + x, y: oy + y, z: zf, w: d.w, h: d.h, d: eP, c: corF, frente: true, porta: { lado: d.lado, ang: abertas ? 1.75 : 0, perf: d.perf, perfLado: d.perfPos === 'lado', wc: d.wc } });
    });
    // rodapé da casa em vermelho (Klaus 19/12: o que é do imóvel é ponto de atenção), atrás e no lado da parede
    const rc = o.rodCasa || {}; if (rc.h > 0 && rc.e > 0 && !o.costas && !o.parede && !o._abaixo) { const zw = (emb ? 0 : -tf) - (r.bs || (r.rp && r.recorte) || (o.rodizio && o.rodizio.usa && hR > rc.h) ? 0 : rc.e), zF = Dcx + 250, cR = 0xd0021b, eP0 = o.encParede || '';
      out.push({ casa: true, x: ox - 250, y: oy, z: zw, w: p.L + 500, h: rc.h, d: rc.e, c: cR });
      if (eP0 === 'esq' || eP0 === 'ambos') out.push({ casa: true, x: ox, y: oy, z: zw + rc.e, w: rc.e, h: rc.h, d: zF - zw - rc.e, c: cR });
      if (eP0 === 'dir' || eP0 === 'ambos') out.push({ casa: true, x: ox + p.L - rc.e, y: oy, z: zw + rc.e, w: rc.e, h: rc.h, d: zF - zw - rc.e, c: cR }); }
    if (o.tamp && o.tamp.usa) B(0, by + r.H, emb ? 0 : -tf, p.L, r.tE, r.tampP, CC.tamp ? corF : cor, { cod: 'tamp' });
    return out;
  }

  // porta com puxador cava reto: a chapa mais as duas tiras presas atrás dela, que giram juntas
  function portaCava(d, x0, y0, z, eP, c, t, abertas) {
    const w = d.cavPos === 'lado' ? d.wc : d.w, x = d.x + (d.cavPos === 'lado' && d.lado === 'dir' ? d.w - d.wc : 0);
    return { cod: 'porta', x: x0 + x, y: y0 + d.y, z, w, h: d.h, d: eP, c, frente: true, porta: { lado: d.lado, ang: abertas ? 1.75 : 0, tiras: (d.cavS || []).map(q => ({ cod: q.cod, x: x0 + q.x, y: y0 + q.y, z: z - (q.k + 1) * t, w: q.w, h: q.h, d: t, c })) } };
  }

  // portas de costas uma para a outra (Klaus 27/12): abertas juntas elas param antes de se cruzar, no ângulo que a trava calculou
  function todas(R, abertas) {
    const l = montaTudo(R, abertas); if (!abertas || !root.SEGURANCA) return l;
    const fr = l.filter(b => b.porta), pares = root.SEGURANCA.aberturas(R).costas; pares.forEach(q => [q.a, q.b].forEach(d => { const b = fr.find(k => k.x === d.x && k.y === d.y && k.z === d.z); if (b) b.porta.ang = Math.min(b.porta.ang, q.ang * Math.PI / 180); })); return l;
  }
  function montaTudo(R, abertas) {
    if (!R.mods) return caixas(R, 0, 0, abertas);
    const out = [];
    if (R.pos) {   // estante da sala: cada caixa no lugar dela. Fundo por trás (6 mm) encosta na parede igual ao embutido, então as frentes ficam todas no mesmo plano
      R.pos.forEach(e => out.push(...caixas(e.r, e.x, e.y, abertas).filter(b => !b.casa).map(b => { const dz = e.r.emb ? 0 : e.r.tf; if (!dz) return b; const q = Object.assign({}, b, { z: b.z + dz }); if (q.bloco) q.bloco = Object.assign({}, q.bloco, { c: [q.bloco.c[0], q.bloco.c[1], q.bloco.c[2] + dz] }); if (q.porta && q.porta.tiras) q.porta = Object.assign({}, q.porta, { tiras: q.porta.tiras.map(t => Object.assign({}, t, { z: t.z + dz })) }); return q; })));
      // a TV e o rodapé da casa: só para ver o tamanho, não são peças
      const pn = R.pos.find(e => e.r.mod.grupo === 'tv' && e.r.mod.parte === 'meio'), es = R.p.estante, rc = R.p.opt.rodCasa && R.p.opt.rodCasa.h > 0 ? R.p.opt.rodCasa : (R.pos.map(e => e.r.p.opt.rodCasa).find(q => q && q.h > 0) || { h: 0, e: 0 });
      if (pn) { const lg = Math.round(Math.min(pn.r.Wi - 100, (pn.r.Hi - 70) * 16 / 9)), al = Math.round(lg * 9 / 16); out.push({ casa: true, tv: true, x: pn.x + (pn.r.W - lg) / 2, y: pn.y + (pn.r.H - al) / 2, z: pn.r.tf + 40, w: lg, h: al, d: 45, c: 0x17181b }); }
      if (rc.h > 0 && rc.e > 0) out.push({ casa: true, x: -250, y: 0, z: 0, w: es.larg + 500, h: rc.h, d: rc.e, c: 0xef6c00 });
      return out;
    }
    if (R.layout || (R.p.parede && R.p.parede.L) || (R.p.pilha && R.p.pilha.pe)) {
      const n = R.nPil || R.mods[0].mod.qtd, L = R.mods[0].p.L;
      const lay = R.layout || [].concat(...Array.from({ length: n }, (_, c) => R.mods.map((r, k) => ({ torre: c, nivel: k, r }))));
      const alt = {}; lay.forEach(e => { if (e.torre === 0) alt[e.nivel] = e.r.p.A; });
      const yDe = nv => Object.keys(alt).filter(k => +k < nv).reduce((s, k) => s + alt[k], 0);
      lay.forEach(e => out.push(...caixas(e.r, e.torre * L, yDe(e.nivel), abertas)));
      (R.altas || []).forEach(d => { for (let c = 0; c < n; c++) if (d.cav) { const C3 = MOVEL.coresDe(R.p.opt), g0 = R.mods[0]; out.push(portaCava(d, c * L + g0.sob + g0.t, g0.hRod, g0.Dcx, g0.eP || 18, CORES[C3.frente.tipo] || 0xffffff, g0.t, abertas)); } else out.push({ x: c * L + R.mods[0].sob + R.mods[0].t + d.x, y: R.mods[0].hRod + d.y, z: R.mods[0].Dcx, w: d.w, h: d.h, d: R.mods[0].eP || 18, c: (C3 => C3.duas ? (CORES[C3.frente.tipo] || 0xffffff) : (CORES[C3.caixa.tipo] || 0xffffff))(MOVEL.coresDe(R.p.opt)), frente: true, porta: { lado: d.lado, ang: abertas ? 1.75 : 0 } }); });
      return out;
    }
    // caixas soltas com altura marcada na parede (escrivaninha + nicho): cada uma na sua altura, uma acima da outra
    const mz = R.p.kit && R.mods.find(m => m.mesaFix);
    if (mz && R.mods.every(m => m.mesaFix || m.p.opt.baixoEm)) { R.mods.forEach(rk => out.push(...caixas(rk, 0, (rk.mesaFix ? rk.mesaFix.baixo : rk.p.opt.baixoEm) - mz.mesaFix.baixo, abertas))); return out; }
    let off = 0; R.mods.forEach(rk => { for (let q = 0; q < (rk.mod.qtd || 1); q++) { out.push(...caixas(rk, off, 0, abertas)); off += rk.p.L; } });
    return out;
  }

  // ---------- cena ----------
  // movimento (Klaus 17/12, ideia do MarcenaPro): portas giram e gavetas correm aos poucos; vista explodida afasta as peças do centro
  let mov = [], estA = 0, alvoA = 0, estE = 0, alvoE = 0, tPrev = 0, subE = 0;   // subE: quanto o móvel explodido sobe, para a parte de baixo não entrar no piso (Klaus 19/12)
  function pose() {
    mov.forEach(q => {
      if (q.pistao) {   // ponta de cima: gira com a tampa (mesmo ângulo), em volta da dobradiça
        const P = q.pistao, a = -P.ang * estA, [bx, by0, bz0] = P.B, y = P.piv[0] + by0 * Math.cos(a) - bz0 * Math.sin(a), z = P.piv[1] + by0 * Math.sin(a) + bz0 * Math.cos(a);
        const A = new THREE.Vector3(...P.A), Bv = new THREE.Vector3(bx, y, z), d = Bv.clone().sub(A), L = d.length();
        q.o.position.copy(A).add(Bv).multiplyScalar(0.5); q.o.scale.set(1, Math.max(1, L), 1); q.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); q.o.visible = estE < 0.05; return;
      }
      const ex = (estE > 0 && alvo) ? (q.bloco ? new THREE.Vector3(...q.bloco.c) : q.c.clone()).sub(alvo).multiplyScalar(0.55 * estE).add(new THREE.Vector3(0, subE * estE, q.bloco ? q.bloco.sol * estE : 0)) : null;
      q.o.position.copy(q.base); if (ex) q.o.position.add(ex);
      if (q.gav) q.o.position.z -= q.gav * (1 - estA * (1 - estE));   // explodida: a gaveta já sai do móvel, não precisa correr de novo
      if (q.interno) q.o.visible = raioX || estA > 0.03;
      if (q.ang) q.o.rotation.y = q.ang * estA;
      if (q.angX) q.o.rotation.x = q.angX * estA;
    });
  }
  function passoAnim(t) {
    const dt = Math.min(0.1, tPrev ? (t - tPrev) / 1000 : 0.016); tPrev = t;
    const anda = (v, a) => v === a ? v : (a > v ? Math.min(a, v + dt * 1.6) : Math.max(a, v - dt * 1.6));
    const a0 = estA, e0 = estE; estA = anda(estA, alvoA); estE = anda(estE, alvoE);
    if (a0 !== estA || e0 !== estE) pose();
  }
  // raio-X (Klaus 22/12): as chapas de fora viram vidro e as de dentro ficam cheias, com uma cor para cada tipo de peça
  let raioX = false;
  const RX = { gaveta: 0xffb347, prat: 0x5fd38d, trilho: 0xff5a5f }, RX_FORA = /^(lat|tampo|base|fundo|tamp|frente|porta|vidro|bau[TF]|rodapeT?|bs.*|tira|foLat|foHor|foFun|cav[GCFHV])$/;
  const tomRaioX = b => b.frente || b.porta || RX_FORA.test(b.cod || '') ? 'fora' : /^(gl|gf|cavT)/.test(b.cod || '') ? RX.gaveta : b.cod ? RX.prat : b.c === 0x6f7780 || b.c === 0xb8c0c8 ? RX.trilho : null;
  function montar(R, abertas) {
    cena.background.set(raioX ? 0x0f1b2d : 0xf7f8fa);
    if (grupo) { cena.remove(grupo); grupo.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); }
    grupo = new THREE.Group(); mov = [];
    const todasL = todas(R, true), lista = todasL.filter(b => !b.casa), casa = todasL.filter(b => b.casa), mats = {};
    const reg = (o, b, extra) => mov.push(Object.assign({ o, base: o.position.clone(), c: new THREE.Vector3(b.x + (b.w || 0) / 2, b.y + (b.h || 0) / 2, b.z + (b.d || 0) / 2), hy: (b.h || 0) / 2, gav: b.gav || 0, bloco: b.bloco, interno: !!b.interno && !b.vis }, extra || {}));
    const mat = (c, b) => { if (b && b.luz) return mats.luz || (mats.luz = new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
      const x = raioX && b ? tomRaioX(b) : null;
      if (x === 'fora') return mats.fora || (mats.fora = new THREE.MeshStandardMaterial({ color: 0x8fc1ff, roughness: 0.4, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
      const k = x || c; return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color: k, roughness: 0.75, metalness: k === 0x9aa3ad ? 0.6 : 0 })); };
    const linha = new THREE.LineBasicMaterial({ color: raioX ? 0x0b1524 : 0x3a3630, transparent: true, opacity: 0.55 }), linhaX = new THREE.LineBasicMaterial({ color: 0xa9d1ff, transparent: true, opacity: 0.75 }), risco = b => raioX && tomRaioX(b) === 'fora' ? linhaX : linha;
    const caixa = b => { const g = new THREE.BoxGeometry(b.w, b.h, b.d), m = new THREE.Mesh(g, mat(b.c, b)); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), risco(b))); return m; };
    lista.forEach(b => {
      if (b.luz && b.brilho && b.brilho.h > 40 && !raioX) {   // a luz lavando o fundo do nicho: só efeito, some na vista explodida
        const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const g2 = cv.getContext('2d'), gr = g2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,226,160,.8)'); gr.addColorStop(0.35, 'rgba(255,214,140,.32)'); gr.addColorStop(1, 'rgba(255,205,130,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 4, 64);
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(b.w, b.brilho.h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); pl.position.set(b.x + b.w / 2, b.y - b.brilho.h / 2, b.brilho.z); grupo.add(pl); reg(pl, Object.assign({}, b, { z: b.brilho.z, d: 0 })); }
      if (b.roda) { const m = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r, 22, 20), mat(0x333333)); m.rotation.z = Math.PI / 2; m.position.set(b.x, b.y, b.z); grupo.add(m); reg(m, Object.assign({}, b, { w: 0, h: 0, d: 0 })); return; }
      if (b.tubo) { const m = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, b.w, 16), mat(0x9aa3ad)); m.rotation.z = Math.PI / 2; m.position.set(b.x + b.w / 2, b.y, b.z); grupo.add(m); reg(m, Object.assign({}, b, { h: 0, d: 0 })); return; }
      if (b.furos && b.furos.length) {   // chapa com furos de verdade: dá para ver através
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(b.w, 0); sh.lineTo(b.w, b.h); sh.lineTo(0, b.h); sh.lineTo(0, 0);
        b.furos.forEach(q => { const hp = new THREE.Path(); if (q.ret) { const x = b.fx + q.x, y = b.fy + q.y; hp.moveTo(x, y); hp.lineTo(x, y + q.h); hp.lineTo(x + q.w, y + q.h); hp.lineTo(x + q.w, y); hp.lineTo(x, y); } else hp.absarc(b.fx + q.x, b.fy + q.y, q.r, 0, Math.PI * 2, true); sh.holes.push(hp); });
        const g = new THREE.ExtrudeGeometry(sh, { depth: b.d, bevelEnabled: false, curveSegments: 24 }), m = new THREE.Mesh(g, mat(b.c, b));
        m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), risco(b))); m.position.set(b.x, b.y, b.z); grupo.add(m); reg(m, b); return;
      }
      const m = caixa(b);
      if (b.pistao) {   // cilindro entre a lateral e a tampa; a pose() estica e gira
        const q = b.pistao, m2 = new THREE.Mesh(new THREE.CylinderGeometry(q.r, q.r, 1, 12), mat(0x6f7780)); grupo.add(m2);
        mov.push({ o: m2, base: new THREE.Vector3(...q.A), c: new THREE.Vector3(...q.A), gav: 0, pistao: q }); return;
      }
      if (b.tampa) {   // tampa do baú: pivô na borda de trás, em cima; abre girando para trás
        const piv = new THREE.Group(); piv.position.set(b.x, b.y + b.h, b.z);
        m.position.set(b.w / 2, -b.h / 2, b.d / 2); piv.add(m); grupo.add(piv); reg(piv, b, { angX: -(b.tampa.ang || 1.45) }); return;
      }
      if (b.porta) {   // pivô na dobradiça
        const piv = new THREE.Group(), dir = b.porta.lado === 'dir';   // lado = lado da dobradiça (o mesmo do furo de caneco no manual)
        piv.position.set(dir ? b.x + b.w : b.x, b.y, b.z + b.d);
        if (b.porta.perfLado) {   // perfil em pé, na borda oposta à dobradiça
          const wc = b.porta.wc, pfw = b.w - wc, mc = caixa(Object.assign({}, b, { w: wc })), sg = dir ? -1 : 1;
          mc.position.set(sg * wc / 2, b.h / 2, -b.d / 2); piv.add(mc);
          const pf = caixa({ w: pfw, h: b.h, d: b.d, c: 0x9aa3ad, cod: b.cod }); pf.position.set(sg * (wc + pfw / 2), b.h / 2, -b.d / 2); piv.add(pf);
          grupo.add(piv); reg(piv, b, { ang: (dir ? 1 : -1) * (b.porta.ang || 1.75) }); return;
        }
        if (b.porta.vidro) {   // moldura de alumínio de 2 cm e o vidro no meio
          const sg = dir ? -1 : 1, M = 20, pc = (x, y, w, h, c) => { const q = caixa({ w, h, d: b.d, c, cod: 'moldura' }); q.position.set(sg * (x + w / 2), y + h / 2, -b.d / 2); piv.add(q); };
          pc(0, 0, M, b.h, b.c); pc(b.w - M, 0, M, b.h, b.c); pc(M, 0, b.w - 2 * M, M, b.c); pc(M, b.h - M, b.w - 2 * M, M, b.c);
          const vd = new THREE.Mesh(new THREE.BoxGeometry(b.w - 2 * M, b.h - 2 * M, 4), new THREE.MeshStandardMaterial({ color: 0xcfe3e6, roughness: 0.1, transparent: true, opacity: 0.22, depthWrite: false })); vd.position.set(sg * b.w / 2, b.h / 2, -b.d / 2); piv.add(vd);
          grupo.add(piv); reg(piv, b, { ang: (dir ? 1 : -1) * (b.porta.ang || 1.75) }); return;
        }
        m.position.set(dir ? -b.w / 2 : b.w / 2, b.h / 2, -b.d / 2); piv.add(m);
        (b.porta.tiras || []).forEach(q => { const s = caixa(q); s.position.set(q.x + q.w / 2 - piv.position.x, q.y + q.h / 2 - piv.position.y, q.z + q.d / 2 - piv.position.z); piv.add(s); });
        if (b.porta.perf) { const pf = caixa({ w: b.w, h: b.porta.perf, d: b.d, c: 0x9aa3ad, cod: b.cod }); pf.position.set(dir ? -b.w / 2 : b.w / 2, b.h + b.porta.perf / 2, -b.d / 2); piv.add(pf); }
        grupo.add(piv); reg(piv, b, { ang: (dir ? 1 : -1) * (b.porta.ang || 1.75) }); return;
      }
      m.position.set(b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2); grupo.add(m); reg(m, b);
    });
    const eS = estE, aS = estA; estE = 0; pose();
    const caixaT = new THREE.Box3().setFromObject(grupo), tam = caixaT.getSize(new THREE.Vector3());
    alvo = caixaT.getCenter(new THREE.Vector3()); desl = new THREE.Vector3();
    // explodido: a peça mais baixa desce 0,55 × a distância ao centro; sobe tudo o bastante para ela ficar 4 cm acima do piso
    subE = mov.filter(q => !q.pistao).reduce((m, q) => Math.max(m, -(q.c.y + 0.55 * ((q.bloco ? q.bloco.c[1] : q.c.y) - alvo.y) - (q.hy || 0))), 0); if (subE > 0) subE += 40;
    estE = eS; estA = aS; pose();
    casa.forEach(b => { const m = caixa(b); m.position.set(b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2); grupo.add(m); });   // rodapé da casa: fixo, não explode nem conta no enquadramento
    tamMov = tam; esf.r = distancia();
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(tam.x * 4 + 2000, tam.z * 4 + 2000), new THREE.MeshStandardMaterial({ color: raioX ? 0x16263d : 0xe9ecf1, roughness: 1 }));
    chao.rotation.x = -Math.PI / 2; chao.position.set(alvo.x, -1, alvo.z); grupo.add(chao);
    cena.add(grupo); posCam();
  }
  let folgaK = 1;   // caixas soltas uma acima da outra ocupam altura e fundo: a câmera fica um pouco mais longe
  function distancia() { const a = Math.min(1.4, cam.aspect || 1); return Math.max(tamMov.y, Math.hypot(tamMov.x, tamMov.z) / a) * 2.1 * folgaK * (1 + 0.8 * alvoE); }
  const distCam = () => esf.r * (1 + 0.35 * Math.max(0, Math.min(1, esf.ph - 1.5)));
  function posCam() { const s = Math.sin(esf.ph), d = distCam(), c = alvo.clone().add(desl); cam.position.set(c.x + d * s * Math.sin(esf.th), c.y + d * Math.cos(esf.ph), c.z + d * s * Math.cos(esf.th)); cam.lookAt(c); }
  // arrastar o móvel (Klaus 26/12): dois dedos, ou o botão direito do mouse (ou Shift). O móvel segue o dedo, de qualquer ângulo. O limite não deixa ele sumir da tela
  function arrastar(dx, dy) {
    const k = 2 * distCam() * Math.tan(cam.fov * Math.PI / 360) / (rend.domElement.clientHeight || 360), e = 1 + alvoE; cam.updateMatrix();
    desl.addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrix, 0), -dx * k).addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrix, 1), dy * k);
    ['x', 'y', 'z'].forEach(a => { const m = tamMov[a] / 2 * e; desl[a] = Math.max(-m, Math.min(m, desl[a])); }); zoom = true;
  }

  function iniciar(box) {
    cena = new THREE.Scene(); cena.background = new THREE.Color(0xf7f8fa);
    cam = new THREE.PerspectiveCamera(35, 1, 10, 100000);
    cena.add(new THREE.HemisphereLight(0xffffff, 0xb8bcc4, 0.85));
    const sol = new THREE.DirectionalLight(0xffffff, 0.55); sol.position.set(1500, 3000, 2500); cena.add(sol);
    const sol2 = new THREE.DirectionalLight(0xffffff, 0.25); sol2.position.set(-2000, 1000, -1000); cena.add(sol2);
    const sol3 = new THREE.DirectionalLight(0xffffff, 0.35); sol3.position.set(800, -3000, 1200); cena.add(sol3);   // clareia a parte de baixo
    rend = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rend.setPixelRatio(Math.min(2, root.devicePixelRatio || 1));
    // girar com um dedo ou o mouse; dois dedos arrastam e aproximam (pinça); no mouse, a roda aproxima e o botão direito arrasta
    const pts = new Map(); let d0 = 0, m0 = null;
    const pinca = () => { const [a, b] = [...pts.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]; };
    const cv = rend.domElement; cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => { rodando = false; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) [d0, m0] = pinca(); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; const [x, y] = pts.get(e.pointerId);
      if (pts.size === 1 && (e.buttons & 6 || e.shiftKey)) arrastar(e.clientX - x, e.clientY - y);
      else if (pts.size === 1) { esf.th -= (e.clientX - x) * 0.008; esf.ph = Math.max(0.2, Math.min(2.85, esf.ph - (e.clientY - y) * 0.006)); }
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [d, m] = pinca(); if (d0) { zoom = true; } if (d0) esf.r = Math.max(500, Math.min(30000, esf.r * d0 / d)); d0 = d; if (m0) arrastar(m[0] - m0[0], m[1] - m0[1]); m0 = m; }
      posCam(); });
    const solta = e => { pts.delete(e.pointerId); d0 = 0; m0 = null; }; cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta); cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); rodando = false; zoom = true; esf.r = Math.max(500, Math.min(30000, esf.r * (e.deltaY > 0 ? 1.1 : 0.9))); posCam(); }, { passive: false });
  }

  // mostra o 3D dentro de "box" (um div); chama de novo a cada mudança do projeto
  async function mostrar(box, R, abertas, explod, rx) {
    await carregar();
    if (!rend) iniciar(box);
    if (rend.domElement.parentNode !== box) { box.innerHTML = ''; box.appendChild(rend.domElement); }
    el = rend.domElement;
    const w = box.clientWidth || 600, h = box.clientHeight || 360; rend.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
    folgaK = R.p.kit && R.mods && R.mods.some(m => m.p.opt.baixoEm) ? 1.35 : 1;
    const chave = JSON.stringify([R.p.L, R.p.A, R.p.P, R.p.opt, R.p.andares, R.p.colL, R.p.modulos, R.p.estante]), mudaX = raioX !== !!rx; raioX = !!rx;
    alvoA = abertas ? 1 : 0; alvoE = explod ? 1 : 0;
    if (chave !== ultimo) { const novo = ultimo === null; if (novo) { estA = alvoA; estE = alvoE; } montar(R, abertas); ultimo = chave; aberto = abertas; zoom = false; }
    else if (mudaX) { const e0 = Object.assign({}, esf), l0 = desl; montar(R, abertas); Object.assign(esf, e0); desl = l0; posCam(); }   // liga ou desliga sem mexer no ângulo nem no zoom
    else if (!zoom && tamMov) { esf.r = distancia(); posCam(); }
    if (alvoA !== estA || alvoE !== estE) rodando = false;
    if (!laco.ativo) { laco.ativo = true; requestAnimationFrame(function passo(t) { if (!el || !el.isConnected) { laco.ativo = false; return; } passoAnim(t); if (rodando) { esf.th += 0.003; posCam(); } rend.render(cena, cam); requestAnimationFrame(passo); }); }
  }
  function enquadrar() { if (!grupo) return; esf.th = -0.6; esf.ph = 1.15; zoom = false; desl.set(0, 0, 0); esf.r = distancia(); rodando = false; posCam(); }
  root.DESENHO3D = { RX, CORES, mostrar, enquadrar, camera: () => ({ x: desl.x, y: desl.y, z: desl.z, r: esf.r, th: esf.th }), caixas: todas, girar: v => { rodando = v; } };
})(typeof window !== 'undefined' ? window : globalThis);
