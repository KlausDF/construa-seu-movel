// TESTE DE SABOTAGEM (Klaus 22/12): estraga uma conta do app de propósito e confere se a trava de segurança percebe.
// Uma trava que não apita com o erro dentro não serve: foi assim que a gaveta 2 mm larga passou.
// Roda: node testes/teste-sabotagem.js     Regra: todo erro de verdade que aparecer vira uma linha nova aqui.
const { carregar, montar, VARIANTES } = require('./comum.js');
const c = (nome, de, para, so) => ({ nome, arq: 'calc.js', de, para, so });   // so: o único móvel que usa aquela conta
const ERROS = [
  c('ERRO REAL de 22/12: gaveta da corrediça oculta 2 mm larga', 'else f.folgaOc = r1(f.intOc - 2 * t);', 'else f.folgaOc = 10;'),
  c('folga extra da corrediça oculta de 3 mm no lugar de 1', 'Math.round(r1(abre - CF.folgaOc - 1))', 'Math.round(r1(abre - CF.folgaOc - 3))'),
  c('folga extra da corrediça oculta somada em vez de tirada', 'Math.round(r1(abre - CF.folgaOc - 1))', 'Math.round(r1(abre - CF.folgaOc + 1))'),
  c('ERRO REAL de 22/12: gaveta com cava reta presa atrás da vizinha', 'CAVT_F = 2;', 'CAVT_F = -5;'),
  c('gaveta telescópica 3 mm larga', 'Math.floor(abre - 2 * CF.folga - 0.5)', 'Math.floor(abre - 2 * CF.folga + 2.5)'),
  c('gaveta telescópica 3 mm estreita', 'Math.floor(abre - 2 * CF.folga - 0.5)', 'Math.floor(abre - 2 * CF.folga - 3.5)'),
  c('gaveta oculta sem o desconto de 10 mm no comprimento', "(CF.tipo === 'oculta' ? CF.menosComp : 0)", '0'),
  c('fundo da gaveta 2 mm menor só na lista', 'fL, fC, FG.er, 1, 0, 0,', 'fL, fC - 2, FG.er, 1, 0, 0,'),
  c('fundo no rasgo sem somar o que entra no canal', 'fC = rs ? r1(wi + 2 * ent)', 'fC = rs ? r1(wi)'),
  c('fundo no rasgo curto, sem chegar na frente e na traseira', 'cl - (larga ? 1 : 2) * t + 2 * ent)', 'cl - (larga ? 1 : 2) * t)'),
  c('rasgo do fundo na altura errada no pedido', 'rasgo: { y: r1(y),', 'rasgo: { y: r1(y + 3),'),
  c('rasgo do fundo mais estreito que a chapa medida', "larg: fix === 'rasgo' ? r1(er + FG_FOLGA)", "larg: fix === 'rasgo' ? r1(esp - 0.4)"),
  c('rasgo do fundo atravessando quase toda a lateral', 'FG_PROF = 7,', 'FG_PROF = 12,'),
  c('rasgo do fundo em cima do parafuso da corrediça', 'FG_DIST = 10, FG_NOMES', 'FG_DIST = 20, FG_NOMES'),
  c('laterais da gaveta sem o rasgo na lista', "{ cod: 'glat' }, rg(FG.y, cl)", "{ cod: 'glat' }"),
  c('fundo da corrediça oculta fora da altura do trilho', ': oc ? cf.rebaixo :', ': oc ? cf.rebaixo - 4 :'),
  c('traseira da gaveta sem descontar o fundo embaixo dela', 'wi, r1(bh - sobe), t,', 'wi, r1(bh), t,'),
  c('traseira da gaveta sem descontar as laterais', 'wi, r1(bh - sobe), t,', 'bw, r1(bh - sobe), t,'),
  c('só 1 lateral de gaveta na lista', "peca('Lateral ' + nm + comR, cl, bh, t, 2,", "peca('Lateral ' + nm + comR, cl, bh, t, 1,"),
  c('frente de gaveta 5 mm mais larga', 'Math.floor(abre + t - 3)', 'Math.floor(abre + t + 2)'),
  c('gaveteiro interno com travessa 4 mm larga', "peca('Tampo e base do gaveteiro interno', wg - 2 * t, dg", "peca('Tampo e base do gaveteiro interno', wg - 2 * t + 4, dg"),
  c('lateral da caixa sem descontar o tampo', "peca('Lateral', H - tt - lb +", "peca('Lateral', H - lb +"),
  c('base sem descontar as laterais', "peca('Base', Wi, Dcx", "peca('Base', W, Dcx"),
  c('caixa mais larga que o pedido', 'const W = p.L - 2 * sob,', 'const W = p.L - 2 * sob + 6,'),
  c('caixa mais funda que o pedido', 'D = p.P - sob - pega,', 'D = p.P - pega + 3,'),
  c('caixa mais alta que o pedido', 'H = p.A - hRod - tE - hPasC;', 'H = p.A - hRod - hPasC + 5;'),
  c('tamponamento sem a sobra dos lados', "'Tamponamento superior', p.L, tampP", "'Tamponamento superior', p.L - 2 * sob, tampP"),
  c('tamponamento sem contar a frente das gavetas', 'r1(p.P + (o.tamp.fr ? eFr : 0))', 'r1(p.P)'),
  c('prateleira 3 mm larga', "r1(k.w - fg), Din, t, 1, 1, 0,", "r1(k.w - fg + 3), Din, t, 1, 1, 0,"),
  c('prateleira a menos na lista', "larg, prof, t, ni, 1, 0,", "larg, prof, t, Math.max(1, ni - 1), 1, 0,"),
  c('divisória entre colunas a mais', "Hi, Din, t, nCol - 1, 1, 0, { cod: 'dcol' }", "Hi, Din, t, nCol, 1, 0, { cod: 'dcol' }"),
  c('porta 4 mm mais larga só na lista', "peca('Porta', wc, ph", "peca('Porta', wc + 4, ph"),
  c('portas sem a fresta entre elas', 'a.w + cL + cR - (np - 1) * 3;', 'a.w + cL + cR + (np - 1) * 3;'),
  c('dobradiça a menos na porta alta', 'const nDob = h => h <= 900 ? 2 : h <= 1600 ? 3', 'const nDob = h => h <= 900 ? 2 : h <= 1600 ? 2'),
  c('porta sem fita em um lado', "peca('Porta', wc, ph, eP, 1, 2, 2,", "peca('Porta', wc, ph, eP, 1, 2, 1,"),
  c('fundo embutido maior que o vão', "do LED nas costas)' : ''), Wi, Hi,", "do LED nas costas)' : ''), Wi + 2, Hi,"),
  c('tampa do baú curta', "'Tampa do baú (abre para cima)', W,", "'Tampa do baú (abre para cima)', W - 10,"),
  c('base solta com lateral comprida', "peca('Base solta: lateral esquerda', Ls,", "peca('Base solta: lateral esquerda', Ls + 15,"),
  c('corte sem descontar a fita do lado menor', 'x.cL = r1(x.L - o.fita * x.menos);', 'x.cL = r1(x.L);'),
  c('plano de corte sem o espaço da serra', 'best.f.usado += best.y + CH.k;', 'best.f.usado += best.y;'),
  c('plano de corte esquecendo a última peça repetida', 'for (let i = 0; i < x.qtd; i++) (porEsp', 'for (let i = 0; i < Math.max(1, x.qtd - 1); i++) (porEsp'),
  c('corrediça a menos na lista de compra', "(d.corr === 'par' ? 1 : 0.5)", "(d.corr === 'par' ? 0.5 : 0.5)"),
  c('chapa medida ignorada na gaveta oculta', 'const t = realEsp(o, o.t || 15); f.linha', 'const t = o.t || 15; f.linha'),
  c('chapa medida ignorada na caixa inteira', 'const o = p.opt, t = realEsp(o, o.t), t18', 'const o = p.opt, t = o.t, t18'),
  c('chapa medida ignorada na frente de 18 mm', "eP = perfP ? t18 : t;", "eP = perfP ? 18 : t;"),
  c('chapa medida ignorada no tamponamento', 'tE = o.tamp.usa ? realEsp(o, o.tamp.esp) : 0,', 'tE = o.tamp.usa ? o.tamp.esp : 0,'),
  c('porta alta (2 módulos) com dobradiça a menos', 'const nd = nDobA(hTot),', 'const nd = nDobA(hTot) - 1,'),
  c('rasgo do LED em cima dos parafusos', 'LED_Y = 80,', 'LED_Y = 30,', 'estanteSala'),
  c('rasgo do LED fundo demais para a chapa', 'y: LED_Y, larg: +ld.larg, prof: +ld.prof, comp: r1(comp)', 'y: LED_Y, larg: +ld.larg, prof: +ld.prof + 4, comp: r1(comp)', 'estanteSala'),
  c('porta de vidro 5 mm mais estreita na folha da vidraçaria', 'led: ledR, vidros, cava', 'led: ledR, vidros: vidros.map(d => Object.assign({}, d, { w: d.w - 5 })), cava', 'estanteSala'),
  c('porta de vidro entrando no corte do MDF', "if (!vid) pcs.push(peca('Porta'", "pcs.push(peca('Porta'", 'estanteSala'),
  c('estante: módulo do lado mais largo que o espaço', 'lado = Math.floor((Lt - tv) / 2)', 'lado = Math.floor((Lt - tv) / 2) + 20', 'estanteSala'),
  c('estante: vão da TV menor que o pedido', 'Math.ceil(e.tvL + 2 * t - 0.01)', 'Math.ceil(e.tvL + t - 0.01)', 'estanteSala'),
  c('estante: buffet fora da altura pedida', 'y = r1(e.buffet - t),', 'y = r1(e.buffet),', 'estanteSala'),
  c('estante: caixote das gavetas encostado no fundo, sem lugar para os fios do LED', 'dg = r1(Din - recP - fio)', 'dg = r1(Din - recP)', 'estanteSala'),
  c('caixote das gavetas perto demais da dobradiça', 'a.grec === 40 || a.gcal === 3 ? 40 : 30;', 'a.grec === 40 || a.gcal === 3 ? 40 : 18;'),
  c('caixote das gavetas mais largo que o vão entre os espelhos', 'const wg = r1(a.w - 2 * rl)', 'const wg = r1(a.w - 2 * rl + 6)', 'estanteSala'),
  c('encontro das caixas: base de ponta a ponta cortada na medida antiga', "embaixo das laterais)', W, Dcx", "embaixo das laterais)', Wi, Dcx", 'estanteSala'),
  c('encontro das caixas: lateral sem descontar a base', "peca('Lateral', H - tt - lb +", "peca('Lateral', H - tt +", 'estanteSala'),
  c('encontro das caixas: uma caixa de cima com a base entre as laterais', 'o.baseFora && o._abaixo &&', 'o.baseFora && o._abaixo && !o._acima &&', 'estanteSala'),
  c('caixa por dentro: tampo cortado na largura de fora', "'Tampo (entre as laterais)') + (ldO.tampo ? comL : ''), Wi,", "'Tampo (entre as laterais)') + (ldO.tampo ? comL : ''), W,", 'estanteSala'),
  c('caixa por dentro: lateral ainda descontando o tampo', 'tt = td ? 0 : t;', 'tt = t;', 'estanteSala'),
  c('caixa por dentro: uma caixa de cima ficou com o tampo por fora', 'const td = !!o.caixaDentro &&', 'const td = !!o.caixaDentro && !!o._acima &&', 'estanteSala'),
  c('estante: fundo por dentro cortado na largura de fora', "(com canal dos fios do LED nas costas)' : ''), Wi, Hi, tf", "(com canal dos fios do LED nas costas)' : ''), W, H, tf", 'estanteSala'),
  c('estante: caixas de baixo com o fundo fino por trás de novo', "if (o.fundo.auto) o.fundo.esp = o.t >= 18 ? 18 : 15;", "if (o.fundo.auto) o.fundo = { tipo: 'sobreposto', esp: 6, auto: true };", 'estanteSala'),
  c('estante: mais funda que o pedido, sem descontar a porta', 'P: r1(e.prof - fr)', 'P: r1(e.prof)', 'estanteSala'),
];
const MOV = ['gaveteiro', 'buffet', 'temperos', 'bau', 'ilha2'];
if (require.main === module) {
  const base = carregar(), ids = base.MODELOS.lista.map(m => m.id), ordem = MOV.filter(i => ids.includes(i)).concat(ids.filter(i => !MOV.includes(i))), vs = Object.keys(VARIANTES); let escapou = 0;
  ERROS.forEach(e => { const A = carregar(e); let achou = null;
    fora: for (const id of e.so ? [e.so] : ordem) for (const v of vs) { let R; try { R = montar(A, id, v); } catch (er) { continue; } if (R.alertas.length) continue; const S = A.SEGURANCA.conferir(R); if (!S.ok) { achou = S.falhas[0]; break fora; } }
    if (!achou) escapou++; console.log((achou ? 'PEGOU   ' : 'ESCAPOU ') + e.nome + (achou ? ` → ${achou.nome}: ${achou.txt}` : '')); });
  console.log(`\nSabotagem: ${ERROS.length} erros de propósito · a trava pegou ${ERROS.length - escapou} · escaparam ${escapou}`); process.exitCode = escapou ? 1 : 0;
}
module.exports = { ERROS };
