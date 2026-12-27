// Construa seu Móvel em MDF - motor de cálculo (todas as medidas em mm)
// Regras: Levantamento do app + projeto teste v6 (móvel do forno).
(function (root) {
'use strict';
const CORREDICAS = [250, 300, 350, 400, 450, 500, 550, 600];
const CESTO_MIN_L = 140;   // porta-temperos (frente única): cesto de pelo menos 14 cm por dentro (Blum SPACE TWIN: armário de 18,5 a 25 cm)
const GAV_MIN_L = 200, GAV_IDEAL_L = 600, GAV_MAX_L = 900, GAV_MIN_H = 100;
// ---------- arranjo de gavetas e nicho (Klaus 22/12) ----------
// Os tamanhos são pesos, não centímetros: mudou a altura do móvel, as gavetas se refazem na mesma proporção. a.prop = peso de cada gaveta (de baixo para cima);
// a.f = peso do andar na coluna. Nenhuma gaveta fica abaixo do mínimo: o que falta sai das maiores.
const ANDAR_MIN = 120, minAndar = a => a.tipo === 'gavetas' ? (a.lin || 1) * GAV_MIN_H : ANDAR_MIN, PESO = { menor: 1, media: 1.5, maior: 2 };
function porPeso(total, pesos, mins, dest) {   // reparte em mm inteiros. O resto vai para dest (o nicho) ou, igual, para todas as maiores: gavetas do mesmo tamanho saem com a mesma medida
  const n = pesos.length, v = Array(n).fill(0), preso = Array(n).fill(false), somaMin = mins.reduce((s, x) => s + x, 0);
  if (somaMin >= total) return mins.map(x => r1(total * x / somaMin));
  for (let volta = 0; volta <= n; volta++) {
    const sobra = total - v.reduce((s, x, i) => s + (preso[i] ? x : 0), 0), sp = pesos.reduce((s, x, i) => s + (preso[i] ? 0 : x), 0); let mudou = false;
    pesos.forEach((x, i) => { if (!preso[i]) v[i] = sobra * x / sp; });
    pesos.forEach((x, i) => { if (!preso[i] && v[i] < mins[i]) { v[i] = mins[i]; preso[i] = mudou = true; } });
    if (!mudou) break;
  }
  const q = v.map(x => Math.floor(x + 1e-6)), resto = total - q.reduce((s, x) => s + x, 0), m = Math.max(...q), ks = dest >= 0 ? [dest] : q.map((x, i) => i).filter(i => q[i] === m);
  ks.forEach(i => q[i] = r1(q[i] + resto / ks.length)); return q;
}
const ord = (de, ate) => de === ate ? de + 'ª' : ate === de + 1 ? `${de}ª e ${ate}ª` : `${de}ª a ${ate}ª`;
// tamanhos prontos para n gavetas, de cima para baixo
function gavTam(n) {
  const { menor: a, media: b, maior: c } = PESO, rep = (x, k) => Array(k).fill(x), l = [{ id: 'iguais', nome: 'Todas iguais', w: rep(1, n) }];
  for (let k = 1; k < n; k++) {
    l.push({ id: 'm' + k, nome: `${ord(1, k)} menor${k > 1 ? 'es' : ''}, ${ord(k + 1, n)} maior${n - k > 1 ? 'es' : ''}`, w: rep(a, k).concat(rep(c, n - k)) });
    if (k === n - 2) l.push({ id: 'med', nome: `${ord(1, k)} menor${k > 1 ? 'es' : ''}, ${n - 1}ª um pouco maior, ${n}ª maior`, w: rep(a, k).concat([b, c]) });
  }
  if (n >= 4) l.push({ id: 'cresc', nome: 'Cada uma maior que a de cima', w: Array.from({ length: n }, (_, i) => r1((a + (c - a) * i / (n - 1)) * 100) / 100) });
  return l;
}
// 4º valor = altura fixa em mm: 15 cm servem para uma pilha de livros deitados
const NICHO_TAM = [['l', 'Para livros deitados (15 cm)', 0.2, 150], ['p', 'Pequeno', 0.25], ['m', 'Médio', 0.4], ['g', 'Grande', 0.55], ['x', 'Muito grande', 0.7]];
const colDe = (p, a) => Math.min(Math.max(1, (p.colL && p.colL.length) || 1) - 1, Math.max(0, a.col || 0));
// lê a coluna como "n gavetas + nicho". null = a coluna tem outra coisa (portas, forno, porta-temperos, 2 nichos) e o arranjo pronto não se aplica
function arranjo(p, c) {
  const l = p.andares.filter(a => colDe(p, a) === c), gs = l.filter(a => a.tipo === 'gavetas'), vs = l.filter(a => a.tipo === 'vao');
  if (!l.length || gs.length + vs.length !== l.length || gs.some(a => a.unica || a.interno) || p.opt.bau && p.opt.bau.usa) return null;
  if (!gs.length) {   // só nicho: 1 a 3 vãos abertos, sem prateleira interna nem cabideiro
    if (vs.length > 3 || vs.some(a => a.pint || a.cab) || p.opt.forro && p.opt.forro.usa || p.opt.travessas) return null;
    return { n: 0, nn: vs.length, w: [], pos: 0, tam: 'iguais', nicho: '' };
  }
  if (vs.length > 1 || gs.length > 2 || gs.length === 2 && !(vs.length && l[1] === vs[0])) return null;
  const w = [], cima = l.slice().reverse(); let pos = -1, fixo = false;
  cima.forEach(a => { if (a.tipo === 'vao') { pos = w.length; return; }
    const nl = Math.max(1, a.lin || 1), alt = (a.alt || []).filter(x => x > 0); if (alt.length || a.h > 0 && l.length > 1) fixo = true;
    const q = alt.length === nl ? a.alt : a.prop && a.prop.length === nl ? a.prop : Array(nl).fill(1); q.slice().reverse().forEach(x => w.push(x)); });
  const n = w.length, soma = w.reduce((s, x) => s + x, 0), igual = (x, y) => x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) < 0.011);
  const t = fixo ? null : gavTam(n).find(x => igual(x.w, w)), v = vs[0], liv = v && NICHO_TAM.find(x => x[3] && x[3] === v.h), fr = v && v.f > 0 && !(v.h > 0) && !fixo ? v.f / (v.f + soma) : 0, nt = liv || NICHO_TAM.find(x => !x[3] && Math.abs(x[2] - fr) < 0.01);
  return { n, nn: vs.length, w, pos, tam: t ? t.id : '', nicho: nt ? nt[0] : '' };
}
// monta a coluna: q = {n, pos (gavetas acima do nicho; -1 = sem nicho), tam, nicho}. O que não vier fica como estava
function arranjar(p, c, q) {
  const at = arranjo(p, c); if (!at) return false;
  const n = Math.max(0, Math.min(6, q.n != null ? q.n : at.n)), l = p.andares.filter(a => colDe(p, a) === c), g0 = l.find(a => a.tipo === 'gavetas') || { n: 0 }, v0 = l.find(a => a.tipo === 'vao');
  let pos = q.pos != null ? +q.pos : at.pos < 0 ? -1 : at.pos === at.n ? n : at.pos; pos = Math.min(n, pos);
  const ts = gavTam(n), tid = q.tam || at.tam, w = q.tam || n !== at.n || at.tam ? (ts.find(x => x.id === tid) || ts[0]).w : at.w;
  const sum = x => x.reduce((s, v) => s + v, 0), nicho = q.nicho || at.nicho || 'm', NT = NICHO_TAM.find(x => x[0] === nicho), fN = NT[2];
  const gav = ws => { const g = { tipo: 'gavetas', n: g0.n, lin: ws.length, h: 0, prop: ws.slice().reverse(), f: r1(sum(ws) * 100) / 100 }; if (g0.largOn) { g.largOn = true; g.larg = (g0.larg || []).slice(); } return g; };
  const novo = [], vao = x => { const v = Object.assign({ tipo: 'vao' }, v0, x); if (!v.f) delete v.f; return v; };
  if (!n) for (let i = 0; i < Math.max(1, Math.min(3, q.nn || at.nn || 1)); i++) novo.push(i ? { tipo: 'vao', h: 0 } : vao({ h: 0, f: 0 }));
  else if (pos < 0) novo.push(gav(w));
  else { if (pos < n) novo.push(gav(w.slice(pos))); novo.push(NT[3] ? vao({ h: NT[3], f: 0 }) : vao({ h: 0, f: Math.round(sum(w) * fN / (1 - fN) * 1000) / 1000 })); if (pos > 0) novo.push(gav(w.slice(0, pos))); }
  if (c > 0) novo.forEach(a => a.col = c); else novo.forEach(a => delete a.col);
  p.andares = p.andares.filter(a => colDe(p, a) !== c).concat(novo); return true;
}


function padrao() {
  return {
    nome: 'Móvel do forno', ambiente: 'Cozinha', status: 'rascunho', versao: 1,
    prof: { nome: '', tel: '', email: '', cidade: '' },
    cli: { nome: '', tel: '', email: '', cidade: '' },
    L: 830, A: 900, P: 605,
    opt: {
      t: 15, cor: 'Branco', fita: 1, fitaLarg: 22,
      fundo: { tipo: 'embutido', esp: 15 },
      costas: true,                       // costas aparentes (ilha)
      rodizio: { usa: true, h: 70, roda: 50, cap: 50 },
      rodape: { usa: false, h: 100, recuo: 30 },   // rodapé do próprio móvel: laterais até o chão, base levantada
      rodCasa: { h: 0, e: 0 },                    // rodapé que já existe na parede da casa
      baseSolta: { usa: false, h: 100, recuo: 30 }, // base solta (Klaus 19/12): quadro à parte, toda fitada, recuada do rodapé da casa; o móvel vai por cima
      tamp: { usa: true, esp: 18, sobra: 10, fr: true },   // fr: a sobra da frente conta a partir da face das portas e gavetas (Klaus 22/12); projeto antigo sem isso conta a partir da caixa
      frentes: 'embutidas', folgaFrente: 2,
      puxador: { tipo: 'perfil', h: 25 },
      corredica: { amort: true, folga: 12.7 },
      fixacao: 'parafuso',
      reforco: 'auto',
      grelha: { L: 598, A: 124 }
    },
    andares: [
      { tipo: 'gavetas', n: 2, h: 0 },          // h 0 = automático (fica com o que sobra)
      { tipo: 'forno', fL: 580, fA: 370, fP: 480, folga: 100, peso: 10 }
    ]
  };
}

// puxador cava reto (Klaus 22/12): feito só com chapas coladas uma atrás da outra, sem fresa e sem chanfro de 45°.
// CAVA: abertura à vista; CAVA_CANAL: quanto os dedos descem atrás da borda; CAVA_TIRA: largura do calço; o fundo da cava fica uma chapa atrás da frente
// Klaus 22/12: pelo vão dava para ver dentro da gaveta. A frente da caixa (cavT) ficou mais alta e quase da largura do vão: ela fecha a cava, sem peça a mais.
// FOLGA_CAVA: folga atrás da corrediça (a frente larga ocupa o lugar da folga de 20 mm); CAVT_L e CAVT_V: folga da frente larga de cada lado e até a caixa ou a peça vizinha
// CAVT_F (19i, Klaus 22/12): a frente larga para 2 mm antes da borda da frente vizinha. Até a 19h ela passava de 2 a 11 mm por trás dela, e a gaveta não abria com a vizinha fechada.
// Projeto salvo antes disso (sem o.puxador.livre) não muda sozinho: dá o alerta cavaBate, com conserto.
const FOLGA_CAVA = 5, CAVT_L = 3, CAVT_V = 5, CAVT_F = 2;
// cava em L (Klaus 22/12, 2ª opção): 2 tiras fixas no móvel em cima de cada gaveta. cavH deitada, rente à frente da caixa; cavV em pé em cima dela, uma chapa para dentro, fecha o vão.
// A gaveta é comum (frente encostada na caixa, corrediça sem recuo), só mais baixa. CAVL_CANAL: descida dos dedos; CAVL_F: folga entre a caixa da gaveta e a tira deitada
const CAVL_CANAL = 20, CAVL_F = 4;
const CAVA = 30, CAVA_CANAL = 25, CAVA_TIRA = 40, CAVA_ALTO = 1200, cavaDe = o => o.puxador.tipo === 'cava' ? { h: Math.max(25, Math.min(40, +o.puxador.cav || CAVA)), tira: [40, 60, 80].includes(+o.puxador.tira) ? +o.puxador.tira : CAVA_TIRA, L: o.puxador.modelo === 'L' } : null;
const parafCava = t => 3 * t >= 54 ? 50 : 40;   // atravessa 2 chapas e entra na frente sem aparecer do outro lado
const PAS_DEDO = 30;   // passante com tamponamento: o tamponamento fica 3 cm atrás da frente da caixa, para os dedos pegarem a borda da porta
const CAPS_ROD = [50, 60, 80, 100, 150];   // capacidades de rodízio comuns na loja (kg por roda)
const PRAT_LONGA = 800, PASSO_FURO = 32;   // prateleira acima de 80 cm leva suporte no meio, no fundo; furos dos pinos a cada 32 mm (sistema 32)
const RECUO_PAR = 5;   // porta no lado da parede: fica 5 mm para dentro da lateral (Klaus 19/12)
// tipo da dobradiça pela parte da chapa que a porta cobre (prova real, 25/12): a reta cobre de 8 a 19 mm, a curva de 2 a 11 (Blum e Salice). Antes a reta ia em toda porta de lateral, mesmo cobrindo só 6 mm
const dobTipo = cobre => cobre > 11 ? 'reta' : 'curva';
const BASE_DOB = 35, ZONA_BASE = 75, FOLGA_BRACO = 25;   // ZONA_BASE: a base da dobradiça ocupa a lateral até uns 65–75 mm da frente; FOLGA_BRACO: quanto a dobradiça entra no vão
// fichas de corrediça: cada marca pede medidas diferentes. A do projeto fica em o.corredica e pode ser editada.
const CORR_FICHAS = {
  tele: { tipo: 'telescopica', nome: 'Telescópica comum (qualquer marca)', folga: 12.7, alt: 45, linha: 40 },
  oculta: { tipo: 'oculta', nome: 'Oculta (genérica)', intOc: 42, menosComp: 10, rebaixo: 13, alt: 13, folgaMais: 1 },
  blumT: { tipo: 'oculta', nome: 'Oculta Blum Tandem', intOc: 42, menosComp: 10, rebaixo: 13, alt: 13, folgaMais: 1 }
};
// corrediça oculta (19h): os manuais mandam na largura POR DENTRO da gaveta (Blum Tandem: vão - 42 mm, +0/-1,5; comprimento da corrediça - 10 mm).
// intOc = quanto a gaveta é menor que o vão, por dentro; a folga por fora (folgaOc) sai dela e da espessura da lateral. Até a 19g a folga por fora era fixa em 10 mm,
// certa só para lateral de 16 mm. O projeto antigo (sem intOc) não muda sozinho: dá alerta com "corrigir para mim". Número digitado à mão (diferente de 10) é respeitado.
// folgaMais (19s, Klaus 25/12): a caixa sai 1 mm mais estreita que o número do manual, para um erro pequeno da serra não prender a gaveta. A Blum aceita até 1,5 mm mais estreita,
// por isso o arredondamento fica entre 0,5 e 1,5 mm. Projeto salvo antes não tem essa marca e não muda sozinho: a prova real mostra o botão "Dar 1 mm de folga".
const INT_OC = 42, corrVelha = c => !!c && c.tipo === 'oculta' && c.intOc == null && (c.folgaOc == null || +c.folgaOc === 10);
function corrNova(c) { if (!corrVelha(c)) return c; if (c.ficha === 'blumT' && !c.menosComp) c.menosComp = 10; delete c.folgaOc; c.intOc = INT_OC; c.folgaMais = 1; return c; }
// espessura medida com paquímetro (Klaus 22/12): o.reais = { 15: 14.8 }. A chapa continua se chamando 15 mm na loja; as contas usam a medida real
const realEsp = (o, e) => { const v = o.reais && +o.reais[e]; return v > 0 && Math.abs(v - e) <= folgaEsp(e) + 0.001 ? v : e; };
const folgaEsp = e => e <= 3 ? 0.5 : 1;   // mais longe que isso não é a chapa que está no projeto
// junta a ficha do projeto com os padrões do tipo (projetos antigos só têm amort e folga)
const corrDe = o => { const c = o.corredica || {}, base = CORR_FICHAS[c.tipo === 'oculta' ? 'oculta' : 'tele']; const f = Object.assign({}, base, c); f.folgaMais = f.tipo === 'oculta' && +c.folgaMais === 1 ? 1 : 0; if (f.tipo === 'oculta') { const t = realEsp(o, o.t || 15); f.linha = f.alt / 2; if (c.intOc == null) { f.folgaOc = c.folgaOc != null ? +c.folgaOc : 10; f.intOc = r1(f.folgaOc + 2 * t); } else f.folgaOc = r1(f.intOc - 2 * t); } return f; };
// fundo da gaveta (Klaus 23/12): o.fundoGav = { fix, esp }. Sem essa escolha vale o de sempre: telescópica com 6 mm parafusado por baixo; oculta com a chapa da caixa entre as laterais.
// baixo: parafusado por baixo (só telescópica; na oculta o trilho passa ali). rasgo: canal aberto pela loja na face de dentro. entre: chapa grossa entre as laterais, parafusada pelos lados.
// Rasgo: menos da metade da chapa (sobram 8 mm na de 15), 0,5 mm mais largo que o fundo, e o fundo fica 1 mm antes do fim dele. FG_DIST: borda de baixo até o rasgo (na oculta quem manda é o manual, 13 mm)
const FG_ESPS = [6, 9], FG_PROF = 7, FG_FOLGA = 0.5, FG_DIST = 10, FG_NOMES = { baixo: 'Parafusado por baixo', rasgo: 'Encaixado no rasgo', entre: 'Chapa grossa entre as laterais' };
function fundoGavDe(o) {
  const cf = corrDe(o), oc = cf.tipo === 'oculta', q = o.fundoGav || {}, fix = q.fix === 'rasgo' || q.fix === 'entre' ? q.fix : oc ? 'entre' : 'baixo', esp = fix === 'entre' ? o.t : FG_ESPS.includes(+q.esp) ? +q.esp : 6, er = fix === 'baixo' ? esp : realEsp(o, esp);
  return { fix, esp, er, oc, y: fix === 'baixo' ? -esp : oc ? cf.rebaixo : fix === 'rasgo' ? FG_DIST : 0, prof: fix === 'rasgo' ? FG_PROF : 0, larg: fix === 'rasgo' ? r1(er + FG_FOLGA) : 0 };   // y: da borda de baixo da lateral até a face de baixo do fundo
}
// quanto o fundo desce no meio (mm), apoiado nos 4 lados: conta nossa, com 60 kg por m² (15 kg numa gaveta de 55 × 45), MDF de 3000 N/mm² (EN 310) e o dobro com o tempo
const FG_CARGA = 60, FG_DESCE = 5;
function fundoDesce(e, a, b) {
  const m = Math.min(a, b), k = Math.max(a, b) / m, T = [[1, .00406], [1.2, .00564], [1.4, .00705], [1.6, .0083], [1.8, .00931], [2, .01013], [3, .01223], [5, .01297]], i = Math.max(1, T.findIndex(x => x[0] >= k)), [x0, y0] = T[i - 1], [x1, y1] = T[i];
  return r1(2 * (k >= 5 ? .0130 : y0 + (y1 - y0) * (k - x0) / (x1 - x0)) * FG_CARGA * 9.81e-6 * m ** 4 / (3000 * e ** 3 / (12 * 0.91)));
}
// LED de embutir (Klaus 24/12): perfil com difusor num rasgo reto feito pela loja. A medida do rasgo é a do perfil comprado (o.led.larg × o.led.prof); LED_Y: da borda de trás da peça até o rasgo.
// 80 mm deixa o rasgo entre o 1º parafuso (a 50 mm) e o 2º, e a luz lava o fundo do móvel sem a fita aparecer. O fio desce por um canal igual nas costas do fundo.
const LED = { larg: 23, prof: 8, wm: 9.6, modo: 'rasgo' }, LED_Y = 80, LED_BARRA = 2000, LED_FONTES = [36, 60, 100, 150, 200];
// barras de perfil: corta os pedaços maiores primeiro (4 mm de serra)
function barrasDe(lens, barra) { const b = []; lens.slice().sort((x, y) => y - x).forEach(l => { while (l > barra) { b.push(0); l = r1(l - barra); } let i = b.findIndex(x => x >= l + 4 || x === l); if (i < 0) i = b.push(barra) - 1; b[i] = Math.max(0, b[i] - l - 4); }); return b.length; }
function ferrLed(L) {   // L = { larg, prof, wm, modo, runs: [{ onde, comp, qtd }] }
  const lens = L.runs.flatMap(x => Array(x.qtd).fill(x.comp)), mm = lens.reduce((s, x) => s + x, 0), ped = {}, vg = v => String(r1(v)).replace('.', ','); lens.forEach(l => ped[l] = (ped[l] || 0) + 1);
  const w = Math.round(mm / 1000 * L.wm), pede = w * 1.2, n = Math.max(1, Math.ceil(pede / 200)), fonte = LED_FONTES.find(v => v >= pede / n), sb = L.modo === 'sobrepor';
  L.total = mm; L.watts = w; L.fonte = fonte; L.nFonte = n;
  return [
    { led: 1, item: `Perfil de LED de ${sb ? 'sobrepor' : 'embutir'}, com difusor e tampinhas`, qtd: barrasDe(lens, LED_BARRA), un: 'barra de 2 m', esp: `${sb ? 'Parafusado na chapa, sem rasgo' : `Para rasgo de ${vg(L.larg)} × ${vg(L.prof)} mm`}. Cortar ${Object.keys(ped).sort((a, b) => b - a).map(l => `${ped[l]} de ${vg(l)} mm`).join(', ')}` },
    { led: 1, item: `Fita de LED 12 V, branco quente (3000 K), ${vg(L.wm)} W por metro`, qtd: Math.ceil(mm / 1000 * 1.05), un: 'm', esp: `${lens.length} pedaço${lens.length > 1 ? 's' : ''}, ${vg(mm / 1000)} m no total. Cada pedaço é ligado direto na fonte, nunca um no fim do outro` },
    { led: 1, item: `Fonte 12 V para fita de LED, ${fonte} W`, qtd: n, un: '', esp: `As fitas gastam ${w} W; a fonte tem 20% de sobra. Fica atrás de uma porta, em lugar ventilado` },
    { led: 1, item: 'Interruptor ou sensor para LED 12 V', qtd: 1, un: '', esp: `Confira na embalagem se aguenta ${w} W` },
    { led: 1, item: 'Fio paralelo 2 × 0,75 mm²', qtd: Math.ceil(lens.length * 2.5), un: 'm', esp: 'Cerca de 2,5 m por pedaço, até a fonte' }
  ];
}
const HC = 45, LINHA_C = 40, GAV_INT_H = 170, TIRA_G = 100;   // gaveteiro interno: altura de cada gaveta (auto) e largura das tiras de cima e de baixo   // corrediça telescópica de 45 mm de altura; centro dela a 40 mm do piso do vão de cada gaveta
// dobradiça fora das faixas proibidas (prateleiras, junção de módulos): muda só as que batem, para o lado mais perto
const dobLivre = (dy, hTot, y0, faixas) => {
  const bate = c => faixas.some(([a, b]) => y0 + c > a - BASE_DOB && y0 + c < b + BASE_DOB);
  const out = dy.slice();
  out.forEach((c0, j) => {
    if (!bate(c0)) return;
    for (let k = 5; k <= 400; k += 5) for (const s of [-1, 1]) {
      const c = c0 + s * k;
      if (c < 70 || c > hTot - 70 || bate(c) || out.some((o2, m) => m !== j && Math.abs(o2 - c) < 100)) continue;
      out[j] = Math.round(c * 10) / 10; return;
    }
  });
  return out;
};
const parafTamp = soma => [40, 35, 30, 25, 20, 16].find(v => v <= soma - 3) || 16;   // tamponamento: maior parafuso de loja que não atravessa (chapas somadas menos 3 mm)
const parafPassa = soma => [40, 45, 50, 60].find(v => v >= soma + 24) || 60;   // parafuso de loja que atravessa a soma (lateral + forro) e entra pelo menos 24 mm na peça seguinte
// fita de borda só na máquina da loja (Klaus 22/12: nunca à mão). Cada loja fita chapa a partir de uma espessura (o.fitaMin); o app escolhe a chapa que ela consegue entregar
const FITA_MIN = 6, ESP_FORRO = [3, 6, 9, 15], ESP_FUNDO = [6, 9, 15, 18], fitaMinDe = o => +o.fitaMin > 0 ? +o.fitaMin : FITA_MIN, espFita = (lista, quer, min) => lista.find(e => e >= Math.max(quer, min)) || lista[lista.length - 1];
// o fundo sobreposto leva fita quando as costas aparecem ou quando encosta no chão
const fundoFitado = o => o.fundo.tipo !== 'embutido' && !!(o.costas || !o.rodizio.usa && !o.parede && !o._abaixo && !(o.baseSolta && o.baseSolta.usa) && !(o.rodape && o.rodape.usa));
function ajustaFita(o, min) {   // muda o mínimo da loja e troca o forro e o fundo; "quer" guarda o que a pessoa tinha escolhido, para voltar se a loja conseguir
  o.fitaMin = min;
  const f = o.forro && o.forro.usa ? o.forro : null, qf = o.fundo.quer || o.fundo.esp;
  if (f) { const q = f.quer || f.esp || 6, e = espFita(ESP_FORRO, q, min); f.quer = q; if (e !== f.esp) { f.esp = e; delete f.real; } }
  if (fundoFitado(o)) { const e = espFita(ESP_FUNDO, qf, min); if (e !== o.fundo.esp) { o.fundo.quer = qf; o.fundo.esp = e; } }
}
// fundo do forro: até 6 mm, sem fita nenhuma (as bordas ficam atrás dos outros forros). FORRO_FG: 1 mm de folga nas peças que entram com a caixa já montada e forrada
const FORRO_FUN = 6, FORRO_FG = 1, fundoForro = o => ({ tipo: 'embutido', esp: o.t >= 18 ? 18 : 15 });
const FORRO_REC = 10, NICHO_MIN = 100;   // filete de acabamento (Klaus 22/12): todo o revestimento, a prateleira e a divisória param 1 cm para dentro da frente, e a caixa de fora vira uma moldura; nicho lado a lado com no mínimo 10 cm
const nPar = (L, esp) => Math.max(2, Math.ceil((L - 100) / esp - 1e-9) + 1);
const nCad = L => Math.max(2, Math.ceil((L - 100) / 200 - 1e-9) + 1);
const pos = (L, n) => Array.from({ length: n }, (_, i) => n === 1 ? L / 2 : +(50 + i * (L - 100) / (n - 1)).toFixed(1));
const compra = n => n ? Math.ceil(n * 1.1 - 1e-9) : 0;
const r1 = v => Math.round(v * 10) / 10;

// ---------- medidas reais (Klaus 22/12): o que se mede na loja antes de liberar o corte ----------
// Cada campo é uma medida de verdade que entra na conta. Se um deles mudar depois (outra chapa, outra corrediça), a confirmação cai e o corte tranca de novo.
const optsDe = p => [p.opt].concat((p.modulos || []).map(m => m.opt).filter(Boolean));
function medirCampos(p, R) {
  const L = [], rs = R.mods || [R], os = rs.map(r => r.p.opt), esp = {}, virg = v => String(v).replace('.', ',');
  R.pecas.forEach(x => { if (/^gab/.test(x.cod || '') || x.solto) return; const g = esp[x.esp] = esp[x.esp] || { n: 0, nomes: [], cores: [] }; g.n += x.qtd; [[g.nomes, x.nome.split(' (')[0].toLowerCase()], [g.cores, x.corTxt]].forEach(([l, v]) => { if (v && !l.includes(v)) l.push(v); }); });   // gabarito e fundo de gaveta parafusado por baixo não mudam nenhuma conta
  Object.keys(esp).map(Number).sort((a, b) => b - a).forEach(e => { const g = esp[e], fo = os.map(o => o.forro).find(f => f && f.usa && +f.esp === e && +f.real > 0), d = folgaEsp(e);
    L.push({ k: 'esp' + e, esp: e, grupo: 'chapa', nome: `Chapa de ${e} mm`, padrao: e, val: fo ? +fo.real : realEsp(p.opt, e), min: e - d, max: e + d, passo: 0.1, onde: `${g.n} peça${g.n > 1 ? 's' : ''}: ${g.nomes.slice(0, 4).join(', ')}${g.nomes.length > 4 ? '…' : ''}`, cores: g.cores, ruim: `A chapa de ${e} mm costuma ter entre ${virg(e - d)} e ${virg(e + d)} mm. Meça de novo. Se der isso mesmo, a chapa é outra: troque a espessura no projeto.` }); });
  L.push({ k: 'fita', grupo: 'fita', nome: 'Fita de borda', padrao: +p.opt.fita, val: +p.opt.fita, min: 0.3, max: 3, passo: 0.05, onde: 'Espessura da fita que a máquina da loja vai colar', ruim: 'A fita de borda tem entre 0,3 e 3 mm.' });
  if (R.nGav) { const c = corrDe(p.opt), oc = c.tipo === 'oculta';
    if (oc) L.push({ k: 'corrOc', grupo: 'corr', nome: 'Gaveta por dentro, menor que o vão', padrao: 42, val: c.intOc, min: 30, max: 60, passo: 0.5, onde: 'No manual da corrediça: "largura interna da gaveta = vão menos ..."', ruim: 'Nos manuais, esse número fica entre 30 e 60 mm (na Blum é 42).' },
      { k: 'corrMC', grupo: 'corr', nome: 'Gaveta mais curta que a corrediça', padrao: 10, val: +c.menosComp || 0, min: 0, max: 30, passo: 1, onde: 'No manual: comprimento da gaveta = comprimento da corrediça menos ...', ruim: 'Nos manuais, esse número fica entre 0 e 30 mm (na Blum é 10).' });
    else L.push({ k: 'corrf', grupo: 'corr', nome: 'Folga de cada lado da gaveta', padrao: 12.7, val: +c.folga, min: 12, max: 14, passo: 0.1, onde: 'Na embalagem da corrediça, ou meça a espessura dela fechada', ruim: 'A corrediça telescópica pede entre 12 e 14 mm de cada lado. Confira se não é a soma dos dois lados.' });
    L.push({ k: 'corrMarca', grupo: 'corr', txt: true, nome: 'Marca e modelo da corrediça', padrao: '', val: c.marca || '', opcional: !oc, onde: oc ? 'Cada marca de corrediça oculta pede medidas diferentes' : 'Como está na embalagem', ruim: 'Escreva a marca e o modelo.' }); }
  const rz = os.find(o => o.rodizio && o.rodizio.usa), pf = os.find(o => o.puxador.tipo === 'perfil');
  if (rz) L.push({ k: 'rodH', grupo: 'ferr', nome: 'Altura do rodízio', padrao: +rz.rodizio.h, val: +rz.rodizio.h, min: 25, max: 200, passo: 1, onde: 'Do chão até a chapinha que parafusa no móvel', ruim: 'A altura do rodízio fica entre 25 e 200 mm.' });
  if (pf) L.push({ k: 'perfH', grupo: 'ferr', nome: 'Quanto o perfil puxador sai da chapa', padrao: +pf.puxador.h, val: +pf.puxador.h, min: 5, max: 60, passo: 0.5, onde: 'Encaixe o perfil numa sobra e meça o que passa da borda', ruim: 'O perfil sai entre 5 e 60 mm da chapa.' });
  return L;
}
const medidasSig = (p, R) => medirCampos(p, R).map(c => c.k + '=' + c.val).join('|');
const medidasOk = (p, R) => /cortado|montado|entregue/.test(p.status || '') || !!(p.medidas && p.medidas.sig === medidasSig(p, R));
function aplicarMedidas(p, v) {   // v = { esp15: 14.8, corrf: 12.7, ... }; devolve o projeto com as medidas em todos os módulos (falta assinar com assinarMedidas depois de recalcular)
  optsDe(p).forEach(o => {
    Object.keys(v).forEach(k => { if (!/^esp/.test(k)) return; const e = +k.slice(3); o.reais = Object.assign({}, o.reais); if (Math.abs(v[k] - e) < 0.05) delete o.reais[e]; else o.reais[e] = v[k]; if (o.forro && o.forro.usa && +o.forro.esp === e) o.forro.real = v[k]; });
    if (o.reais && !Object.keys(o.reais).length) delete o.reais;
    if (v.fita > 0) o.fita = v.fita;
    const c = o.corredica || (o.corredica = {}); if (v.corrf > 0) c.folga = v.corrf; if (v.corrOc > 0) { c.intOc = v.corrOc; delete c.folgaOc; } if (v.corrMC != null) c.menosComp = v.corrMC; if (v.corrMarca != null) c.marca = v.corrMarca;
    if (v.rodH > 0 && o.rodizio) o.rodizio.h = v.rodH; if (v.perfH > 0 && o.puxador.tipo === 'perfil') o.puxador.h = v.perfH;
  }); return p;
}
const assinarMedidas = (p, R, em) => { p.medidas = { em: em || Date.now(), sig: medidasSig(p, R) }; return p; };
function limparMedidas(p) { optsDe(p).forEach(o => { delete o.reais; if (o.forro) delete o.forro.real; }); delete p.medidas; return p; }

// Peça: arestas a (comprimento da medida A) e b; fA = nº de lados de comprimento A com fita.
function peca(nome, A, B, esp, qtd, fA, fB, extra) {
  A = r1(A); B = r1(B);
  let L = A, C = B, fL = fA, fC = fB;
  if (B > A) { L = B; C = A; fL = fB; fC = fA; }
  return Object.assign({ nome, L, C, esp, qtd, mais: fL, menos: fC }, extra || {});
}

