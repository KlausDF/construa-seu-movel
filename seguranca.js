// TRAVA DE SEGURANÇA (código SEG, Klaus 22/12): confere o móvel antes de cortar, sem usar as contas do calc.js.
// Monta o móvel com as peças prontas, mede como quem usa uma trena e compara com a tabela abaixo, copiada dos manuais dos fabricantes.
// Motivo: a gaveta da corrediça oculta saía 2 mm larga e o teste antigo não via, porque conferia a conta com ela mesma.
// REGRA: nunca puxar daqui uma medida de referência do calc.js. Se o manual mudar, muda aqui e lá, cada um na sua fonte.
// O mesmo arquivo roda no app (a cada mudança) e nos testes (antes de publicar).
(function (root) {
  'use strict';
  const REF = {
    tele: { lado: 12.7, sobra: 0.8, fonte: 'catálogos Hettich KA 5632 e Accuride DZ3832' },   // folga de cada lado
    oculta: { dentro: 42, sobra: 1.5, menos: 10, fonte: 'manual Blum Tandem 560H' },          // gaveta por dentro = vão - 42 (até 1,5 mm mais estreita); comprimento = corrediça - 10
    rasgo: { aba: 8, resto: 7, entra: 5, folga: 0.2, parafuso: 3, oculta: 13, fonte: 'prática de marcenaria: canal de até metade da chapa; Blum Tandem 560H para a altura' },   // fundo no canal: beirada embaixo, chapa que sobra atrás, quanto entra, folga na largura, distância do parafuso da corrediça
    compr: [250, 300, 350, 400, 450, 500, 550, 600], serra: 4, livreDob: 35, fresta: 1.5,
    dobradica: { entra: 25, fonte: 'a dobradiça e o braço aberto entram cerca de 25 mm no vão (IKEA, Salice)' },
    led: { fio: 12, furoFio: 35, furo: 60, fim: 112, meia: 2, fonte: 'parafusos a 5 cm da borda de trás e o seguinte a partir de 11,6 cm; canal de no máximo metade da chapa' },   // rasgo do LED: onde começa e acaba, a partir da borda de trás
    // abrir a porta: quanto a beirada da dobradiça anda para o lado, por espessura da porta. Tabela "minimum reveal" da Salice Silentia (furo a 3-5 mm da borda), a mais exigente; a Hettich Sensys e Intermat pedem menos
    giro: { max: 110, anda: [[16, 1], [18, 1.3], [19, 1.5], [20, 1.8], [22, 2.6]], pega: 25, pegaBorda: 40, fonte: 'Salice (back to back, minimum reveal) e Hettich (Sensys 8645i, 110°)' },   // pega: quanto o puxador comum fica para fora
    dobradicas: h => h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5
  };
  const EIXOS = [['x', 'w'], ['y', 'h'], ['z', 'd']], r1 = v => Math.round(v * 10) / 10, nf = v => String(r1(v)).replace('.', ',');
  const perto = (a, b, t) => Math.abs(a - b) <= (t || 0.6), entra = (a, b, k, d) => Math.min(a[k] + a[d], b[k] + b[d]) - Math.max(a[k], b[k]);
  const GRUPOS = [
    ['fora', 'Medida de fora', 'As peças montadas dão a largura, a altura e a profundidade que você pediu, e o tamponamento passa o que você escolheu.'],
    ['lista', 'Nenhuma peça faltando', 'Cada peça do desenho 3D está na lista de corte, com a mesma medida e na quantidade certa.'],
    ['encaixe', 'Encaixe', 'Nenhuma peça ocupa o lugar de outra.'],
    ['gaveta', 'Gaveta e corrediça', 'A folga entre a gaveta e o vão é a que o fabricante da corrediça pede.'],
    ['abrir', 'Gaveta abrindo', 'Cada gaveta corre para fora, sozinha, sem bater em nada.'],
    ['porta', 'Portas e frentes', 'Há fresta em volta de cada uma, a quantidade de dobradiças está certa e nenhuma cai em cima de prateleira.'],
    ['giro', 'Portas abrindo', 'Cada porta gira na dobradiça sem raspar na vizinha. Portas de costas uma para a outra também são abertas ao mesmo tempo.'],
    ['ferr', 'Ferragens', 'A lista de compra tem um par de corrediças para cada gaveta, no comprimento dela, e as dobradiças de todas as portas.'],
    ['fita', 'Fita e medida de corte', 'O corte é a medida final menos a fita, e portas e frentes têm fita nos 4 lados.'],
    ['chapa', 'Plano de corte', 'Todas as peças estão no plano, na medida certa, dentro da chapa e com o espaço da serra.']
  ];

  // peças montadas, com as gavetas fechadas; b.bloco diz quais peças correm juntas
  const montar = rm => root.DESENHO3D.caixas(rm, true).filter(b => b.cod && !b.casa).map(b => Object.assign({}, b, { z: b.z - (b.gav || 0) }));
  const real1 = (R, e) => { const v = R.p.opt.reais && +R.p.opt.reais[e]; return v > 0 && Math.abs(v - e) <= 1.001 ? v : e; };
  function gavetas(bx) {
    const g = {}; bx.forEach(b => { if (b.bloco) { const k = b.bloco.c.map(Math.round).join(); (g[k] = g[k] || []).push(b); } });
    const cx = Object.values(g).filter(l => l.some(b => b.cod === 'glat'));
    bx.filter(b => b.bloco && b.cod === 'frente').forEach(f => cx.forEach(c => { const q = c.find(b => b.cod === 'glat'); if (!c.includes(f) && entra(q, f, 'x', 'w') > 0 && entra(q, f, 'y', 'h') > q.h * 0.6) c.push(f); }));   // porta-temperos: uma frente só para todos os cestos
    return cx;
  }

  // o fundo da gaveta só pode ocupar o lugar de outra peça se ela tem o rasgo na lista de corte, na altura e na fundura certas
  const pecaDe = (rm, b) => rm.pecas.filter(x => x.cod === b.cod).find(x => { const q = [b.w, b.h, b.d].sort((u, v) => v - u); return perto(x.L, q[0]) && perto(x.C, q[1]); });
  function rasgoOk(rm, a, b, e) {
    const f = a.cod === 'gfun' ? a : b.cod === 'gfun' ? b : null, l = f === a ? b : a; if (!f || !/^(glat|gfr|cavT)$/.test(l.cod)) return false;
    const pc = pecaDe(rm, l), r = pc && pc.rasgo; if (!r) return false;
    const y0 = l.y + r.y, dentro = Math.min(e[0], e[2]); return f.y >= y0 - 0.05 && f.y + f.h <= y0 + r.larg - REF.rasgo.folga + 0.05 && dentro <= r.prof - 0.5 && Math.min(l.w, l.d) - r.prof >= REF.rasgo.resto - 0.35;
  }

  // PORTAS ABRINDO (Klaus 27/12): gira cada porta na dobradiça e compara com as vizinhas, também entre módulos.
  // costas: duas portas com as dobradiças lado a lado. Cada uma só pode usar metade da fresta, e as pontas se encontram perto de 90°. Se uma vai até o fim, a outra para antes.
  const anda = e => { const q = REF.giro.anda; if (e <= q[0][0]) return q[0][1]; for (let i = 1; i < q.length; i++) if (e <= q[i][0]) { const [a, b] = [q[i - 1], q[i]]; return a[1] + (b[1] - a[1]) * (e - a[0]) / (b[0] - a[0]); } return Infinity; };
  function giro(bx, puxador) {
    const fr = bx.filter(b => b.frente && !b.tampa && !b.interno), costas = [], raspa = [], pega = puxador === 'botao' ? REF.giro.pega : 0;
    const viz = (a, b) => entra(a, b, 'y', 'h') > 5 && Math.abs(a.z + a.d - b.z - b.d) < 60, livre = (a, b) => !fr.some(c => c !== a && c !== b && viz(a, c) && viz(b, c) && c.x + c.w / 2 > a.x + a.w && c.x + c.w / 2 < b.x);
    fr.forEach(a => fr.forEach(b => { const vao = b.x - a.x - a.w; if (a === b || vao < -0.5 || !(a.porta || b.porta) || !viz(a, b) || !livre(a, b)) return;   // a à esquerda de b
      const da = a.porta && a.porta.lado === 'dir', db = b.porta && b.porta.lado === 'esq', pede = q => q.porta && q.porta.vidro ? 0 : anda(q.d);   // porta de vidro: a dobradiça é a da vidraçaria
      if (da && db) { const p = Math.max(pede(a), pede(b)), w = Math.min(a.w, b.w), pg = a.porta.vidro || b.porta.vidro ? 0 : pega, sen = (vao / 2 - p - pg) / (pg ? w - REF.giro.pegaBorda : w);
        if (vao / 2 < p - 0.06) raspa.push({ a, b, vao, pede: 2 * p, juntas: true });
        const ang = Math.floor(90 + Math.asin(Math.max(-1, Math.min(1, sen))) * 180 / Math.PI + 1e-6); if (ang < REF.giro.max) costas.push({ a, b, vao, ang, outra: Math.max(0, 2 * ang - REF.giro.max), gaveta: bx.some(g => g.interno && [a, b].some(q => entra(q, g, 'x', 'w') > 5 && entra(q, g, 'y', 'h') > 5)) }); return; }
      if (da && vao < pede(a) - 0.06 || db && vao < pede(b) - 0.06) raspa.push({ a, b, vao, pede: da ? pede(a) : pede(b) });
      // do lado que abre, o canto de dentro da porta passa um pouco da largura dela
      [!da && a, !db && b].forEach(q => { if (!q || !q.porta) return; const c = Math.sqrt(q.w * q.w + q.d * q.d) - q.w; if (vao < c) raspa.push({ a, b, vao, pede: c }); }); }));
    return { portas: fr.filter(b => b.porta).length, costas, raspa };
  }
  const aberturas = R => giro(root.DESENHO3D.caixas(R, false), ((R.p.opt || {}).puxador || {}).tipo);
  // o que dizer a quem monta e usa o móvel, em português simples: o mesmo na tela e no manual de montagem. Vazio quando nenhuma porta fica de costas para outra
  function txtGiro(R) {
    const g = aberturas(R), n = g.costas.length; if (!n) return '';
    const ps = root.DESENHO3D.caixas(R, false).filter(b => b.frente && b.porta).sort((a, b) => a.x - b.x), fila = ps.every((b, i) => !i || b.x >= ps[i - 1].x + ps[i - 1].w - 1), num = q => ps.findIndex(b => b.x === q.x && b.y === q.y) + 1, m = Math.min(...g.costas.map(q => q.ang)), gv = g.costas.some(q => q.gaveta);
    const quais = fila ? g.costas.map(q => `${num(q.a)} e ${num(q.b)}`).join(', ') : '';
    return `${quais ? `As portas ${quais} (contando da esquerda)` : `${n} ${n > 1 ? 'pares' : 'par'} de portas vizinhas`} ${n > 1 || quais ? 'ficam' : 'fica'} de costas uma para a outra. Abertas ao mesmo tempo, vão até ${m}°${m < 90 ? ', quando os puxadores se encostam' : ', retas para a frente'}. Uma sozinha abre até ${REF.giro.max}°. ${gv ? 'Para puxar a gaveta de dentro, deixe a porta vizinha fechada e abra a outra até o fim. Não use limitador de abertura nelas.' : 'Para elas nunca se tocarem, ponha um limitador de abertura (85° ou 86°, da marca da dobradiça) nessas portas. É opcional.'}`;
  }

  function plano(pecas, chapas, ok) {
    const CH = chapas.ch, serra = CH.k >= 2 && CH.k !== REF.serra ? CH.k : REF.serra,   // a serra da loja (Ficha da loja) ou os 4 mm de sempre
      cont = {}, ig = (a, b) => Math.abs(a - b) < 0.05;
    chapas.forEach(E => E.chapas.forEach(c => c.pecas.forEach((a, i) => { const pc = pecas.find(x => x.id === a.id); cont[a.id] = (cont[a.id] || 0) + 1;
      ok(pc && pc.esp === E.esp && (ig(a.w, pc.cL) && ig(a.h, pc.cC) || ig(a.w, pc.cC) && ig(a.h, pc.cL)), `a peça ${a.id} está no plano com medida ou espessura diferente da lista`);
      ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= (c.meia ? CH.L / 2 : CH.L) + 0.01 && a.y + a.h <= CH.C + 0.01, `a peça ${a.id} passa da borda da chapa`);
      c.pecas.slice(i + 1).forEach(b => ok(Math.max(-entra(a, b, 'x', 'w'), -entra(a, b, 'y', 'h')) >= serra - 0.01, `sem os ${nf(serra)} mm da serra entre ${a.id} e ${b.id}`));
      (c.sobras || []).forEach(q => ok(!(entra(q, a, 'x', 'w') > 0.5 && entra(q, a, 'y', 'h') > 0.5), `uma sobra foi marcada em cima da peça ${a.id}`)); })));
    pecas.forEach(x => ok(cont[x.id] === x.qtd, `o plano tem ${cont[x.id] || 0} de ${x.qtd} da peça ${x.id}`));
  }

  function conferir(R) {
    const G = {}; GRUPOS.forEach(([id, nome, oque]) => G[id] = { id, nome, oque, n: 0, falhas: [], medi: [] });
    const medido = !!(root.MOVEL && root.MOVEL.medidasOk && R.p.medidas && root.MOVEL.medidasOk(R.p, R));   // a pessoa já conferiu a corrediça na mão
    const avisos = [], ck = (id, m) => (c, txt) => { G[id].n++; if (!c && !G[id].falhas.includes(m + txt)) G[id].falhas.push(m + txt); };
    (R.mods || [R]).forEach(rm => {
      const m = rm.mod ? rm.mod.nome + ': ' : '', p = rm.p, o = p.opt, real = e => { const v = o.reais && +o.reais[e]; return v > 0 && Math.abs(v - e) <= 1.001 ? v : e; }, t = real(o.t), bx = montar(rm), lst = c => rm.pecas.filter(x => x.cod === c), nomeDe = c => (lst(c)[0] || {}).nome || c;
      const fora = ck('fora', m), lista = ck('lista', m), enc = ck('encaixe', m), gav = ck('gaveta', m), abrir = ck('abrir', m), porta = ck('porta', m);

      // 1. medida de fora
      { const vai = (a, d, l) => Math.max(...l.map(b => b[a] + b[d])) - Math.min(...l.map(b => b[a])), corpo = bx.filter(b => !/^(frente|porta|gfi|cav.|bauT|tamp|vidro)$/.test(b.cod)), sob = o.tamp.usa ? o.tamp.sobra : 0;
        const lg = vai('x', 'w', corpo), pf = vai('z', 'd', corpo), topo = Math.max(...bx.map(b => b.y + b.h)), folgaC = (rm.portasExt ? rm.hPasC || 0 : 0) + (rm.hPasC ? t / 2 + 2.5 : 0);
        fora(perto(lg, p.L - 2 * sob), `montado dá ${nf(lg + 2 * sob)} mm de largura, e o pedido é ${nf(p.L)}`);
        fora(perto(pf, p.P - sob - (rm.bau ? rm.bau.pega : 0)), `montado dá ${nf(pf + sob + (rm.bau ? rm.bau.pega : 0))} mm de profundidade, e o pedido é ${nf(p.P)}`);
        fora(topo <= p.A + 0.6 && topo >= p.A - folgaC - 0.6, `montado dá ${nf(topo)} mm de altura, e o pedido é ${nf(p.A)}`);
        G.fora.medi.push(`${m}caixa de ${nf(lg)} × ${nf(pf)} mm e topo a ${nf(topo)} mm do chão`);
        if (o.tamp.usa) { const T = bx.find(b => b.cod === 'tamp'), tm = lst('tamp')[0], fr = bx.filter(b => /^(frente|porta)$/.test(b.cod));
          fora(T && tm && perto(T.w, lg + 2 * sob) && [tm.L, tm.C].some(v => perto(v, T.w)) && [tm.L, tm.C].some(v => perto(v, T.d)), `o tamponamento não passa ${nf(sob)} mm de cada lado da caixa`);
          const frente = T ? r1(T.z + T.d - Math.max(...fr.map(b => b.z + b.d), 0)) : 0;
          if (T && o.tamp.fr && fr.length && !(rm.pasE && o.puxador.tipo === 'passante')) fora(perto(frente, sob), `o tamponamento ${frente < 0 ? `fica ${nf(-frente)} mm atrás` : `passa ${nf(frente)} mm`} da frente das portas e gavetas, e o pedido é passar ${nf(sob)}`);
          if (T) G.fora.medi.push(`${m}tamponamento de ${nf(T.w)} × ${nf(T.d)} mm: passa ${nf((T.w - lg) / 2)} mm de cada lado`); } }

      // 2. lista de corte × desenho: quantidade e medida
      // porta de vidro: não sai do MDF. O desenho tem que bater com a folha da vidraçaria
      { const v3 = bx.filter(b => b.cod === 'vidro').map(b => [r1(b.w), r1(b.h)].join(' × ')).sort(), vl = (rm.vidros || []).map(d => [r1(d.w), r1(d.h)].join(' × ')).sort(); if (v3.length || vl.length) lista(v3.join() === vl.join(), `portas de vidro: o desenho tem ${v3.join(', ') || 'nenhuma'} e a folha da vidraçaria tem ${vl.join(', ') || 'nenhuma'}`); }
      // rasgo do LED: dentro da peça, longe dos parafusos e sem passar da metade da chapa
      rm.pecas.filter(x => x.led).forEach(x => { const g = x.led, q = `rasgo do LED na peça ${x.id} ${x.nome}: `; lista(g.prof <= real(x.esp) / REF.led.meia + 0.05, `${q}${nf(g.prof)} mm de fundura numa chapa de ${nf(real(x.esp))} mm`); lista(g.y >= REF.led.furo && g.y + g.larg <= REF.led.fim, `${q}passa em cima dos parafusos`); lista(perto(g.comp, x.L, 40) || perto(g.comp, x.C, 40), `${q}não tem o comprimento da peça`); });
      if (rm.led && rm.led.luz && o.led.modo !== 'sobrepor') { const nR = rm.pecas.filter(x => x.led && !x.led.fio).reduce((s, x) => s + (x.qtdMod || x.qtd), 0), nF = rm.led.runs.reduce((s, x) => s + x.qtd, 0); lista(nR === nF, `o LED tem ${nF} pedaços de fita e ${nR} peças com rasgo`); }
      { const n3 = {}, nl = {}; bx.filter(b => b.cod !== 'vidro').forEach(b => n3[b.cod] = (n3[b.cod] || 0) + 1);
        rm.pecas.filter(x => !/^(gab.*|tira|cav[CF])$/.test(x.cod || '')).forEach(x => nl[x.cod] = (nl[x.cod] || 0) + (x.qtdMod || x.qtd));
        Object.keys(Object.assign({}, n3, nl)).forEach(c => { if (c !== 'porta' || !rm.portasExt) lista((n3[c] || 0) === (nl[c] || 0), `${nomeDe(c)}: o desenho tem ${n3[c] || 0} e a lista de corte tem ${nl[c] || 0}`); });
        bx.filter(b => (b.cod !== 'tampo' || !o.travessas) && b.cod !== 'vidro').forEach(b => { if (b.cod === 'porta' && b.porta && b.porta.wc && b.porta.wc !== b.w) return;
          const q = [b.w, b.h, b.d].sort((x, y) => x - y), bate = lst(b.cod).some(x => [x.L, x.C, x.solto ? x.esp : real(x.esp)].sort((u, v) => u - v).every((v, i) => Math.abs(v - q[i]) < (i === 0 && !/^fo/.test(b.cod) ? 0.3 : b.cod === 'porta' ? 3.6 : 1.1)));
          lista(bate, `${nomeDe(b.cod)}: no móvel montado mede ${q.reverse().map(nf).join(' × ')} mm, e não há peça assim na lista de corte`); });
        rm.pecas.forEach(x => lista(x.L > 0 && x.C > 0 && x.qtd > 0, `${x.id} ${x.nome} com medida inválida (${x.L} × ${x.C})`));
        G.lista.medi.push(`${m}${rm.pecas.length} tipos de peça conferidos`);
        // caixote das gavetas, no desenho: dentro do vão, longe da dobradiça e, na estante com LED, com espaço atrás para os fios
        { const c4 = bx.filter(b => b.cod === 'gil'), bz = bx.filter(b => /^(gi[lt]|ge[ft]|gt[ft]|gpr)$/.test(b.cod)), la = bx.filter(b => /^(lat|dcol)$/.test(b.cod));
          c4.forEach(b => { const viz = la.map(q => Math.max(b.x - q.x - q.w, q.x - b.x - b.w)).filter(v => v >= -0.05); enc(Math.min(...viz) >= REF.dobradica.entra, `o caixote das gavetas fica a ${nf(r1(Math.min(...viz)))} mm da lateral: a gaveta bateria na dobradiça, que entra ${REF.dobradica.entra} mm`); });
          if (c4.length && R.p.estante && R.led) enc(Math.min(...bz.map(b => b.z)) - Math.max(...bx.filter(b => b.cod === 'fundo').map(b => b.z + b.d)) >= REF.led.fio, `o caixote das gavetas não deixa ${REF.led.fio} mm atrás para os fios do LED`), enc(Math.min(...bx.filter(b => b.cod === 'get').map(b => b.z)) - Math.max(...bx.filter(b => b.cod === 'fundo').map(b => b.z + b.d)) >= REF.led.furoFio, 'o espelho de trás do caixote tapa o furo dos fios do LED'); }
        (rm.gis || []).forEach(x => { const w = x.andar.w - 2 * x.rl - 2 * t, tem = (c, a, b) => lst(c).some(q => perto(q.L, a) && perto(q.C, b) || perto(q.L, b) && perto(q.C, a));   // gaveteiro de dentro 
          enc((x.andar.gtira ? tem('gtf', w, 100) && tem('gtt', w, 100) : tem('git', w, x.dg)) && tem('gil', x.hg, x.dg) && tem('gef', x.hg, x.rl) && tem('get', x.hg, x.rl), `as peças do gaveteiro interno não fecham com o vão de ${nf(x.andar.w)} mm`); }); }

      // 3. encaixe: duas peças nunca no mesmo lugar
      for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const e = EIXOS.map(([k, d]) => entra(bx[i], bx[j], k, d));
        if (rasgoOk(rm, bx[i], bx[j], e)) continue;
        enc(!e.every(v => v > 0.55), `${nomeDe(bx[i].cod)} e ${nomeDe(bx[j].cod)} ocupam o mesmo lugar (${nf(Math.min(...e))} mm a mais)`); }

      G.encaixe.medi.push(`${m}${bx.length} peças montadas, comparadas duas a duas`);

      // 4 e 5. gaveta: mede o vão com a trena, compara com o manual, e puxa a gaveta para fora
      { const c = o.corredica || {}, oc = c.tipo === 'oculta', digOc = c.intOc != null ? +c.intOc : c.folgaOc != null && +c.folgaOc !== 10 ? +c.folgaOc + 2 * t : REF.oculta.dentro;
        const pede = oc ? digOc : c.folga != null ? +c.folga : REF.tele.lado, manual = oc ? REF.oculta.dentro : REF.tele.lado, menos = oc ? (c.menosComp != null ? +c.menosComp : REF.oculta.menos) : 0, gs = gavetas(bx), ja = new Set(), trilhos = root.DESENHO3D.caixas(rm, true).filter(b => b.c === 0x6f7780);
        if (medido) ; else if (gs.length && Math.abs(pede - manual) > 0.01) avisos.push(`${m}a folga da corrediça foi digitada à mão (${nf(pede)} mm; o normal é ${nf(manual)}). Confira no manual da corrediça que você comprou.`);
        else if (gs.length && oc && c.ficha !== 'blumT') avisos.push(`${m}corrediça oculta sem marca escolhida: usei a medida da Blum. Confira no manual da que você comprar se ela também pede ${REF.oculta.dentro} mm.`);
        gs.forEach((q, i) => { const nm = `gaveta ${i + 1}`, ls = q.filter(b => b.cod === 'glat').sort((a, b) => a.x - b.x), e = ls[0], d = ls[1]; if (!d) { gav(false, `${nm} sem as duas laterais`); return; }
          const fixas = bx.filter(b => !b.bloco && !/^(fundo|gi[lt]|ge[ft]|gt[ft]|gpr)$/.test(b.cod) && !b.porta && entra(b, e, 'y', 'h') > 5 && entra(b, e, 'z', 'd') > 5);
          let esq = Math.min(...fixas.filter(b => b.x + b.w <= e.x + 0.6).map(b => e.x - b.x - b.w)), dir = Math.min(...fixas.filter(b => b.x >= d.x + d.w - 0.6).map(b => b.x - d.x - d.w)); const larg = d.x + d.w - e.x;
          if (q.some(b => b.interno)) { const tot = esq + larg + dir, calco = rm.pecas.filter(x => x.cod === 'gef').flatMap(x => [x.L, x.C]), trav = rm.pecas.filter(x => /^(git|gtf)$/.test(x.cod)).flatMap(x => [x.L, x.C]);   // gaveteiro de dentro: vão = vão do móvel - 2 calços - 2 laterais dele, e tem que haver travessa dessa medida
            // dois caixotes com recuos diferentes no mesmo móvel: vale a medida do caixote desta gaveta, entre as laterais dele (alarme falso achado em 26/12)
            const gl = bx.filter(b => b.cod === 'gil' && entra(b, e, 'y', 'h') > 5 && entra(b, e, 'z', 'd') > 5), ge = Math.max(...gl.filter(b => b.x + b.w <= e.x + 0.6).map(b => b.x + b.w)), gd = Math.min(...gl.filter(b => b.x >= d.x + d.w - 0.6).map(b => b.x));
            const w = calco.map(c => tot - 2 * c - 2 * t).filter(v => v > larg && trav.some(x => perto(x, v)) && (!isFinite(gd - ge) || perto(gd - ge, v))).sort((x, y) => x - y)[0]; if (calco.length) { gav(!!w, `${nm}: nenhuma travessa do gaveteiro interno fecha com o vão`); if (w) esq = dir = (w - larg) / 2; } }
          const vao = r1(esq + larg + dir), dentro = r1(larg - e.w - d.w), folga = r1((vao - larg) / 2 * 100) / 100, x = `${nm}: `;
          if (oc) gav(vao - dentro >= pede - 0.05 && vao - dentro <= pede + REF.oculta.sobra + 0.05, `${x}medi ${nf(dentro)} mm por dentro num vão de ${nf(vao)}. A corrediça oculta pede ${nf(vao - pede)}`);
          else gav((vao - larg) / 2 >= pede - 0.05 && (vao - larg) / 2 <= pede + REF.tele.sobra + 0.05, `${x}medi ${nf(folga)} mm de folga de cada lado, e a corrediça pede ${nf(pede)}`);
          gav(REF.compr.some(v => perto(v, e.d + menos)), `${x}caixa com ${nf(e.d)} mm de comprimento, e não existe corrediça para ela`);
          gav(q.filter(b => /^(gfr|cavT)$/.test(b.cod)).length === 2 && q.some(b => b.cod === 'gfun'), `${x}falta a frente, a traseira ou o fundo da caixa`);
          // fundo da gaveta: tem que estar preso em alguma coisa, e na oculta na altura do manual
          { const f = q.find(b => b.cod === 'gfun'), lad = q.filter(b => /^(gfr|cavT)$/.test(b.cod)), rg = [e, d].concat(lad).map(b => ({ b, r: (pecaDe(rm, b) || {}).rasgo })).filter(k => k.r);
            if (f) { const emb = perto(f.y + f.h, e.y), lar = perto(f.w, larg), entraL = Math.min(e.x + e.w - f.x, f.x + f.w - d.x);
              if (oc) gav(perto(f.y - e.y, c.rebaixo != null ? +c.rebaixo : REF.rasgo.oculta), `${x}fundo a ${nf(f.y - e.y)} mm da borda da lateral, e o trilho pede ${nf(c.rebaixo != null ? +c.rebaixo : REF.rasgo.oculta)}`);
              if (rg.length) { gav(entraL >= REF.rasgo.entra - 0.05, `${x}o fundo entra só ${nf(entraL)} mm no rasgo das laterais`);
                rg.forEach(k => gav(k.b.cod === 'cavT' || k.r.y >= REF.rasgo.aba - 0.05, `${x}rasgo a ${nf(k.r.y)} mm da borda de baixo: a beirada quebra`)); gav(rg.filter(k => k.b.cod === 'glat').length === 2, `${x}rasgo só numa das laterais`);
                lad.forEach(b => gav(Math.min(f.z + f.d - b.z, b.z + b.d - f.z) >= REF.rasgo.entra - 0.05 || oc, `${x}o fundo não chega no rasgo da frente ou da traseira`));
                if (!oc) { const cen = trilhos.filter(b => Math.abs(b.x - e.x) < 40 && b.y + b.h / 2 > e.y && b.y + b.h / 2 < e.y + e.h).map(b => b.y + b.h / 2 - e.y); cen.forEach(v => gav(v - (rg[0].r.y + rg[0].r.larg) >= REF.rasgo.parafuso, `${x}o parafuso da corrediça cai em cima do rasgo`)); }
              } else gav(emb && lar || perto(f.x, e.x + e.w) && perto(f.x + f.w, d.x), `${x}o fundo não encosta nas laterais`);
              const v = nf(f.h); if (!ja.has('f' + v)) { ja.add('f' + v); G.gaveta.medi.push(`${m}fundo de ${v} mm, ${rg.length ? `${nf(entraL)} mm dentro do rasgo` : emb ? 'por baixo da caixa' : 'entre as laterais'}`); } } }
          const txt = oc ? `vão de ${nf(vao)}, gaveta de ${nf(dentro)} por dentro: ${nf(vao - dentro)} mm a menos (o manual pede ${nf(pede)})` : `vão de ${nf(vao)}, caixa de ${nf(larg)}: ${nf((vao - larg) / 2)} mm de cada lado (o manual pede ${nf(pede)})`;
          if (!ja.has(txt)) { ja.add(txt); G.gaveta.medi.push(m + txt); }
          // puxa a gaveta inteira: nada pode estar na frente dela (as portas já estão abertas)
          bx.filter(b => !q.includes(b) && !b.porta).forEach(b => q.forEach(a => abrir(!(entra(a, b, 'x', 'w') > 0.55 && entra(a, b, 'y', 'h') > 0.55 && b.z + b.d > a.z + a.d && b.z < a.z + a.d + e.d), `${x}ao abrir, "${nomeDe(a.cod)}" bate em "${nomeDe(b.cod)}"${b.bloco ? ' da gaveta vizinha' : ''} (${nf(entra(a, b, 'y', 'h'))} mm)`))); });
        if (gs.length) G.abrir.medi.push(`${m}${gs.length} gaveta${gs.length > 1 ? 's puxadas' : ' puxada'} até o fim, uma de cada vez`); }

      // 6. dobradiças
      (rm.portas || []).forEach((d, i) => { porta(d.nd === REF.dobradicas(d.hTot) && d.dy.length === d.nd, `porta ${i + 1}: ${d.nd} dobradiças para ${nf(d.hTot)} mm de altura, e o certo é ${REF.dobradicas(d.hTot)}`);
        const px = p.opt.tamp.usa ? o.tamp.sobra + t + d.x : t + d.x;
        bx.filter(b => b.cod === 'pint' && Math.min(b.x + b.w, px + d.w) - Math.max(b.x, px) > 5).forEach(b => porta(d.dy.every(c => { const y = rm.hRod + d.y + c; return y <= b.y - REF.livreDob + 0.6 || y >= b.y + b.h + REF.livreDob - 0.6; }), `porta ${i + 1}: uma dobradiça cai em cima de uma prateleira`)); });
    });
    (R.altas || []).forEach((d, i) => { const h = d.hTot || d.h, porta = ck('porta', ''); porta(d.nd === REF.dobradicas(h) && d.dy.length === d.nd, `porta alta ${i + 1}: ${d.nd} dobradiças para ${nf(h)} mm de altura, e o certo é ${REF.dobradicas(h)}`); });
    // ferragens compradas × peças montadas
    { const ferr = ck('ferr', ''), pares = {}, tem = {}, n = R.nPil || 1; let dob = 0, dobT = 0;
      (R.mods || [R]).forEach(rm => { const q = rm.mod ? rm.mod.qtd || 1 : 1, c = rm.p.opt.corredica || {}, menos = c.tipo === 'oculta' ? (c.menosComp != null ? +c.menosComp : REF.oculta.menos) : 0;
        root.DESENHO3D.caixas(rm, true).filter(b => b.c === 0x6f7780).forEach(b => { const k = Math.round(b.d + menos); pares[k] = (pares[k] || 0) + q / 2; });   // trilho preso no móvel, um de cada lado
        (rm.portas || []).forEach(d => dob += REF.dobradicas(d.hTot) * q); });
      (R.altas || []).forEach(d => dob += REF.dobradicas(d.hTot || d.h) * n);
      R.ferragens.forEach(f => { if (/^Corrediça/.test(f.item)) { const k = parseInt(f.esp); tem[k] = (tem[k] || 0) + f.qtd; } if (/^Dobradiça/.test(f.item) && !/baú/.test(f.item)) dobT += f.qtd; });
      Object.keys(Object.assign({}, pares, tem)).forEach(k => ferr(perto(pares[k] || 0, tem[k] || 0, 0.01), `corrediça de ${k} mm: o móvel usa ${nf(pares[k] || 0)} par(es) e a lista de compra tem ${nf(tem[k] || 0)}`));
      ferr(dob === dobT, `o móvel usa ${dob} dobradiças e a lista de compra tem ${dobT}`);
      const l = Object.keys(pares).map(k => `${nf(pares[k])} par${pares[k] > 1 ? 'es' : ''} de corrediça de ${k} mm`).concat(dob ? [`${dob} dobradiças`] : []); if (l.length) G.ferr.medi.push(l.join(', ')); }
    // frestas entre todas as portas e frentes à vista, também entre módulos
    { const fr = root.DESENHO3D.caixas(R, false).filter(b => b.frente && !b.tampa), porta = ck('porta', ''); let menor = Infinity;
      fr.forEach((a, i) => fr.slice(i + 1).forEach(b => { if (entra(a, b, 'z', 'd') < 0.5) return; const v = Math.max(-entra(a, b, 'x', 'w'), -entra(a, b, 'y', 'h')); menor = Math.min(menor, v); porta(v >= REF.fresta, `duas portas ou frentes com só ${nf(v)} mm de fresta entre elas`); }));
      if (fr.length) G.porta.medi.push(`${fr.length} porta${fr.length > 1 ? 's e frentes' : ' ou frente'}${menor < Infinity ? `, separadas por pelo menos ${nf(menor)} mm (com o puxador)` : ''}`); }
    { const g = aberturas(R), ok = ck('giro', ''); if (g.portas) { for (let i = 0; i < g.portas; i++) ok(true, ''); g.costas.forEach(() => ok(true, ''));
      g.raspa.forEach(q => ok(false, `${q.juntas ? 'duas portas de costas uma para a outra raspam ao abrir juntas' : 'uma porta raspa na vizinha ao abrir'}: a fresta é de ${nf(q.vao)} mm e a dobradiça pede ${nf(q.pede)}`));
      G.giro.medi.push(`${g.portas} porta${g.portas > 1 ? 's abertas' : ' aberta'} até ${REF.giro.max}°, uma de cada vez`); if (g.costas.length) { const m = Math.min(...g.costas.map(q => q.ang)); G.giro.medi.push(`${g.costas.length} par${g.costas.length > 1 ? 'es' : ''} de portas de costas uma para a outra: abertas juntas, vão até ${m}°`); } } }
    // estante da sala: as caixas ficam juntas, sem uma entrar na outra, dentro do espaço da sala, com o vão da TV e a altura do buffet que foram pedidos
    if (R.p.estante && R.pos) { const e = R.p.estante, fora = ck('fora', ''), enc = ck('encaixe', ''), v = R.pos.map(q => { const b = montar(q.r), a = k => Math.min(...b.map(x => x[k])), z = (k, d) => Math.max(...b.map(x => x[k] + x[d])); return { n: q.r.mod.nome, q, x: q.x + a('x'), w: z('x', 'w') - a('x'), y: q.y + a('y'), h: z('y', 'h') - a('y'), d: z('z', 'd') + (q.r.emb ? 0 : q.r.tf) }; });
      v.forEach((a, i) => { fora(a.x >= e.folgaL / 2 - 0.05 && a.x + a.w <= e.larg - e.folgaL / 2 + 0.05 && a.y >= -0.05 && a.y + a.h <= e.alt - e.folgaT + 0.05, `${a.n}: não cabe no espaço de ${nf(e.larg)} × ${nf(e.alt)} mm com a folga escolhida`); fora(a.d <= e.prof + 1.1, `${a.n}: ${nf(a.d)} mm de profundidade com a porta, e o pedido é ${nf(e.prof)}`);
        v.slice(i + 1).forEach(b => enc(!(entra(a, b, 'x', 'w') > 0.55 && entra(a, b, 'y', 'h') > 0.55), `${a.n} e ${b.n} ocupam o mesmo lugar`)); });
      // encontro das caixas (Klaus 26/12): a base de cima e o tampo de baixo são iguais, os dois de ponta a ponta
      // caixas fechadas por dentro (Klaus 26/12): em todas, a lateral vai inteira e o tampo e a base ficam entre as duas laterais
      if (R.p.opt.caixaDentro) v.forEach(a => { const b = montar(a.q.r), l = b.filter(x => x.cod === 'lat').sort((x, y) => x.x - y.x), f = l.length === 2 && ['tampo', 'base'].every(c => { const k = b.find(x => x.cod === c); return k && perto(k.x, l[0].x + l[0].w) && perto(k.x + k.w, l[1].x); }), alt = b.find(x => x.cod === 'tampo'), bas = b.find(x => x.cod === 'base');
        enc(f && l.every(k => perto(k.y, bas.y) && perto(k.y + k.h, alt.y + alt.h)), `${a.n}: o tampo ou a base não está entre as laterais, e a ponta da chapa aparece de lado`); });
      // fundo das caixas de baixo (Klaus 26/12): quem escolheu por dentro tem o fundo entre as laterais, sem borda aparecendo de lado
      v.forEach(a => { if (!a.q.r.p.opt.fundo.auto) return; const b = montar(a.q.r), l = b.filter(x => x.cod === 'lat').sort((x, y) => x.x - y.x), f = b.find(x => x.cod === 'fundo'); enc(f && l.length === 2 && perto(f.x, l[0].x + l[0].w) && perto(f.x + f.w, l[1].x) && f.z >= l[0].z - 0.05 && f.d >= 13.5, `${a.n}: o fundo não está por dentro da caixa, entre as laterais`); });
      if (!R.p.opt.caixaDentro && R.p.opt.baseFora) v.filter(a => a.q.r.mod.parte !== 'baixo').forEach(a => { const px = (q, c) => { const b = montar(q.q.r).find(x => x.cod === c); return [q.q.x + b.x, b.w, q.q.y + b.y, b.h]; }, k = px(a, 'base'), b = v.find(q => q !== a && q.q.r.mod.grupo === a.q.r.mod.grupo && perto(px(q, 'tampo')[2] + px(q, 'tampo')[3], k[2], 1.1)); enc(b && perto(px(b, 'tampo')[0], k[0]) && perto(px(b, 'tampo')[1], k[1]), `${a.n}: a base não fica igual ao tampo da caixa de baixo, e a emenda aparece diferente`); });
      v.filter(a => a.q.r.mod.parte === 'baixo').forEach(a => fora(perto(a.y + a.h + real1(R, R.p.opt.t), e.buffet, 1.1), `${a.n}: o buffet fica a ${nf(a.y + a.h + real1(R, R.p.opt.t))} mm do chão, e o pedido é ${nf(e.buffet)}`));
      const tv = v.find(a => a.q.r.mod.grupo === 'tv' && a.q.r.mod.parte === 'meio'); if (tv) { const b = montar(tv.q.r), l = b.filter(x => x.cod === 'lat').sort((x, y) => x.x - y.x), bs = b.find(x => x.cod === 'base'), tp = b.find(x => x.cod === 'tampo'), w = l[1].x - l[0].x - l[0].w, h = tp.y - bs.y - bs.h; fora(w >= e.tvL - 2.1 && perto(h, e.tvA, 2.1), `o vão da TV mede ${nf(w)} × ${nf(h)} mm, e o pedido é ${nf(e.tvL)} × ${nf(e.tvA)}`); G.fora.medi.push(`vão da TV de ${nf(w)} × ${nf(h)} mm`); } }
    // 7. fita e corte
    { const fita = ck('fita', ''), f = R.p.opt.fita; R.pecas.forEach(x => { fita(perto(x.L - x.cL, f * x.menos, 0.06) && perto(x.C - x.cC, f * x.mais, 0.06), `${x.id} ${x.nome}: o corte não é a medida final menos a fita`);
        if (/^(porta|frente|gfi)$/.test(x.cod)) fita(x.mais === 2 && x.menos === 2, `${x.id} ${x.nome}: sem fita nos 4 lados`); }); G.fita.medi.push(`${R.pecas.length} tipos de peça, fita de ${nf(f)} mm`); }
    // 8. plano de corte
    plano(R.pecas, R.chapas, ck('chapa', '')); G.chapa.medi.push(`${R.pecas.reduce((s, x) => s + x.qtd, 0)} peças em ${R.chapas.reduce((s, e) => s + e.chapas.length, 0)} chapa(s)`);
    const grupos = GRUPOS.map(([id]) => G[id]).filter(g => g.n), falhas = [].concat(...grupos.map(g => g.falhas.map(txt => ({ grupo: g.id, nome: g.nome, txt }))));
    return { ok: !falhas.length, total: grupos.reduce((s, g) => s + g.n, 0), grupos, falhas, avisos };
  }
  // plano de corte de vários móveis juntos
  function conferirPlano(pecas, chapas) { const f = []; let n = 0; plano(pecas, chapas, (c, txt) => { n++; if (!c && !f.includes(txt)) f.push(txt); }); return { ok: !f.length, total: n, falhas: f }; }

  // número da conferência: muda se qualquer peça, fita, cor ou ferragem mudar. O do papel tem que ser igual ao da tela.
  function numero(R) {
    const l = R.pecas.map(x => [x.nome, x.L, x.C, x.cL, x.cC, x.esp, x.qtd, x.mais, x.menos, x.corTxt].join('|')).concat(R.ferragens.map(f => [f.item, f.qtd, f.esp].join('|'))).sort().join('\n');
    let h = 2166136261; for (let i = 0; i < l.length; i++) { h ^= l.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) { s += A[h & 31]; h >>>= 5; } return s.slice(0, 3) + '-' + s.slice(3);
  }
  const foto = R => ({ num: numero(R), pecas: R.pecas.map(x => ({ nome: x.nome, cod: x.cod, L: x.L, C: x.C, esp: x.esp, qtd: x.qtd })), ferragens: R.ferragens.map(f => ({ item: f.item, qtd: f.qtd, un: f.un, esp: f.esp })) });

  // em que partes do móvel uma mudança mexeu (e em quais não mexeu)
  const PARTES = [['Caixa', /^(lat|tampo|base|fundo|dcol|tira|fo)/], ['Prateleiras e divisórias', /^(prat|pint|div|gpr)/], ['Gavetas', /^(frente|gfi|gl|gf|gi|ge|gt|cav[GTHV])/], ['Portas', /^(porta|cav[CF])/], ['Baú', /^bau/], ['Tamponamento', /^tamp$/], ['Rodapé e base solta', /^(rodape|bs)/], ['Gabaritos', /^gab/]];
  const parteDe = c => (PARTES.find(([, re]) => re.test(c || '')) || ['Outras peças'])[0];
  function impacto(a, b) {
    const q = R => { const g = {}; R.pecas.forEach(x => { const k = parteDe(x.cod); (g[k] = g[k] || []).push([x.L, x.C, x.esp, x.qtd].join('x')); }); Object.keys(g).forEach(k => g[k] = g[k].sort().join()); const c = R.ferragens.filter(f => /^(Corrediça|Dobradiça)/.test(f.item)).map(f => f.item + f.qtd + f.esp).sort().join(); if (c) g['Corrediças e dobradiças'] = c; return g; };
    const A = q(a), B = q(b), ks = [...new Set(Object.keys(A).concat(Object.keys(B)))]; return { mexeu: ks.filter(k => A[k] !== B[k]), igual: ks.filter(k => A[k] === B[k]) };
  }
  root.SEGURANCA = { txtGiro, aberturas, giro, conferir, conferirPlano, numero, foto, impacto, REF, GRUPOS };
})(typeof window !== 'undefined' ? window : globalThis);
