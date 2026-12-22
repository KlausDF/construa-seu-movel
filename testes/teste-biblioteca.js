// TESTE DA BIBLIOTECA (código TB-BIB) – regras REG-BIB do app Construa seu Móvel.
// Roda: node testes/teste-biblioteca.js [variações por modelo, padrão 150]
// Em partes, ao mesmo tempo: SO=criado,buffet node testes/teste-biblioteca.js (SO=zero roda só o Montar do zero).
// Todo modelo novo só entra na biblioteca se este teste passar com 0 falhas.
const vm = require('vm'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const ctx = { console, process, Math }; vm.createContext(ctx);
['calc.js', 'modelos.js', 'desenho.js', 'desenho3d.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(raiz, f), 'utf8'), ctx));
const appJs = fs.readFileSync(path.join(raiz, 'app.js'), 'utf8');
const consertos = new Set([...appJs.matchAll(/^\s{4}(\w+): \(\) =>/gm)].map(m => m[1]));
ctx.require_dump = p => fs.writeFileSync('/tmp/falha.json', JSON.stringify(p)); ctx.CONSERTOS = consertos; ctx.NVAR = +process.argv[2] || 150;
vm.runInContext(`
const falhas = [], idsSemConserto = new Set(); let checks = 0, varTestadas = 0, varBloq = 0;
const ok = (c, txt) => { checks++; if (!c) falhas.push(txt); };
const calc = p => MOVEL.ehMulti(p) ? MOVEL.calcProjeto(p) : MOVEL.calcular(p);
const temGaveta = R => R.ferragens.some(f => /Corrediça/.test(f.item));
// num projeto com módulos, o alerta de um módulo é consertado abrindo o módulo (botão "Abrir esse módulo"): confere o alerta original dele
const alertasSemConserto = R => {
  const doMod = R.mods ? R.mods.flatMap(m => m.alertas) : [], nomes = R.mods ? R.mods.map(m => m.mod.nome + ': ') : [];
  const proj = R.alertas.filter(a => !(a.fix === null && nomes.some(n => a.txt.startsWith(n))));
  return doMod.concat(proj).filter(a => !a.fix || !CONSERTOS.has(a.id));
};
let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const pick = a => a[Math.floor(rnd() * a.length)];

// R20 (Klaus 22/12): plano de corte conferido à parte: toda peça, na quantidade certa e na medida de corte, dentro da chapa, com a serra de 4 mm entre elas, e nenhuma sobra em cima de peça
function planoOk(nome, pecas, chapas) { const CH = chapas.ch, cont = {}, ig = (a, b) => Math.abs(a - b) < 0.05;
  chapas.forEach(E => E.chapas.forEach(c => c.pecas.forEach((a, i) => { const pc = pecas.find(x => x.id === a.id); cont[a.id] = (cont[a.id] || 0) + 1;
    ok(pc && pc.esp === E.esp && (ig(a.w, pc.cL) && ig(a.h, pc.cC) || ig(a.w, pc.cC) && ig(a.h, pc.cL)), nome + ': plano de corte: ' + a.id + ' com medida ou espessura diferente da lista');
    ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= (c.meia ? CH.L / 2 : CH.L) + 0.01 && a.y + a.h <= CH.C + 0.01, nome + ': plano de corte: ' + a.id + ' fora da chapa');
    c.pecas.slice(i + 1).forEach(b => ok(Math.max(Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w), Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h)) >= 4 - 0.01, nome + ': plano de corte: sem os 4 mm da serra entre ' + a.id + ' e ' + b.id));
    (c.sobras || []).forEach(q => ok(!(Math.min(q.x + q.w, a.x + a.w) - Math.max(q.x, a.x) > 0.5 && Math.min(q.y + q.h, a.y + a.h) - Math.max(q.y, a.y) > 0.5), nome + ': plano de corte: sobra em cima da peça ' + a.id)); })));
  pecas.forEach(x => ok(cont[x.id] === x.qtd, nome + ': plano de corte: ' + (cont[x.id] || 0) + ' de ' + x.qtd + ' da peça ' + x.id)); }

function regras(nome, R, padrao) {
  // R1: nenhum alerta vermelho sem "corrigir para mim"
  alertasSemConserto(R).forEach(a => { idsSemConserto.add(a.id); ok(false, nome + ': alerta sem "corrigir para mim" (' + a.id + '): ' + a.txt); });
  if (padrao) ok(!R.alertas.length, nome + ': o modelo pronto abre com alerta: ' + R.alertas.map(a => a.txt).join(' / '));
  if (R.alertas.length) return;
  // R2: o teste completo do móvel (encaixe, gavetas, portas, fita, chapa, plano de corte)
  const v = MOVEL.verificar(R); checks += v.total; v.falhas.forEach(f => falhas.push(nome + ': ' + f.txt));
  // R7: cores por parte (caixa por fora, dentro, portas, frentes de gaveta); plano de corte e fita separados por cor
  { const C = MOVEL.coresDe(R.p.opt); R.pecas.forEach(x => ok(!!x.corTxt, nome + ': ' + x.id + ' sem cor'));
    if (C.duas) { R.pecas.forEach(x => { const k = x.cod || '', devia = /^(porta|cavC|cavF)$/.test(k) ? 'frente' : /^(frente|cavG|cavT|cavH|cavV)$/.test(k) ? 'gaveta' : k === 'tamp' ? (C.tamp ? 'frente' : 'caixa') : /^(rodape|bsF|bsT|bsLE|bsLD)$/.test(k) ? (C.rod ? 'frente' : 'caixa') : /^(lat|tampo|base|tira|bauT|bauF)$/.test(k) || k === 'fundo' && (x._r || R).p.opt.forro && (x._r || R).p.opt.forro.usa || k === 'rodapeT' && (x._r || R).p.opt.costas ? 'caixa' : 'dentro'; ok(x.corK === devia && x.corTxt === C[devia].txt, nome + ': ' + x.id + ' ' + x.nome + ' na cor errada (' + x.corK + ', devia ser ' + devia + ')'); });
      R.chapas.forEach(e => e.chapas.forEach(c => c.pecas.forEach(q => { const pc = R.pecas.find(x => x.id === q.id); ok(pc && pc.corTxt === e.cor, nome + ': ' + q.id + ' na chapa da cor errada'); })));
      const ftot = Object.values(R.fitaC || {}).reduce((s, l) => s + Object.values(l).reduce((a, e) => a + Object.values(e).reduce((b, v) => b + v, 0), 0), 0), f0 = Object.values(R.fita).reduce((a, e) => a + Object.values(e).reduce((b, v) => b + v, 0), 0);
      ok(Math.abs(ftot - f0) < 1, nome + ': fita por cor (' + ftot + ') diferente do total (' + f0 + ')'); } }
  // R11: o 3D pinta cada peça com a cor dela (Klaus 19/12: o fundo do baú não seguia "Por dentro: igual à caixa"). Confere fechado e aberto.
  { const CO = DESENHO3D.CORES; (R.mods || [R]).forEach(rm => [false, true].forEach(ab => DESENHO3D.caixas(rm, ab).filter(b => b.cod).forEach(b => {
      const pc = rm.pecas.find(x => x.cod === b.cod);
      ok(pc, nome + ': o 3D mostra ' + b.cod + ', que não está na lista de peças');
      if (pc) ok(b.c === (CO[pc.corTipo] || CO.Branco), nome + ': no 3D, ' + pc.id + ' ' + pc.nome + ' não está na cor da peça (' + pc.corTxt + ')');
      // R12: o 3D tem a mesma medida de alguma peça da lista com esse código (desenho e corte batem)
      if (pc && !/^(porta|tampo)$/.test(b.cod)) { const m = [b.w, b.h, b.d].sort((x, y) => x - y), bate = rm.pecas.filter(x => x.cod === b.cod).some(x => { const q = [x.L, x.C, x.esp].sort((u, v) => u - v); return q.every((v, i) => Math.abs(v - m[i]) < 1.1); });
        ok(bate, nome + ': no 3D, ' + b.cod + ' mede ' + m.map(v => Math.round(v * 10) / 10).join(' × ') + ', diferente da lista de peças (' + rm.pecas.filter(x => x.cod === b.cod).map(x => x.L + ' × ' + x.C + ' × ' + x.esp).join(' / ') + ')'); } }))); }
  // R18: gaveta pronta com frente aplicada (Klaus 22/12): no 3D toda gaveta tem a caixa completa, a caixa não passa da frente do móvel, cabe até o fundo, e a frente (ou o calço da cava) só encosta nela por fora
  (R.mods || [R]).forEach(rm => { const bs = DESENHO3D.caixas(rm, true), nq = c => bs.filter(b => b.cod === c).length, gs = (rm.gavs || []).filter(d => d.cor && d.bw), cav = gs.filter(d => d.cavT).length, em = rm.p.opt.frentes === 'embutidas';
    ok(nq('glat') === 2 * gs.length && nq('gfun') === gs.length && nq('gfr') + nq('cavT') === 2 * gs.length && nq('cavT') === cav, nome + ': no 3D, falta peça na caixa da gaveta');
    gs.forEach((d, i) => { const q = nome + ': gaveta ' + (i + 1), rec = d.recuo - (d.cavT ? rm.t : 0); ok((d.cl || d.cor) + d.recuo <= rm.Din + 0.01, q + ': a caixa não cabe na profundidade');
      ok(rec >= (d.g.andar.interno || em ? d.eF : 0) - 0.01, q + ': a frente aplicada não tem lugar na frente da caixa'); });
    ['frente', 'gfi'].forEach(c => bs.filter(b => b.cod === c).forEach(f => { const cx = bs.filter(b => b.bloco && b.bloco.sol === 0 && /^(glat|gfr|gfun|cavT)$/.test(b.cod) && Math.abs(b.bloco.c[0] - f.bloco.c[0]) < 1 && b.bloco.c[1] > f.y && b.bloco.c[1] < f.y + f.h && Math.abs(b.bloco.c[2] - f.bloco.c[2]) < 1), fim = Math.max(...cx.map(b => b.z + b.d)), vao = f.z - fim;
      ok(cx.length >= 5 && f.bloco.sol > 0 && (Math.abs(vao) < 0.1 || Math.abs(vao - rm.t) < 0.1 && bs.some(b => b.cod === 'cavG')), nome + ': no 3D, a frente aplicada não encosta na caixa por fora (vão ' + vao + ')'); })); });
  // R14: filete da frente (Klaus 22/12): com forro, nenhuma peça de dentro chega a menos de 1 cm da borda da frente no 3D, e o forro para exatamente nela
  (R.mods || [R]).filter(rm => rm.forro).forEach(rm => { const fr = DESENHO3D.caixas(rm, false).filter(b => /^(foLat|foHor|prat|div|pint)$/.test(b.cod || ''));
    ok(fr.length && fr.every(b => Math.abs(b.z + b.d - (rm.Dcx - 10)) < 0.6), nome + ': com forro, peça de dentro fora do filete de 1 cm'); });
  // R13: nenhum texto encavalado no 2D (Klaus 19/12): texto em cima de texto, de linha ou de medida, nem medida em cima de medida.
  // Confere a tela (portas fechadas e abertas) e as figuras do manual, com a folga das linhas grossas do celular.
  { const figs = [], esc = (f, mh) => Math.min(182 / (f.w - f.x0), mh / (f.h - f.y0));
    [false, true].forEach(ab => { DESENHO.DES.abertas = ab; figs.push(['tela' + (ab ? ', portas abertas' : ''), DESENHO.vistas(R), 0]); const fp = DESENHO.vistas(R); figs.push(['PDF' + (ab ? ', portas abertas' : ''), fp, esc(fp, 90)]); }); DESENHO.DES.abertas = false;
    (R.mods || [R]).forEach(rm => Object.keys(DESENHO.FIGS).forEach(k => { let f = null; try { f = DESENHO.FIGS[k](rm, 0); } catch (e) { f = null; } if (f && f.items) figs.push(['manual, figura ' + k, f, esc(f, 62)]); }));
    figs.forEach(([q, f, s]) => { DESENHO.arrumar(f, s); const e = DESENHO.encavalados(f, s); checks++; if (e.length) falhas.push(nome + ': ' + q + ': ' + e.slice(0, 3).join(' || ') + (e.length > 3 ? ' (+' + (e.length - 3) + ')' : '')); }); }
  // R16: medida de cada gaveta e de cada vão (Klaus 22/12): toda frente de gaveta e todo vão à vista têm a medida escrita dentro deles, igual à da lista de corte
  { const pd = 0.6, t2 = v => String(Math.round(v * 10) / 10).replace('.', ',');
    (R.mods || [R]).forEach(rm => { [false, true].forEach(ab => [0, 1].forEach(pdf => { DESENHO.DES.abertas = ab; const f = DESENHO.vistas(rm), s = pdf ? Math.min(182 / (f.w - f.x0), 70 / (f.h - f.y0)) : 0; DESENHO.arrumar(f, s);
        const q = nome + ': medida no desenho' + (pdf ? ' do PDF' : '') + (ab ? ', portas abertas' : ''), md = f.items.filter(i => i.med);
        (rm.gavs || []).filter(d => !d.sem && (ab || !d.g.andar.interno) && (!s || d.fw * s > 6 && d.fh * s > 3)).forEach(d => ok(md.some(i => i.md === d && i.s.includes(t2(d.fh)) && f.items.some(x => x.k === 'r' && Math.abs(x.w - d.fw) < pd && Math.abs(x.h - d.fh) < pd && i.x > x.x && i.x < x.x + x.w && i.y > x.y && i.y < x.y + x.h)), q + ': gaveta ' + d.fw + ' × ' + d.fh + ' sem a medida dentro dela'));
        // o código P dentro da gaveta é o da peça com a medida dela (há gavetas com 1 mm de diferença)
        md.filter(i => i.med === 'gav').forEach(i => { const d = i.md, X = i.md.fx + rm.sob + rm.t, Y = d.fy + rm.hRod; f.items.filter(x => x.pc && x.x > X && x.x < X + d.fw && x.y > Y && x.y < Y + d.fh).forEach(x => { const pc = rm.pecas.find(k => k.id === x.s); if (pc && pc.cod === 'frente') ok(Math.abs(pc.L - Math.max(d.fw, d.fh)) < 0.11 && Math.abs(pc.C - Math.min(d.fw, d.fh)) < 0.11, q + ': gaveta ' + d.fw + ' × ' + d.fh + ' com o código de outra peça (' + pc.id + ' ' + pc.L + ' × ' + pc.C + ')'); }); });
        // no papel, gaveta ou vão com menos de 3 mm de altura (ou 6 mm de largura) fica só na tabela: a letra não daria para ler
        MOVEL.vaosDe(rm).filter(v => (ab || !v.porta) && (!s || v.larg * s > 6 && v.alt * s > 3)).forEach(v => ok(md.some(i => i.med === 'vao' && Math.abs(i.md.x - v.x) < pd && Math.abs(i.md.y0 - v.y0) < pd && i.s.includes(t2(v.alt))), q + ': vão ' + v.larg + ' × ' + v.alt + ' sem medida')); })); });
    DESENHO.DES.abertas = false; const m = MOVEL.medidasDentro(R), nG = (R.mods || [R]).reduce((s, rm) => s + (rm.gav || []).reduce((a, g) => a + g.gavs.length, 0), 0);
    ok(m.gav.length === nG && m.gav.every(g => (!g.frente || g.id) && g.dentro.every(v => v > 0)), nome + ': tabela de medidas das gavetas incompleta (' + m.gav.length + ' de ' + nG + ')'); }
  // R9: puxador (Klaus 18/12): perfil em cima desconta a altura da porta; perfil na lateral desconta a largura, do lado oposto à dobradiça; comum ou nenhum não desconta nada
  { const o = R.p.opt; (R.portas || []).forEach((d, i) => { const w = d.wc || d.w, pf = o.puxador.tipo === 'perfil' ? o.puxador.h : d.cavPos === 'lado' ? d.cav : 0, lado = pf && (o.puxador.pos === 'lado' || d.cavPos === 'lado');
      ok(lado ? (Math.abs(w + pf - d.w) < 0.6 && d.h === d.hTot) : (w === d.w && Math.abs(d.h + pf - d.hTot) < 0.6), nome + ': porta ' + (i + 1) + ' com o perfil (' + (o.puxador.tipo) + (lado ? ' na lateral' : '') + ') na medida errada: ' + w + ' × ' + d.h + ' de ' + d.w + ' × ' + d.hTot);
      ok(R.pecas.some(x => x.cod === 'porta' && (Math.abs(x.L - w) < 0.6 && Math.abs(x.C - d.h) < 0.6 || Math.abs(x.C - w) < 0.6 && Math.abs(x.L - d.h) < 0.6)), nome + ': porta ' + (i + 1) + ' (' + w + ' × ' + d.h + ') não está na lista de corte'); });
    const pf = (R.ferragens || []).find(f => /^Perfil puxador/.test(f.item)), temP = o.puxador.tipo === 'perfil' && ((R.portas || []).length || (R.gavs || []).some(d => !d.g.andar.interno));
    ok(!!pf === !!temP, nome + ': perfil puxador ' + (temP ? 'faltando' : 'sobrando') + ' nas ferragens');
    // R10: puxador passante (Klaus 18/12): não compra puxador; a frente passa da caixa sem mudar a altura do móvel (verificar confere a altura)
    if (o.puxador.tipo === 'passante') { ok(!(R.ferragens || []).some(f => /^(Perfil puxador|Puxador [(]|Ponteira)/.test(f.item) && !/para a tampa/.test(f.item)), nome + ': passante com puxador nas ferragens');
      (R.mods || [R]).forEach(m => { if (m.pasE) ok((m.portas || []).some(d => d.pas > 0) || (m.gavs || []).some(d => d.pas > 0) || (m.portasExt || []).length, nome + ': passante sem nenhuma frente passando da caixa'); }); } }
  // R17: puxador cava reto (Klaus 22/12): não compra puxador; toda porta e gaveta à vista tem a cava, e o 3D mostra as mesmas tiras da lista de corte
  if (R.p.opt.puxador.tipo === 'cava') { ok(!R.ferragens.some(f => /^(Perfil puxador|Puxador [(]|Ponteira)/.test(f.item) && !/para a tampa/.test(f.item)), nome + ': cava com puxador nas ferragens');
    (R.mods || [R]).forEach(rm => { const tem = q => rm.pecas.some(x => x.cod === q.cod && x.corK === (/^cav[GHV]$/.test(q.cod) ? 'gaveta' : 'frente') && [x.L, x.C, x.esp].sort((a, b) => a - b).every((v, i) => Math.abs(v - [q.w, q.h, q.d].sort((a, b) => a - b)[i]) < 0.6));
      ok((rm.portas || []).every(d => d.cav && d.cavS.length === 2) && (rm.gavs || []).every(d => d.g.andar.interno || d.cavS && d.cavT || rm.cava.L && !rm.p.opt.parede && (d.cavL || d.unica && d.lin < d.g.nl - 1)), nome + ': porta ou gaveta sem a cava');
      [false, true].forEach(ab => { const q3 = DESENHO3D.caixas(rm, ab).filter(b => /^cav[HV]$/.test(b.cod)); ok(q3.length === 2 * (rm.gavs || []).filter(d => d.cavL).length && q3.every(tem), nome + ': no 3D, a cava em L não bate com a lista de corte'); });
      DESENHO3D.caixas(rm, true).filter(b => b.porta).forEach(b => ok((b.porta.tiras || []).length === 2 && b.porta.tiras.every(tem), nome + ': no 3D, a cava da porta não bate com a lista de corte')); }); }
  // R19 (Klaus 22/12): conferência separada das contas do calc.js. Monta o móvel peça por peça com as caixas do 3D (que o R12 já amarra à lista de corte) e confere:
  // quantidade de cada peça, nenhuma peça entrando na outra, medidas de fora, tamponamento × caixa × frente, desconto da fita e corrediças
  { const perto = (a, b, t) => Math.abs(a - b) <= (t || 0.6);
    R.pecas.forEach(x => ok(perto(x.L - x.cL, R.p.opt.fita * x.menos, 0.06) && perto(x.C - x.cC, R.p.opt.fita * x.mais, 0.06), nome + ': ' + x.id + ' com o desconto da fita errado'));
    (R.mods || [R]).forEach(rm => { const p = rm.p, o = p.opt, t = o.t, lst = c => rm.pecas.filter(x => x.cod === c), n3 = {}, nl = {}, m = MOVEL.medidasFora(rm);
      const bx = DESENHO3D.caixas(rm, true).filter(b => b.cod && !b.casa).map(b => Object.assign({}, b, { z: b.z - (b.gav || 0) }));   // gaveta fechada
      bx.forEach(b => n3[b.cod] = (n3[b.cod] || 0) + 1); rm.pecas.filter(x => !/^(gab.*|tira|gi[lt]|ge[ft]|gt[ft]|gpr|cav[CF])$/.test(x.cod || '')).forEach(x => nl[x.cod] = (nl[x.cod] || 0) + (x.qtdMod || x.qtd));
      Object.keys(Object.assign({}, n3, nl)).forEach(c => { if (c !== 'porta' || !rm.portasExt) ok((n3[c] || 0) === (nl[c] || 0), nome + ': ' + c + ': ' + (n3[c] || 0) + ' no 3D e ' + (nl[c] || 0) + ' na lista de corte'); });
      const vai = (a, d, l) => Math.max(...l.map(b => b[a] + b[d])) - Math.min(...l.map(b => b[a])), corpo = bx.filter(b => !/^(frente|porta|gfi|cav.|bauT|tamp)$/.test(b.cod));
      ok(perto(vai('x', 'w', corpo), p.L - 2 * (o.tamp.usa ? o.tamp.sobra : 0)), nome + ': largura das peças montadas diferente da pedida');
      ok(perto(vai('z', 'd', corpo), p.P - (o.tamp.usa ? o.tamp.sobra : 0) - (rm.bau ? rm.bau.pega : 0)), nome + ': profundidade das peças montadas diferente da pedida');
      const topo = Math.max(...bx.map(b => b.y + b.h)); ok(topo <= p.A + 0.6 && topo >= p.A - (rm.portasExt ? rm.hPasC || 0 : 0) - (rm.hPasC ? t / 2 + 1.5 : 0) - 0.6, nome + ': altura das peças montadas (' + Math.max(...bx.map(b => b.y + b.h)) + ') diferente da pedida (' + p.A + ')');
      const tm = lst('tamp')[0], T3 = bx.find(b => b.cod === 'tamp'), fr = bx.filter(b => /^(frente|porta)$/.test(b.cod));
      if (o.tamp.usa) { ok(tm && perto(T3.w, vai('x', 'w', corpo) + 2 * o.tamp.sobra) && [tm.L, tm.C].some(v => perto(v, T3.w)) && [tm.L, tm.C].some(v => perto(v, T3.d)), nome + ': tamponamento com a largura errada');
        if (!m.tm.rec && o.tamp.fr && fr.length) ok(perto(T3.z + T3.d - Math.max(...fr.map(b => b.z + b.d)), o.tamp.sobra), nome + ': tamponamento não passa ' + o.tamp.sobra + ' mm da frente das portas e gavetas'); }
      for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const a = bx[i], b = bx[j], e = [['x', 'w'], ['y', 'h'], ['z', 'd']].map(([k, d]) => Math.min(a[k] + a[d], b[k] + b[d]) - Math.max(a[k], b[k]));
        ok(!e.every(v => v > 0.55), nome + ': ' + a.cod + ' e ' + b.cod + ' ocupam o mesmo lugar (' + e.map(v => Math.round(v * 10) / 10).join(' × ') + ' mm)'); }
      (rm.gavs || []).filter(d => d.cor).forEach((d, i) => { const den = d.bw - 2 * t, oc = d.g.cf.tipo === 'oculta', f = (d.abre - d.bw) / 2;   // manual da Blum Tandem: por dentro, vão - 42 (+0/-1,5); gaveta = corrediça - 10
        ok(oc ? d.abre - den >= 42 && d.abre - den <= 43.5 && d.cl === d.cor - 10 : f >= 12.7 - 0.01 && f <= 13.5, nome + ': gaveta ' + (i + 1) + ' com ' + den + ' por dentro num vão de ' + d.abre + ' não serve na corrediça');
        ok(!oc || lst('gfun').some(x => perto(x.L, den) || perto(x.C, den)) && lst('gfr').some(x => perto(x.L, den) || perto(x.C, den)), nome + ': gaveta ' + (i + 1) + ' sem fundo ou frente de ' + den + ' na lista'); });
      (rm.gis || []).forEach(x => { const w = x.andar.w - 2 * x.rl - 2 * t, tem = (c, a, b) => lst(c).some(q => perto(q.L, a) && perto(q.C, b) || perto(q.L, b) && perto(q.C, a));
        ok((x.andar.gtira ? tem('gtf', w, 100) && tem('gtt', w, 100) : tem('git', w, x.dg)) && tem('gil', x.hg, x.dg) && tem('gef', x.hg, x.rl) && tem('get', x.hg, x.rl), nome + ': gaveteiro interno não fecha com o vão de ' + x.andar.w); }); }); }
  planoOk(nome, R.pecas, R.chapas);
  // R3: tem gaveta => tem gabarito de corrediça na lista de corte
  if (temGaveta(R) && !R.ferragens.some(f => /oculta/.test(f.item))) ok(R.pecas.some(x => x.cod === 'gab' && /1ª corrediça/.test(x.nome)), nome + ': tem gaveta mas falta o "Gabarito da 1ª corrediça"');
  // R3b: prateleira regulável => gabarito de furos; prateleira com mais de 80 cm => suportes redondos no fundo
  if (R.pecas.some(x => x.cod === 'pint' && /regulável/.test(x.nome))) ok(R.pecas.some(x => x.cod === 'gabp'), nome + ': tem prateleira regulável mas falta o "Gabarito de furos das prateleiras"');
  if (R.pecas.some(x => /^(prat|pint|gpr)$/.test(x.cod) && x.L > 800)) ok(R.ferragens.some(f => /^Suporte de prateleira/.test(f.item)), nome + ': prateleira com mais de 80 cm sem suportes no fundo');
  // R4: porta e frente com fita nos 4 lados; porta com no máximo 60 cm de largura
  R.pecas.filter(x => /^(porta|frente|gfi)$/.test(x.cod)).forEach(x => ok(x.mais === 2 && x.menos === 2, nome + ': ' + x.id + ' ' + x.nome + ' sem fita nos 4 lados'));
  R.pecas.filter(x => x.cod === 'porta').forEach(x => ok(Math.min(x.L, x.C) <= 600, nome + ': ' + x.id + ' porta com ' + Math.min(x.L, x.C) + ' mm de largura (máx. 600)'));
  // R5: nenhuma peça com medida zero, negativa ou estreita demais para a serra (mín. 30 mm; gabaritos e tacos, 15 mm)
  R.pecas.forEach(x => ok(x.L > 0 && x.C > 0 && x.qtd > 0 && Math.min(x.L, x.C) >= (/^gab/.test(x.cod) ? 15 : 30), nome + ': ' + x.id + ' ' + x.nome + ' com medida inválida (' + x.L + ' × ' + x.C + ')'));
  // R6: toda peça cabe na chapa de 2750 × 1830 (a menor chapa comum de MDF no Brasil)
  const grandes = R.pecas.filter(x => Math.max(x.cL, x.cC) > 2750 || Math.min(x.cL, x.cC) > 1830);
  ok(!grandes.length, nome + ': peça maior que a chapa de 2750 × 1830: ' + grandes.map(x => x.id).join(', '));
}

const mexe = o => { o.cor = pick(['Branco', 'Branco', 'Amadeirado', 'Cinza']); o.cor2 = Math.random() < 0.35 ? { usa: true, cor: pick(['Amadeirado', 'Preto', 'Cor lisa']), marca: pick(['Duratex', 'Arauco', '']), nome: pick(['', 'Freijó Puro']), tamp: Math.random() < 0.5, rod: Math.random() < 0.5 } : null; o.corIn = rnd() < 0.3 ? { usa: true, cor: 'Branco', marca: '', nome: '' } : null; o.corGav = rnd() < 0.3 ? pick([{ modo: 'caixa' }, { modo: 'outra', cor: pick(['Preto', 'Cinza', 'Amadeirado']), marca: '', nome: '' }]) : null; o.frentes = pick(['sobrepostas', 'embutidas']); o.puxador = pick([{ tipo: 'perfil', h: 25 }, { tipo: 'perfil', h: 25, pos: 'lado' }, { tipo: 'botao', h: 25 }, { tipo: 'nenhum', h: 25 }, { tipo: 'passante', h: 25, pas: 20 }, { tipo: 'passante', h: 25, pas: pick([15, 25, 30]) }, { tipo: 'cava', h: 25, pos: 'auto' }, { tipo: 'cava', h: 25, pos: pick(['auto', 'lado']), cav: pick([25, 30, 35, 40]), tira: pick([40, 60, 80]) }, { tipo: 'cava', modelo: 'L', h: 25, pos: 'auto' }, { tipo: 'cava', modelo: 'L', h: 25, pos: 'auto', cav: pick([25, 30, 35, 40]), tira: pick([40, 40, 60, 80]) }]); o.fundo = pick([{ tipo: 'embutido', esp: 15 }, { tipo: 'sobreposto', esp: 6 }, { tipo: 'embutido', esp: 6 }, { tipo: 'sobreposto', esp: 15 }]); const b = pick(['rod', 'rp', 'chao', 'par', 'bs']); o.rodizio.usa = b === 'rod'; o.rodape = { usa: b === 'rp', h: pick([80, 100, 120]), recuo: pick([0, 30, 50]) }; o.baseSolta = { usa: b === 'bs', h: pick([100, 120, 150]), recuo: pick([0, 30, 50]) }; o.parede = b === 'par'; o.tamp.usa = !o.parede && rnd() < 0.3; o.portaCheia = rnd() < 0.5; o.rodCasa = rnd() < 0.4 ? { h: pick([70, 90, 100]), e: pick([10, 15, 20]) } : { h: 0, e: 0 }; o.costas = rnd() < 0.2; o.encParede = pick(['', '', 'esq', 'dir', 'ambos']); o.t = pick([15, 15, 18]); o.cor = pick(['Branco', 'Amadeirado']); o.corredica = JSON.parse(JSON.stringify(Object.assign({ amort: true }, MOVEL.CORR_FICHAS[pick(['tele', 'tele', 'oculta', 'blumT'])]))); };
const resumo = [];
for (const m of MODELOS.lista.filter(x => !process.env.SO || process.env.SO.split(",").includes(x.id))) {
  const f0 = falhas.length;
  for (const ch of [null, { L: 2750, C: 1830 }]) {
    const p = MODELOS.criar(m.id); if (ch) p.chapa = ch;
    regras(m.nome + (ch ? ' (chapa 1830)' : ''), calc(p), true);
  }
  for (let i = 0; i < NVAR; i++) {
    const p = MODELOS.criar(m.id);
    if (!p.modulos) { mexe(p.opt); if (rnd() < (m.id === 'cafe' ? 0.8 : 0.35)) { const e = pick([3, 6, 9, 15]); p.opt.forro = { usa: true, esp: e, real: pick([0, 0, e - 0.5, e + 0.2]) }; if (rnd() < 0.85) p.opt.fundo = MOVEL.fundoForro(p.opt); } else delete p.opt.forro; { const m0 = pick([0, 0, 3, 6, 9, 15]); if (m0) { p.opt.fitaMin = m0; if (rnd() < 0.8) MOVEL.ajustaFita(p.opt, m0); } } if (p.opt.parede && rnd() < 0.3) p.opt.mesa = { usa: true, topo: pick([720, 750, 780, 900]) }; if (p.opt.bau) Object.assign(p.opt.bau, { parede: rnd() < 0.5, pega: pick([0, 20, 30]), abre: pick(['pistao', 'compasso']) }); p.L = Math.round(p.L * (0.7 + rnd() * 0.8)); p.A = Math.round(p.A * (0.8 + rnd() * 0.5)); p.P = Math.round(p.P * (0.8 + rnd() * 0.4));
      p.andares.forEach(a => { if (a.tipo === 'gavetas') { a.n = pick([0, 1, 2, 3]); a.lin = pick([1, 2, 3]); if (a.unica || rnd() < 0.15) { a.unica = true; a.lin = pick([1, 2, 3, 4]); a.corr = pick(['diag', 'par']); a.hc = pick([0, 80, 120, 200]); } } if (a.tipo === 'portas') { a.gi = pick([0, 0, 3, 4]); a.grec = pick([30, 40]); a.gh = pick([0, 0, 400, 600]); a.gtira = rnd() < 0.3; a.pint = pick([0, 1, 3]); a.np = pick([0, 1, 2]); a.pfix = rnd() < 0.3; } if (a.tipo === 'vao') { a.pint = pick([0, 0, 1, 2]); a.nv = pick([1, 1, 2, 3, 6]); a.nvFita = rnd() < 0.5; a.larg = a.nv > 1 && rnd() < 0.2 ? [pick([150, 300])] : []; } if (a.tipo === 'forno' && rnd() < 0.5) a.folgaT = pick([30, 50, 80, 100]); });
      for (let c = 0; c < ((p.colL && p.colL.length) || 1); c++) if (rnd() < 0.5 && MOVEL.arranjo(p, c)) {   // R15: arranjos prontos de gavetas e nicho (Klaus 22/12)
        const n = pick([0, 1, 2, 3, 4, 5, 6]), q = !n ? { n, nn: pick([1, 2, 3]) } : { n, pos: pick([-1, 0, n, Math.floor(n / 2)]), tam: pick(MOVEL.gavTam(n)).id, nicho: pick(['l', 'p', 'm', 'g', 'x']) }; MOVEL.arranjar(p, c, q); const z = MOVEL.arranjo(p, c);
        ok(z && z.n === n && (!n ? z.nn === q.nn : z.pos === q.pos && z.tam === q.tam && (q.pos < 0 || z.nicho === q.nicho)) || !n && !z, m.nome + ': arranjo pedido ' + JSON.stringify(q) + ', saiu ' + JSON.stringify(z)); }
      if (rnd() < 0.2 && !(p.colL && p.colL.length > 1)) MOVEL.dividir(p, pick([2, 3]));
    } else { if (p.parede && rnd() < 0.5) { p.parede.L = pick([1800, 2200, 2500, 2720, 3000]); p.parede.n = 0; } if (p.pilha && rnd() < 0.5) p.pilha.pe = pick([2400, 2500, 2540, 2600]); if (rnd() < 0.3) { const px = pick([{ tipo: 'passante', h: 25, pas: 20 }, { tipo: 'cava', h: 25, pos: 'auto' }, { tipo: 'cava', modelo: 'L', h: 25, pos: 'auto' }]); p.opt.puxador = Object.assign({}, px); p.modulos.forEach(m => { if (m.opt) m.opt.puxador = Object.assign({}, px); }); } }
    if (rnd() < 0.3) p.chapa = { L: 2750, C: 1830 };
    const R = calc(p); if (R.alertas.length) varBloq++; else varTestadas++;
    const fa = falhas.length; regras(m.nome + ' (variação ' + (i + 1) + ')', R, false); if (process.env.DUMP && falhas.length > fa) require_dump(p);
  }
  resumo.push((falhas.length === f0 ? 'OK   ' : 'FALHA') + ' ' + m.nome + (falhas.length > f0 ? ' – ' + (falhas.length - f0) + ' falhas' : ''));
}
// R8: "Montar do zero" (Klaus 18/12): combinações sorteadas de base, colunas, o que vai em cada coluna, fundo, frentes e cores
if (!process.env.SO || process.env.SO.split(',').includes('zero')) { const f0 = falhas.length, lays = MODELOS.LAYOUTS.map(x => x[0]); let zOk = 0, zBloq = 0;
  for (let i = 0; i < NVAR * 2; i++) {
    const nc = 1 + Math.floor(rnd() * 4), base = pick(['rodizio', 'rodape', 'chao', 'parede']);
    const W = { L: Math.min(1800, Math.round(nc * (300 + rnd() * 300))), A: base === 'parede' ? Math.round(400 + rnd() * 500) : Math.round(600 + rnd() * 1400), P: Math.round(300 + rnd() * 300), base,
      cols: Array.from({ length: nc }, () => ({ lay: pick(lays), ng: 1 + Math.floor(rnd() * 5), npr: Math.floor(rnd() * 6), porta: pick(['auto', 'esq', 'dir', '2']), cobre: rnd() < 0.4 })),
      fundo: { tipo: pick(['sobreposto', 'embutido']), esp: pick([6, 9, 15, 18]) }, frentes: pick(['sobrepostas', 'embutidas']), puxador: pick(['perfil', 'perfilLado', 'passante', 'cava', 'cavaL', 'botao', 'nenhum']), cor: pick(MOVEL.TIPOS_COR), cor2: pick(['', 'Amadeirado', 'Preto']), corIn: pick(['', '', 'Branco']), corGav: pick(['', '', 'caixa', 'Preto', 'Cinza']), tamp: rnd() < 0.4 };
    const p = MODELOS.zero(W), R = calc(p); if (R.alertas.length) zBloq++; else zOk++;
    ok(!R.alertas.some(a => a.id === 'pint' || (a.id === 'rod' && a.need <= 150)), 'Montar do zero: o app deveria ajustar prateleiras e rodízio sozinho: ' + R.alertas.map(a => a.txt).join(' / '));
    if (base === 'parede' && !R.alertas.length) ok(R.fix.esp === 100, 'Montar do zero: suspenso sem parafusos reforçados');
    const fz = falhas.length; if (0) 0;
    regras('Montar do zero (' + base + ', ' + nc + ' col.: ' + W.cols.map(c => c.lay).join('/') + ')', R, false); if (process.env.DUMP && falhas.length > fz) require_dump(p);
  }
  varTestadas += zOk; varBloq += zBloq;
  resumo.push((falhas.length === f0 ? 'OK   ' : 'FALHA') + ' Montar do zero: ' + (zOk + zBloq) + ' combinações' + (falhas.length > f0 ? ' – ' + (falhas.length - f0) + ' falhas' : '')); }
// R20: plano de corte junto do cliente (peças de vários móveis na mesma chapa)
if (!process.env.SO || process.env.SO.split(',').includes('zero')) for (let i = 0; i < 40; i++) { const ps = Array.from({ length: 2 + Math.floor(rnd() * 3) }, () => MODELOS.criar(pick(MODELOS.lista).id)), C = MOVEL.calcCliente(ps); planoOk('Juntar sobras (' + ps.map(q => q.nome).join(' + ') + ')', C.pecas, C.chapas); }
// projeto antigo com corrediça oculta: a medida não muda sozinha, dá alerta, e o conserto deixa na medida do manual (22/12)
if (!process.env.SO || process.env.SO.split(',').includes('zero')) for (const ficha of ['oculta', 'blumT']) { const p = MODELOS.criar('gaveteiro'); p.opt.corredica = { tipo: 'oculta', folgaOc: 10, menosComp: ficha === 'blumT' ? 0 : 10, rebaixo: 13, alt: 13, ficha, amort: true };
  const a = MOVEL.calcular(p), d = a.gavs[0]; ok(Math.floor(d.abre - 10) === d.bw && a.alertas.some(x => x.id === 'corrOc'), 'corrediça oculta antiga: mudou sozinha ou ficou sem alerta');
  MOVEL.corrNova(p.opt.corredica); const b = MOVEL.calcular(p), e = b.gavs[0]; ok(!b.alertas.length && e.abre - (e.bw - 2 * b.t) >= 42 && e.cl === e.cor - 10, 'corrediça oculta antiga: o conserto não resolveu');
  const mao = MODELOS.criar('gaveteiro'); mao.opt.corredica = { tipo: 'oculta', folgaOc: 11, menosComp: 10, rebaixo: 13, alt: 13, amort: true }; ok(!MOVEL.calcular(mao).alertas.length && MOVEL.calcular(mao).gavs[0].bw === Math.floor(MOVEL.calcular(mao).gavs[0].abre - 11), 'corrediça oculta: número digitado à mão não foi respeitado'); }
console.log(resumo.join('\\n'));
const vistos = {}; falhas.forEach(f => { const k = f.replace(/[0-9.,]+/g, '#').replace(/\\(variação #\\)/, ''); if (!vistos[k]) { vistos[k] = 1; console.log('  ✗ ' + f); } });
console.log('\\nModelos: ' + MODELOS.lista.length + ' · variações testadas: ' + varTestadas + ' · bloqueadas por alerta (com conserto): ' + varBloq + ' · verificações: ' + checks + ' · falhas: ' + falhas.length);
if (idsSemConserto.size) console.log('Alertas sem conserto: ' + [...idsSemConserto].join(', '));
process.exitCode = falhas.length ? 1 : 0;
`, ctx);