function calcular(p) {
  const o = p.opt, t = realEsp(o, o.t), t18 = realEsp(o, 18), al = [], av = [];
  // base solta (Klaus 19/12): quadro montado à parte (frente, trás, lados e travessas), todo fitado porque fica no chão.
  // Ela fica recuada do rodapé da casa (atrás e no lado da parede) e o móvel vai por cima, encostado na parede. A altura dela sai da altura do móvel (A7).
  const bs0 = o.baseSolta && o.baseSolta.usa && !o.rodizio.usa && !o.parede && !o._abaixo ? o.baseSolta : null;
  const rp = o.rodape && o.rodape.usa && !o.rodizio.usa && !o.parede && !bs0 ? o.rodape : null, rc = o.rodCasa || { h: 0, e: 0 };
  // base por fora (Klaus 26/12): na caixa que fica em cima de outra, a base vai de ponta a ponta, embaixo das laterais, igual ao tampo da caixa de baixo. O tamanho de fora e os vãos não mudam. lb: quanto a lateral perde embaixo
  // caixa fechada por dentro (Klaus 26/12): tampo e base entre as laterais, que vão inteiras de cima a baixo. De lado só se vê a lateral. O tamanho de fora e os vãos não mudam. tt: quanto a lateral perde em cima (0 = inteira)
  const td = !!o.caixaDentro && !o.travessas && !(o.bau && o.bau.usa) && !(o.forro && o.forro.usa), tt = td ? 0 : t;
  const lb = o.baseFora && o._abaixo && !td && !bs0 && !rp && !o.rodizio.usa && !(o.bau && o.bau.usa) && !(o.forro && o.forro.usa) ? t : 0;
  const noChao = !o.rodizio.usa && !o.parede && !o._abaixo && !bs0 && !rp;   // a borda de baixo encosta no chão: leva fita (umidade, Klaus 19/12)
  // puxador passante (Klaus 18/12): a própria frente passa da caixa e vira o puxador. Aéreo: passa para baixo; no chão: para cima.
  // A altura do móvel não muda (A7): a caixa encolhe o que a frente passa. Com tamponamento, a frente sobe na altura dele e ele fica recuado.
  // Frente embutida, ou módulo com outro encostado do lado de puxar: não passa; fica uma fresta de pas mm para os dedos.
  const pas = o.puxador.tipo === 'passante' ? (+o.puxador.pas > 0 ? +o.puxador.pas : 20) : 0, pasBaixo = !!o.parede;
  const cv = cavaDe(o);
  const nCol0 = Math.max(1, (p.colL && p.colL.length) || 1), pasBorda0 = Array.from({ length: nCol0 }, (_, c) => { const l = p.andares.filter(a => Math.min(nCol0 - 1, Math.max(0, a.col || 0)) === c); return pasBaixo ? l[0] : l[l.length - 1]; });
  const pasLivre = !!pas && o.frentes !== 'embutidas' && !(pasBaixo ? o._abaixo : o._acima) && pasBorda0.some(a => a && (a.tipo === 'gavetas' && !a.interno || a.tipo === 'portas' && !o.semPorta));
  const pasE = !pasLivre ? 0 : !pasBaixo && o.tamp.usa ? Math.min(pas, realEsp(o, o.tamp.esp)) : pas;
  const hPasB = pasBaixo ? pasE : 0, hPasC = !pasBaixo && !o.tamp.usa ? pasE : 0, tampRec = pasE && !pasBaixo && o.tamp.usa ? PAS_DEDO : 0;
  const hRod = (o.rodizio.usa ? o.rodizio.h : rp ? rp.h : bs0 ? Math.max(30, +bs0.h || 0) : 0) + hPasB;
  // baú (Klaus 19/12): o tampo vira uma tampa que abre para cima, presa atrás por dobradiças, com pistão a gás (ou compasso) segurando aberta.
  // A tampa passa "pega" mm na frente (padrão 2 cm) para os dedos levantarem: a caixa fica pega mm mais rasa, a profundidade do móvel não muda.
  const bau = o.bau && o.bau.usa ? o.bau : null, pega = bau ? Math.max(0, Math.min(40, bau.pega != null ? +bau.pega : 20)) : 0;
  // baú encostado na parede atrás (Klaus 19/12): a tampa fica RECUO_PAR mm para dentro atrás e leva dobradiça curva, para abrir sem bater na parede
  const bauPar = !!bau && (bau.parede != null ? !!bau.parede : !o.costas), recB = bauPar ? RECUO_PAR : 0;
  const tE = o.tamp.usa ? realEsp(o, o.tamp.esp) : 0, sob = o.tamp.usa ? o.tamp.sobra : 0;
  const W = p.L - 2 * sob, D = p.P - sob - pega, H = p.A - hRod - tE - hPasC;
  const Wi = W - 2 * t, Hi = H - 2 * t;
  // forro interno (Klaus 22/12): a caixa de 15 mm fica por fora (ex.: amadeirada) e uma chapa fina, de outra cor, reveste por dentro as laterais, a base e o tampo.
  // Wi e Hi continuam sendo o vão da caixa; o vão livre perde 2 espessuras do forro (WiF, HiF). As laterais do forro vão inteiras; as peças da base e do tampo entram entre elas.
  const fo0 = o.forro && o.forro.usa ? o.forro : null, foOk = nCol0 === 1 && !bau && !o.travessas && p.andares.every(a => a.tipo === 'vao');
  const foEsp = fo0 ? +fo0.esp || 6 : 0, fe = fo0 && foOk ? (+fo0.real > 0 ? Math.max(foEsp - 1, Math.min(foEsp + 1, +fo0.real)) : realEsp(o, foEsp)) : 0;
  const WiF = Wi - 2 * fe, HiF = Hi - 2 * fe;
  const tfN = o.fundo.esp, tf = realEsp(o, tfN), emb = o.fundo.tipo === 'embutido';
  // costas do forro (Klaus 22/12): o fundo da caixa fica por dentro dela, na cor de fora, e na frente dele vai um fundo fino na cor de dentro. É a 1ª peça do forro a entrar
  const ffEsp = fe ? Math.min(FORRO_FUN, foEsp) : 0, ff = !fe ? 0 : ffEsp === foEsp ? fe : realEsp(o, ffEsp), fg = fe ? FORRO_FG : 0, rec = fe ? FORRO_REC : 0;
  const Din = r1(D - tf - ff - fg - rec);   // fundo embutido: atrás das prateleiras; sobreposto: pregado atrás
  const Dcx = emb ? D : D - tf;       // profundidade de laterais, base e tampo
  const esp = o.reforco === 'reforcada' ? 100 : o.reforco === 'padrao' ? 150 :
    (o.rodizio.usa || o.parede || p.andares.some(a => a.tipo === 'forno') ? 100 : 150);   // aéreo (suspenso) também reforçado (Klaus 18/12)

  const repartir = (total, lista, n, nome, extra) => {   // lista: medidas escolhidas (0 = automático)
    const v = Array.from({ length: n }, (_, i) => +(lista && lista[i]) || 0);
    const fixo = v.reduce((s, x) => s + x, 0), autos = v.filter(x => !x).length;
    if (autos) { const r = (total - fixo) / autos; return v.map(x => x || r1(r)); }
    if (Math.abs(fixo - total) > 0.5) al.push(Object.assign({ tipo: 'erro', id: 'rep', txt: `As ${nome} escolhidas somam ${r1(fixo / 10)} cm, mas o espaço é ${r1(total / 10)} cm.`, fix: 'Deixar a última automática' }, extra || {}));
    return v;
  };

  // ---------- colunas (divisórias inteiras, de cima a baixo) ----------
  const nCol = Math.max(1, (p.colL && p.colL.length) || 1);
  const colW = repartir(WiF - (nCol - 1) * t, p.colL, nCol, 'larguras das colunas', { col: true });
  const colunas = []; { let x = fe; colW.forEach((w, c) => { colunas.push({ c, w: r1(w), x0: r1(x), andares: [] }); x += w + t; }); }
  const divCol = colunas.slice(1).map(k => r1(k.x0 - t / 2));
  colunas.forEach(k => { if (nCol > 1 && k.w < 150) al.push({ tipo: 'erro', id: 'colEstreita', txt: `A coluna ${k.c + 1} ficou com ${r1(k.w / 10)} cm de largura por dentro. O mínimo é 15 cm.`, fix: 'Dividir as colunas igualmente' }); });

  // ---------- alturas dos andares (cada coluna tem os seus) ----------
  const andares = p.andares.map((a, i) => Object.assign({}, a, { idx: i, col: Math.min(nCol - 1, Math.max(0, a.col || 0)) }));
  andares.forEach(a => colunas[a.col].andares.push(a));
  let prats = 0;
  colunas.forEach(k => {
    const lst = k.andares;
    if (!lst.length) { lst.push(Object.assign({ tipo: 'vao', h: 0, idx: -1, col: k.c, vazio: true })); }
    let fixo = 0, autos = [];
    lst.forEach(a => {
      a.x0 = k.x0; a.w = k.w;
      if (a.tipo === 'forno') a.hh = a.fA + a.folga;
      else if (a.h > 0) a.hh = a.h;
      else { a.hh = 0; autos.push(a); }
      fixo += a.hh;
    });
    prats += Math.max(0, lst.length - 1);
    const livre = HiF - fixo - Math.max(0, lst.length - 1) * t;
    const comF = autos.filter(a => a.f > 0);
    if (comF.length) {   // arranjo por tamanhos: cada andar automático pelo peso dele
      const medio = comF.reduce((s, a) => s + a.f, 0) / comF.length, mins = autos.map(minAndar), falta = Math.ceil((mins.reduce((s, x) => s + x, 0) - livre) / 10) * 10;
      if (falta > 0) { k.falta = true; const ng = autos.reduce((s, a) => s + (a.tipo === 'gavetas' ? a.lin || 1 : 0), 0);
        al.push({ tipo: 'erro', id: 'arrAlt', col: k.c, falta, txt: `${ng} gaveta${ng > 1 ? 's' : ''}${lst.some(a => a.tipo === 'vao') ? ' e o nicho' : ''} não cabem nesta altura: cada gaveta precisa de pelo menos ${GAV_MIN_H / 10} cm e o nicho, de ${ANDAR_MIN / 10} cm. Você também pode usar menos gavetas.`, fix: `Aumentar a altura do móvel para ${r1((p.A + falta) / 10)} cm` }); }
      if (autos.every(a => a.tipo === 'gavetas' ? a.prop && a.prop.length === (a.lin || 1) : a.tipo === 'vao' && a.f > 0)) {   // conta única da coluna: gavetas do mesmo tamanho ficam iguais também acima e abaixo do nicho
        const it = []; autos.forEach(a => a.tipo === 'gavetas' ? a.prop.forEach(x => it.push([a, x, GAV_MIN_H])) : it.push([a, a.f, ANDAR_MIN]));
        const hs = porPeso(livre, it.map(x => x[1]), it.map(x => x[2]), it.findIndex(x => x[0].tipo === 'vao')); autos.forEach(a => { const q = hs.filter((h, i) => it[i][0] === a); a.hh = r1(q.reduce((s, h) => s + h, 0)); if (a.tipo === 'gavetas') a._rows = q; });
      } else { const hs = porPeso(livre, autos.map(a => a.f > 0 ? a.f : medio), mins); autos.forEach((a, i) => a.hh = hs[i]); }
    }
    else if (autos.length) autos.forEach(a => a.hh = r1(livre / autos.length));
    else if (Math.abs(livre) > 0.5) al.push({ tipo: 'erro', id: 'soma', col: k.c, txt: `A soma das alturas dos andares${nCol > 1 ? ' da coluna ' + (k.c + 1) : ''} não fecha com a altura do móvel: ${livre > 0 ? 'sobram' : 'faltam'} ${Math.abs(r1(livre))} mm.`, fix: 'Deixar o andar de baixo automático' });
    lst.forEach(a => { if (k.falta) a._falta = true; else if (a.hh < (a.f > 0 ? minAndar(a) : ANDAR_MIN)) al.push({ tipo: 'erro', id: 'baixo', txt: `Um andar (${nomeAndar(a)}) ficou com ${r1(a.hh)} mm de altura. O mínimo é 120 mm.`, fix: 'Aumentar a altura do móvel' }); });
    // posição (de baixo, dentro da caixa) de cada andar
    let y = t + fe;
    lst.forEach((a, i) => { a.y0 = r1(y); a.y1 = r1(y + a.hh); y += a.hh; if (i < lst.length - 1) { a.pratY = r1(y); a.pratW = k.w; y += t; } });
  });
  colunas.forEach(k => k.andares.forEach(a => { if (a.vazio) andares.push(a); }));

  // puxador passante: quanto a frente cresce (+) ou encolhe (−) na borda de puxar (em cima; no aéreo, embaixo)
  const temFrente = b => !!b && (b.tipo === 'portas' || (b.tipo === 'gavetas' && !b.interno));
  const pasBorda = (a, embF) => {
    if (!pas) return 0;
    const ca = colunas[a.col].andares, ia = ca.indexOf(a);
    if (pasBaixo ? ia === 0 : ia === ca.length - 1) return pasE ? pasE : -(embF ? pas - o.folgaFrente : pas);
    return temFrente(ca[pasBaixo ? ia - 1 : ia + 1]) ? -(pas - 3) : 0;
  };

  // ---------- LED (o.led.onde = { tampo, nicho, pint, lat }) ----------
  const ld = o.led && o.led.usa ? Object.assign({}, LED, o.led) : null, ldO = ld && ld.onde || {}, ldR = ld && ld.modo !== 'sobrepor', ldRuns = [], luz = [];   // luz: onde a fita acende, em mm da caixa (x por dentro, y da base, z das costas)
  const ledDe = (face, borda, comp) => ldR ? { led: { face, borda, y: LED_Y, larg: +ld.larg, prof: +ld.prof, comp: r1(comp) } } : {};
  const acende = (onde, comp, qtd, l) => { ldRuns.push({ onde, comp: r1(comp), qtd }); l.forEach(q => luz.push(q)); };
  const comL = ldR ? ' (com rasgo do LED)' : '';
  // ---------- peças ----------
  const pcs = [];
  const fitaLat = [1 + (o.costas ? 1 : 0), (!lb && (o.rodizio.usa || o.parede || bs0 || rp || noChao) ? 1 : 0) + (td && !o._acima && !o.tamp.usa ? 1 : 0)];   // por dentro, a borda de cima da lateral aparece quando não há outra caixa nem tamponamento em cima
    // borda de baixo: aparece (rodízio, aéreo, base solta) ou encosta no chão
  if (ldO.lat) {
    const cp = r1(H - tt - lb + (rp ? hRod : 0)), nmL = ldO.lat === 'esq' ? ['esquerda', 'direita'] : ['direita', 'esquerda'];
    pcs.push(peca(`Lateral ${nmL[0]}${comL}`, cp, Dcx, t, 1, fitaLat[0], fitaLat[1], Object.assign({ cod: 'lat' }, ledDe('a de dentro do móvel', 'de trás', cp))));
    pcs.push(peca(`Lateral ${nmL[1]}`, cp, Dcx, t, 1, fitaLat[0], fitaLat[1], { cod: 'lat' }));
    acende(`em pé, na lateral ${nmL[0]}`, Hi, 1, [{ x: ldO.lat === 'esq' ? -1 : Wi - 3, y: t, z: LED_Y, w: 4, h: Hi, d: +ld.larg }]);
  } else pcs.push(peca('Lateral', H - tt - lb + (rp ? hRod : 0), Dcx, t, 2, fitaLat[0], fitaLat[1], { cod: 'lat' }));
  // rodapé do móvel: laterais descem até o chão; uma tira na frente (recuada) e uma travessa atrás, entre as laterais
  const recorte = rc.h > 0 && rc.e > 0 && !o.parede && !o.costas ? { h: rc.h + 5, e: rc.e + 5 } : null;
  if (rp) {
    pcs.push(peca('Rodapé do móvel (frente)', Wi, hRod, t, 1, 1, 0, { cod: 'rodape' }));   // borda de baixo no chão: fita
    pcs.push(peca('Travessa de trás do rodapé', Wi, hRod, t, 1, 1, 0, { cod: 'rodapeT' }));
  }
  // base solta: recuo atrás e no lado da parede = espessura do rodapé da casa + 5 mm; na frente e nos lados livres, o recuo escolhido
  let bs = null;
  if (bs0) {
    const temRc = rc.h > 0 && rc.e > 0, recPar = temRc ? rc.e + 5 : 0, recF = Math.max(0, +bs0.recuo || 0);
    const parE = ['esq', 'ambos'].includes(o.encParede), parD = ['dir', 'ambos'].includes(o.encParede);
    const recT = o.costas ? recF : recPar, vz = o._viz || '', recL = parE ? recPar : /esq|ambos/.test(vz) ? 0 : recF, recR = parD ? recPar : /dir|ambos/.test(vz) ? 0 : recF;   // _viz: do lado do módulo vizinho a base vai até a ponta, para não abrir um buraco entre as duas
    const Wb = r1(W - recL - recR), Db = r1(Dcx + (emb ? 0 : tf) - recT - recF), Ls = r1(Db - 2 * t), hb = hRod - hPasB;
    const nTr = Math.max(0, Math.ceil(Wb / 300 - 1e-9) - 1);   // travessa por dentro a cada 30 cm, no máximo (Klaus 19/12)
    bs = { h: hb, Wb, Db, Ls, recT, recF, recL, recR, parE, parD, nTr, temRc, xTr: Array.from({ length: nTr }, (_, i) => r1((i + 1) * Wb / (nTr + 1))) };
    // moldura fechada de 4 peças (Klaus 19/12): frente e trás por fora, laterais entre elas; travessas por dentro
    pcs.push(peca('Base solta: frente', Wb, hb, t, 1, 2, 2, { cod: 'bsF' }));
    pcs.push(peca('Base solta: trás', Wb, hb, t, 1, 2, 2, { cod: 'bsT' }));
    pcs.push(peca('Base solta: lateral esquerda', Ls, hb, t, 1, 2, 2, { cod: 'bsLE' }));
    pcs.push(peca('Base solta: lateral direita', Ls, hb, t, 1, 2, 2, { cod: 'bsLD' }));
    if (nTr) pcs.push(peca('Base solta: travessa de dentro', Ls, hb, t, nTr, 2, 2, { cod: 'bsTr' }));
  }
  // baú: o andar de cima (único, 1 coluna) é o espaço do baú, fechado na frente por uma frente fixa, embutida entre as laterais
  const bauA = bau ? colunas[0].andares[colunas[0].andares.length - 1] : null;
  if (bau) {
    pcs.push(peca('Tampa do baú (abre para cima)', W, Dcx + (emb ? 0 : tf) + pega - recB, t, 1, 2, 2, { cod: 'bauT' }));
    pcs.push(peca('Frente fixa do baú (entre as laterais)', Wi, bauA.hh, t, 1, 1, 0, { cod: 'bauF' }));
  }
  else if (o.travessas) pcs.push(peca('Travessa do tampo (frente e trás)', W, 100, t, 2, 1, 0, { cod: 'tampo' }));
  else if (td) pcs.push(peca((o.tamp.usa ? 'Tampo da caixa (entre as laterais)' : 'Tampo (entre as laterais)') + (ldO.tampo ? comL : ''), Wi, Dcx, t, 1, 1 + (o.costas ? 1 : 0), 0, Object.assign({ cod: 'tampo' }, ldO.tampo ? ledDe('a de baixo', 'de trás', Wi) : {})));
  else pcs.push(peca((o.tamp.usa ? 'Tampo da caixa (sobre as laterais)' : 'Tampo (sobre as laterais)') + (ldO.tampo ? comL : ''), W, Dcx, t, 1, 1 + (o.costas ? 1 : 0), 2, Object.assign({ cod: 'tampo' }, ldO.tampo ? ledDe('a de baixo', 'de trás', W) : {})));
  if (ldO.tampo && !bau && !o.travessas) acende('embaixo do tampo', Wi, 1, [{ x: 0, y: r1(H - t - 3), z: LED_Y, w: Wi, h: 4, d: +ld.larg }]);
  if (lb) pcs.push(peca('Base (de ponta a ponta, embaixo das laterais)', W, Dcx, t, 1, 1 + (o.costas ? 1 : 0), 2, { cod: 'base' }));   // aparece nas pontas: fita igual à do tampo
  else pcs.push(peca('Base', Wi, Dcx, t, 1, noChao ? 2 : 1 + (o.costas ? 1 : 0), noChao ? 2 : 0, { cod: 'base' }));   // direto no chão: a base toda fitada, mesmo sem aparecer (umidade, Klaus 19/12)
  if (emb) pcs.push(peca('Fundo (embutido)' + (ldR && o.parede && tfN >= 15 ? ' (com canal dos fios do LED nas costas)' : ''), Wi, Hi, tf, 1, 0, 0, Object.assign({ cod: 'fundo' }, ldR && o.parede && tfN >= 15 ? { led: { fio: true, face: 'a de trás (encosta na parede)', borda: 'direita, olhando por trás', y: LED_Y, larg: +ld.larg, prof: +ld.prof, comp: Hi } } : {})));
  else pcs.push(peca('Fundo (sobreposto, atrás)', W, H, tf, 1, o.costas ? 1 : noChao ? 1 : 0, o.costas ? 1 : 0, { cod: 'fundo' }));
  if (nCol > 1) pcs.push(peca('Divisória entre colunas', Hi, Din, t, nCol - 1, 1, 0, { cod: 'dcol' }));
  colunas.forEach(k => k.andares.forEach((a, i) => { if (a.pratY === undefined) return; const lz = ldO.nicho && a.tipo === 'vao';
    pcs.push(peca((k.andares[i + 1].tipo === 'forno' ? 'Prateleira do forno' : 'Prateleira divisória') + (lz ? comL : ''), r1(k.w - fg), Din, t, 1, 1, 0, Object.assign({ cod: 'prat' }, lz ? ledDe('a de baixo', 'de trás', k.w) : {})));
    if (lz) acende('embaixo da prateleira, em cima do nicho', k.w, 1, [{ x: k.x0, y: r1(a.pratY - 3), z: r1(Dcx - Din + LED_Y), w: k.w, h: 4, d: +ld.larg }]); }));

  let forro = null;
  if (fe) {
    const prof = Din, altL = r1(Hi - 1), comp = r1(WiF - 1);   // 1 mm a menos no total: meio mm de folga em cada ponta, escondido no canto
    const funL = r1(Wi - 1), funA = r1(Hi - 1);
    pcs.push(peca('Forro do fundo (por dentro, o primeiro a entrar)', funL, funA, ffEsp, 1, 0, 0, { cod: 'foFun' }));
    pcs.push(peca('Forro da lateral (por dentro)', altL, prof, foEsp, 2, 1, 0, { cod: 'foLat' }));
    pcs.push(peca('Forro da base e do tampo (por dentro)', comp, prof, foEsp, 2, 1, 0, { cod: 'foHor' }));
    forro = { e: fe, esp: foEsp, rec: FORRO_REC, prof, altL, comp, ff, ffEsp, fg, funL, funA, area: r1((2 * (altL + comp) * prof + funL * funA) / 1e6 * 10) / 10 };
  }
  // nichos lado a lado num vão aberto (a.nv): divisórias em pé, da peça de baixo à de cima. A fita da frente delas pode ter a cor de fora (a.nvFita)
  const nichos = [];
  andares.forEach((a, ai) => {
    if (a.tipo !== 'vao' || !(a.nv > 1) || a.pint || a.cab || (bau && colunas[a.col].andares[colunas[a.col].andares.length - 1] === a)) return;
    const maxN = Math.max(1, Math.floor((a.w + t) / (NICHO_MIN + t))); let nv = Math.round(a.nv);
    if (nv > maxN) { al.push({ tipo: 'erro', id: 'nichos', andar: ai, txt: `Cabem no máximo ${maxN} nichos lado a lado nesta largura (cada um precisa de pelo menos ${NICHO_MIN / 10} cm).`, fix: `Usar ${maxN} lado a lado` }); nv = maxN; }
    if (nv < 2) return;
    const cols = repartir(a.w - (nv - 1) * t, a.larg, nv, 'larguras');
    if (cols.some(c => c < NICHO_MIN - 0.5)) al.push({ tipo: 'erro', id: 'estreita', andar: ai, txt: `Um nicho ficou com ${r1(Math.min(...cols) / 10)} cm de largura por dentro. O mínimo é ${NICHO_MIN / 10} cm.`, fix: 'Dividir as larguras igualmente' });
    const divX = []; let x = 0; cols.forEach((c, j) => { if (j) divX.push(r1(x - t / 2)); x += c + t; });
    const lst = colunas[a.col].andares, ia = lst.indexOf(a), ab = lst[ia - 1];
    // com outra divisória logo embaixo, o parafuso de baixo para cima não tem como entrar: a de cima é presa com cadeirinhas
    const temNicho = b => !!b && nichos.some(q => q.andar === b), C0 = coresDe(o);
    const fora = !!a.nvFita && C0.dentro.txt !== C0.caixa.txt;
    nichos.push({ andar: a, ai, nv, cols, divX, x0: a.x0, baixo: ia === 0 ? 'base' : 'prat', cima: ia === lst.length - 1 ? 'tampo' : 'prat', cad: temNicho(ab), fora });
    pcs.push(peca('Divisória do nicho' + (fora ? ` (fita da frente na cor de fora: ${C0.caixa.txt})` : ''), Din, r1(a.hh - fg), t, nv - 1, 0, 1, Object.assign({ cod: 'div' }, fora ? { fitaCor: C0.caixa.txt } : {})));
  });

  // gavetas: cada andar de gavetas tem colunas (lado a lado, separadas por divisória) e linhas (empilhadas, sem prateleira)
  const gav = [], gavs = [];
  let nCavP = 0, nCavG = 0, nCavL = 0, nCavLP = 0;   // cava reta: parafusos dos calços e gavetas presas por eles; cava em L: quantos L e os parafusos que juntam as 2 tiras
  let nDiv = 0, nGav = 0;
  let cavaPresa = 0;   // quanto a frente larga da cava passa por trás da frente vizinha (projeto antigo)
  const FG = fundoGavDe(o);
  const procGav = (a, ai) => {
    // porta-temperos (Klaus 19/12): uma frente única por fora com os cestos presos atrás dela, todos correm juntos.
    // Corrediças em diagonal (Blum SPACE TWIN): 1 par só, a da direita embaixo do cesto de baixo e a da esquerda embaixo do de cima.
    const un = !!a.unica && !a.interno, minL = un ? CESTO_MIN_L : GAV_MIN_L;
    const maxC = un ? 1 : Math.max(1, Math.floor((a.w + t) / (GAV_MIN_L + t)));
    let nc = un ? 1 : a.n > 0 ? a.n : Math.max(1, Math.ceil((a.w + t) / (GAV_IDEAL_L + t)));
    if (nc > maxC) { al.push({ tipo: 'erro', id: 'cols', andar: ai, txt: `Cabem no máximo ${maxC} gavetas lado a lado nesta largura (cada uma precisa de pelo menos ${GAV_MIN_L / 10} cm).`, fix: `Usar ${maxC} lado a lado` }); nc = maxC; }
    const nl = Math.max(1, a.lin || 1), maxL = Math.max(1, Math.floor(a.hh / GAV_MIN_H));
    if (nl > maxL && !a._falta) al.push({ tipo: 'erro', id: 'lins', andar: ai, txt: `Cabem no máximo ${maxL} gavetas empilhadas nesta altura de ${r1(a.hh / 10)} cm (cada uma precisa de pelo menos ${GAV_MIN_H / 10} cm).`, fix: `Usar ${maxL} empilhadas` });
    const cols = repartir(a.w - (nc - 1) * t, a.larg, nc, 'larguras');
    const porP = a.prop && a.prop.length === nl && nl > 1 && !(a.alt || []).some(x => x > 0), rows = a._rows ? a._rows.slice() : porP ? porPeso(a.hh, a.prop, a.prop.map(() => GAV_MIN_H)) : repartir(a.hh, a.alt, nl, 'alturas');
    cols.forEach(c => { if (c < minL - 0.5) al.push({ tipo: 'erro', id: 'estreita', andar: ai, txt: `${un ? 'O porta-temperos' : 'Uma gaveta'} ficou com ${r1(c / 10)} cm de largura por dentro. O mínimo é ${minL / 10} cm.`, fix: 'Dividir as larguras igualmente' }); if (c > GAV_MAX_L) av.push(`Uma gaveta ficou com ${r1(c / 10)} cm de largura. Gavetas com mais de ${GAV_MAX_L / 10} cm podem envergar e pesar: pense em mais gavetas lado a lado.`); });
    rows.forEach(h => { if (h < GAV_MIN_H - 0.5 && !a._falta && nl <= maxL) al.push({ tipo: 'erro', id: 'baixa', andar: ai, txt: `Uma gaveta ficou com ${r1(h / 10)} cm de altura. O mínimo é ${GAV_MIN_H / 10} cm.`, fix: 'Dividir as alturas igualmente' }); });
    if (nc > 1) { pcs.push(peca('Divisória vertical', Din, a.hh, t, nc - 1, 0, 1, { cod: 'div' })); nDiv += nc - 1; }
    const perf = !a.interno && o.puxador.tipo === 'perfil' ? o.puxador.h : 0;
    const eF = a.interno ? t : perf ? t18 : t, f = o.folgaFrente, emb = a.interno || o.frentes === 'embutidas';
    const cav = cv && !a.interno ? cv.h : 0, cavL = !!cav && cv.L && !pasBaixo, recuo = a.interno ? t + a.recP : (emb ? eF : 0) + (cav && !cavL ? 2 * t : 0), prof = Din - recuo - (cav && !cavL ? FOLGA_CAVA : 20);   // cava: o calço e a frente larga da caixa vêm antes da corrediça
    const CF = corrDe(o), dProf = tf - tfN + (fe ? ff - ffEsp : 0) + (a.interno ? t - o.t : (emb ? eF - (perf ? 18 : o.t) : 0) + (cav && !cavL ? 2 * (t - o.t) : 0)), corrTem = Array.isArray(o.corredica.tem) && o.corredica.tem.length ? CORREDICAS.filter(c => o.corredica.tem.includes(c)) : CORREDICAS, cor = corrTem.filter(c => c <= prof + dProf + 0.001).pop() || 0;   // dProf: décimos da chapa medida na loja não trocam o comprimento da corrediça já comprada; saem da folga de trás
    if (!cor) al.push({ tipo: 'erro', id: 'corr', andar: ai, falta: Math.ceil((corrTem[0] - prof) / 10) * 10, txt: `A profundidade é pequena demais para qualquer corrediça${corrTem.length < CORREDICAS.length ? ' que a loja tem' : ''} (a menor tem ${corrTem[0] / 10} cm).`, fix: 'Aumentar a profundidade do móvel até caber a corrediça' });
    // alturas das frentes: repartidas na mesma proporção das linhas
    const nlF = un ? 1 : nl, totF = emb ? a.hh - 2 * f - (nlF - 1) * 3 : a.hh + t - 3 - (nlF - 1) * 3;
    // cava: a emenda entre duas frentes nunca se afasta da emenda entre as caixas, senão a frente larga não fecharia o vão (só muda com alturas bem diferentes)
    let fhCav = null;
    if (cav && !un) { const ini = emb ? f : 1.5 - t / 2, base = [ini]; let ac = 0; rows.forEach((h, i) => { ac += h; if (i < nl - 1) base.push(r1(Math.max(ac - 6, Math.min(ac + (cavL && corrDe(o).tipo === 'oculta' ? -3 : 4), ini + totF * ac / a.hh + 3 * (i + 1))))); });
      fhCav = base.map((b, i) => Math.floor(((i < nl - 1 ? base[i + 1] - 3 : ini + totF + 3 * (nl - 1)) - b) * 10 + 1e-6) / 10); }
    const diag = un && nl > 1 && a.corr !== 'par', hc = un && a.hc > 0 ? a.hc : 0;   // diagonal = padrão; 'par' = um par em cada cesto
    const divX = []; let x = 0;
    cols.forEach((c, j) => { if (j) divX.push(r1(x - t / 2)); x += c + t; });
    const g = { andar: a, ai, x0: a.x0, nc, nl, cols, rows, divX, eF, perf, cor, recuo, gavs: [], cf: CF, unica: un, diag };
    // cava em L: alturas de cada linha. A tira em pé tem a mesma medida em todas, e as gavetas de mesmo vão têm caixas iguais (mais fácil de cortar e montar)
    const Ls = rows.map(() => null);
    if (cavL) { const oc = CF.tipo === 'oculta', minB = oc ? 60 : 52, alvo = Math.max(CAVL_CANAL + cav + 4, cv.tira); let yo = a.y0, fy = emb ? a.y0 + f : a.y0 - t / 2 + 1.5;
      rows.forEach((hr, i) => {
        const ult = i === nl - 1, fhT = un ? r1(totF) : fhCav[i], topo = r1(fy + fhT - cav), sobe = ult ? yo + hr - topo : cav + 4;   // sobe: quanto a tira em pé passa da borda da frente (até a peça de cima, ou 1 mm atrás da frente de cima)
        if (!un || ult) { const yL = c => r1(topo - c - t), cabe = c => Math.floor(yL(c) - CAVL_F - yo - 15 + 1e-6); let cn = r1(alvo - sobe);
          if (cabe(cn) < minB) cn = Math.max(15, r1(cv.tira - sobe), r1(cn - (minB - cabe(cn)) - 1));
          if (cabe(cn) < minB) al.push({ tipo: 'erro', id: 'cavaL', andar: ai, txt: `Uma gaveta de ${r1(hr / 10)} cm de altura é baixa demais para a cava em L${cv.tira > 40 ? ` com tira de ${cv.tira / 10} cm` : ''}: a caixa da gaveta ficaria com ${r1(Math.max(0, cabe(cn)) / 10)} cm.`, fix: 'Usar a cava reta com frente larga' });
          else Ls[i] = { cn, y: yL(cn), hV: Math.floor((cn + sobe) * 10 + 1e-6) / 10, bh: cabe(cn), hr }; }
        yo += hr; if (!un) fy += fhT + 3;
      });
      Ls.forEach(l => { if (l) l.igual = Math.min(...Ls.filter(q => q && Math.abs(q.hr - l.hr) < 0.15).map(q => q.bh)); }); Ls.forEach(l => { if (l) l.bh = l.igual; }); }
    let xo = a.x0;
    cols.forEach((abre, j) => {
      let yo = a.y0, fyAcc = emb ? a.y0 + f : a.y0 - t / 2 + 1.5;
      rows.forEach((hr, i) => {
        const sem = un && i > 0;   // porta-temperos: só o cesto de baixo leva a frente (única, da altura do andar todo)
        const fhTot = sem ? 0 : un ? r1(totF) : fhCav ? fhCav[i] : Math.floor(totF * hr / a.hh * 10) / 10;
        const fw = emb ? Math.floor(abre - 2 * f) : Math.floor(abre + t - 3);
        const fh0 = sem ? 0 : r1(fhTot - perf);
        const pv = sem ? 0 : cav ? -cav : pas && !a.interno ? (un || (pasBaixo ? i === 0 : i === nl - 1) ? pasBorda(a, emb) : -(pas - 3)) : 0, fh = sem ? 0 : r1(fh0 + pv);
        const bw = CF.tipo === 'oculta' ? (CF.folgaMais ? Math.round(r1(abre - CF.folgaOc - 1)) : Math.floor(abre - CF.folgaOc)) : Math.floor(abre - 2 * CF.folga - 0.5), bh0 = hc ? r1(Math.min(hr - 30, hc)) : r1(hr - 30), cl = cor ? r1(cor - (CF.tipo === 'oculta' ? CF.menosComp : 0)) : 0;
        // cava em L: a caixa da gaveta passa por baixo da tira deitada
        const lv = Ls[i], bh = lv ? Math.min(bh0, lv.bh) : bh0; let eL = null;
        if (lv) { const w = Math.floor(abre), x = r1(xo + (abre - w) / 2), wH = Math.max(2 * t, cv.tira);
          eL = { canal: lv.cn, z: emb ? eF : 0, h: { cod: 'cavH', x, y: lv.y, w, h: t, d: wH }, v: { cod: 'cavV', x, y: r1(lv.y + t), w, h: lv.hV, d: t } };
          pcs.push(peca('Cava em L: tira deitada (fixa no móvel)', w, wH, t, 1, 1, 0, { cod: 'cavH' }), peca('Cava em L: tira em pé (fixa no móvel)', w, lv.hV, t, 1, 1, 0, { cod: 'cavV' })); nCavL++; nCavLP += nPar(w, 200); }
        // corrediças de cada cesto: em diagonal só o de baixo (direita) e o de cima (esquerda) levam; os do meio ficam presos na frente
        const corr = !un || !diag ? 'par' : i === 0 ? 'dir' : i === nl - 1 ? 'esq' : '';
        const d = { g, col: j, lin: i, abre: r1(abre), hr: r1(hr), x0: r1(xo), y0: r1(yo), fw, fh, fhTot: r1(fhTot + pv), fx: r1(xo + (abre - fw) / 2), fy: sem ? r1(yo) : r1(fyAcc - (pasBaixo ? pv : 0)), eF, perf: sem ? 0 : perf, pas: pv, cor, cl, bw, bh, recuo, corr };
        if (un) Object.assign(d, { unica: true, sem, yb: r1(yo + 15) });
        if (cavL) Object.assign(d, { cav: sem ? 0 : cav, cavPos: 'topo', yb: r1(yo + 15), cavL: eL, semRec: true, canal: eL ? eL.canal : 0 });
        if (cav && !cavL) {   // calços entre a caixa e a frente: abrem o vão dos dedos, com a frente da caixa servindo de fundo da cava
          const fr = sem ? g.gavs.find(q => q.col === j && !q.sem) : d, yb = yo + 15, y0c = yb + (CF.tipo === 'oculta' ? CF.rebaixo + t : 0), yt = yb + bh;
          const faixa = cn => pasBaixo ? [Math.max(y0c, fr.fy + cn), Math.min(yt, fr.fy + fr.fh)] : [Math.max(y0c, fr.fy), Math.min(yt, fr.fy + fr.fh - cn)];
          let cn = CAVA_CANAL, [lo, hi] = faixa(cn);
          if (hi - lo < 30) { cn = r1(Math.max(15, cn - (30 - (hi - lo)) - 0.1)); [lo, hi] = faixa(cn); }
          const hz = Math.floor((hi - lo) * 10 + 1e-6) / 10, w = Math.max(50, cv.tira), cc = r1(bw - 20);
          if (hz < 30) al.push({ tipo: 'erro', id: 'cavaBaixa', txt: `Uma gaveta de ${r1(hr / 10)} cm de altura é baixa demais para o puxador cava: não sobra lugar para o calço atrás da frente.`, fix: 'Usar puxador passante' });
          else {
            const ys = hz >= 2 * w + 10 ? [r1(lo), r1(lo + hz - w)] : [r1(lo)], h = ys.length > 1 ? w : hz;
            Object.assign(d, { yb: r1(yb), cavS: ys.map(y => ({ cod: 'cavG', k: 0, x: r1(xo + (abre - cc) / 2), y, w: cc, h })) });
            pcs.push(peca('Calço da cava da gaveta (entre a frente e a caixa)', cc, h, t, ys.length, 1, 0, { cod: 'cavG' })); nCavP += ys.length * nPar(cc, 200); nCavG++;
          }
          // frente larga da caixa: tampa também a ponta do fundo parafusado por baixo e sobe (no aéreo, desce) até perto da caixa vizinha, por trás da frente vizinha
          const f6 = Math.max(0, -FG.y), fV = f6 > 6 ? CAVT_V - 1 : CAVT_V, abreAqui = !un || (pasBaixo ? i === 0 : i === nl - 1);
          let pB = !abreAqui || !pasBaixo ? yb - f6 : i === 0 ? yo + 3 : yo - 15 + fV, pT = !abreAqui || pasBaixo ? yt : i === nl - 1 ? yo + hr - 3 : yo + hr + 15 - f6 - fV;
          if (!un && !a.interno) { const viz = pasBaixo ? i > 0 && fyAcc - 3 : i < nl - 1 && fyAcc + fhTot + 3, passa = viz === false ? 0 : pasBaixo ? viz - pB : pT - viz;   // viz: borda da frente vizinha, que fica parada quando esta gaveta abre
            if (viz !== false && o.puxador.livre) { if (pasBaixo) pB = Math.max(pB, viz + CAVT_F); else pT = Math.min(pT, viz - CAVT_F); } else if (passa > 0.3) cavaPresa = Math.max(cavaPresa, r1(passa)); }
          const ct = { cod: 'cavT', x: r1(xo + CAVT_L), y: r1(pB), w: Math.floor(abre - 2 * CAVT_L), h: r1(Math.floor((pT - pB) * 10 + 1e-6) / 10) };
          pcs.push(peca(`Frente da caixa ${un ? 'do cesto' : 'da gaveta'} (larga, fecha a cava)`, ct.w, ct.h, t, 1, 2, 2, { cod: 'cavT' }));
          Object.assign(d, { cav: sem ? 0 : cav, cavPos: pasBaixo ? 'baixo' : 'topo', canal: cn, yb: r1(yb), cavT: ct });
        }
        g.gavs.push(d); gavs.push(d); nGav++;
        if (!sem) pcs.push(a.interno ? peca('Frente da gaveta interna', fw, fh, eF, 1, 2, 2, { cod: 'gfi' }) : un ? peca('Frente única do porta-temperos (cobre os cestos)', fw, fh, eF, 1, 2, 2, { cod: 'frente' }) : peca(emb ? 'Frente embutida da gaveta' : 'Frente sobreposta da gaveta', fw, fh, eF, 1, 2, 2, { cod: 'frente' }));
        const nm = un ? 'do cesto' : 'da gaveta';
        // sobe: a frente interna e a traseira se apoiam em cima do fundo (chapa entre as laterais, e sempre na oculta, porque o trilho passa por baixo). No rasgo da telescópica o canal dá a volta nas 4 peças
        const rs = FG.fix === 'rasgo', larga = !!(cav && !cavL), sobe = FG.fix === 'entre' || FG.fix === 'rasgo' && FG.oc ? r1(FG.y + FG.er) : 0, ent = FG.prof - 1, wi = bw - 2 * t, comR = rs ? ' (com rasgo)' : '', rg = (y, comp) => rs ? { rasgo: { y: r1(y), larg: FG.larg, prof: FG.prof, comp } } : {};   // y: da borda de baixo da peça; comp: o canal vai de ponta a ponta
        const fL = rs ? r1(FG.oc ? cl + (larga ? ent : 0) : cl - (larga ? 1 : 2) * t + 2 * ent) : cl, fC = rs ? r1(wi + 2 * ent) : FG.fix === 'entre' ? wi : bw;
        d.fg = Object.assign({ sobe, L: fL, C: fC, z0: rs && !FG.oc ? r1(t - ent) : 0 }, FG);   // z0: de onde o fundo começa, contando da ponta de trás da caixa
        pcs.push(peca('Lateral ' + nm + comR, cl, bh, t, 2, 1, 0, Object.assign({ cod: 'glat' }, rg(FG.y, cl))));
        pcs.push(peca(`${larga ? 'Traseira' : 'Frente interna e traseira'} ${nm}${sobe ? ' (sobre o fundo)' : comR}`, wi, r1(bh - sobe), t, larga ? 1 : 2, 1, 0, Object.assign({ cod: 'gfr' }, sobe ? {} : rg(FG.y, wi))));
        if (larga && rs) { const ct = pcs.filter(x => x.cod === 'cavT').pop(); if (ct && d.cavT) { ct.nome += comR; Object.assign(ct, rg(d.yb - d.cavT.y + FG.y, d.cavT.w)); d.cavT.rasgo = ct.rasgo.y; } }
        pcs.push(peca(`Fundo ${nm}${rs ? ' (encaixa no rasgo)' : FG.fix === 'entre' ? ' (entre as laterais)' : ''}`, fL, fC, FG.er, 1, 0, 0, Object.assign({ cod: 'gfun', eN: FG.esp }, FG.fix === 'baixo' ? { solto: true } : {})));
        yo += hr; if (!sem) fyAcc += fhTot + 3;
      });
      xo += abre + t;
    });
    gav.push(g);
  };
  andares.forEach((a, ai) => { if (a.tipo === 'gavetas') procGav(a, ai); });

  // ---------- portas, prateleiras internas e cabideiro ----------
  // dobradiças por altura da porta (tabela dos fabricantes, ex. Salice): até 90 cm 2, até 160 cm 3, até 200 cm 4, acima 5
  const nDob = h => h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5;
  const portas = [], pints = [], cabs = [], gis = [], gabFeitos = {};
  const embP = o.frentes === 'embutidas', perfP = o.puxador.tipo === 'perfil' ? o.puxador.h : 0, eP = perfP ? t18 : t;
  // perfil da porta: em cima (padrão) ou na lateral oposta à dobradiça (Klaus 18/12: aéreo rente ao teto). d.w e d.hTot = porta + perfil; d.wc × d.h = a chapa.
  const perfLado = !!perfP && o.puxador.pos === 'lado';
  andares.forEach((a, ai) => {
    if (a.tipo !== 'portas' && a.tipo !== 'vao') return;
    if (a.tipo === 'portas') {
      const f = o.folgaFrente;
      let np = a.np > 0 ? Math.min(2, a.np) : (a.w + t > 603 ? 2 : 1);
      a._np = np;
      const vid = !!a.vidro;   // porta de vidro com moldura de alumínio (Klaus 24/12): vem pronta da vidraçaria, na medida da porta. Não entra no corte
      const ca = colunas[a.col].andares, ia = ca.indexOf(a), cheia = !!o.portaCheia, meia = t / 2 - 1.5, toda = cheia ? t - 1.5 : meia;
      // lado encostado na parede (Klaus 19/12): a porta fica RECUO_PAR mm para dentro da lateral e leva dobradiça curva (meia sobreposição), senão ela bate na parede ao abrir
      const parL = !embP && a.col === 0 && ['esq', 'ambos'].includes(o.encParede), parR = !embP && a.col === nCol - 1 && ['dir', 'ambos'].includes(o.encParede);
      const cL = parL ? t - RECUO_PAR : a.col === 0 ? toda : meia, cR = parR ? t - RECUO_PAR : a.col === nCol - 1 ? toda : meia, cB = ia === 0 ? toda : meia, cT = ia === ca.length - 1 ? toda : meia;
      const totW = embP ? a.w - 2 * f - (np - 1) * 3 : a.w + cL + cR - (np - 1) * 3;
      // cava reta: na borda de cima; no aéreo (e no módulo em cima de outro), embaixo; na lateral quando a de cima ficaria alta, com gavetas por dentro ou na porta alta
      const cavD = !cv || vid ? '' : o.semPorta || a.gi > 0 || o.puxador.pos === 'lado' || a.hh < 300 ? 'lado' : pasBaixo || o._abaixo ? 'baixo' : hRod + a.y1 > CAVA_ALTO ? 'lado' : 'topo';
      const pfP = vid ? 0 : perfP, pfL = perfLado && !vid, pv = cavD ? (cavD === 'lado' ? 0 : -cv.h) : pas && !o.semPorta ? pasBorda(a, embP) : 0;   // passante
      const pw = Math.floor(totW / np), phTot = r1(Math.floor(embP ? a.hh - 2 * f : a.hh + cB + cT) + pv), ph = pfL ? phTot : r1(phTot - pfP), wc = pfL ? r1(pw - pfP) : cavD === 'lado' ? pw - cv.h : pw;
      if (pw > 600) al.push({ tipo: 'erro', id: 'portaLarga', andar: ai, col: a.col, txt: `Cada porta ficou com ${r1(pw / 10)} cm de largura. O máximo é 60 cm, senão ela empena e força as dobradiças.`, fix: nCol > 1 ? 'Dividir esta coluna em duas' : 'Dividir o móvel em 2 colunas' });
      if (pw < 150) al.push({ tipo: 'erro', id: 'portaEstreita', andar: ai, txt: `Cada porta ficou com ${r1(pw / 10)} cm de largura. O mínimo é 15 cm.`, fix: 'Usar 1 porta' });
      for (let i = 0; i < np; i++) {
        const lado = np === 1 ? (a.lado || (nCol > 1 && a.col === nCol - 1 ? 'dir' : 'esq')) : (i === 0 ? 'esq' : 'dir');
        const naParede = lado === 'esq' ? parL : parR;
        // porta do lado da parede à direita: presa na borda direita, para ficar exatamente RECUO_PAR mm para dentro (o arredondamento da largura fica na fresta do meio)
        const x = embP ? a.x0 + f + i * (pw + 3) : naParede && lado === 'dir' ? a.x0 + a.w + cR - pw : a.x0 - cL + i * (pw + 3), y = (embP ? a.y0 + f : a.y0 - cB) - ((cavD ? cavD === 'baixo' : pasBaixo) ? pv : 0);
        const cobre = r1(lado === 'esq' ? a.x0 - x : x + pw - a.x0 - a.w), dob = embP ? 'supercurva' : dobTipo(cobre);
        const nd = nDob(phTot), dCav = cavD === 'topo' || cavD === 'baixo' ? Math.max(100, CAVA_CANAL + cv.tira + BASE_DOB) : 100, dBx = phTot < 300 ? r1(Math.max(45, phTot / 4)) : 100, dA = cavD === 'baixo' ? dCav : dBx, dB = cavD === 'topo' ? dCav : dBx, dy = Array.from({ length: nd }, (_, j) => r1(dA + j * (phTot - dA - dB) / (nd - 1)));
        let cavS = null;
        if (cavD) {   // calço colado atrás da porta e, atrás dele, o fundo da cava: tudo dentro do vão, com folga para a porta girar
          const zp = (embP ? eP : 0) + 2 * t, mg = Math.max(5, Math.ceil(zp * zp / (2 * pw)) + 2), X0 = r1(Math.max(x, a.x0) + mg), X1 = r1(Math.min(x + pw, a.x0 + a.w) - mg), cn = CAVA_CANAL, tr = cv.tira;
          let fu, ca;
          if (cavD === 'lado') { const Y0 = r1(Math.max(y, a.y0) + 5), Hc = r1(Math.min(y + phTot, a.y1) - 5 - Y0), e = lado === 'esq' ? x + wc : x + pw - wc;
            fu = lado === 'esq' ? { x: r1(e - cn - tr), w: r1(X1 - (e - cn - tr)) } : { x: X0, w: r1(e + cn + tr - X0) }; Object.assign(fu, { y: Y0, h: Hc });
            ca = { x: r1(lado === 'esq' ? e - cn - tr : e + cn), w: tr, y: r1(Y0 + 10), h: r1(Hc - 20) };
            if (wc - cn - tr < 50) al.push({ tipo: 'erro', id: 'cavaBaixa', txt: `Uma porta de ${r1(pw / 10)} cm é estreita demais para o puxador cava na lateral: o calço bateria na dobradiça.`, fix: 'Usar puxador passante' });
          } else { const e = cavD === 'topo' ? y + ph : y, yA = cavD === 'topo' ? e - cn - tr : a.y0 + 3, yB = cavD === 'topo' ? a.y1 - 3 : e + cn + tr;
            fu = { x: X0, w: r1(X1 - X0), y: r1(yA), h: r1(yB - yA) }; ca = { x: r1(X0 + 10), w: r1(X1 - X0 - 20), y: r1(cavD === 'topo' ? e - cn - tr : e + cn), h: tr }; }
          cavS = [Object.assign(ca, { cod: 'cavC', k: 0 }), Object.assign(fu, { cod: 'cavF', k: 1 })];
          pcs.push(peca('Calço da cava da porta (entre a porta e o fundo da cava)', Math.max(ca.w, ca.h), Math.min(ca.w, ca.h), t, 1, 2, 0, { cod: 'cavC' }));
          pcs.push(peca('Fundo da cava da porta (por dentro)', fu.w, fu.h, t, 1, 2, 2, { cod: 'cavF' })); nCavP += nPar(Math.max(ca.w, ca.h), 150);
        }
        portas.push({ andar: a, ai, x: r1(x), y: r1(y), w: pw, wc, h: ph, hTot: phTot, lado, nd, dy, dob, cobre, eF: eP, perf: pfP, perfPos: pfL ? 'lado' : 'topo', pas: pv, parede: naParede, cav: cavD ? cv.h : 0, cavPos: cavD, cavS, vidro: vid });
        if (!vid) pcs.push(peca('Porta', wc, ph, eP, 1, 2, 2, { cod: 'porta' }));
      }
    }
    let gTop = 0, gPrat = null;   // gaveteiro interno: até onde ele ocupa o vão e a prateleira apoiada nele
    if (a.tipo === 'portas' && a.gi > 0) {
      // gaveteiro interno: móvel à parte (2 laterais + tiras em cima e embaixo), montado fora e encaixado antes da porta.
      // Fica afastado das laterais do móvel (a dobradiça e o braço entram ~25 mm no vão: IKEA, Salice, WOODWEB); espelhos fecham esse espaço.
      const recP = (embP ? eP + 3 : 5) + (cv ? 2 * t : 0), rl = a.grec === 40 || a.gcal === 3 ? 40 : 30;
      const cheio = r1(a.hh - 3), ideal = a.gi * GAV_INT_H + 2 * t;
      let hg = a.gh > 0 ? Math.min(cheio, r1(a.gh)) : (ideal + t + 150 > a.hh ? cheio : ideal);
      if (hg > a.hh - t - 100 && hg < cheio) hg = cheio;   // sobra pequena demais em cima: o gaveteiro ocupa o vão todo
      const wg = r1(a.w - 2 * rl), fio = a.fios || 0, dg = r1(Din - recP - fio), zEsp = (embP ? eP : 0) + ZONA_BASE + 25;   // espelho da frente a 10 cm (Klaus: pode recuar mais, com folga)
      pcs.push(peca('Lateral do gaveteiro interno', hg, dg, t, 2, 1, 0, { cod: 'gil' }));
      if (a.gtira) {   // opção econômica: tiras em cima e embaixo
        pcs.push(peca('Tira da frente do gaveteiro interno (em cima e embaixo)', wg - 2 * t, TIRA_G, t, 2, 1, 0, { cod: 'gtf' }));
        pcs.push(peca('Tira de trás do gaveteiro interno (em cima e embaixo)', wg - 2 * t, TIRA_G, t, 2, 0, 0, { cod: 'gtt' }));
      } else pcs.push(peca('Tampo e base do gaveteiro interno', wg - 2 * t, dg, t, 2, 1, 0, { cod: 'git' }));   // padrão: inteiros, mais resistente
      pcs.push(peca('Espelho da frente do gaveteiro interno', hg, rl, t, 2, 0, 0, { cod: 'gef' }));
      pcs.push(peca('Espelho de trás do gaveteiro interno', hg, rl, t, 2, 0, 0, { cod: 'get' }));
      if (hg < cheio) { gPrat = { y: r1(a.y0 + hg), larg: r1(a.w - 2), prof: dg }; pcs.push(peca('Prateleira sobre o gaveteiro', gPrat.larg, gPrat.prof, t, 1, 1, 0, { cod: 'gpr' })); gTop = hg + t; }
      else gTop = a.hh;
      const sg = { tipo: 'gavetas', interno: true, recP, n: 1, lin: a.gi, alt: a.galt, altOn: !!a.galt, w: r1(wg - 2 * t), x0: r1(a.x0 + rl + t), hh: r1(hg - 2 * t), y0: r1(a.y0 + t), y1: r1(a.y0 + hg - t), col: a.col, pai: a };
      gis.push({ andar: a, ai, sg, rl, hg, wg, dg, recP, fio, zEsp, prat: gPrat, x0: r1(a.x0 + rl), y0: a.y0 });
      procGav(sg, ai);
    }
    const ni = Math.max(0, a.pint || 0), pa = portas.filter(d => d.andar === a), faixas = gPrat ? [[gPrat.y, gPrat.y + t]] : [], recCav = cv && a.tipo === 'portas' ? 2 * t + 3 : 0;   // a cava entra 2 chapas no vão: as prateleiras recuam
    if (pa.length && pa[0].cavS && pa[0].cavPos !== 'lado') { const q = pa[0].cavS[1]; faixas.push([q.y + 1, q.y + q.h - 1]); }
    if (ni && gTop >= a.hh - 100) al.push({ tipo: 'erro', id: 'pint', andar: ai, txt: 'O gaveteiro ocupa o vão todo: não sobra lugar para prateleiras.', fix: 'Usar 0 prateleiras' });
    else if (ni) {
      const yb = a.y0 + gTop, hb = a.hh - gTop;   // prateleiras só no espaço acima do gaveteiro
      const larg = r1(a.pfix ? a.w : a.w - 2), prof = r1(Din - (a.tipo === 'portas' && embP ? eP + 3 : 0) - recCav - (larg > PRAT_LONGA ? 3 : 10));   // longa: chega a 3 mm do fundo e apoia no suporte do meio
      const vao = (hb - ni * t) / (ni + 1), grade = y => a.pfix ? y : r1(yb + Math.round((y - yb) / PASSO_FURO) * PASSO_FURO), ys = Array.from({ length: ni }, (_, i) => grade(yb + vao * (i + 1) + t * i));   // regulável: altura num furo do gabarito (a cada 32 mm do piso do vão)
      if (vao < 100) al.push({ tipo: 'erro', id: 'pint', andar: ai, txt: `Prateleiras internas demais: o espaço entre elas ficou com ${r1(vao / 10)} cm. O mínimo é 10 cm.`, fix: `Usar ${Math.max(0, Math.floor((hb - 100) / (100 + t)))} prateleiras` });
      pints.push({ andar: a, ai, ys, prof, larg, fixa: !!a.pfix, vao: r1(vao), yb, recCav });
      // dobradiça não pode cair na altura de uma prateleira (a base dela fica presa na lateral, na frente): mudar a dobradiça de lugar
      const hc = () => pa.flatMap(d => d.dy.map(c => d.y + c));
      const bateP = y => hc().some(c => c > y - BASE_DOB && c < y + t + BASE_DOB);
      pa.forEach(d => { d.dy = dobLivre(d.dy, d.hTot, d.y, faixas.concat(ys.map(y => [y, y + t]))); });
      // se a dobradiça não achou lugar, a prateleira sobe ou desce um pouco (até 6 cm)
      ys.forEach((y0, i) => { if (!bateP(y0)) return; const lo = i ? ys[i - 1] + t + 80 : yb + 80, hi = i < ys.length - 1 ? ys[i + 1] - t - 80 : a.y1 - t - 80;
        const pas = a.pfix ? 5 : PASSO_FURO; for (let k = pas; k <= (a.pfix ? 60 : 64); k += pas) for (const s of [1, -1]) { const y = y0 + s * k; if (y >= lo && y <= hi && !bateP(y)) { ys[i] = r1(y); return; } } });
      if (ys.some(bateP)) al.push({ tipo: 'erro', id: 'pint', andar: ai, txt: 'Uma dobradiça da porta cai na altura de uma prateleira e não há lugar para mudar nenhuma das duas.', fix: `Usar ${Math.max(0, ni - 1)} prateleiras` });
      const gaps = ys.map((y, i) => y - (i ? ys[i - 1] + t : yb)).concat(yb + hb - (ys[ni - 1] + t));
      if (vao >= 100 && Math.min(...gaps) < 100 - 0.01) al.push({ tipo: 'erro', id: 'pint', andar: ai, txt: `Com as prateleiras nos furos do gabarito (a cada 32 mm), um espaço ficou com ${r1(Math.min(...gaps) / 10)} cm. O mínimo é 10 cm.`, fix: `Usar ${Math.max(0, ni - 1)} prateleiras` });
      const lz = ldO.pint && a.pfix;   // só a prateleira fixa leva LED: a regulável arrancaria o fio
      pcs.push(peca('Prateleira interna' + (a.pfix ? ' (fixa)' : ' (regulável)') + (lz ? comL : ''), larg, prof, t, ni, 1, 0, Object.assign({ cod: 'pint' }, lz ? ledDe('a de baixo', 'de trás', larg) : {})));
      if (lz) { const zp = r1(Dcx - rec - (embP ? eP + 3 : 0) - recCav - prof + LED_Y); acende('embaixo da prateleira de dentro', larg, ni, ys.map(y => ({ x: a.x0, y: r1(y - 3), z: zp, w: larg, h: 4, d: +ld.larg }))); }
      // gabarito de furos: tira de MDF com um furo a cada 32 mm, apoiada no piso do vão; marca os furos dos pinos sem medir
      if (!a.pfix) { const Lj = r1(Math.min(hb - 5, 2700)), k = 'furos|' + Lj; if (!gabFeitos[k]) { gabFeitos[k] = 1; pcs.push(peca('Gabarito de furos das prateleiras (ferramenta)', Lj, 50, t, 1, 0, 0, { cod: 'gabp' })); } pints[pints.length - 1].gabL = Lj; }
    } else if (faixas.length) pa.forEach(d => { d.dy = dobLivre(d.dy, d.hTot, d.y, faixas); });
    // duas portas presas na mesma divisória, uma de cada lado: a dobradiça da 2ª sobe ou desce, senão os parafusos se encontram dentro da chapa (prova real, 25/12)
    if (a.col > 0) pa.filter(d => d.lado === 'esq').forEach(d => {
      const viz = portas.filter(q => q.andar.col === a.col - 1 && q.lado === 'dir').flatMap(q => q.dy.map(c => q.y + c)), costas = l => viz.some(v => l.some(c => Math.abs(d.y + c - v) < 21)); if (!costas(d.dy)) return;
      const prats = faixas.concat((pints.filter(k => k.andar === a)[0] || { ys: [] }).ys.map(y => [y, y + t])), l = dobLivre(d.dy, d.hTot, d.y, prats.concat(viz.map(v => [v + 10, v - 10])));
      if (!costas(l)) { d.dy = l; return; }
      // porta baixa, sem lugar no meio: as duas vão 22 mm para as pontas ou para o meio
      for (const s of [-22, 22]) { const f = d.dy.map((c, k) => r1(k ? k === d.dy.length - 1 ? c - s : c : c + s));
        if (f[0] >= 35 && f[f.length - 1] - f[0] >= 40 && !costas(f) && !f.some(c => prats.some(([u, v]) => d.y + c > u - BASE_DOB && d.y + c < v + BASE_DOB))) { d.dy = f; return; } } });
    if (gPrat && pa.some(d => d.dy.some(c => d.y + c > gPrat.y - BASE_DOB && d.y + c < gPrat.y + t + BASE_DOB))) al.push({ tipo: 'erro', id: 'gh', andar: ai, txt: 'Uma dobradiça da porta cai na altura da prateleira sobre o gaveteiro.', fix: 'Gaveteiro com a altura automática' });
    if (a.cab) {
      cabs.push({ andar: a, ai, comp: Math.floor(a.w - 4), y: r1(a.y1 - 60) });
      if (a.hh < 900) av.push(`Cabideiro num vão de ${r1(a.hh / 10)} cm: cabem camisas e blusas. Vestido e casaco longo pedem cerca de 150 cm.`);
      if (ni) av.push('Este vão tem cabideiro e prateleiras internas juntos: confira se as roupas penduradas não batem nas prateleiras.');
    }
  });
  // gabarito das corrediças: tiras de MDF que dão a altura de cada corrediça sem precisar medir.
  // 1ª: apoia no piso do vão e a corrediça de baixo apoia nela; entre corrediças: apoia na corrediça já presa e dá a de cima.
  gav.forEach(g => {
    if (!g.cor) return;
    const rel = g.andar.interno ? t : g.recuo, Lg = r1(g.cor + rel), A = r1(g.cf.linha - g.cf.alt / 2), Bs = g.diag ? [] : g.rows.slice(0, -1).map(h => r1(h - g.cf.alt));
    // diagonal: a corrediça de cima fica do outro lado, sem outra embaixo dela: a tira vai do piso do vão até ela
    const topo = g.diag ? r1(A + g.rows.slice(0, -1).reduce((s2, h) => s2 + h, 0)) : 0;
    g.gab = { A, Bs, Lg, rel, topo };
    const add = (nome, h) => { const k = nome + h + '|' + Lg; if (gabFeitos[k]) return; gabFeitos[k] = 1; pcs.push(peca(nome, Lg, h, t, 1, 0, 0, { cod: 'gab' })); if (rel > 0) pcs.push(peca('Taco de recuo do gabarito', 40, rel, t, 1, 0, 0, { cod: 'gabt' })); };
    if (A >= 10) add('Gabarito da 1ª corrediça (ferramenta)', A);   // oculta: a 1ª apoia direto no piso do vão
    [...new Set(Bs)].forEach(b => add('Gabarito entre corrediças (ferramenta)', b));
    if (topo) add('Gabarito da corrediça de cima, do outro lado (ferramenta)', topo);
  });
  if (gavs.length && corrVelha(o.corredica)) { const f = corrDe(o), dif = r1(INT_OC - f.intOc), curto = o.corredica.ficha === 'blumT' && !f.menosComp;
    if (dif || curto) al.push({ tipo: 'erro', id: 'corrOc', txt: `Medida antiga da corrediça oculta: por dentro, a gaveta precisa ser ${INT_OC} mm mais estreita que o vão, e aqui está ${f.intOc} mm${dif > 0 ? ` (a caixa sai ${dif} mm larga demais)` : dif < 0 ? ` (a caixa sai ${-dif} mm estreita demais)` : ''}${curto ? '. A gaveta também está 10 mm comprida demais' : ''}. Não corte as gavetas antes de corrigir.`, fix: 'Refazer só as caixas das gavetas' }); }
  if (cavaPresa) al.push({ tipo: 'erro', id: 'cavaBate', txt: `Puxador cava reto na medida antiga: a frente da caixa da gaveta passa ${cavaPresa} mm por trás da frente da gaveta vizinha, e uma não abre com a outra fechada. Não corte as gavetas antes de corrigir.`, fix: 'Refazer só a frente larga das gavetas' });
  // a frente sobreposta fica por fora da caixa: o tamponamento passa dela, senão fica atrás da gaveta (Klaus 22/12). Como a própria frente, isso não entra em p.P
  const temFr = o.frentes !== 'embutidas' && (portas.length > 0 || gavs.some(d => !d.g.andar.interno)), eFr = temFr ? (o.puxador.tipo === 'perfil' ? t18 : t) : 0;
  const tampP = tampRec ? r1(p.P - sob - tampRec) : r1(p.P + (o.tamp.fr ? eFr : 0));   // (tampRec só existe se alguma frente sobe na altura dele)   // passante: o tamponamento fica recuado atrás da porta
  if (o.tamp.usa) pcs.push(peca(tampRec ? 'Tamponamento superior (recuado 3 cm atrás da frente da caixa)' : 'Tamponamento superior', p.L, tampP, tE, 1, 2, 2, { cod: 'tamp' }));

  // porta alta de outro módulo cobre este (guarda-roupa: gaveteiro + cabideiro com a mesma porta)
  let portasExt = null;
  if (o.semPorta) { for (let i = pcs.length - 1; i >= 0; i--) if (pcs[i].cod === 'porta') pcs.splice(i, 1); portasExt = portas.splice(0); }
  // juntar iguais e numerar
  // esp = nome da chapa na loja (15); er = espessura real, usada nas contas
  const nomeEsp = {}; [o.t, 18, tfN, o.tamp.esp].forEach(e => { if (e) nomeEsp[realEsp(o, e)] = e; });
  const lista = [];
  pcs.forEach(x => {
    if (/^(foLat|foHor)$/.test(x.cod)) x.er = fe; else if (x.cod === 'foFun') x.er = ff; else if (x.eN) { x.er = x.esp; x.esp = x.eN; } else { x.er = x.esp; x.esp = nomeEsp[x.esp] || x.esp; }
    const ig = lista.find(y => y.nome === x.nome && y.L === x.L && y.C === x.C && y.esp === x.esp && y.mais === x.mais && y.menos === x.menos && (y.rasgo || {}).y === (x.rasgo || {}).y && !y.led === !x.led);
    if (ig) ig.qtd += x.qtd; else lista.push(Object.assign({}, x));
  });
  lista.forEach((x, i) => {
    x.id = 'P' + String(i + 1).padStart(2, '0');
    x.cL = r1(x.L - o.fita * x.menos); x.cC = r1(x.C - o.fita * x.mais);
    x.fitaTxt = (x.mais || x.menos) ? ('+'.repeat(x.mais) + (x.mais && x.menos ? ' ' : '') + '−'.repeat(x.menos)) : 'sem fita';
    x.fitaMm = x.qtd * (x.mais * (x.L + 50) + x.menos * (x.C + 50));
  });
  const idDe = cod => (lista.find(x => x.cod === cod) || {}).id || '';

  // ---------- fita ----------
  const fita = {};
  lista.forEach(x => { if (!x.fitaMm) return; const k = x.esp >= 25 ? 35 : o.fitaLarg; fita[k] = fita[k] || {}; fita[k][x.esp] = (fita[k][x.esp] || 0) + x.fitaMm; });

  // ---------- ferragens ----------
  const F = [];
  const pratsC0 = colunas[0].andares.filter(a => a.pratY !== undefined).length, pratsDiv = prats - pratsC0;   // prateleiras com a ponta esquerda numa divisória de coluna
  const nLatBase = 2 * nPar(Dcx, esp), nLatPrat = (prats + pratsC0) * nPar(Din, esp), nTampo = bau ? 0 : o.travessas ? 8 : 2 * nPar(Dcx, esp);
  const nBauF = bau ? 2 * nPar(bauA.hh, esp) + nPar(Wi, esp) : 0;   // frente fixa do baú: pelas laterais e por baixo do piso do baú
  const nDcolP = (nCol - 1) * 2 * nPar(Din, esp), cadDiv = pratsDiv * nCad(Din);
  let nDivP = 0; gav.forEach(g => { if (g.nc > 1) nDivP += (g.nc - 1) * 2 * nPar(Din, esp); });
  // divisórias dos nichos: por baixo e por cima; onde o parafuso atravessa também o forro (base e tampo) ele é mais comprido
  let nNi40 = 0, nNiL = 0, nNiCad = 0, nNiTapa = 0;
  nichos.forEach(q => { const k = (q.nv - 1) * nPar(Din, esp);
    if (q.cad) nNiCad += (q.nv - 1) * 2 * nCad(Din); else { if (fe && q.baixo === 'base') nNiL += k; else nNi40 += k; }
    if (fe && q.cima === 'tampo') nNiL += k; else nNi40 += k; nNiTapa += k; });
  const compL = parafPassa(o.t + fe), nLongo = fe ? nLatPrat + nNiL + (bs ? 2 * nPar(bs.Wb, 150) : 0) : 0;   // prateleira e divisória através de chapa + forro
  let nGavP = 0; gavs.forEach(d => { nGavP += 4 * nPar(d.bh, esp); if (d.fg.fix === 'entre') nGavP += 2 * nPar(d.cl, esp); });   // chapa entre as laterais: o fundo é parafusado pelos lados
  let nGiCx = 0, nGiCad = 0, nGiBox = 0; gis.forEach(x => { nGiCx += (x.andar.gtira ? 16 : 4 * nPar(x.dg, esp)) + (x.prat ? 4 : 0); nGiCad += 4 * nCad(x.hg); nGiBox += 4 * nPar(x.hg, 300); });   // caixa; espelho preso na lateral do móvel com cadeirinhas; caixa parafusada nos espelhos
  const nRodP = rp ? 2 * 2 + 2 * nPar(Wi, esp) : 0;   // tiras do rodapé: 2 parafusos em cada ponta pela lateral + pela base, de cima
  const nBsQ = bs ? (2 + bs.nTr) * 4 : 0, nBsM = bs ? 2 * nPar(bs.Wb, 150) : 0;   // base solta: 2 parafusos em cada ponta dos lados e travessas; o móvel preso nela por dentro, a cada 15 cm na frente e atrás (Klaus 19/12: mais robusto)
  const nFundoP = (o.parede || bau || fe || (td && o.fundo.auto)) && emb && tfN >= 15 ? 2 * nPar(Hi, esp) + (o.travessas || bau ? 0 : nPar(Wi, esp)) + nPar(Wi, esp) : 0;   // baú: as dobradiças da tampa vão no fundo, então ele também é parafusado   // aéreo: fundo de 15 mm também parafusado pelas laterais, tampo e base
  const p40 = nLatBase + (fe ? 0 : nLatPrat) + nTampo + nDivP + nNi40 + nGavP + nDcolP + nRodP + nFundoP + nGiCx + nGiBox + nBauF + nBsQ + (fe ? 0 : nBsM) + (parafCava(o.t) === 40 ? nCavP : 0) + nCavLP;
  const fix = { esp, nRodP, nBsQ, nBsM, nFundoP, nLatBase, nLatPrat, nTampo, nDivP, nGavP, nDcolP, nGiCx, nGiCad, nGiBox, nBauF, p40, nNi40, nNiL, nNiCad, nLongo, compL, nCavP, nCavG, nCavL, nCavLP, compCav: parafCava(o.t) };
  if (o.rodizio.usa) F.push({ item: 'Rodízio giratório com placa', qtd: 4, un: '', esp: `Roda de ${o.rodizio.roda} mm, ${o.rodizio.h} mm do chão até a placa, ${o.rodizio.cap} kg cada; 2 com freio` });
  const porCor = {}; gavs.forEach(d => { if (d.cor && d.corr) porCor[d.cor] = (porCor[d.cor] || 0) + (d.corr === 'par' ? 1 : 0.5); });   // em diagonal, 1 par: a da direita embaixo e a da esquerda em cima
  Object.keys(porCor).forEach(c => porCor[c] = Math.ceil(porCor[c]));
  const CFo = corrDe(o), vf1 = v => String(v).replace('.', ',');
  Object.keys(porCor).forEach(c => F.push(CFo.tipo === 'oculta'
    ? { item: 'Corrediça oculta (por baixo da gaveta)' + (o.corredica.amort ? ' com amortecedor' : '') + (CFo.marca ? ', ' + CFo.marca : ''), qtd: porCor[c], un: porCor[c] > 1 ? 'pares' : 'par', esp: `${c} mm, com as travas da frente. Ficha: gaveta ${vf1(CFo.intOc)} mm mais estreita que o vão por dentro${CFo.folgaMais ? ' (o app já deixa mais 1 mm de folga)' : ''}, ${CFo.menosComp ? vf1(CFo.menosComp) + ' mm mais curta que a corrediça' : 'do comprimento da corrediça'}, fundo ${vf1(CFo.rebaixo)} mm acima da borda` }
    : { item: 'Corrediça telescópica' + (o.corredica.amort ? ' com amortecedor' : '') + (CFo.marca ? ', ' + CFo.marca : ''), qtd: porCor[c], un: porCor[c] > 1 ? 'pares' : 'par', esp: `${c} mm, ${vf1(CFo.folga)} mm por lado, ${vf1(CFo.alt)} mm de altura` }));
  const gUn = gav.filter(g => g.unica);
  if (gUn.length) {
    const cr = F.find(x => /^Corrediça/.test(x.item)), dg = gUn.some(g => g.diag);
    if (cr) cr.esp += dg ? '. Porta-temperos: o par vai em DIAGONAL, a corrediça da direita embaixo do cesto de baixo e a da esquerda embaixo do cesto de cima (como o Blum SPACE TWIN)' : '. Porta-temperos: um par em cada cesto';
    av.push(`Porta-temperos: ${gUn.map(g => g.nl).join(' e ')} cesto${gUn.some(g => g.nl > 1) ? 's' : ''} preso${gUn.some(g => g.nl > 1) ? 's' : ''} atrás de uma frente única, que corre${dg ? ' em 1 par de corrediças em diagonal: a da direita embaixo do cesto de baixo e a da esquerda embaixo do cesto de cima. Os cestos do meio ficam presos só na frente. Aguenta cerca de 20 kg (Blum SPACE TWIN); para mais peso, use "Um par em cada cesto"' : ' com um par de corrediças em cada cesto'}.${CFo.tipo !== 'oculta' ? ' Com corrediça telescópica ela aparece dos lados do cesto: a oculta fica escondida por baixo.' : ''}`);
  }
  if (CFo.tipo === 'oculta' && gavs.length && o.t > 16) av.push(`Corrediça oculta com gaveta de ${t} mm: muitas marcas aceitam lateral de até 16 mm. Confira no manual da sua corrediça antes de cortar.`);
  const gavsExt = gavs.filter(d => !d.g.andar.interno && !d.sem), nGavInt = gavs.length - gavsExt.length;
  const portasM = portas.filter(d => !d.vidro), vidros = portas.filter(d => d.vidro), nPor = portasM.length, nFr = gavsExt.length + nPor, dobs = {};
  portasM.forEach(d => dobs[d.dob] = (dobs[d.dob] || 0) + d.nd);
  const cobreTxt = l => [...new Set(l.map(d => Math.round(d.cobre)))].sort((a, b) => a - b).join(' ou ') + ' mm';
  Object.keys(dobs).forEach(k => F.push({ item: `Dobradiça de caneco 35 mm ${k} com amortecedor`, qtd: dobs[k], un: '', esp: (k === 'supercurva' ? 'Porta embutida, por dentro do vão' : `Porta por fora, cobre ${k === 'reta' ? 'quase toda a' : 'só parte da'} chapa (${cobreTxt(portasM.filter(d => d.dob === k))}). Peça na loja "${k}" e o calço para essa medida`) + `; ${o.t === 15 && !perfP ? 'para porta de 15 mm' : 'para porta de ' + eP + ' mm'}` }));
  if (nFr && o.puxador.tipo === 'perfil') {
    const pl = d => d.perfPos === 'lado' ? d.hTot : d.w, tot = gavsExt.reduce((s, d) => s + d.fw, 0) + portasM.reduce((s, d) => s + pl(d), 0), pedacos = {}; gavsExt.forEach(d => pedacos[d.fw] = (pedacos[d.fw] || 0) + 1); portasM.forEach(d => pedacos[pl(d)] = (pedacos[pl(d)] || 0) + 1);
    F.push({ item: 'Perfil puxador de alumínio para MDF 18 mm, encaixe na borda (tipo SP0046)', qtd: Math.ceil(tot / 2900), un: 'barra de 3 m', esp: 'Cortar ' + Object.keys(pedacos).map(w => `${pedacos[w]} pedaço${pedacos[w] > 1 ? 's' : ''} de ${w} mm`).join(' e ') });
    F.push({ item: 'Ponteira do perfil puxador', qtd: 2 * nFr, un: '', esp: 'Do mesmo modelo, se ele usar ponteira' });
  }
  if (nFr && o.puxador.tipo === 'botao') F.push({ item: 'Puxador (botão ou alça)', qtd: nFr, un: '', esp: 'Com parafuso de 25 mm' });
  if (vidros.length) {
    const g = {}, gd = {}; vidros.forEach(d => { const k = `${String(d.w).replace('.', ',')} × ${String(d.h).replace('.', ',')} mm`; g[k] = (g[k] || 0) + 1; gd[d.dob] = (gd[d.dob] || 0) + d.nd; });
    Object.keys(g).forEach(k => F.push({ item: `Porta de vidro com moldura de alumínio, pronta, ${k}`, qtd: g[k], un: '', esp: 'Largura × altura da porta pronta, com a moldura. Pedir na vidraçaria, com vidro temperado' }));
    Object.keys(gd).forEach(k => F.push({ item: `Dobradiça para porta de moldura de alumínio, ${k}, com amortecedor`, qtd: gd[k], un: '', esp: 'Do modelo que a vidraçaria indicar para a moldura dela' }));
  }
  const ledR = ld && ldRuns.length ? Object.assign({ runs: ldRuns, luz, y: LED_Y }, { larg: +ld.larg, prof: +ld.prof, wm: +ld.wm, modo: ld.modo }) : null;
  if (ledR) ferrLed(ledR).forEach(f => F.push(f));
  const forno = andares.find(a => a.tipo === 'forno');
  if (forno) F.push({ item: 'Grelha de ventilação de alumínio para forno', qtd: 1, un: '', esp: `Recorte de cerca de ${String(r1(o.grelha.L / 10)).replace('.', ',')} × ${String(r1(o.grelha.A / 10)).replace('.', ',')} cm, com os parafusos dela` });
  let cad = 0;
  if (emb && !fe) { cad = (bau ? 1 : 2) * nCad(Wi) + 2 * nCad(Hi) + (nCol - 1) * nCad(Hi); colunas.forEach(k => k.andares.forEach(a => { if (a.pratY !== undefined) cad += nCad(k.w); })); gav.forEach(g => cad += (g.nc - 1) * nCad(g.andar.hh)); }
  const cadFundo = cad; let cadPint = 0; pints.forEach(x => { if (x.fixa) cadPint += x.ys.length * 2 * nCad(x.prof); }); cad += cadDiv + cadPint + nGiCad + nNiCad + 4 * nCavL;
  if (cad) F.push({ item: 'Cadeirinha de zamac 13 × 13 mm, 2 furos', qtd: compra(cad), un: '', esp: [cadFundo ? 'fixa o fundo por dentro' : '', cadDiv ? 'prende prateleiras na divisória entre colunas' : '', cadPint ? 'segura as prateleiras internas fixas' : '', nGiCad ? 'prende os espelhos do gaveteiro interno na lateral' : '', nNiCad ? 'prende as divisórias dos nichos por baixo' : '', nCavL ? 'prende a cava em L nas peças em pé, por trás' : ''].filter(Boolean).join('; ').replace(/^./, c => c.toUpperCase()) + ' (com parafusos)' });
  F.push({ item: 'Parafuso 4,0 × 40 mm cabeça chata', qtd: compra(p40), un: '', esp: 'Corpo' + (nGav ? ' e gavetas' : '') });
  if (nCavP && parafCava(o.t) !== 40) F.push({ item: `Parafuso 4,0 × ${parafCava(o.t)} mm cabeça chata, para a cava`, qtd: compra(nCavP), un: '', esp: `Atravessa 2 chapas de ${t} mm e entra na frente, por dentro` });
  if (nLongo) F.push({ item: `Parafuso 4,0 × ${compL} mm cabeça chata`, qtd: compra(nLongo), un: '', esp: `Prateleiras${nNiL ? ', divisórias' : ''}${bs ? ' e base solta' : ''}: atravessa a chapa de ${t} mm e o forro (${String(r1(t + fe)).replace('.', ',')} mm)` });
  // (espelhos: as cadeirinhas entram na conta das cadeirinhas abaixo)
  let nTp = 0, tGrid = null;
  if (o.tamp.usa) {
    const nx = Math.max(2, Math.round(Wi / 190)), nz = Math.max(2, Math.round(Dcx / 200));
    nTp = nx * nz; const xs = Array.from({ length: nx }, (_, i) => r1((Wi - (nx - 1) * 190) / 2 + i * 190)).map(x => { const d = divCol.find(cx => Math.abs(cx - x) < 40); return d === undefined ? x : r1(x < d ? d - 45 : d + 45); }); tGrid = { nx, nz, xs };
    const comp = parafTamp(Math.min(o.t + fe + o.tamp.esp, t + fe + realEsp(o, o.tamp.esp)));   // chapa medida mais fina que o nome: o parafuso encolhe junto (prova real, 25/12)
    F.push({ item: `Parafuso 4,0 × ${comp} mm cabeça chata`, qtd: compra(nTp), un: '', esp: `Tamponamento, por baixo (não usar maior que ${comp} mm)` });
  }
  if (!emb) { const pf = tfN <= 6 ? '3,5 × 16' : tfN <= 10 ? '3,5 × 25' : '4,0 × 30'; F.push({ item: `Parafuso ${pf} mm cabeça chata para o fundo`, qtd: compra(2 * nPar(W, 150) + 2 * nPar(H, 150)), un: '', esp: 'Fundo sobreposto, parafusado (nunca pregado), a cada 15 cm, com furo-piloto' }); }
  const nDobT = portas.reduce((s, d) => s + d.nd, 0);
  if (nGav) {
    if (nGav > nCavG) F.push({ item: 'Parafuso 3,5 × 25 mm', qtd: compra(4 * (nGav - nCavG)), un: '', esp: 'Frentes das gavetas (por dentro)' });
    let pf = 0, pfr = 0, pc = 0; gavs.forEach(d => { if (d.fg.fix === 'baixo') pf += 2 * nPar(d.cor, 100) + (d.cavT ? 1 : 2) * nPar(d.bw, 100); else if (d.fg.fix === 'rasgo' && d.fg.sobe) pfr += (d.cavT ? 1 : 2) * nPar(d.bw - 2 * t, 150); pc += d.cor >= 450 ? 18 : 14; });
    if (pf && FG.esp <= 6) F.push({ item: 'Parafuso 3,5 × 16 mm', qtd: pf, un: '', esp: 'Fundos das gavetas' });
    if (pf && FG.esp > 6 || pfr) { const f25 = F.find(x => x.item === 'Parafuso 3,5 × 25 mm'), q = pf && FG.esp > 6 ? pf : compra(pfr); if (f25) { f25.qtd += q; f25.esp = 'Frentes das gavetas (por dentro) e fundos das gavetas (por baixo)'; } else F.push({ item: 'Parafuso 3,5 × 25 mm', qtd: q, un: '', esp: 'Fundos das gavetas (por baixo)' }); }
    F.push({ item: 'Parafuso 3,5 × 14 mm', qtd: pc + compra(4 * nDobT), un: '', esp: 'Corrediças' + (nDobT ? ' e dobradiças' : '') + ', se não vierem com parafusos' });
  } else if (nDobT) F.push({ item: 'Parafuso 3,5 × 14 mm', qtd: compra(4 * nDobT), un: '', esp: 'Dobradiças, se não vierem com parafusos' });
  let nPino = 0; pints.forEach(x => { if (!x.fixa) nPino += 4 * x.ys.length; });
  // prateleira com mais de 80 cm: suportes redondos parafusados no fundo, embaixo dela (2 até 110 cm, 3 acima)
  const supN = w => w > 1100 ? 3 : 2, suportes = [];
  pcs.filter(x => (x.cod === 'prat' || x.cod === 'pint' || x.cod === 'gpr') && x.L > PRAT_LONGA).forEach(x => suportes.push({ cod: x.cod, nome: x.nome, larg: x.L, qtd: x.qtd, n: supN(x.L) }));
  const nSup = suportes.reduce((s, x) => s + x.n * x.qtd, 0);
  suportes.forEach(x => av.push(`${x.nome} de ${r1(x.larg / 10)} cm: acima de 80 cm ela pode envergar com peso (livros, louça). O app já colocou ${x.n} suportes redondos no fundo, embaixo do meio dela${x.larg > 1200 ? '. Acima de 120 cm, pense também em dividir em colunas' : ''}.`));
  if (nSup) F.push({ item: 'Suporte de prateleira redondo, com parafuso (branco, tipo botão)', qtd: compra(nSup), un: '', esp: `${suportes.map(x => `${x.n} por ${x.nome.replace(/ \(com rasgo[^)]*\)/, '').toLowerCase()} de ${String(r1(x.larg / 10)).replace('.', ',')} cm`).join('; ')}; parafusado no fundo, embaixo da prateleira. Parafuso ${tf < 12 ? '3,5 × 14 mm (fundo fino: não pode atravessar)' : '3,5 × 25 mm'}` });
  if (nPino) F.push({ item: 'Pino de prateleira 5 mm', qtd: compra(nPino), un: '', esp: '4 por prateleira regulável; furo de 5 mm' });
  if (cabs.length) {
    const totC = cabs.reduce((s, c) => s + c.comp, 0);
    F.push({ item: 'Tubo de cabideiro oblongo', qtd: Math.ceil(totC / 2950), un: 'barra de 3 m', esp: 'Cortar ' + cabs.map(c => c.comp + ' mm').join(', ') });
    F.push({ item: 'Suporte de cabideiro (flange)', qtd: 2 * cabs.length, un: '', esp: 'Com parafusos 3,5 × 14' });
  }
  let paredeFix = null;
  if (o.parede) {
    // o aéreo é parafusado na parede ATRAVÉS do fundo de 15 mm: uma fileira logo abaixo do tampo e outra logo acima da base
    const nx = Math.max(2, Math.ceil((Wi - 100) / 400) + 1), xs = Array.from({ length: nx }, (_, i) => r1(50 + i * (Wi - 100) / (nx - 1))).map(x => { const d = divCol.find(cx => Math.abs(cx - x) < 40); return d === undefined ? x : r1(x < d ? d - 45 : d + 45); });
    const ys = [r1(H - t - 50), r1(t + 50)];
    paredeFix = { xs, ys, n: nx * 2 };
    F.push({ item: 'Parafuso 5 × 60 mm com bucha 8 mm', qtd: compra(nx * 2), un: '', esp: `Prende o aéreo na parede pelo fundo: ${nx} a 5 cm abaixo do tampo e ${nx} a 5 cm acima da base. Tijolo ou concreto; drywall pede bucha própria` });
    F.push({ item: 'Arruela lisa 5 mm', qtd: compra(nx * 2), un: '', esp: 'Uma em cada parafuso da parede, para não afundar no MDF' });
  }
  // mesa suspensa (penteadeira, escrivaninha): a pessoa apoia o peso na frente, longe da parede; mãos francesas embaixo ajudam o fundo a segurar
  let mesaFix = null;
  if (o.parede && o.mesa && o.mesa.usa) {
    const nm = p.L > 1200 ? 3 : 2, tam = [400, 350, 300, 250, 200, 150].find(v => v <= D - 80) || 150, topo = Math.max(p.A + 100, +o.mesa.topo || 750);
    mesaFix = { n: nm, tam, topo, baixo: r1(topo - p.A), xs: Array.from({ length: nm }, (_, i) => r1(100 + i * (W - 200) / (nm - 1))) };
    F.push({ item: `Mão francesa reforçada de ${tam / 10} cm`, qtd: nm, un: '', esp: 'Embaixo da mesa, presa na parede e na base. Confira na embalagem a carga que o par aguenta' });
    F.push({ item: 'Parafuso 5 × 60 mm com bucha 8 mm, para as mãos francesas', qtd: compra(nm * 3), un: '', esp: 'Parede: até 3 em cada mão francesa' });
    F.push({ item: 'Parafuso 3,5 × 14 mm, para as mãos francesas', qtd: compra(nm * 3), un: '', esp: 'Na base da mesa: até 3 em cada. Maior que 14 mm atravessa a chapa' });
  }
  if (o.rodizio.usa) F.push({ item: 'Parafuso 4,0 × 12 mm', qtd: compra(16), un: '', esp: 'Rodízios' });
  // ---------- baú: dobradiças da tampa, pistões (ou compassos) e pega ----------
  let bauR = null;
  if (bau) {
    const Dt = Dcx + (emb ? 0 : tf) + pega - recB, kgT = r1(W * Dt * t / 1e6 * 0.75), nDobB = W <= 900 ? 2 : W <= 1600 ? 3 : 4;
    const dobX = Array.from({ length: nDobB }, (_, i) => r1(100 + i * (W - 200) / (nDobB - 1)));
    // pistão: o peso da tampa age no meio dela; cada pistão trabalha com uns 8 cm de braço na dobradiça (conta de bolso; a loja confere)
    const forca = Math.ceil(kgT * 9.81 * (Dt / 2) / (2 * 80)), FORCAS = [60, 80, 100, 120, 150, 200, 250], fN = FORCAS.find(v => v >= forca) || 0;
    const abre = bau.abre === 'compasso' ? 'compasso' : 'pistao';
    // pistão (ou compasso) desenhado: a ponta de baixo na lateral (sA mm à frente do fundo, yA mm acima da base da caixa); a de cima na tampa, sB mm à frente da dobradiça
    const sA = r1(Math.min(0.45 * Dcx, 220)), yA = r1(H - t - Math.min(180, 0.45 * bauA.hh)), sB = r1(Math.min(0.2 * Dt, 110));
    bauR = { pega, hF: bauA.hh, a: bauA, Dt, kgT, nDob: nDobB, dobX, forca, fN, abre, parede: bauPar, recB, dob: dobTipo(tf - recB), pis: { sA, yA, sB } };
    F.push({ item: `Dobradiça de caneco 35 mm ${bauR.dob} (110°), para a tampa do baú`, qtd: nDobB, un: '', esp: `O caneco vai na tampa, por baixo; a base vai no fundo de ${tfN} mm, por dentro. ` + (bauPar ? `Encostado na parede: a tampa fica ${RECUO_PAR} mm para dentro atrás, para abrir sem bater na parede` : 'A tampa cobre o fundo inteiro') });
    if (abre === 'pistao') F.push({ item: `Pistão a gás para tampa que abre para cima, ${fN || 250} N`, qtd: 2, un: '', esp: `Um de cada lado, preso na lateral e na tampa. Tampa de cerca de ${String(kgT).replace('.', ',')} kg: a conta pede ${forca} N cada. Leve a medida da tampa (${String(r1(W / 10)).replace('.', ',')} × ${String(r1(Dt / 10)).replace('.', ',')} cm) e confira na loja` });
    else F.push({ item: 'Suporte de tampa com freio (compasso), para baú', qtd: 2, un: '', esp: `Um de cada lado. Segura a tampa aberta e desce devagar, sem bater. Tampa de cerca de ${String(kgT).replace('.', ',')} kg: confira na embalagem o peso que o par aguenta` });
    const p14 = F.find(x => x.item === 'Parafuso 3,5 × 14 mm'), q14 = compra(4 * nDobB + 8), s14 = `dobradiças da tampa e ${abre === 'pistao' ? 'pistões' : 'compassos'}`;
    if (p14) { p14.qtd += q14; p14.esp = p14.esp.replace(', se não', ', ' + s14 + ', se não'); } else F.push({ item: 'Parafuso 3,5 × 14 mm', qtd: q14, un: '', esp: s14[0].toUpperCase() + s14.slice(1) + ', se não vierem com parafusos' });
    if (!pega) F.push({ item: 'Puxador (botão ou alça) para a tampa', qtd: 1, un: '', esp: 'Na borda da frente da tampa, com parafuso de 25 mm' });
  }
  const tapa = (td ? nTampo : 0) + nLatBase + nLatPrat + nNiTapa + (nDivP ? nDivP / 2 : 0) + (bau ? 2 * nPar(bauA.hh, esp) : 0) + nBsQ / 2 + nBsM;   // base solta: os parafusos de dentro do móvel levam tapa-furo
  if (bs) F.push({ item: 'Calço plástico para nivelar', qtd: 8, un: '', esp: 'Embaixo da base solta, se o chão não for plano' });
  F.push({ item: 'Tapa-furo adesivo ' + o.cor.toLowerCase(), qtd: compra(tapa), un: '', esp: '' });
  F.push({ item: 'Cola branca para madeira', qtd: 1, un: '', esp: '' });
  if (forro) F.push({ item: 'Adesivo de montagem para MDF revestido (em tubo)', qtd: 1, un: '', esp: `Só para o forro: ${String(forro.area).replace('.', ',')} m² para colar. A embalagem diz quantos m² rende e se serve em superfície lisa (melamina). A cola branca não segura nela, e a de contato gruda na hora e não deixa acertar a peça dentro da caixa` });

  // ---------- peso e alertas ----------
  const dens = 0.75; // kg por dm³ (MDF ~750 kg/m³)
  let kg = 0; lista.forEach(x => kg += x.qtd * x.L * x.C * x.esp / 1e6 * dens);
  const carga = (forno ? forno.peso : 0) + 15 * nGav + 10 + pints.reduce((s, x) => s + 8 * x.ys.length, 0) + 15 * cabs.length;
  const total = r1(kg + carga);
  if (o.parede && tfN < 15) al.push({ tipo: 'erro', id: 'fundoAereo', txt: `Armário na parede é parafusado pelo fundo: o fundo precisa ter 15 mm ou mais (está com ${tfN} mm).`, fix: 'Usar fundo de 15 mm embutido' });
  if (o.parede && !emb && tfN >= 15) av.push('Aéreo com fundo sobreposto de 15 mm: os parafusos da parede atravessam o fundo. Funciona, mas o embutido dá mais esquadro.');
  if (bs && bs.temRc && bs.h < rc.h + 5) al.push({ tipo: 'erro', id: 'baseBaixa', txt: `A base solta (${r1(bs.h / 10)} cm) é mais baixa que o rodapé da casa (${r1(rc.h / 10)} cm): o móvel bateria nele e não encostaria na parede.`, fix: `Subir a base solta para ${r1((rc.h + 10) / 10)} cm` });
  if (bs && (bs.Ls < 100 || bs.Wb < 150)) al.push({ tipo: 'erro', id: 'baseMini', txt: `A base solta ficou pequena demais (${r1(bs.Wb / 10)} × ${r1(bs.Db / 10)} cm) com esses recuos.`, fix: 'Deixar a base rente na frente' });
  if (bs) av.push(`Base solta de ${r1(bs.h / 10)} cm: um quadro montado à parte, todo fitado (fica no chão, protege da umidade). ${bs.temRc ? `Ela fica ${r1(bs.recT / 10)} cm para a frente${bs.parE || bs.parD ? ' e ' + r1((bs.parE ? bs.recL : bs.recR) / 10) + ' cm longe da parede do lado' : ''}, para não bater no rodapé da casa (${r1(rc.h / 10)} × ${r1(rc.e / 10)} cm); o móvel vai por cima e encosta na parede. ` : ''}Ela é recalculada sozinha quando muda o móvel; a altura do móvel continua ${r1(p.A / 10)} cm.`);
  if (!bs && !rp && noChao && rc.h > 0 && rc.e > 0 && !o.costas) al.push({ tipo: 'erro', id: 'baseSug', txt: `A parede tem rodapé de ${r1(rc.h / 10)} × ${r1(rc.e / 10)} cm: direto no chão, o móvel fica ${r1(rc.e / 10)} cm afastado da parede.`, fix: `Usar base solta de ${r1(Math.max(100, rc.h + 10) / 10)} cm` });
  if (rp && rc.h > 0 && rp.h < rc.h + 5) al.push({ tipo: 'erro', id: 'rodapeBaixo', txt: `O rodapé do móvel (${r1(rp.h / 10)} cm) é mais baixo que o rodapé da casa (${r1(rc.h / 10)} cm): a base bateria nele.`, fix: `Subir o rodapé do móvel para ${r1((rc.h + 10) / 10)} cm` });
  if (recorte && rp) av.push(`Rodapé da casa de ${r1(rc.h / 10)} × ${r1(rc.e / 10)} cm: as laterais levam um recorte de ${r1(recorte.h / 10)} × ${r1(recorte.e / 10)} cm no canto de baixo, atrás, e a travessa de trás do rodapé fica ${r1(recorte.e / 10)} cm para a frente. Assim o móvel encosta na parede.`);
  else if (recorte && !o.parede && !bs && !noChao) av.push(`Rodapé da casa de ${r1(rc.h / 10)} × ${r1(rc.e / 10)} cm: ${o.rodizio.usa && hRod > rc.h ? 'o rodízio deixa o móvel acima dele e o móvel encosta na parede.' : `sem o rodapé do móvel, o móvel fica ${r1(rc.e / 10)} cm afastado da parede. Para encostar, escolha "Rodapé do móvel" na Base.`}`);
  if (o.rodizio.usa) {
    const porRoda = r1(total / 3);
    if (porRoda > o.rodizio.cap) al.push({ tipo: 'erro', id: 'rod', need: porRoda, txt: `Cada rodízio precisa aguentar ${porRoda} kg, mas o escolhido aguenta ${o.rodizio.cap} kg.`, fix: `Usar rodízio de ${CAPS_ROD.find(v => v >= porRoda) || 150} kg` });
  }
  if (forno) {
    if (forno.fL + 2 * forno.folga > forno.w + 0.5 + Math.max(0, 2 * (t - o.t))) al.push({ tipo: 'erro', id: 'fornoL', txt: `O forno precisa de ${forno.fL + 2 * forno.folga} mm de largura livre (forno + ${forno.folga} mm de cada lado), mas o nicho tem ${forno.w} mm.`, fix: nCol > 1 ? 'Alargar a coluna do forno' : 'Aumentar a largura do móvel' });
    const fT = folgaTras(forno);
    if (forno.fP + fT > Din + 0.5 + Math.max(0, tf - tfN)) al.push({ tipo: 'erro', id: 'fornoP', txt: `O forno precisa de ${forno.fP + fT} mm de fundo (forno + ${fT} mm atrás), mas o nicho tem ${Din} mm.`, fix: 'Aumentar a profundidade do móvel' });
    if (fT < 50) av.push(`Só ${r1(fT / 10)} cm livres atrás do forno: confira no manual do forno. A maioria pede pelo menos 5 cm atrás para o ar quente sair pela grelha.`);
    av.push(`Forno de bancada: ${r1(forno.folga / 10)} cm livres nos lados e em cima e ${r1(fT / 10)} cm atrás. O forno apoia direto no MDF.`);
  }
  if (fo0 && !foOk) al.push({ tipo: 'erro', id: 'forroConf', txt: 'O forro interno é para móvel aberto, de 1 coluna, só com vãos e prateleiras: com portas, gavetas, forno, colunas, baú ou tampo em travessas ele não entra.', fix: 'Tirar o forro' });
  if (forro) av.push(`Forro interno: a caixa de ${t} mm fica por fora e uma chapa de ${String(fe).replace('.', ',')} mm reveste por dentro o fundo, as laterais, a base e o tampo. O fundo da caixa fica por dentro dela, na cor de fora, para o móvel ficar bonito também por trás. Na frente, tudo o que é de dentro para ${FORRO_REC / 10} cm antes da borda e forma um filete de acabamento em volta. O vão livre fica ${String(r1(2 * fe)).replace('.', ',')} mm menor na largura e na altura; o tamanho de fora não muda. Meça a chapa fina com paquímetro antes de cortar: se ela não tiver ${String(fe).replace('.', ',')} mm, digite a medida real na opção "Forro interno" e o app refaz as peças.`);
  if (forro && (!emb || tfN < 15)) al.push({ tipo: 'erro', id: 'forroFundo', txt: `Com forro interno, o fundo da caixa fica por dentro dela, com 15 mm, na mesma chapa de fora: é ele que deixa o móvel bonito por trás e segura os parafusos (está ${emb ? 'embutido' : 'sobreposto'}, com ${tfN} mm).`, fix: `Usar fundo de ${fundoForro(o).esp} mm por dentro` });
  const fMin = fitaMinDe(o), e1 = espFita(ESP_FORRO, foEsp, fMin), e2 = espFita(ESP_FUNDO, tfN, fMin);
  if (forro && foEsp < fMin) al.push({ tipo: 'erro', id: 'forroFita', txt: `A loja passa fita em chapa a partir de ${fMin} mm, e o forro tem ${foEsp} mm: a borda da frente dele ficaria sem fita.`, fix: `Usar forro de ${e1} mm` });
  if (fundoFitado(o) && tfN < fMin) al.push({ tipo: 'erro', id: 'fundoFita', txt: `A loja passa fita em chapa a partir de ${fMin} mm, e o fundo tem ${tfN} mm: a borda que ${o.costas ? 'aparece' : 'encosta no chão'} ficaria sem fita.`, fix: `Usar fundo de ${e2} mm` });
  if (forro && foEsp < 15) av.push(`Fita na borda da frente do forro: confirme se a loja passa fita em chapa de ${foEsp} mm. Se não passar, marque em "Fita: a partir de que chapa a loja passa" o que ela faz e o app troca o forro e refaz as medidas.`);
  if (bau) {
    if (o.tamp.usa || o.travessas || o.parede) al.push({ tipo: 'erro', id: 'bauConf', txt: `O baú abre a tampa para cima, então não leva ${[o.tamp.usa ? 'tamponamento' : '', o.travessas ? 'tampo em travessas' : '', o.parede ? 'fixação na parede (aéreo)' : ''].filter(Boolean).join(' nem ')}.`, fix: 'Deixar como baú' });
    if (nCol > 1) al.push({ tipo: 'erro', id: 'bauCol', txt: 'O baú é um vão só de lado a lado, embaixo da tampa: ele não pode ter colunas.', fix: 'Usar 1 coluna' });
    else if (bauA.tipo !== 'vao' || bauA.pint || bauA.cab) al.push({ tipo: 'erro', id: 'bauVao', andar: bauA.idx, txt: 'O andar de cima é o espaço do baú (abre pela tampa): ele tem que ser um vão vazio, sem portas, gavetas ou prateleiras.', fix: 'Deixar o andar de cima como o baú' });
    if (!emb || tfN < 15) al.push({ tipo: 'erro', id: 'bauFundo', txt: `As dobradiças da tampa do baú são parafusadas no fundo: ele precisa ser embutido e ter 15 mm (está ${emb ? 'embutido' : 'sobreposto'}, com ${tfN} mm).`, fix: 'Usar fundo de 15 mm embutido' });
    if (bauR.abre === 'pistao' && !bauR.fN) al.push({ tipo: 'erro', id: 'bauPeso', txt: `A tampa do baú ficou com cerca de ${bauR.kgT} kg: cada pistão teria que ter ${bauR.forca} N, mais que os de móvel vendidos na loja (até 250 N).`, fix: 'Dividir em 2 baús lado a lado' });
    av.push(`Baú: a tampa abre para cima, presa atrás por ${bauR.nDob} dobradiças de caneco, e ${bauR.abre === 'pistao' ? `2 pistões a gás de ${bauR.fN || 250} N` : '2 compassos com freio'} seguram a tampa aberta. ${pega ? `A tampa passa ${r1(pega / 10)} cm na frente para os dedos levantarem.` : 'Sem pega: vai um puxador na frente da tampa.'}`);
    if (bauPar) av.push(`Baú encostado na parede atrás: a tampa fica ${RECUO_PAR} mm para dentro atrás, então a tampa abre sem bater na parede e o baú pode encostar. Nos lados ele pode encostar sempre: a tampa sobe reta e não toca a parede do lado.`);
    else av.push('Baú com a tampa cobrindo o fundo (dobradiça reta): deixe pelo menos 3 cm livres atrás, senão a tampa bate ao abrir. Se ele vai encostar na parede, escolha "Encostado na parede" em "Baú: abertura da tampa".');
    if (bauA.hh > 700) av.push(`O espaço do baú ficou com ${r1(bauA.hh / 10)} cm de fundo por dentro: fica difícil alcançar o que está embaixo. Pense em uma gaveta ou porta embaixo (botão "+ Andar"), e o baú fica só em cima.`);
    av.push('Segurança: com criança em casa, use pistão ou compasso com freio (a tampa não cai sozinha) e não coloque tranca.');
  }
  if (o.travessas && o.tamp.usa) av.push('Tampo em travessas com tamponamento por cima: o tamponamento fica apoiado só nas travessas. Para pia, desligue o tamponamento.');
  if (mesaFix) av.push(`Mesa suspensa: o tampo fica a ${r1(mesaFix.topo / 10)} cm do chão (a parte de baixo, a ${r1(mesaFix.baixo / 10)} cm). ${mesaFix.n} mãos francesas embaixo ajudam a segurar o peso. Não sente nem suba nela.`);
  if (o.parede) av.push('Armário de parede: prenda em parede de tijolo ou concreto, com os suportes e buchas da lista. Em drywall, use bucha própria e reforço.');
  if (portas.some(d => d.parede)) { const ld = { esq: 'da esquerda', dir: 'da direita', ambos: 'dos dois lados' }[o.encParede]; av.push(`Encostado na parede ${ld}: a porta desse lado fica ${RECUO_PAR} mm para dentro da lateral, para abrir sem bater na parede.${portas.some(d => d.parede && d.andar._np === 1) ? ' Porta de 1 folha: se der, ponha a dobradiça do lado longe da parede (opção do andar), que ela abre para o lado livre.' : ''} Puxador grande ou alça também pode pegar na parede: prefira perfil ou botão pequeno.`); }
  else if (o.encParede && nPor && embP) av.push('Encostado na parede: com portas embutidas a porta já fica por dentro da caixa e abre sem bater na parede.');
  if (nPor && perfP) av.push(perfLado ? 'Portas com perfil puxador na lateral: o perfil vai em pé, na borda do lado oposto à dobradiça, e a porta fica mais estreita no tamanho dele.' : 'Portas com perfil puxador: o perfil vai na borda de cima de cada porta.' + (o.parede ? ' Aéreo rente ao teto? Use "Perfil na lateral" (opção Puxador), senão não dá para puxar a porta.' : ''));
  if (nFr && pas) {
    const lado = pasBaixo ? 'para baixo' : 'para cima', cm = v => String(r1(v / 10)).replace('.', ',');
    const fs = portas.map(d => ['porta', d.pas]).concat(gavs.filter(d => !d.g.andar.interno && !d.sem).map(d => ['gaveta', d.pas]));
    const ext = [...new Set(fs.filter(x => x[1] > 0).map(x => x[0]))], fresta = fs.some(x => x[1] < 0);
    const quem = ext.length === 2 ? 'as portas e gavetas' : ext[0] === 'porta' ? 'as portas' : 'as gavetas';
    const borda = pasBaixo ? 'de baixo' : 'de cima', fr = `uma fresta de ${cm(pas)} cm para os dedos pegarem a borda ${borda}`;
    if (ext.length) {
      av.push(`Puxador passante: ${quem} ${borda} passam ${cm(pasE)} cm da caixa, ${lado}, e a borda vira o puxador. Não precisa comprar puxador.${hPasB || hPasC ? ' A altura do móvel fica a mesma: a caixa é que fica ' + cm(pasE) + ' cm mais baixa.' : ''}`);
      if (fresta) av.push(`Puxador passante: onde uma frente encosta na outra, fica ${fr}.`);
    } else if (fresta) av.push(`Puxador passante: ${o.frentes === 'embutidas' ? 'com frentes embutidas a frente não passa da caixa' : (o._acima || o._abaixo) ? 'este módulo tem outro encostado ' + lado + ', então a frente não passa' : 'nenhuma frente chega na borda da caixa'}; fica ${fr}.`);
    else av.push(`Puxador passante: a borda ${borda} de cada frente dá para um vão aberto e serve de puxador. Não precisa comprar puxador.`);
    if (tampRec && ext.length) av.push(`Puxador passante com tamponamento: a frente sobe ${cm(pasE)} cm, na altura do tamponamento, e o tamponamento fica 3 cm atrás da frente da caixa, para os dedos. Em pia de pedra, peça à marmoraria a pedra recuada do mesmo jeito.`);
    const alto = Math.max(0, ...portas.map(d => d.y + d.hTot), ...gavs.filter(d => !d.g.andar.interno && !d.sem).map(d => d.fy + d.fhTot)) + hRod;
    if (!pasBaixo && alto > 1700) av.push(`Puxador passante: a borda de puxar fica a ${cm(alto)} cm do chão, alta para puxar. Prefira "Perfil na lateral da porta" ou "Puxador comum".`);
  }
  if (cv && nFr + (portasExt || []).length) {
    const cm = v => String(r1(v / 10)).replace('.', ','), ps = [...new Set(portas.concat(portasExt || []).map(d => d.cavPos))], temG = gavsExt.length > 0;
    const onde = [temG ? `nas gavetas, na borda de ${pasBaixo ? 'baixo' : 'cima'}` : '', ps.includes('topo') ? 'nas portas, na borda de cima' : '', ps.includes('baixo') ? 'nas portas, na borda de baixo' : '', ps.includes('lado') ? 'nas portas, em pé, na lateral do lado oposto à dobradiça' : ''].filter(Boolean).join('; ');
    av.push(`Puxador cava reto: ${onde}. A frente fica ${cm(cv.h)} cm menor e abre um vão reto, sem inclinação; atrás dela há ${t} mm livres para os dedos. É feito só com tiras de MDF retas, cortadas e fitadas na loja: não precisa de fresa nem de comprar puxador. O tamanho do móvel não muda.`);
    if (cv.L && temG && !pasBaixo) av.push(`Cava em L nas gavetas: em cima de cada gaveta vão 2 tiras fixas no móvel, que fecham o vão por trás. A gaveta é comum e a corrediça não recua, mas a caixa fica uns 6 cm mais baixa que na cava reta com frente larga. Se quiser gaveta mais funda, troque em Puxador.`);
    else if (temG) av.push(`${cv.L ? 'Aéreo: o L ficaria embaixo e tiraria o lugar da corrediça, então as gavetas usam a cava com frente larga. ' : ''}Puxador cava nas gavetas: a frente da caixa é mais alta e mais larga que a gaveta e fecha o vão por trás, na cor das frentes: de fora não se vê dentro da gaveta. A caixa começa ${2 * t} mm mais para dentro, então a corrediça pode ficar um tamanho menor.`);
    if (ps.length) av.push(`Puxador cava nas portas: a cava entra ${2 * t} mm no móvel, e as prateleiras de dentro já ficam recuadas para a porta fechar.`);
  }
  if (nFr && o.puxador.tipo === 'nenhum') av.push('Sem puxador: a porta e a gaveta abrem pela borda (puxando por baixo ou pelo lado) ou com fecho toque, comprado à parte.');
  if (nGav && o.puxador.tipo === 'perfil') av.push('Perfil puxador de alumínio: as frentes passam a ser de MDF 18 mm, porque o perfil é para chapa de 18 mm.');
  if (o.frentes === 'embutidas' && (nGav || nPor)) av.push('Frentes embutidas: a caixa precisa estar no esquadro, senão a folga de 2 mm fica torta.');
  if (nCol > 1) av.push('Móvel com colunas: a divisória entre colunas vai inteira, da base ao tampo. As prateleiras do lado direito de cada divisória são presas nela com cadeirinhas por baixo, porque ali o parafuso não alcança.');
  if (andares.some(a => a.pratY !== undefined && a.w > 1200)) av.push('Prateleira com mais de 1,20 m pode envergar com peso. Pense em uma divisória no meio.');

  const usin = forno ? (() => { const bx = Wi - (forno.x0 + forno.w); return { gx: r1(bx + (forno.w - o.grelha.L) / 2), px: r1(bx + 100) }; })() : null;

  // ---------- plano de corte (estimativa por faixas) ----------
  const CHP = chapaDe(p);
  const grandes = lista.filter(x => { const g = Math.max(x.cL, x.cC), m = Math.min(x.cL, x.cC), vv = veioCor(o, coresDe(o)[corK(o, x)].tipo) && !/^gab/.test(x.cod || ''); return g > CHP.L || m > CHP.C || (vv && x.cC > CHP.C && x.cL > CHP.C); });
  if (grandes.length) al.push({ tipo: 'erro', id: 'chapa', txt: `${grandes.length > 1 ? grandes.length + ' peças são maiores' : 'Uma peça é maior'} que a chapa de ${mmChapa(CHP)}: ${grandes.map(x => `${x.id} ${x.nome} (${r1(x.cL / 10)} × ${r1(x.cC / 10)} cm)`).join('; ')}.`, fix: 'Dividir o móvel em módulos que cabem na chapa' });
  const chapas = planoCor(lista, o, CHP), fitaC = fitaCor(lista, o);

  // fundo da gaveta: a loja faz o rasgo? a chapa fina aguenta a largura? (Klaus 23/12)
  if (gavs.length) {
    if (FG.fix === 'rasgo' && (p.corte || {}).rasgo === 'nao') al.push({ tipo: 'erro', id: 'fgLoja', txt: 'A loja escolhida não faz o rasgo (canal) para o fundo da gaveta.', fix: FG.oc ? 'Usar chapa grossa entre as laterais, parafusada' : 'Parafusar o fundo por baixo' });
    if (FG.fix === 'rasgo' && FG.y < 8) al.push({ tipo: 'erro', id: 'fgBorda', txt: `O rasgo do fundo ficaria a ${FG.y} mm da borda de baixo da gaveta, e a beirada quebra com menos de 8 mm.`, fix: 'Usar chapa grossa entre as laterais, parafusada' });
    const pior = gavs.map(d => ({ d, v: fundoDesce(FG.er, d.bw - 2 * t, d.cl) })).sort((a, b) => b.v - a.v)[0];
    if (FG.fix !== 'entre' && pior.v > FG_DESCE) { const d9 = FG.esp < 9 && fundoDesce(9, pior.d.bw - 2 * t, pior.d.cl) <= FG_DESCE;
      av.push(`Fundo de gaveta de ${FG.esp} mm numa gaveta de ${r1((pior.d.bw - 2 * t) / 10)} × ${r1(pior.d.cl / 10)} cm por dentro: cheia de peso (${Math.round(FG_CARGA * (pior.d.bw - 2 * t) * pior.d.cl / 1e6)} kg), ele pode descer uns ${Math.round(pior.v)} mm no meio com o tempo. Em Opções, "Fundo das gavetas", escolha ${d9 ? '9 mm' : 'a chapa grossa entre as laterais'}. Para roupa leve, ${FG.esp} mm serve.`); }
    if (FG.fix === 'rasgo' && FG.oc) av.push(`Corrediça oculta com fundo de ${FG.esp} mm no rasgo: confira no manual da sua corrediça se ela aceita fundo dessa espessura antes de cortar.`);
  }
  if (ledR && ldR) {
    if (+ld.prof > t / 2) al.push({ tipo: 'erro', id: 'ledFundo', txt: `O rasgo do LED tem ${r1(+ld.prof)} mm de fundura, mais que a metade da chapa de ${t} mm: a peça ficaria fraca ali.`, fix: `Usar perfil de LED de até ${Math.floor(t / 2)} mm de fundura` });
    if ((p.corte || {}).rasgo === 'nao') al.push({ tipo: 'erro', id: 'ledLoja', txt: 'A loja escolhida não faz o rasgo (canal) para embutir o LED.', fix: 'Usar perfil de LED de sobrepor, sem rasgo' });
  }
  if (vidros.length) av.push(`Porta de vidro: ${vidros.length} porta${vidros.length > 1 ? 's' : ''} de vidro com moldura de alumínio. Ela não entra no corte do MDF: leve a "Folha da vidraçaria" (em Documentos) e só encomende depois da caixa montada e medida.`);
  // o que a loja não entrega (Ficha da loja)
  { const lj = p.corte || {}, nms = l => l.map(x => `${x.id} ${x.nome.replace(' (ferramenta)', '').toLowerCase()} (${r1(Math.min(x.cL, x.cC))} mm)`).join('; ');
    if (lj.esps && lj.esps.length) { const f = [...new Set(lista.map(x => x.esp))].filter(e => !lj.esps.includes(e)).sort((a, b) => a - b); if (f.length) av.push(`A loja escolhida não tem chapa de ${f.join(' e ')} mm (peças ${lista.filter(x => f.includes(x.esp)).map(x => x.id).join(', ')}). Compre essa chapa em outra loja ou troque a espessura no painel de opções.`); }
    if (lj.tiraCorte) { const f = lista.filter(x => Math.min(x.cL, x.cC) < lj.tiraCorte), g = f.filter(x => /^gab/.test(x.cod || '')), q = f.filter(x => !g.includes(x));
      if (g.length) av.push(`A loja não corta tira com menos de ${lj.tiraCorte} mm: ${nms(g)}. É só ferramenta de montagem: não peça essa peça e, na hora de montar, marque a mesma altura com a trena e um risco a lápis.`);
      if (q.length) av.push(`A loja não corta tira com menos de ${lj.tiraCorte} mm, e o móvel usa: ${nms(q)}. Combine essas peças com outra loja antes de pedir.`); }
    if (lj.tiraFita) { const f = lista.filter(x => x.mais + x.menos > 0 && Math.min(x.cL, x.cC) < lj.tiraFita); if (f.length) av.push(`A máquina da loja não passa fita em tira com menos de ${lj.tiraFita} mm, e o móvel usa: ${nms(f)}. ${cv && f.some(x => /^cav/.test(x.cod || '')) ? 'Escolha outro puxador em Puxador, ou combine' : 'Combine'} essas peças com outra loja antes de pedir.`); } }
  const vistos = new Set(), alertas = al.filter(x => { x.txt = x.txt.replace(/(\d)\.(\d)/g, '$1,$2'); if (vistos.has(x.txt)) return false; vistos.add(x.txt); return true; });
  av.forEach((x, i) => av[i] = x.replace(/(\d)\.(\d)/g, '$1,$2'));
  const avisos = av.filter((x, i) => av.indexOf(x) === i);
  return { p, eFr, led: ledR, vidros, cava: cv, W, D, H, forro, nichos, WiF, HiF, bau: bauR, pas, pasE, hPasB, hPasC, tampP, Wi, Hi, Din, Dcx, t, tf, tfN, emb, portasExt, hRod, rp, bs, recorte: rp ? recorte : null, lb, td, tt, paredeFix, mesaFix, tE, sob, andares, prats, colunas, nCol, divCol, cadDiv, cadFundo, cadPint, nGavInt, gis, pratsDiv, usin, portas, pints, suportes, cabs, nPor, eP, ePN: perfP ? 18 : o.t, pecas: lista, gav, gavs, ferragens: F, fita, fitaC, fix, cad, nTp, tGrid, kg: r1(kg), total, alertas, avisos, chapas, idDe, nGav, nDiv, forno };
}

