// PROVA REAL DO CORTE (código PROVA, Klaus 25/12): monta o móvel só com o que sai da serra.
// 1. Pega cada retângulo do plano de corte, na quantidade que está nele. 2. Cola a fita e usa a espessura medida da chapa.
// 3. Põe cada peça num lugar do móvel, uma por uma, e encosta uma na outra como na montagem. 4. Mede o que saiu.
// A trava (seguranca.js) confere o desenho com a lista. Aqui a medida vem da peça cortada: se a serra mandar errado, o móvel não fecha.
// Roda no app a cada mudança, em todo móvel, e na rotina de testes. As referências abaixo são dos fabricantes, nunca do calc.js.
(function (root) {
  'use strict';
  let cacheT = null, cacheV = null;   // o último resultado, para não refazer a conta quando a tela pede de novo
  const REF = {
    encaixe: 0.6,        // junta parafusada: acima disso aparece fresta ou a peça não entra
    tele: 12.7,          // corrediça telescópica: mínimo de cada lado (Hettich KA 5632, Accuride DZ3832)
    teleMax: 13.7,       // acima disso a corrediça fica frouxa
    oculta: 42, ocultaMax: 43.7,   // Blum Tandem 560H: gaveta por dentro = vão menos 42
    fresta: 1.2,         // entre portas e frentes
    // quanto a porta cobre a chapa: reta = 13 + K - calço; curva = 9,5 mm a menos (Blum, Salice). Com o caneco a 22 mm da borda, K = 4,5
    dob: { reta: [7.5, 19], curva: [2, 12.5] },
    baseDob: 20          // duas dobradiças na mesma divisória, uma de cada lado: distância para os parafusos de 14 mm não se encontrarem
  };
  const GRUPOS = [
    ['serra', 'Da serra para o móvel', 'Cada peça do plano de corte, já com a fita, foi para um lugar do móvel. Não falta e não sobra nenhuma.'],
    ['junta', 'Peça com peça', 'Encostando uma peça na outra, na ordem da montagem, todas as juntas fecham.'],
    ['apoio', 'Tudo tem onde prender', 'Cada peça encosta nas peças que seguram ela.'],
    ['gaveta', 'Gavetas', 'Montadas com as peças cortadas, cabem no vão com a folga da corrediça, e o trilho tem madeira atrás.'],
    ['porta', 'Portas', 'Há fresta em volta, há madeira onde a dobradiça prende, e o tipo dela (reta, curva ou supercurva) serve.'],
    ['paraf', 'Parafusos', 'Nenhum parafuso atravessa a chapa.']
  ];
  const X = [['x', 'w'], ['y', 'h'], ['z', 'd']], r1 = v => Math.round(v * 10) / 10, nf = v => String(r1(v)).replace('.', ',');
  const cruza = (a, b, k, d) => Math.min(a[k] + a[d], b[k] + b[d]) - Math.max(a[k], b[k]);
  const real = (o, e) => { const v = o.reais && +o.reais[e]; return v > 0 && Math.abs(v - e) <= 1.001 ? v : +e; };
  const FERRAMENTA = /^(gab.*|tira)$/;   // gabaritos e a tira de acabamento do teto não ocupam lugar na caixa

  // a serra e a fita: da chapa para a peça pronta. serra(v) permite simular a loja que arredonda ou erra
  function cortar(R, serra) {
    const ps = {}; R.pecas.forEach(x => ps[x.id] = { x, l: [] });
    R.chapas.forEach(E => E.chapas.forEach(c => c.pecas.forEach(q => { const g = ps[q.id]; if (!g) return; const x = g.x, o = (x._r || R).p.opt, f = +R.p.opt.fita, em = Math.abs(q.w - x.cL) + Math.abs(q.h - x.cC) <= Math.abs(q.w - x.cC) + Math.abs(q.h - x.cL);
      // no forro vale a espessura digitada nele
      const a = em ? q.w : q.h, b = em ? q.h : q.w, s = serra || (v => v); g.l.push({ id: x.id, nome: x.nome, cod: x.cod, x, L: s(a, x.id) + f * x.menos, C: s(b, x.id) + f * x.mais, e: x.solto ? x.esp : /^fo/.test(x.cod) && o.forro && +o.forro.real > 0 && +o.forro.esp === E.esp ? +o.forro.real : real(o, E.esp) }); })));
    return ps;
  }
  // lugares do móvel: onde vai cada peça (gavetas fechadas). As tiras da cava vão junto com a porta
  function lugares(rm) {
    const l = []; root.DESENHO3D.caixas(rm, true).forEach(b => { if (!b.cod || b.casa || b.cod === 'vidro') return; const q = Object.assign({}, b, { z: b.z - (b.gav || 0) });
      if (b.porta && b.porta.wc && b.porta.wc !== b.w) { if (b.porta.lado === 'dir') q.x = b.x + b.w - b.porta.wc; q.w = b.porta.wc; }
      l.push(q); if (b.porta) (b.porta.tiras || []).forEach(t => l.push(Object.assign({}, t, { tira: true }))); }); return l;
  }
  // põe as peças nos lugares: a que melhor serve primeiro. Cada peça é usada uma vez só
  function distribuir(lug, pcs) {
    const op = []; lug.forEach((s, i) => { const ex = ['w', 'h', 'd'].sort((a, b) => s[a] - s[b]);   // ex[0] = lado da espessura
      pcs.forEach((p, j) => { if (p.cod !== s.cod) return; [[ex[1], ex[2]], [ex[2], ex[1]]].forEach(([c, l]) => { const er = Math.max(Math.abs(s[l] - p.L), Math.abs(s[c] - p.C), Math.abs(s[ex[0]] - p.e)); op.push({ i, j, er, m: { [l]: p.L, [c]: p.C, [ex[0]]: p.e } }); }); }); });
    const us = new Set(), pr = []; op.sort((a, b) => a.er - b.er).forEach(o => { if (pr[o.i] || us.has(o.j)) return; pr[o.i] = o; us.add(o.j); });
    return { pr, sobra: pcs.filter((p, j) => !us.has(j)) };
  }
  // encosta as peças: a posição de cada uma sai da medida real da vizinha. Devolve as juntas que não fecharam
  function encostar(lug) {
    const ref = lug.map(b => Object.assign({}, b.ref)), ruins = [], juntas = { x: [], y: [], z: [] };
    X.forEach(([k, d], n) => { const [a1, a2] = X.filter((_, i) => i !== n), viz = lug.map(() => []);
      for (let i = 0; i < ref.length; i++) for (let j = 0; j < ref.length; j++) { if (i === j) continue; const g = ref[j][k] - ref[i][k] - ref[i][d]; if (Math.abs(g) > 1.1 || cruza(ref[i], ref[j], a1[0], a1[1]) < 3 || cruza(ref[i], ref[j], a2[0], a2[1]) < 3) continue; const e = { i, j, g }; juntas[k].push(e); viz[i].push([j, e, 1]); viz[j].push([i, e, -1]); }
      const ja = new Set(), ordem = lug.map((_, i) => i).sort((a, b) => ref[a][k] - ref[b][k]);
      ordem.forEach(s => { if (ja.has(s)) return; ja.add(s); lug[s][k] = ref[s][k]; const fila = [s]; while (fila.length) { const i = fila.shift(); viz[i].forEach(([j, e, sg]) => { if (ja.has(j)) return; ja.add(j); lug[j][k] = sg > 0 ? lug[i][k] + lug[i][d] + e.g : lug[i][k] - e.g - lug[j][d]; fila.push(j); }); } });
      juntas[k].forEach(e => { const g = lug[e.j][k] - lug[e.i][k] - lug[e.i][d], v = g - e.g; if (Math.abs(v) > REF.encaixe) ruins.push({ a: lug[e.i], b: lug[e.j], v }); }); });
    return { ruins, juntas };
  }
  const EM_PE = /^(lat|dcol|foLat)$/, PAREDES = /^(lat|dcol|foLat|div|gil)$/;
  // o que segura cada peça: [eixo, dos dois lados?, em quais peças, fresta permitida]
  const APOIO = {
    base: ['x', 2, /^lat$/], bauF: ['x', 2, /^lat$/], rodape: ['x', 2, /^lat$/], rodapeT: ['x', 2, /^lat$/], prat: ['x', 2, /^(lat|dcol|foLat)$/], pint: ['x', 2, PAREDES, 3.1], dcol: ['y', 2, /^(base|tampo|bauT)$/], div: ['y', 2, /^(base|tampo|prat|foHor)$/],
    gfr: ['x', 2, /^glat$/], git: ['x', 2, /^gil$/], gtf: ['x', 2, /^gil$/], gtt: ['x', 2, /^gil$/], gpr: ['y', 1, /^(gil|git|gtf|gtt)$/], bsLE: ['z', 2, /^bs[FT]$/], bsLD: ['z', 2, /^bs[FT]$/], bsTr: ['z', 2, /^bs[FT]$/], foLat: ['x', 1, /^lat$/], tampo: ['y', 1, /^lat$/], tamp: ['y', 1, /^(lat|tampo)$/], porta: ['z', 1, /./, 4], frente: ['z', 1, /./, 1.1], gfi: ['z', 1, /^(gfr|glat|cavT)$/, 1.1]
  };
  function segura(lug, s, emb, lb, td) {   // porta por dentro da caixa só prende na dobradiça, conferida à parte
    const q = lb && s.cod === 'base' ? ['y', 1, /^lat$/] : td && s.cod === 'tampo' ? APOIO.base : APOIO[s.cod]; if (!q || s.cod === 'porta' && emb) return null; const [k, n, re, tol] = q, [, d] = X.find(e => e[0] === k), ou = X.filter(e => e[0] !== k), viz = lug.filter(b => b !== s && re.test(b.cod) && ou.every(([a, l]) => cruza(b, s, a, l) > 3)), t = tol || REF.encaixe + 0.5;
    const antes = viz.some(b => Math.abs(s[k] - b[k] - b[d]) <= t), depois = viz.some(b => Math.abs(b[k] - s[k] - s[d]) <= t); return n === 2 ? antes && depois : antes || depois;
  }

  function conferir(R, op) {
    op = op || {}; const G = {}; GRUPOS.forEach(([id, nome, oque]) => G[id] = { id, nome, oque, n: 0, falhas: [], medi: [] });
    const ck = (id, m) => (c, txt) => { G[id].n++; if (!c && !G[id].falhas.includes(m + txt)) G[id].falhas.push(m + txt); return c; }, ps = cortar(R, op.serra), folgas = [];
    (R.mods || [R]).forEach(rm => { const m = rm.mod ? rm.mod.nome + ': ' : '', p = rm.p, o = p.opt, serra = ck('serra', m), junta = ck('junta', m), apoio = ck('apoio', m), gav = ck('gaveta', m), porta = ck('porta', m), paraf = ck('paraf', m), copias = rm.mod ? rm.mod.qtd : 1, t = real(o, o.t),
      alta = !!(rm.portasExt && rm.portasExt.length), ct = rm.pecas.filter(x => !FERRAMENTA.test(x.cod) && !(alta && /^cav[CF]$/.test(x.cod)));   // as tiras da cava da porta alta vão com ela, conferida no fim
      for (let c = 0; c < copias; c++) {
        const pcs = ct.flatMap(x => { const l = (ps[x.id] || { l: [] }).l, n = l.length / copias; return l.slice(Math.round(c * n), Math.round((c + 1) * n)); }), lug = lugares(rm), D = distribuir(lug, pcs), fal = {}, sob = {};
        lug.forEach((s, i) => { s.ref = { x: s.x, y: s.y, z: s.z, w: s.w, h: s.h, d: s.d }; const o1 = D.pr[i]; if (!o1) { fal[s.cod] = (fal[s.cod] || 0) + 1; s.falta = true; return; } const pc = pcs[o1.j]; s.pc = pc; Object.assign(s, o1.m);
          serra(op.serra || o1.er <= REF.encaixe, `${pc.id} ${pc.nome}: cortada sai com ${nf(pc.L)} × ${nf(pc.C)} × ${nf(pc.e)} mm, e o lugar dela pede ${[s.ref.w, s.ref.h, s.ref.d].sort((a, b) => b - a).map(nf).join(' × ')}`); });
        const nm = k => (ct.find(x => x.cod === k) || { nome: k }).nome; Object.keys(fal).forEach(k => serra(false, `falta cortar ${fal[k]} peça(s): ${nm(k)}`)); D.sobra.forEach(q => sob[q.id] = (sob[q.id] || 0) + 1); Object.keys(sob).forEach(k => serra(false, `${sob[k]} peça(s) ${k} ${ps[k].x.nome} cortada(s) sem lugar no móvel`)); serra(true, '');
        const mont = lug.filter(s => s.pc); if (c) continue;   // cópias do mesmo módulo: as peças foram contadas acima; a montagem é a mesma
        if (!c) G.serra.medi.push(`${m}${mont.length} peças cortadas${copias > 1 ? ` por módulo, ${copias} módulos` : ''}, todas no lugar`);
        const nn = s => `${s.pc.id} ${s.pc.nome}`, E = encostar(mont);
        Object.values(E.juntas).forEach(l => G.junta.n += l.length); E.ruins.forEach(q => junta(false, `${nn(q.a)} com ${nn(q.b)}: ${q.v > 0 ? `sobra uma fresta de ${nf(q.v)}` : `falta espaço, passa ${nf(-q.v)}`} mm`));
        G.junta.medi.push(`${m}${Object.values(E.juntas).reduce((s, l) => s + l.length, 0)} juntas`);
        mont.forEach((a, i) => mont.slice(i + 1).forEach(b => { if (a.cod === 'gfun' && (b.pc.x || {}).rasgo || b.cod === 'gfun' && (a.pc.x || {}).rasgo) return; const v = Math.min(...X.map(([k, d]) => cruza(a, b, k, d))); junta(v <= REF.encaixe, `${nn(a)} entra ${nf(v)} mm em ${nn(b)}`); }));
        mont.forEach(s => { const q = segura(mont, s, o.frentes === 'embutidas', rm.lb, rm.td); if (q !== null) apoio(q, `${nn(s)} não encosta na peça que segura ela`); });
        // gavetas, medidas com as peças cortadas
        const cor = o.corredica || {}, oc = cor.tipo === 'oculta', pede = oc ? (cor.intOc != null ? +cor.intOc : REF.oculta) : cor.folga != null ? +cor.folga : REF.tele, cx = {}; mont.filter(b => b.bloco && b.cod === 'glat').forEach(b => { const k = b.bloco.c.map(Math.round).join(); (cx[k] = cx[k] || []).push(b); });
        const trilhos = root.DESENHO3D.caixas(rm, true).filter(b => b.c === 0x6f7780);
        Object.values(cx).forEach((q, i) => { const [e, d] = q.sort((a, b) => a.x - b.x); if (!gav(!!d, `gaveta ${i + 1}: falta uma lateral`)) return; const larg = d.x + d.w - e.x, fx = mont.filter(b => PAREDES.test(b.cod) && cruza(b, e, 'y', 'h') > 5 && cruza(b, e, 'z', 'd') > 5), esq = Math.max(...fx.filter(b => b.x + b.w <= e.x + 5).map(b => b.x + b.w)), dir = Math.min(...fx.filter(b => b.x >= d.x + d.w - 5).map(b => b.x)), vao = dir - esq, nq = `gaveta ${i + 1}: `;
          const v = oc ? vao - (d.x - e.x - e.w) : (vao - larg) / 2, max = pede + (oc ? REF.ocultaMax - REF.oculta : REF.teleMax - REF.tele); gav(v >= pede - 0.05 && v <= max, `${nq}com as peças cortadas, ${oc ? `ela fica ${nf(v)} mm menor que o vão por dentro` : `sobram ${String(Math.round(v * 100) / 100).replace('.', ',')} mm de cada lado`}, e a corrediça pede de ${nf(pede)} a ${nf(max)}`); folgas.push({ v, pede, max, oc });
          const tx = `${m}vão de ${nf(vao)} mm, caixa de ${nf(larg)} mm`; if (!G.gaveta.medi.includes(tx)) G.gaveta.medi.push(tx); });
        if (!oc) trilhos.forEach(b => { if (!mont.some(g => g.cod === 'glat')) return; const viz = mont.filter(g => PAREDES.test(g.cod) && (Math.abs(g.x + g.w - b.x) < 1.5 || Math.abs(b.x + b.w - g.x) < 1.5 || Math.abs(g.x - b.x - 2 * b.w) < 1.5)); gav(viz.some(g => cruza(g, b, 'y', 'h') >= b.h - 1 && cruza(g, b, 'z', 'd') >= b.d * 0.9), 'um trilho de corrediça fica sem madeira atrás para prender'); });
        // portas
        { const fr = mont.filter(b => /^(porta|frente)$/.test(b.cod)); fr.forEach((a, i) => fr.slice(i + 1).forEach(b => { if (cruza(a, b, 'z', 'd') < 0.5) return; const v = Math.max(-cruza(a, b, 'x', 'w'), -cruza(a, b, 'y', 'h')); porta(v >= REF.fresta, `${nn(a)} e ${nn(b)}: só ${nf(v)} mm de fresta`); })); }
        const x0 = (rm.sob || 0) + rm.t, y0 = rm.hRod; dobradicas(rm.portas || [], mont, x0, y0, o, porta, G, m);
        // parafusos que juntam duas chapas deitadas
        rm.ferragens.forEach(f => { const k = f.item.match(/× (\d+) mm/); if (!k || !/^Parafuso/.test(f.item)) return; if (/Tamponamento/.test(f.esp)) paraf(+k[1] <= t + real(o, o.tamp.esp) + (rm.forro ? rm.forro.e : 0) - 1.5, `parafuso de ${k[1]} mm atravessa o tamponamento`); if (/Frentes das gavetas/.test(f.esp)) mont.filter(b => b.cod === 'frente').forEach(b => paraf(+k[1] <= t + b.d - 1.5, `parafuso de ${k[1]} mm atravessa a frente da gaveta`)); }); paraf(t >= 13.5, `chapa de ${nf(t)} mm é fina demais para o parafuso de 14 mm das ferragens`);
      }
      // portas altas: cobrem dois módulos; a dobradiça prende na lateral do módulo que estiver na altura dela
    });
    if ((R.altas || []).length) { const porta = ck('porta', 'portas altas: '), serra = ck('serra', ''), alt = R.pecas.filter(x => x.cod === 'porta' && x.modulo === 'Portas altas'), n = R.nPil || 1, l = alt.flatMap(x => ps[x.id].l); serra(l.length === R.altas.length * n, `portas altas: ${l.length} cortadas para ${R.altas.length * n} lugares`);
      l.forEach(q => serra(op.serra || R.altas.some(d => Math.abs(q.L - Math.max(d.wc || d.w, d.h)) <= REF.encaixe && Math.abs(q.C - Math.min(d.wc || d.w, d.h)) <= REF.encaixe), `${q.id} ${q.nome}: cortada sai com ${nf(q.L)} × ${nf(q.C)} mm e não serve no lugar`));
      // tiras da cava: de cada módulo que a porta alta cobre
      const cv = (R.mods || []).filter(r => r.portasExt && r.portasExt.length).flatMap(r => { const pd = r.portasExt.flatMap(d => d.cavS || []), tem = r.pecas.filter(x => /^cav[CF]$/.test(x.cod)).flatMap(x => ps[x.id].l); return pd.length || tem.length ? [{ r, pd: Array.from({ length: r.mod.qtd }, () => pd).flat(), tem }] : []; });
      cv.forEach(({ r, pd, tem }) => { const D = distribuir(pd.map(q => ({ cod: q.cod, w: q.w, h: q.h, d: r.t })), tem); serra(!D.sobra.length && pd.every((q, i) => D.pr[i] && (op.serra || D.pr[i].er <= REF.encaixe)), `${r.mod.nome}: as tiras da cava cortadas não servem na porta alta`); });
      const g = (R.niveis || R.mods).slice(0, R.p.pilha.alta); let y = 0; const pil = g.flatMap(r => { const b = lugares(r).map(k => Object.assign({}, k, { y: k.y + y })); y += r.p.A; return b; }); dobradicas(R.altas, pil, (g[0].sob || 0) + g[0].t, g[0].hRod, g[0].p.opt, porta, G, 'portas altas: '); }
    { const un = R.ferragens.find(f => /^Parafuso/.test(f.item) && /unir os módulos/.test(f.esp)), k = un && un.item.match(/× (\d+) mm/); if (k) ck('paraf', '')(+k[1] <= 2 * real(R.p.opt, R.p.opt.t) - 1.5, `parafuso de ${k[1]} mm atravessa as duas laterais dos módulos`); }
    const grupos = GRUPOS.map(([id]) => G[id]).filter(g => g.n), falhas = [].concat(...grupos.map(g => g.falhas.map(txt => ({ grupo: g.id, nome: g.nome, txt })))), nP = R.pecas.reduce((s, x) => s + (FERRAMENTA.test(x.cod) ? 0 : x.qtd), 0);
    return { ok: !falhas.length, total: grupos.reduce((s, g) => s + g.n, 0), pecas: nP, grupos, falhas, folgas };
  }
  function dobradicas(portas, mont, x0, y0, o, porta, G, m) {
    const presas = []; portas.forEach((d, i) => { const nq = `porta ${i + 1}: `, emb = o.frentes === 'embutidas', esq = d.lado === 'esq', borda = x0 + (esq ? d.x : d.x + d.w); let cobre = null;
      d.dy.forEach(c => { const y = y0 + d.y + c, pe = mont.filter(b => EM_PE.test(b.cod) && b.y <= y - 15 && b.y + b.h >= y + 15), tem = pe.find(b => emb ? Math.abs((esq ? b.x + b.w : b.x) - borda) < 4 : borda > b.x - 1 && borda < b.x + b.w + 1);
        if (!porta(!!tem, `${nq}a dobradiça a ${nf(c)} mm não tem lateral nem divisória onde prender`)) return; cobre = esq ? tem.x + tem.w - borda : borda - tem.x; const k = Math.round(tem.x);
        presas.forEach(q => porta(q.k !== k || q.esq === esq || Math.abs(q.y - y) >= REF.baseDob, `${nq}a dobradiça fica nas costas da dobradiça da porta vizinha, na mesma divisória: os parafusos se encontram`)); presas.push({ k, y, esq }); });
      porta(d.dy.every((c, k) => (!k || c - d.dy[k - 1] >= 40) && c >= 25 && c <= (d.hTot || d.h) - 25), `${nq}os furos das dobradiças ficam um em cima do outro ou na beirada da porta`);
      if (cobre === null) return; const f = REF.dob[d.dob]; porta(emb ? d.dob === 'supercurva' : f && cobre >= f[0] && cobre <= f[1], `${nq}ela cobre ${nf(cobre)} mm da chapa, e a dobradiça ${d.dob} ${f ? `serve de ${nf(f[0])} a ${nf(f[1])}` : 'é para porta embutida'}`);
      const tx = `${m}${d.nd} dobradiças ${d.dob}s, porta ${emb ? 'por dentro da caixa' : `cobrindo ${nf(cobre)} mm da chapa`}`; if (!G.porta.medi.includes(tx)) G.porta.medi.push(tx); });
  }
  // peças que não podem ser arredondadas: se o programa da loja só aceita milímetro inteiro, a junta delas não fecha mais
  function arredonda(R) {
    const P = conferir(R, { serra: v => Math.round(v) }); if (P.ok) return []; const ids = new Set();
    P.falhas.forEach(f => (f.txt.match(/P\d+/g) || []).forEach(k => ids.add(k)));
    const queb = v => Math.abs(v - Math.round(v)) > 0.04, l = R.pecas.filter(x => !FERRAMENTA.test(x.cod) && [x.cL, x.cC].some(queb) && (ids.has(x.id) || !ids.size));
    // e se a máquina só aceita número inteiro? Procura o inteiro que ainda fecha o móvel (o do outro lado), com as outras peças arredondadas do jeito comum
    const outro = v => !queb(v) ? Math.round(v) : Math.round(v) > v ? Math.floor(v) : Math.ceil(v), serve = troca => conferir(R, { serra: (v, id) => troca.includes(id) ? outro(v) : Math.round(v) }).ok;
    const troca = [l.map(x => x.id)].concat(l.length > 1 && l.length < 7 ? l.map(x => [x.id]) : []).find(serve);
    return l.map(x => ({ id: x.id, nome: x.nome, modulo: x.modulo, cL: x.cL, cC: x.cC, int: troca ? [x.cL, x.cC].map(troca.includes(x.id) ? outro : Math.round) : null }));
  }
  // o recado para a loja, em português simples: o mesmo na tela e nos PDFs (Klaus 25/12: "não entendi o que você colocou aí")
  function recado(x) {
    const i = x.int && [[x.cL, x.int[0]], [x.cC, x.int[1]]].filter(([a, b]) => Math.abs(a - b) > 0.04).map(([a, b]) => `${b} no lugar de ${nf(a)} (${b < a ? `não ${b + 1}` : `não ${b - 1}`})`).join(' e ');
    return { peca: `${x.id}, ${x.nome.charAt(0).toLowerCase() + x.nome.slice(1)}${x.modulo ? ` (${x.modulo})` : ''}`, medida: `${nf(x.cL)} × ${nf(x.cC)} mm`, inteiro: i ? `Se a máquina só aceita número inteiro, use ${i}.` : 'Se a máquina só aceita número inteiro, avise antes de cortar.' };
  }
  const PORQUE = 'Ela entra justa entre outras peças: maior, não entra; menor, fica uma fresta.';
  // gavetas: quanto a loja pode errar para mais, na soma das peças que dão a largura, antes de a gaveta prender
  function aperto(P) { return P.folgas.length ? Math.max(0, Math.min(...P.folgas.map(g => (g.v - g.pede) * (g.oc ? 1 : 2)))) : null; }
  function provar(R) { if (cacheT === R) return cacheV; const P = conferir(R); P.arredonda = P.ok ? arredonda(R) : []; P.aperto = aperto(P); cacheT = R; return cacheV = P; }
  root.PROVA = { provar, arredonda, recado, PORQUE, aperto, conferir, cortar, GRUPOS, REF };
})(typeof window !== 'undefined' ? window : globalThis);