function nomeAndar(a, g) { const nc = g ? g.nc : a.n, nl = g ? g.nl : (a.lin || 1); if (a.tipo === 'gavetas' && a.unica && !a.interno) return `porta-temperos (frente única com ${nl} cesto${nl > 1 ? 's' : ''})`; return a.tipo === 'gavetas' ? (nc * nl === 1 ? '1 gaveta' : nc > 1 && nl > 1 ? `${nc * nl} gavetas (${nc} lado a lado × ${nl} empilhadas)` : nl > 1 ? `${nl} gavetas empilhadas` : nc ? `${nc} gavetas lado a lado` : 'gavetas') : a.tipo === 'forno' ? 'nicho do forno' : (a.tipo === 'portas' ? ((a._np || a.np || 0) === 1 ? '1 porta' : (a._np || a.np) ? (a._np || a.np) + ' portas' : 'portas') : 'vão aberto') + (a.tipo === 'vao' && a.nv > 1 && !a.pint && !a.cab ? ` dividido em ${a.nv} nichos` : '') + (a.pint ? `, ${a.pint} prateleira${a.pint > 1 ? 's' : ''} dentro` : '') + (a.cab ? ', cabideiro' : ''); }

// Plano de corte simples: faixas no sentido do comprimento da chapa (padrão 2750 × 1850), serra 4 mm.
// O tamanho da chapa é do projeto (p.chapa = {L, C} em mm), porque cada loja vende um: 2750 × 1830 ou 2750 × 1850 são os mais comuns.
// Com veio (MDF amadeirado), a peça não gira: o lado maior fica no sentido do veio da chapa (2750).
const CHAPA = { L: 2750, C: 1850, k: 4 };
const CHAPAS = [[2750, 1850], [2750, 1830], [2750, 1840], [2440, 1220]];
// p.corte (19j, Ficha da loja): o que a loja das chapas entrega. serra = mm que ela come; meia = 'branco' (padrão), 'todas' ou 'nao'; tiraCorte e tiraFita = tira mais estreita; esps = espessuras que tem
const chapaDe = p => { const c = p && p.chapa, l = (p && p.corte) || {}, k = +l.serra >= 2 && +l.serra <= 8 ? +l.serra : CHAPA.k; return Object.assign(c && c.L >= 1000 && c.C >= 600 ? { L: Math.max(c.L, c.C), C: Math.min(c.L, c.C), k } : { L: CHAPA.L, C: CHAPA.C, k }, l.meia ? { meia: l.meia } : {}); };
const meiaDe = (CH, tipo) => !CH || !CH.meia || CH.meia === 'branco' ? tipo === 'Branco' : CH.meia === 'todas';
// puxador cava: a tira nunca é mais estreita do que a máquina da loja consegue fitar
function ajustaTira(o, min) { if (o.puxador && min) { const q = +o.puxador.tira || CAVA_TIRA; if (q < min) o.puxador.tira = [40, 60, 80].find(v => v >= min) || 80; } }
const mmChapa = ch => `${ch.L} × ${ch.C} mm`;
// o que dá para fazer com um pedaço que sobra (medidas em mm)
function usoSobra(w, h) {
  const g = Math.max(w, h), m = Math.min(w, h);
  if (g >= 600 && m >= 300) return 'prateleira extra, nicho de parede, gaveta a mais ou tampo de banqueta';
  if (g >= 300 && m >= 300) return 'nicho pequeno, caixa organizadora ou prateleira de canto';
  if (g >= 600 && m >= 100) return 'prateleira de temperos, rodapé, travessa de reforço ou suporte de parede';
  if (g >= 200 && m >= 60) return 'gabaritos de montagem, calços e tacos de apoio';
  return 'calços';
}
// espaço livre atrás do forno: escolhido à parte (a.folgaT) ou igual ao dos lados e de cima
const folgaTras = a => a.folgaT != null ? a.folgaT : a.folga;
// profundidade do móvel que o forno pede (por fora): forno + espaço atrás + fundo + sobra do tamponamento na frente
const profForno = (p, a) => a.fP + folgaTras(a) + p.opt.fundo.esp + (p.opt.tamp && p.opt.tamp.usa ? p.opt.tamp.sobra : 0);
const veioDe = o => o.veio != null ? !!o.veio : o.cor === 'Amadeirado';
// ---------- marcas e cores do MDF (Klaus 17/12) ----------
// As 4 maiores fábricas de MDF do Brasil (capacidade 2023). A lista de cores é curta e serve de atalho:
// o nome exato vem do mostruário da loja (campo livre). Tipo: Branco, Preto, Cinza, Cor lisa, Amadeirado.
const MARCAS = {
  Duratex: [['Branco Diamante', 'Branco'], ['Cinza Sagrado', 'Cinza'], ['Prata', 'Cinza'], ['Steel', 'Cinza'], ['Preto', 'Preto'], ['Noturno', 'Preto'], ['Titânio', 'Cinza'], ['Azul Secreto', 'Cor lisa'], ['Verde Real', 'Cor lisa'], ['Mint', 'Cor lisa'], ['Rosa Infinito', 'Cor lisa'],
    ['Freijó Puro', 'Amadeirado'], ['Carvalho Batur', 'Amadeirado'], ['Carvalho Eterno', 'Amadeirado'], ['Jequitibá Rosa', 'Amadeirado'], ['Cumaru Raiz', 'Amadeirado'], ['Nogueira Caiena', 'Amadeirado'], ['Rovere Sereno', 'Amadeirado'], ['Noce Califórnia', 'Amadeirado']],
  Arauco: [], Berneck: [], Guararapes: [], Outra: []
};
const TIPOS_COR = ['Branco', 'Preto', 'Cinza', 'Fendi', 'Cor lisa', 'Amadeirado'];
const corTxt = c => (c.nome ? c.nome : c.tipo) + (c.marca && c.marca !== 'Outra' ? ' (' + c.marca + ')' : '');
// cores do móvel por parte (Klaus 17/12 e 18/12): caixa (por fora), dentro, portas e frentes de gaveta.
// o.cor/corMarca/corNome = caixa; o.corIn = dentro (prateleiras, divisórias, fundo, gavetas por dentro, gabaritos);
// o.cor2 = portas (e frentes de gaveta, se o.corGav não mandar outra); o.corGav.modo = 'porta' | 'caixa' | 'outra'.
const corDe = d => { const c = { tipo: d.cor || 'Branco', marca: d.marca || '', nome: d.nome || '' }; c.txt = corTxt(c); return c; };
function coresDe(o) {
  const cx = { tipo: o.cor, marca: o.corMarca || '', nome: o.corNome || '' }; cx.txt = corTxt(cx);
  const d = o.cor2 && o.cor2.usa ? o.cor2 : null, fr = d ? corDe(d) : cx;
  const gm = (o.corGav && o.corGav.modo) || 'porta', gv = gm === 'caixa' ? cx : gm === 'outra' ? corDe(o.corGav) : fr;
  const dn = o.corIn && o.corIn.usa ? corDe(o.corIn) : cx;
  const lista = []; [cx, dn, fr, gv].forEach(c => { if (!lista.some(x => x.txt === c.txt)) lista.push(c); });
  return { caixa: cx, frente: fr, gaveta: gv, dentro: dn, lista, duas: lista.length > 1, tamp: !!(d && d.tamp), rod: !!(d && d.rod) };
}
// resumo das cores por parte: "Caixa: X · Dentro: Y · Portas: Z · Gavetas: W" (só as partes que mudam)
function corResumo(o, frase) { const C = MOVEL.coresDe(o); if (!C.duas) return C.caixa.txt;
  const ps = [['caixa', 'caixa', 'por fora'], ['dentro', 'por dentro', 'por dentro'], ['frente', 'portas', 'nas portas'], ['gaveta', 'frentes de gaveta', 'nas frentes de gaveta']].filter(([k], i) => i === 0 || C[k].txt !== C.caixa.txt || (k === 'gaveta' && C.gaveta.txt !== C.frente.txt));
  return frase ? ps.map(([k, , f]) => `${C[k].txt} ${f}`).join(', ') : ps.map(([k, l]) => `${l[0].toUpperCase() + l.slice(1)}: ${C[k].txt}`).join(' · '); }
// em que parte (cor) sai cada peça
const COD_DENTRO = /^(div|dcol|prat|pint|fundo|glat|gfr|gfun|gfi|gil|git|gef|get|gpr|gtf|gtt|gab|gabp|gabt|rodapeT|bsTr|foLat|foHor|foFun)$/;
function corK(o, x, C) { C = C || coresDe(o); const k = x.cod || '';
  if (k === 'porta' || k === 'cavC' || k === 'cavF') return 'frente'; if (k === 'frente' || k === 'cavG' || k === 'cavT' || k === 'cavH' || k === 'cavV') return 'gaveta';
  if (k === 'tamp') return C.tamp ? 'frente' : 'caixa'; if (k === 'rodape' || /^bs(F|T|LE|LD)$/.test(k)) return C.rod ? 'frente' : 'caixa';
  if (k === 'rodapeT') return o.costas ? 'caixa' : 'dentro';   // com as costas à vista, ela aparece embaixo, atrás
  if (k === 'fundo' && o.forro && o.forro.usa) return 'caixa';   // com forro, o fundo da caixa é da cor de fora e o de dentro é o foFun
  return COD_DENTRO.test(k) ? 'dentro' : 'caixa'; }
const veioCor = (o, tipo) => o.veio != null ? !!o.veio : tipo === 'Amadeirado';
function pintar(lista, o) { const C = coresDe(o); lista.forEach(x => { x.corK = corK(o, x, C); const c = C[x.corK]; x.corTxt = c.txt; x.corTipo = c.tipo; x.veioCor = veioCor(o, c.tipo) && !/^gab/.test(x.cod || ''); }); return C; }
// plano de corte por cor: cada cor é uma chapa diferente (partes com a mesma cor dividem a chapa)
function planoCor(lista, o, CH) {
  const C = pintar(lista, o);
  if (!C.duas) return planoCorte(lista, veioCor(o, C.caixa.tipo), CH, meiaDe(CH, C.caixa.tipo));
  const out = []; let algum = false;
  C.lista.forEach(c => { const ls = lista.filter(x => x.corTxt === c.txt); if (!ls.length) return; const v = veioCor(o, c.tipo); algum = algum || v;
    planoCorte(ls, v, CH, meiaDe(CH, c.tipo)).forEach(e => { e.cor = c.txt; e.corK = ls[0].corK; e.veio = v; out.push(e); }); });
  out.veio = algum; out.ch = CH || CHAPA; out.duas = true; return out;
}
// fita por cor (só quando o móvel tem mais de uma cor)
function fitaCor(lista, o) {
  const C = coresDe(o); if (!C.duas) return null; const f = {};
  lista.forEach(x => { if (!x.fitaMm) return; const c = x.fitaCor || x.corTxt || C[x.corK || 'caixa'].txt, k = x.esp >= 25 ? 35 : o.fitaLarg; f[c] = f[c] || {}; f[c][k] = f[c][k] || {}; f[c][k][x.esp] = (f[c][k][x.esp] || 0) + x.fitaMm; });
  return f;
}
function planoCorte(lista, veio, CH, meiaOk) {
  CH = CH || CHAPA; const out = [];
  const porEsp = {};
  lista.forEach(x => { x.veio = !!veio && !/^gab/.test(x.cod || ''); for (let i = 0; i < x.qtd; i++) (porEsp[x.esp] = porEsp[x.esp] || []).push({ id: x.id, nome: x.nome, a: x.cL, b: x.cC, veio: x.veio }); });
  Object.keys(porEsp).sort((a, b) => b - a).forEach(e => {
    const ps = porEsp[e].sort((p, q) => q.a - p.a || q.b - p.b), contas = chs => chs.reduce((s, c) => s + (meiaOk !== false && c.usado <= CH.L / 2 ? 0.5 : 1), 0);
    // lim: quanto a peça pode ser mais curta que a faixa. O normal é 300; só quando outro limite gasta menos chapa ele entra no lugar (Klaus 26/12: na estante, 18 tiras pequenas abriam uma chapa nova)
    const cortar = lim => {
    const faixas = [];
    ps.forEach(p => {
      // a faixa corta no sentido de 2750; cada peça entra atravessada (lado "x") e ocupa "y" no sentido de 1850
      let best = null;
      const giros = p.veio ? [[p.a, p.b]] : [[p.a, p.b], [p.b, p.a]];
      faixas.forEach(f => giros.forEach(([x, y]) => {
        if (x <= f.w && f.w - x < lim && f.usado + y + CH.k <= CH.C && (!best || f.w - x < best.s)) best = { f, x, y, s: f.w - x };
      }));
      if (!best) { const f = { w: p.a, usado: 0, ps: [] }; faixas.push(f); best = { f, x: p.a, y: p.b }; }
      p.w = best.x; p.h = best.y; p.py = best.f.usado; p.girou = best.x !== p.a || (p.a !== p.b && best.y === p.a && best.x === p.b);
      best.f.ps.push(p); best.f.usado += best.y + CH.k;
    });
    const chs = [];
    faixas.sort((a, b) => b.w - a.w).forEach(f => {
      let c = chs.find(c => c.usado + f.w + CH.k <= CH.L);
      if (!c) { c = { usado: 0, faixas: [] }; chs.push(c); }
      f.x = c.usado; c.faixas.push(f); c.usado += f.w + CH.k;
    });
    return chs; };
    const chs = cortar([300, 450, 600, 1000].map(l => [l, contas(cortar(l))]).reduce((m, q) => q[1] < m[1] ? q : m)[0]);
    chs.forEach(c => {
      c.meia = meiaOk !== false && c.usado <= CH.L / 2;
      // sobras: o que fica livre em cada faixa (acima das peças) e no fim da chapa
      const Lc = c.meia ? CH.L / 2 : CH.L, sb = [];
      c.faixas.forEach(f => { const h = CH.C - f.usado; if (h >= 60 && f.w >= 60) sb.push({ x: f.x, y: f.usado, w: f.w, h }); });
      if (Lc - c.usado >= 60) sb.push({ x: c.usado, y: 0, w: Lc - c.usado, h: CH.C });
      c.sobras = sb.map(q => Object.assign(q, { uso: usoSobra(q.w, q.h) })).sort((a, b) => b.w * b.h - a.w * a.h);
      c.pecas = []; c.faixas.forEach(f => f.ps.forEach(p => c.pecas.push({ id: p.id, nome: p.nome, x: f.x, y: p.py, w: p.w, h: p.h, veio: p.veio })));
      const area = c.pecas.reduce((s, p) => s + p.w * p.h, 0);
      c.aprov = Math.round(100 * area / (CH.L * CH.C / (c.meia ? 2 : 1)));
    });
    out.push({ esp: +e, chapas: chs });
  });
  out.veio = !!veio; out.ch = CH;
  return out;
}
// rolos de fita: os mais comuns são de 20 m e 50 m. Escolhe a combinação que sobra menos.
function rolosFita(mm) {
  const m = mm / 1000; let best = null;
  for (let a = 0; a <= Math.ceil(m / 50); a++) { const b = Math.max(0, Math.ceil((m - 50 * a - 1e-9) / 20)); const t = 50 * a + 20 * b; if (!best || t < best.t || (t === best.t && a + b < best.a + best.b)) best = { a, b, t }; }
  const pt = [];
  if (best.a) pt.push(best.a + (best.a > 1 ? ' rolos' : ' rolo') + ' de 50 m');
  if (best.b) pt.push(best.b + (best.b > 1 ? ' rolos' : ' rolo') + ' de 20 m');
  return { r50: best.a, r20: best.b, total: best.t, txt: pt.join(' + ') || '-' };
}

// diferenças entre dois cálculos (para o quadro "O que mudou")
function diferencas(a, b) {
  const d = [];
  if (!a || !b) return d;
  const fmt = x => `${x.L} × ${x.C} × ${x.esp} mm (${x.qtd})`;
  const fmt2 = x => fmt(x).replace(/(\d)\.(\d)/g, '$1,$2');
  const grupos = l => { const g = {}; l.forEach(x => (g[x.nome] = g[x.nome] || []).push(x)); return g; };
  const ga = grupos(a.pecas), gb = grupos(b.pecas);
  const nomes = [...new Set([...b.pecas.map(x => x.nome), ...a.pecas.map(x => x.nome)])];
  nomes.forEach(n => {
    let la = (ga[n] || []).slice(), lb = (gb[n] || []).slice();
    // tira as que não mudaram
    lb = lb.filter(x => { const i = la.findIndex(y => fmt(y) === fmt(x)); if (i >= 0) { la.splice(i, 1); return false; } return true; });
    // mesmas medidas, quantidade diferente
    lb = lb.filter(x => { const i = la.findIndex(y => y.L === x.L && y.C === x.C && y.esp === x.esp); if (i >= 0) { d.push(`${n}: ${fmt2(la[i])} → ${fmt2(x)}`); la.splice(i, 1); return false; } return true; });
    lb.forEach((x, i) => { if (la[i]) d.push(`${n}: ${fmt2(la[i])} → ${fmt2(x)}`); else d.push(`Nova peça: ${n} ${fmt2(x)}`); });
    la.slice(lb.length).forEach(x => d.push(`Saiu: ${n} ${fmt2(x)}`));
  });
  const fa = {}; a.ferragens.forEach(x => fa[x.item] = x);
  b.ferragens.forEach(x => { const y = fa[x.item]; if (y && (y.qtd !== x.qtd || y.esp !== x.esp)) d.push(`${x.item}: ${y.qtd} → ${x.qtd}${y.esp !== x.esp ? ' (' + x.esp + ')' : ''}`); });
  const fb = {}; b.ferragens.forEach(x => fb[x.item] = x);
  b.ferragens.forEach(x => { if (!fa[x.item]) d.push(`Nova ferragem: ${x.item}, ${x.qtd}${x.un ? ' ' + x.un : ''}${x.esp ? ' (' + x.esp + ')' : ''}`); });
  a.ferragens.forEach(x => { if (!fb[x.item]) d.push(`Saiu a ferragem: ${x.item}`); });
  return d;
}

// ---------- projeto com vários módulos (ex.: guarda-roupa: parte de baixo e de cima, 2 ou 3 iguais) ----------
const CAMPOS_MOD = ['L', 'A', 'P', 'opt', 'andares', 'colL'];
const ehMulti = p => !!(p.modulos && (p.modulos.length > 1 || (p.modulos[0] && (p.modulos[0].qtd || 1) > 1)));
function modulosDe(p) {
  if (!ehMulti(p)) return null;
  const mi = p.mi || 0;
  return p.modulos.map((m, k) => { const x = k === mi ? Object.assign({}, m, { L: p.L, A: p.A, P: p.P, opt: p.opt, andares: p.andares, colL: p.colL }) : m; return x; });
}
// módulos empilhados até o teto: um módulo (o maleiro) fica com a altura que sobra
// largura da parede: divide em módulos iguais lado a lado (todos os módulos da pilha ficam com a mesma largura)
function divParede(Lw, folga, n) {
  const livre = Lw - (folga || 0);
  if (!n) n = Math.max(1, Math.ceil(livre / 1000));   // auto: módulos de até 1 m (porta de até 50 cm)
  return { n, L: Math.floor(livre / n), livre };
}
// guarda-roupa em torres: cada par de portas (1-2, 3-4, 5-6) é uma torre com os seus módulos empilhados (m.torre, m.nivel)
const emTorres = p => !!(p.modulos && p.modulos.some(m => m.torre !== undefined));
const nTorres = p => emTorres(p) ? Math.max(...p.modulos.map(m => m.torre || 0)) + 1 : 1;
const nomeTorre = j => `Portas ${2 * j + 1}-${2 * j + 2}`;
function abrirMod(p, k) { const m = p.modulos[k]; p.mi = k; ['L', 'A', 'P', 'opt', 'andares', 'colL'].forEach(c => { if (m[c] === undefined) delete p[c]; else p[c] = JSON.parse(JSON.stringify(m[c])); }); }
function guardarAberto(p) { const m = p.modulos[p.mi || 0]; ['L', 'A', 'P', 'opt', 'andares', 'colL'].forEach(c => { if (p[c] === undefined) delete m[c]; else m[c] = JSON.parse(JSON.stringify(p[c])); }); }
function torresAjustar(p, n) {
  guardarAberto(p);
  const T = nTorres(p), aberto = p.modulos[p.mi || 0];
  if (n > T) for (let j = T; j < n; j++) p.modulos.filter(m => m.torre === T - 1).forEach(m => p.modulos.push(Object.assign(JSON.parse(JSON.stringify(m)), { torre: j })));
  if (n < T) p.modulos = p.modulos.filter(m => m.torre < n);
  p.modulos.sort((a, b) => a.torre - b.torre || a.nivel - b.nivel);
  const k = p.modulos.indexOf(aberto); abrirMod(p, k < 0 ? 0 : k);
}
function sincTorres(p) {
  const mi = p.mi || 0, ab = p.modulos[mi];
  p.modulos.forEach((m, j) => { if (j !== mi && m.nivel === ab.nivel) { m.A = p.A; m.P = p.P; } });
    // harmonia: as opções do móvel aberto valem para todos (cor, espessura, fita, frentes, puxador, fundo...).
  // A base (rodapé, rodízio, rodapé da casa) só existe no andar de baixo; os de cima apoiam no módulo de baixo.
  const LOCAL = ['rodape', 'rodizio', 'rodCasa', 'baseSolta', 'semPorta', 'tamp'];
  const base0 = ab.nivel === 0 ? p.opt : (p.modulos.find(m => m.nivel === 0) || {}).opt;
  p.modulos.forEach((m, j) => {
    const o = j === mi ? p.opt : m.opt; if (!o) return;
    if (j !== mi) Object.keys(p.opt).forEach(k => { if (!LOCAL.includes(k)) o[k] = JSON.parse(JSON.stringify(p.opt[k])); });
    if (m.nivel > 0) { o.rodizio = Object.assign({}, o.rodizio, { usa: false }); o.rodape = Object.assign({}, o.rodape || { h: 100, recuo: 30 }, { usa: false }); o.baseSolta = Object.assign({}, o.baseSolta || { h: 100, recuo: 30 }, { usa: false }); o.rodCasa = { h: 0, e: 0 }; }
    else if (base0 && o !== base0) ['rodape', 'rodizio', 'rodCasa', 'baseSolta'].forEach(k => { if (base0[k]) o[k] = JSON.parse(JSON.stringify(base0[k])); });
  });
}
function ajustarParede(p) {
  if (!p.parede || !p.parede.L || !ehMulti(p)) return null;
  if (emTorres(p)) {
    const pw = p.parede, d = pw.larg ? { n: Math.max(1, Math.floor((pw.L - (pw.folga || 0)) / pw.larg)), L: pw.larg } : divParede(pw.L, pw.folga, pw.n);
    if (pw.larg && pw.n) d.n = Math.min(pw.n, d.n);
    if (d.n !== nTorres(p)) torresAjustar(p, d.n);
    const mi = p.mi || 0, ab = p.modulos[mi];
    p.modulos.forEach((m, j) => { m.qtd = 1; if (j === mi) p.L = d.L; else { m.L = d.L; if (m.nivel === ab.nivel) { m.A = p.A; m.P = p.P; } } });
    sincTorres(p);
    return d;
  }
  const pw = p.parede, d = pw.larg ? { n: Math.max(1, Math.floor((pw.L - (pw.folga || 0)) / pw.larg)), L: pw.larg } : divParede(pw.L, pw.folga, pw.n);
  if (pw.larg && pw.n) d.n = Math.min(pw.n, d.n);
  const mi = p.mi || 0;
  p.modulos.forEach((m, j) => { m.qtd = d.n; if (j === mi) p.L = d.L; else m.L = d.L; });
  return d;
}
// ---------- estante da sala (Klaus 24/12) ----------
// 3 módulos lado a lado (1 café, 2 TV, 3 cristaleira), cada um em caixas empilhadas que passam na porta e ficam em pé sem raspar no teto. p.estante guarda o que o cliente pede:
// o espaço (larg × alt × prof), a altura do buffet, o vão da TV e o nicho do café. O app faz o resto: a sobra da largura vai para os lados e a da altura, para o nicho de cima e as portas do café.
// buffet: do chão até em cima do balcão. Em cima da caixa de baixo assenta a base da caixa de cima, então a de baixo tem uma chapa a menos.
// folga de segurança (Klaus 25/12): 2 cm de cada lado e 2 cm no teto, para quem digita a medida exata. Quem já descontou escolhe "sem folga" e o app não desconta nada
const FOLGA = { lados: 40, teto: 20 };
const EST = { larg: 3300, alt: 2520, prof: 450, folgaL: 40, folgaT: 20, buffet: 840, nicho: 500, tvL: 1550, tvA: 900, equip: 180, vidro: 'cima', par: 'ambos', inv: false };
const EST_LIM = { tvL: [1550, 1773], tvA: [900, 1200], buffet: [700, 1000], lado: 400, ladoMax: 1200, topo: 250, porta: 300, vidro: 2200 };   // 1773: com mais que isso, cada uma das 3 portas passa de 60 cm
const EST_LOCAL = ['rodape', 'rodizio', 'rodCasa', 'baseSolta', 'semPorta', 'tamp', 'fundo', 'parede', 'encParede', 'led', '_viz', '_acima', '_abaixo', 'mesa', 'baixoEm', 'reais'];
const EST_NOMES = { cafe: 'Módulo 1, café', tv: 'Módulo 2, TV', cris: 'Módulo 3, cristaleira' };
function estanteConta(p) {   // as medidas de cada caixa, sem mexer no projeto. Conta com a chapa de 18 certa: se a chapa medida tiver 17,6, o tamanho de fora fica igual e o vão muda menos de 2 mm
  const e = Object.assign({}, EST, p.estante), o = p.opt, t = o.t, fr = o.frentes === 'embutidas' ? 0 : o.puxador.tipo === 'perfil' ? 18 : o.t;
  const Lt = e.larg - e.folgaL, tv = Math.ceil(e.tvL + 2 * t - 0.01), lado = Math.floor((Lt - tv) / 2), y = r1(e.buffet - t), topo = r1(e.alt - e.folgaT - y), meio = r1(e.tvA + 2 * t), ordem = e.inv ? ['cris', 'tv', 'cafe'] : ['cafe', 'tv', 'cris'];
  const x = {}; let ac = r1((e.larg - tv - 2 * lado) / 2); ordem.forEach(g => { x[g] = ac; ac += g === 'tv' ? tv : lado; });
  return { e, t, P: r1(e.prof - fr), tv, lado, y, topo, meio, nichoA: r1(topo - meio), ordem, x, L: g => g === 'tv' ? tv : lado };
}
const EST_FIOS = 15, EST_GAVS = [0, 3, 4];
// parte de baixo do café e da cristaleira (Klaus 24/12): prateleira ou gavetas atrás das portas, na caixa própria (gaveteiro interno), afastada das dobradiças
const estanteBaixo = (p, g) => { const j = p.modulos.findIndex(m => m.grupo === g && m.parte === 'baixo'); return (j === (p.mi || 0) ? p : p.modulos[j]).andares.find(a => a.tipo === 'portas'); };
function estanteGavetas(p, g, n) { const a = estanteBaixo(p, g); if (!a) return; if (n) { a.gi = n; a.pint = 0; delete a.gh; } else { delete a.gi; delete a.gh; a.pint = 1; } ajustarPilha(p); }
// fundo das caixas de baixo (Klaus 26/12): por dentro, na chapa da caixa, para parafusar ou pôr cantoneira, igual ao das de cima; 9 mm por dentro, só com cantoneira; ou o de antes, 6 mm por trás
const EST_FUNDO = { grosso: { tipo: 'embutido', esp: 18, auto: true }, fino: { tipo: 'embutido', esp: 9 }, fora: { tipo: 'sobreposto', esp: 6 } };   // auto: segue a chapa da caixa
const estanteFundoDe = p => { const m = p.modulos[p.mi || 0].parte === 'baixo' ? p : p.modulos.find(x => x.parte === 'baixo'), f = m.opt.fundo; return f.tipo !== 'embutido' ? 'fora' : f.esp >= 15 ? 'grosso' : 'fino'; };
function estanteFundo(p, v) { p.modulos.forEach((m, j) => { if (m.parte === 'baixo') (j === (p.mi || 0) ? p : m).opt.fundo = Object.assign({}, EST_FUNDO[v]); }); ajustarPilha(p); }
function ajustarEstante(p) {
  const c = estanteConta(p), e = p.estante = c.e, mi = p.mi || 0, cx = j => j === mi ? p : p.modulos[j], cp = v => JSON.parse(JSON.stringify(v)), t = c.t, ab = p.modulos[mi];
  const bx = ab.parte === 'baixo' ? mi : p.modulos.findIndex(m => m.parte === 'baixo'), oB = cx(bx).opt, led = Object.assign({ usa: true }, LED, e.led); e.led = led;
  if (/^(passante|cava)$/.test(p.opt.puxador.tipo)) p.opt.puxador = Object.assign({}, p.opt.puxador, { tipo: 'nenhum' });
  p.modulos.forEach((m, j) => {
    const q = cx(j), o = q.opt, g = m.grupo, k = c.ordem.indexOf(g), baixo = m.parte === 'baixo';
    if (j !== mi) Object.keys(p.opt).forEach(a => { if (!EST_LOCAL.includes(a)) o[a] = cp(p.opt[a]); });   // cor, chapa, fita, puxador e frentes: os mesmos em tudo
    if (p.opt.reais) o.reais = cp(p.opt.reais); else delete o.reais;
    q.L = c.L(g); q.P = c.P; q.A = baixo ? c.y : g === 'tv' ? (m.parte === 'meio' ? c.meio : c.nichoA) : c.topo;
    m.x = c.x[g]; m.y = baixo ? 0 : m.parte === 'cima' && g === 'tv' ? r1(c.y + c.meio) : c.y; m.qtd = 1;
    // base: só nas caixas de baixo, a mesma nas 3. As de cima são presas na parede pelo fundo grosso
    o.tamp = Object.assign({}, o.tamp, { usa: false }); o.costas = false; o.portaCheia = true;
    if (baixo) { if (j !== bx) { ['rodape', 'rodizio', 'rodCasa', 'baseSolta', 'fundo'].forEach(a => { if (oB[a]) o[a] = cp(oB[a]); }); } if (o.fundo.auto) o.fundo.esp = o.t >= 18 ? 18 : 15; o.parede = false; o._acima = true; delete o._abaixo; o._viz = ['dir', 'ambos', 'esq'][k]; }
    else { o.rodizio = Object.assign({}, o.rodizio, { usa: false }); ['rodape', 'baseSolta'].forEach(a => o[a] = Object.assign({ h: 100, recuo: 30 }, o[a], { usa: false })); o.rodCasa = { h: 0, e: 0 }; o.parede = true; o.fundo = { tipo: 'embutido', esp: o.t >= 18 ? 18 : 15 }; o._abaixo = true; if (g === 'tv' && m.parte === 'meio') o._acima = true; else delete o._acima; delete o._viz; }
    const par = k === 0 && /esq|ambos/.test(e.par) ? 'esq' : k === 2 && /dir|ambos/.test(e.par) ? 'dir' : ''; if (par) o.encParede = par; else delete o.encParede;
    // o que o cliente pede no painel manda na altura dos nichos
    const vao = q.andares.filter(a => a.tipo === 'vao'), pt = q.andares.filter(a => a.tipo === 'portas');
    if (g === 'cafe' && !baixo && vao[0] && pt.length) vao[0].h = e.nicho;
    if (g === 'tv' && baixo) { vao.forEach(a => a.h = e.equip); if (q.colL && q.colL.length === 3) { const w = r1(Math.floor((c.tv - 2 * t - 2 * t - t / 2) / 3 * 10) / 10); q.colL = [w, 0, w]; } }
    if (!baixo && g !== 'tv') { const hp = c.topo - 3 * t - (g === 'cafe' ? e.nicho : -t); pt.forEach(a => { if (a.pint) a.pint = Math.min(a.pint, Math.max(0, Math.floor(hp / 200) - 1)); }); }   // porta baixa: menos prateleiras, para não ficar um vão que não serve para nada
    const vid = g === 'cris' && (!baixo || e.vidro === 'tudo'); pt.forEach(a => { if (vid) { a.vidro = true; a.pfix = true; } else { if (a.vidro) a.pfix = false; delete a.vidro; } });
    const onde = g === 'cafe' ? (baixo ? null : { nicho: true }) : g === 'tv' ? { tampo: true } : vid && !pt.some(a => a.gi) ? { tampo: true, pint: true, lat: e.inv ? 'esq' : 'dir' } : null;
    if (baixo && g !== 'tv') pt.forEach(a => { if (a.gi && led.usa) a.fios = EST_FIOS; else delete a.fios; });   // caixote das gavetas: não encosta no fundo, para os fios do LED passarem
    if (led.usa && onde) o.led = Object.assign({}, led, { onde }); else delete o.led;
  });
  { const m = p.modulos[mi]; ['L', 'A', 'P', 'opt', 'andares', 'colL'].forEach(a => { if (p[a] === undefined) delete m[a]; else m[a] = cp(p[a]); }); }   // a parte aberta guardada igual à da tela
  return c;
}
// o que não cabe no espaço vira alerta com conserto (patch = o que muda em p.estante)
function estanteAlertas(p) {
  const c = estanteConta(p), e = c.e, L = EST_LIM, al = [], cm = v => String(r1(v / 10)).replace('.', ','), add = (txt, fix, patch) => al.push({ tipo: 'erro', id: 'estante', txt, fix, patch }), t = c.t;
  const hr = (o => o.rodizio.usa ? o.rodizio.h : o.rodape && o.rodape.usa ? o.rodape.h : o.baseSolta && o.baseSolta.usa ? o.baseSolta.h : 0)((p.modulos[p.mi || 0].parte === 'baixo' ? p : p.modulos.find(m => m.parte === 'baixo')).opt);
  if (e.tvL < L.tvL[0] || e.tvL > L.tvL[1]) { const v = Math.max(L.tvL[0], Math.min(L.tvL[1], e.tvL)); add(`O vão da TV precisa ter entre ${cm(L.tvL[0])} e ${cm(L.tvL[1])} cm de largura. Com mais que isso, cada uma das 3 portas de baixo passa de 60 cm e empena.`, `Usar vão de ${cm(v)} cm`, { tvL: v }); }
  else if (c.lado < L.lado) { const v = Math.floor(e.larg - e.folgaL - 2 * L.lado - 2 * t), w = Math.ceil((L.tvL[0] + 2 * t + 2 * L.lado + e.folgaL) / 10) * 10;
    if (v >= L.tvL[0]) add(`Sobram só ${cm(c.lado)} cm para o café e para a cristaleira. O mínimo é ${cm(L.lado)} cm para cada um.`, `Diminuir o vão da TV para ${cm(v)} cm`, { tvL: v });
    else add(`Neste espaço de ${cm(e.larg)} cm não cabem os 3 módulos: com o menor vão de TV (${cm(L.tvL[0])} cm), sobram menos de ${cm(L.lado)} cm para cada lado.`, `Usar o menor espaço em que cabe, ${cm(w)} cm`, { larg: w, tvL: L.tvL[0] }); }
  else if (c.lado > L.ladoMax) { const v = Math.ceil(e.larg - e.folgaL - 2 * L.ladoMax - 2 * t), w = Math.floor((L.tvL[1] + 2 * t + 2 * L.ladoMax + e.folgaL) / 10) * 10;
    if (v <= L.tvL[1]) add(`O café e a cristaleira ficaram com ${cm(c.lado)} cm cada. O máximo é ${cm(L.ladoMax)} cm, senão as portas passam de 60 cm e empenam.`, `Aumentar o vão da TV para ${cm(v)} cm`, { tvL: v });
    else add(`Este espaço de ${cm(e.larg)} cm é largo demais para os 3 módulos: as portas dos lados passariam de 60 cm.`, `Fazer a estante com ${cm(w)} cm e deixar o resto livre`, { larg: w, tvL: L.tvL[1] }); }
  const ld = Object.assign({}, LED, e.led);
  if (!e.led || e.led.usa) { if (ld.modo === 'rasgo' && (p.corte || {}).rasgo === 'nao') add('A loja escolhida não faz o rasgo (canal) para embutir o LED.', 'Usar perfil de LED de sobrepor, sem rasgo', { led: Object.assign({ usa: true }, ld, { modo: 'sobrepor' }) });
    else if (ld.modo === 'rasgo' && ld.prof > realEsp(p.opt, t) / 2) add(`O rasgo do LED tem ${r1(ld.prof)} mm de fundura, mais que a metade da chapa de ${r1(realEsp(p.opt, t))} mm: a peça ficaria fraca ali.`, `Usar perfil de LED de até ${Math.floor(realEsp(p.opt, t) / 2)} mm de fundura`, { led: Object.assign({ usa: true }, ld, { prof: Math.floor(realEsp(p.opt, t) / 2) }) }); }
  if (e.tvA < L.tvA[0]) add(`O vão da TV precisa ter pelo menos ${cm(L.tvA[0])} cm de altura.`, `Usar ${cm(L.tvA[0])} cm`, { tvA: L.tvA[0] });
  else if (c.nichoA < L.topo) { const v = Math.floor(e.tvA - (L.topo - c.nichoA)), b = Math.floor(e.buffet - (L.topo - (c.nichoA + e.tvA - L.tvA[0]))), h = Math.ceil((e.alt + L.topo - (c.nichoA + e.tvA - L.tvA[0])) / 10) * 10;
    if (v >= L.tvA[0]) add(`O nicho de cima da TV ficou com ${cm(c.nichoA)} cm por fora. O mínimo é ${cm(L.topo)} cm.`, `Diminuir a altura do vão da TV para ${cm(v)} cm`, { tvA: v });
    else if (b >= L.buffet[0]) add(`Não sobra altura para o nicho de cima da TV (${cm(c.nichoA)} cm; o mínimo é ${cm(L.topo)}).`, `Baixar o buffet para ${cm(b)} cm e deixar o vão da TV com ${cm(L.tvA[0])}`, { buffet: b, tvA: L.tvA[0] });
    else add(`Com ${cm(e.alt)} cm de altura não cabem o buffet, a TV e o nicho de cima.`, `Usar a menor altura em que cabe, ${cm(h)} cm`, { alt: h, tvA: L.tvA[0] }); }
  const pc = c.topo - 3 * t - e.nicho; if (c.topo >= L.topo && pc < L.porta) { const v = Math.floor(c.topo - 3 * t - L.porta); if (v >= 200) add(`As portas de cima do café ficaram com ${cm(Math.max(0, pc))} cm. O mínimo é ${cm(L.porta)} cm.`, `Diminuir o nicho do café para ${cm(v)} cm`, { nicho: v }); else if (!al.length) add('Não sobra altura para o nicho do café e as portas de cima dele.', `Usar um espaço de ${cm(e.alt + 200 - v)} cm de altura`, { alt: Math.ceil((e.alt + 200 - v) / 10) * 10, nicho: 200 }); }
  const pt = c.y - hr - 3 * t - e.equip; if (pt < L.porta - 50) { const v = Math.floor(c.y - hr - 3 * t - L.porta + 50); if (v >= 120) add(`As portas de baixo da TV ficaram com ${cm(Math.max(0, pt))} cm. O mínimo é ${cm(L.porta - 50)} cm.`, `Diminuir o nicho dos aparelhos para ${cm(v)} cm`, { equip: v }); else add('O buffet está baixo demais para o nicho dos aparelhos e as 3 portas.', `Subir o buffet para ${cm(e.buffet + 120 - v)} cm`, { buffet: e.buffet + 120 - v, equip: 120 }); }
  if (c.topo - 3 > L.vidro) { const v = Math.ceil(e.folgaT + c.topo - 3 - L.vidro); add(`A porta de vidro ficaria com ${cm(c.topo - 3)} cm de altura. O máximo é ${cm(L.vidro)} cm.`, `Parar a estante ${cm(v)} cm antes do teto`, { folgaT: v }); }
  return al;
}
function ajustarPilha(p) {
  if (p.estante) return ajustarEstante(p);
  ajustarParede(p);
  if (emTorres(p) && !(p.parede && p.parede.L)) sincTorres(p);
  if (!p.pilha || !p.pilha.pe || !p.modulos || p.modulos.length < 2) return null;
  if (emTorres(p)) {
    const mi = p.mi || 0, A = j => j === mi ? p.A : p.modulos[j].A, k = p.pilha.ajusta || 0;
    let soma = 0; p.modulos.forEach((m, j) => { if (m.torre === p.modulos[mi].torre && m.nivel !== k) soma += A(j); });
    const novo = Math.round(p.pilha.pe - p.pilha.folga - soma);
    p.modulos.forEach((m, j) => { if (m.nivel === k) { if (j === mi) p.A = novo; else m.A = novo; } });
    return novo;
  }
  const mi = p.mi || 0, k = Math.min(p.pilha.ajusta || 0, p.modulos.length - 1), A = j => j === mi ? p.A : p.modulos[j].A;
  let soma = 0; p.modulos.forEach((m, j) => { if (j !== k) soma += A(j); });
  const novo = Math.round(p.pilha.pe - p.pilha.folga - soma);
  if (k === mi) p.A = novo; else p.modulos[k].A = novo;
  return novo;
}
// divide um móvel inteiro em módulos lado a lado (mais fácil de levar, montar e prender)
// se o móvel tem colunas e n = número de colunas, cada coluna vira um módulo; senão, n módulos iguais
function dividir(p, n) {
  if (ehMulti(p) || n < 2) return p;
  const nCol = (p.colL && p.colL.length) || 1, t = p.opt.t, base = { L: p.L, A: p.A, P: p.P, opt: p.opt, andares: p.andares };
  const nomeDe = lst => { const tp = lst[0] ? lst[0].tipo : 'vao'; return { portas: 'Portas', gavetas: 'Gavetas', forno: 'Forno', vao: 'Nicho' }[tp] || 'Módulo'; };
  if (nCol > 1 && nCol === n) {
    const iguais = p.colL.every(w => !w), Ls = iguais ? p.colL.map(() => Math.floor(p.L / n)) : p.colL.map(w => w ? w + 2 * t : 0);
    const fix = Ls.reduce((s, x) => s + x, 0), autos = Ls.filter(x => !x).length; Ls.forEach((x, i) => { if (!x) Ls[i] = Math.floor((p.L - fix) / autos); });
    p.modulos = Ls.map((L, c) => { const and = p.andares.filter(a => (a.col || 0) === c).map(a => Object.assign({}, a, { col: 0 })); return JSON.parse(JSON.stringify(Object.assign({}, base, { L, andares: and, nome: `${c + 1}. ${nomeDe(and)}`, qtd: 1 }))); });
  } else {
    p.modulos = [JSON.parse(JSON.stringify(Object.assign({}, base, { colL: p.colL, nome: 'Módulo', qtd: n })))];
    if (!p.modulos[0].colL) delete p.modulos[0].colL;
    p.parede = { L: p.L, folga: 0, n, larg: 0 };
  }
  p.mi = 0; const m = p.modulos[0]; ['L', 'A', 'P', 'opt', 'andares'].forEach(k => p[k] = JSON.parse(JSON.stringify(m[k]))); if (m.colL) p.colL = JSON.parse(JSON.stringify(m.colL)); else delete p.colL;
  return p;
}
// troca o código das peças em tudo o que o móvel mostra (lista, plano de corte e avisos)
function recodificar(r, ids) {
  const de = {}; r.pecas.forEach((x, i) => { de[x.id] = ids[i]; x.id = ids[i]; }); const tx = t => String(t).replace(/\bP\d{2,3}\b/g, c => de[c] || c);
  (r.chapas || []).forEach(e => e.chapas.forEach(c => new Set(c.pecas.concat(...(c.faixas || []).map(f => f.ps || []))).forEach(q => { q.id = de[q.id] || q.id; })));
  r.avisos = (r.avisos || []).map(tx); (r.alertas || []).forEach(a => { a.txt = tx(a.txt); });
}
// módulo aberto na tela com os mesmos códigos dos PDFs (Klaus 23/12): sozinho ele recomeçava no P01, e a etiqueta dizia P18
function codigosDoProjeto(r, R) {
  const m = R.modDe && R.modDe(r.p.mi || 0); if (!m || m.pecas.length !== r.pecas.length || m.pecas.some((x, i) => x.cod !== r.pecas[i].cod)) return false;
  recodificar(r, m.pecas.map(x => x.id)); return true;
}
function calcProjeto(p) {
  ajustarPilha(p);
  let ms = modulosDe(p);
  if (!ms) return calcular(p);
  const torres = emTorres(p), nT = torres ? nTorres(p) : 0, grupoDe = [];
  if (torres) {   // módulos iguais (mesma medida e conteúdo, mesmo andar) viram um só, com quantidade
    const gs = [];
    ms.forEach((m, j) => { const sig = JSON.stringify([m.nivel, m.L, m.A, m.P, m.opt, m.andares, m.colL || null]); let g = gs.find(x => x.sig === sig); if (!g) gs.push(g = { sig, m, torres: [] }); g.torres.push(m.torre); grupoDe[j] = gs.indexOf(g); });
    gs.sort((a, b) => a.m.nivel - b.m.nivel || a.torres[0] - b.torres[0]); ms.forEach((m, j) => grupoDe[j] = gs.findIndex(g => g.torres.includes(m.torre) && g.m.nivel === m.nivel));
    ms = gs.map(g => Object.assign({}, g.m, { qtd: g.torres.length, nome: `${g.m.nome}, andar ${g.m.nivel + 1} (${g.torres.map(nomeTorre).join(', ')})`, _torres: g.torres }));
  }
  const rs = ms.map((m, k) => {
    const pm = Object.assign({}, p, JSON.parse(JSON.stringify({ L: m.L, A: m.A, P: m.P, opt: m.opt, andares: m.andares, colL: m.colL })));
    if (!m.colL) delete pm.colL; delete pm.modulos;
    if (p.pilha && p.pilha.alta && (torres ? m.nivel < p.pilha.alta : k < p.pilha.alta && ms.length > p.pilha.alta)) pm.opt.semPorta = true; else delete pm.opt.semPorta;
    // puxador passante: módulo com outro encostado em cima (ou embaixo) não passa a porta para esse lado
    const topo = torres ? Math.max(...ms.filter(x => (x._torres || [])[0] === (m._torres || [])[0]).map(x => x.nivel || 0)) : ms.length - 1;
    const empil = torres || !!p.pilha, nv = torres ? (m.nivel || 0) : k;
    if (!p.estante) { delete pm.opt._acima; delete pm.opt._abaixo; }
    if (empil && nv < topo) pm.opt._acima = true;
    if (empil && nv > 0) pm.opt._abaixo = true;
    const r = calcular(pm); r.mod = { k, nome: m.nome || 'Módulo ' + (k + 1), qtd: Math.max(1, m.qtd || 1), nivel: m.nivel, torres: m._torres }; if (p.estante) Object.assign(r.mod, { x: m.x, y: m.y, grupo: m.grupo, parte: m.parte }); return r;
  });
  let num = 0; const pecas = [], F = [], fita = {}, al = [], av = [];
  rs.forEach(r => {
    const q = r.mod.qtd;
    recodificar(r, r.pecas.map(() => 'P' + String(++num).padStart(2, '0')));
    r.pecas.forEach(x => { x.qtdMod = x.qtd; x.qtd *= q; x.fitaMm *= q; x.modulo = r.mod.nome; x._r = r; pecas.push(x); });
    r.ferragens.forEach(f => {
      if (f.led) return;   // o LED do móvel inteiro usa uma fonte só: entra somado, abaixo
      const porMedida = /^\d/.test(f.esp || '');   // corrediça de 450 e de 550 ficam separadas
      const ig = F.find(g => g.item === f.item && (!porMedida || g.esp === f.esp));
      if (ig) { ig.qtd += f.qtd * q; if (f.esp && !ig.esp.includes(f.esp)) ig.esp = ig.esp ? ig.esp + ' / ' + f.esp : f.esp; }
      else F.push(Object.assign({}, f, { qtd: f.qtd * q }));
    });
    Object.keys(r.fita).forEach(l => Object.keys(r.fita[l]).forEach(e => { fita[l] = fita[l] || {}; fita[l][e] = (fita[l][e] || 0) + r.fita[l][e] * q; }));
    r.alertas.forEach(a => al.push(Object.assign({}, a, { txt: `${r.mod.nome}: ${a.txt}`, fix: null })));
    r.avisos.forEach(a => { if (!av.includes(a)) av.push(a); });
  });
  const nMods = rs.reduce((s, r) => s + r.mod.qtd, 0);
  const barra = (item, lens) => { const f = F.find(g => g.item.startsWith(item)); if (!f) return; const pedacos = {}; lens.forEach(([l, q]) => pedacos[l] = (pedacos[l] || 0) + q); const tot = Object.keys(pedacos).reduce((s, l) => s + l * pedacos[l], 0); f.qtd = Math.ceil(tot / 2950); f.esp = 'Cortar ' + Object.keys(pedacos).map(l => `${pedacos[l]} pedaço${pedacos[l] > 1 ? 's' : ''} de ${l} mm`).join(' e '); };
  barra('Tubo de cabideiro', rs.flatMap(r => (r.cabs || []).map(c => [c.comp, r.mod.qtd])));
  barra('Perfil puxador', rs.flatMap(r => r.gavs.filter(d => !d.sem).map(d => [d.fw, r.mod.qtd]).concat((r.portas || []).map(d => [d.perfPos === 'lado' ? d.hTot : d.w, r.mod.qtd]))));
  const cola = F.find(f => f.item.startsWith('Cola')); if (cola) cola.qtd = Math.max(1, Math.ceil(nMods / 2));
  if (nMods > 1 && !p.kit) { const cola = F.findIndex(f => f.item.startsWith('Cola')); F.splice(cola < 0 ? F.length : cola, 0, { item: `Parafuso 4,0 × ${p.estante && p.opt.t >= 18 ? 30 : 25} mm cabeça chata`, qtd: compra(6 * (nMods - 1)), un: '', esp: p.lado ? 'Para unir os módulos vizinhos, por dentro' : 'Para unir os módulos vizinhos e o de cima no de baixo, por dentro' }); }
  let ledP = null;
  if (p.estante) {
    const e = p.estante, vg = v => String(r1(v / 10)).replace('.', ','), c = estanteConta(p), comLed = rs.filter(r => r.led), nPt = rs.reduce((s, r) => s + r.portas.length, 0);
    estanteAlertas(p).forEach(a => al.push(a));
    if (comLed.length) { ledP = Object.assign({}, comLed[0].led, { luz: null, runs: comLed.flatMap(r => r.led.runs.map(x => Object.assign({}, x, { modulo: r.mod.nome }))) }); F.push(...ferrLed(ledP)); }
    if (p.opt.puxador.tipo === 'nenhum' && nPt) F.push({ item: 'Fecho toque (a porta abre com um empurrão)', qtd: nPt, un: '', esp: 'Um por porta, para o móvel não ter puxador. Com ele, compre a dobradiça sem amortecedor ou confira na loja se os dois funcionam juntos' });
    av.unshift(`Estante da sala no espaço de ${vg(e.larg)} × ${vg(e.alt)} cm: ${e.folgaL || e.folgaT ? `o móvel fica com ${vg(e.larg - e.folgaL)} × ${vg(e.alt - e.folgaT)} cm, para entrar sem raspar na parede nem no teto` : 'o móvel fica com essa medida exata, sem folga de segurança, porque você escolheu "Já tem folga". A parede e o teto de verdade precisam ser um pouco maiores que isso'}. Módulo da TV com ${vg(c.tv)} cm e os dois dos lados com ${vg(c.lado)} cm cada.`,
      `Buffet a ${vg(e.buffet)} cm do chão, já contando a base. O vão da TV tem ${vg(e.tvL)} × ${vg(e.tvA)} cm, e o que sobra em cima (${vg(c.nichoA)} cm por fora) vira o nicho. O suporte da TV é parafusado na parede, atravessando o fundo do móvel: o MDF sozinho não segura a TV.`);
    if (ledP) av.push(`LED: ${ledP.runs.reduce((s, x) => s + x.qtd, 0)} pedaços, ${String(r1(ledP.total / 1000)).replace('.', ',')} m no total, ${ledP.watts} W. ${ledP.modo === 'sobrepor' ? 'Perfil de sobrepor, sem rasgo na chapa.' : `Compre o perfil ANTES de cortar: o rasgo está com ${String(ledP.larg).replace('.', ',')} × ${String(ledP.prof).replace('.', ',')} mm, e cada marca tem a sua medida.`} A ligação na tomada (110 ou 220 V) é serviço de eletricista.`);
  }
  if (p.lado) { F.push({ item: 'Cantoneira metálica pequena, para prender na parede', qtd: 2, un: '', esp: 'Nas 2 torres mais altas, em cima e atrás, com parafuso 5 × 60 e bucha 8 mm na parede: a estante não tomba se uma criança subir' }); av.push('Estante em degraus: prenda as 2 torres mais altas na parede com cantoneira, para não tombar. Criança costuma subir nela como escada.'); }
  const vf = v => String(r1(v)).replace('.', ',');
  const altas = [];
  // vista por andar (a torre 1 representa todas, porque as medidas são iguais)
  const niveis = torres ? p.modulos.filter(m => m.torre === 0).sort((a, b) => a.nivel - b.nivel).map(m => rs[grupoDe[p.modulos.indexOf(m)]]) : rs;
  const nPil = torres ? nT : (rs[0] ? rs[0].mod.qtd : 1);
  const layout = torres ? p.modulos.map((m, j) => ({ torre: m.torre, nivel: m.nivel, r: rs[grupoDe[j]] })) : null;
  if (p.pilha && p.pilha.alta && niveis.length > p.pilha.alta) {
    const g = niveis.slice(0, p.pilha.alta), base = g[0].portasExt || [];
    const nDobA = h => h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5;
    if (base.length && g.every(x => x.portasExt && x.portasExt.length)) {
      const o0 = g[0].p.opt, pasA = o0.puxador.tipo === 'passante' ? (+o0.puxador.pas > 0 ? +o0.puxador.pas : 20) : 0;   // passante: o módulo de cima encosta, fica uma fresta para os dedos
      const hTot = r1(g.reduce((s, x) => s + x.portasExt[0].hTot, 0) + 3 * (g.length - 1) - pasA), q = nPil;
      const nd = nDobA(hTot), dy0 = Array.from({ length: nd }, (_, j) => r1(100 + j * (hTot - 200) / (nd - 1)));
      // faixas proibidas: prateleiras internas de todos os módulos que a porta cobre (todas as torres) e a junção entre os módulos
      const offs = []; g.reduce((s, x) => { offs.push(s); return s + x.H; }, 0);
      const faixas = [], t0 = g[0].t;
      g.forEach((x, k) => { if (k) faixas.push([offs[k] - t0, offs[k] + t0]); });
      (layout || g.map((r, k) => ({ nivel: k, r }))).forEach(e => { if (e.nivel < g.length) (e.r.pints || []).forEach(pi => pi.ys.forEach(y => faixas.push([offs[e.nivel] + y, offs[e.nivel] + y + e.r.t]))); });
      const dy = dobLivre(dy0, hTot, base[0].y, faixas);
      base.forEach((d, i) => altas.push(Object.assign({}, d, { cavS: d.cavS ? g.flatMap((x, k) => ((x.portasExt[i] || {}).cavS || []).map(q => Object.assign({}, q, { y: r1(q.y + offs[k]) }))) : null, hTot, h: d.perfPos === 'lado' ? hTot : r1(hTot - (d.perf || 0)), nd, dy, alta: true, faixas })));
      const nmN = x => x.mod.nome.replace(/ \(Portas.*\)$/, ''), d0 = altas[0], pc = peca(torres ? 'Porta alta (cobre os 2 módulos de baixo)' : 'Porta alta (' + g.map(nmN).join(' + ') + ')', d0.wc || d0.w, d0.h, g[0].ePN, altas.length, 2, 2, { cod: 'porta', er: d0.eF });
      pc.qtd *= q; pc.qtdMod = altas.length; pc.id = 'P' + String(++num).padStart(2, '0'); pc.cL = r1(pc.L - (o0.fita || 1) * pc.menos); pc.cC = r1(pc.C - (o0.fita || 1) * pc.mais);
      pc.fitaTxt = '++ −−'; pc.fitaMm = pc.qtd * (2 * (pc.L + 50) + 2 * (pc.C + 50)); pc.modulo = 'Portas altas'; pc._r = Object.assign({}, g[0], { portas: altas }); pecas.push(pc);
      const fl = String(o0.fitaLarg || 22); fita[fl] = fita[fl] || {}; fita[fl][g[0].ePN] = (fita[fl][g[0].ePN] || 0) + pc.fitaMm;
      const add = (item, n, esp) => { const f = F.find(x => x.item === item); if (f) f.qtd += n; else F.splice(Math.max(0, F.length - 2), 0, { item, qtd: n, un: '', esp }); };
      const dobs = {}; altas.forEach(d => dobs[d.dob] = (dobs[d.dob] || 0) + d.nd * q);
      Object.keys(dobs).forEach(k => add(`Dobradiça de caneco 35 mm ${k} com amortecedor`, dobs[k], `Porta por fora, cobre ${k === 'reta' ? 'quase toda a' : 'só parte da'} chapa`));
      if (o0.puxador.tipo === 'botao') add('Puxador (botão ou alça)', altas.length * q, 'Com parafuso de 25 mm');
      else if (pasA) av.push(`Portas altas com puxador passante: a fresta para os dedos fica em cima, a ${vf((hTot + (g[0].hRod || 0)) / 10)} cm do chão. Prefira "Perfil na lateral da porta" ou "Puxador comum".`);
      else if (o0.puxador.tipo === 'perfil' && o0.puxador.pos !== 'lado') av.push('Portas altas com perfil puxador em cima: o perfil fica a mais de 2 m do chão. Prefira "Perfil na lateral" ou puxador comum.');
      add('Parafuso 3,5 × 14 mm', 4 * nd * altas.length * q, 'Dobradiças, se não vierem com parafusos');
      if (hTot > 2200) al.push({ tipo: 'erro', id: 'portaAlta', txt: `A porta alta ficou com ${vf(hTot / 10)} cm. O máximo é 220 cm, para passar em porta de apartamento e no elevador. Diminua o cabideiro ou o gaveteiro.`, fix: null });
      av.push(`Porta alta de ${vf(hTot / 10)} cm cobre os ${g.length} módulos de baixo (${nd} dobradiças em cada). O de cima tem porta própria.`);
    }
  }
  if (p.pilha && p.pilha.pe) {
    const pl = p.pilha, k = Math.min(pl.ajusta || 0, niveis.length - 1), rk = niveis[k], alto = niveis.reduce((s, r) => s + r.p.A, 0);
    if (rk.p.A < 250) al.push({ tipo: 'erro', id: 'pilha', txt: `${rk.mod.nome}: ficou com ${vf(rk.p.A / 10)} cm para fechar no pé-direito. O mínimo é 25 cm: diminua a altura de outro módulo.`, fix: null });
    if (pl.folga < 0) al.push({ tipo: 'erro', id: 'pilha', txt: 'A folga no teto não pode ser negativa.', fix: null });
    if (pl.tira && pl.folga >= 15) {
      const comp = rk.p.L * nPil, partes = Math.ceil(comp / 2740), h = pl.folga - 3, t0 = rk.p.opt.t;
      const tp = peca('Tira de fechamento do teto', r1(comp / partes), h, t0, partes, 0, 2, { cod: 'tira', er: rk.t });
      tp.id = 'P' + String(++num).padStart(2, '0'); tp.cL = r1(tp.L - (rk.p.opt.fita || 1) * tp.menos); tp.cC = tp.C; tp.fitaTxt = tp.menos ? '−'.repeat(tp.menos) : 'sem fita'; tp.fitaMm = partes * 2 * (h + 50); tp.modulo = 'Acabamento'; tp._r = rk; pecas.push(tp);
      const fl = Object.keys(fita)[0]; if (fl) fita[fl][t0] = (fita[fl][t0] || 0) + tp.fitaMm;
      const cadT = partes * nCad(r1(comp / partes)); const fc = F.find(f => f.item.startsWith('Cadeirinha'));
      if (fc) fc.qtd += compra(cadT); else F.splice(Math.max(0, F.length - 1), 0, { item: 'Cadeirinha de zamac 13 × 13 mm, 2 furos', qtd: compra(cadT), un: '', esp: 'Prende a tira de fechamento no teto do maleiro' });
    } else if (pl.tira) av.push('A folga no teto é menor que 1,5 cm: não precisa de tira. Feche com silicone ou deixe a fresta.');
    av.push(`Módulos empilhados: ${niveis.map(r => r.mod.nome.replace(/ \(Portas.*\)$/, '').replace(/, andar \d+$/, '') + ' ' + r1(r.p.A / 10)).join(' + ')} = ${vf(alto / 10)} cm. Pé-direito ${vf(pl.pe / 10)} cm, folga de ${vf(pl.folga / 10)} cm no teto${pl.tira && pl.folga >= 15 ? ', fechada com tira de MDF' : ''}.`);
    if (!pl.folga) av.push('Sem folga de segurança no teto, porque você escolheu "Já tem folga". O pé-direito de verdade precisa ser um pouco maior que o digitado, para o módulo de cima entrar.');
    else if (pl.folga < 10) av.push('Folga no teto menor que 1 cm: na hora de levantar o módulo de cima ele pode raspar no teto. Meça o pé-direito em 3 pontos e use a menor medida.');
  }
  if (p.parede && p.parede.L) {
    const pw = p.parede, n = nPil, Lm = rs[0].p.L, sobra = pw.L - n * Lm;
    av.push(`Parede de ${vf(pw.L / 10)} cm: ${n} módulo${n > 1 ? 's' : ''} de ${vf(Lm / 10)} cm lado a lado = ${vf(n * Lm / 10)} cm. Sobra ${vf(sobra / 10)} cm${sobra > 0 ? ' (metade de cada lado, ou feche com uma tira de MDF)' : ''}.`);
    if (sobra < 0) al.push({ tipo: 'erro', id: 'parede', txt: `Os módulos somam ${vf(n * Lm / 10)} cm e a parede tem ${vf(pw.L / 10)} cm: não cabe. Diminua a largura ou use menos módulos.`, fix: 'Voltar para a divisão automática da parede' });
    else if (sobra > 150 && !pw.larg) av.push('Sobra mais de 15 cm na parede: veja se não cabe mais um módulo.');
    if (Lm < 400 && n > 1) al.push({ tipo: 'erro', id: 'parede', txt: `Módulos de ${vf(Lm / 10)} cm ficam estreitos demais para portas e gavetas. Use menos módulos (mínimo 40 cm cada).`, fix: 'Voltar para a divisão automática da parede' });
    if (Lm > 1200 && (rs[0].portas || []).length + (rs[0].portasExt || []).length) al.push({ tipo: 'erro', id: 'parede', txt: `Módulos de ${vf(Lm / 10)} cm ficam largos demais: as portas passam de 60 cm. Use mais módulos.`, fix: 'Voltar para a divisão automática da parede' });
  }
  const ids = cod => [...new Set(rs.map(r => r.idDe(cod)).filter(Boolean))].join(', ');
  const soma = k => rs.reduce((s, r) => s + (r[k] || 0) * r.mod.qtd, 0);
  const R = Object.assign({}, rs[0], {
    p, mods: rs, pecas, ferragens: F, fita, chapas: planoCor(pecas, p.opt, chapaDe(p)), fitaC: fitaCor(pecas, p.opt), alertas: al, avisos: av,
    kg: r1(soma('kg')), total: r1(soma('total')), nGav: soma('nGav'), nPor: soma('nPor'), nDiv: soma('nDiv'),
    gav: rs.flatMap(r => r.gav), gavs: rs.flatMap(r => r.gavs), portas: rs.flatMap(r => r.portas || []).concat(altas), altas, pints: rs.flatMap(r => r.pints || []), suportes: rs.flatMap(r => (r.suportes || []).map(x => Object.assign({}, x, { qtd: x.qtd * r.mod.qtd }))), cabs: rs.flatMap(r => r.cabs || []),
    forno: (rs.find(r => r.forno) || {}).forno, led: ledP, vidros: rs.flatMap(r => (r.vidros || []).map(d => Object.assign({ modulo: r.mod.nome }, d))), pos: p.estante ? rs.map(r => ({ r, x: r.mod.x, y: r.mod.y })) : null, idDe: ids, nMods, niveis, nPil, layout,
    modDe: j => rs[torres ? grupoDe[j] : j], indiceDe: k => torres ? grupoDe.indexOf(k) : k   // módulo da tela <-> módulo da conta (os iguais viram um só)
  });
  return R;
}


// medida da caixa (sem o tamponamento) e do móvel com tudo, em mm (Klaus 22/12: as duas precisam aparecer na tela)
const medCaixa = r => ({ L: r1(r.W), P: r1(r.Dcx + (r.emb ? 0 : r.tf)) });
function medidasFora(r) {
  const o = r.p.opt, cx = medCaixa(r), tm = o.tamp.usa ? { L: r.p.L, P: r.tampP, sob: o.tamp.sobra, rec: r.tampP < r1(r.p.P - r.sob) || r.sob === 0 && r.tampP < r.p.P } : null;
  const frente = r1(cx.P + r.eFr);   // da parede até a face das portas e gavetas
  if (tm) tm.frente = r1(tm.P - frente);   // quanto passa da face da frente (negativo = fica atrás dela)
  return { cx, tm, eFr: r.eFr, frente, total: r1(Math.max(frente, tm ? tm.P : 0, r.p.P)) };
}
// ---------- teste automático: confere encaixe, medidas e fita de cada peça ----------
function verificar(R) {
  const res = [], ok = (b, txt) => res.push({ ok: !!b, txt }), tol = 0.6, perto = (a, b) => Math.abs(a - b) <= tol;
  const nDobR = h => h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2000 ? 4 : 5;
  (R.mods || [R]).forEach(r => {
    const p = r.p, o = p.opt, t = r.t, nm = r.mod ? r.mod.nome + ': ' : '';
    const lat = r.pecas.find(x => x.cod === 'lat'); const latL = lat ? (perto(lat.L, r.Dcx) ? lat.C : lat.L) : 0;
    ok(lat && perto(latL + r.tt + r.lb + (r.rp ? 0 : r.hRod) + r.tE + (r.hPasC || 0), p.A), `${nm}altura: lateral ${latL}${r.tt ? ' + tampo ' + t : ''}${r.lb ? ` + base ${r.lb}` : ''} + base/rodízio ${r.rp ? 0 : r.hRod} + tamponamento ${r.tE}${r.hPasC ? ' + porta passante ' + r.hPasC : ''} = ${r1(latL + r.tt + r.lb + (r.rp ? 0 : r.hRod) + r.tE + (r.hPasC || 0))} (móvel ${p.A})`);
    ok(perto(r.Wi + 2 * t, r.W) && perto(r.W + 2 * r.sob, p.L), `${nm}largura: ${r.Wi} por dentro + 2 laterais de ${t} = ${r.W}${r.sob ? ' + sobras do tamponamento' : ''} (móvel ${p.L})`);
    const pg = r.bau ? r.bau.pega : 0;
    if (r.bs) {   // base solta (Klaus 19/12): cabe embaixo da caixa, recuada do rodapé da casa, toda fitada, e o móvel continua com a altura pedida
      const b = r.bs, rc = o.rodCasa || { h: 0, e: 0 };
      ok(perto(b.recL + b.Wb + b.recR, r.W) && perto(b.recT + b.Db + b.recF, r.Dcx + (r.emb ? 0 : r.tf)), `${nm}base solta: ${b.Wb} × ${b.Db} cabe embaixo da caixa (${r.W} × ${r1(r.Dcx + (r.emb ? 0 : r.tf))}) com os recuos`);
      ok(perto(b.h, r.hRod - (r.hPasB || 0)), `${nm}base solta: altura ${b.h} = espaço embaixo da caixa`);
      if (b.temRc) ok(b.h >= rc.h + 5 && (o.costas || b.recT >= rc.e + 5) && (!b.parE || b.recL >= rc.e + 5) && (!b.parD || b.recR >= rc.e + 5), `${nm}base solta: passa por cima do rodapé da casa (${rc.h} × ${rc.e}) e fica longe dele atrás e no lado da parede`);
      ok(b.nTr === Math.max(0, Math.ceil(b.Wb / 300 - 1e-9) - 1) && b.Wb / (b.nTr + 1) <= 300 + tol, `${nm}base solta: ${b.nTr} travessas, espaço entre elas de no máximo 30 cm`);
      ['bsF', 'bsT', 'bsLE', 'bsLD'].forEach(k => ok(r.pecas.some(x => x.cod === k), `${nm}base solta: peça ${k} na lista`));
    }
    if (o.parede && o.mesa && o.mesa.usa) { const m = r.mesaFix; ok(m && m.n >= 2 && m.tam < r.D && m.xs.every(x => x > 0 && x < r.W) && perto(m.topo - m.baixo, p.A) && r.ferragens.some(f => /^Mão francesa/.test(f.item) && f.qtd === m.n), `${nm}mesa suspensa: mãos francesas na lista, menores que o fundo da mesa e dentro da largura`); }
    if (!r.bs && !r.rp && !o.rodizio.usa && !o.parede && !o._abaixo) { const bs = r.pecas.find(x => x.cod === 'base'); ok(bs && bs.mais === 2 && bs.menos === 2, `${nm}direto no chão: base com fita nos 4 lados (umidade)`); }
    ok(perto(r.Dcx + (r.emb ? 0 : r.tf) + r.sob + pg, p.P), `${nm}profundidade: caixa ${r.Dcx}${r.emb ? '' : ' + fundo ' + r.tf}${r.sob ? ' + sobra ' + r.sob : ''}${pg ? ' + pega da tampa ' + pg : ''} = ${p.P}`);
    if (o.tamp.usa) {   // tamponamento × caixa (Klaus 22/12): confere a peça da lista contra o tampo da caixa e a frente
      const tm = r.pecas.find(x => x.cod === 'tamp'), cx = medCaixa(r), fr = r.tampP < p.P - r.sob ? null : r1(r.tampP - cx.P - (o.tamp.fr ? r.eFr : 0));
      ok(tm && (perto(tm.L, cx.L + 2 * o.tamp.sobra) && perto(tm.C, r.tampP) || perto(tm.C, cx.L + 2 * o.tamp.sobra) && perto(tm.L, r.tampP)), `${nm}tamponamento ${tm ? tm.L + ' × ' + tm.C : 'faltando'}: a caixa tem ${cx.L} de largura e ele passa ${o.tamp.sobra} mm de cada lado`);
      if (fr !== null) ok(perto(fr, o.tamp.sobra), `${nm}tamponamento passa ${fr} mm na frente ${o.tamp.fr && r.eFr ? 'das portas e gavetas' : 'da caixa'}`);
    }
    if (r.bau) {   // baú (Klaus 19/12): tampa cobre a caixa toda e passa a pega na frente; frente fixa fecha o andar de cima; dobradiças e pistões na lista
      const tp0 = r.pecas.find(x => x.cod === 'bauT'), tp = tp0 && (perto(tp0.L, r.W) ? tp0 : Object.assign({}, tp0, { L: tp0.C, C: tp0.L })), fr = r.pecas.find(x => x.cod === 'bauF'), b = r.bau;
      ok(tp && perto(tp.L, r.W) && perto(tp.C, p.P - r.sob - b.recB) && tp.mais === 2 && tp.menos === 2, `${nm}baú: tampa ${tp ? tp.L + ' × ' + tp.C : 'faltando'} cobre a caixa (${r.W} × ${p.P - r.sob - b.recB}${b.recB ? ', ' + b.recB + ' mm para dentro atrás' : ''}) com fita nos 4 lados`);
      ok(b.dob === dobTipo(r.tf - b.recB) && (b.parede ? b.recB === RECUO_PAR : !b.recB), `${nm}baú: ${b.parede ? 'encostado na parede: tampa ' + RECUO_PAR + ' mm para dentro atrás' : 'tampa cobre o fundo'} e dobradiça ${b.dob}`);
      ok(b.pis.yA > b.a.y0 + 20 && b.pis.yA < r.H - t && b.pis.sA > 0 && b.pis.sA < r.Dcx - t && b.pis.sB > 0 && b.pis.sB < b.Dt, `${nm}baú: ${b.abre === 'pistao' ? 'pistão' : 'compasso'} preso dentro do baú (lateral) e na tampa`);
      ok(fr && (perto(fr.L, r.Wi) && perto(fr.C, b.a.hh) || perto(fr.C, r.Wi) && perto(fr.L, b.a.hh)) && perto(b.a.y1, r.H - t), `${nm}baú: frente fixa ${fr ? fr.L + ' × ' + fr.C : 'faltando'} fecha o vão de cima (${r.Wi} × ${b.a.hh}) até o topo das laterais`);
      ok(!r.pecas.some(x => x.cod === 'tampo'), `${nm}baú: sem tampo fixo (a tampa é o tampo)`);
      const dob = (r.ferragens || []).find(f => /tampa do baú/.test(f.item)), seg = (r.ferragens || []).find(f => /^(Pistão a gás|Suporte de tampa)/.test(f.item));
      ok(dob && dob.qtd === b.nDob && b.nDob >= 2 && seg && seg.qtd === 2, `${nm}baú: ${b.nDob} dobradiças da tampa e 2 ${b.abre === 'pistao' ? 'pistões' : 'compassos'} nas ferragens`);
      ok(b.abre !== 'pistao' || b.fN >= b.forca, `${nm}baú: pistão de ${b.fN} N aguenta a tampa de ${b.kgT} kg (pede ${b.forca} N)`);
      ok(r.emb && r.tfN >= 15, `${nm}baú: fundo de 15 mm embutido para as dobradiças`);
    }
    const cs = r.colunas || []; if (cs.length > 1) ok(perto(cs.reduce((s, k) => s + k.w, 0) + (cs.length - 1) * t, r.WiF), `${nm}colunas + divisórias fecham a largura por dentro (${r.Wi})`);
    cs.forEach(k => { const lst = k.andares; ok(perto(lst.reduce((s, a) => s + a.hh, 0) + (lst.length - 1) * t, r.HiF), `${nm}coluna ${k.c + 1}: andares + prateleiras fecham a altura por dentro (${r.HiF})`); });
    r.pecas.filter(x => /^(foLat|foHor|fundo)$/.test(x.cod) && x.mais + x.menos > 0).forEach(x => ok(x.esp >= fitaMinDe(o), `${nm}${x.id} ${x.nome}: ${x.esp} mm, e a loja passa fita a partir de ${fitaMinDe(o)} mm`));
    if (r.forro) {   // forro (Klaus 22/12): as peças finas fecham exatamente o vão da caixa, com a folga combinada, e nenhum parafuso aparece
      const fo = r.forro, e = fo.e, tem = (cod, a, b) => r.pecas.find(x => x.cod === cod && x.esp === fo.esp && x.qtd % 2 === 0 && (perto(x.L, a) && perto(x.C, b) || perto(x.L, b) && perto(x.C, a)));
      ok(tem('foLat', fo.altL, fo.prof) && tem('foHor', fo.comp, fo.prof), `${nm}forro: 2 peças de ${fo.altL} × ${fo.prof} (laterais) e 2 de ${fo.comp} × ${fo.prof} (base e tampo) na lista`);
      ok(perto(r.W, 2 * t + 2 * e + fo.comp + 1), `${nm}forro na largura: ${t} + ${e} + ${fo.comp} + 1 de folga + ${e} + ${t} = ${r.W}`);
      ok(perto(r.H, 2 * t + fo.altL + 1), `${nm}forro na altura: base ${t} + ${fo.altL} + 1 de folga + tampo ${t} = ${r.H}`);
      ok(fo.rec === 10 && perto(fo.prof, r.Din), `${nm}filete da frente: forro, prateleira e divisória com ${r.Din} de profundidade, ${fo.rec} mm para dentro (forro com ${fo.prof})`);
      ok(perto(r.tf + fo.ff + fo.fg + r.Din + fo.rec, r.Dcx), `${nm}forro no fundo: fundo ${r.tf} + forro do fundo ${fo.ff} + ${fo.fg} de folga + ${r.Din} + ${fo.rec} de filete = ${r.Dcx}`);
      ok(r.emb && r.tfN >= 15 && r.pecas.some(x => x.cod === 'fundo' && x.corK === 'caixa'), `${nm}forro: o fundo da caixa fica por dentro dela, com 15 mm, na cor de fora`);
      ok(r.pecas.some(x => x.cod === 'foFun' && x.qtd >= 1 && x.corK === 'dentro' && x.mais + x.menos === 0 && x.esp === fo.ffEsp && [x.L, x.C].sort((a, b) => a - b).every((v, i) => perto(v, [r.Wi - 1, r.Hi - 1].sort((a, b) => a - b)[i]))), `${nm}forro do fundo: ${r1(r.Wi - 1)} × ${r1(r.Hi - 1)} × ${fo.ffEsp}, na cor de dentro e sem fita`);
      ok(!r.cadFundo && r.fix.nFundoP > 0, `${nm}forro: fundo preso com parafuso por fora, sem cadeirinha à vista`);
      (r.andares || []).forEach((a, i) => { if (a.pratY !== undefined) ok(r.pecas.some(x => x.cod === 'prat' && (perto(x.L, a.w - 1) && perto(x.C, r.Din) || perto(x.C, a.w - 1) && perto(x.L, r.Din))), `${nm}prateleira ${i + 1}: ${r1(a.w - 1)} × ${r.Din}, 1 mm menor que o vão entre os forros`); });
      (r.andares || []).forEach((a, i) => ok(perto(a.x0, e) && perto(a.w, r.Wi - 2 * e) && a.y0 >= t + e - tol && a.y1 <= r.H - t - e + tol, `${nm}andar ${i + 1} dentro do forro: ${a.w} × ${a.hh}`));
      ok(!r.fix.nLongo || r.fix.compL >= t + e + 20 && r.ferragens.some(f => f.item === `Parafuso 4,0 × ${r.fix.compL} mm cabeça chata`), `${nm}prateleiras presas com 4,0 × ${r.fix.compL}: atravessa ${r1(t + e)} mm e entra ${r1(r.fix.compL - t - e)} mm na peça`);
    }
    (r.nichos || []).forEach((q, i) => { const hp = r1(q.andar.hh - (r.forro ? r.forro.fg : 0));
      ok(perto(q.cols.reduce((s2, c) => s2 + c, 0) + (q.nv - 1) * t, q.andar.w), `${nm}nichos ${i + 1}: ${q.cols.join(' + ')} + ${q.nv - 1} divisória(s) de ${t} = ${q.andar.w}`);
      ok(r.pecas.some(x => x.cod === 'div' && (perto(x.L, r.Din) && perto(x.C, hp) && x.menos + x.mais === 1 || perto(x.C, r.Din) && perto(x.L, hp) && x.menos + x.mais === 1)), `${nm}nichos ${i + 1}: divisória de ${r.Din} × ${hp} na lista, com fita na frente`); });
    (r.gav || []).forEach((g, i) => { const w = g.andar.prop; if (g.andar.interno || !w || w.length !== g.nl || (g.andar.alt || []).some(x => x > 0)) return;   // tamanhos prontos (Klaus 22/12)
      ok(perto(g.rows.reduce((s2, h) => s2 + h, 0), g.andar.hh) && g.rows.every(h => h >= GAV_MIN_H - tol) && g.rows.every((h, k) => g.rows.every((h2, k2) => (w[k] > w[k2] + 1e-9 || h <= h2 + tol) && (Math.abs(w[k] - w[k2]) > 1e-9 || Math.abs(h - h2) < 0.01))), `${nm}gavetas ${i + 1}: alturas ${g.rows.join(' + ')} = ${g.andar.hh}, na ordem dos tamanhos escolhidos`); });
    (r.gavs || []).forEach((d, i) => {
      if (d.unica && !d.sem) { const gg = d.g, fr0 = d; ok(gg.gavs.slice(1).every(x => x.sem && !x.fh) && fr0.fhTot - Math.min(0, fr0.pas) >= gg.andar.hh - 10, `${nm}porta-temperos: uma frente única de ${fr0.fhTot} mm cobre os ${gg.nl} cestos`);
        const nc2 = gg.gavs.filter(x => x.corr).length; ok(gg.diag ? gg.gavs[0].corr === 'dir' && gg.gavs[gg.nl - 1].corr === 'esq' && nc2 === 2 : gg.gavs.every(x => x.corr === 'par'), `${nm}porta-temperos: corrediças ${gg.diag ? 'em diagonal (direita embaixo, esquerda em cima)' : 'em par em cada cesto'}`);
        if (gg.diag && gg.gab) ok(perto(gg.gab.topo + gg.cf.alt / 2, gg.cf.linha + gg.rows.slice(0, -1).reduce((s2, h) => s2 + h, 0)) && r.pecas.some(x => x.cod === 'gab' && (perto(x.L, gg.gab.topo) || perto(x.C, gg.gab.topo))), `${nm}porta-temperos: gabarito de ${gg.gab.topo} mm põe a corrediça de cima no piso do cesto de cima`); }
      (d.g.cf.tipo === 'oculta' ? ok(d.bw + d.g.cf.folgaOc <= d.abre + 0.01 && d.bw + d.g.cf.folgaOc >= d.abre - 1.5 && perto(d.cl, d.cor - d.g.cf.menosComp) && d.abre - (d.bw - 2 * t) >= d.g.cf.intOc - 0.01, `${nm}gaveta ${i + 1}: ${d.bw - 2 * t} mm por dentro, pelo menos ${d.g.cf.intOc} mm menor que o vão de ${d.abre} (corrediça oculta), e ${d.cl} mm de comprimento`) : ok(d.bw + 2 * d.g.cf.folga <= d.abre + 0.01 && d.bw + 2 * d.g.cf.folga >= d.abre - 1.5, `${nm}gaveta ${i + 1}: caixa ${d.bw} + corrediças 2 × ${d.g.cf.folga} cabe no vão de ${d.abre}`));
      ok(d.cor > 0 && d.cor + d.recuo <= r.Din + 0.01, `${nm}gaveta ${i + 1}: corrediça de ${d.cor} + recuo ${r1(d.recuo)} cabe no fundo de ${r.Din}`);
      ok(d.bh > 50 && d.bh <= d.hr - 25 && d.bw - 2 * t > 50, `${nm}gaveta ${i + 1}: caixa ${d.bw} × ${d.bh} cabe na altura ${d.hr} com folga`);
      // fundo da gaveta (Klaus 23/12)
      { const f = d.fg, nq = `${nm}gaveta ${i + 1}, fundo`, wi = d.bw - 2 * t, abaixo = d.yb !== undefined ? d.yb - d.y0 : 15; ok(r.pecas.some(x => x.cod === 'gfun' && x.esp === f.esp && perto(x.L, Math.max(f.L, f.C)) && perto(x.C, Math.min(f.L, f.C))), `${nq}: ${f.L} × ${f.C} × ${f.esp} mm na lista de corte`);
        ok(d.g.cf.tipo === 'oculta' ? f.fix !== 'baixo' && perto(f.y, d.g.cf.rebaixo) : f.y >= -abaixo + 5, `${nq}: ${d.g.cf.tipo === 'oculta' ? 'o trilho passa por baixo dele' : 'não raspa embaixo'}`);
        if (f.fix === 'rasgo') ok(perto(f.C, wi + 2 * f.prof - 2) && f.prof <= t / 2 + 0.1 && f.y >= 8 && f.larg > f.er && (d.g.cf.tipo === 'oculta' || f.y + f.larg <= d.g.cf.linha - abaixo - 3), `${nq}: entra ${f.prof - 1} mm em cada rasgo, sobram ${r1(t - f.prof)} mm de chapa e o rasgo não encontra o parafuso da corrediça`);
        ok(d.bh - f.y - f.er >= 30, `${nq}: sobram ${r1(d.bh - Math.max(0, f.y + f.er))} mm de altura por dentro`); }
    });
    const fr = (r.portas || []).map(d => ({ x: d.x, y: d.y, w: d.w, h: d.hTot, nome: 'porta' })).concat((r.gavs || []).filter(d => !d.g.andar.interno && !d.sem).map(d => ({ x: d.fx, y: d.fy, w: d.fw, h: d.fhTot, nome: 'frente de gaveta' })));
    (r.portas || []).forEach((d, i) => {
      ok(d.x >= -t - tol && d.x + d.w <= r.Wi + t + tol && d.y >= -tol - (r.hPasB || 0) && d.y + d.hTot <= r.H + tol + (r.hPasB ? 0 : r.pasE || 0), `${nm}porta ${i + 1} (${d.w} × ${d.hTot}) fica dentro da frente do móvel`);
      ok(d.nd === nDobR(d.hTot), `${nm}porta ${i + 1}: ${d.nd} dobradiças para ${d.hTot} mm de altura`);
      if (d.parede) ok(d.dob === dobTipo(d.cobre) && Math.abs((d.lado === 'esq' ? d.x + t : r.Wi + t - (d.x + d.w)) - RECUO_PAR) < 1.6, `${nm}porta ${i + 1} no lado da parede: ${RECUO_PAR} mm para dentro da lateral, dobradiça ${d.dob}`);
    });
    if (r.pas) fr.forEach((d, i) => ok(d.y + r.hRod >= -tol && d.y + d.h + r.hRod <= p.A + tol && d.h >= 60, `${nm}${d.nome} ${i + 1} com puxador passante: de ${r1(d.y + r.hRod)} a ${r1(d.y + d.h + r.hRod)} mm do chão, dentro da altura do móvel (${p.A})`));
    let sob = false; fr.forEach((a, i) => fr.forEach((b, j) => { if (j > i && a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1) sob = true; }));
    if (fr.length > 1) ok(!sob, `${nm}${fr.length} portas e frentes não se encostam (fresta em volta de cada uma)`);
    (r.pints || []).forEach((x, i) => ok(x.prof <= r.Din + 0.01 && x.larg <= x.andar.w + 0.01, `${nm}prateleira interna ${i + 1} (${x.larg} × ${x.prof}) cabe no vão`));
    (r.pints || []).filter(x => !x.fixa).forEach((x, i) => {
      ok(x.ys.every(y => Math.abs(((y - x.yb) / PASSO_FURO) - Math.round((y - x.yb) / PASSO_FURO)) < 0.01), `${nm}prateleira regulável ${i + 1}: cada altura cai num furo do gabarito (a cada ${PASSO_FURO} mm do piso do vão)`);
      ok(x.gabL > 0 && r.pecas.some(q => q.cod === 'gabp' && Math.abs(q.L - x.gabL) < 0.6) && x.ys.every(y => y - x.yb <= x.gabL), `${nm}prateleira regulável ${i + 1}: gabarito de furos na lista de corte e alto o bastante`);
    });
    const longas = r.pecas.filter(q => /^(prat|pint|gpr)$/.test(q.cod) && q.L > PRAT_LONGA);
    if (longas.length) { const sup = (r.ferragens || []).find(f => /^Suporte de prateleira/.test(f.item)); ok(sup && sup.qtd >= longas.reduce((s2, q) => s2 + (q.L > 1100 ? 3 : 2) * (q.qtdMod || q.qtd), 0), `${nm}prateleiras com mais de 80 cm têm suportes no fundo`); }
    if (longas.some(q => q.cod === 'pint')) ok((r.pints || []).filter(x => x.larg > PRAT_LONGA).every(x => r.Din - x.prof <= (r.p.opt.frentes === 'embutidas' ? r.eP + 6 : 3) + (x.recCav || 0) + 0.01), `${nm}prateleira longa chega a 3 mm do fundo e apoia no suporte`);
    // puxador cava reto: abertura certa, dedos com espaço, tiras dentro do vão e longe de dobradiça, prateleira e caixa da gaveta
    const cvR = cavaDe(o), naLista = (q, cod) => r.pecas.some(x => x.cod === cod && x.er === t && perto(x.L, Math.max(q.w, q.h)) && perto(x.C, Math.min(q.w, q.h)));
    if (cvR) {
      (r.portas || []).concat(r.portasExt || []).forEach((d, i) => { const q = d.cavS || [], ca = q[0], fu = q[1], a = d.andar, e = d.cavPos === 'topo' ? d.y + d.h : d.cavPos === 'baixo' ? d.y : d.lado === 'esq' ? d.x + d.wc : d.x + d.w - d.wc, nome = `${nm}porta ${i + 1}, cava ${d.cavPos}`;
        ok(ca && fu && naLista(ca, 'cavC') && naLista(fu, 'cavF'), `${nome}: calço e fundo da cava na lista de corte`); if (!ca || !fu) return;
        ok(d.cavPos === 'lado' ? perto(d.wc + cvR.h, d.w) : d.wc === d.w && perto(d.pas, -cvR.h), `${nome}: abertura de ${cvR.h} mm`);
        ok([ca, fu].every(s => s.x >= a.x0 + 2 && s.x + s.w <= a.x0 + a.w - 2 && s.y >= a.y0 + 2 && s.y + s.h <= a.y1 - 2), `${nome}: calço e fundo dentro do vão, sem bater na caixa`);
        const canal = d.cavPos === 'topo' ? e - (ca.y + ca.h) : d.cavPos === 'baixo' ? ca.y - e : d.lado === 'esq' ? e - (ca.x + ca.w) : ca.x - e;
        ok(canal >= 15 - tol, `${nome}: ${r1(canal)} mm atrás da borda para os dedos`);
        ok(d.cavPos === 'lado' ? (d.lado === 'esq' ? fu.x - d.x : d.x + d.w - fu.x - fu.w) >= 45 : r.portasExt && r.portasExt.includes(d) || d.dy.every(c => d.y + c + BASE_DOB <= fu.y + 1.6 || d.y + c - BASE_DOB >= fu.y + fu.h - 1.6), `${nome}: não bate nas dobradiças`);
        (r.pints || []).filter(x => x.andar === a).forEach(x => ok(r.Din - x.prof >= 2 * t + (o.frentes === 'embutidas' ? r.eP : 0), `${nome}: a prateleira de dentro fica atrás dela`));
        (r.gis || []).filter(x => x.andar === a).forEach(x => ok(x.recP >= 2 * t + (o.frentes === 'embutidas' ? r.eP : 0) + 2, `${nome}: o gaveteiro interno fica atrás dela`)); });
      // cava em L (Klaus 22/12): tiras na lista, vão fechado por trás, lugar para os dedos, e a gaveta e a corrediça passam por baixo
      const lCav = cvR.L && !o.parede;
      if (lCav) (r.gavs || []).filter(d => !d.g.andar.interno).forEach((d, i) => { const e = d.cavL, nq = `${nm}gaveta ${i + 1}, cava em L`, topoDaCol = d.lin === d.g.nl - 1; if (d.unica && !topoDaCol) { ok(!e, `${nq}: só o cesto de cima tem o L`); return; }
        ok(!!e, `${nq}: tem as 2 tiras`); if (!e) return; const f = d.sem ? d.g.gavs.find(x => !x.sem && x.col === d.col) : d, viz = d.g.gavs.find(x => x.col === d.col && x.lin === d.lin + 1), ab = d.g.andar, topo = f.fy + f.fh, fimV = e.v.y + e.v.h, oc = d.g.cf.tipo === 'oculta', tr = d.y0 + d.g.cf.linha + d.g.cf.alt / 2;
        ok([[e.h, e.h.d], [e.v, e.v.h]].every(([s, c]) => r.pecas.some(x => x.cod === s.cod && x.er === t && perto(x.L, Math.max(s.w, c)) && perto(x.C, Math.min(s.w, c)))), `${nq}: tiras na lista de corte`);
        ok(e.h.x >= d.x0 - 0.01 && e.h.x + e.h.w <= d.x0 + d.abre + 0.01 && e.h.w >= d.abre - 1, `${nq}: tiras de ${e.h.w} mm no vão de ${d.abre}`);
        ok(e.h.d >= 2 * t && Math.min(e.h.d, e.v.h) >= Math.min(cvR.tira, 2 * t) - tol && e.v.h >= cvR.tira - tol, `${nq}: ${t} mm para os dedos, e tiras largas o bastante para a fita (${e.h.d} e ${e.v.h})`);
        ok(topo - e.h.y - t >= 15 - tol && perto(e.v.y, e.h.y + t), `${nq}: ${r1(topo - e.h.y - t)} mm atrás da borda para os dedos`);
        ok(d.yb + d.bh <= e.h.y - 3 && tr <= e.h.y - 2, `${nq}: a caixa e a corrediça passam por baixo da tira`);
        ok(viz ? fimV >= viz.fy + 0.9 && fimV <= viz.yb - Math.max(0, -viz.fg.y) - 3 && (!oc || fimV <= viz.y0 - 0.5) : perto(fimV, ab.y0 + ab.hh), `${nq}: vão fechado por trás, sem encostar na gaveta de cima`);
        ok(d.recuo === (o.frentes === 'embutidas' ? d.eF : 0) && e.z === d.recuo, `${nq}: a gaveta não recua`); });
      if (!lCav) (r.gavs || []).filter(d => !d.g.andar.interno).forEach((d, i) => { const q = d.cavS || [], f = d.sem ? d.g.gavs.find(x => !x.sem && x.col === d.col) : d;
        ok(q.length && q.every(s => naLista(s, 'cavG') && s.y >= d.yb - tol && s.y + s.h <= d.yb + d.bh + tol && s.y >= f.fy - tol && s.y + s.h <= f.fy + f.fh + tol && s.x >= d.x0), `${nm}gaveta ${i + 1}, cava: calços na lista, entre a caixa e a frente`);
        ok(q.every(s => d.cavPos === 'baixo' ? s.y - f.fy >= 15 - tol : f.fy + f.fh - s.y - s.h >= 15 - tol) && d.recuo >= 2 * t, `${nm}gaveta ${i + 1}, cava: ${r1(d.canal)} mm atrás da borda e ${t} mm de fundo para os dedos`);
        // de fora não se vê dentro da gaveta (Klaus 22/12): a frente larga tampa o vão todo e não raspa em nada
        const c = d.cavT, viz = k => d.g.gavs.find(x => x.col === d.col && x.lin === d.lin + k), ab = d.g.andar;
        ok(!!c && naLista(c, 'cavT'), `${nm}gaveta ${i + 1}, cava: frente larga da caixa na lista de corte`); if (!c) return;
        ok(c.x >= d.x0 + 2 && c.x + c.w <= d.x0 + d.abre - 2 && c.w >= d.abre - 8 && c.w >= d.bw, `${nm}gaveta ${i + 1}, cava: a frente larga (${c.w}) cobre o vão de ${d.abre} e não raspa dos lados`);
        ok(c.y >= ab.y0 + 2.8 && c.y + c.h <= ab.y0 + ab.hh - 2.8 && (!viz(1) || viz(1).cavT.y - c.y - c.h >= 4) && c.y <= d.yb && c.y + c.h >= d.yb + d.bh - tol, `${nm}gaveta ${i + 1}, cava: a frente larga não raspa na vizinha nem no móvel, e cobre a caixa`);
        if (!d.sem && !d.unica) { const v = viz(d.cavPos === 'baixo' ? -1 : 1); ok(d.cavPos === 'baixo' ? (v ? c.y <= v.fy + v.fh + 2.6 && c.y >= v.fy + v.fh + 1.5 : c.y <= ab.y0 + 3.2) : (v ? c.y + c.h >= v.fy - 2.6 && c.y + c.h <= v.fy - 1.5 : c.y + c.h >= ab.y0 + ab.hh - 3.2), `${nm}gaveta ${i + 1}, cava: vão fechado por trás, não se vê dentro da gaveta`); } });
    }
    // colisões com as portas e dobradiças
    (r.gis || []).forEach((x, i) => {
      const a = x.andar, gv = (r.gavs || []).filter(d => d.g.andar === x.sg), fx0 = Math.min(...gv.map(d => d.fx)), fx1 = Math.max(...gv.map(d => d.fx + d.fw));
      ok(perto(2 * x.rl + x.wg, a.w) && x.hg <= a.hh && x.dg + x.recP <= r.Din + 0.01, `${nm}gaveteiro interno ${i + 1}: caixa ${x.wg} × ${x.hg} × ${x.dg} + calços 2 × ${x.rl} cabe no vão de ${a.w} × ${a.hh}`);
      if (x.prat) ok(x.hg + t <= a.hh + tol && (r.pints || []).filter(pi => pi.andar === a).every(pi => pi.ys.every(y => y >= x.prat.y + t + 50)), `${nm}gaveteiro interno ${i + 1}: prateleira sobre o gaveteiro a ${r1(x.prat.y - a.y0)} mm do piso, e as outras prateleiras ficam acima dela`);
      ok(x.rl >= FOLGA_BRACO + 3, `${nm}gaveteiro interno ${i + 1}: recuado ${x.rl} mm de cada lateral; a dobradiça entra ${FOLGA_BRACO} mm no vão quando a porta abre`);
      ok(gv.length && fx0 - a.x0 >= FOLGA_BRACO + 3 && a.x0 + a.w - fx1 >= FOLGA_BRACO + 3, `${nm}gaveteiro interno ${i + 1}: frentes das gavetas a ${r1(fx0 - a.x0)} e ${r1(a.x0 + a.w - fx1)} mm das laterais (não batem na dobradiça)`);
      ok(x.zEsp >= (o.frentes === 'embutidas' ? r.eP : 0) + ZONA_BASE && x.zEsp + t <= x.dg - t, `${nm}gaveteiro interno ${i + 1}: espelho da frente a ${x.zEsp} mm da frente, atrás da base da dobradiça`);
      ok(x.recP >= (o.frentes === 'embutidas' ? r.eP + 3 : 5), `${nm}gaveteiro interno ${i + 1}: frente ${x.recP} mm para dentro, a porta fecha sem encostar`);
    });
    (r.gav || []).forEach((g, i) => { if (!g.gab) return;
      const LC = g.cf.linha, HC = g.cf.alt, lin = g.rows.reduce((acc, h, k) => (acc.push(k ? acc[k - 1] + g.rows[k - 1] : LC), acc), []);
      ok(perto(g.gab.A + HC / 2, LC) && g.gab.Bs.every((b, k) => perto(lin[k] + HC / 2 + b + HC / 2, lin[k + 1])) && lin[lin.length - 1] + HC / 2 <= g.andar.hh + tol, `${nm}gaveteiro ${i + 1}: gabarito de ${g.gab.A}${g.gab.Bs.length ? ' + ' + [...new Set(g.gab.Bs)].join('/') : ''} mm põe as corrediças a ${lin.join(', ')} mm do piso`);
      const tem = h => r.pecas.some(x => x.cod === 'gab' && (perto(x.L, h) && perto(x.C, g.gab.Lg) || perto(x.C, h) && perto(x.L, g.gab.Lg)));
      ok((g.gab.A < 10 || tem(g.gab.A)) && g.gab.Bs.every(tem), `${nm}gaveteiro ${i + 1}: peças do gabarito na lista de corte`);
    });
    (r.pints || []).forEach((x, i) => (r.portas || []).filter(d => d.andar === x.andar).forEach(d => {
      const ruim = d.dy.some(c => x.ys.some(y => d.y + c > y - BASE_DOB + 0.5 && d.y + c < y + t + BASE_DOB - 0.5));
      ok(!ruim, `${nm}prateleira interna ${i + 1}: nenhuma dobradiça da porta na altura de uma prateleira`);
    }));
  });
  (R.altas || []).forEach((d, i) => { if (i) return;
    const ruim = d.dy.filter(c => d.faixas.some(([a, b]) => d.y + c > a - BASE_DOB + 0.5 && d.y + c < b + BASE_DOB - 0.5));
    ok(!ruim.length, `porta alta: as ${d.nd} dobradiças (a ${d.dy.join(', ')} mm de baixo) não caem em prateleira nem na junção dos módulos`); });
  if (R.layout) {
    const porNivel = {}; R.layout.forEach(e => (porNivel[e.nivel] = porNivel[e.nivel] || []).push(e.r));
    Object.keys(porNivel).forEach(nv => { const rs = porNivel[nv]; ok(rs.every(x => x.p.A === rs[0].p.A && x.p.L === rs[0].p.L && x.p.P === rs[0].p.P), `andar ${+nv + 1}: todos os módulos com a mesma altura, largura e fundo (${rs[0].p.L} × ${rs[0].p.A} × ${rs[0].p.P})`);
      ok(+nv === 0 || rs.every(x => !x.rp && !x.p.opt.rodizio.usa), `andar ${+nv + 1}: nenhum módulo de cima tem rodapé ou rodízio (ele apoia no módulo de baixo)`);
      if (+nv === 0) ok(rs.every(x => !!x.rp === !!rs[0].rp && x.hRod === rs[0].hRod), `andar 1: todos os módulos de baixo com a mesma base (${rs[0].rp ? 'rodapé de ' + rs[0].hRod : rs[0].hRod ? 'rodízio' : 'direto no chão'})`); });
  }
  const CHV = (R.chapas && R.chapas.ch) || CHAPA;
  const S1 = ['lat', 'tampo', 'base', 'bauF', 'prat', 'pint', 'dcol', 'foLat', 'foHor', 'div', 'porta', 'frente', 'gfi', 'gil', 'gtf', 'git', 'gpr', 'cavC', 'cavG', 'cavH', 'cavV'], S4 = ['porta', 'frente', 'gfi', 'cavF', 'cavT', 'bsF', 'bsT', 'bsLE', 'bsLD', 'bsTr'];
  R.pecas.forEach(x => {
    const ruim = !(x.L > 0 && x.C > 0 && x.cL > 0 && x.cC > 0 && isFinite(x.L + x.C + x.cL + x.cC + x.qtd));
    ok(!ruim && Math.max(x.cL, x.cC) <= CHV.L && Math.min(x.cL, x.cC) <= CHV.C, `${x.id} ${x.nome}: ${x.L} × ${x.C} cabe na chapa de ${mmChapa(CHV)}`);
    if (S4.includes(x.cod)) ok(x.mais === 2 && x.menos === 2, `${x.id} ${x.nome}: fita nos 4 lados (${x.fitaTxt})`);
    else if (S1.includes(x.cod) && !(x.cod === 'tampo' && R.p.opt.travessas)) ok(x.mais + x.menos >= 1, `${x.id} ${x.nome}: borda da frente com fita (${x.fitaTxt})`);
  });
  const tot = R.pecas.reduce((s, x) => s + x.qtd, 0), pl = (R.chapas || []).reduce((s, e) => s + e.chapas.reduce((a, c) => a + c.faixas.reduce((b, f) => b + f.ps.length, 0), 0), 0);
  ok(tot === pl, `plano de corte: ${pl} de ${tot} peças colocadas nas chapas`);
  (R.chapas || []).forEach(e => e.chapas.forEach((c, i) => {
    const fora = c.pecas.filter(q => q.x < 0 || q.y < 0 || q.x + q.w > CHV.L + 0.01 || q.y + q.h > CHV.C + 0.01);
    ok(!fora.length, `plano de corte: chapa ${i + 1} de ${e.esp} mm sem peça para fora da chapa${fora.length ? ' (' + fora.map(q => q.id).join(', ') + ')' : ''}`);
    let bate = ''; c.pecas.forEach((q, j) => c.pecas.slice(j + 1).forEach(u => { if (q.x < u.x + u.w - 0.01 && u.x < q.x + q.w - 0.01 && q.y < u.y + u.h - 0.01 && u.y < q.y + q.h - 0.01) bate = q.id + ' e ' + u.id; }));
    ok(!bate, `plano de corte: chapa ${i + 1} de ${e.esp} mm sem peças uma sobre a outra${bate ? ' (' + bate + ')' : ''}`);
    if (R.chapas.veio) { const gir = c.pecas.filter(q => { if (!q.veio) return false; const pc = R.pecas.find(x => x.id === q.id); return pc ? Math.abs(q.w - pc.cL) > 0.01 : q.w < q.h - 0.01; }); ok(!gir.length, `veio: chapa ${i + 1} de ${e.esp} mm, toda peça com o comprimento (1ª medida da lista) no sentido do veio${gir.length ? ' (' + gir.map(q => q.id).join(', ') + ')' : ''}`); }
  }));
  return { total: res.length, falhas: res.filter(x => !x.ok), itens: res };
}
// ---------- espelhar (Klaus 19/12): o mesmo móvel do outro lado do quarto ----------
// As colunas trocam de lado (a da esquerda vai para a direita) e a porta de 1 folha abre para o outro lado.
// Medidas, peças e ferragens continuam as mesmas.
function espelharMod(m, base) {
  const pm = Object.assign({}, base, JSON.parse(JSON.stringify({ L: m.L, A: m.A, P: m.P, opt: m.opt, andares: m.andares, colL: m.colL })));
  if (!m.colL) delete pm.colL; delete pm.modulos;
  let r = null; try { r = calcular(pm); } catch (e) { r = null; }
  const nCol = (m.colL && m.colL.length) || 1;
  (m.andares || []).forEach((a, i) => {
    if (a.tipo === 'portas' && r) { const ds = (r.portas || []).filter(d => d.ai === i); if (ds.length === 1) a.lado = ds[0].lado === 'esq' ? 'dir' : 'esq'; }
    if (nCol > 1) a.col = nCol - 1 - Math.min(nCol - 1, Math.max(0, a.col || 0));
    if (Array.isArray(a.larg)) a.larg = a.larg.slice().reverse();   // gavetas lado a lado com larguras escolhidas
  });
  if (m.colL) m.colL = m.colL.slice().reverse();
  if (m.opt && (m.opt.encParede === 'esq' || m.opt.encParede === 'dir')) m.opt.encParede = m.opt.encParede === 'esq' ? 'dir' : 'esq';   // a parede também troca de lado
}
function espelhar(p0) {
  const p = JSON.parse(JSON.stringify(p0));
  if (p.modulos && p.modulos.length) {
    const mi = p.mi || 0; p.modulos[mi] = Object.assign(p.modulos[mi], { L: p.L, A: p.A, P: p.P, opt: p.opt, andares: p.andares, colL: p.colL });
    if (!p.colL) delete p.modulos[mi].colL;
    p.modulos.forEach(m => espelharMod(m, p));
    const aberto = p.modulos[mi];
    if (emTorres(p)) { const T = nTorres(p); p.modulos.forEach(m => m.torre = T - 1 - m.torre); }
    else if (p.estante) { p.estante.inv = !p.estante.inv; if (/^(esq|dir)$/.test(p.estante.par)) p.estante.par = p.estante.par === 'esq' ? 'dir' : 'esq'; }
    else if (!p.pilha && !(p.parede && p.parede.L) && p.modulos.length > 1) p.modulos.reverse();   // módulos lado a lado: a ordem também inverte
    abrirMod(p, p.modulos.indexOf(aberto));
  } else espelharMod(p, p);
  return p;
}

// ---------- juntar os móveis do mesmo cliente num plano de corte só (Klaus 19/12) ----------
// A sobra da chapa de um móvel é usada nas peças do outro. Cada móvel ganha uma letra (A, B, C...) e a peça guarda o mesmo código do app, com a letra na frente: P11 do móvel A = A-P11 (Klaus 23/12).
const contaChapas = chs => { const t = {}; chs.forEach(e => { const k = e.esp + ' mm' + (e.cor ? ' ' + e.cor : ''); t[k] = (t[k] || 0) + e.chapas.reduce((s, c) => s + (c.meia ? 0.5 : 1), 0); }); return t; };
// Total de chapas do móvel, por cor e no geral (Klaus 24/12). Meia chapa conta como meia: a última chapa de cada cor e espessura pode ser meia
const chapasTxt = (i, m) => i && m === 1 ? `${i} chapa${i > 1 ? 's' : ''} e meia` : i && m ? `${i} chapa${i > 1 ? 's inteiras' : ' inteira'} e ${m} meias` : i ? `${i} chapa${i > 1 ? 's' : ''}` : m > 1 ? `${m} meias chapas` : m ? 'meia chapa' : 'nenhuma chapa';
function somaChapas(chs, corPadrao) {
  const cores = [], T = { i: 0, m: 0 };
  chs.forEach(e => {
    const cor = e.cor || corPadrao, m = e.chapas.filter(c => c.meia).length, i = e.chapas.length - m;
    let c = cores.find(x => x.cor === cor); if (!c) cores.push(c = { cor, i: 0, m: 0, esps: [] });
    let q = c.esps.find(x => x.esp === e.esp); if (!q) c.esps.push(q = { esp: e.esp, i: 0, m: 0 });
    [T, c, q].forEach(x => { x.i += i; x.m += m; });
  });
  [T].concat(cores, ...cores.map(c => c.esps)).forEach(x => { x.txt = chapasTxt(x.i, x.m); });
  cores.forEach(c => c.esps.sort((a, b) => b.esp - a.esp));
  return Object.assign(T, { cores });
}
const totalChapas = r => somaChapas(r.chapas, coresDe(r.p.opt).caixa.txt);
function calcCliente(lista) {
  const projs = lista.map((p, k) => { const R = ehMulti(p) ? calcProjeto(JSON.parse(JSON.stringify(p))) : calcular(JSON.parse(JSON.stringify(p))); return { p, R, letra: String.fromCharCode(65 + k) }; });
  const CH = chapaDe(lista[0]), pecas = [], F = [], fita = {};
  projs.forEach(({ R, letra, p }) => {
    const C = coresDe(p.opt);
    R.pecas.forEach(x => pecas.push(Object.assign({}, x, { id: letra + '-' + x.id, idOrig: x.id, movel: letra, _r: undefined, corTxt: x.corTxt || C.caixa.txt, corTipo: x.corTipo || C.caixa.tipo, veioCor: x.veioCor != null ? x.veioCor : veioCor(p.opt, C.caixa.tipo) && !/^gab/.test(x.cod || '') })));
    R.ferragens.forEach(f => { const ig = F.find(g => g.item === f.item && g.esp === f.esp); if (ig) ig.qtd += f.qtd; else F.push(Object.assign({}, f)); });
    const FC = R.fitaC || { [C.caixa.txt]: R.fita };
    Object.keys(FC).forEach(cn => Object.keys(FC[cn]).forEach(l => Object.keys(FC[cn][l]).forEach(e => { const k = cn + '|' + l + '|' + e; fita[k] = (fita[k] || 0) + FC[cn][l][e]; })));
  });
  // agrupa por cor (a mesma cor em móveis diferentes divide a chapa)
  const cores = []; pecas.forEach(x => { let c = cores.find(c => c.txt === x.corTxt); if (!c) cores.push(c = { txt: x.corTxt, tipo: x.corTipo, veio: false, ls: [] }); c.ls.push(x); if (x.veioCor) c.veio = true; });
  const chapas = []; let algum = false;
  cores.forEach(c => { algum = algum || c.veio; planoCorte(c.ls, c.veio, CH, meiaDe(CH, c.tipo)).forEach(e => { e.cor = c.txt; e.corTipo = c.tipo; e.veio = c.veio; chapas.push(e); }); });
  chapas.veio = algum; chapas.ch = CH; chapas.duas = true;
  // comparação: cada móvel sozinho × todos juntos
  const sep = {}; projs.forEach(({ R, p }) => { const cs = R.chapas.duas ? R.chapas : R.chapas.map(e => Object.assign({}, e, { cor: coresDe(p.opt).caixa.txt })); const t = contaChapas(cs); Object.keys(t).forEach(k => sep[k] = (sep[k] || 0) + t[k]); });
  const tJun = somaChapas(chapas), tSep = somaChapas([].concat(...projs.map(({ R, p }) => R.chapas.map(e => Object.assign({}, e, { cor: e.cor || coresDe(p.opt).caixa.txt })))));
  const jun = contaChapas(chapas), soma = o => Object.values(o).reduce((s, v) => s + v, 0);
  const difCh = lista.some(p => { const c = chapaDe(p); return c.L !== CH.L || c.C !== CH.C || c.k !== CH.k || meiaDe(c, '') !== meiaDe(CH, '') || meiaDe(c, 'Branco') !== meiaDe(CH, 'Branco'); });
  // separar na chegada (Klaus 19/12): peças com a mesma medida de corte, espessura e cor servem em qualquer móvel; a lista diz quantas vão para cada um
  const separa = []; pecas.forEach(x => { const a = Math.max(x.cL, x.cC), b = Math.min(x.cL, x.cC); let g = separa.find(s => s.esp === x.esp && s.cor === x.corTxt && s.a === a && s.b === b); if (!g) separa.push(g = { esp: x.esp, cor: x.corTxt, a, b, qtd: 0, por: {}, ids: [], nomes: [] }); g.qtd += x.qtd; g.por[x.movel] = (g.por[x.movel] || 0) + x.qtd; g.ids.push(x.id); if (!g.nomes.includes(x.nome)) g.nomes.push(x.nome); });
  separa.sort((p, q) => q.esp - p.esp || String(p.cor).localeCompare(String(q.cor)) || q.a - p.a || q.b - p.b);
  // a mesma cor com nome ou marca diferente não junta: avisa, porque pode ser só digitação diferente
  const quase = []; cores.forEach((c, i) => cores.slice(i + 1).forEach(d => { if (c.tipo === 'Branco' && d.tipo === 'Branco' && c.txt !== d.txt) quase.push([c.txt, d.txt]); }));
  const nomes = {}; projs.forEach(x => { nomes[x.letra] = String(x.p.nome || '').trim() || 'Móvel sem nome'; });   // nome do móvel de cada letra (Klaus 27/12): vai ao lado do código na tela e nos PDFs
  return { nomes, separa, quase, projs, pecas, ferragens: F, fita, chapas, sep, jun, tSep, tJun, nSep: soma(sep), nJun: soma(jun), economia: soma(sep) - soma(jun), chapaDiferente: difCh, cores: cores.map(c => ({ txt: c.txt, tipo: c.tipo })) };
}
// Medidas de dentro (Klaus 22/12): cada espaço aberto ou atrás de porta, separado por prateleira e por divisória, com a altura livre
function vaosDe(r) {
  const out = [];
  (r.andares || []).forEach(a => {
    if (a.tipo !== 'vao' && a.tipo !== 'portas' || r.bau && r.bau.a === a) return;
    const porta = a.tipo === 'portas', col = colDe(r.p, a), q = (r.nichos || []).find(x => x.andar === a), pi = (r.pints || []).find(x => x.andar === a), cab = !!(r.cabs || []).find(x => x.andar === a);
    const add = (x, larg, y0, y1, extra) => out.push(Object.assign({ a, col, porta, cab, x, larg: r1(larg), y0, y1, alt: r1(y1 - y0) }, extra || {}));
    if (q) { let x = q.x0; q.cols.forEach((c, i) => { add(x, c, a.y0, a.y0 + a.hh, { lado: i + 1, lados: q.cols.length }); x += c + r.t; }); }
    else if (pi) [pi.yb || a.y0].concat(pi.ys.map(y => y + r.t)).forEach((y0, k) => add(a.x0, a.w, y0, k < pi.ys.length ? pi.ys[k] : a.y1, { prat: true }));
    else { const gi = (r.gis || []).find(k => k.andar === a), y0 = gi ? (gi.prat ? gi.prat.y + r.t : gi.y0 + gi.hg) : a.y0;   // com gaveteiro interno: só o espaço em cima dele
      if (a.y0 + a.hh - y0 > 50) add(a.x0, a.w, y0, a.y0 + a.hh); }
  });
  return out;
}
// Tabela "Medidas das gavetas e dos vãos": de cima para baixo, da esquerda para a direita. Vale para o móvel de 1 caixa e para o conjunto de módulos
function medidasDentro(R) {
  const gav = [], vaos = [];
  (R.mods || [R]).forEach(r => {
    const nC = r.nCol || 1, md = R.mods ? r.mod.nome + ': ' : '', t = r.t, onde = c => nC > 1 ? `, coluna ${c + 1}` : '';
    const pos = d => d.y0, porCol = Array.from({ length: nC }, () => []);
    (r.gav || []).forEach(g => g.gavs.forEach(d => porCol[colDe(r.p, g.andar)].push({ d, g })));
    porCol.forEach((l, c) => { l.sort((a, b) => Math.abs(pos(b.d) - pos(a.d)) > 1 ? pos(b.d) - pos(a.d) : a.d.col - b.d.col).forEach(({ d, g }, i) => {
      const alt = d.bh - Math.max(0, d.fg.y + d.fg.er), dist = x => Math.abs(x.L - Math.max(d.fw, d.fh)) + Math.abs(x.C - Math.min(d.fw, d.fh)), pc = d.sem ? null : r.pecas.filter(x => (x.cod === 'frente' || x.cod === 'gfi') && dist(x) < 2.2).sort((x, y) => dist(x) - dist(y))[0];   // a mais parecida: há gavetas com 1 mm de diferença
      gav.push({ nome: `${md}Gaveta ${i + 1}${onde(c)}${l.length > 1 && !i ? ' (a de cima)' : l.length > 1 && i === l.length - 1 ? ' (a de baixo)' : ''}`, id: pc ? pc.id : '', frente: d.sem ? null : [r1(d.fw), r1(d.fh)], dentro: [r1(d.bw - 2 * t), r1((d.cl || d.cor) - (d.cavT ? 1 : 2) * t), r1(alt)] }); }); });
    const vs = vaosDe(r); for (let c = 0; c < nC; c++) vs.filter(v => v.col === c).sort((a, b) => Math.abs(b.y0 - a.y0) > 1 ? b.y0 - a.y0 : a.x - b.x).forEach((v, i, l) =>
      vaos.push({ nome: `${md}Vão ${i + 1}${onde(c)}${l.length > 1 && !i ? ' (o de cima)' : l.length > 1 && i === l.length - 1 ? ' (o de baixo)' : ''}${v.porta ? ', atrás da porta' : ''}${v.cab ? ', com cabideiro' : ''}`, larg: v.larg, alt: v.alt }));
  });
  return { gav, vaos };
}

// cor de cada peça no plano de corte: vizinhas de número ficam com cores bem diferentes (P08 e P10 saíam iguais)
function matiz(id) { const m = /^(?:([A-Z]+)-)?P?(\d+)/.exec(String(id)) || []; return Math.round((+(m[2] || 0) * 137.5 + (m[1] ? (m[1].charCodeAt(0) - 64) * 23 : 0)) % 360); }
// onde fica cada caixa, olhando o móvel de frente (x da esquerda, y do chão, mm): usado no texto e na imagem para IA
function posicoes(R) {
  const p = R.p, out = [], add = (r, x, y, onde) => out.push({ r, x, y, onde }), nm = r => r.mod.nome.replace(/^\d+\. /, '').toLowerCase();
  const lay = R.layout || (p.parede && p.parede.L || p.pilha && p.pilha.pe ? [].concat(...Array.from({ length: R.nPil || R.mods[0].mod.qtd || 1 }, (_, c) => R.mods.map((r, k) => ({ torre: c, nivel: k, r })))) : null), mz = p.kit && R.mods.find(m => m.mesaFix);
  if (R.pos) R.pos.forEach(q => add(q.r, q.x, q.y, `"${q.r.mod.nome}", a ${r1(q.x / 10)} cm da parede da esquerda e a ${r1(q.y / 10)} cm do chão`.replace(/\.(\d)/g, ',$1')));
  else if (lay) { const alt = {}, L = R.mods[0].p.L; lay.forEach(e => { if (e.torre === 0) alt[e.nivel] = e.r.p.A; }); const nT = Math.max(...lay.map(e => e.torre)) + 1, nN = Object.keys(alt).length;
    lay.forEach(e => add(e.r, e.torre * L, Object.keys(alt).filter(k => +k < e.nivel).reduce((s, k) => s + alt[k], 0), `${nT > 1 ? `${e.torre + 1}ª torre a partir da esquerda, ` : ''}${e.nivel + 1}º andar${e.nivel === 0 ? ' (o de baixo)' : e.nivel === nN - 1 ? ' (o de cima)' : ''}`)); }
  else if (mz && R.mods.every(m => m.mesaFix || m.p.opt.baixoEm)) { const m0 = Math.min(...R.mods.map(m => m.mesaFix ? m.mesaFix.baixo : m.p.opt.baixoEm)); R.mods.forEach(m => { const b = m.mesaFix ? m.mesaFix.baixo : m.p.opt.baixoEm; add(m, 0, b - m0, `"${nm(m)}", presa na parede com a parte de baixo a ${Math.round(b / 10)} cm do chão`); }); }
  else { let off = 0; const g = p.kit ? 150 : 0; R.mods.forEach(m => { for (let q = 0; q < (m.mod.qtd || 1); q++) { add(m, off, 0, p.kit ? `"${nm(m)}"` : `${out.length + 1}ª a partir da esquerda, encostada na vizinha`); off += m.p.L + g; } }); }
  out.solto = !!p.kit; out.semTot = out.solto && !mz; out.tot = { L: Math.max(...out.map(q => q.x + q.r.p.L)) - Math.min(...out.map(q => q.x)), A: Math.max(...out.map(q => q.y + q.r.p.A)), P: p.estante ? p.estante.prof : Math.max(...out.map(q => q.r.p.P)) };
  return out;
}
const API = { FOLGA, totalChapas, somaChapas, posicoes,  LED, LED_Y, ferrLed, EST, EST_LIM, EST_NOMES, EST_FIOS, EST_GAVS, estanteBaixo, estanteFundo, estanteFundoDe, estanteGavetas, estanteConta, estanteAlertas, matiz, codigosDoProjeto, fundoGavDe, fundoDesce, FG_ESPS, FG_NOMES, FG_DESCE, realEsp, medirCampos, medidasOk, aplicarMedidas, assinarMedidas, limparMedidas, medidasFora, vaosDe, medidasDentro, porPeso, gavTam, NICHO_TAM, arranjo, arranjar, GAV_MIN_H, fundoForro, fitaMinDe, ajustaFita, fundoFitado, ESP_FORRO, parafTamp, FORRO_REC, espelhar, calcCliente, MARCAS, TIPOS_COR, coresDe, corTxt, corK, corResumo, CORR_FICHAS, corrDe, corrVelha, corrNova, folgaTras, profForno, usoSobra, chapaDe, mmChapa, CHAPAS, verificar, ehMulti, emTorres, nTorres, nomeTorre, torresAjustar, abrirMod, dividir, padrao, calcular, calcProjeto, ajustarPilha, ajustarParede, divParede, planoCorte, rolosFita, veioDe, CHAPA, modulosDe, diferencas, nomeAndar, pos, nPar, nCad, compra, CORREDICAS, ajustaTira, cavaDe, CAVA_CANAL };
if (typeof module !== 'undefined') module.exports = API; else root.MOVEL = API;
})(this);
