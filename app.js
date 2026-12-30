{
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ajudaBt = id => `<button class="lnk ajb" data-ajuda="${id}" title="Entenda">Entenda</button>`;   // abre a pergunta certa da Ajuda (ajuda.js)
const manualBt = (id, t) => `<button class="lnk ajb" data-manual="${id}">${t || 'Ver no manual'}</button>`;   // abre o assunto no manual do usuário (manual.js)
const nf = v => String(Math.round(v * 10) / 10).replace('.', ',');
const KEY = 'csm_projetos_v1', KEY_AT = 'csm_atual_v1';
const TRAVA = ['aprovado', 'cortado', 'montado'];
let SEG = null, IMPACTO = null;   // trava de segurança (seguranca.js) e partes em que a última mudança mexeu
let p, r, R, anterior = null, mudou = [], abertos = new Set(), aba = 'pecas';

// ---------- armazenamento ----------
function todos() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
const CAMPOS = ['L', 'A', 'P', 'opt', 'andares', 'colL'];
const multi = () => MOVEL.ehMulti(p);
function guardarMod() { if (!p.modulos) return; const m = p.modulos[p.mi || 0]; CAMPOS.forEach(k => { if (p[k] === undefined) delete m[k]; else m[k] = JSON.parse(JSON.stringify(p[k])); }); }
function carregarMod(k) { const m = p.modulos[k]; p.mi = k; CAMPOS.forEach(c => { if (m[c] === undefined) delete p[c]; else p[c] = JSON.parse(JSON.stringify(m[c])); }); }
let CLIENTE = false;
// janela só do desenho (Klaus 17/12: no computador, um monitor com o desenho e o outro com os dados)
const JANELA = /[?&]janela=1/.test(location.search);
function salvar() { if (CLIENTE || JANELA) return; guardarMod(); try { const t = todos(), ant = t[p.id], sem = x => JSON.stringify(Object.assign({}, x, { atualizado: 0 })); if (!ant || sem(ant) !== sem(p)) p.atualizado = Date.now(); else p.atualizado = ant.atualizado; t[p.id] = p; if (p.par && p.par.papel === 'original' && t[p.par.id]) t[p.par.id] = refazEspelho(p, t[p.par.id]); localStorage.setItem(KEY, JSON.stringify(t)); localStorage.setItem(KEY_AT, p.id); } catch (e) { } }
function novoId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function carregar() {
  const t = todos(); let id = null; try { id = localStorage.getItem(KEY_AT); } catch (e) { }
  if (id && t[id]) return t[id];
  const x = MOVEL.padrao(); x.id = novoId(); x.historico = []; return x;
}
function toast(m, ms) { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', ms || 2600); }

// ---------- formulário ----------
function preencher() {
  $('#nome').value = p.nome; $('#ambiente').value = p.ambiente; $('#status').value = p.status;
  $('#L').value = p.L / 10; $('#A').value = p.A / 10; $('#P').value = p.P / 10;
  document.querySelectorAll('[data-c]').forEach(i => { const [a, b] = i.dataset.c.split('.'); i.value = p[a][b] || ''; });
  { const d = document.getElementById('dadosPC'); if (d && !(p.prof && p.prof.nome) && !(p.cli && p.cli.nome)) d.open = true; }   // aberto enquanto não tiver nome, para ninguém deixar de ver
}
let pilha = [];
// rodapé da casa informado (Klaus 19/12): móvel no chão encostado na parede passa a ir sobre a base solta, recuada do rodapé; a altura do móvel não muda
function baseAuto(o) {
  const rc = o.rodCasa || {}; if (!(rc.h > 0) || o.rodizio.usa || o.parede || o.costas || o._abaixo) return;
  if (o.baseSolta && o.baseSolta.usa) { if (o.baseSolta.h < rc.h + 5) { o.baseSolta.h = rc.h + 10; toast(`A base solta subiu para ${nf(o.baseSolta.h / 10)} cm, para passar por cima do rodapé da casa.`); } return; }
  const rp = o.rodape && o.rodape.usa;
  o.baseSolta = { usa: true, h: Math.max(rp ? o.rodape.h : 100, rc.h + 10), recuo: rp ? o.rodape.recuo : 30 };
  if (o.rodape) o.rodape.usa = false;
  toast(`Tem rodapé na parede: o móvel vai sobre uma base solta de ${nf(o.baseSolta.h / 10)} cm, toda fitada, e encosta na parede. A altura do móvel não muda.`);
}
function mudar(fn) { pilha.push(JSON.stringify(p)); if (pilha.length > 60) pilha.shift(); fn(); atualizar(true); }
function desfazer() { if (!pilha.length) return; p = JSON.parse(pilha.pop()); preencher(); atualizar(true); toast('Desfeito.'); }

function aereoTodos(v) {
  const f = o => { o.parede = v; if (v) { o.portaCheia = true; o.rodizio.usa = false; if (o.rodape) o.rodape.usa = false; if (o.fundo.esp < 15 || o.fundo.tipo !== 'embutido') o.fundo = { tipo: 'embutido', esp: 15 }; } };
  f(p.opt); if (p.modulos) p.modulos.forEach(m => m.opt && f(m.opt));
}
const htmlAereo = () => `<label class="chk"><input type="checkbox" data-aereo="1" ${p.opt.parede ? 'checked' : ''}> <b>Móvel aéreo (preso na parede)</b> <span class="hint">sem rodízio e sem rodapé, fundo de 15 mm parafusado, parafusos e buchas para a parede</span></label>`;
function htmlModulos() {
  const el = $('#modulos'); if (!el) return;
  if (p.estante) { htmlEstante(el); return; }
  htmlModulos2(el); el.insertAdjacentHTML('afterbegin', htmlAereo());
}
function htmlModulos2(el) {
  if (!multi()) {
    const nc = (p.colL && p.colL.length) || 1, ops = nc > 1 ? [1, nc] : [1, 2, 3, 4];
    el.innerHTML = `<div class="parede"><div class="row2"><div><label>Fazer em módulos lado a lado</label><select data-divn="1">${ops.map(v => `<option value="${v}">${v === 1 ? '1 (móvel inteiro)' : v + ' módulos' + (nc > 1 ? ' (1 por coluna)' : ' de ' + nf(Math.floor(p.L / v) / 10) + ' cm')}</option>`).join('')}</select></div>
      <div class="hint" style="align-self:end">Cada módulo é uma caixa: mais fácil de produzir, levar, subir no elevador e montar. Gasta um pouco mais de MDF (uma lateral a mais em cada união).</div></div>
      <button class="lnk" data-modadd="1">Ou monte módulos diferentes (um em cima do outro, ou lado a lado)</button></div>`;
    return;
  }
  const mi = p.mi || 0, m = p.modulos[mi];
  if (MOVEL.emTorres(p)) {
    const T = MOVEL.nTorres(p), a0 = p.andares[0] || {};
    const uso = a0.tipo !== 'portas' ? 'outro' : a0.gi ? 'g' + a0.gi : a0.cab ? 'cab' + (a0.pint || 0) : a0.pint ? 'p' + a0.pint : 'vazio';
    const usos = [['g3', 'Gaveteiro: 3 gavetas'], ['g4', 'Gaveteiro: 4 gavetas'], ['g5', 'Gaveteiro: 5 gavetas'], ['cab0', 'Cabideiro (vão aberto)'], ['cab1', 'Cabideiro com 1 prateleira em cima'], ...[1, 2, 3, 4, 5, 6].map(v => ['p' + v, `Prateleiras: ${v}`]), ['vazio', 'Vazio (sem prateleira)'], ...(uso === 'outro' ? [['outro', 'Outro (montado nos andares abaixo)']] : [])];
    let h = '<div class="torres">';
    for (let j = 0; j < T; j++) {
      const ks = p.modulos.map((x, k) => k).filter(k => p.modulos[k].torre === j).sort((a, b) => p.modulos[b].nivel - p.modulos[a].nivel);
      h += `<div class="torre"><b>${MOVEL.nomeTorre(j)}</b>${ks.map(k => `<button class="chip ${k === mi ? 'on' : ''}" data-modk="${k}">${esc(p.modulos[k].nome || 'Módulo')}</button>`).join('')}</div>`;
    }
    h += '</div>';
    h += `<div class="row2"><div><label>Este módulo (${MOVEL.nomeTorre(m.torre)}, andar ${m.nivel + 1}) é</label><select data-uso="1">${usos.map(([v, l]) => `<option value="${v}" ${v === uso ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div><label>Nome</label><input data-modnome="1" value="${esc(m.nome || '')}"></div></div>
      <div class="modbar">${T > 1 ? '<button class="lnk" data-modcopy="1">Usar este conteúdo nas outras portas, no mesmo andar</button>' : ''}<span class="hint">Altura, largura e fundo são iguais em todas as portas do mesmo andar (fica harmonioso). O que vai dentro de cada módulo é livre.</span></div>`;
    el.innerHTML = h + htmlParede(); return;
  }
  el.innerHTML = `<div class="modbar">${p.modulos.map((x, k) => `<button class="chip ${k === mi ? 'on' : ''}" data-modk="${k}">${k + 1}. ${esc(x.nome || 'Módulo ' + (k + 1))}${(x.qtd || 1) > 1 ? ' × ' + x.qtd : ''}</button>`).join('')}<button class="chip" data-modadd="1">+ Módulo</button></div>
    <div class="row"><div><label>Nome deste módulo</label><input data-modnome="1" value="${esc(m.nome || '')}"></div><div><label>Quantos iguais</label><select data-modqtd="1" ${p.parede && p.parede.L ? 'disabled title="Vem da parede"' : ''}>${[1, 2, 3, 4, 5, 6].map(v => `<option value="${v}" ${(m.qtd || 1) === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
    <div class="modbar"><button class="lnk" data-moddup="1">Duplicar este módulo</button><button class="lnk" data-modrm="1">Remover este módulo</button><span class="hint">As medidas abaixo são deste módulo. Os 3 documentos saem com todos os módulos juntos.</span></div>` + htmlParede();
}
// ---------- estante da sala (Klaus 24/12) ----------
// base: a mesma nos 3 módulos. Quem manda é a caixa de baixo que está aberta ou, se a aberta é de cima, a primeira de baixo (igual ao MOVEL.ajustarPilha)
const estBase = () => { const m = p.modulos[p.mi || 0]; return m.parte === 'baixo' ? p.opt : p.modulos.find(x => x.parte === 'baixo').opt; };
function htmlEstante(el) {
  const e = p.estante, mi = p.mi || 0, c = MOVEL.estanteConta(p), o = estBase(), rc = o.rodCasa || { h: 0, e: 0 }, led = e.led || {}, L = MOVEL.EST_LIM;
  const num = (k, l, v, extra) => `<div><label>${l}</label><input data-est="${k}" type="number" step="0.1" value="${nf(v / 10).replace(',', '.')}" ${extra || ''}></div>`, seg = (k, ops, cur) => `<div class="seg">${ops.map(([v, l]) => `<button data-estb="${k}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const partes = { cima: 2, meio: 1, baixo: 0 };
  el.innerHTML = `<div class="parede estante"><h4>Estante da sala: 1 projeto, 3 módulos</h4>
    <p class="hint">Toque numa parte para abrir e mudar o que tem dentro. O desenho mostra sempre o móvel inteiro.</p>
    <div class="torres">${c.ordem.map(g => `<div class="torre"><b>${MOVEL.EST_NOMES[g]}</b>${p.modulos.map((m, k) => k).filter(k => p.modulos[k].grupo === g).sort((a, b) => partes[p.modulos[b].parte] - partes[p.modulos[a].parte]).map(k => `<button class="chip ${k === mi ? 'on' : ''}" data-modk="${k}">${esc(p.modulos[k].nome.replace(/^[^,]*, /, ''))}</button>`).join('')}</div>`).join('')}</div>
    <h4>Alturas</h4>
    <div class="row2">${num('buffet', 'Altura do buffet, do chão até em cima (cm)', e.buffet)}${num('nicho', 'Nicho do café, vão livre (cm)', e.nicho)}</div>
    <p class="hint">O buffet já conta a base e comanda o resto: a linha dele é a mesma nos 3 módulos. No café, as portas de cima pegam a sobra.</p>
    <h4>TV</h4>
    <p class="hint"><b>Digite o vão, não a TV.</b> Meça o aparelho e some a folga que você quer nos lados e em cima. O app não desconta mais nada aqui.</p>
    <div class="row">${num('tvL', 'Largura do vão da TV (cm)', e.tvL, `min="${L.tvL[0] / 10}" max="${L.tvL[1] / 10}"`)}${num('tvA', 'Altura do vão da TV (cm)', e.tvA, `min="${L.tvA[0] / 10}"`)}${num('equip', 'Nicho dos aparelhos (cm)', e.equip)}</div>
    <p class="hint">Vão de ${nf(L.tvL[0] / 10)} a ${nf(L.tvL[1] / 10)} cm. O que sobra em cima vira o nicho dividido em 2 (hoje, ${nf(c.nichoA / 10)} cm por fora). Os 2 módulos dos lados ficam com ${nf(c.lado / 10)} cm cada.</p>
    <h4>Cristaleira</h4>${seg('vidro', [['cima', 'MDF embaixo e vidro em cima'], ['tudo', 'Toda de vidro']], e.vidro)}
    <h4>Fechamento das caixas</h4>${seg('encontro', FECHA, fechaDe(p.opt))}
    <p class="hint">${{ dentro: 'O tampo e a base de todas as caixas ficam entre as laterais. As laterais vão inteiras, e de lado a coluna fica lisa, sem ponta de chapa.', fora: 'Hoje o tampo e a base vão de ponta a ponta: de lado, aparecem as pontas das duas chapas em cada emenda. Toque em <b>Por dentro</b> para esconder.', meio: 'Hoje o tampo vai por cima das laterais e a base fica entre elas: na emenda, um fica diferente do outro. Toque em <b>Por dentro</b> para acertar.' }[fechaDe(p.opt)]} O tamanho da estante e os vãos não mudam: mudam as laterais, os tampos e as bases.</p>
    <h4>Fundo das caixas de baixo</h4>${seg('fundoB', [['grosso', `Por dentro, ${p.opt.t >= 18 ? 18 : 15} mm`], ['fino', 'Por dentro, 9 mm'], ['fora', 'Por trás, 6 mm']], MOVEL.estanteFundoDe(p))}
    <p class="hint">${{ grosso: 'O fundo fica dentro da caixa, entre as laterais, o tampo e a base, igual ao das caixas de cima. Dá para prender com parafuso ou com cantoneira.', fino: 'O fundo fica dentro da caixa, mas só se prende com cantoneira: em chapa de 9 mm, o parafuso pela borda racha a madeira.', fora: 'Hoje o fundo é uma chapa fina presa por trás: de lado aparece a borda dela. Toque em <b>Por dentro</b> para trocar.' }[MOVEL.estanteFundoDe(p)]} O tamanho de fora não muda.</p>
    <h4>Embaixo, atrás das portas</h4>
    ${[['cafe', 'gavCafe', 'Café'], ['cris', 'gavCris', 'Cristaleira']].map(([g, k, l]) => { const v = (MOVEL.estanteBaixo(p, g) || {}).gi || 0, ops = MOVEL.EST_GAVS.concat(MOVEL.EST_GAVS.includes(v) ? [] : v).sort((a, b) => a - b); return `<label>${l}</label>${seg(k, ops.map(q => [q, q ? q + (q > 1 ? ' gavetas' : ' gaveta') : 'Prateleira']), v)}`; }).join('')}
    ${['cafe', 'cris'].some(g => (MOVEL.estanteBaixo(p, g) || {}).gi) ? `<label>Corrediça das gavetas</label>${seg('corrE', Object.keys(MOVEL.CORR_FICHAS).map(k => [k, MOVEL.CORR_FICHAS[k].nome]), p.opt.corredica.ficha || (MOVEL.corrDe(p.opt).tipo === 'oculta' ? 'oculta' : 'tele'))}
    <p class="hint">As gavetas vão num caixote próprio, montado fora e encaixado no vão. Ele fica 3 cm afastado de cada lateral, para a gaveta abrir sem bater na porta nem na dobradiça${led.usa ? `, e ${nf(MOVEL.EST_FIOS / 10)} cm afastado do fundo, para os fios do LED passarem` : ''}. Folga e marca da corrediça ficam em Opções.${e.vidro === 'tudo' && (MOVEL.estanteBaixo(p, 'cris') || {}).gi ? ' Na cristaleira toda de vidro, as gavetas aparecem pelo vidro e a parte de baixo fica sem LED.' : ''}</p>` : ''}
    <h4>Espaço na sala</h4>
    <div class="row">${num('larg', 'Largura (cm)', e.larg)}${num('alt', 'Altura até o teto (cm)', e.alt)}${num('prof', 'Profundidade com as portas (cm)', e.prof)}</div>
    ${htmlFolga(e.folgaL, e.folgaT, 'est', 'folgaU', 'folgaT', e.larg, e.alt)}
    <label>Tem parede encostada do lado?</label>${seg('par', [['ambos', 'Dos dois lados'], ['esq', 'Só à esquerda'], ['dir', 'Só à direita'], ['nao', 'Lados livres']], e.par)}
    <label>Ordem dos módulos</label>${seg('inv', [[false, 'Café à esquerda'], [true, 'Café à direita']], !!e.inv)}
    <h4>Rodapé da casa</h4>
    <div class="row">${num('rch', 'Altura (cm)', rc.h)}${num('rce', 'Espessura (cm)', rc.e)}${o.baseSolta && o.baseSolta.usa ? num('bsh', 'Base solta do móvel (cm)', o.baseSolta.h) : ''}</div>
    <p class="hint">${o.baseSolta && o.baseSolta.usa ? 'As 3 caixas de baixo vão sobre uma base solta, recuada do rodapé da casa. Assim a estante encosta na parede atrás e dos lados.' : 'Com rodapé na parede, o app põe as 3 caixas de baixo sobre uma base solta e recuada, para a estante encostar na parede.'} Sem rodapé na sala, deixe 0. Para trocar a base, abra uma parte de baixo e veja "Base do móvel".</p>
    <h4>LED</h4>${seg('led', [['rasgo', 'Embutido, com rasgo na chapa'], ['sobrepor', 'De sobrepor, sem rasgo'], ['nao', 'Sem LED']], led.usa ? led.modo : 'nao')}
    ${led.usa ? `<div class="row">${led.modo === 'rasgo' ? `<div><label>Largura do rasgo (mm)</label><input data-est="ledL" type="number" step="0.5" value="${led.larg}"></div><div><label>Fundura do rasgo (mm)</label><input data-est="ledP" type="number" step="0.5" value="${led.prof}"></div>` : ''}<div><label>Fita (W por metro)</label><input data-est="ledW" type="number" step="0.1" value="${led.wm}"></div></div>
    <p class="hint">${led.modo === 'rasgo' ? 'Compre o perfil antes e digite a medida dele aqui: cada marca é diferente. ' : ''}A lista de compras traz perfil, fita, fonte, interruptor e fio.</p>` : ''}</div>`;
}
const EST_FAIXA = { buffet: [500, 1200], nicho: [200, 1200], tvL: [800, 2600], tvA: [500, 1800], equip: [120, 500], larg: [2000, 6000], alt: [1800, 3500], prof: [300, 700], folgaT: [0, 400] };
function estMuda(k, v) {   // v na unidade da tela
  const e = p.estante, mm = Math.round(v * 10), o = estBase();
  if (k === 'ledL') e.led.larg = Math.max(6, Math.min(30, v)); else if (k === 'ledP') e.led.prof = Math.max(3, Math.min(20, v)); else if (k === 'ledW') e.led.wm = Math.max(2, Math.min(30, v));
  else if (k === 'rch' || k === 'rce') { o.rodCasa = Object.assign({ h: 0, e: 0 }, o.rodCasa, { [k === 'rch' ? 'h' : 'e']: Math.max(0, mm) }); const x = Object.assign({}, o, { _abaixo: false }); baseAuto(x); o.baseSolta = x.baseSolta; }
  else if (k === 'bsh') o.baseSolta.h = Math.max(50, Math.min(250, mm));
  else if (k === 'folgaU') e.folgaL = Math.max(0, Math.min(200, 2 * mm));
  else if (EST_FAIXA[k]) e[k] = Math.max(EST_FAIXA[k][0], Math.min(EST_FAIXA[k][1], mm));
}
// a medida é exata ou já tem folga? (Klaus 25/12) A mesma pergunta na estante e em todo móvel encaixado na parede. fL = folga dos 2 lados somada
function htmlFolga(fL, fT, attr, kL, kT, larg, alt) {
  const com = fL > 0 || fT > 0, c = v => nf(v / 10), inp = (k, l, v) => `<div><label>${l}</label><input data-${attr}="${k}" type="number" step="0.1" min="0" value="${c(v).replace(',', '.')}"></div>`;
  const fica = [larg ? c(larg - fL) + ' cm de largura' : '', alt ? c(alt - fT) + ' cm de altura' : ''].filter(Boolean).join(' e ');
  return `<label>A medida que você digitou é exata? ${ajudaBt('folga')}</label><div class="seg"><button data-folga="com" class="${com ? 'on' : ''}">É exata: aplicar folga de segurança</button><button data-folga="sem" class="${com ? '' : 'on'}">Já tem folga: não descontar</button></div>
    ${com ? `<p class="hint"><b>Digite a medida exata, sem descontar nada.</b> Meça a largura em 3 alturas e o teto em 3 pontos, e use a menor. O app desconta ${c(fL / 2)} cm de cada lado e ${c(fT)} cm no teto.${fica ? ` O móvel fica com ${fica}.` : ''}</p><div class="row2">${inp(kL, 'Folga de cada lado (cm)', fL / 2)}${inp(kT, 'Folga no teto (cm)', fT)}</div>`
    : `<p class="hint"><b>O app não desconta nada.</b>${fica ? ` O móvel fica com ${fica}.` : ''} Use só se você já tirou a folga ao medir. Se digitou a medida exata da parede, escolha a outra opção, senão o móvel pode não entrar.</p>`}`;
}
function htmlParede() {
  if (!p.parede && !p.pilha) return `<div class="modbar"><button class="lnk" data-pwon="1">Encaixar na parede e no teto</button><span class="hint">Você mede a parede e o pé-direito; o app divide em módulos iguais e acerta a altura do módulo de cima.</span></div>`;
  const pw = p.parede || { L: 0, folga: MOVEL.FOLGA.lados, n: 0, larg: 0 }, pl = p.pilha || { pe: 0, folga: MOVEL.FOLGA.teto, tira: false, ajusta: p.modulos.length - 1 };
  const cm = v => v ? nf(v / 10) : '', livre = (pw.L || 0) - (pw.folga || 0);
  const opN = [0, 1, 2, 3, 4, 5, 6].map(n => { const d = pw.L ? MOVEL.divParede(pw.L, pw.folga, n) : null; const lbl = n === 0 ? 'Automático' + (d ? ` (${d.n} de ${nf(d.L / 10)} cm)` : '') : `${n} de ${d ? nf(d.L / 10) : '?'} cm`; return `<option value="${n}" ${(pw.n || 0) === n ? 'selected' : ''} ${n && d && (d.L < 400 || d.L > 1200) ? 'disabled' : ''}>${lbl}</option>`; }).join('');
  const sel = (k, vals, cur) => `<select data-pw="${k}">${vals.map(([v, l]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const mods = R && R.mods ? R.mods : [], alto = mods.reduce((s, x) => s + x.p.A, 0);
  return `<div class="parede"><h4>Parede e teto</h4>
    <div class="row"><div><label>Largura total: parede ou vão (cm)</label><input data-pw="L" type="number" step="0.1" value="${cm(pw.L)}" placeholder="ex.: 250"></div>
      <div><label>Pé-direito, do chão ao teto (cm)</label><input data-pw="pe" type="number" step="0.1" value="${cm(pl.pe)}" placeholder="ex.: 254"></div></div>
    ${htmlFolga(pw.folga, pl.folga, 'pw', 'folgaU', 'pfolga', pw.larg ? 0 : pw.L, pl.pe)}
    <div class="row2"><div><label>Módulos lado a lado</label><select data-pw="n">${opN}</select></div>
      <div><label>Largura de cada módulo (cm)</label><input data-pw="larg" type="number" step="0.1" placeholder="dividir a parede" value="${cm(pw.larg)}"></div></div>
    <p class="hint">Deixe a largura vazia para dividir a parede em partes iguais. Ou escreva, por exemplo, 90: o app usa módulos de 90 cm e mostra a sobra.</p>
    <div class="row2"><div><label>Fechar a folga do teto com tira de MDF</label>${sel('tira', [[0, 'Não (deixar a fresta)'], [1, 'Sim (tira na frente)']], pl.tira ? 1 : 0)}</div>
      <div><label>Módulo que se ajusta ao teto</label>${sel('ajusta', MOVEL.emTorres(p) ? p.modulos.filter(m => m.torre === 0).sort((a, b) => a.nivel - b.nivel).map(m => [m.nivel, 'Andar ' + (m.nivel + 1) + ' (' + m.nome + ')']) : p.modulos.map((m, k) => [k, m.nome || 'Módulo ' + (k + 1)]), pl.ajusta || 0)}</div></div>
    ${p.modulos.length >= 3 ? `<div class="row2"><div><label>Porta alta (até 2,20 m)</label>${sel('alta', [[0, 'Não: cada módulo com a sua porta'], [2, MOVEL.emTorres(p) ? 'Sim: uma porta para os 2 módulos de baixo' : `Sim: cobre ${esc(p.modulos[0].nome)} e ${esc(p.modulos[1].nome)}`]], pl.alta || 0)}</div><div class="hint" style="align-self:end">Uma porta só na frente dos 2 módulos de baixo. Fica mais bonita e passa em qualquer porta de apartamento e elevador. O de cima tem porta própria.</div></div>` : ''}
    <p class="hint">Ex.: pé-direito 254. Folga de 4 cm com tira, ou suba o maleiro e deixe só 2 cm. ${mods.length && pl.pe ? `Hoje: ${mods.map(x => esc(x.mod.nome) + ' ' + nf(x.p.A / 10)).join(' + ')} = ${nf(alto / 10)} cm de altura.` : ''}</p>
    <button class="lnk" data-pwoff="1">Não encaixar (medidas livres)</button></div>`;
}
// arranjo pronto de gavetas e nicho (Klaus 22/12): quantas gavetas, tamanho delas e onde fica o nicho. Vale para toda coluna só de gavetas (com ou sem 1 nicho)
function icArr(w, pos, fN) {   // desenho pequeno da coluna, de cima para baixo; nicho em laranja
  const sw = w.reduce((s, x) => s + x, 0), l = w.map(x => [x, 0]); if (pos >= 0) l.splice(pos, 0, [sw * fN / (1 - fN), 1]);
  const tot = l.reduce((s, x) => s + x[0], 0); let y = 2;
  return `<svg width="40" height="54" viewBox="0 0 40 54" aria-hidden="true">${l.map(([x, k]) => { const h = 50 * x / tot, q = `<rect x="3" y="${y.toFixed(1)}" width="34" height="${h.toFixed(1)}" fill="${k ? '#fcd9a5' : '#fff'}" stroke="#1f2a44" stroke-width="1.6"/>${k ? '' : `<circle cx="20" cy="${(y + h / 2).toFixed(1)}" r="1.7" fill="#1f2a44"/>`}`; y += h; return q; }).join('')}</svg>`;
}
function htmlArranjo(c) {
  const q = MOVEL.arranjo(p, c); if (!q) return '';
  const ts = MOVEL.gavTam(q.n), NT = MOVEL.NICHO_TAM, fN = (NT.find(x => x[0] === q.nicho) || NT[2])[2], w = q.w;
  const bt = (k, v, on, ic, l) => `<button class="comic${on ? ' on' : ''}" data-arr="${c}|${k}|${v}">${ic}<span>${l}</span></button>`, b0 = (k, v, on, l) => `<button class="${on ? 'on' : ''}" data-arr="${c}|${k}|${v}">${l}</button>`;
  const lpos = i => i === 0 ? 'Em cima' : i === q.n ? 'Embaixo' : `No meio, abaixo da ${i}ª`;
  return `<div class="arranjo"><b>Gavetas e nicho: arranjos prontos</b><p class="hint">A 1ª gaveta é a de cima. O tamanho do móvel não muda: o app reparte a altura e refaz frentes, corrediças e gabaritos.</p>
    <label>Quantas gavetas, uma em cima da outra</label><div class="seg">${[0, 1, 2, 3, 4, 5, 6].map(v => b0('n', v, v === q.n, v || 'Nenhuma (só nicho)')).join('')}</div>
    ${q.n ? '' : `<label>Quantos nichos, um em cima do outro</label><div class="seg">${[1, 2, 3].map(v => b0('nn', v, v === q.nn, v)).join('')}</div>`}
    ${q.n > 1 ? `<label>Tamanho das gavetas</label><div class="seg">${ts.map(t => bt('tam', t.id, t.id === q.tam, icArr(t.w, -1, 0), t.nome)).join('')}</div>` : ''}
    ${q.n ? `<label>Nicho aberto</label><div class="seg">${b0('pos', -1, q.pos < 0, 'Sem nicho (só gavetas)')}${Array.from({ length: q.n + 1 }, (_, i) => bt('pos', i, i === q.pos, icArr(w, i, fN), lpos(i))).join('')}</div>` : ''}
    ${q.n && q.pos >= 0 ? `<label>Tamanho do nicho</label><div class="seg">${NT.map(([id, l, f]) => bt('nicho', id, id === q.nicho, icArr(w, q.pos, f), l)).join('')}</div>` : ''}
    <p class="hint">Quer outra medida? Nos andares, logo abaixo, digite a altura em cm.</p></div>`;
}
function htmlAndares() {
  htmlModulos();
  const nCol = (p.colL && p.colL.length) || 1;
  const nomes = ['esquerda', 'do meio', 'do meio', 'do meio', 'do meio', 'direita'];
  const nomeCol = c => c === 0 ? 'esquerda' : c === nCol - 1 ? 'direita' : nomes[c];
  const linha = (a, i) => {
    let corpo = '';
    if (a.tipo === 'gavetas') {
      const g = r && r.gav.find(x => x.ai === i);
      const opt = (k, vals, cur) => vals.map(([v, l]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`).join('');
      const lin = a.lin || 1;
      corpo = `<div class="row">${a.unica && !a.interno ? '' : `<div><label>Lado a lado</label><select data-a="${i}" data-k="n">${opt('n', [[0, 'Auto'], ...Array.from({ length: 12 }, (_, k) => [k + 1, k + 1])], a.n || 0)}</select></div>`}
        <div><label>${a.unica && !a.interno ? 'Cestos' : 'Empilhadas'}</label><select data-a="${i}" data-k="lin">${opt('lin', [1, 2, 3, 4, 5, 6].map(v => [v, v]), lin)}</select></div>
        <div><label>Altura do andar (cm)</label><input data-a="${i}" data-k="hcm" type="number" step="0.1" placeholder="automático" value="${a.h ? a.h / 10 : ''}"></div></div>`;
      if (g && g.unica) corpo += `<p class="hint">= ${g.nl} cesto${g.nl > 1 ? 's' : ''} atrás de uma frente única. Vão de ${nf(g.cols[0] / 10)} cm de largura e ${g.rows.map(h => nf(h / 10)).filter((v, k, z) => z.indexOf(v) === k).join(' / ')} cm de altura para cada cesto.</p>`;
      else if (g) corpo += `<p class="hint">= ${g.nc * g.nl} gaveta${g.nc * g.nl > 1 ? 's' : ''}: ${g.nc} lado a lado${a.n ? '' : ' (automático)'} × ${g.nl} empilhada${g.nl > 1 ? 's' : ''}. Vãos de ${g.cols.map(c => nf(c / 10)).filter((v, k, z) => z.indexOf(v) === k).join(' / ')} cm de largura e ${g.rows.map(h => nf(h / 10)).filter((v, k, z) => z.indexOf(v) === k).join(' / ')} cm de altura.</p>`;
      const nc = g ? g.nc : (a.n || 1);
      const un = a.unica && !a.interno;
      corpo += `<div class="row2">${un ? '' : `<div><label>Larguras</label><select data-a="${i}" data-k="largOn">${opt('', [[0, 'Iguais (automático)'], [1, 'Escolher cada uma']], a.largOn ? 1 : 0)}</select></div>`}
        <div><label>${un ? 'Altura de cada cesto' : 'Alturas'}</label><select data-a="${i}" data-k="altOn" ${lin < 2 ? 'disabled' : ''}>${opt('', [[0, 'Iguais (automático)'], ...(un || lin < 2 ? [] : MOVEL.gavTam(lin).slice(1).map(t => [t.id, t.nome])), [1, 'Escolher cada uma']], a.altOn ? 1 : a.prop && a.prop.length === lin ? (MOVEL.gavTam(lin).find(t => t.w.every((x, k) => Math.abs(x - a.prop[lin - 1 - k]) < 0.011)) || { id: 0 }).id.toString().replace('iguais', '0') : 0)}</select></div></div>`;
      if (!a.interno) {   // porta-temperos (Klaus 19/12): frente única por fora com os cestos atrás, que saem juntos
        corpo += `<div class="row2"><div><label>Frente</label><select data-a="${i}" data-k="unica">${opt('', [[0, 'Uma frente para cada gaveta'], [1, 'Frente única: porta-temperos (puxa todos os cestos)']], a.unica ? 1 : 0)}</select></div>`
          + (a.unica ? `<div><label>Altura das laterais dos cestos (cm)</label><input data-a="${i}" data-k="hccm" type="number" step="0.1" placeholder="automático" value="${a.hc ? a.hc / 10 : ''}"></div>` : '') + '</div>';
        if (a.unica && lin > 1) corpo += `<div class="row2"><div><label>Corrediças dos cestos</label><select data-a="${i}" data-k="corr">${opt('', [['diag', 'Em diagonal: 1 par, direita embaixo e esquerda em cima (até ~20 kg)'], ['par', 'Um par em cada cesto (mais peso)']], a.corr === 'par' ? 'par' : 'diag')}</select></div></div>`;
        if (a.unica) corpo += `<p class="hint">Porta-temperos: a frente fica por fora, da altura do andar todo, e os ${lin} cesto${lin > 1 ? 's' : ''} ficam presos atrás dela. Mude o número de cestos e a altura de cada um acima. Puxador, cores e passante seguem as opções do móvel.</p>`;
      }
      if (a.largOn && !un) corpo += `<label>Largura de cada vão, da esquerda para a direita (cm). Deixe um vazio: ele fica com o que sobrar.</label><div class="row">${Array.from({ length: nc }, (_, k) => `<input data-a="${i}" data-k="larg" data-ix="${k}" type="number" step="0.1" placeholder="auto" value="${a.larg && a.larg[k] ? a.larg[k] / 10 : ''}" aria-label="Largura ${k + 1}">`).join('')}</div>`;
      if (a.altOn && lin > 1) corpo += `<label>Altura de cada ${un ? 'cesto' : 'gaveta'}, de baixo para cima (cm). Deixe uma vazia: ela fica com o que sobrar.</label><div class="row">${Array.from({ length: lin }, (_, k) => `<input data-a="${i}" data-k="alt" data-ix="${k}" type="number" step="0.1" placeholder="auto" value="${a.alt && a.alt[k] ? a.alt[k] / 10 : ''}" aria-label="Altura ${k + 1}">`).join('')}</div>`;
    }
    else if (a.tipo === 'vao' || a.tipo === 'portas') {
      const so = (k, vals, cur) => `<select data-a="${i}" data-k="${k}">${vals.map(([v, l]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
      const ra = r && r.andares[i], np = ra && ra._np;
      if (a.tipo === 'portas') corpo = `<div class="row"><div><label>Portas</label>${so('np', [[0, 'Auto' + (np ? ' (' + np + ')' : '')], [1, '1'], [2, '2']], a.np || 0)}</div>
        ${(np || a.np) === 1 ? `<div><label>Abre para (lado da dobradiça)</label>${so('lado', [['esq', 'Esquerda'], ['dir', 'Direita']], a.lado || ((r && (r.portas || []).find(d => d.ai === i)) || {}).lado || 'esq')}</div>` : ''}
        <div><label>Altura (cm)</label><input data-a="${i}" data-k="hcm" type="number" step="0.1" placeholder="automático" value="${a.h ? a.h / 10 : ''}"></div>
        <div><label>Gavetas dentro</label>${so('gi', [0, 1, 2, 3, 4, 5, 6].map(v => [v, v === 0 ? 'Nenhuma' : v]), a.gi || 0)}</div>
        ${a.gi ? `<div><label>Afastar das dobradiças</label>${so('grec', [[30, '3 cm de cada lado (espelho)'], [40, '4 cm de cada lado (espelho)']], a.grec === 40 || a.gcal === 3 ? 40 : 30)}</div>` : ''}
        ${a.gi ? `<div><label>Tampo e base do gaveteiro</label>${so('gtira', [[0, 'Inteiros (mais resistente)'], [1, 'Tiras de 10 cm (economiza)']], a.gtira ? 1 : 0)}</div>` : ''}
        ${a.gi ? `<div><label>Altura do gaveteiro (cm)</label><input data-a="${i}" data-k="ghcm" type="number" step="0.1" placeholder="auto${(() => { const x = r && r.gis && r.gis.find(z => z.ai === i); return x ? ' (' + nf(x.hg / 10) + ')' : ''; })()}" value="${a.gh ? a.gh / 10 : ''}"></div>` : ''}</div>`;
      else corpo = `<label>Altura do vão (cm)</label><input data-a="${i}" data-k="hcm" type="number" step="0.1" placeholder="automático" value="${a.h ? a.h / 10 : ''}">`;
      corpo += `<div class="row"><div><label>Prateleiras dentro</label>${so('pint', [0, 1, 2, 3, 4, 5, 6].map(v => [v, v === 0 ? 'Nenhuma' : v]), a.pint || 0)}</div>
        ${a.pint ? `<div><label>Tipo</label>${so('pfix', [[0, 'Regulável (pino)'], [1, 'Fixa (cadeirinha)']], a.pfix ? 1 : 0)}</div>` : ''}
        <div><label>Cabideiro</label>${so('cab', [[0, 'Não'], [1, 'Sim']], a.cab ? 1 : 0)}</div></div>`;
      if (a.tipo === 'vao' && !a.pint && !a.cab) {
        const q = r && (r.nichos || []).find(x => x.ai === i), nv = a.nv || 1;
        corpo += `<div class="row2"><div><label>Dividir em nichos, lado a lado</label>${so('nv', [1, 2, 3, 4, 5, 6].map(v => [v, v === 1 ? 'Não dividir' : v + ' nichos']), nv)}</div>${nv > 1 ? `<div><label>Fita da frente da divisória</label>${so('nvFita', [[0, 'Cor de dentro'], [1, 'Cor de fora']], a.nvFita ? 1 : 0)}</div>` : ''}</div>`;
        if (nv > 1) corpo += `<label>Largura de cada nicho, da esquerda para a direita (cm). Vazio = automático.</label><div class="row">${Array.from({ length: nv }, (_, k) => `<input data-a="${i}" data-k="larg" data-ix="${k}" type="number" step="0.1" placeholder="${q && q.cols[k] ? nf(q.cols[k] / 10) : 'auto'}" value="${a.larg && a.larg[k] ? a.larg[k] / 10 : ''}" aria-label="Nicho ${k + 1}">`).join('')}</div>`;
      }
      const pi = r && r.pints && r.pints.find(x => x.ai === i), pt = r && r.portas && r.portas.filter(x => x.ai === i);
      const dica = [];
      if (pt && pt.length) dica.push(`${pt.length} porta${pt.length > 1 ? 's' : ''} de ${nf(pt[0].w / 10)} × ${nf(pt[0].hTot / 10)} cm, ${pt[0].nd} dobradiças em cada`);
      if (pi) dica.push(`espaço entre prateleiras: ${nf(pi.vao / 10)} cm`);
      const gi = a.gi && r && r.gav && r.gav.find(x => x.andar && x.andar.pai && x.andar.pai === r.andares[i]);
      const gx = a.gi && r && r.gis && r.gis.find(x => x.ai === i);
      if (a.gi) dica.push(`${a.gi} gaveta${a.gi > 1 ? 's' : ''} escondida${a.gi > 1 ? 's' : ''} atrás das portas${gi && gi.rows ? `, de ${nf(gi.rows[0] / 10)} cm de altura cada` : ''}${gx ? `, numa caixa própria de ${nf(gx.wg / 10)} cm de largura, montada fora e encaixada entre espelhos para a gaveta não bater na dobradiça${gx.prat ? `, com uma prateleira apoiada em cima a ${nf((gx.hg) / 10)} cm do piso` : ''}` : ''}`);
      if (dica.length) corpo += `<p class="hint">= ${dica.join('; ')}.</p>`;
    }
    else corpo = `<div class="al aviso" style="margin:6px 0 8px"><b>Medidas do forno (o aparelho), não do nicho.</b> Meça o forno com a trena, com puxador, botões e pés: largura, altura e fundo. Os espaços de ventilação são digitados embaixo, em "Espaço nos lados e em cima" e "Espaço atrás". O app soma tudo e calcula o nicho e o móvel. Não some as folgas aqui, senão o espaço fica em dobro.</div><div class="row"><div><label>Largura do forno</label><input data-a="${i}" data-k="fLcm" type="number" step="0.1" value="${a.fL / 10}"></div><div><label>Altura do forno</label><input data-a="${i}" data-k="fAcm" type="number" step="0.1" value="${a.fA / 10}"></div><div><label>Fundo do forno</label><input data-a="${i}" data-k="fPcm" type="number" step="0.1" value="${a.fP / 10}"></div></div>
      <div class="row"><div><label>Peso (kg)</label><input data-a="${i}" data-k="peso" type="number" value="${a.peso}"></div><div><label>Espaço nos lados e em cima (cm)</label><input data-a="${i}" data-k="folgacm" type="number" step="0.5" value="${a.folga / 10}"></div><div><label>Espaço atrás (cm)</label><input data-a="${i}" data-k="folgaTcm" type="number" step="0.5" min="0" value="${MOVEL.folgaTras(a) / 10}"></div></div>
      <div class="seg" style="margin-top:6px"><button data-fmin="${i}">Mínimo possível: 5 cm em volta</button><button data-fpad="${i}">Padrão: 10 cm em volta</button></div>
      <p class="hint">Forno de bancada: o normal é 10 cm livres nos lados, em cima e atrás (confira no manual do forno). Por segurança, o app nunca usa menos de 5 cm. Ao mudar os espaços, o móvel muda junto: a largura (forno + espaços dos lados) e a profundidade (forno + espaço atrás + fundo${p.opt.tamp.usa ? ' + sobra do tampo' : ''}). A altura do móvel nunca muda: o espaço de cima aumenta ou diminui a gaveta ou o vão do andar automático. O app refaz as gavetas e as corrediças.</p>`;
    const hh = r && r.andares[i] ? ` · ${nf(r.andares[i].hh / 10)} cm` : '';
    return `<div class="andar"><div class="top"><b>${i + 1}º</b><select data-a="${i}" data-k="tipo" aria-label="Tipo do andar ${i + 1}">
      <option value="gavetas" ${a.tipo === 'gavetas' ? 'selected' : ''}>Gavetas</option><option value="portas" ${a.tipo === 'portas' ? 'selected' : ''}>Portas</option><option value="forno" ${a.tipo === 'forno' ? 'selected' : ''}>Nicho de forno</option><option value="vao" ${a.tipo === 'vao' ? 'selected' : ''}>Vão aberto</option></select>
      <span class="hint">${hh}</span>
      <button class="lnk" data-mv="${i}" data-d="-1" aria-label="Descer">▼</button><button class="lnk" data-mv="${i}" data-d="1" aria-label="Subir">▲</button><button class="lnk" data-rm="${i}" aria-label="Remover">✕</button></div>${corpo}</div>`;
  };
  const optN = [1, 2, 3, 4].map(v => `<option value="${v}" ${v === nCol ? 'selected' : ''}>${v === 1 ? '1 (o móvel inteiro)' : v + ' colunas'}</option>`).join('');
  let h = `<div class="colsel"><div class="row2"><div><label>Colunas</label><select data-colN="1" aria-label="Número de colunas">${optN}</select></div><div class="hint" style="align-self:end">Divida o móvel em pé, por exemplo: forno de um lado e gavetas do outro. Cada coluna tem os seus andares.</div></div>`;
  if (nCol > 1) h += `<label>Largura de cada coluna por dentro, da esquerda para a direita (cm). Deixe uma vazia: ela fica com o que sobrar.</label><div class="row">${p.colL.map((w, c) => `<input data-colw="${c}" type="number" step="0.1" placeholder="${r && r.colunas && r.colunas[c] ? 'auto ' + nf(r.colunas[c].w / 10) : 'auto'}" value="${w ? w / 10 : ''}" aria-label="Largura da coluna ${c + 1}">`).join('')}</div>`;
  h += '</div>';
  for (let c = 0; c < nCol; c++) {
    let k = 0;
    const rows = p.andares.map((a, i) => ((a.col || 0) === c || (c === nCol - 1 && (a.col || 0) >= nCol)) ? linha(a, i).replace(/<b>\d+º<\/b>/, `<b>${++k}º</b>`) : '').join('');
    const arr = htmlArranjo(c);
    if (nCol > 1) h += `<div class="coluna"><div class="colh">Coluna ${c + 1} (${nomeCol(c)})${r && r.colunas && r.colunas[c] ? ' · ' + nf(r.colunas[c].w / 10) + ' cm por dentro' : ''}</div>${arr}${rows}<button class="addc" data-addc="${c}">+ Adicionar andar na coluna ${c + 1}</button></div>`;
    else h += arr + rows;
  }
  $('#andares').innerHTML = h;
  $('#addAndar').style.display = nCol > 1 ? 'none' : '';
}

// Painel de opções. Itens comprados têm "Padrão" + botão Editar.
// ---------- forno: as folgas mandam no tamanho do móvel (nunca menos de 5 cm) ----------
const FORNO_MIN = 50;
function ajustarForno(ai, lados, tras, abaixo) {
  const a = p.andares[ai], f = r && r.forno, o = p.opt, t = o.t, tamp = o.tamp.usa ? o.tamp.sobra : 0, antes = [p.L, p.A, p.P];
  if (lados != null && a.folgaT == null) a.folgaT = a.folga;   // o espaço atrás fica como estava
  if (lados != null) { a.folga = lados;
    if (r && r.nCol > 1 && f && p.colL) { const nec = a.fL + 2 * lados; p.colL[f.col] = nec; p.L = Math.round(p.L + nec - f.w); }
    else p.L = a.fL + 2 * lados + 2 * t + 2 * tamp; }   // regra do Klaus: a altura do móvel nunca muda; a gaveta ou o vão ao lado absorve a diferença
  if (tras != null) a.folgaT = tras;
  p.P = MOVEL.profForno(p, a);
  const cm = v => nf(v / 10), mudouT = antes[0] !== p.L || antes[1] !== p.A || antes[2] !== p.P;
  if (!mudouT && !abaixo) return;
  setTimeout(() => { $('#P').value = p.P / 10; $('#L').value = p.L / 10; $('#A').value = p.A / 10; toast((abaixo ? 'O mínimo é 5 cm: usei 5 cm. ' : '') + (mudouT ? `Móvel: ${cm(antes[0])} × ${cm(antes[1])} × ${cm(antes[2])} → ${cm(p.L)} × ${cm(p.A)} × ${cm(p.P)} cm. Gavetas e corrediças refeitas.` : 'O tamanho do móvel não mudou.')); }, 50);
}
// ---------- lojas e marcas ----------
// Cada loja vende marcas diferentes, e cada marca tem medidas próprias. A loja guarda as medidas das peças compradas;
// escolher a loja aplica essas medidas no projeto todo (todos os módulos) e o "O que mudou" mostra o efeito.
const LKEY = 'csm_lojas_v1';
function lojas() { let l = []; try { l = JSON.parse(localStorage.getItem(LKEY)) || []; } catch (e) { } ['chapas', 'ferragens'].forEach(k => { const x = p.lojas && p.lojas[k]; if (x && x.id && !l.some(y => y.id === x.id)) l.push(x); }); return l; }
function lojasSalvar(l) { try { localStorage.setItem(LKEY, JSON.stringify(l.filter(x => !x.soProjeto))); } catch (e) { } }
const temGavFora = () => !p.opt.parede && p.andares.some(a => a.tipo === 'gavetas');   // a cava em L só vale para gaveta à vista, fora do aéreo
function optsTodos(q = p) { return [q.opt].concat((q.modulos || []).map(m => m.opt).filter(Boolean)); }
function lojaFoto(nome, id, q = p) { const o = q.opt, c = MOVEL.chapaDe(q); return { corte: q.corte ? JSON.parse(JSON.stringify(q.corte)) : undefined, id: id || 'l' + Date.now().toString(36), nome, chapa: { L: c.L, C: c.C }, fita: o.fita, fitaLarg: o.fitaLarg, fitaMin: MOVEL.fitaMinDe(o), corredica: JSON.parse(JSON.stringify(o.corredica)), rodizio: { h: o.rodizio.h, roda: o.rodizio.roda, cap: o.rodizio.cap }, puxadorH: o.puxador.h, atualizado: Date.now() }; }
function lojaResumo(l) { const cf = MOVEL.corrDe({ corredica: l.corredica }); return `chapa ${l.chapa.L} × ${l.chapa.C}, fita ${l.fitaLarg} × ${nf(l.fita)} mm em chapa a partir de ${l.fitaMin || 6} mm, ${cf.marca || cf.nome}, rodízio ${nf(l.rodizio.h / 10)} cm, perfil ${l.puxadorH} mm`; }
const PROJ = () => p;
function lojaAplicar(k, l, alvo) {
  const p = alvo || PROJ();   // o móvel aberto, ou uma cópia dele na comparação de lojas
  p.lojas = p.lojas || {};
  if (!l) { delete p.lojas[k]; return; }
  if (!alvo && k === 'chapas' && p.medidas && p.lojas.chapas && p.lojas.chapas.id !== l.id) { MOVEL.limparMedidas(p); toast('A chapa medida era da outra loja. Meça de novo na loja nova antes de cortar.', 5000); }
  p.lojas[k] = JSON.parse(JSON.stringify(l));
  if (k === 'chapas') { delete p.corte; if (l.corte && !l.ficha) p.corte = JSON.parse(JSON.stringify(l.corte)); }
  if (l.ficha) { FICHA.aplicar(p, FICHA.doGrupo(l.ficha, k === 'chapas' ? 'corte' : 'ferr')); return; }   // Ficha da loja (19j): só muda o que a loja respondeu
  if (k === 'chapas') { p.chapa = { L: l.chapa.L, C: l.chapa.C, outra: !MOVEL.CHAPAS.some(([a, b]) => a === l.chapa.L && b === l.chapa.C) }; optsTodos(p).forEach(o => { o.fita = l.fita; o.fitaLarg = l.fitaLarg; if (l.fitaMin) MOVEL.ajustaFita(o, l.fitaMin); }); }
  else optsTodos(p).forEach(o => { o.corredica = Object.assign(MOVEL.corrNova(JSON.parse(JSON.stringify(l.corredica))), { amort: o.corredica.amort }, l.corredica.tipo === 'oculta' && l.corredica.folgaMais === undefined ? { folgaMais: 1 } : {}); Object.assign(o.rodizio, l.rodizio); o.puxador.h = l.puxadorH; });
}
// a loja escolhida ainda bate com as medidas do projeto? (se alguém mudou uma medida à mão depois)
function lojaMudou(k) { const l = p.lojas && p.lojas[k]; if (!l) return false;
  if (l.ficha) { const a = FICHA.atual(p), v = FICHA.doGrupo(l.ficha, k === 'chapas' ? 'corte' : 'ferr'); return Object.keys(v).some(x => !(p.medidas && /^(fita|corrf|corrOc|rodH|perfH|corrMarca)$/.test(x)) && a[x] !== undefined && JSON.stringify(a[x]) !== JSON.stringify(v[x])); }
  const f = lojaFoto('', l.id);
  return k === 'chapas' ? (f.chapa.L !== l.chapa.L || f.chapa.C !== l.chapa.C || f.fita !== l.fita || f.fitaLarg !== l.fitaLarg || l.fitaMin && f.fitaMin !== l.fitaMin)
    : (JSON.stringify(Object.assign({}, f.corredica, { amort: 0, folgaMais: 0 })) !== JSON.stringify(Object.assign({}, l.corredica, { amort: 0, folgaMais: 0 })) || f.rodizio.h !== l.rodizio.h || f.puxadorH !== l.puxadorH); }
function lojasTxt() { const t = k => { const l = p.lojas && p.lojas[k]; return l ? l.nome + (lojaMudou(k) ? ' (com medidas mudadas depois)' : '') : 'não escolhida'; }; return `Chapas: ${t('chapas')} · Ferragens: ${t('ferragens')}`; }
function lojasEd() {
  const L = lojas(), cur = k => p.lojas && p.lojas[k] ? p.lojas[k].id : '';
  const sel = (k, lbl) => `<label>${lbl}</label><select data-loja="${k}"><option value="">Nenhuma (medidas padrão do app)</option>${L.map(l => `<option value="${esc(l.id)}" ${cur(k) === l.id ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}</select>`;
  return sel('chapas', 'Loja das chapas, do corte e da fita') + sel('ferragens', 'Loja das ferragens (corrediça, perfil, rodízio)')
    + `<div class="seg"><button data-ir="ficha">🛒 Preencher a ficha de uma loja nova</button><button data-lojanova="1">+ Salvar as medidas de agora como uma loja</button><button data-provatodos="1">🪚 Prova real em todos os móveis</button><button data-cmp="abrir">⚖️ Comparar lojas</button></div>`
    + (L.length ? `<p class="hint">${L.map(l => `<b>${esc(l.nome)}</b>: ${esc(lojaResumo(l))}. ${l.ficha ? `<button class="lnk" data-ir="ficha" data-l="${esc(l.id)}">Abrir a ficha</button>` : `<button class="lnk" data-lojaupd="${esc(l.id)}">Atualizar com as medidas de agora</button>`} <button class="lnk" data-cmp="precos|${esc(l.id)}">Preços e condições</button> <button class="lnk" data-lojadel="${esc(l.id)}">Apagar</button>`).join('<br>')}</p>` : '<p class="hint">Nenhuma loja salva ainda. Ajuste as medidas das peças que a loja vende (Tamanho da chapa, Fita, Corrediça, Puxador, Base) e salve com o nome da loja.</p>');
}
// sobra do tamponamento (Klaus 17/12): mudar a sobra só aumenta o tamponamento; a caixa fica igual e a medida de fora cresce
const sobEf = () => p.opt.tamp.usa ? p.opt.tamp.sobra : 0;
function ajustaSob(antes) { const d = sobEf() - antes; if (!d) return; p.L += 2 * d; p.P += d; }
// código de cada opção do painel (O1, O2..., na ordem em que aparece) e as peças que ela muda, para acompanhar pelo número
const OP_PECAS = { encontro: ['base', 'lat', 'tampo'], fitaMin: ['foLat', 'foHor', 'fundo'], fundo: ['fundo'], forro: ['fundo', 'foFun', 'foLat', 'foHor', 'prat', 'div'], grelha: ['fundo'], rod: ['rodape', 'rodapeT', 'lat', 'base', 'bsF', 'bsT', 'bsLE', 'bsLD', 'bsTr'], tamp: ['tamp'], tampoT: ['tampo', 'bauT', 'bauF'], bau: ['bauT', 'bauF', 'fundo'], frentes: ['frente', 'porta', 'gfi'], cobre: ['porta'], encPar: ['porta'], pux: ['frente', 'gfi', 'porta', 'tamp', 'lat', 'cavG', 'cavT', 'gfr', 'glat', 'cavC', 'cavF', 'cavH', 'cavV'], corr: ['glat', 'gfr', 'gfun', 'gab', 'gabt'], fundoGav: ['gfun', 'glat', 'gfr', 'cavT'], costas: ['lat', 'tampo', 'base', 'fundo'] };
function opRef(id, k) { const cods = OP_PECAS[id]; let ps = ''; if (cods && R) { const nm = x => x.id + (x.qtd > 1 ? ' (×' + x.qtd + ')' : ''), sel = R.pecas.filter(x => cods.includes(x.cod));
    // base solta (Klaus 19/12): separa as peças da base das peças da caixa que mudam junto, para a contagem bater com o desenho
    const bs = sel.filter(x => /^bs/.test(x.cod)), cx = sel.filter(x => !/^bs/.test(x.cod));
    ps = !sel.length ? '' : bs.length ? `Base solta: ${bs.map(nm).join(', ')} = ${bs.reduce((s, x) => s + x.qtd, 0)} peças. Da caixa, mudam junto: ${cx.map(x => nm(x) + ' ' + x.nome.toLowerCase()).join(', ')}` : 'Peças: ' + sel.map(nm).join(', '); } else if (R && ['cor', 'fita', 'chapa', 'lojas', 'veio'].includes(id)) ps = 'Vale para todas as peças'; return { cod: 'O' + (k + 1), ps }; }
// marca e cor do MDF, com a opção de duas cores (caixa e frentes) – Klaus 17/12
const corResumo = (o, frase) => MOVEL.corResumo(o, frase);
function htmlCor(o) {
  const RR = (typeof R !== 'undefined' && R) || null, temP = !RR || !!((RR.portas && RR.portas.length) || (RR.altas && RR.altas.length)), temG = !RR || !!(RR.gavs && RR.gavs.length);
  const selMarca = (attr, v) => `<select ${attr}><option value="">Marca (não sei / tanto faz)</option>${Object.keys(MOVEL.MARCAS).map(m => `<option value="${m}" ${v === m ? 'selected' : ''}>${m === 'Outra' ? 'Outra marca' : m}</option>`).join('')}</select>`;
  const lista = (id, marca, tipo) => { const l = (MOVEL.MARCAS[marca] || []).filter(([, tp]) => !tipo || tp === tipo); return `<datalist id="dl-${id}">${l.map(([n]) => `<option value="${esc(n)}">`).join('')}</datalist>`; };
  const nome = (attr, id, v, marca, tipo) => `<input ${attr} list="dl-${id}" value="${esc(v || '')}" placeholder="${(MOVEL.MARCAS[marca] || []).length ? 'Toque para ver a lista ou digite' : 'Ex.: Freijó, Carvalho, Branco TX'}">${lista(id, marca, tipo)}`;
  const tipos = (k, cur) => `<div class="seg">${MOVEL.TIPOS_COR.map(t => `<button data-cz="${k}" data-cf="cor" data-v="${t}" class="${cur === t ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const zona = (k, z) => `${tipos(k, z.cor)}<label>Marca</label>${selMarca(`data-cz="${k}" data-cf="marca"`, z.marca)}<label>Nome da cor</label>${nome(`data-cz="${k}" data-cf="nome"`, k, z.nome, z.marca, z.cor)}`;
  const modo = (k, ops, cur) => `<div class="seg">${ops.map(([v, l]) => `<button data-czm="${k}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const pt = o.cor2 || {}, ci = o.corIn || {}, gv = o.corGav || {}, gm = gv.modo || 'porta';
  let h = `<p class="hint" style="margin:0 0 4px">Cada parte pode ter a sua cor. Cada cor vira chapa e fita separadas no pedido. Branco é a chapa mais barata.</p>
    <div class="parede"><h4>Caixa, por fora (laterais, tampo e base)</h4><p class="hint" style="margin:0">Tipo: ${esc(o.cor)} (botões acima)</p><label>Marca</label>${selMarca('data-cor="marca"', o.corMarca)}<label>Nome da cor (como está no mostruário)</label>${nome('data-cor="nome"', 'nome', o.corNome, o.corMarca, o.cor)}</div>`;
  h += `<div class="parede"><h4>Por dentro (prateleiras, divisórias, fundo e caixas das gavetas)</h4>${modo('in', [[0, 'Igual à caixa'], [1, 'Outra cor']], ci.usa ? 1 : 0)}${ci.usa ? zona('in', Object.assign({ cor: 'Branco' }, ci)) : ''}
    ${!ci.usa && o.cor !== 'Branco' ? '<p class="hint">Dica: por dentro em branco deixa o móvel mais barato. A parte de fora continua na cor escolhida.</p>' : ''}</div>`;
  if (temP || temG) h += `<div class="parede"><h4>${temP ? 'Portas' : 'Frentes de gaveta'}</h4>${modo('pt', [[0, 'Igual à caixa'], [1, 'Outra cor']], pt.usa ? 1 : 0)}${pt.usa ? zona('pt', Object.assign({ cor: 'Amadeirado' }, pt))
    + `<label class="rotChk" style="display:flex;gap:6px;align-items:center;margin-top:8px"><input type="checkbox" data-cor="tamp" ${pt.tamp ? 'checked' : ''} style="width:18px;height:18px;min-height:0;flex:none"> Tamponamento na cor ${temP ? 'das portas' : 'das frentes'}</label>`
    + `<label class="rotChk" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-cor="rod" ${pt.rod ? 'checked' : ''} style="width:18px;height:18px;min-height:0;flex:none"> Rodapé na cor ${temP ? 'das portas' : 'das frentes'}</label>` : ''}</div>`;
  if (temP && temG) h += `<div class="parede"><h4>Frentes de gaveta</h4>${modo('gv', [['porta', 'Igual às portas'], ['caixa', 'Igual à caixa'], ['outra', 'Outra cor']], gm)}${gm === 'outra' ? zona('gv', Object.assign({ cor: 'Amadeirado' }, gv)) : ''}</div>`;
  return h;
}
const forroPode = () => !!p && !ehBau() && !p.opt.travessas && !((p.colL || []).length > 1) && p.andares.every(a => a.tipo === 'vao');
const ehBau = () => !!(p && p.opt.bau && p.opt.bau.usa);
function OPCOES() {
  const o = p.opt, CF = MOVEL.corrDe(o), fichaK = o.corredica.ficha || (CF.tipo === 'oculta' ? 'oculta' : 'tele');
  return [
    { id: 'lojas', aj: 'Cada loja vende marcas diferentes, e cada marca tem medidas próprias (corrediça, perfil, rodízio, chapa, fita). Salve cada loja uma vez, com as medidas das peças que ela vende. Depois é só escolher a loja: o app refaz o móvel inteiro e mostra o que mudou. Pode comprar as chapas numa loja e as ferragens em outra.', t: 'Lojas e marcas', v: lojasTxt(), ed: lojasEd() },
    { id: 'parede', aj: 'Qualquer móvel pode virar aéreo. Na parede: sai o rodízio e o rodapé, o fundo passa a ser de 15 mm embutido e parafusado, e o móvel é parafusado na parede pelo fundo. O app conta os parafusos e buchas e mostra onde furar.', t: 'Onde fica: chão ou parede', v: o.parede ? 'Preso na parede (aéreo)' : 'No chão', seg: [[false, 'No chão'], [true, 'Na parede (aéreo)']], cur: !!o.parede, set: v => aereoTodos(v === 'true') },
    { id: 'mesa', so: () => !!o.parede, aj: 'Para bancada, penteadeira ou escrivaninha presa na parede: a pessoa apoia o peso na frente, então o app põe mãos francesas embaixo e diz no manual a altura certa para marcar na parede. Para sentar, o tampo fica entre 72 e 78 cm do chão.', t: 'Usar como mesa (altura do tampo)', v: o.mesa && o.mesa.usa ? `Sim, tampo a ${nf((o.mesa.topo || 750) / 10)} cm do chão` : 'Não', seg: [[0, 'Não'], [720, '72 cm'], [750, '75 cm'], [780, '78 cm'], [900, '90 cm (em pé)']], cur: o.mesa && o.mesa.usa ? (o.mesa.topo || 750) : 0, set: v => o.mesa = { usa: +v > 0, topo: +v || 750 } },
    { id: 'chapa', aj: 'Pergunte na loja o tamanho da chapa de MDF que ela vende. As mais comuns são 2750 × 1850 mm e 2750 × 1830 mm. O plano de corte, a conta de chapas e a conferência das peças usam essa medida. Vale para o projeto todo.', t: 'Tamanho da chapa', v: MOVEL.mmChapa(MOVEL.chapaDe(p)) + (p.chapa ? '' : ' (padrão)'),
      seg: [['2750x1850', '2750 × 1850'], ['2750x1830', '2750 × 1830'], ['2750x1840', '2750 × 1840'], ['outra', 'Outra']], cur: p.chapa && p.chapa.outra ? 'outra' : MOVEL.chapaDe(p).L + 'x' + MOVEL.chapaDe(p).C,
      set: v => { const c = MOVEL.chapaDe(p); p.chapa = v === 'outra' ? { L: c.L, C: c.C, outra: true } : { L: +v.split('x')[0], C: +v.split('x')[1] }; },
      ed: p.chapa && p.chapa.outra ? `<div class="row2"><div><label>Comprimento (mm)</label><input data-edi="chL" type="number" value="${MOVEL.chapaDe(p).L}"></div><div><label>Largura (mm)</label><input data-edi="chC" type="number" value="${MOVEL.chapaDe(p).C}"></div></div>` : '' },
    { id: 'cor', aj: 'Escolha o tipo, a marca e o nome da cor como está no mostruário da loja. Branco é o mais barato e o mais fácil de achar. Cada parte pode ter a sua cor: a caixa por fora, a parte de dentro (prateleiras, divisórias, fundo e caixas das gavetas), as portas e as frentes de gaveta. Por dentro em branco deixa o móvel mais barato. Cada cor vira chapa e fita separadas no pedido.', t: 'Cor e marca do MDF',
      v: corResumo(o), seg: MOVEL.TIPOS_COR.map(k => [k, k]), cur: o.cor, set: v => { o.cor = v; const l = MOVEL.MARCAS[o.corMarca] || []; if (o.corNome && l.some(([n, tp]) => n === o.corNome && tp !== v)) o.corNome = ''; },
      ed: htmlCor(o) },
    { id: 'veio', so: () => MOVEL.coresDe(o).lista.some(c => c.tipo !== 'Branco'), aj: 'No MDF amadeirado, o desenho da madeira (veio) corre no sentido do comprimento da chapa. Respeitando o veio, o plano de corte não gira as peças e o veio fica no sentido do lado maior de cada peça (em pé nas portas e laterais). Gasta um pouco mais de chapa.', t: 'Veio da madeira', v: MOVEL.veioDe(o) ? 'Respeitar o veio (as peças não giram no plano de corte)' : 'Pode girar as peças (cor lisa)', seg: [[true, 'Respeitar o veio'], [false, 'Pode girar']], cur: MOVEL.veioDe(o), set: v => o.veio = v === 'true' },
    { id: 'fundo', aj: 'Embutido (por dentro) deixa o móvel mais firme e no esquadro: bom para móvel que anda ou leva peso. Sobreposto (pregado atrás) é mais simples e barato: bom para estante encostada na parede.',  t: 'Fundo', v: `${o.fundo.esp} mm, ${o.fundo.tipo}`, seg: [['embutido', 'Embutido (por dentro)'], ['sobreposto', 'Sobreposto (por trás)']], cur: o.fundo.tipo, set: v => { o.fundo.tipo = v; delete o.fundo.auto; },
      seg2: [[6, '6 mm'], [9, '9 mm'], [15, '15 mm'], [18, '18 mm']], cur2: o.fundo.esp, set2: v => { o.fundo.esp = +v; delete o.fundo.quer; delete o.fundo.auto; } },
    { id: 'forro', so: () => forroPode() || !!(o.forro && o.forro.usa), aj: 'A caixa fica por fora numa cor (ex.: amadeirada) e uma chapa fina de outra cor reveste por dentro o fundo, as laterais, a base e o tampo, como acabamento. O fundo da caixa passa a ser de 15 mm, por dentro dela, na cor de fora: o móvel fica bonito também por trás. O tamanho de fora não muda: o app desconta o forro da prateleira, das divisórias e dos vãos. Primeiro se monta a caixa toda. Depois entram o forro do fundo (6 mm, sem fita), o das laterais e, entre eles, o da base e o do tampo: assim as emendas ficam nos cantos. Na frente, o forro, a prateleira e a divisória param 1 cm antes da borda e formam um filete de acabamento. Vale para móvel aberto, de 1 coluna, com vãos e prateleiras.', t: 'Forro interno (chapa fina de acabamento)', v: o.forro && o.forro.usa ? `${o.forro.esp} mm, ${MOVEL.coresDe(o).dentro.txt}${o.forro.real > 0 ? ', chapa medida: ' + nf(o.forro.real) + ' mm' : ''}` : 'Sem forro', seg: [[0, 'Sem forro'], [3, '3 mm'], [6, '6 mm'], [9, '9 mm'], [15, '15 mm']], cur: o.forro && o.forro.usa ? o.forro.esp : 0,
      set: v => { o.forro = { usa: +v > 0, esp: +v || 6, quer: +v || 6 }; if (+v && (o.fundo.tipo !== 'embutido' || o.fundo.esp < 15)) o.fundo = MOVEL.fundoForro(o); if (+v && !(o.corIn && o.corIn.usa)) o.corIn = { usa: true, cor: o.cor === 'Preto' ? 'Branco' : 'Preto', marca: '', nome: '' }; },
      ed: o.forro && o.forro.usa ? `<label>Espessura medida da chapa, em mm (vazio = ${o.forro.esp})</label><input data-edi="foreal" type="number" step="0.1" min="2" max="16" value="${o.forro.real || ''}"><p class="hint">Meça com paquímetro na loja, antes de cortar. Meio milímetro de diferença já muda a prateleira. A cor do forro é a "Por dentro", em Cor e marca do MDF.</p>` : '' },
    { id: 'costas', aj: 'Se o fundo do móvel vai aparecer (ilha, divisória de ambiente), as bordas de trás levam fita.',  t: 'Costas do móvel aparecem?', v: o.costas ? 'Sim (ilha ou meio da sala)' : 'Não (encostado na parede)', seg: [[true, 'Sim, aparecem'], [false, 'Não, fica na parede']], cur: o.costas, set: v => o.costas = v === 'true' },
    { id: 'rod', aj: 'Rodízio: o móvel anda (padrão 7 cm). Rodapé do móvel: as laterais vão até o chão e uma tira recuada fecha embaixo. Base solta: um quadro montado à parte, todo fitado, recuado do rodapé da casa; o móvel vai por cima e encosta na parede atrás e do lado. A altura da base sai da altura do móvel. Direto no chão: a caixa apoia no piso, com a base toda fitada (umidade).', t: 'Base do móvel', so: () => !o.parede && !(MOVEL.emTorres(p) && p.modulos[p.mi || 0].nivel > 0),
      v: o.rodizio.usa ? `Rodízio de ${nf(o.rodizio.h / 10)} cm, ${o.rodizio.cap} kg cada` : o.rodape && o.rodape.usa ? `Rodapé do móvel de ${nf(o.rodape.h / 10)} cm` : o.baseSolta && o.baseSolta.usa ? `Base solta de ${nf(o.baseSolta.h / 10)} cm, toda fitada` : 'Direto no chão',
      seg: [['rodizio', 'Rodízio'], ['rodape', 'Rodapé do móvel'], ['solta', 'Base solta'], ['chao', 'Direto no chão']], cur: o.rodizio.usa ? 'rodizio' : o.rodape && o.rodape.usa ? 'rodape' : o.baseSolta && o.baseSolta.usa ? 'solta' : 'chao',
      set: v => { o.rodape = o.rodape || { usa: false, h: 100, recuo: 30 }; o.baseSolta = o.baseSolta || { usa: false, h: 100, recuo: 30 }; o.rodizio.usa = v === 'rodizio'; o.rodape.usa = v === 'rodape'; o.baseSolta.usa = v === 'solta'; const rc = o.rodCasa || {}; if (v === 'solta' && rc.h > 0 && o.baseSolta.h < rc.h + 5) o.baseSolta.h = rc.h + 10; },
      ed: (o.rodizio.usa ? `<label>Altura total, do chão até a placa</label><div class="seg">${[[55, '5,5 cm (roda 40)'], [70, '7 cm (roda 50)'], [100, '10 cm (roda 75)']].map(([v, l]) => `<button data-ed="rodh" data-v="${v}" class="${o.rodizio.h == v ? 'on' : ''}">${l}</button>`).join('')}</div><label>Outra medida (mm)</label><input data-edi="rodh" type="number" value="${o.rodizio.h}"><label>Quanto cada rodízio aguenta (kg)</label><div class="seg">${[30, 40, 50, 60, 80, 100, 150].map(v => `<button data-ed="rodcap" data-v="${v}" class="${o.rodizio.cap == v ? 'on' : ''}">${v} kg</button>`).join('')}</div>` : o.rodape && o.rodape.usa ? `<label>Altura do rodapé do móvel (cm)</label><input data-edi="rph" type="number" step="0.5" value="${o.rodape.h / 10}"><label>Recuo da tira da frente</label><div class="seg">${[[0, 'Rente'], [30, '3 cm'], [50, '5 cm']].map(([v, l]) => `<button data-ed="rprec" data-v="${v}" class="${o.rodape.recuo == v ? 'on' : ''}">${l}</button>`).join('')}</div>` : o.baseSolta && o.baseSolta.usa ? `<label>Altura da base solta (cm)</label><input data-edi="bsh" type="number" step="0.5" value="${o.baseSolta.h / 10}"><p class="hint">Precisa ser pelo menos 0,5 cm mais alta que o rodapé da casa. A altura do móvel não muda: a caixa fica mais baixa.</p><label>Recuo na frente e nos lados livres</label><div class="seg">${[[0, 'Rente'], [30, '3 cm'], [50, '5 cm']].map(([v, l]) => `<button data-ed="bsrec" data-v="${v}" class="${o.baseSolta.recuo == v ? 'on' : ''}">${l}</button>`).join('')}</div><label>Parede do lado, com rodapé (olhando o móvel de frente)</label><div class="seg">${[['', 'Nenhuma'], ['esq', 'Esquerda'], ['dir', 'Direita'], ['ambos', 'Dos dois lados']].map(([v, l]) => `<button data-ed="bsPar" data-v="${v}" class="${(o.encParede || '') === v ? 'on' : ''}">${l}</button>`).join('')}</div><p class="hint">Atrás${o.encParede ? ' e no lado da parede' : ''}, a base fica a espessura do rodapé da casa + 0,5 cm para dentro. Assim o móvel encosta na parede por cima do rodapé.</p>` : '')
        + `<label>Rodapé da casa, na parede (deixe 0 se não tiver)</label><div class="row2"><div><label>Altura (cm)</label><input data-edi="rch" type="number" step="0.5" value="${o.rodCasa ? o.rodCasa.h / 10 : 0}"></div><div><label>Espessura (cm)</label><input data-edi="rce" type="number" step="0.1" value="${o.rodCasa ? o.rodCasa.e / 10 : 0}"></div></div>` },
    { id: 'encontro', so: () => !!(R && (R.mods || []).some(m => m.p.opt._abaixo)), aj: 'Vale para o móvel feito de caixas empilhadas. Por dentro: o tampo e a base de todas as caixas ficam entre as laterais, que vão inteiras; de lado a coluna fica lisa. De ponta a ponta: o tampo de baixo e a base de cima ficam iguais, mas as pontas das duas chapas aparecem de lado. Só a base por dentro: o tampo vai por cima das laterais e a base entre elas; bom quando a porta cobre a emenda. O tamanho do móvel e os vãos não mudam.', t: 'Fechamento das caixas empilhadas', v: { dentro: 'Tampo e base por dentro, entre as laterais', fora: 'Tampo e base de ponta a ponta', meio: 'Tampo por cima das laterais, base por dentro' }[fechaDe(o)],
      seg: FECHA, cur: fechaDe(o), set: v => fechar(v) },
    { id: 'tamp', so: () => !ehBau(), aj: 'Uma chapa por cima que esconde os parafusos e dá acabamento de mesa. Justo: o tamponamento tem o mesmo tamanho da caixa. Sobra de 1 ou 2 cm: só o tamponamento cresce e passa nos lados e na frente (atrás fica rente). Ao trocar a sobra, a caixa não muda e a largura e a profundidade lá em Medidas aumentam. Mas se você digitar a largura depois, ela vale para o tamponamento: 40 cm com sobra de 1 cm dá uma caixa de 38 cm.',  t: 'Tamponamento superior', v: o.tamp.usa ? `${o.tamp.esp} mm, ${o.tamp.sobra ? 'sobra de ' + o.tamp.sobra / 10 + ' cm nos lados e na frente' : 'justo'}` : 'Sem tamponamento', seg: [[true, 'Com tamponamento'], [false, 'Sem']], cur: o.tamp.usa, set: v => { const a = sobEf(); o.tamp.usa = v === 'true'; ajustaSob(a); },
      ed: o.tamp.usa ? `<label>Tamanho</label><div class="seg">${[[0, 'Justo'], [10, 'Sobra de 1 cm'], [20, 'Sobra de 2 cm']].map(([v, l]) => `<button data-ed="tsob" data-v="${v}" class="${o.tamp.sobra == v ? 'on' : ''}">${l}</button>`).join('')}</div>${r && r.eFr ? `<label>Na frente, contar a partir de</label><div class="seg">${[[1, 'Frente das portas e gavetas'], [0, 'Caixa']].map(([v, l]) => `<button data-ed="tfr" data-v="${v}" class="${+!!o.tamp.fr === v ? 'on' : ''}">${l}</button>`).join('')}</div><p class="hint">As portas e gavetas ficam por fora e têm ${nf(r.eFr)} mm. Contando a partir da caixa, o tamponamento ${o.tamp.sobra < r.eFr ? 'fica atrás delas' : 'passa menos delas'}. Muda só o tamponamento.</p>` : ''}<label>Espessura</label><div class="seg">${[15, 18, 25].map(v => `<button data-ed="tesp" data-v="${v}" class="${o.tamp.esp == v ? 'on' : ''}">${v} mm</button>`).join('')}</div>` : '', aberto: o.tamp.usa },
    { id: 'tampoT', aj: 'Inteiro é o normal. Em balcão de pia, use travessas: duas tiras de 10 cm (frente e trás) que deixam espaço para a cuba e o encanamento. Tampa de baú: o tampo vira uma tampa que abre para cima, presa atrás por dobradiças, com pistão a gás segurando aberta; o andar de cima vira o espaço do baú, fechado na frente por uma frente fixa.', t: 'Tampo da caixa', v: ehBau() ? 'Tampa de baú (abre para cima)' : o.travessas ? 'Travessas (para pia)' : 'Inteiro', seg: [['inteiro', 'Inteiro'], ['trav', 'Travessas (pia)'], ['bau', 'Tampa de baú (abre para cima)']], cur: ehBau() ? 'bau' : o.travessas ? 'trav' : 'inteiro',
      set: v => { o.travessas = v === 'trav'; o.bau = Object.assign({ pega: 20, abre: 'pistao' }, o.bau || {}, { usa: v === 'bau' }); if (v === 'bau') { o.tamp.usa = false; if (o.parede) aereoTodos(false); if (o.fundo.tipo !== 'embutido' || o.fundo.esp < 15) o.fundo = { tipo: 'embutido', esp: 15 }; abertos.add('bau'); } } },
    { id: 'bau', so: () => ehBau(), aj: 'Encostado na parede: a tampa fica 5 mm para dentro atrás e leva dobradiça curva, então abre sem bater na parede. Pistão a gás: a tampa sobe sozinha e fica parada aberta; o app calcula a força pelo peso da tampa. Compasso com freio: segura a tampa aberta e desce devagar, sem bater. Pega: a tampa passa um pouco na frente da caixa para os dedos levantarem (a caixa fica mais rasa, a profundidade do móvel não muda); sem pega, vai um puxador na tampa.', t: 'Baú: abertura da tampa',
      v: (B => `${B.abre === 'compasso' ? 'Compasso com freio' : 'Pistão a gás' + (r && r.bau && r.bau.fN ? ' de ' + r.bau.fN + ' N' : '')}, ${B.pega ? 'tampa passa ' + nf(B.pega / 10) + ' cm na frente' : 'sem pega (puxador na tampa)'}, ${(B.parede != null ? B.parede : !o.costas) ? 'encostado na parede (tampa 5 mm para dentro atrás, dobradiça curva)' : 'afastado da parede (dobradiça reta)'}`)(Object.assign({ pega: 20 }, o.bau)),
      seg: [['pistao', 'Pistão a gás'], ['compasso', 'Compasso com freio']], cur: o.bau && o.bau.abre === 'compasso' ? 'compasso' : 'pistao', set: v => o.bau.abre = v,
      ed: `<label>Atrás do baú</label><div class="seg">${[[1, 'Encostado na parede (tampa 5 mm para dentro, dobradiça curva)'], [0, 'Afastado 3 cm ou mais (tampa cobre o fundo, dobradiça reta)']].map(([v, l]) => `<button data-ed="bauPar" data-v="${v}" class="${+((o.bau && o.bau.parede != null) ? !!o.bau.parede : !o.costas) === v ? 'on' : ''}">${l}</button>`).join('')}</div><p class="hint">Nos lados o baú pode encostar na parede sempre: a tampa sobe reta e não toca a parede do lado.</p><label>Pega da tampa (quanto ela passa na frente)</label><div class="seg">${[[0, 'Sem pega (puxador)'], [20, '2 cm'], [30, '3 cm']].map(([v, l]) => `<button data-ed="bauPega" data-v="${v}" class="${(o.bau && o.bau.pega != null ? o.bau.pega : 20) == v ? 'on' : ''}">${l}</button>`).join('')}</div>` },
    { id: 'frentes', aj: 'Sobrepostas ficam por fora e cobrem a caixa: mais fáceis de acertar. Embutidas ficam por dentro, rentes: mais bonitas, mas pedem a caixa bem no esquadro.',  t: 'Frentes das gavetas e portas', v: o.frentes === 'embutidas' ? 'Embutidas (por dentro, rente à caixa)' : 'Sobrepostas (por fora)', seg: [['sobrepostas', 'Sobrepostas (por fora)'], ['embutidas', 'Embutidas (rente)']], cur: o.frentes, set: v => o.frentes = v },
    { id: 'cobre', aj: 'Metade da chapa é o normal num móvel sozinho. Em módulos encostados (guarda-roupa), a porta cobre a chapa toda e fica só uma fresta de 3 mm entre as portas de cima e de baixo: fica harmonioso.', t: 'Portas: quanto cobrem a caixa', v: o.portaCheia ? 'Chapa toda (módulos encostados)' : 'Metade da chapa', seg: [[false, 'Metade da chapa'], [true, 'Chapa toda']], cur: !!o.portaCheia, set: v => o.portaCheia = v === 'true', so: () => o.frentes !== 'embutidas' && p.andares.some(a => a.tipo === 'portas') },
    { id: 'encPar', aj: 'Marque se a porta, ao abrir, pode bater numa parede ou num móvel do lado: a porta desse lado fica 5 mm para dentro e leva dobradiça curva.', t: 'Olhando o móvel de frente, tem parede encostada do lado?', v: ({ esq: 'Parede à esquerda: porta 5 mm para dentro, dobradiça curva', dir: 'Parede à direita: porta 5 mm para dentro, dobradiça curva', ambos: 'Entre paredes: portas 5 mm para dentro, dobradiça curva' })[o.encParede] || 'Não, os dois lados livres', seg: [['nao', 'Não, lados livres'], ['esq', 'Só à esquerda'], ['dir', 'Só à direita'], ['ambos', 'Dos dois lados (entre paredes)']], segIc: { nao: icParede(0, 0), esq: icParede(1, 0), dir: icParede(0, 1), ambos: icParede(1, 1) }, cur: o.encParede || 'nao', set: v => o.encParede = v === 'nao' ? '' : v, so: () => o.frentes !== 'embutidas' && p.andares.some(a => a.tipo === 'portas') },
    { id: 'pux', aj: 'Perfil em cima: o perfil de alumínio fica na borda de cima da porta e da frente da gaveta. Perfil na lateral: nas portas ele fica em pé, na borda do lado oposto à dobradiça; é o certo para aéreo rente ao teto e porta alta (nas gavetas ele continua em cima). O perfil pede frente de 18 mm. Passante: a própria porta passa uns 2 cm da caixa (para cima; no aéreo, para baixo) e a borda vira o puxador, sem comprar nada; entre frentes empilhadas fica uma fresta de 2 cm. Cava reta: a frente fica 3 cm menor e abre um vão reto, sem inclinação, com espaço atrás para os dedos; é feita só com tiras de MDF cortadas e fitadas na loja, sem fresa. Cava em L: a mesma abertura, mas o que fecha o vão são 2 tiras presas no móvel em cima de cada gaveta; a gaveta é comum e a corrediça não recua, só que a caixa fica uns 6 cm mais baixa (nas portas e no aéreo, vale a cava reta). Puxador comum: botão ou alça, parafusado. Sem puxador: abre pela borda ou com fecho toque.',  t: 'Puxador',
      v: o.puxador.tipo === 'cava' ? (C => `${C.L ? 'Cava em L (tiras fixas no móvel)' : 'Cava reta (sem inclinação)'}, abertura de ${nf(C.h / 10)} cm (padrão 3 cm)`)(MOVEL.cavaDe(o)) : o.puxador.tipo === 'passante' ? `Passante: a porta passa ${nf((o.puxador.pas || 20) / 10)} cm da caixa, ${o.parede ? 'para baixo' : 'para cima'} (padrão 2 cm)` : o.puxador.tipo === 'perfil' ? `Perfil de alumínio ${o.puxador.pos === 'lado' ? 'na lateral das portas (oposta à dobradiça)' : 'em cima'}, ${o.puxador.h} mm (padrão 25 mm)` : o.puxador.tipo === 'botao' ? 'Puxador comum (botão ou alça)' : 'Sem puxador',
      seg: [['perfil', 'Perfil em cima'], ['perfilLado', 'Perfil na lateral da porta'], ['passante', 'Passante (a porta passa da caixa)'], ['cava', 'Cava reta (gaveta com frente larga)'], ...(temGavFora() || o.puxador.modelo === 'L' && o.puxador.tipo === 'cava' ? [['cavaL', 'Cava em L (tiras fixas no móvel)']] : []), ['botao', 'Puxador comum'], ['nenhum', 'Sem puxador']], cur: o.puxador.tipo === 'perfil' && o.puxador.pos === 'lado' ? 'perfilLado' : o.puxador.tipo === 'cava' && o.puxador.modelo === 'L' ? 'cavaL' : o.puxador.tipo,
      set: v => { if (v === 'perfilLado') { o.puxador.tipo = 'perfil'; o.puxador.pos = 'lado'; } else { const jaCava = o.puxador.tipo === 'cava'; o.puxador.tipo = v === 'cavaL' ? 'cava' : v; if (v === 'cavaL') o.puxador.modelo = 'L'; else delete o.puxador.modelo; if (v === 'perfil') o.puxador.pos = 'topo'; if (/^cava/.test(v) && !jaCava) o.puxador.pos = 'auto'; if (/^cava/.test(v)) o.puxador.livre = true; } },
      ed: o.puxador.tipo === 'cava' ? (C => `<p class="hint">A abertura é o vão que aparece; atrás da borda há mais uma chapa de espaço para os dedos. Teste com uma sobra de MDF antes de cortar tudo.</p><label>Abertura da cava</label><div class="seg">${[[25, '2,5 cm'], [30, '3 cm (padrão)'], [35, '3,5 cm'], [40, '4 cm']].map(([v, l]) => `<button data-ed="cavh" data-v="${v}" class="${C.h === v ? 'on' : ''}">${l}</button>`).join('')}</div><label>Cava das portas</label><div class="seg">${[['auto', 'O app escolhe a borda'], ['lado', 'Sempre na lateral, em pé']].map(([v, l]) => `<button data-ed="cavpos" data-v="${v}" class="${(o.puxador.pos === 'lado' ? 'lado' : 'auto') === v ? 'on' : ''}">${l}</button>`).join('')}</div><p class="hint">O app põe a cava em cima nas portas baixas, embaixo no aéreo e em pé, na lateral, nas portas altas ou com gavetas por dentro.</p><label>${C.L ? 'Largura mínima das tiras' : 'Largura da tira de trás (o calço)'}</label><div class="seg">${[[40, '4 cm (padrão)'], [60, '6 cm'], [80, '8 cm']].map(([v, l]) => `<button data-ed="cavt" data-v="${v}" class="${C.tira === v ? 'on' : ''}">${l}</button>`).join('')}</div><p class="hint">Se a máquina da loja não passa fita em tira estreita, use uma mais larga: o app refaz as peças.</p>`)(MOVEL.cavaDe(o)) : o.puxador.tipo === 'passante' ? `<p class="hint">As marcenarias usam 2 cm. Mais que 3 cm a porta fica feia e bate; menos que 1,5 cm os dedos não pegam.</p><label>Quanto a porta passa da caixa (mm)</label><input data-edi="pash" type="number" value="${o.puxador.pas || 20}">` : o.puxador.tipo === 'perfil' ? `<p class="hint">Perfil para MDF 18 mm, encaixe na borda (tipo SP0046). As frentes passam a ser de 18 mm. Se comprar outro, meça quanto ele sai da chapa.</p><label>Quanto o perfil sai da chapa (mm)</label><input data-edi="perfh" type="number" value="${o.puxador.h}">` : '' },
    { id: 'corr', aj: 'O trilho da gaveta. A telescópica fica no lado da gaveta. A oculta fica por baixo e não aparece com a gaveta aberta. Cada marca pede medidas diferentes: escolha a ficha e confira no manual da corrediça que você vai comprar. O comprimento o app escolhe sozinho.', t: 'Corrediça',
      v: `${CF.marca ? CF.marca + ' · ' : ''}${CF.tipo === 'oculta' ? 'Oculta' : 'Telescópica'}${o.corredica.amort ? ' com amortecedor' : ''}, ${CF.tipo === 'oculta' ? `gaveta ${nf(CF.intOc)} mm mais estreita que o vão, por dentro${CF.folgaMais ? ', mais 1 mm de folga' : ''}` : `${nf(CF.folga)} mm por lado`}`,
      seg: [[true, 'Com amortecedor'], [false, 'Sem amortecedor']], cur: o.corredica.amort, set: v => o.corredica.amort = v === 'true',
      ed: `<label>Tipo e marca (ficha de medidas)</label><div class="seg">${Object.keys(MOVEL.CORR_FICHAS).map(k => `<button data-ed="corrT" data-v="${k}" class="${fichaK === k ? 'on' : ''}">${esc(MOVEL.CORR_FICHAS[k].nome)}</button>`).join('')}</div>
        <label>Marca e modelo (como está na embalagem)</label><input data-edt="corrMarca" value="${esc(o.corredica.marca || '')}" placeholder="Ex.: FGV, Hafele, Blum Tandem">`
        + (CF.tipo === 'oculta' ? `<div class="row2"><div><label>Gaveta por dentro, menor que o vão (mm, total)</label><input data-edi="corrOc" type="number" step="0.5" value="${CF.intOc}"></div><div><label>Gaveta mais curta que a corrediça (mm)</label><input data-edi="corrMC" type="number" step="1" value="${CF.menosComp}"></div></div><div class="row2"><div><label>Fundo acima da borda da lateral (mm)</label><input data-edi="corrRb" type="number" step="0.5" value="${CF.rebaixo}"></div><div><label>Altura do trilho (mm)</label><input data-edi="corrA" type="number" step="0.5" value="${CF.alt}"></div></div><p class="hint">Blum Tandem: largura por dentro = vão - 42 mm, e gaveta 10 mm mais curta que a corrediça. Salice Futura: vão - 41 mm. O app desconta a espessura da lateral sozinho. Confira sempre no manual da sua marca.</p><label>Folga extra da gaveta</label><div class="seg">${[[1, '1 mm (recomendado)'], [0, 'Sem folga extra']].map(([v, l]) => `<button data-ed="corrFo" data-v="${v}" class="${CF.folgaMais === v ? 'on' : ''}">${l}</button>`).join('')}</div><p class="hint">Digite acima o número do manual, sem somar nada. Com a folga, a caixa sai 1 mm mais estreita: se a serra errar um pouquinho, a gaveta não prende.</p>`
          : `<div class="row2"><div><label>Folga por lado (mm), veja na embalagem</label><input data-edi="corrf" type="number" step="0.1" value="${CF.folga}"></div><div><label>Altura do trilho (mm)</label><input data-edi="corrA" type="number" step="0.5" value="${CF.alt}"></div></div>`) },
    { id: 'fundoGav', so: () => !r || !!(r.nGav || p.estante && R && R.nGav || r.gavs && r.gavs.length), aj: 'Por baixo: o mais simples e toda loja entrega. No rasgo: a loja abre um canal por dentro das peças e o fundo entra nele; não aparece parafuso e ele não solta com o peso (pergunte se ela faz e quanto cobra). Chapa grossa: a mais forte, para panela, ferramenta e gaveta larga. No rasgo e na chapa grossa, a gaveta perde cerca de 1,5 a 2 cm de altura por dentro.' + (CF.tipo === 'oculta' ? ' Na corrediça oculta o trilho corre embaixo, por isso não dá para parafusar por baixo.' : ''), t: 'Fundo das gavetas',
      v: (f => `${MOVEL.FG_NOMES[f.fix]}, ${f.esp} mm`)(MOVEL.fundoGavDe(o)), segIc: { baixo: icFundoGav('baixo'), rasgo: icFundoGav('rasgo'), entre: icFundoGav('entre') },
      seg: (CF.tipo === 'oculta' ? ['rasgo', 'entre'] : ['baixo', 'rasgo', 'entre']).map(k => [k, MOVEL.FG_NOMES[k]]), cur: MOVEL.fundoGavDe(o).fix, set: v => { optsTodos().forEach(q => q.fundoGav = Object.assign({}, q.fundoGav, { fix: v })); },
      seg2: MOVEL.fundoGavDe(o).fix === 'entre' ? null : MOVEL.FG_ESPS.map(e => [e, e + ' mm']), cur2: MOVEL.fundoGavDe(o).esp, set2: v => { optsTodos().forEach(q => q.fundoGav = { fix: MOVEL.fundoGavDe(q).fix, esp: +v }); },
      ed: hintFundoGav() },
    { id: 'fita', aj: 'A fita cobre as bordas que aparecem. Pergunte à loja a espessura: a de 1 mm é a mais comum em MDF 15 e 18 mm.',  t: 'Fita de borda', v: `${o.fitaLarg} × ${nf(o.fita)} mm`, seg: [[0.45, '0,45 mm'], [1, '1 mm'], [2, '2 mm']], cur: o.fita, set: v => o.fita = +v },
    { id: 'fitaMin', aj: 'A fita é sempre feita na máquina da loja, nunca à mão. Muitas máquinas não passam fita em chapa fina. Pergunte à loja a partir de quantos milímetros ela passa e marque aqui: o app troca o forro interno e o fundo que levam fita por uma chapa que a loja consegue entregar, e refaz todas as medidas. O tamanho do móvel por fora não muda. Fica salvo junto com a loja.', t: 'Fita: a partir de que chapa a loja passa', v: `${MOVEL.fitaMinDe(o)} mm ou mais`, seg: [[3, '3 mm'], [6, '6 mm'], [9, '9 mm'], [15, '15 mm']], cur: MOVEL.fitaMinDe(o),
      set: v => { const foto = () => optsTodos().map(q => [q.forro && q.forro.usa ? q.forro.esp : 0, q.fundo.esp].join()).join('|'), a = foto(); optsTodos().forEach(q => MOVEL.ajustaFita(q, +v)); if (foto() !== a) toast(`Pronto: o app trocou ${[o.forro && o.forro.usa && a.split('|')[0].split(',')[0] !== String(o.forro.esp) ? 'o forro (' + o.forro.esp + ' mm)' : '', a.split('|')[0].split(',')[1] !== String(o.fundo.esp) ? 'o fundo (' + o.fundo.esp + ' mm)' : ''].filter(Boolean).join(' e ') || 'as chapas finas'} e refez as medidas.`); } },
    { id: 'grelha', aj: 'Grelha de alumínio no fundo, atrás do forno, para o ar quente sair. Use a medida de recorte da embalagem.',  t: 'Grelha de ventilação do forno', v: `Recorte de ${o.grelha.L} × ${o.grelha.A} mm`, ed: `<div class="row2"><div><label>Largura do recorte (mm)</label><input data-edi="grL" type="number" value="${o.grelha.L}"></div><div><label>Altura (mm)</label><input data-edi="grA" type="number" value="${o.grelha.A}"></div></div>`, so: () => p.andares.some(a => a.tipo === 'forno') },
    { id: 'fix', aj: 'O app aumenta os parafusos sozinho (a cada 10 cm) quando o móvel tem rodízio, forno ou é aéreo, preso na parede. Mais parafusos = mais firme.',  t: 'Fixação', v: (o.reforco === 'auto' ? 'Parafusos (automático: ' + (r ? (r.fix.esp === 100 ? 'reforçada, a cada 10 cm' : 'padrão, a cada 15 cm') : '') + ')' : o.reforco === 'reforcada' ? 'Parafusos a cada 10 cm' : 'Parafusos a cada 15 cm') + (r && r.emb && !r.forro ? ' + cadeirinhas no fundo' : ''), seg: [['auto', 'Automático'], ['padrao', 'Padrão 15 cm'], ['reforcada', 'Reforçada 10 cm']], cur: o.reforco, set: v => o.reforco = v },
  ].filter(x => !x.so || x.so()).filter(x => { if (!p.estante) return true; const bx = p.modulos[p.mi || 0].parte === 'baixo';
    if (x.id === 'pux') x.seg = x.seg.filter(([v]) => !/^(passante|cava)/.test(v));   // caixa em cima de caixa: a porta não pode passar para a vizinha
    return !EST_FORA.includes(x.id) && (bx || x.id !== 'rod' && x.id !== 'fundo'); });
}
// canto da gaveta em corte, para escolher o fundo (Klaus 23/12)
function icFundoGav(k) {
  const lat = '<rect x="14" y="4" width="10" height="34" fill="#f3efe6" stroke="#33302a"/>', y = { baixo: 38, rasgo: 27, entre: 28 }[k], x = { baixo: 14, rasgo: 19, entre: 24 }[k], h = k === 'entre' ? 10 : 5;
  return `<svg class="icpar" viewBox="0 0 72 48" width="72" height="48" aria-hidden="true">${lat}<rect x="${x}" y="${y}" width="${66 - x}" height="${h}" fill="#d9c9a3" stroke="#33302a"/>${k === 'rasgo' ? '<path d="M24 26.5H17.5V32.5H24" fill="none" stroke="#1565c0" stroke-width="1.8"/>' : k === 'baixo' ? '<path d="M19 45V29" stroke="#d00" stroke-width="2"/><circle cx="19" cy="44" r="2.4" fill="#d00"/>' : '<path d="M13 33H40" stroke="#d00" stroke-width="2"/><circle cx="14" cy="33" r="2.4" fill="#d00"/>'}</svg>`;
}
// quanto cada fundo desce na gaveta mais larga deste móvel
function hintFundoGav() {
  const gs = r && r.gavs || []; if (!gs.length) return ''; const f = MOVEL.fundoGavDe(p.opt), t = r.t, g = gs.map(d => ({ L: d.bw - 2 * t, C: d.cl })).sort((a, b) => MOVEL.fundoDesce(6, b.L, b.C) - MOVEL.fundoDesce(6, a.L, a.C))[0], cm = v => nf(Math.round(v) / 10);
  const op = (f.fix === 'entre' ? [p.opt.t] : MOVEL.FG_ESPS).map(e => { const v = MOVEL.fundoDesce(e, g.L, g.C); return `<b>${e} mm</b> desce ${v < 1 ? 'menos de 1' : nf(Math.round(v))} mm${v > MOVEL.FG_DESCE ? ' (fraco para peso)' : ''}`; });
  return `<p class="hint">Maior gaveta deste móvel: ${cm(g.L)} × ${cm(g.C)} cm por dentro. Cheia, com uns ${Math.round(60 * g.L * g.C / 1e6)} kg, depois de um tempo o fundo de ${op.join(' e o de ')}. É conta nossa, para comparar.</p>${f.fix === 'rasgo' ? `<p class="hint">Rasgo de ${nf(f.larg)} mm de largura × ${f.prof} mm de fundura, a ${nf(f.y)} mm da borda de baixo. Vai no pedido da loja, com desenho.</p>` : ''}${multi() ? '<p class="hint">Vale para as gavetas de todos os módulos.</p>' : ''}`;
}
// desenho pequeno visto de cima (a frente embaixo): o móvel, as portas e a parede em cinza do lado escolhido
function icParede(e, d) {
  const par = x => `<rect x="${x}" y="2" width="7" height="32" fill="#bdbdbd" stroke="#8a8a8a"/><line x1="${x}" y1="2" x2="${x + 7}" y2="9" stroke="#8a8a8a"/><line x1="${x}" y1="11" x2="${x + 7}" y2="18" stroke="#8a8a8a"/><line x1="${x}" y1="20" x2="${x + 7}" y2="27" stroke="#8a8a8a"/>`;
  return `<svg class="icpar" viewBox="0 0 64 42" width="64" height="42" aria-hidden="true">${e ? par(2) : ''}${d ? par(55) : ''}<rect x="10" y="6" width="44" height="22" fill="#f3efe6" stroke="#33302a"/><line x1="10" y1="30" x2="31" y2="30" stroke="#1565c0" stroke-width="2.5"/><line x1="33" y1="30" x2="54" y2="30" stroke="#1565c0" stroke-width="2.5"/><text x="32" y="40" font-size="6.5" text-anchor="middle" fill="#666">frente</text></svg>`;
}
// na estante, o que vem do painel dela não aparece de novo nas opções do módulo
// fechamento das caixas (Klaus 26/12): por dentro, de ponta a ponta, ou só a base por dentro. Vale para todas as caixas do móvel
const FECHA = [['dentro', 'Por dentro'], ['fora', 'De ponta a ponta'], ['meio', 'Só a base por dentro']], fechaDe = o => o.caixaDentro ? 'dentro' : o.baseFora ? 'fora' : 'meio';
const fechar = v => optsTodos().forEach(q => { q.caixaDentro = v === 'dentro'; q.baseFora = v === 'fora'; });
const EST_FORA = ['encontro', 'parede', 'mesa', 'forro', 'costas', 'tamp', 'tampoT', 'bau', 'cobre', 'encPar'];
function htmlOpcoes() {
  $('#opcoes').innerHTML = OPCOES().map((x, i) => `<div class="opt ${abertos.has(x.id) ? 'aberto' : ''}" data-op="${x.id}">
    <div>${(q => `<b><span class="opcod">${q.cod}</span> ${esc(x.t)}</b><div class="val">${esc(x.v)}</div>${q.ps ? `<div class="opps">${esc(q.ps)}</div>` : ''}`)(opRef(x.id, i))}</div><button class="lnk" data-tg="${x.id}">${abertos.has(x.id) ? 'Fechar' : 'Editar ?'}</button>
    <div class="ed">${x.aj ? `<div class="ajuda">${esc(x.aj)}</div>` : ''}${x.seg ? `<div class="seg">${x.seg.map(([v, l]) => `<button data-sg="${x.id}" data-v="${v}" class="${String(x.cur !== undefined ? x.cur : x.v) === String(v) ? 'on' : ''}${x.segIc ? ' comic' : ''}">${x.segIc && x.segIc[v] ? x.segIc[v] : ''}${esc(l)}</button>`).join('')}</div>` : ''}
    ${x.seg2 ? `<label>Espessura</label><div class="seg">${x.seg2.map(([v, l]) => `<button data-sg2="${x.id}" data-v="${v}" class="${x.cur2 == v ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}${x.ed || ''}</div></div>`).join('');
}

// ---------- resultado ----------
let portasAbertas = false, TESTE = null, ver3d = false;
try { const v = localStorage.getItem('csm_3d'); ver3d = v === '1' || (v === null && /^#v/.test(location.hash)); } catch (e) { }   // o cliente abre direto no 3D
document.addEventListener('click', e => { const b = e.target.closest('[data-v3d]'); if (b) { ver3d = b.dataset.v3d === '1'; try { localStorage.setItem('csm_3d', ver3d ? '1' : '0'); } catch (er) { } render(); return; }
  if (e.target.closest('[data-enq]')) DESENHO3D.enquadrar(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-vport]'); if (b) { portasAbertas = b.dataset.vport === '1'; render(); } });
// vista explodida do 3D (ideia do MarcenaPro): as peças se afastam do centro para ver como o móvel se encaixa
let explodido = false, raioX = false;
document.addEventListener('click', e => { const b = e.target.closest('[data-raiox]'); if (b) { raioX = !raioX; render(); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-vexp]'); if (b) { explodido = !explodido; render(); } });
let drawMini = false; try { drawMini = localStorage.getItem('csm_drawmini') === '1'; } catch (e) { }
// tela cheia do 3D (Klaus 17/12: no celular o 3D ficava pequeno e cortado)
let cheia3d = false;
document.addEventListener('click', e => { if (e.target.closest('[data-cheia]')) { cheia3d = !cheia3d; render(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && cheia3d) { cheia3d = false; render(); } });
function puxaDesenho(mini) { drawMini = mini; $('#draw').classList.toggle('mini', mini); const b = $('#draw .puxa'); if (b) b.textContent = mini ? '▼ Puxe para ver o desenho' : '▲ Puxe para recolher o desenho'; try { localStorage.setItem('csm_drawmini', mini ? '1' : '0'); } catch (e) { } }
(function () {
  let y0 = null, moveu = false;
  document.addEventListener('touchstart', e => { if (e.target.closest('.puxa')) { y0 = e.touches[0].clientY; moveu = false; } }, { passive: true });
  document.addEventListener('touchmove', e => { if (y0 !== null && Math.abs(e.touches[0].clientY - y0) > 15) moveu = true; }, { passive: true });
  document.addEventListener('touchend', e => { if (y0 === null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null; if (moveu) { puxaDesenho(dy < 0); e.preventDefault(); } });
  document.addEventListener('click', e => { if (e.target.closest('.puxa')) puxaDesenho(!drawMini); });
})();
// tamanho do desenho na tela (px): a linha da parede e as folgas dos textos usam isso para ficarem finas e certas
function pxDes() { const d = $('#draw'), w = Math.max(200, (d && d.clientWidth || 340) - 22); const sv = d && d.querySelector('svg'), mh = sv ? parseFloat(getComputedStyle(sv).maxHeight) : NaN; return { w, h: mh > 0 ? mh : innerWidth <= 900 ? innerHeight * 0.36 : 420 }; }
// nas abas Peças e Documentos do celular os avisos ficam numa linha só (toque para abrir), para o conteúdo da aba aparecer logo
const avAberto = () => innerWidth > 900 || !/pecas|docs/.test(document.body.dataset.aba || '');
window.avisosAba = () => { const d = $('.lemb'); if (d) d.open = avAberto(); };
function render() {
  DESENHO.DES.abertas = !!portasAbertas;
  const naParede = multi() && R && R.mods && (p.estante || (p.parede && p.parede.L) || (p.pilha && p.pilha.pe));
  $('#draw').innerHTML = (naParede ? `<p class="hint" style="margin:0 4px 4px"><b>${p.estante ? 'A estante inteira' : 'Todo o conjunto na parede'}</b> (portas ${portasAbertas ? "abertas" : "fechadas"})</p>` + DESENHO.svg(DESENHO.vistas(R), '', pxDes()) + `<p class="hint" style="margin:8px 4px 4px"><b>Módulo aberto: ${esc(p.modulos[p.mi || 0].nome || '')}</b></p>` : '') + DESENHO.svg(DESENHO.vistas(r), '', pxDes()) + `<p class="hint" style="margin:6px 4px 0">Medidas em mm. Em azul, dentro de cada gaveta: largura × altura da frente; dentro de cada vão: largura × altura livre (alt. = só a altura). Caixa ${nf(r.W)} × ${nf(r.H)} × ${nf(r.Dcx)} mm · peso estimado ${Math.round(r.total)} kg com a carga.${multi() ? ` Mostrando o módulo ${(p.mi || 0) + 1} de ${p.modulos.length}.` : ''}</p>`;
  const temPorta = (R && R.portas && R.portas.length) || (r.portas && r.portas.length) || (R && R.altas && R.altas.length);
  const temBau = !!((R && R.bau) || (R && R.mods && R.mods.some(m => m.bau))), temFrente = temPorta || (R && R.gavs && R.gavs.length) || temBau;
  const chips3 = `<button class="chip ${ver3d ? '' : 'on'}" data-v3d="0">Medidas 2D</button><button class="chip ${ver3d ? 'on' : ''}" data-v3d="1">3D</button>`;
  const chipJ = (CLIENTE || JANELA) ? '' : '<button class="chip outraj" data-janela="1" title="Abre o desenho numa janela separada, para pôr no outro monitor. Ele muda junto, a cada alteração.">⧉ Abrir em outra janela</button>';
  const chipsP = (temFrente || DESENHO.DES.abertas) ? `<button class="chip ${DESENHO.DES.abertas ? '' : 'on'}" data-vport="0">${ver3d ? 'Fechado' : temBau && !temPorta ? 'Tampa fechada' : 'Portas fechadas'}</button><button class="chip ${DESENHO.DES.abertas ? 'on' : ''}" data-vport="1">${ver3d ? 'Aberto' : temBau && !temPorta ? 'Tampa aberta' : 'Portas abertas (ver por dentro)'}</button>` : '';
  if (ver3d) {
    $('#draw').innerHTML = `<div class="vbar">${chips3}<span class="vsep"></span>${chipsP}${chipsPar()}<button class="chip ${explodido ? 'on' : ''}" data-vexp="1" title="Afasta as peças para ver como o móvel se encaixa">${explodido ? '✕ Juntar as peças' : '💥 Vista explodida'}</button><button class="chip ${raioX ? 'on' : ''}" data-raiox="1" title="As chapas de fora ficam transparentes e as peças de dentro aparecem">${raioX ? '✕ Sair do raio-X' : '🩻 Raio-X'}</button><button class="chip" data-enq="1">⛶ Enquadrar</button><button class="chip cheia" data-cheia="1">${cheia3d ? '✕ Sair da tela cheia' : '⤢ Tela cheia'}</button>${chipJ}</div><div class="v3d" id="v3d"><p class="hint" style="padding:40px;text-align:center">Carregando o 3D…</p></div>${raioX ? `<p class="rxleg">${[['gaveta', 'Caixa da gaveta'], ['trilho', 'Corrediça'], ['prat', 'Prateleira e divisória']].map(([k, l]) => `<span><i style="background:#${DESENHO3D.RX[k].toString(16).padStart(6, '0')}"></i>${l}</span>`).join('')}<span><i class="vidro"></i>Chapas de fora</span></p>` : ''}<p class="hint" style="margin:6px 4px 0"><b>Um dedo</b> gira (suba para ver por baixo). <b>Dois dedos</b> arrastam o móvel para os lados, para cima e para baixo, e abrem ou fecham para aproximar. No mouse, o botão direito arrasta e a roda aproxima. <b>Enquadrar</b> volta ao começo. ${multi() ? 'Mostrando o projeto inteiro.' : ''} As cores são aproximadas.</p>`;
    DESENHO3D.mostrar($('#v3d'), R, !!portasAbertas, explodido, raioX).catch(() => { $('#v3d').innerHTML = '<p class="hint" style="padding:30px;text-align:center">Não foi possível abrir o 3D neste aparelho. Use as medidas 2D.</p>'; });
  } else $('#draw').insertAdjacentHTML('afterbegin', `<div class="vbar">${chips3 + (chipsP ? '<span class="vsep"></span>' : '')}${chipsP}${chipsPar()}${chipJ}</div>`);
  $('#draw').classList.toggle('is3d', !!ver3d); document.body.classList.toggle('cheio3d', !!(ver3d && cheia3d));
  $('#draw').insertAdjacentHTML('beforeend', '<div class="puxa" role="button" aria-label="Recolher ou abrir o desenho"></div>'); puxaDesenho(drawMini); if (CLIENTE || JANELA) $('#draw').classList.remove('mini');
  let h = '';
  const naEst = a => !!p.estante && /^(portaLarga|ledFundo|ledLoja)$/.test(a.id) && R.alertas.some(x => x.id === 'estante');   // o conserto é da estante inteira, não do módulo
  r.alertas.filter(a => !naEst(a)).forEach(a => h += `<div class="al erro">${esc(a.txt)}${a.fix ? ` <button class="lnk" data-fix="${a.id}" data-ai="${a.andar === undefined ? '' : a.andar}" data-col="${a.col === undefined || a.col === true ? '' : a.col}" data-colrep="${a.col === true ? 1 : ''}">Corrigir para mim: ${esc(a.fix)}</button>` : ''}</div>`);
  if (p.estante) R.alertas.filter(a => a.id === 'estante').forEach(a => h += `<div class="al erro">${esc(a.txt)} <button class="lnk" data-fix="estante" data-ai="" data-col="" data-colrep="" data-estfix="${esc(JSON.stringify(a.patch))}">Corrigir para mim: ${esc(a.fix)}</button></div>`);
  if (multi()) R.mods.forEach(m => { const la = m.alertas.filter(a => !naEst(a)); if (m !== R.modDe(p.mi || 0) && la.length) h += `<div class="al erro">${esc(m.mod.nome)}: ${la.length} problema${la.length > 1 ? 's' : ''} para corrigir. <button class="lnk" data-abremod="${R.indiceDe(m.mod.k)}">Abrir esse módulo</button></div>`; });
  if (mudou.length) h += `<div class="al mud"><b>O que mudou</b>${IMPACTO ? `<p class="segp"><b>Mexeu em:</b> ${IMPACTO.mexeu.map(esc).join(', ') || 'quantidade de ferragens'}.${IMPACTO.igual.length ? ` <b>Ficou igual:</b> ${IMPACTO.igual.map(esc).join(', ')}.` : ''}</p>` : ''}<ul style="margin:4px 0 0;padding-left:20px">${mudou.map(m => `<li>${esc(m)}</li>`).join('')}</ul></div>`;
  { const av = r.avisos.map(a => `<div class="al aviso">${esc(a)}</div>`).join(''); h += r.avisos.length > 1 ? `<details class="lemb" ${avAberto() ? 'open' : ''}><summary>⚠️ <b>${r.avisos.length} avisos para ler antes de cortar</b></summary>${av}</details>` : av; }
  h = htmlPapel() + htmlTrava() + h;
  $('#alertas').innerHTML = h; $('#medFora').innerHTML = htmlFora(r);
  htmlIrLoja(); document.querySelectorAll('#docs button').forEach(b => b.disabled = R.alertas.length > 0 && !b.dataset.ir);
  $('#docMed').innerHTML = R.alertas.length ? '' : medOk() ? (p.medidas ? '<p class="hint">📏 Medidas reais conferidas: os documentos saem liberados para cortar.</p>' : '') : '<p class="medfx">📏 <b>Só para orçar.</b> Para liberar o corte, preencha as medidas reais. <button class="lnk" data-medir="1">Preencher</button></p>';
  $('#docLojaT').textContent = !R.alertas.length && !medOk() ? '1. Pedido para a loja (só para orçar)' : '1. Pedido para a loja';
  $('#docCod').textContent = R.alertas.length ? 'Corrija os avisos em vermelho para liberar os documentos.' : `Código ${PDFS.codigo(p)} · conferência ${SEGURANCA.numero(R)} · todos os documentos saem com o mesmo código, para não misturar versões. Montagem: ${TEXTOS.esforco(R).txt}.`;
  if (!CLIENTE && !JANELA) { $('#docPasso').innerHTML = htmlPasso(); $('#docJunto').innerHTML = R.alertas.length ? '' : htmlDocJunto(); const J = juntoDe(p), par = parDe(p); $('#movNome').textContent = p.nome || 'Móvel'; $('#movSub').textContent = (J ? `Móvel ${J.letra} de ${J.n} · ` : par ? (p.par.papel === 'espelho' ? 'Espelho · ' : 'Tem par espelhado · ') : '') + (R.alertas.length ? '' : MOVEL.totalChapas(R).txt + ' · ') + (nomeCli(p) || PDFS.codigo(p)); if (J) $('#docLojaT').textContent += ' · só deste móvel'; $('#docEtqD').textContent = `${nPecas(R)} etiquetas, uma por peça, com o mesmo código da lista. ${J ? `Saem com a letra ${J.letra}, iguais às do Plano de corte junto: não precisa imprimir as duas.` : 'Folha A4 de etiquetas 3 × 8 (70 × 37 mm) ou papel comum.'}${medOk() ? '' : ' Imprima as definitivas depois das medidas reais.'}`; }
  if (CLIENTE) htmlCliente();
  if (typeof docsListaUI === 'function' && !CLIENTE && !JANELA) try { $('#docVid').hidden = !temVidro(); rotUI(); } catch (e) { }
  $('#bDesfazer').disabled = $('#bDesfazer2').disabled = !pilha.length;
  renderTab(); cliBox(); espelhoTrava();
  document.body.classList.toggle('travado', TRAVA.includes(p.status));
  $('#lockTxt').textContent = `Este projeto está "${p.status}" na versão v${p.versao}. Para mudar alguma medida, crie a versão v${p.versao + 1}: os PDFs saem com a versão nova.`;
}
// desenho de uma chapa do plano de corte (peças coloridas com o Nº)
function corPeca(id) { return `hsl(${MOVEL.matiz(id)},60%,82%)`; }
// código dentro da peça: sempre aparece (Klaus 23/12: a P12 saía sem nome); em peça estreita e em pé, o texto vira
function codSvg(q, base) {
  const m = Math.min(q.w, q.h), emPe = q.h > q.w * 1.2 && q.w < 260, comp = emPe ? q.h : q.w, x = q.x + q.w / 2, y = q.y + q.h / 2;
  const fs = Math.max(26, Math.min(base, m * 0.72, (comp - 12) / (String(q.id).length * 0.66)));
  return `<text x="${x}" y="${y}" font-size="${fs}" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" font-weight="bold"${emPe ? ` transform="rotate(-90 ${x} ${y})"` : ''}>${q.id}</text>`;
}
// legenda do plano: código, nome e quantidade, na mesma cor do desenho
// nomes = { A: nome do móvel }: no plano junto, a lista vem separada por móvel, com o nome (Klaus 27/12)
function legPlano(ps, nomes) { const it = l => `<div>${l.map(x => `<span><i style="background:${corPeca(x.id)}"></i><b>${x.id}</b> ${esc(x.nome)} <small>× ${x.qtd}</small></span>`).join('')}</div>`; return `<details class="legp" open><summary><b>Qual peça é qual</b> (toque numa peça do desenho para ver a medida)</summary>${nomes ? Object.keys(nomes).map(k => `<h4 class="legm">${movNome(k, nomes)}</h4>${it(ps.filter(x => x.movel === k))}`).join('') : it(ps)}</details>`; }
const movNome = (k, nomes) => `<span class="jl">${k}</span> ${esc(nomes[k])}`;
function svgChapa(c, veio, ch) {
  ch = ch || MOVEL.CHAPA; const L = ch.L, C = ch.C, W = c.meia ? L / 2 : L;
  let g = `<rect x="0" y="0" width="${W}" height="${C}" fill="#e3e5e8" stroke="#555" stroke-width="6"/>`;
  c.pecas.forEach(q => { const fs = Math.max(80, Math.min(110, Math.min(q.w, q.h) / 3.2));
    g += `<g data-pc="${q.id}"><rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" fill="${corPeca(q.id)}" stroke="#333" stroke-width="4"/>` + codSvg(q, fs)
      + (Math.min(q.w, q.h) > 260 ? `<text x="${q.x + q.w / 2}" y="${q.y + q.h / 2 + fs * 1.05}" font-size="${fs * 0.65}" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif">${nf(q.w)} × ${nf(q.h)}</text>` : '') + '</g>'; });
  (c.sobras || []).forEach(q => { g += `<rect x="${q.x + 8}" y="${q.y + 8}" width="${q.w - 16}" height="${q.h - 16}" fill="none" stroke="#1e7b3c" stroke-width="8" stroke-dasharray="30 20"/>`;
    if (q.letra) { const rr = Math.max(45, Math.min(110, Math.min(q.w, q.h) / 2 - 12)); g += `<circle cx="${q.x + q.w / 2}" cy="${q.y + q.h / 2}" r="${rr}" fill="#1e7b3c"/><text x="${q.x + q.w / 2}" y="${q.y + q.h / 2}" font-size="${rr * (q.letra.length > 2 ? 0.85 : 1.05)}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-weight="bold" font-family="sans-serif">${q.letra}</text>`; } });
  if (veio) g += `<g stroke="#8a5a2b" stroke-width="10" fill="#8a5a2b"><line x1="${W - 520}" y1="${C - 70}" x2="${W - 120}" y2="${C - 70}"/><path d="M${W - 120} ${C - 110} L${W - 50} ${C - 70} L${W - 120} ${C - 30}Z"/></g><text x="${W - 560}" y="${C - 70}" font-size="70" text-anchor="end" dominant-baseline="middle" fill="#8a5a2b" font-family="sans-serif">veio</text>`;
  return `<svg viewBox="-10 -10 ${W + 20} ${C + 20}" style="width:100%;max-width:${c.meia ? 360 : 700}px;height:auto;display:block;background:#fff">${g}</svg>`;
}
// sobras aproveitáveis (lado menor ≥ 6 cm) ganham um número (S1, S2...) no desenho e na lista. Eram letras, mas letra agora é só do móvel (Klaus 23/12)
const sobrasUteis = c => (c.sobras || []).filter(q => Math.min(q.w, q.h) >= 60);
function letrasSobras(r) { let k = 0; r.chapas.forEach(e => e.chapas.forEach(c => { (c.sobras || []).forEach(q => delete q.letra); sobrasUteis(c).forEach(q => { q.letra = 'S' + (++k); }); })); }
function sobrasHtml(c) {
  const sb = sobrasUteis(c);
  if (!sb.length) return '';
  return `<ul class="sobras">${sb.map(q => `<li><span class="sl">${q.letra}</span><b>Sobra de ${nf(Math.round(Math.max(q.w, q.h)) / 10)} × ${nf(Math.round(Math.min(q.w, q.h)) / 10)} cm</b>: dá para ${esc(MOVEL.usoSobra(q.w, q.h))}.</li>`).join('')}</ul>`;
}
// medida de cada gaveta e de cada vão (Klaus 22/12)
// caixa × tamponamento × frentes (Klaus 22/12): quem digita 40 com sobra de 1 cm recebe uma caixa de 38, e isso precisa estar escrito
function htmlFora(r) {
  if (r.bau) return ''; const m = MOVEL.medidasFora(r), c = v => nf(v / 10), l = [];
  if (!m.tm && !m.eFr) return '';
  l.push(`<li><b>Caixa:</b> ${c(m.cx.L)} × ${c(m.cx.P)} cm</li>`);
  if (m.tm) l.push(`<li><b>Tamponamento (${esc(r.idDe('tamp'))}):</b> ${c(m.tm.L)} × ${c(m.tm.P)} cm. ${m.tm.sob ? `Passa ${c(m.tm.sob)} cm de cada lado` : 'Justo com a caixa nos lados'}${m.tm.rec ? ' e fica recuado na frente, para os dedos pegarem a porta' : m.eFr ? (m.tm.frente >= 0 ? ` e ${m.tm.frente ? c(m.tm.frente) + ' cm' : 'fica rente'} na frente das portas e gavetas` : `, mas <b>fica ${c(-m.tm.frente)} cm atrás</b> da frente das portas e gavetas`) : m.tm.frente > 0 ? ` e ${c(m.tm.frente)} cm na frente` : ''}</li>`);
  if (m.eFr) l.push(`<li><b>Portas e gavetas:</b> ficam por fora da caixa e somam ${c(m.eFr)} cm. Da parede até o ponto mais à frente: ${c(m.total)} cm, sem contar puxador</li>`);
  return `<div class="al fora"><b>Largura × profundidade de cada parte</b><ul style="margin:4px 0 0;padding-left:18px">${l.join('')}</ul>${m.tm && m.tm.sob ? `<p class="hint" style="margin:6px 0 0">Quer a caixa com ${c(r.p.L)} cm de largura? Digite ${c(r.p.L + 2 * m.tm.sob)} na largura.</p>` : ''}</div>`;
}
function htmlMedidas(r) {
  const m = MOVEL.medidasDentro(r), x = (...v) => v.map(nf).join(' × ');
  return (m.gav.length ? `<h3 class="tmed">Medida de cada gaveta (mm)</h3><table class="tmed"><thead><tr><th>Gaveta</th><th>Frente<br><small>largura × altura</small></th><th>Por dentro<br><small>largura × profundidade × altura</small></th></tr></thead><tbody>${m.gav.map(g => `<tr><td>${esc(g.nome)}</td><td>${g.frente ? (g.id ? `<small>${g.id}</small> ` : '') + `<b>${x(...g.frente)}</b>` : 'sem frente própria'}</td><td>${x(...g.dentro)}</td></tr>`).join('')}</tbody></table>` : '')
    + (m.vaos.length ? `<h3 class="tmed">Medida livre de cada vão (mm)</h3><table class="tmed"><thead><tr><th>Vão</th><th>Largura × altura livre</th></tr></thead><tbody>${m.vaos.map(v => `<tr><td>${esc(v.nome)}</td><td><b>${x(v.larg, v.alt)}</b></td></tr>`).join('')}</tbody></table>` : '')
    + (m.gav.length || m.vaos.length ? '<h3 class="tmed">Lista de peças</h3>' : '');
}
const nPecas = x => x.pecas.reduce((t, y) => t + y.qtd, 0);
// ---------- prévia de custo (Klaus 25/12) ----------
// Os preços ficam só neste aparelho, fora do projeto: não vão no link do cliente nem no pedido para a loja.
const PKEY = 'csm_precos_v1';
function precos() { let t = null; try { t = JSON.parse(localStorage.getItem(PKEY)); } catch (e) { } return Object.assign({ itens: {}, proj: {}, lucro: 0, em: 0 }, t || {}); }
function precosSalvar(t) { t.em = Date.now(); try { localStorage.setItem(PKEY, JSON.stringify(t)); } catch (e) { toast('Não coube no aparelho. Apague projetos antigos e tente de novo.'); } }
// mão de obra, outros custos e lucro: cada móvel tem os seus; a cópia e o espelhado começam com os do original
function extras(x, T) { let e = T.proj[x.id] || (x.par && T.proj[x.par.id]) || (x.copiaDe && T.proj[x.copiaDe]);
  if (!e) { const raiz = x.copiaDe || x.id, y = Object.values(todos()).find(y => T.proj[y.id] && (y.copiaDe === raiz || y.par && y.par.id === x.id)); e = y ? T.proj[y.id] : {}; }
  return { mao: e.mao, outros: e.outros, lucro: e.lucro === undefined ? T.lucro : e.lucro, loja: e.loja }; }
// o móvel fechado com uma loja usa os preços, o valor fechado e o frete dela, enquanto as chapas dele forem dessa loja. Sem loja fechada, vale a tabela geral
function precosDe(x, T) {
  const o = x.par && x.par.papel === 'espelho' && T.proj[x.par.id], id = (o || extras(x, T)).loja, l = id && x.lojas && x.lojas.chapas && x.lojas.chapas.id === id && lojas().find(y => y.id === id), O = l && orcs(); if (!l || !O.lojas[id]) return { itens: T.itens, ex: {} };
  const d = COMPARAR.de(O, id), ferr = COMPARAR.vendeFerr(d, l), mv = [x.id, x.par && x.par.id, x.copiaDe].find(k => k && COMPARAR.fechado(d, k)); return { id, nome: l.nome, ferr, itens: COMPARAR.tabela(d, T.itens, ferr), ex: COMPARAR.extras(d, mv), foto: mv && d.cot[mv].foto, semFrete: typeof d.cond.frete !== 'number' };
}
function contaDe(x, rr, T) { const t = precosDe(x, T), K = PRECO.conta(PRECO.itens(rr), t.itens, Object.assign(extras(x, T), t.ex)); if (t.id) Object.assign(K, { loja: t.nome, lojaId: t.id, ferrLoja: t.ferr, semFrete: t.semFrete, velho: t.foto ? COMPARAR.mudou(t.foto, rr) : [] }); return K; }
// móveis que entram na soma: os do cliente que estão juntos; sem nome de cliente, o par espelhado e as cópias
function grupoCusto() {
  if (CLIENTE || JANELA) return []; const t = Object.assign(todos(), { [p.id]: p }), cn = nomeCli(p); let ls;
  if (cn) { const fora = juntaFora(cn); ls = Object.values(t).filter(x => normCli(nomeCli(x)) === normCli(cn) && !fora.includes(x.id)); }
  else { const raiz = x => x.copiaDe || x.id, ids = new Set([raiz(p), p.id]); if (p.par) ids.add(p.par.id); ls = Object.values(t).filter(x => !nomeCli(x) && (ids.has(x.id) || ids.has(raiz(x)) || x.par && ids.has(x.par.id))); }
  return ls.some(x => x.id === p.id) && ls.length > 1 ? ls.sort((a, b) => String(a.id).localeCompare(String(b.id))) : [];
}
const faltaTxt = n => n ? `${n > 1 ? `faltam ${n} preços` : 'falta 1 preço'}` : '';
function resumoGrupo(C, T) {
  const ls = C.projs.map(({ p: x, R: rr, letra }) => ({ letra, nome: x.nome, k: contaDe(x, rr, T) })), s = f => ls.reduce((a, l) => a + f(l.k), 0), umaSo = ls.every(l => l.k.lojaId === ls[0].k.lojaId && !l.k.fech), junto = umaSo ? PRECO.conta(PRECO.itens(C), precosDe(C.projs[0].p, T).itens, {}) : null;
  // lojas diferentes ou valor fechado: não dá para saber quanto custaria tudo numa compra só
  return { ls, material: s(k => k.material), extra: s(k => k.mao + k.outros + k.frete), frete: s(k => k.frete), lucro: s(k => k.lucro), preco: s(k => k.preco), junto: junto ? junto.material : null, faltam: junto ? junto.faltam : s(k => k.faltam), nada: junto ? junto.nada : ls.every(l => l.k.nada) };
}
function htmlGrupoCusto(C) {
  const T = precos(), G = resumoGrupo(C, T), d = PRECO.din, n = G.ls.length; if (G.nada) return `<div class="al chp"><b>💰 Custo dos ${n} móveis</b><p class="segp">Digite os preços da madeireira na aba Custo. O app mostra o valor de cada móvel e o total dos ${n}.</p></div>`;
  const dif = Math.round((G.material - G.junto) * 100) / 100;
  return `<div class="al chp cst"><b>💰 Custo dos ${n} móveis${G.faltam ? ' (parcial)' : ''}</b>${G.faltam ? `<p class="segp falta">⚠️ ${faltaTxt(G.faltam)}: os valores ainda vão subir.</p>` : ''}
    <table><thead><tr><th>Móvel</th><th>Material</th><th>Mão de obra e outros</th><th>Preço ${G.faltam ? 'parcial' : 'sugerido'}</th></tr></thead><tbody>${G.ls.map(l => `<tr><td><span class="jl">${l.letra}</span> ${esc(l.nome)}</td><td>${d(l.k.material)}</td><td>${d(l.k.mao + l.k.outros + l.k.frete)}</td><td><b>${d(l.k.preco)}</b></td></tr>`).join('')}<tr class="tt"><td><b>Total dos ${n}</b></td><td><b>${d(G.material)}</b></td><td><b>${d(G.extra)}</b></td><td><b>${d(G.preco)}</b></td></tr></tbody></table>
    ${G.frete ? '<p class="segp">O frete está somado em cada móvel. Se a loja entregar tudo de uma vez, conte um frete só.</p>' : ''}<p class="segp">${G.junto === null ? 'Os móveis estão em lojas diferentes ou com valor fechado. Por isso, o app não calcula o preço da compra toda junta.' : dif > 0 ? `<b>Comprando tudo junto</b>, o material dos ${n} custa ${d(G.junto)}: ${d(dif)} a menos, porque os móveis dividem as chapas e as caixas de parafuso.` : dif < 0 ? `Comprando tudo junto, o material custaria ${d(G.junto)}: aqui não compensa juntar.` : 'Comprando junto ou separado, o material custa o mesmo.'}</p></div>`;
}
function cstTopo(K) {
  const d = PRECO.din, q = K.linhas.length;
  if (K.nada && !K.custo) return `<b>💰 Prévia de custo deste móvel</b><p class="segp">Digite os preços da madeireira aqui embaixo, aos poucos. Comece pelas chapas: a prévia já aparece. O preço fica guardado e vale para todos os móveis.</p>`;
  const lj = K.loja ? `<p class="segp">🤝 Fechado com a loja <b>${esc(K.loja)}</b>: ${K.fech ? 'vale o valor que ela passou' : 'valem os preços dela'}.${K.semFrete ? ' <span class="falta">Falta dizer o frete.</span>' : ''} <button class="lnk" data-cmp="precos|${esc(K.lojaId)}">Ver os preços dela</button></p>${K.velho.length ? `<p class="segp falta">⚠️ O móvel mudou depois do orçamento (${esc(K.velho.slice(0, 3).join('; '))}). Peça o valor de novo à loja.</p>` : ''}` : '';
  return `<b>💰 ${K.faltam ? 'Prévia parcial' : 'Custo deste móvel'}: ${d(K.custo)}</b>${K.faltam ? `<p class="segp falta">⚠️ ${faltaTxt(K.faltam)[0].toUpperCase() + faltaTxt(K.faltam).slice(1)} de ${q}. O valor ainda vai subir: não passe este preço ao cliente.</p>` : K.fech ? '' : `<p class="segp">✔ Todos os ${q} preços estão preenchidos.</p>`}${lj}
    <table><tbody>${K.fech ? `<tr><td>Valor fechado da loja</td><td></td><td>${d(K.fech.v)}</td></tr>` : ''}${K.grupos.filter(g => !g.cob).map(g => `<tr><td>${g.t}</td><td>${g.faltam ? `<small class="falta">${faltaTxt(g.faltam)}</small>` : ''}</td><td>${g.faltam === g.linhas.length ? '-' : d(g.total)}</td></tr>`).join('')}<tr><td>Mão de obra e outros</td><td></td><td>${d(K.mao + K.outros)}</td></tr>${K.loja ? `<tr><td>Frete da loja</td><td></td><td>${K.semFrete ? '-' : d(K.frete)}</td></tr>` : ''}<tr class="tt"><td colspan="2"><b>Custo${K.faltam ? ' até agora' : ''}</b></td><td><b>${d(K.custo)}</b></td></tr><tr><td>Lucro</td><td>${PRECO.nf(K.pct)}%</td><td>${d(K.lucro)}</td></tr><tr class="tt"><td colspan="2"><b>Preço ${K.faltam ? 'parcial' : 'sugerido'}</b></td><td><b>${d(K.preco)}</b></td></tr></tbody></table>`;
}
const cstVal = v => typeof v === 'number' ? v.toFixed(2).replace('.', ',') : '';
function cstLinha(i, t, so) {   // so = tabela geral, sem a quantidade deste móvel
  t = t || {}; const un = i.un === 'm' ? 'm' : PRECO.UN[i.un][0];
  return `<div class="pcl" data-pl="${esc(i.k)}"><div class="pcn"><b>${esc(i.nome)}</b>${so ? '' : `<small>Precisa: ${esc(i.txt)}</small>`}</div>
    <label>R$ <input inputmode="decimal" data-pv="${esc(i.k)}" placeholder="0,00" value="${cstVal(t.v)}" aria-label="Preço de ${esc(i.nome)}"></label>${i.pac ? `<label>por <input inputmode="decimal" data-pq="${esc(i.k)}" placeholder="${i.un === 'm' ? 'metros' : 'quantos'}" title="${esc(i.dica || '')}" value="${t.q ? PRECO.nf(t.q) : ''}" aria-label="Quantos vêm: ${esc(i.nome)}"> ${i.un === 'm' ? 'm' : 'un.'}</label>` : `<span class="pcu">por ${un}</span>`}${so ? '' : `<span class="pcs" data-ps="${esc(i.k)}"></span>`}</div>`;
}
let CSTI = {};   // itens que estão na tela, pela chave: o preço guarda o nome para aparecer na tabela geral
function htmlCusto() {
  const T = precos(), its = PRECO.itens(R), ex = extras(p, T), pd = precosDe(p, T), esp = p.par && p.par.papel === 'espelho'; CSTI = Object.fromEntries(its.map(i => [i.k, i]));
  const f = (id, l, ph) => `<div><label>${l}</label><input inputmode="decimal" data-px="${id}" placeholder="${ph}" value="${id === 'lucro' ? (ex.lucro ? PRECO.nf(ex.lucro) : '') : cstVal(ex[id] || undefined)}"></div>`;
  return `<div class="al chp cst" id="cstTopo"></div><p class="hint">🔒 Só você vê: os preços ficam neste aparelho e não saem no link do cliente nem no pedido para a loja. Se a loja não cobra ou você já tem o item, digite 0. ${ajudaBt('custo')}</p>
    <div class="acts"><button data-cmp="abrir">⚖️ Comparar lojas</button>${pd.id ? '<button data-cmp="soltar">Voltar para a tabela geral</button>' : ''}</div>
    ${PRECO.GRUPOS.map(([g, t]) => { const l = its.filter(i => i.g === g); return l.length ? `<h3 class="tmed">${t}</h3>${g === 'fita' ? '<p class="hint">Se a loja vende por metro, escreva "por 1 m". Se vende o rolo, escreva quantos metros vêm nele.</p>' : ''}<div${pd.id && (g !== 'ferr' || pd.ferr) ? ` data-tabl="${esc(pd.id)}"` : ''}>${l.map(i => cstLinha(i, pd.itens[i.k])).join('')}</div>` : ''; }).join('')}
    <h3 class="tmed">Mão de obra, outros custos e lucro</h3><div class="row2">${f('mao', 'Mão de obra (R$)', '0,00')}${f('outros', pd.id ? 'Furos, rasgos, vidro... (R$)' : 'Frete, furos, rasgos, vidro... (R$)', '0,00')}${f('lucro', 'Lucro sobre o custo (%)', 'Ex.: 40')}</div>${esp ? '<p class="hint">Este é o espelhado: se você não mexer aqui, ele usa os valores do original.</p>' : ''}
    <div class="acts"><button class="pri" data-cst="contrato">Usar este preço no contrato</button><button data-cst="pdf">Baixar a prévia em PDF</button><button data-cst="tabela">Ver a tabela de preços toda</button></div><div id="cstGrupo"></div>`;
}
let cstEsp = 0;
function cstPinta() {
  if (!$('#cstTopo')) return; const K = contaDe(p, R, precos());
  $('#cstTopo').innerHTML = cstTopo(K); K.linhas.forEach(l => { const e = document.querySelector(`#tab [data-ps="${CSS.escape(l.k)}"]`); if (e) { e.textContent = l.cob ? 'no valor fechado' : l.falta || (l.emb && !l.meia && l.pac && l.q !== 1 ? `${PRECO.nf(l.emb)} × = ` : '') + PRECO.din(l.sub); e.classList.toggle('falta', !!l.falta); } });
  clearTimeout(cstEsp); cstEsp = setTimeout(() => { const el = $('#cstGrupo'), ls = grupoCusto(); if (!el) return; if (!ls.length) { el.innerHTML = ''; return; } try { el.innerHTML = htmlGrupoCusto(MOVEL.calcCliente(ls)); } catch (er) { console.error(er); el.innerHTML = ''; } }, 250);
}
function cstLinhaChapas() {   // resumo embaixo do total de chapas
  const K = contaDe(p, R, precos()), g = K.grupos[0], bt = t => `<button class="lnk" data-cst="ir">${t}</button>`;
  return `<p class="segp">💰 ${K.nada ? bt('Digitar os preços da madeireira e ver o custo') : `Chapas: <b>${g.faltam === g.linhas.length ? 'falta preço' : PRECO.din(g.total)}</b>${g.faltam && g.faltam < g.linhas.length ? ` (${faltaTxt(g.faltam)})` : ''} · Custo ${K.faltam ? 'parcial' : 'total'}: <b>${PRECO.din(K.custo)}</b>. ${bt('Ver a prévia')}`}</p>`;
}
function cstTabela() {
  const T = precos(), m = {}; Object.entries(T.itens).forEach(([k, t]) => { if (t.nome) m[k] = Object.assign({ k }, t); });
  Object.values(Object.assign(todos(), { [p.id]: p })).forEach(x => { try { const y = JSON.parse(JSON.stringify(x)); PRECO.itens(MOVEL.ehMulti(y) ? MOVEL.calcProjeto(y) : MOVEL.calcular(y)).forEach(i => { m[i.k] = i; }); } catch (e) { } });
  CSTI = Object.assign({}, m); const l = Object.values(m);
  dialogo(`<h3 style="margin-top:0">💰 Tabela de preços</h3><p class="hint">Tudo o que os seus móveis salvos usam. Preencha aos poucos: cada preço vale para todos os móveis. Para tirar um preço, apague o número.</p>${PRECO.GRUPOS.map(([g, t]) => { const a = l.filter(i => i.g === g).sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR', { numeric: true })); return a.length ? `<h3 class="tmed">${t}</h3>${a.map(i => cstLinha(i, T.itens[i.k], true)).join('')}` : ''; }).join('')}`);
}
document.addEventListener('input', e => {
  const d = e.target.dataset || {}, s = e.target.value; if (d.pv === undefined && d.pq === undefined && d.px === undefined) return;
  const v = PRECO.ler(s), ruim = s.trim() !== '' && (v === null || d.pq !== undefined && !(v > 0) || d.px === 'lucro' && v > 1000); e.target.classList.toggle('ruim', ruim);
  const T = precos(), GER = T;
  if (d.px) { const ex = Object.assign({}, extras(p, T)); if (s.trim() === '' || ruim) ex[d.px] = 0; else ex[d.px] = v; T.proj[p.id] = ex; if (d.px === 'lucro') T.lucro = ex.lucro; }
  else { const tl = e.target.closest('[data-tabl]'), O = tl && orcs(), D = tl && (O.lojas[tl.dataset.tabl] = COMPARAR.de(O, tl.dataset.tabl)), T = D || GER, k = d.pv !== undefined ? d.pv : d.pq, i = CSTI[k] || {}, t = T.itens[k] = Object.assign({}, T.itens[k], { nome: i.nome, g: i.g, un: i.un, pac: i.pac, dica: i.dica, em: Date.now() }), c = d.pv !== undefined ? 'v' : 'q'; if (s.trim() === '' || ruim) delete t[c]; else t[c] = v; if (t.v === undefined && !t.q) delete T.itens[k]; if (D) { orcSalvar(O); cstPinta(); cmpTopo(); return; } }
  precosSalvar(T); cstPinta(); cmpTopo();
});
$('#dlg').addEventListener('close', () => { if (aba === 'custo') renderTab(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cst]'); if (!b) return; const a = b.dataset.cst;
  if (a === 'ir') { if ($('#dlg').open) $('#dlg').close(); window.APPUI.aba('custo'); $('#cPecas').scrollIntoView({ block: 'start' }); return; }
  if (a === 'tabela') return cstTabela();
  const K = contaDe(p, R, precos());
  if (K.nada) { toast('Digite pelo menos o preço das chapas.'); return; }
  if (a === 'pdf') return void seguro(() => { const ls = grupoCusto(), G = ls.length ? resumoGrupo(MOVEL.calcCliente(ls), precos()) : null; PDFS.custo(R, K, G).save(`so-para-mim-custo-${arq(p.nome)}.pdf`); });
  if (K.faltam) { toast(`Ainda ${faltaTxt(K.faltam)}. Preencha tudo (0 se não paga) para o contrato não sair com valor menor.`); return; }
  if (K.semFrete || K.velho && K.velho.length) { toast(K.semFrete ? `Falta dizer o frete da loja ${K.loja}. Escreva 0 se ela não cobra.` : 'O móvel mudou depois do orçamento da loja. Atualize o valor antes de passar ao cliente.', 5000); return; }
  p.contrato = Object.assign({}, p.contrato, { valor: PRECO.din(K.preco).slice(3) }); const en = PRECO.ler(p.contrato.entrada); p.contrato.resto = en !== null && en <= K.preco ? PRECO.din(K.preco - en).slice(3) : ''; salvar(); formContrato(); toast('Valor colocado no contrato. Você ainda pode mudar.');
});
// total de chapas por cor e no geral (Klaus 24/12)
function htmlChapas(x) {
  const T = MOVEL.totalChapas(x), so = multi() && !x.mods;
  return `<div class="al chp"><b>🪵 Total de chapas ${so ? 'só deste módulo' : 'deste móvel'}: ${T.txt}</b><table><thead><tr><th>Cor do MDF</th><th>Por espessura</th><th>Chapas</th></tr></thead><tbody>${T.cores.map(c => `<tr><td>${esc(c.cor)}</td><td>${c.esps.map(e => `${nf(e.esp)} mm: ${e.txt}`).join('<br>')}</td><td><b>${c.txt}</b></td></tr>`).join('')}<tr class="tt"><td colspan="2"><b>Total</b></td><td><b>${T.txt}</b></td></tr></tbody></table><p class="hint">Estimativa com a chapa de ${MOVEL.mmChapa(x.chapas.ch || MOVEL.CHAPA)}. ${so ? 'Os módulos dividem as chapas: para comprar, use o total do móvel inteiro.' : 'A loja confirma no programa de corte dela.'}</p>${so || CLIENTE || JANELA ? '' : cstLinhaChapas()}</div>`;
}
const htmlCodigo = () => `<p class="codx">🏷️ <b>P01</b> é o código da peça. É o mesmo no desenho, no plano de corte, nos PDFs e na etiqueta. ${ajudaBt('codigo')}</p>`;
// quantidade final (Klaus 23/12): com 2 ou mais móveis do cliente, a tela é sempre de um móvel só; a soma está no plano junto
function juntoDe(x) {
  const cn = nomeCli(x); if (!cn || CLIENTE || JANELA) return null;
  const fora = juntaFora(cn), ls = doCliente(cn).filter(y => !fora.includes(y.id)), k = ls.findIndex(y => y.id === x.id);
  return ls.length > 1 && k >= 0 ? { letra: String.fromCharCode(65 + k), n: ls.length, cod: PDFS.codJunto(cn, ls), cli: cn } : null;
}
function htmlJunto() {
  if (CLIENTE || JANELA) return '';
  const J = juntoDe(p), par = parDe(p), cn = nomeCli(p), q = nPecas(R), ex = R.pecas[0].id;
  if (J) return `<div class="al junto"><b>⚠️ Quantidade de 1 móvel só: ${q} peças</b><p class="segp">${esc(J.cli)} tem <b>${J.n} móveis</b> no plano junto. Neste plano, este é o <span class="jl">${J.letra}</span>: a peça ${ex} daqui aparece como <b>${J.letra}-${ex}</b>. A <b>quantidade final</b> dos ${J.n} móveis, para conferir e para a loja orçar, está no PDF <b>Plano de corte junto</b>.</p><button class="pri" data-junta="${esc(cn)}">♻ Ver a quantidade final dos ${J.n} móveis</button> ${ajudaBt('quantidade')}</div>`;
  if (par) return `<div class="al junto"><b>⚠️ Quantidade de 1 móvel só: ${q} peças</b><p class="segp">Este móvel tem um par espelhado, e o par não está nesta conta. ${cn ? 'Um dos dois está separado do plano junto. Assim, a loja precisa do pedido de cada um.' : 'Preencha o nome do cliente (aba Medidas, "Profissional e cliente") para juntar os dois num pedido só. Sem isso, a loja precisa do pedido de cada um.'}</p>${cn && doCliente(cn).length > 1 ? `<button class="pri" data-junta="${esc(cn)}">♻ Escolher os móveis do plano junto</button> ` : ''}${ajudaBt('quantidade')}</div>`;
  const n = cn ? doCliente(cn).filter(x => x.id !== p.id).length : 0;
  return n ? `<div class="al ok">${esc(cn)} tem mais ${n} móve${n > 1 ? 'is' : 'l'} salvo${n > 1 ? 's' : ''}. <button class="lnk" data-junta="${esc(cn)}">♻ Juntar as sobras num plano de corte só</button></div>` : '';
}
// em que passo o projeto está e o que fazer agora
const PASSOSP = ['Projetar', 'Orçar', 'Medir', 'Cortar', 'Montar'];
function htmlPasso() {
  const J = juntoDe(p), st = p.status, ln = (t, a) => `<button class="lnk" ${a}>${t}</button>`, pl = J ? 'o <b>Plano de corte junto</b>' : 'o <b>1. Pedido para a loja</b>';
  const k = R.alertas.length ? 0 : st === 'montado' ? 5 : st === 'cortado' ? 4 : medOk() ? 3 : st === 'rascunho' ? 1 : 2;
  const t = [`Corrija o que está em vermelho. Os documentos só saem depois disso.`, `O projeto está certo. Mande ${pl} para a loja fazer o preço. Ainda não é para cortar.`, `Na loja, meça a chapa e as ferragens de verdade e ${ln('preencha as medidas reais', 'data-medir="1"')}. Sem isso, o pedido sai com a faixa "não cortar".`, `Medidas conferidas. Mande de novo ${pl}, agora para cortar. Quando as peças chegarem, mude a Situação para "Cortado".`, `Confira as peças com o <b>3. Manual de montagem</b> e monte. No fim, mude a Situação para "Montado".`, 'Móvel montado. Guarde os gabaritos para o próximo.'][k];
  return `<div class="passo"><ol>${PASSOSP.map((x, i) => `<li class="${i < k ? 'ok' : i === k ? 'on' : ''}"><i>${i < k ? '✓' : i + 1}</i>${x}</li>`).join('')}</ol><p><b>${k < 5 ? 'Agora: ' : ''}</b>${t} ${ajudaBt('passos')}</p></div>`;
}
function htmlDocJunto() {
  const J = juntoDe(p); if (!J) return '';
  return `<div class="al junto"><b>O que mandar para a loja? Escolha 1 dos 2 caminhos</b>
    <p class="segp"><b>Tudo numa compra só:</b> mande só o <b>Plano de corte junto</b>, com a quantidade final dos ${J.n} móveis de ${esc(J.cli)}. Este móvel é o <span class="jl">${J.letra}</span> nele.</p><button class="pri" data-junta="${esc(J.cli)}">♻ Abrir o Plano de corte junto</button>
    <p class="segp"><b>Cada móvel separado:</b> mande o "1. Pedido para a loja" de cada um.</p><p class="segp">Nunca mande os dois: a loja pode cortar em dobro. ${ajudaBt('quantidade')}</p></div>`;
}
document.addEventListener('click', e => {
  const it = e.target.closest('[data-int]'); if (it) { inteiro = it.dataset.int === '1'; renderTab(); return; }
  const g = e.target.closest('[data-pc]'); if (!g) return; const id = g.dataset.pc, x = ($('#dlg').open && JC ? JC.C.pecas : multi() && inteiro ? R.pecas : r.pecas).find(y => y.id === id); if (!x) return;
  // de qual móvel é (Klaus 27/12): para achar a peça na chegada, se a loja não colar etiqueta. A medida pronta é a que a trena mostra
  const J = $('#dlg').open && JC, mv = J ? `Móvel ${x.movel}: ${JC.C.nomes[x.movel]}` : `Móvel: ${p.nome || 'sem nome'}`, md = x.modulo || (J || r.mods || !multi() ? '' : (p.modulos[p.mi || 0] || {}).nome);
  const t = `<b>${id} · ${esc(x.nome)}</b><br><span class="pcm">${esc(mv)}</span>${md ? `<br>Parte: ${esc(md)}` : ''}<br>Corte: ${nf(x.cL)} × ${nf(x.cC)} mm · ${x.qtd} ${x.qtd > 1 ? 'peças' : 'peça'}<br>Pronta, com a fita: ${nf(x.L)} × ${nf(x.C)} mm · chapa de ${x.esp} mm`;
  if ($('#dlg').open) { let d = $('#pcInfo'); if (!d) { d = document.createElement('div'); d.id = 'pcInfo'; $('#dlgBody').append(d); } d.innerHTML = t; } else { toast('', 9000); $('#toast').innerHTML = t; }
});
let inteiro = true;   // conjunto de módulos: as abas mostram o móvel inteiro, igual aos PDFs, ou só o módulo aberto
function renderTab() { tabDe(multi() && (inteiro || aba === 'custo') && aba !== 'conta' ? R : r); }
function tabDe(r) {
  let h = '';
  if (aba === 'pecas') h = htmlCodigo() + htmlChapas(r) + htmlJunto() + (r.mods ? '' : htmlFora(r)) + htmlMedidas(r) + `<table class="stack"><thead><tr><th>Nº</th><th>Peça</th><th>Qtd</th><th>Medida final</th><th>Corte</th><th class="so">Esp.</th><th class="so">Fita</th></tr></thead><tbody>${r.pecas.map(x => `<tr><td><b>${x.id}</b></td><td>${esc(x.nome)}${r.mods && x.modulo ? `<small class="modn">${esc(x.modulo)}</small>` : ''}<small class="mo">${x.esp} mm · ${/sem/.test(x.fitaTxt) ? '' : 'fita '}${x.fitaTxt}</small>${x.veio ? '<br><small>veio no lado maior</small>' : ''}${MOVEL.coresDe(p.opt).duas ? `<br><small class="corp ${x.corK}">${x.corK === 'frente' ? 'Frentes' : 'Caixa'}: ${esc(x.corTxt)}</small>` : ''}</td><td><b>${x.qtd}</b></td>${[[x.L, x.C], [x.cL, x.cC]].map(([a, b]) => `<td class="med"><span>${nf(a)} ×</span> <span>${nf(b)} mm</span><br><small><span>${nf(a / 10)} ×</span> <span>${nf(b / 10)} cm</span></small></td>`).join('')}<td class="so">${x.esp}</td><td class="so">${x.fitaTxt}</td></tr>`).join('')}<tr><td></td><td><b>Total ${multi() && !r.mods ? 'deste módulo' : 'deste móvel'}</b></td><td><b>${nPecas(r)}</b></td><td></td><td></td><td class="so"></td><td class="so"></td></tr></tbody></table><p class="hint">Lado maior × lado menor, em mm (embaixo, em cm). Fita: + = um lado maior fitado, − = um lado menor. Corte = medida final menos a fita. Use só uma das duas colunas.</p>`;
  else if (aba === 'fita') {
    let tot = 0; h = htmlChapas(r) + '<table><thead><tr><th>Fita</th><th>Peças de</th><th>Metros</th><th>Rolos</th></tr></thead><tbody>';
    const FC = r.fitaC || { [MOVEL.coresDe(p.opt).caixa.txt]: r.fita };
    Object.keys(FC).forEach(cn => { const fit = FC[cn]; Object.keys(fit).forEach(l => { let ml = 0; const es = Object.keys(fit[l]); es.forEach((e, k) => { ml += fit[l][e]; tot += fit[l][e]; h += `<tr><td>${esc(cn)} ${l} × ${nf(p.opt.fita)} mm</td><td>${e} mm</td><td>${nf(fit[l][e] / 1000)} m</td><td>${k === es.length - 1 ? MOVEL.rolosFita(ml).txt : ''}</td></tr>`; }); }); });
    h += `<tr><td colspan="2"><b>Total (com 5 cm de sobra por borda)</b></td><td><b>${nf(tot / 1000)} m</b></td><td></td></tr></tbody></table><p class="hint">Rolos de 20 m e de 50 m, os mais vendidos. Muitas lojas vendem a fita por metro: aí compre só os metros.</p><h3 style="font-size:16px">Plano de corte (estimativa, chapa ${MOVEL.mmChapa(r.chapas.ch || MOVEL.CHAPA)})</h3><p class="hint">Para mudar o tamanho da chapa, use "Tamanho da chapa" nas opções do projeto.</p>`;
    h += htmlJunto();
    if (r.chapas.veio) h += '<p class="hint">Veio respeitado: nenhuma peça foi girada. A seta mostra o sentido do veio da chapa.</p>';
    letrasSobras(r); h += legPlano(r.pecas);
    r.chapas.forEach(e => e.chapas.forEach((c, i) => { h += `<p style="margin:10px 0 4px"><b>MDF ${e.esp} mm${e.cor ? ' ' + esc(e.cor) : ''}, ${c.meia ? 'meia chapa' : 'chapa ' + (i + 1)}</b> · aproveitamento de ${c.aprov}%</p>` + svgChapa(c, r.chapas.veio, r.chapas.ch) + sobrasHtml(c); }));
    (C => C.lista.forEach(cc => { h += cc.tipo === 'Branco' ? `<div class="al ok"><b>MDF ${esc(cc.txt)}:</b> muitas lojas vendem meia chapa de MDF branco ou só o pedaço que você usa. Pergunte antes de comprar a chapa inteira. Se comprar inteira, peça para a loja cortar as sobras nas medidas acima e levar junto.</div>` : `<div class="al aviso"><b>MDF ${esc(cc.txt)}:</b> a loja costuma vender só a chapa inteira. A sobra é sua: peça para cortar nas medidas acima e levar junto. Ela dá para as ideias de cada sobra, ou para outro móvel na mesma cor.</div>`; }))(MOVEL.coresDe(p.opt));
    h += '<p class="hint">Cada cor é uma peça (Nº da tabela de peças). Tracejado verde = sobra. As sobras (S1, S2...) dá para aproveitar: veja a medida e a ideia de uso na lista abaixo de cada chapa. A loja faz o plano de corte final no programa dela.</p>';
  } else if (aba === 'ferr') h = `<table><thead><tr><th>Item</th><th>Qtd</th><th>Detalhe</th></tr></thead><tbody>${r.ferragens.map(f => `<tr><td>${esc(f.item)}</td><td>${f.qtd} ${esc(f.un)}</td><td>${esc(f.esp)}</td></tr>`).join('')}</tbody></table><p class="hint">Já com cerca de 10% de reserva.</p>`;
  else if (aba === 'custo') h = htmlCusto();
  else {
    const V = TESTE || { total: 0, falhas: [], itens: [] };
    const cab = `<div class="al ${V.falhas.length ? 'erro' : 'ok'}"><b>Teste automático de encaixe e fita:</b> ${V.falhas.length ? V.falhas.length + ' problema(s) em ' + V.total + ' verificações. Não mande cortar.' : 'todas as ' + V.total + ' verificações passaram.'}<details><summary>Ver cada verificação</summary><ul style="margin:4px 0 0;padding-left:18px;font-size:13px">${V.itens.map(x => `<li>${x.ok ? '✔' : '✘'} ${esc(x.txt)}</li>`).join('')}</ul></details></div>`;
    const altC = k => { const np = k.andares.length - 1, soma = k.andares.reduce((s, a) => s + a.hh, 0) + np * r.t + 2 * r.t + (r.forro ? 2 * r.forro.e : 0); return `<tr><td>Altura${r.nCol > 1 ? ' (coluna ' + (k.c + 1) + ')' : ''}</td><td>${r.hRod - (r.hPasB || 0) ? 'rodízio ' + (r.hRod - (r.hPasB || 0)) + ' + ' : ''}${r.hPasB ? 'porta passante ' + r.hPasB + ' + ' : ''}base ${nf(r.t)}${r.forro ? ' + forro ' + nf(r.forro.e) : ''} + ${k.andares.map(a => nf(a.hh)).join(' + ')}${np ? ' + prateleiras ' + np + ' × ' + nf(r.t) : ''}${r.forro ? ' + forro ' + nf(r.forro.e) : ''} + tampo ${nf(r.t)}${r.tE ? ' + tamponamento ' + nf(r.tE) : ''}${r.hPasC ? ' + porta passante ' + r.hPasC : ''} = <b>${nf(r.hRod + soma + r.tE + (r.hPasC || 0))} mm</b></td></tr>`; };
    h = cab + `<table><tbody>
    ${r.colunas.map(altC).join('')}
    <tr><td>Largura</td><td>${r.sob ? 'sobra ' + r.sob + ' + ' : ''}lateral ${nf(r.t)} + ${r.nCol > 1 ? r.colunas.map(k => 'coluna ' + nf(k.w)).join(' + divisória ' + nf(r.t) + ' + ') : (r.forro ? 'forro ' + nf(r.forro.e) + ' + ' : '') + 'vão livre ' + nf(r.WiF) + (r.forro ? ' + forro ' + nf(r.forro.e) : '')} + lateral ${nf(r.t)}${r.sob ? ' + sobra ' + r.sob : ''} = <b>${nf(r.Wi + 2 * r.t + 2 * r.sob)} mm</b></td></tr>
    <tr><td>Profundidade</td><td>${r.sob ? 'sobra ' + r.sob + ' + ' : ''}caixa ${nf(r.Dcx)}${r.emb ? '' : ' + fundo ' + nf(r.tf)}${r.forro ? ` (fundo ${nf(r.tf)} + forro do fundo ${nf(r.forro.ff)} + folga ${r.forro.fg} + prateleira ${nf(r.Din)} + filete da frente ${r.forro.rec})` : ''} = <b>${nf(r.Dcx + r.sob + (r.emb ? 0 : r.tf))} mm</b></td></tr>
    ${r.gavs.map((d, k) => `<tr><td>${d.unica ? 'Cesto' : 'Gaveta'} ${k + 1}</td><td>vão ${nf(d.abre)} × ${nf(d.hr)} → ${d.sem ? 'preso na frente única' : `frente${d.unica ? ' única' : ''} ${d.fw} × ${nf(d.fh)}`}${d.perf ? ' + perfil ' + d.perf : ''}${d.cav ? ' + cava ' + d.cav : ''}; ${d.corr === '' ? 'sem corrediça' : `corrediça ${d.cor} mm${d.corr === 'dir' ? ' (só a da direita)' : d.corr === 'esq' ? ' (só a da esquerda)' : ''}`}; caixa ${d.bw} × ${nf(d.bh)} × ${d.cl || d.cor} mm</td></tr>`).join('')}
    ${(r.portas || []).map((d, k) => `<tr><td>Porta ${k + 1}</td><td>${d.w} × ${nf(d.hTot)} mm${d.perf ? (d.perfPos === 'lado' ? ' (chapa ' + nf(d.wc) + ' + perfil ' + d.perf + ' em pé, do lado da abertura)' : ' (chapa ' + nf(d.h) + ' + perfil ' + d.perf + ')') : ''}${d.cav ? ` (chapa ${nf(d.wc)} × ${nf(d.h)} + cava de ${d.cav} ${d.cavPos === 'topo' ? 'em cima' : d.cavPos === 'baixo' ? 'embaixo' : 'na lateral'})` : ''}; dobradiça ${d.dob} no lado ${d.lado === 'esq' ? 'esquerdo' : 'direito'}, ${d.nd} unidades a ${d.dy.map(nf).join(', ')} mm de baixo da porta</td></tr>`).join('')}
    ${(r.pints || []).map(x => `<tr><td>Prateleiras internas</td><td>${x.ys.length} × ${nf(x.larg)} × ${nf(x.prof)} mm, ${x.fixa ? 'fixas' : 'reguláveis'}, a ${x.ys.map(nf).join(', ')} mm do chão da caixa (vão de ${nf(x.vao)} mm)</td></tr>`).join('')}
    ${(r.cabs || []).map(c => `<tr><td>Cabideiro</td><td>tubo de ${c.comp} mm, centro a ${nf(c.andar.y1 - c.y)} mm abaixo do teto do vão</td></tr>`).join('')}
    <tr><td>Parafusos 4,0 × 40</td><td>${r.fix.nLatBase} base + ${r.forro ? 0 : r.fix.nLatPrat} prateleiras + ${r.fix.nTampo} tampo + ${r.fix.nDivP + r.fix.nNi40} divisórias + ${r.fix.nDcolP ? r.fix.nDcolP + ' divisórias entre colunas + ' : ''}${r.fix.nGavP} gavetas = <b>${r.fix.p40}</b> (compra ${MOVEL.compra(r.fix.p40)})</td></tr>
    ${r.fix.nLongo ? `<tr><td>Parafusos 4,0 × ${r.fix.compL}</td><td>prateleiras e o que atravessa a chapa e o forro = <b>${r.fix.nLongo}</b> (compra ${MOVEL.compra(r.fix.nLongo)})</td></tr>` : ''}
    <tr><td>Peso</td><td>MDF ${nf(r.kg)} kg + carga = ${nf(r.total)} kg${r.p.opt.rodizio.usa ? ' → ' + nf(r.total / 3) + ' kg por rodízio (conta com 3 apoiando)' : ''}</td></tr></tbody></table>`;
  }
  if (multi() && aba !== 'conta' && aba !== 'custo') h = `<div class="seg segm"><button data-int="1" class="${r.mods ? 'on' : ''}">Móvel inteiro</button><button data-int="0" class="${r.mods ? '' : 'on'}">Só o módulo aberto</button></div>${r.mods ? '' : `<div class="al aviso">Mostrando só: <b>${esc(p.modulos[p.mi || 0].nome || 'módulo aberto')}</b>. A quantidade dos PDFs está em "Móvel inteiro".</div>`}` + h;
  $('#tab').innerHTML = h; if (aba === 'custo') cstPinta();
}

function atualizar(houveMudanca) {
  MOVEL.ajustarPilha(p);
  if (multi()) { const pl = p.pilha, mm = p.modulos[p.mi || 0]; if (pl && pl.alta && (MOVEL.emTorres(p) ? mm.nivel < pl.alta : (p.mi || 0) < pl.alta && p.modulos.length > pl.alta)) p.opt.semPorta = true; else delete p.opt.semPorta; } else if (p.opt) delete p.opt.semPorta;
  const auto = travaMedidas(); $('#L').value = p.L / 10; $('#A').value = p.A / 10; $('#P').value = p.P / 10;
  ['L', 'A', 'P'].forEach(k => { $('#' + k).disabled = !!auto[k]; $('#' + k).title = auto[k] || ''; });
  const novo = MOVEL.calcular(p);
  r = novo; guardarMod(); R = multi() ? MOVEL.calcProjeto(p) : r; if (multi()) MOVEL.codigosDoProjeto(r, R);
  if (houveMudanca && anterior) { const d = MOVEL.diferencas(anterior, R); if (d.length) { mudou = d; IMPACTO = SEGURANCA.impacto(anterior, R); if (!CLIENTE && $('#toast').style.display !== 'block') toast(`${d.length} ${d.length > 1 ? 'itens mudaram' : 'item mudou'} de medida ou quantidade: veja "O que mudou". Móvel por fora: ${nf(p.L / 10)} × ${nf(p.A / 10)} × ${nf(p.P / 10)} cm.`); } }
  anterior = R;   // o projeto inteiro: mexer num módulo pode mudar o outro (ex.: o maleiro que fecha até o teto)
  TESTE = R.alertas.length ? null : MOVEL.verificar(R);
  SEG = null; if (!R.alertas.length) try { SEG = SEGURANCA.conferir(R); } catch (e) { console.error(e); SEG = { ok: false, total: 0, grupos: [], avisos: [], falhas: [{ nome: 'Conferência', txt: 'a conferência não terminou (' + e.message + ')' }] }; }
  if (TESTE && TESTE.falhas.length) TESTE.falhas.slice(0, 3).forEach(f => R.alertas.push({ tipo: 'erro', id: 'teste', txt: 'Teste automático: ' + f.txt + '.', fix: null }));
  PRV = provarSeguro(R); if (PRV && !PRV.ok) PRV.falhas.slice(0, 3).forEach(f => R.alertas.push({ tipo: 'erro', id: 'prova', txt: `Prova real do corte, ${f.nome.toLowerCase()}: ${f.txt}.`, fix: null }));
  if (SEG && !SEG.ok) SEG.falhas.slice(0, 3).forEach(f => R.alertas.push({ tipo: 'erro', id: 'seg', txt: `${f.nome}: ${f.txt}.`, fix: null }));
  htmlAndares(); htmlOpcoes(); render(); salvar(); if (!CLIENTE && !JANELA) setTimeout(linkCliente, 0);
  if (JANELA) janelaTopo();
}

// ---------- prova real do corte (Klaus 25/12): monta o móvel com as peças do plano de corte, em todo móvel, a cada mudança ----------
let PRV = null;
function provarSeguro(R) { if (R.alertas.length) return null; try { return PROVA.provar(R); } catch (e) { console.error(e); return { ok: false, total: 0, pecas: 0, grupos: [], arredonda: [], aperto: null, falhas: [{ nome: 'Prova real', txt: 'a prova não terminou (' + e.message + ')' }] }; } }
// tudo o que trava o corte de um projeto já calculado
const reprova = R => MOVEL.verificar(R).falhas.concat(SEGURANCA.conferir(R).falhas, (provarSeguro(R) || { falhas: [] }).falhas);
// corrediça oculta salva antes da 19s: a caixa está no limite do manual. Móvel já cortado fica como está
const semFolga = () => !/^(cortado|montado|entregue)$/.test(p.status || '') && !!R.nGav && optsTodos().some(o => o.corredica && o.corredica.tipo === 'oculta' && o.corredica.folgaMais === undefined);
function htmlProva(med) {
  if (!PRV || !PRV.ok) return ''; const q = PRV.arredonda, ap = PRV.aperto;
  return `<div class="al ok trava prova"><b>🪚 Prova real do corte: o móvel fecha</b> ${manualBt('prova', 'Entenda, com desenho')}<p class="segp">O app pegou as ${PRV.pecas} peças do plano de corte, colou a fita, montou o móvel com elas e mediu. ${med ? 'Usou as <b>medidas reais</b> que você digitou.' : 'Usou as <b>medidas de tabela</b>. Quando você preencher as medidas reais da loja, a prova roda de novo sozinha.'}</p>${q.length ? `<div class="segp">⚠️ <b>Peça para a loja cortar no tamanho exato</b>, com o número depois da vírgula:<ul>${q.map(x => (z => `<li><b>${esc(z.peca)}</b>: ${esc(z.medida)}. ${esc(z.inteiro)}</li>`)(PROVA.recado(x))).join('')}</ul><b>Por quê?</b> ${q.length > 1 ? 'Cada uma entra' : 'Ela entra'} justa entre outras peças: maior, não entra; menor, fica uma fresta. Você não precisa mudar nada no projeto: esse recado já sai escrito no começo do pedido da loja e na mensagem do WhatsApp.</div>` : ''}${ap !== null ? `<p class="segp">📐 <b>Ponto mais apertado:</b> a largura das gavetas. ${ap < 0.05 ? 'Ela está no limite da corrediça: as peças da caixa não podem sair nem um pouco maiores.' : `As peças da caixa podem sair até ${nf(ap)} mm maiores, no total. Passou disso, a gaveta prende.`}${semFolga() ? ' <button class="lnk" data-folgaoc="1">Dar 1 mm de folga (recomendado)</button>' : ''}</p>` : ''}<details><summary>Ver a prova</summary><ul class="segl">${PRV.grupos.map(g => `<li class="sim"><b>✔ ${esc(g.nome)}</b> <small>${esc(g.oque)}</small>${g.medi.length ? `<br><small class="medi">Medi: ${esc(g.medi.slice(0, 4).join(' · '))}${g.medi.length > 4 ? ` · e mais ${g.medi.length - 4}` : ''}</small>` : ''}</li>`).join('')}</ul></details><button data-provatodos="1">Rodar em todos os móveis</button></div>`;
}
// a prova nos projetos salvos e em toda a biblioteca, com a loja e as medidas reais do projeto aberto
function provaTodos() {
  dialogo('<h3 style="margin-top:0">🪚 Prova real em todos os móveis</h3><p class="hint">Montando cada móvel com as peças do plano de corte...</p>');
  setTimeout(() => {
    const reais = {}; Object.keys(p.opt.reais || {}).forEach(e => reais['esp' + e] = +p.opt.reais[e]); const temReal = Object.keys(reais).length > 0, temLoja = !!(p.lojas && (p.lojas.chapas || p.lojas.ferragens));
    const um = q => { try { const R0 = calcTudo(q); if (R0.alertas.length) return { q, aviso: R0.alertas[0].txt }; const f = reprova(R0); return f.length ? { q, erro: f[0].txt } : { q, n: PROVA.provar(R0).pecas }; } catch (e) { return { q, erro: 'a prova não terminou (' + e.message + ')' }; } };
    const meus = Object.values(todos()).map(x => um(JSON.parse(JSON.stringify(x)))), bib = MODELOS.lista.map(m => { const q = MODELOS.criar(m.id); FICHA.aplicar(q, FICHA.atual(p)); if (temReal) MOVEL.aplicarMedidas(q, reais); q.nome = m.nome; return um(q); });
    const lin = x => `<li class="${x.erro ? 'nao' : 'sim'}"><b>${x.erro ? '✘' : x.aviso ? '⚠️' : '✔'} ${esc(x.q.nome || 'Sem nome')}</b> <small>${esc(x.erro || (x.aviso ? 'Tem um ajuste para fazer no app antes de cortar: ' + x.aviso : x.n + ' peças, o móvel fecha.'))}</small></li>`, conta = l => { const e = l.filter(x => x.erro).length, a = l.filter(x => x.aviso).length; return `<div class="al ${e ? 'erro' : a ? 'aviso' : 'ok'}"><b>${l.length - e - a} de ${l.length} fecham.</b>${a ? ` ${a} ${a > 1 ? 'têm' : 'tem'} um ponto para corrigir com o app antes de cortar.` : ''}${e ? ` ${e} não ${e > 1 ? 'passaram' : 'passou'}: não corte.` : ''}</div>`; }, ord = l => l.slice().sort((a, b) => (b.erro ? 2 : b.aviso ? 1 : 0) - (a.erro ? 2 : a.aviso ? 1 : 0));
    dialogo(`<h3 style="margin-top:0">🪚 Prova real em todos os móveis</h3>${meus.length ? `<h4 class="medh">Seus projetos</h4><p class="hint">Cada um com as medidas que estão nele.</p>${conta(meus)}<ul class="segl">${ord(meus).map(lin).join('')}</ul>` : ''}<h4 class="medh">Móveis da biblioteca</h4><p class="hint">Com a chapa, a fita e a corrediça do projeto aberto${temLoja ? ' (as da loja escolhida)' : ''}${temReal ? ' e a espessura que você mediu' : ', na espessura de tabela'}.</p>${conta(bib)}<ul class="segl">${ord(bib).map(lin).join('')}</ul>`);
  }, 30);
}
document.addEventListener('click', e => { if (e.target.closest('[data-provatodos]')) provaTodos();
  if (e.target.closest('[data-folgaoc]')) { mudar(() => optsTodos().forEach(o => { if (o.corredica && o.corredica.tipo === 'oculta') o.corredica.folgaMais = 1; })); toast('Pronto: a caixa das gavetas ficou 1 mm mais estreita. Baixe os PDFs de novo.'); } });

// ---------- trava de segurança (Klaus 22/12) ----------
function htmlTrava() {
  if (CLIENTE || JANELA) return '';
  const lista = S => S.grupos.map(g => `<li class="${g.falhas.length ? 'nao' : 'sim'}"><b>${g.falhas.length ? '✘' : '✔'} ${esc(g.nome)}</b> <small>${esc(g.falhas.length ? g.falhas.slice(0, 3).join('; ') + '.' : g.oque)}</small>${g.medi.length ? `<br><small class="medi">Medi: ${esc(g.medi.slice(0, 4).join(' · '))}${g.medi.length > 4 ? ` · e mais ${g.medi.length - 4}` : ''}</small>` : ''}</li>`).join('');
  const med = !R.alertas.length && medOk();
  if (!R.alertas.length && SEG && SEG.ok) return (med ? '' : htmlFaltaMedir()) + `<div class="al ok trava"><b>${med ? '🔓 Trava de segurança: pode cortar' : '✔ O projeto passou na conferência'}</b><p class="segp">O app montou o móvel peça por peça, mediu e comparou com os manuais. As ${SEG.grupos.length} conferências passaram (${nf(SEG.total + (TESTE ? TESTE.total : 0))} medidas). Conferência nº <b class="segn">${SEGURANCA.numero(R)}</b></p>${med && p.medidas ? `<p class="segp">📏 <b>Medidas reais:</b> ${MOVEL.medirCampos(p, R).filter(m => !m.txt || m.val).map(m => `${esc(m.nome.charAt(0).toLowerCase() + m.nome.slice(1))} ${m.txt ? esc(m.val) : `<b>${nf2(m.val)} mm</b>`}`).join(' · ')}. <button class="lnk" data-medir="1">Mudar</button></p>` : ''}${SEG.avisos.map(a => `<p class="segp">⚠️ <b>Confirme antes de cortar:</b> ${esc(a)}</p>`).join('')}${(g => g ? `<p class="segp">🚪 <b>Portas vizinhas:</b> ${esc(g)}</p>` : '')(SEGURANCA.txtGiro(R))}<details><summary>Ver o que foi medido</summary><ul class="segl">${lista(SEG)}</ul></details></div>` + htmlProva(med);
  const falhou = R.alertas.some(a => a.id === 'seg' || a.id === 'teste' || a.id === 'prova');
  return `<div class="al erro trava"><b>🔒 Trava de segurança: não corte</b><p class="segp">Os documentos ficam trancados até resolver ${R.alertas.length > 1 ? `os ${R.alertas.length} pontos` : 'o ponto'} em vermelho abaixo.</p>${falhou ? `<p class="segp">Uma medida não bateu na conferência.${pilha.length ? ' Volte a última mudança ou escolha outra opção.' : ' Troque a opção dessa peça.'} Se aparecer de novo, mande um print desta tela.</p>${pilha.length ? '<button data-segvolta="1">↶ Voltar a última mudança</button>' : ''}` : ''}${SEG && falhou ? `<details><summary>Ver o que foi medido</summary><ul class="segl">${lista(SEG)}</ul></details>` : ''}</div>`;
}
$('#alertas').addEventListener('click', e => { if (e.target.closest('[data-segvolta]')) desfazer(); });
// ---------- medidas reais (Klaus 22/12) ----------
// A chapa de 15 quase nunca tem 15,0. Antes do corte, a pessoa digita o que mediu na loja e o app refaz as peças. Sem isso, o pedido sai só para orçar.
const nf2 = v => String(Math.round(v * 100) / 100).replace('.', ','), medOk = () => MOVEL.medidasOk(p, R), calcTudo = x => MOVEL.ehMulti(x) ? MOVEL.calcProjeto(x) : MOVEL.calcular(x);
const MEDK = 'csm_medir_v1', medRasc = () => { try { return JSON.parse(localStorage.getItem(MEDK)) || {}; } catch (e) { return {}; } };   // o que já foi digitado, se a pessoa fechar o app no meio da loja
let MED = null;
function htmlFaltaMedir() {
  const orig = p.par && p.par.papel === 'espelho' ? parDe(p) : null, ch = MOVEL.medirCampos(p, R), t = [...new Set(ch.map(c => ({ chapa: 'a chapa', fita: 'a fita', corr: 'a corrediça', ferr: 'as ferragens' })[c.grupo]))], frase = t.join(', ').replace(/, ([^,]*)$/, ' e $1');
  return `<div class="al aviso medir"><b>📏 Falta 1 passo para cortar: medidas reais</b><p class="segp">${p.medidas ? 'O projeto mudou depois que você mediu. Confira as medidas de novo.' : `Na loja, meça ${frase} de verdade e digite aqui. O app refaz as peças com a sua medida.`} Até lá, o pedido sai só para orçar, com uma faixa vermelha "não cortar".</p>${orig ? `<button class="pri" data-par="${orig.id}">Medir no móvel original</button><p class="segp">Este é o espelho: as medidas do original valem para os dois.</p>` : '<button class="pri" data-medir="1">Preencher medidas reais</button>'}</div>`;
}
function medirAbrir(junta) {
  const itens = junta && JC ? JC.C.projs.map(x => ({ p: x.p.id === p.id ? p : x.p, R: x.R })) : [{ p, R }], campos = [];
  itens.forEach(it => MOVEL.medirCampos(it.p, it.R).forEach(c => { const q = campos.find(x => x.k === c.k); if (q) q.n++; else campos.push(Object.assign({ n: 1 }, c)); }));
  const ja = itens.every(it => it.p.medidas && MOVEL.medidasOk(it.p, it.R)), chave = itens.map(it => it.p.id).join('+'), rasc = medRasc()[chave] || {}, v = {};
  campos.forEach(c => { const s = rasc[c.k] != null ? rasc[c.k] : ja || c.txt ? String(c.val).replace('.', ',') : ''; if (s !== '') v[c.k] = s; });
  MED = { itens, campos, v, chave, junta: junta && JC ? JC.nome : '', ver: false };
  const G = [['chapa', 'Chapas', 'Meça na borda da chapa que vai ser cortada, em 3 pontos, longe da fita. Vale a medida que mais se repete.'], ['fita', 'Fita de borda', 'Pergunte à loja ou leia no rolo.'], ['corr', 'Corrediça', 'Use a corrediça que você comprou, não a do mostruário.'], ['ferr', 'Outras ferragens', '']];
  dialogo(`<h3 style="margin-top:0">📏 Medidas reais</h3><p class="hint">Digite o que você mediu, em milímetros. Se deu igual, toque em "Deu igual". O tamanho do móvel por fora não muda.${itens.length > 1 ? ` Vale para os ${itens.length} móveis marcados.` : ''}</p>
    <details class="medc"><summary>Como medir na loja</summary><ol><li>Leve um paquímetro (o digital é o mais fácil) ou peça o da loja.</li><li>Sem paquímetro: junte 5 pedaços da mesma chapa, meça a pilha com a régua e divida por 5. Exemplo: 74 mm dá 14,8.</li><li>Cada lote é diferente: meça a chapa que vai para a serra, não a amostra.</li><li>Se a mesma chapa em duas cores der medidas diferentes, use a da cor da caixa.</li><li>Pergunte se o programa da loja já desconta a fita. O pedido completo tem as duas medidas.</li></ol></details>
    ${G.map(([g, t, como]) => { const l = campos.filter(c => c.grupo === g); return !l.length ? '' : `<h4 class="medh">${t}</h4>${como ? `<p class="hint" style="margin:0 0 6px">${como}</p>` : ''}${l.map(c => `<div class="medl" data-medl="${c.k}"><label for="med_${c.k}">${esc(c.nome)}${c.opcional ? ' <small>(se souber)</small>' : ''}</label><small class="medo">${esc(c.n > 1 && c.esp ? `Usada em ${c.n} móveis` : c.onde)}</small><div class="medi2"><input id="med_${c.k}" data-med="${c.k}" ${c.txt ? 'placeholder="Ex.: FGV, Hafele, Blum Tandem"' : `inputmode="decimal" placeholder="${nf2(c.val)}"`} value="${esc(v[c.k] || '')}">${c.txt ? '' : `<span>mm</span><button data-medig="${c.k}">Deu igual (${nf2(c.esp ? c.padrao : c.val)})</button>`}</div><p class="mede"></p></div>`).join('')}`; }).join('')}
    <div id="medPrev"></div><div class="acts" style="margin-top:10px"><button class="pri" data-medok="1">Salvar e liberar o corte</button></div>`);
  medPrever();
}
// lê os campos; devolve os valores bons e diz o que falta
function medLer() {
  const v = {}, erros = {}; let falta = 0;
  MED.campos.forEach(c => { const s = String(MED.v[c.k] == null ? '' : MED.v[c.k]).trim(); if (!s) { if (!c.opcional) falta++; else v[c.k] = ''; return; }
    if (c.txt) { v[c.k] = s; return; } const x = Math.round(parseFloat(s.replace(',', '.')) * (c.esp ? 10 : 100)) / (c.esp ? 10 : 100); if (!/^\d+([.,]\d+)?$/.test(s) || !(x >= c.min - 0.001 && x <= c.max + 0.001)) erros[c.k] = c.ruim; else v[c.k] = x; });
  return { v, erros, falta, ok: !falta && !Object.keys(erros).length };
}
function medAplicar(it, v) {   // aplica numa cópia e confere tudo, antes de mexer no projeto
  const x = JSON.parse(JSON.stringify(it.p)); if (x.modulos) { const m = x.modulos[x.mi || 0]; if (m) m.opt = JSON.parse(JSON.stringify(x.opt)); }
  const meus = {}; MOVEL.medirCampos(it.p, it.R).forEach(c => { if (v[c.k] !== undefined) meus[c.k] = v[c.k]; }); MOVEL.aplicarMedidas(x, meus);
  const R1 = calcTudo(x), ruim = R1.alertas.map(a => a.txt); if (!ruim.length) reprova(R1).forEach(f => ruim.push(f.txt));
  MOVEL.assinarMedidas(x, R1); return { x, R1, dif: MOVEL.diferencas(it.R, R1), ruim };
}
function medPrever() {
  if (!MED || !$('#medPrev')) return; const q = medLer();
  MED.campos.forEach(c => { const l = document.querySelector(`[data-medl="${c.k}"]`); if (!l) return; const e = q.erros[c.k], vazio = MED.ver && !c.opcional && !String(MED.v[c.k] || '').trim(); l.classList.toggle('ruim', !!e || vazio); l.classList.toggle('bom', !e && q.v[c.k] !== undefined && q.v[c.k] !== ''); l.querySelector('.mede').textContent = e || (vazio ? 'Falta esta medida.' : ''); });
  let h = '';
  if (q.ok) { const rs = MED.itens.map(it => medAplicar(it, q.v)), n = rs.reduce((s, r) => s + r.dif.length, 0), ruim = rs.flatMap(r => r.ruim); MED.pronto = rs;
    h = ruim.length ? `<div class="al erro"><b>Com essas medidas aparece um ponto para corrigir:</b> ${esc(ruim[0])} Você pode salvar e corrigir na tela do projeto.</div>` : n ? `<div class="al ok"><b>${n} ${n > 1 ? 'itens mudam' : 'item muda'} com a sua medida.</b> O app conferiu tudo de novo e o móvel fecha.<details><summary>Ver o que muda</summary><ul class="segl">${rs.flatMap(r => r.dif).map(d => `<li>${esc(d)}</li>`).join('')}</ul></details></div>` : '<div class="al ok"><b>Nenhuma peça muda.</b> A lista de corte já está certa para o que você mediu.</div>'; }
  else { MED.pronto = null; if (q.falta) h = `<p class="hint">${q.falta > 1 ? `Faltam ${q.falta} medidas` : 'Falta 1 medida'}.</p>`; }
  $('#medPrev').innerHTML = h;
}
let medEsp = 0;
$('#dlg').addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.med; if (!k || !MED) return; MED.v[k] = e.target.value; try { const t = medRasc(); t[MED.chave] = MED.v; localStorage.setItem(MEDK, JSON.stringify(t)); } catch (er) { } clearTimeout(medEsp); medEsp = setTimeout(medPrever, 350); });
document.addEventListener('click', e => {
  const a = e.target.closest('[data-medir]'); if (a) { const o = a.dataset.medir !== 'junta' && p.par && p.par.papel === 'espelho' && parDe(p); if (o) { abrirProjeto(o); toast('Estas são as medidas do móvel original. Elas valem para o espelho também.'); } return medirAbrir(a.dataset.medir === 'junta'); }
  const g = e.target.closest('[data-medig]'); if (g && MED) { const c = MED.campos.find(x => x.k === g.dataset.medig), i = $('#med_' + c.k); i.value = nf2(c.esp ? c.padrao : c.val); i.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(medEsp); return medPrever(); }
  if (e.target.closest('[data-medok]') && MED) medSalvar();
});
function medSalvar() {
  clearTimeout(medEsp); MED.ver = true; medPrever(); if (!MED.pronto) { const l = document.querySelector('.medl.ruim input'); if (l) { l.scrollIntoView({ block: 'center' }); l.focus(); } return; }
  const M = MED, t = todos(); MED = null;
  M.pronto.forEach(({ x, dif }) => { if (dif.length && TRAVA.includes(x.status)) x.versao += 1;   // aprovado: o cliente vê o mesmo móvel, mas o papel antigo não vale mais
    if (x.id === p.id) { guardarMod(); mudar(() => { p = x; }); } else { x.atualizado = Date.now(); t[x.id] = x; } });
  try { const g = todos(); M.pronto.forEach(({ x }) => { if (x.id !== p.id) g[x.id] = t[x.id]; }); localStorage.setItem(KEY, JSON.stringify(g)); const r0 = medRasc(); delete r0[M.chave]; localStorage.setItem(MEDK, JSON.stringify(r0)); } catch (er) { }
  $('#dlg').close(); preencher(); const mal = M.pronto.some(q => q.ruim.length);
  if (M.junta) juntarSobras(M.junta); else { if (window.irAba && innerWidth <= 900) irAba('docs'); $('#alertas').scrollIntoView({ block: 'start' }); if (innerWidth <= 900) window.scrollTo({ top: 0 }); }
  toast(mal ? 'Medidas salvas. Falta corrigir o ponto em vermelho.' : 'Medidas salvas. O pedido para a loja está liberado para cortar.');
}
// PDF vencido: guarda a lista de corte do último PDF gerado, neste aparelho, e avisa se o móvel mudou depois (por uma mudança ou por versão nova do app)
const PAPK = 'csm_papel_v1', papeis = () => { try { return JSON.parse(localStorage.getItem(PAPK)) || {}; } catch (e) { return {}; } };
function papelGuardar() { try { const t = papeis(); t[p.id] = Object.assign({ em: Date.now(), v: p.versao }, SEGURANCA.foto(R)); Object.keys(t).sort((a, b) => t[b].em - t[a].em).slice(60).forEach(k => delete t[k]); localStorage.setItem(PAPK, JSON.stringify(t)); } catch (e) { } }
function htmlPapel() {
  if (CLIENTE || JANELA) return ''; const q = papeis()[p.id]; if (!q || q.num === SEGURANCA.numero(R)) return '';
  const d = MOVEL.diferencas(q, R), em = new Date(q.em), z = v => String(v).padStart(2, '0'), quando = `${z(em.getDate())}/${z(em.getMonth() + 1)}, ${z(em.getHours())}h${z(em.getMinutes())}`, ja = /cortado|montado|entregue/.test(p.status);
  return `<div class="al erro papel"><b>${ja ? '📄 A tela está diferente do PDF que foi cortado' : '📄 PDF vencido: não use para cortar'}</b><p class="segp">${ja ? `Este móvel já foi cortado. Monte pelo PDF de ${quando} (conferência nº ${q.num}), não pela tela.` : `O móvel mudou depois do PDF de ${quando} (conferência nº ${q.num}). Jogue fora o antigo, avise a loja se já mandou, e gere de novo.`}</p><details><summary>${d.length ? `Ver o que mudou (${d.length})` : 'O que mudou'}</summary><ul class="segl">${(d.length ? d : ['Só a cor, a fita ou o desconto do corte.']).map(x => `<li>${esc(x)}</li>`).join('')}</ul></details></div>`;
}

// medidas que o app calcula sozinho (largura pela parede, altura do maleiro pelo pé-direito)
function travaMedidas() {
  const t = {}; if (!multi()) return t;
  if (p.estante) return { L: 'Vem da Estante: mude o espaço ou o vão da TV.', A: 'Vem da Estante: mude o buffet, a TV ou a altura do espaço.', P: 'Vem da Estante: mude a profundidade do espaço.' };
  if (p.parede && p.parede.L) t.L = 'A largura vem da parede. Mude em "Parede e teto".';
  if (p.pilha && p.pilha.pe && (p.pilha.ajusta || 0) === (MOVEL.emTorres(p) ? p.modulos[p.mi || 0].nivel : (p.mi || 0))) t.A = 'Este módulo fecha a altura até o teto. Mude o pé-direito em "Parede e teto".';
  return t;
}

// ---------- eventos ----------
$('#form').addEventListener('input', e => {
  const i = e.target;
  if (i.id === 'nome') { p.nome = i.value; salvar(); docsListaUI(); return; }
  if (i.dataset.c) { const [a, b] = i.dataset.c.split('.'); p[a][b] = i.value; salvar(); if (a === 'cli') cliBox(); setTimeout(linkCliente, 0); if (a === 'prof') try { localStorage.setItem('csm_prof_v1', JSON.stringify(p.prof)); } catch (e) { } return; }
});
$('#form').addEventListener('change', e => {
  const i = e.target, v = parseFloat(String(i.value).replace(',', '.'));
  if (i.dataset.loja) { const k = i.dataset.loja, l = lojas().find(x => x.id === i.value); abertos.add('lojas'); mudar(() => lojaAplicar(k, l)); if (l) toast(`Loja ${l.nome}: medidas aplicadas no móvel todo. Veja em "O que mudou".`); return; }
  if (i.dataset.cor || i.dataset.cz) { corMuda(i); return; }
  if (i.dataset.edt === 'corrMarca') { mudar(() => { p.opt.corredica.marca = i.value.trim(); }); return; }
  if (i.dataset.modnome !== undefined) { p.modulos[p.mi || 0].nome = i.value || 'Módulo ' + ((p.mi || 0) + 1); atualizar(false); return; }
  if (i.dataset.est) { if (Number.isFinite(v)) mudar(() => estMuda(i.dataset.est, v)); else htmlAndares(); return; }
  if (i.dataset.aereo) { mudar(() => aereoTodos(i.checked)); toast(i.checked ? 'Agora é aéreo: fundo de 15 mm, sem rodapé, preso na parede.' : 'Agora o móvel fica no chão. Escolha a base em Base do móvel.'); return; }
  if (i.dataset.uso) {
    const v = i.value; if (v === 'outro') return;
    mudar(() => {
      const a = p.andares[0] && p.andares[0].tipo === 'portas' ? p.andares[0] : (p.andares = [{ tipo: 'portas', np: 0, h: 0 }])[0];
      p.andares = [a]; delete a.gi; delete a.cab; delete a.pint; delete a.pfix;
      let nome = 'Vazio';
      if (v[0] === 'g') { a.gi = +v.slice(1); nome = 'Gaveteiro'; }
      else if (v.startsWith('cab')) { a.cab = true; if (+v.slice(3)) a.pint = +v.slice(3); nome = 'Cabideiro'; }
      else if (v[0] === 'p') { a.pint = +v.slice(1); nome = 'Prateleiras'; }
      const mm = p.modulos[p.mi || 0]; if (!mm.nome || /^(Gaveteiro|Cabideiro|Prateleiras|Vazio|Maleiro)$/.test(mm.nome)) mm.nome = mm.nivel === p.modulos.reduce((s, x) => Math.max(s, x.nivel), 0) && nome !== 'Gaveteiro' ? (nome === 'Vazio' ? 'Maleiro' : 'Maleiro com ' + nome.toLowerCase()) : nome;
    });
    return;
  }
  if (i.dataset.divn) { const n = +i.value; if (n > 1) { mudar(() => MOVEL.dividir(p, n)); preencher(); toast(`Pronto: ${n} módulos. Toque em cada um para ver e ajustar.`); } return; }
  if (i.dataset.pw) {
    const k = i.dataset.pw, mm = v > 0 ? Math.round(v * 10) : 0;
    mudar(() => {
      p.parede = p.parede || { L: 0, folga: MOVEL.FOLGA.lados, n: 0, larg: 0 }; p.pilha = p.pilha || { pe: 0, folga: MOVEL.FOLGA.teto, tira: false, ajusta: p.modulos.length - 1 };
      if (k === 'L' || k === 'larg') p.parede[k] = mm; else if (k === 'folgaU') p.parede.folga = v >= 0 ? 2 * Math.round(v * 10) : 0;
      else if (k === 'n') p.parede.n = +i.value;
      else if (k === 'pe') p.pilha.pe = mm; else if (k === 'pfolga') p.pilha.folga = v >= 0 ? Math.round(v * 10) : 0;
      else if (k === 'tira') p.pilha.tira = i.value === '1'; else if (k === 'alta') p.pilha.alta = +i.value; else if (k === 'ajusta') p.pilha.ajusta = +i.value;
    });
    return;
  }
  if (i.dataset.modqtd !== undefined) { mudar(() => p.modulos[p.mi || 0].qtd = +i.value); return; }
  if (['L', 'A', 'P'].includes(i.id)) { if (v > 0) mudar(() => p[i.id] = Math.round(v * 10)); return; }
  if (i.id === 'ambiente') { p.ambiente = i.value; salvar(); return; }
  if (i.id === 'status') {
    p.status = i.value; if (TRAVA.includes(p.status)) { p.historico = p.historico || []; p.historico.push({ v: p.versao, status: p.status, quando: Date.now() }); }
    atualizar(false); return;
  }
  if (i.dataset.coln) {
    const n = +i.value, old = (p.colL && p.colL.length) || 1;
    mudar(() => {
      if (n === 1) { p.andares = p.andares.filter(a => !a.col); p.andares.forEach(a => delete a.col); delete p.colL; return; }
      const ant = p.colL || []; p.colL = Array.from({ length: n }, (_, c) => c < n - 1 ? (ant[c] || 0) : 0);
      p.andares = p.andares.filter(a => (a.col || 0) < n);
      for (let c = old; c < n; c++) p.andares.push(c === 1 ? { tipo: 'gavetas', n: 1, lin: 2, h: 0, col: c } : { tipo: 'vao', h: 0, col: c });
    });
    if (n < old) toast('Colunas removidas. Se foi sem querer, use Desfazer.');
    return;
  }
  if (i.dataset.colw !== undefined) { mudar(() => p.colL[+i.dataset.colw] = v > 0 ? Math.round(v * 10) : 0); return; }
  if (i.dataset.a !== undefined) {
    const a = p.andares[+i.dataset.a], k = i.dataset.k;
    mudar(() => {
      if (k === 'tipo') { const t = i.value, col = a.col; p.andares[+i.dataset.a] = t === 'forno' ? { tipo: 'forno', fL: 580, fA: 370, fP: 480, folga: 100, peso: 10 } : t === 'gavetas' ? { tipo: 'gavetas', n: 0, lin: 1, h: 0 } : t === 'portas' ? { tipo: 'portas', np: 0, pint: 1, h: 0 } : { tipo: 'vao', h: 0 }; if (col) p.andares[+i.dataset.a].col = col; }
      else if (k === 'n') { a.n = +i.value; a.larg = []; }
      else if (k === 'lin') { a.lin = +i.value; a.alt = []; delete a.prop; if (a.f) a.f = a.lin; }
      else if (k === 'largOn') { a.largOn = i.value === '1'; a.larg = []; }
      else if (k === 'altOn') { a.altOn = i.value === '1'; a.alt = []; delete a.prop; const t = MOVEL.gavTam(a.lin || 1).find(x => x.id === i.value); if (t) a.prop = t.w.slice().reverse(); if (a.f) a.f = t ? t.w.reduce((s, x) => s + x, 0) : a.lin; }
      else if (k === 'unica') { a.unica = i.value === '1'; if (a.unica) { a.n = 1; a.larg = []; a.largOn = false; if (!a.hc) a.hc = 120; if ((a.lin || 1) < 2) a.lin = 2; } }
      else if (k === 'corr') a.corr = i.value === 'par' ? 'par' : 'diag';
      else if (k === 'hccm') a.hc = v > 0 ? Math.round(v * 10) : 0;
      else if (k === 'larg' || k === 'alt') { a[k] = a[k] || []; a[k][+i.dataset.ix] = v > 0 ? Math.round(v * 10) : 0; }
      else if (k === 'hcm') a.h = v > 0 ? Math.round(v * 10) : 0;
      else if (k === 'ghcm') a.gh = v > 0 ? Math.round(v * 10) : 0;
      else if (k === 'peso') a.peso = v || 0;
      else if (k === 'np' || k === 'pint' || k === 'gi' || k === 'grec') { a[k] = +i.value; if (k === 'np' && a.np !== 1) delete a.lado; }
      else if (k === 'pfix' || k === 'cab' || k === 'gtira') a[k] = i.value === '1';
      else if (k === 'nv') { a.nv = +i.value; a.larg = []; }
      else if (k === 'nvFita') a.nvFita = i.value === '1';
      else if (k === 'lado') a.lado = i.value;
      else if (k === 'folgaTcm' || k === 'folgacm') { if (v >= 0) { const mm = Math.round(v * 10), ok = Math.max(FORNO_MIN, mm); ajustarForno(+i.dataset.a, k === 'folgacm' ? ok : null, k === 'folgaTcm' ? ok : null, mm < FORNO_MIN); } }
      else if (k.endsWith('cm') && v > 0) a[k.slice(0, -2)] = Math.round(v * 10);
    });
    return;
  }
  if (i.dataset.edi) {
    const o = p.opt;
    mudar(() => ({ foreal: () => { if (v > 0) { const m = Math.max(2, Math.min(16, Math.round(v * 10) / 10)); o.forro.esp = MOVEL.ESP_FORRO.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); o.forro.real = Math.max(o.forro.esp - 1, Math.min(o.forro.esp + 1, m)); } else delete o.forro.real; }, rph: () => { if (v > 0) o.rodape.h = Math.round(v * 10); }, bsh: () => { if (v > 0) o.baseSolta.h = Math.round(v * 10); }, rch: () => { o.rodCasa = o.rodCasa || { h: 0, e: 0 }; o.rodCasa.h = v > 0 ? Math.round(v * 10) : 0; baseAuto(o); }, rce: () => { o.rodCasa = o.rodCasa || { h: 0, e: 0 }; o.rodCasa.e = v > 0 ? Math.round(v * 10) : 0; baseAuto(o); }, chL: () => { if (v >= 1000) p.chapa = { L: v, C: MOVEL.chapaDe(p).C, outra: true }; }, chC: () => { if (v >= 600) p.chapa = { L: MOVEL.chapaDe(p).L, C: v, outra: true }; }, rodh: () => o.rodizio.h = v, perfh: () => o.puxador.h = v, pash: () => { if (v >= 10 && v <= 50) o.puxador.pas = v; }, corrf: () => o.corredica.folga = v, corrA: () => { if (v > 0) o.corredica.alt = v; }, corrOc: () => { if (v >= 0) { delete o.corredica.folgaOc; o.corredica.intOc = v; } }, corrMC: () => { if (v >= 0) o.corredica.menosComp = v; }, corrRb: () => { if (v >= 0) o.corredica.rebaixo = v; }, grL: () => o.grelha.L = v, grA: () => o.grelha.A = v })[i.dataset.edi]());
  }
});
$('#form').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, o = p.opt;
  if (d.fmin !== undefined || d.fpad !== undefined) { const v0 = d.fmin !== undefined ? FORNO_MIN : 100; mudar(() => ajustarForno(+(d.fmin !== undefined ? d.fmin : d.fpad), v0, v0, false)); return; }
  if (d.estb) { mudar(() => { const e = p.estante, v = d.v; if (d.estb === 'encontro') fechar(v); else if (d.estb === 'fundoB') MOVEL.estanteFundo(p, v); else if (/^gavC/.test(d.estb)) MOVEL.estanteGavetas(p, d.estb === 'gavCafe' ? 'cafe' : 'cris', +v); else if (d.estb === 'corrE') p.opt.corredica = Object.assign(JSON.parse(JSON.stringify(MOVEL.CORR_FICHAS[v])), { ficha: v, amort: p.opt.corredica.amort, marca: p.opt.corredica.marca }, p.opt.corredica.tem ? { tem: p.opt.corredica.tem } : {}); else if (d.estb === 'led') Object.assign(e.led, v === 'nao' ? { usa: false } : { usa: true, modo: v }); else e[d.estb] = d.estb === 'inv' ? v === 'true' : v; }); return; }
  if (d.tg) { abertos.has(d.tg) ? abertos.delete(d.tg) : abertos.add(d.tg); htmlOpcoes(); return; }
  if (corClique(d)) return;
  if (d.sg) { const x = OPCOES().find(x => x.id === d.sg); abertos.add(d.sg); mudar(() => x.set(d.v)); return; }
  if (d.sg2) { const x = OPCOES().find(x => x.id === d.sg2); mudar(() => x.set2(d.v)); return; }
  if (d.ed) { mudar(() => ({ cavh: () => o.puxador.cav = +d.v, cavt: () => o.puxador.tira = +d.v, cavpos: () => o.puxador.pos = d.v, rodh: () => { o.rodizio.h = +d.v; o.rodizio.roda = { 55: 40, 70: 50, 100: 75 }[d.v] || o.rodizio.roda; }, rodcap: () => o.rodizio.cap = +d.v, rprec: () => o.rodape.recuo = +d.v, bsrec: () => o.baseSolta.recuo = +d.v, bsPar: () => o.encParede = d.v, bauPega: () => o.bau.pega = +d.v, bauPar: () => o.bau.parede = d.v === '1', tsob: () => { const a = sobEf(); o.tamp.sobra = +d.v; ajustaSob(a); }, tesp: () => o.tamp.esp = +d.v, tfr: () => o.tamp.fr = d.v === '1', corrFo: () => o.corredica.folgaMais = +d.v, corrT: () => { o.corredica = Object.assign(JSON.parse(JSON.stringify(MOVEL.CORR_FICHAS[d.v])), { ficha: d.v, amort: o.corredica.amort, marca: o.corredica.marca }, o.corredica.tem ? { tem: o.corredica.tem } : {}); } })[d.ed]()); return; }
  if (d.lojanova || d.lojaupd) { const L = lojas(), velho = L.find(x => x.id === d.lojaupd); const nome = velho ? velho.nome : (prompt('Nome da loja (ex.: Madeireira Centro):') || '').trim(); if (!nome) return; const nova = lojaFoto(nome, velho && velho.id); const l2 = L.filter(x => x.id !== nova.id).concat([nova]); lojasSalvar(l2); p.lojas = p.lojas || {}; ['chapas', 'ferragens'].forEach(k => { if (velho ? (p.lojas[k] && p.lojas[k].id === nova.id) : !p.lojas[k]) p.lojas[k] = JSON.parse(JSON.stringify(nova)); }); salvar(); abertos.add('lojas'); htmlOpcoes(); toast(velho ? `Loja ${nome} atualizada com as medidas de agora.` : `Loja ${nome} salva. Ela fica neste aparelho para os próximos projetos.`); return; }
  if (d.lojadel) { if (lojaApagar(d.lojadel)) { abertos.add('lojas'); htmlOpcoes(); } return; }
  const colDe = i => p.andares[i].col || 0;
  if (d.rm !== undefined) { const c = colDe(+d.rm); if (p.andares.filter(a => (a.col || 0) === c).length > 1) mudar(() => p.andares.splice(+d.rm, 1)); else toast('Cada coluna precisa de pelo menos um andar.'); return; }
  if (d.arr) { const [c, k, v] = d.arr.split('|'); mudar(() => MOVEL.arranjar(p, +c, { [k]: /^(n|nn|pos)$/.test(k) ? +v : v })); return; }
  if (d.mv !== undefined) { const i = +d.mv, c = colDe(i), idx = p.andares.map((a, k) => k).filter(k => colDe(k) === c), pos = idx.indexOf(i), j = idx[pos + (+d.d)]; if (j !== undefined) mudar(() => { const t = p.andares[i]; p.andares[i] = p.andares[j]; p.andares[j] = t; }); return; }
  if (d.addc !== undefined) { mudar(() => p.andares.push({ tipo: 'vao', h: 0, col: +d.addc })); return; }
});
$('#form').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.modk !== undefined) { e.stopPropagation(); guardarMod(); carregarMod(+d.modk); anterior = null; mudou = []; preencher(); atualizar(false); return; }
  if (d.modadd) { mudar(() => { guardarMod(); if (!p.modulos || p.modulos.length < 1) { p.modulos = [{ nome: 'Módulo 1', qtd: 1 }]; p.mi = 0; guardarMod(); } const novoM = JSON.parse(JSON.stringify(p.modulos[p.mi || 0])); novoM.nome = 'Módulo ' + (p.modulos.length + 1); novoM.qtd = 1; p.modulos.push(novoM); carregarMod(p.modulos.length - 1); }); mudou = []; preencher(); render(); toast('Módulo novo criado (cópia do atual). Agora ajuste as medidas dele.'); return; }
  if (d.moddup) { mudar(() => { guardarMod(); const c = JSON.parse(JSON.stringify(p.modulos[p.mi || 0])); c.nome = (c.nome || 'Módulo') + ' (cópia)'; p.modulos.push(c); carregarMod(p.modulos.length - 1); }); mudou = []; preencher(); render(); return; }
  if (d.modcopy) { mudar(() => { guardarMod(); const mm = p.modulos[p.mi || 0]; p.modulos.forEach(x => { if (x !== mm && x.nivel === mm.nivel) { x.andares = JSON.parse(JSON.stringify(mm.andares)); x.nome = mm.nome; } }); }); toast('Copiado para as outras portas deste andar.'); return; }
  if (d.folga) { const com = d.folga === 'com', q = MOVEL.FOLGA;
    mudar(() => { if (p.estante) Object.assign(p.estante, { folgaL: com ? q.lados : 0, folgaT: com ? q.teto : 0 }); else { p.parede = p.parede || { L: 0, n: 0, larg: 0 }; p.pilha = p.pilha || { pe: 0, tira: false, ajusta: p.modulos.length - 1 }; p.parede.folga = com ? q.lados : 0; p.pilha.folga = com ? q.teto : 0; } });
    toast(com ? 'Pronto: o app desconta 2 cm de cada lado e 2 cm no teto.' : 'Pronto: sem desconto. O móvel usa a medida que você digitou.'); return; }
  if (d.pwon) { mudar(() => { p.parede = { L: 0, folga: MOVEL.FOLGA.lados, n: 0, larg: 0 }; p.pilha = { pe: 0, folga: MOVEL.FOLGA.teto, tira: false, ajusta: p.modulos.length - 1 }; }); toast('Agora informe a largura da parede e o pé-direito.'); return; }
  if (d.pwoff) { mudar(() => { delete p.parede; delete p.pilha; }); return; }
  if (d.modrm) { if (!confirm('Remover este módulo do projeto?')) return; mudar(() => { p.modulos.splice(p.mi || 0, 1); carregarMod(0); if (p.modulos.length < 2) { delete p.modulos; delete p.mi; } }); mudou = []; preencher(); render(); toast('Módulo removido. Se foi sem querer, use Desfazer.'); return; }
}, true);
$('#alertas').addEventListener('click', e => { const k = e.target.dataset && e.target.dataset.abremod; if (k === undefined) return; guardarMod(); carregarMod(+k); anterior = null; mudou = []; preencher(); atualizar(false); window.scrollTo(0, 0); });
$('#addAndar').onclick = () => mudar(() => p.andares.push({ tipo: 'vao', h: 0 }));
$('#alertas').addEventListener('click', e => {
  const id = e.target.dataset && e.target.dataset.fix; if (!id) return;
  const ai = e.target.dataset.ai === '' ? -1 : +e.target.dataset.ai, ga = p.andares[ai];
  const maxN = t => { const m = r.alertas.find(x => x.id === t && x.andar === ai); return m ? +m.fix.match(/\d+/)[0] : 1; };
  const maxN2 = t => +r.alertas.find(x => x.id === t).fix.match(/\d+/)[0];
  const o = p.opt, f = r.forno;
  mudar(() => ({
    cols: () => { ga.n = maxN('cols'); ga.larg = []; },
    lins: () => { ga.lin = maxN('lins'); ga.alt = []; if (ga.prop) ga.prop = ga.prop.slice(-ga.lin); },
    arrAlt: () => { const d = Math.max(...r.alertas.filter(x => x.id === 'arrAlt').map(x => x.falta)); p.A += d; toast(`Altura do móvel aumentada em ${d / 10} cm para caber tudo.`); },
    estreita: () => { ga.larg = []; ga.largOn = false; },
    baixa: () => { ga.alt = []; ga.altOn = false; delete ga.prop; },
    corrOc: () => { optsTodos().forEach(x => MOVEL.corrNova(x.corredica)); toast('Pronto: as caixas das gavetas foram refeitas na medida do manual da corrediça oculta.'); },
    fgLoja: () => { optsTodos().forEach(q => { const f = MOVEL.fundoGavDe(q); q.fundoGav = f.oc ? { fix: 'entre' } : { fix: 'baixo', esp: f.esp }; }); toast('Pronto: o fundo das gavetas não precisa mais de rasgo. As peças das gavetas foram refeitas.'); },
    fgBorda: () => { optsTodos().forEach(q => q.fundoGav = { fix: 'entre' }); toast('Pronto: chapa grossa entre as laterais, parafusada.'); },
    cavaBaixa: () => { o.puxador = { tipo: 'passante', h: o.puxador.h || 25, pas: 20 }; toast('Pronto: puxador passante, que não precisa de espaço atrás da frente.'); },
    cavaBate: () => { optsTodos().forEach(x => { if (x.puxador) x.puxador.livre = true; }); toast('Pronto: cada gaveta abre sozinha. Só a frente larga da caixa mudou.'); },
    cavaL: () => { delete o.puxador.modelo; o.puxador.livre = true; toast('Pronto: cava reta com frente larga, que cabe em gaveta mais baixa.'); },
    colEstreita: () => { p.colL = p.colL.map(() => 0); },
    portaLarga: () => { const c = ga.col || 0; if (!p.colL) { p.colL = [0, 0]; p.andares = p.andares.concat(p.andares.map(a => Object.assign(JSON.parse(JSON.stringify(a)), { col: 1 }))); } else { p.colL.splice(c + 1, 0, 0); p.colL[c] = 0; p.andares.forEach(a => { if ((a.col || 0) > c) a.col = (a.col || 0) + 1; }); p.andares = p.andares.concat(p.andares.filter(a => (a.col || 0) === c).map(a => Object.assign(JSON.parse(JSON.stringify(a)), { col: c + 1 }))); } },
    portaEstreita: () => { ga.np = 1; },
    pint: () => { ga.pint = maxN('pint'); },
    gh: () => { ga.gh = 0; },
    rep: () => e.target.dataset.colrep ? (p.colL[p.colL.length - 1] = 0) : p.andares.forEach(x => { if (x.larg && x.larg.length) x.larg[x.larg.length - 1] = 0; if (x.alt && x.alt.length) x.alt[x.alt.length - 1] = 0; if (x.larg) x.larg.length = Math.min(x.larg.length, 8); }),
    soma: () => { const c = +(e.target.dataset.col || 0), l = p.andares.filter(a => (a.col || 0) === c); l[0].h = 0; if (l[0].tipo === 'forno') { const g = l.find(a => a.tipo !== 'forno'); if (g) g.h = 0; } },
    fornoL: () => { if (r.nCol > 1) { p.colL = p.colL.map(() => 0); p.colL[f.col] = f.fL + 2 * f.folga; const outras = r.colunas.filter(k => k.c !== f.col).length; const falta = f.fL + 2 * f.folga + outras * 250 + (r.nCol - 1) * o.t - r.Wi; if (falta > 0) p.L += Math.ceil(falta / 10) * 10; } else p.L = f.fL + 2 * f.folga + 2 * o.t + 2 * (o.tamp.usa ? o.tamp.sobra : 0); },
    fornoP: () => p.P = MOVEL.profForno(p, f),
    corr: () => { const m = r.alertas.find(x => x.id === 'corr'); const d = m && m.falta || 50; p.P += d; toast(`Profundidade aumentada em ${d / 10} cm para caber a corrediça.`); },
    rod: () => { const m = r.alertas.find(x => x.id === 'rod'); o.rodizio.cap = [50, 60, 80, 100, 150].find(v => v >= ((m && m.need) || 0)) || 150; },
    forroConf: () => { o.forro.usa = false; toast('Pronto: o móvel ficou sem o forro interno. A cor de dentro continua a mesma.'); },
    forroFundo: () => { o.fundo = MOVEL.fundoForro(o); },
    forroFita: () => { o.forro.quer = o.forro.esp; MOVEL.ajustaFita(o, MOVEL.fitaMinDe(o)); },
    fundoFita: () => { o.fundo.quer = o.fundo.esp; o.fundo.esp = maxN2('fundoFita'); },
    nichos: () => { ga.nv = maxN('nichos'); ga.larg = []; },
    fundoAereo: () => o.fundo = { tipo: 'embutido', esp: 15 },
    bauConf: () => { o.tamp.usa = false; o.travessas = false; if (o.parede) { o.parede = false; o.rodape = { usa: true, h: 100, recuo: 30 }; } toast('Pronto: baú sem tamponamento, com a tampa que abre para cima.'); },
    bauCol: () => { delete p.colL; p.andares = p.andares.filter(a => !a.col); p.andares.forEach(a => delete a.col); toast('Pronto: o baú ficou com 1 coluna.'); },
    bauVao: () => { p.andares[ai] = { tipo: 'vao', h: ga ? ga.h || 0 : 0 }; toast('Pronto: o andar de cima virou o espaço do baú.'); },
    bauFundo: () => o.fundo = { tipo: 'embutido', esp: 15 },
    bauPeso: () => { let n = 2; for (; n < 6; n++) { const q = MOVEL.dividir(JSON.parse(JSON.stringify(p)), n); if (!MOVEL.calcProjeto(q).alertas.some(x => /tampa do baú/.test(x.txt))) break; } MOVEL.dividir(p, n); if (MOVEL.abrirMod) MOVEL.abrirMod(p, 0); toast(`Pronto: viraram ${n} baús lado a lado, cada um com a sua tampa.`); },
    rodapeBaixo: () => o.rodape.h = (o.rodCasa.h || 0) + 10,
    baseBaixa: () => o.baseSolta.h = (o.rodCasa.h || 0) + 10,
    baseMini: () => o.baseSolta.recuo = 0,
    baseSug: () => { o.baseSolta = { usa: true, h: Math.max(100, (o.rodCasa.h || 0) + 10), recuo: 30 }; o.rodape = Object.assign({}, o.rodape, { usa: false }); toast('Pronto: o móvel vai sobre uma base solta, recuada do rodapé da casa, e encosta na parede.'); },
    baixo: () => p.A += 100,
    estante: () => { Object.assign(p.estante, JSON.parse(e.target.dataset.estfix)); },
    ledFundo: () => { const l = o.led; l.prof = Math.floor(o.t / 2); toast(`Pronto: rasgo de ${l.prof} mm. Compre um perfil de até ${l.prof} mm de fundura.`); },
    ledLoja: () => { const l = o.led; l.modo = 'sobrepor'; toast('Pronto: LED de sobrepor, sem rasgo na chapa.'); },
    parede: () => { p.parede.n = 0; p.parede.larg = 0; toast('Pronto: a parede foi dividida de novo em módulos iguais de até 1 m.'); },
    chapa: () => {
      const als = q => { const R2 = MOVEL.ehMulti(q) ? MOVEL.calcProjeto(q) : MOVEL.calcular(q); return R2.alertas; };
      let nOk = 0;
      for (let n = 2; n <= 6; n++) { const q = MOVEL.dividir(JSON.parse(JSON.stringify(p)), n); if (!MOVEL.ehMulti(q)) continue; const a = als(q); if (a.some(x => /que a chapa/.test(x.txt))) continue; if (!nOk) nOk = n; if (!a.length) { nOk = n; break; } }
      if (nOk) { MOVEL.dividir(p, nOk); if (MOVEL.abrirMod) MOVEL.abrirMod(p, 0); toast(`Pronto: o móvel virou ${nOk} módulos lado a lado, e cada peça cabe na chapa.`); return; }
      const ch = MOVEL.chapaDe(p); if (p.A > ch.L) { p.A = ch.L - 50; toast(`A altura passou da chapa: baixei para ${p.A / 10} cm. Se precisar mais alto, faça um módulo em cima.`); return; }
      toast('Não consegui dividir sozinho. Diminua a medida da peça ou escolha uma chapa maior em "Tamanho da chapa".');
    }
  })[id]());
  preencher();
});
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; aba = b.dataset.t; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); renderTab(); });
$('#bDestravar').onclick = () => { p.versao += 1; p.status = 'orçamento'; preencher(); atualizar(false); toast(`Versão v${p.versao} criada. Agora você pode editar.`); };
const arq = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
// ---------- documentos: baixar e enviar ----------
const DOCS = { loja: ['1-pedido-loja', 'Pedido para a loja'], pedido: ['2-pedido-completo-construtor', 'Pedido completo (construtor)'], manual: ['3-manual-montagem', 'Manual de montagem'], contrato: ['5-contrato-recibo', 'Contrato e recibo'], roteiro: ['6-roteiro-producao', 'Roteiro de produção (passo a passo)'], etiquetas: ['7-etiquetas', 'Etiquetas das peças'], vidro: ['8-folha-vidracaria', 'Folha da vidraçaria'], ficha: ['0-folha-para-levar-a-loja', 'Folha para levar à loja'] };
// Roteiro de produção (regra do Klaus 17/12): sai junto com os documentos até virar rotina; o profissional pode desligar.
const ROTK = 'csm_roteiro_v1', rotOn = () => localStorage.getItem(ROTK) !== '0';
const temVidro = () => !!(R && (R.vidros || []).length);
const docsTodos = () => ['loja', 'pedido', 'manual'].concat(rotOn() ? ['roteiro'] : [], 'etiquetas', temVidro() ? ['vidro'] : []);
// lista do que vai no "Enviar todos" (Klaus 17/12: o usuário tem que saber tudo o que está acontecendo)
const DOC_PARA = { vidro: 'para a vidraçaria orçar as portas de vidro', loja: 'para a loja de MDF (só este vai para a loja)', pedido: 'para você, o construtor', manual: 'para quem vai montar', roteiro: 'para você imprimir e ir marcando', etiquetas: 'para imprimir e colar, uma por peça' };
const DOC_N = { loja: 1, pedido: 2, manual: 3, roteiro: 6, etiquetas: 7, vidro: 8 };
function docsListaUI() {
  const el = $('#docLista'); if (!el || !p) return; const ts = docsTodos(), rec = !R || R.alertas.length ? [] : PDFS.recados(R);
  el.innerHTML = `<b>O que vai em "Enviar os ${ts.length}" e "Baixar os ${ts.length}": ${ts.length} PDFs separados, com o mesmo código ${esc(PDFS.codigo(p))}</b>
    <ol>${ts.map(t => `<li value="${DOC_N[t]}"><b>${esc(DOCS[t][1])}</b>, ${DOC_PARA[t]}<br><span class="arqn">${esc(gerarNome(t))}</span></li>`).join('')}</ol>
    <p>Não vão juntos: o <b>4. Link para o cliente</b>, que vai por mensagem no botão dele, e o <b>5. Contrato e recibo</b>, que só sai depois de você preencher os valores.${rotOn() ? '' : ' O <b>6. Roteiro</b> está desligado: marque a caixinha acima para ele ir junto.'}</p>
    <p>${juntoDe(p) ? 'Para a loja de MDF, mande <b>só um</b>: o Plano de corte junto (todos os móveis) ou o 1 de cada móvel. Nunca os dois.' : 'Para a loja de MDF, mande só o 1.'} Os outros têm informações que são só suas. No computador, o navegador pode perguntar se pode baixar vários arquivos: clique em <b>Permitir</b>. Eles ficam na pasta <b>Downloads</b>.</p>${rec.length ? `<details class="recs" open><summary><b>📌 Recados que vão escritos para a loja (${rec.length})</b></summary><p>Saem no começo do pedido e na mensagem do WhatsApp. O atendente lê antes de cadastrar as peças. Você não precisa escrever nada. ${manualBt('recados', 'O que cada um quer dizer')}</p><ol>${rec.map(x => `<li><b>${esc(x.alvo)}</b>: ${esc(x.faz)} <i>${esc(x.pq)}</i></li>`).join('')}</ol></details>` : ''}`;
}
function rotUI() { const on = rotOn(), k = docsTodos().length; $('#rotOn').checked = on; $('#bEnvTodos').textContent = 'Enviar os ' + k; $('#bBxTodos').textContent = 'Baixar os ' + k; $('#docRot').classList.toggle('off', !on); docsListaUI(); }
function marcarOrcamento() { if (p.status === 'rascunho') { p.status = 'orçamento'; preencher(); atualizar(false); } }
const gerarNome = tipo => `${tipo === 'loja' && !medOk() ? '1-orcamento-loja-NAO-CORTAR' : DOCS[tipo][0]}-${arq(p.nome || 'movel')}-v${p.versao}.pdf`;
function gerar(tipo) { if (R.alertas.length && tipo !== 'ficha') throw new Error('A trava de segurança está fechada: corrija os avisos em vermelho.'); const doc = tipo === 'contrato' || tipo === 'ficha' ? PDFS[tipo](R) : PDFS[tipo](R, juntoDe(p)); if (tipo !== 'contrato' && tipo !== 'ficha') { papelGuardar(); render(); } return { doc, nome: gerarNome(tipo) }; }
function baixar(tipos) { marcarOrcamento(); tipos.forEach((t, i) => setTimeout(() => seguro(() => { const g = gerar(t); g.doc.save(g.nome); }), i * 700)); toast(tipos.length > 1 ? `Baixando os ${tipos.length} documentos...` : 'Baixando o PDF...'); }
async function enviar(tipos) {
  marcarOrcamento();
  let arqs;
  try { arqs = tipos.map(t => { const g = gerar(t); return new File([g.doc.output('blob')], g.nome, { type: 'application/pdf' }); }); }
  catch (e) { seguro(() => { throw e; }); return; }
  const cod = PDFS.codigo(p), rec = R.alertas.length ? '' : PDFS.recadosMsg(PDFS.recados(R));   // recados para a loja, também na mensagem (Klaus 25/12)
  const txt = tipos.length === 1 && tipos[0] === 'loja'
    ? medOk() ? `Olá! Segue o pedido do móvel "${p.nome}" (código ${cod}), com as medidas finais para cortar. Se já mandei um orçamento antes, use só este. Obrigado!` + rec
      : `Olá! Segue o pedido de orçamento do móvel "${p.nome}" (código ${cod}). Peço o orçamento do corte, da fita e das ferragens. Ainda não é para cortar: mando o pedido final depois de medir a chapa. Obrigado!` + rec
    : `Documentos do móvel "${p.nome}" (código ${cod}), feitos no app Construa seu Móvel em MDF.` + (tipos.some(t => /^(loja|pedido)$/.test(t)) ? rec : '');
  // no computador não usa o "compartilhar" do sistema: ele abria um WhatsApp novo (Klaus 17/12). Baixa e usa o que já está aberto.
  if (!EH_PC && navigator.canShare && navigator.canShare({ files: arqs })) {
    try { await navigator.share({ files: arqs, title: p.nome, text: txt }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  arqs.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); }, i * 600));
  MSG_ENV = txt; const nomes = arqs.map(f => esc(f.name)).join('<br>'), um = arqs.length === 1;
  if (EH_PC) dialogo(`<h3 style="margin-top:0">${um ? 'O PDF foi baixado' : `Os ${arqs.length} PDFs foram baixados`}</h3>
    <p class="hint">Estão na pasta <b>Downloads</b>:<br><span class="arqn">${nomes}</span></p>
    <p>Use o WhatsApp que você já tem aberto:</p>
    <ol><li>Clique em <b>Copiar a mensagem</b> (abaixo).</li><li>No seu WhatsApp, abra a conversa da pessoa e cole a mensagem (Ctrl+V).</li><li>Clique no clipe (anexar), escolha <b>Documento</b> e selecione ${um ? 'o arquivo' : 'os arquivos'} na pasta Downloads${um ? '' : ' (segure Ctrl para marcar vários)'}.</li><li>Envie.</li></ol>
    <div class="acts"><button class="pri" data-copiamsg="1">Copiar a mensagem</button>
    <a class="btn" style="text-decoration:none" target="csm_whatsweb" rel="noopener" href="https://web.whatsapp.com/send?text=${encodeURIComponent(txt)}">Não tenho aberto: abrir o WhatsApp Web</a>
    <a class="btn" style="text-decoration:none" href="mailto:?subject=${encodeURIComponent(p.nome + ' · ' + cod)}&body=${encodeURIComponent(txt)}">Abrir o e-mail</a></div>`);
  else dialogo(`<h3 style="margin-top:0">${um ? 'O PDF foi baixado' : 'Os PDFs foram baixados'}</h3>
    <p>Este aparelho não anexa o arquivo sozinho. Faça assim:</p>
    <ol><li>Abra o WhatsApp ou o e-mail pelo botão abaixo. A mensagem já vai escrita.</li><li>Toque no clipe (anexar) e escolha ${um ? 'o arquivo' : 'os arquivos'} <b>${arqs.map(f => esc(f.name)).join(', ')}</b>, que está na pasta Downloads.</li><li>Envie.</li></ol>
    <div class="acts"><a class="btn pri" style="text-decoration:none;background:#1e7b3c;color:#fff" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Abrir o WhatsApp</a>
    <a class="btn" style="text-decoration:none" href="mailto:?subject=${encodeURIComponent(p.nome + ' · ' + cod)}&body=${encodeURIComponent(txt)}">Abrir o e-mail</a></div>`);
}
const EH_PC = !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)) && matchMedia('(pointer:fine)').matches;
let MSG_ENV = '';
document.addEventListener('click', async e => { const b = e.target.closest('[data-copiamsg]'); if (!b) return; let ok = false;
  try { await navigator.clipboard.writeText(MSG_ENV); ok = true; } catch (er) { const ta = document.createElement('textarea'); ta.value = MSG_ENV; b.after(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (x) { } ta.remove(); }
  b.textContent = ok ? '✓ Mensagem copiada: cole no WhatsApp' : 'Não consegui copiar'; });
$('#docs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const all = docsTodos();
  if (b.dataset.env) enviar(b.dataset.env === 'todos' ? all : [b.dataset.env]);
  if (b.dataset.bx) baixar(b.dataset.bx === 'todos' ? all : [b.dataset.bx]);
  if (b.dataset.ct) formContrato();
});
$('#rotOn').addEventListener('change', e => { localStorage.setItem(ROTK, e.target.checked ? '1' : '0'); rotUI(); toast(e.target.checked ? 'O roteiro de produção vai junto com os documentos.' : 'Roteiro desligado. Você ainda pode baixar só ele quando quiser.'); });
rotUI();
// ---------- Comparar lojas (Klaus 30/12) ----------
// O mesmo móvel, refeito com a chapa e as peças de cada loja e somado com os preços dela (comparar.js). Só fica neste aparelho.
const OKEY = 'csm_orcam_v1';
function orcs() { let o = null; try { o = JSON.parse(localStorage.getItem(OKEY)); } catch (e) { } return o && o.lojas ? o : { lojas: {} }; }
function orcSalvar(o) { try { localStorage.setItem(OKEY, JSON.stringify(o)); } catch (e) { toast('Não coube no aparelho. Apague projetos antigos e tente de novo.'); } }
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, dataBR = s => s ? s.split('-').reverse().join('/') : '';
const movCot = d => p.par && p.par.papel === 'espelho' && !COMPARAR.fechado(d, p.id) && COMPARAR.fechado(d, p.par.id) ? p.par.id : p.id;
// o móvel aberto como ele ficaria em cada loja. As medidas da chapa saem da conta: foram tiradas numa loja só
function naLoja(l, x = p) {
  if (x === p) guardarMod(); const q = MOVEL.limparMedidas(JSON.parse(JSON.stringify(x))); try { lojaAplicar('chapas', l, q); if (l.ferr) lojaAplicar('ferragens', l, q); return { R: calcTudo(q) }; } catch (e) { console.error(e); return { erro: 'não consegui montar o móvel com as medidas desta loja' }; }
}
function avaliarLoja(l, O) { const d = COMPARAR.de(O, l.id), x = naLoja(l); return COMPARAR.avaliar({ loja: l, dados: d, R: x.R, erro: x.erro, geral: precos().itens, movel: movCot(d), hoje: hojeISO() }); }
let CMPL = null, LUGAR = 'cmp';   // loja que está com a tela de preços aberta; e de onde a pessoa veio: 'cmp' = comparação do móvel, 'lojas' = Minhas lojas
const LOJAK = id => { const T = precos(), t = precosDe(p, T); return t.id === id; };
function cmpFrase(x) {   // o que impede a loja de entrar na disputa
  if (x.erro) return `O móvel precisa de um ajuste nesta loja: ${x.erro}`; const l = [];
  if (x.falta.length) l.push(`Falta: ${x.falta.join(' e ')}.`); if (x.velha) l.push(`O móvel mudou depois do orçamento (${x.mudou.slice(0, 2).join('; ')}). Peça o valor de novo.`); if (x.vencida) l.push(`O orçamento venceu em ${dataBR(x.cond.validade)}. Confirme os preços.`); return l.join(' ');
}
function cmpHist(d) { const h = COMPARAR.compras(d), at = h.filter(x => x.entrega === 'atraso').length, er = h.filter(x => x.corte === 'erro').length; return h.length ? `${h.length} compra${h.length > 1 ? 's' : ''}, ${at} com atraso, ${er} com erro de corte` : 'Nenhuma compra anotada'; }
// Minhas lojas (Klaus 30/12): lugar das lojas fora de qualquer móvel, no alto da tela. Uma vez por loja, e vale para todos os móveis
function lojasAbrir() {
  CMPL = null; LUGAR = 'lojas'; $('#dlg').classList.remove('largo', 'cmpd'); const L = lojas(), O = orcs();
  const card = l => { const d = COMPARAR.de(O, l.id), nr = l.ficha ? Object.keys(l.ficha).length : 0, np = Object.values(d.itens).filter(t => typeof t.v === 'number').length, c = d.cond, nt = COMPARAR.media(d), cd = [typeof c.frete === 'number' ? `frete ${PRECO.din(c.frete)}` : '', c.prazo ? `prazo de ${esc(c.prazo)} dias` : '', c.pag ? esc(c.pag) : '', c.validade ? `vale até ${dataBR(c.validade)}` : ''].filter(Boolean);
    return `<div class="fici lojc ${nr && np ? 'bom' : ''}"><b class="lojn">🏪 ${esc(l.nome)}</b>${d.pref.n ? ` <small>Sua ${d.pref.n}ª escolha</small>` : ''}${l.padrao ? ' <small>Usada em todo móvel novo</small>' : ''}
      <ul class="segl">${l.contato ? `<li>WhatsApp: ${esc(l.contato)}</li>` : ''}<li><b>Ficha:</b> ${l.ficha ? nr ? `${nr} resposta${nr > 1 ? 's' : ''}` : '<span class="falta">ainda vazia</span>' : 'medidas salvas pelo painel de opções'}</li><li><b>Preços:</b> ${np ? `${np} ${np > 1 ? 'itens' : 'item'}` : '<span class="falta">nenhum ainda</span>'}</li><li><b>Condições:</b> ${cd.length ? cd.join(', ') : '<span class="falta">nenhuma ainda</span>'}</li>${nt ? `<li><b>Sua nota:</b> ${nf(nt)} de 5</li>` : ''}</ul>
      <div class="lojb">${l.ficha ? `<button class="pri" data-cmp="ficha|${esc(l.id)}">Ficha da loja</button>` : ''}<button class="pri" data-cmp="precos|${esc(l.id)}">Preços e condições</button><button data-cmp="hist|${esc(l.id)}">Histórico</button><button data-cmp="apagar|${esc(l.id)}">Apagar</button></div></div>`; };
  dialogo(`<h3 style="margin-top:0">🏪 Minhas lojas</h3><p class="hint">Preencha uma vez cada loja. Vale para <b>todos os seus móveis</b>, os de agora e os próximos. ${manualBt('lojas', 'Como usar')}</p>
    ${L.length ? L.map(card).join('') : '<p>Nenhuma loja ainda. Comece pelo nome. O resto você completa quando souber.</p>'}
    <div class="acts" style="margin-top:10px"><button ${L.length ? '' : 'class="pri" '}data-cmp="nova">+ Cadastrar ${L.length ? 'outra' : 'uma'} loja</button>${L.length ? `<button data-cmp="abrir">⚖️ Comparar no móvel aberto (${esc(p.nome || 'sem nome')})</button>` : ''}<button data-ir="branco">Folha em branco para imprimir</button></div>`); $('#dlg').scrollTop = 0;
}
$('#bLojas').onclick = lojasAbrir;
function lojaApagar(id) { const L = lojas(), l = L.find(x => x.id === id); if (!l || !confirm(`Apagar a loja ${l.nome}? Os preços, as notas e o histórico dela saem junto. Os projetos que já usam ficam como estão.`)) return false; lojasSalvar(L.filter(x => x.id !== l.id)); const O = orcs(); delete O.lojas[l.id]; orcSalvar(O); return true; }
// todos os itens que os móveis salvos usam, cada móvel refeito como ele ficaria nesta loja, e mais o que já tem preço nela
function itensTodos(l, d) {
  const m = {}; Object.entries(d.itens).forEach(([k, t]) => { if (t.nome) m[k] = Object.assign({ k }, t); }); Object.values(Object.assign(todos(), { [p.id]: p })).forEach(x => { try { const q = naLoja(l, x); if (q.R) PRECO.itens(q.R).forEach(i => { m[i.k] = i; }); } catch (e) { } });
  return Object.values(m).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
}
function cmpAbrir() {
  CMPL = null; LUGAR = 'cmp'; const L = lojas(), O = orcs(), d = PRECO.din, xs = L.map(l => avaliarLoja(l, O)), C = COMPARAR.comparar(xs), J = juntoDe(p), nm = x => `<b>${esc(x.nome)}</b>`; let h = `<h3 style="margin-top:0">⚖️ Comparar lojas: ${esc(p.nome || 'móvel')}</h3>`;
  if (!L.length) h += `<p>Cadastre a primeira loja. Pode ser só o nome: depois você completa a ficha e os preços.</p>`;
  else {
    h += `<p class="hint">O app monta este mesmo móvel com a chapa e as peças de cada loja e soma com os preços dela. 🔒 Só você vê. ${manualBt('comparar', 'Como usar')}</p>`;
    if (J) h += `<p class="hint">A conta é só deste móvel, e não dos ${J.n} do plano junto.</p>`;
    const b = C.baratas, li = [];
    if (b) { li.push(b.length > 1 ? `<b>Preço:</b> empate entre ${b.map(nm).join(' e ')}, com ${d(b[0].total)}.` : `<b>Mais barata:</b> ${nm(b[0])}, com ${d(b[0].total)}. São ${d(C.dif)} a menos que ${nm(C.dep)}.`); }
    else li.push(L.length < 2 ? '<b>Mais barata:</b> cadastre mais uma loja para comparar.' : '<b>Mais barata:</b> ainda não dá para dizer. A conta precisa estar completa em pelo menos 2 lojas.');
    if (C.pref) li.push(`<b>Sua ${C.pref.pref}ª escolha:</b> ${nm(C.pref)}${C.pref.nota ? `, nota ${nf(C.pref.nota)} de 5` : ''}. ${C.mais === undefined ? C.pref.vale ? '' : 'A conta dela ainda não está completa.' : C.mais > 0 ? `Custa ${d(C.mais)} a mais que a mais barata.` : 'Ela também tem o menor preço.'}`); else li.push('<b>Sua preferida:</b> marque a 1ª, a 2ª e a 3ª na tabela.');
    if (C.chapasDif) li.push(`<b>Chapas:</b> a quantidade muda de loja para loja (${xs.filter(x => x.chapas).map(x => `${esc(x.nome)}: ${x.chapas}`).join('; ')}), porque a chapa e o corte são diferentes. Chapa mais barata pode sair mais cara no total.`);
    h += `<div class="al chp cmpr"><ul class="segl">${li.map(x => `<li>${x}</li>`).join('')}</ul><p class="segp">Quem decide é você: preço, qualidade ou os dois.</p></div>`;
    const D = xs.map(x => COMPARAR.de(O, x.id)), lin = (t, f, cls) => `<div class="cmpt">${t}</div>${xs.map((x, i) => `<div class="cmpc ${cls || ''}">${f(x, D[i], L[i])}</div>`).join('')}`, falta = '<small class="falta">falta</small>', nao = '<small>não informado</small>';
    const grp = g => x => { if (x.erro) return '-'; const q = x.K.grupos.find(y => y.g === g); if (!q) return '-'; if (q.cob) return '<small>no valor fechado</small>'; return `${q.faltam === q.linhas.length ? falta : d(q.total)}${q.faltam && q.faltam < q.linhas.length ? `<br><small class="falta">${faltaTxt(q.faltam)}</small>` : ''}`; };
    h += `<div class="cmpw"><div class="cmpg" style="--n:${xs.length}">
      ${xs.map((x, i) => `<div class="cmpc cmph">${esc(x.nome)}${LOJAK(x.id) ? '<small>🤝 Fechada</small>' : ''}${b && b.some(y => y.id === x.id) ? '<small class="cmpb">Mais barata</small>' : ''}</div>`).join('')}
      ${lin('Total deste móvel', x => x.erro || x.nada ? '<b>-</b>' : `<b class="cmpv">${d(x.total)}</b>${x.falta.length ? '<br><small class="falta">parcial, vai subir</small>' : ''}`, 'cmptt')}
      ${xs.some(x => cmpFrase(x)) ? lin('O que falta conferir', x => { const f = cmpFrase(x); return f ? `<small class="falta">${esc(f)}</small>` : '<small class="cmpok">✔ Conta completa</small>'; }) : ''}
      ${xs.some(x => x.fech) ? lin('Valor fechado que a loja passou', x => x.fech ? d(x.fech.v) : '-') : ''}
      ${lin('Chapas de MDF', x => grp('chapa')(x) + (x.chapas ? `<br><small>${x.chapas}</small>` : ''))}${lin('Corte e colagem da fita', grp('loja'))}${lin('Fita de borda', grp('fita'))}${lin('Ferragens', x => grp('ferr')(x) + (x.erro || x.ferr || x.fech && x.fech.ferr ? '' : '<br><small>da tabela geral</small>'))}
      ${lin('Frete', x => x.erro ? '-' : x.frete === null ? falta : d(x.frete))}
      ${lin('Prazo de entrega', x => x.cond.prazo ? `${esc(x.cond.prazo)} dias` : nao)}${lin('Pagamento', x => x.cond.pag ? esc(x.cond.pag) : nao)}${lin('Preço vale até', x => x.cond.validade ? dataBR(x.cond.validade) : nao)}
      ${COMPARAR.NOTAS.map(([k, t]) => lin(`Sua nota: ${t.toLowerCase()}`, (x, q) => `<select data-cnota="${esc(x.id)}|${k}" aria-label="Nota de ${t.toLowerCase()} da ${esc(x.nome)}"><option value="0">Sem nota</option>${[5, 4, 3, 2, 1].map(n => `<option value="${n}" ${q.notas[k] === n ? 'selected' : ''}>${n} ★</option>`).join('')}</select>`)).join('')}
      ${lin('Sua preferência', x => `<select data-cpref="${esc(x.id)}" aria-label="Preferência da ${esc(x.nome)}"><option value="0">-</option>${[1, 2, 3].map(n => `<option value="${n}" ${x.pref === n ? 'selected' : ''}>${n}ª</option>`).join('')}</select>`)}
      ${lin('Histórico', (x, q) => `<small>${cmpHist(q)}</small><br><button class="lnk" data-cmp="hist|${esc(x.id)}">Ver e anotar</button>`)}
      ${lin('O que fazer', (x, q, l) => `<button data-cmp="precos|${esc(x.id)}">Preços e condições</button>${l.ficha ? `<button data-cmp="ficha|${esc(x.id)}">${Object.keys(l.ficha).length ? 'Abrir a ficha' : 'Preencher a ficha'}</button>` : ''}${LOJAK(x.id) ? '<button data-cmp="soltar">Desfazer: não fechei</button>' : `<button class="pri" data-cmp="fechar|${esc(x.id)}">Fechar com esta loja</button>`}`, 'cmpa')}
    </div></div>`;
    const sf = L.filter(l => !(l.ficha ? l.ficha.chapa : true)); if (sf.length) h += `<p class="hint">Sem o tamanho da chapa na ficha: ${sf.map(l => esc(l.nome)).join(', ')}. Usei a chapa que o móvel tem agora, ${MOVEL.mmChapa(MOVEL.chapaDe(p))}. Pergunte na loja, porque isso muda a conta.</p>`;
  }
  h += `<div class="acts" style="margin-top:10px"><button ${L.length < 2 ? 'class="pri" ' : ''}data-cmp="nova">+ Cadastrar ${L.length ? 'outra' : 'uma'} loja</button></div>`;
  const s = $('#dlg').classList.contains('cmpd') ? $('#dlg').scrollTop : 0; $('#dlg').classList.toggle('largo', xs.length > 1); $('#dlg').classList.add('cmpd'); dialogo(h); $('#dlg').scrollTop = s;
}
$('#dlg').addEventListener('close', () => { if ($('#dlg').open) return; if ($('#dlg').classList.contains('cmpd')) $('#dlg').classList.remove('largo', 'cmpd'); CMPL = null; });
// preços e condições de uma loja, para o móvel aberto. Cada tecla já fica salva
function cmpPrecos(id) {
  const l = lojas().find(x => x.id === id); if (!l) return cmpAbrir(); CMPL = id; const O = orcs(), d = COMPARAR.de(O, id), geral = LUGAR === 'lojas', x = geral ? {} : naLoja(l), ferr = COMPARAR.vendeFerr(d, l), G = precos().itens; $('#dlg').classList.remove('largo', 'cmpd');
  let its = []; try { its = geral ? itensTodos(l, d) : x.R ? PRECO.itens(x.R) : []; } catch (e) { } CSTI = Object.fromEntries(its.map(i => [i.k, i])); const c = COMPARAR.fechado(d, movCot(d)), tab = COMPARAR.tabela(d, G, ferr), cop = its.filter(i => (i.g !== 'ferr' || ferr) && G[i.k] && !d.itens[i.k]);
  const unico = geral ? '' : `<h4 class="medh">2. A loja deu um valor fechado para este móvel?</h4><p class="hint">Se deu, digite aqui e pule os preços de chapa, corte e fita. Se ela passou preço por item, deixe vazio.</p>
    <div class="row2"><div><label>Valor fechado (R$)</label><input inputmode="decimal" data-cc="valor" placeholder="Deixe vazio se não deu" value="${cstVal(c ? c.valor : undefined)}"></div></div><label class="chk"><input type="checkbox" data-cc="ferr" ${c && c.ferr ? 'checked' : ''} ${c ? '' : 'disabled'}> As ferragens estão nesse valor</label>`;   // só de um móvel: não aparece em Minhas lojas
  dialogo(`<h3 style="margin-top:0">💰 Preços da loja ${esc(l.nome)}</h3>${geral ? '<div class="al chp"><b>Vale para todos os seus móveis</b><p class="segp">A lista tem tudo o que os seus móveis salvos usam. Preencha aos poucos. Quando você fizer um móvel novo com outra cor ou ferragem, o item novo aparece aqui.</p></div>' : '<div class="al chp cst" id="cmpTopo"></div>'}<p class="hint">Tudo o que você digita já fica salvo nesta loja, sem misturar com as outras. Deu 0? Escreva 0. Campo vazio quer dizer "não sei ainda".</p>
    <h4 class="medh">1. Condições da loja</h4><div class="row2"><div><label>Frete (R$)</label><input inputmode="decimal" data-cc="frete" placeholder="0 se não cobra" value="${cstVal(d.cond.frete)}"></div><div><label>Prazo de entrega (dias)</label><input inputmode="numeric" data-cc="prazo" placeholder="Ex.: 7" value="${esc(d.cond.prazo || '')}"></div>
    <div><label>Forma de pagamento</label><input data-cc="pag" placeholder="Ex.: Pix com 5%, 3x no cartão" value="${esc(d.cond.pag || '')}"></div><div><label>Os preços valem até</label><input type="date" data-cc="validade" value="${esc(d.cond.validade || '')}"></div></div>
    ${unico}
    <h4 class="medh">${geral ? 2 : 3}. Preço de cada item</h4><label class="chk"><input type="checkbox" data-cc="semFerr" ${ferr ? '' : 'checked'}> Esta loja não vende as ferragens (uso o preço da minha tabela geral, da aba Custo)</label>
    ${cop.length ? `<p><button data-cmp="copiar|${esc(id)}">Copiar ${cop.length > 1 ? `os ${cop.length} preços` : 'o preço'} da tabela geral</button> <small>Só preenche o que está vazio. Use se a tabela da aba Custo é desta loja.</small></p>` : ''}
    ${x.erro || !its.length ? `<div class="al aviso">${esc(x.erro || 'Corrija os avisos em vermelho do móvel para ver a lista de preços.')}</div>` : PRECO.GRUPOS.map(([g, t]) => { const a = its.filter(i => i.g === g); return a.length ? `<h3 class="tmed">${t}</h3>${g === 'fita' ? '<p class="hint">Se a loja vende por metro, escreva "por 1 m". Se vende o rolo, escreva quantos metros vêm nele.</p>' : ''}${g === 'ferr' && !ferr ? '<p class="hint">Preços da tabela geral. Mudar aqui muda para todas as lojas que não vendem ferragens.</p>' : ''}<div${g !== 'ferr' || ferr ? ` data-tabl="${esc(id)}"` : ''}>${a.map(i => cstLinha(i, tab[i.k], geral)).join('')}</div>` : ''; }).join('')}
    <div class="acts" style="margin-top:10px">${volta()}</div>`);
  $('#dlg').scrollTop = 0; cmpTopo();
}
const volta = () => LUGAR === 'lojas' ? '<button class="pri" data-cmp="lojas">Pronto: voltar para Minhas lojas</button>' : '<button class="pri" data-cmp="abrir">Ver a comparação</button>';
function cmpTopo() {
  const el = $('#cmpTopo'), l = CMPL && lojas().find(x => x.id === CMPL); if (!el || !l) return; const x = avaliarLoja(l, orcs()), f = cmpFrase(x);
  el.innerHTML = `<b>${x.erro || x.nada ? 'Ainda sem total' : `Total deste móvel nesta loja: ${PRECO.din(x.total).replace(' ', '&nbsp;')}`}</b>${f ? `<p class="segp falta">⚠️ ${esc(f)}</p>${x.velha ? '<p class="segp"><button class="lnk" data-cmp="vale">A loja confirmou: o valor é o mesmo</button></p>' : ''}` : '<p class="segp">✔ Conta completa.</p>'}`;
  if (x.K) x.K.linhas.forEach(q => { const e = document.querySelector(`#dlgBody [data-ps="${CSS.escape(q.k)}"]`); if (e) { e.textContent = q.cob ? 'no valor fechado' : q.falta || PRECO.din(q.sub); e.classList.toggle('falta', !!q.falta); } });
}
let cmpEsp = 0;
document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.cc; if (!k || !CMPL) return; const s = e.target.value.trim(), em = Date.now(), O = orcs(), d = O.lojas[CMPL] = COMPARAR.de(O, CMPL), mv = movCot(d); let ruim = false;
  if (k === 'semFerr') { d.semFerr = e.target.checked; d.ferrEm = em; orcSalvar(O); const y = $('#dlg').scrollTop; cmpPrecos(CMPL); $('#dlg').scrollTop = y; return; }
  if (k === 'ferr') { if (d.cot[mv]) d.cot[mv] = Object.assign({}, d.cot[mv], { ferr: e.target.checked, em }); }
  else if (k === 'valor') { const v = PRECO.ler(s); ruim = s !== '' && !(v > 0); const x = naLoja(lojas().find(l => l.id === CMPL)), f = document.querySelector('[data-cc="ferr"]'); d.cot[mv] = s === '' || ruim ? { em } : { valor: v, ferr: !!(d.cot[mv] || {}).ferr, foto: x.R ? COMPARAR.foto(x.R) : null, em }; f.disabled = s === '' || ruim; if (f.disabled) f.checked = false; }
  else { const c = d.cond = Object.assign({}, d.cond, { em }); if (k === 'frete') { const v = PRECO.ler(s); ruim = s !== '' && v === null; if (v === null) delete c.frete; else c.frete = v; } else if (k === 'prazo') { ruim = s !== '' && !/^\d{1,3}$/.test(s); if (s === '' || ruim) delete c.prazo; else c.prazo = +s; } else if (s) c[k] = s; else delete c[k]; }
  e.target.classList.toggle('ruim', ruim); orcSalvar(O); clearTimeout(cmpEsp); cmpEsp = setTimeout(cmpTopo, 250);
});
document.addEventListener('change', e => {
  const n = e.target.dataset || {}; if (!n.cnota && !n.cpref && !n.ch) return; const O = orcs(), v = +e.target.value;
  if (n.cnota) { const [id, k] = n.cnota.split('|'), d = O.lojas[id] = COMPARAR.de(O, id); d.notas = Object.assign({}, d.notas, { [k]: v, em: Date.now() }); orcSalvar(O); cmpAbrir(); }
  else if (n.cpref) { COMPARAR.preferir(O, n.cpref, v); orcSalvar(O); cmpAbrir(); }
  else { const [id, hid, k] = n.ch.split('|'), d = O.lojas[id] = COMPARAR.de(O, id), h = d.hist.find(y => y.id === hid); if (!h) return; const s = e.target.value.trim(); h.em = Date.now();
    if (k === 'valor') { const q = PRECO.ler(s); e.target.classList.toggle('ruim', s !== '' && q === null); if (q === null) delete h.valor; else h.valor = q; } else if (k === 'dias') { if (/^\d{1,3}$/.test(s)) h.dias = +s; else delete h.dias; } else if (s) h[k] = s; else delete h[k];
    if (k === 'entrega' && s !== 'atraso') delete h.dias; orcSalvar(O); if (k === 'entrega') { const y = $('#dlg').scrollTop; cmpHistAbrir(id); $('#dlg').scrollTop = y; } }
});
function cmpHistAbrir(id) {
  const l = lojas().find(x => x.id === id); if (!l) return; const d = COMPARAR.de(orcs(), id), hs = COMPARAR.compras(d); $('#dlg').classList.remove('largo', 'cmpd'); CMPL = null;
  const sel = (h, k, ops) => `<select data-ch="${esc(id)}|${h.id}|${k}">${ops.map(([v, t]) => `<option value="${v}" ${(h[k] || '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  dialogo(`<h3 style="margin-top:0">🧾 Histórico da loja ${esc(l.nome)}</h3><p class="hint">Anote quando a compra chegar. Na próxima vez, isso ajuda a escolher.</p>${hs.length ? hs.map(h => `<div class="fici ${h.entrega && h.corte ? 'bom' : ''}"><b>${esc(h.nome || 'Compra')}</b> <small>${new Date(h.data || h.em).toLocaleDateString('pt-BR')}${typeof h.prev === 'number' ? `, orçado em ${PRECO.din(h.prev)}` : ''}${h.prazo ? `, prazo de ${esc(h.prazo)} dias` : ''}</small>
    <div class="row2"><div><label>Quanto a loja cobrou (R$)</label><input inputmode="decimal" data-ch="${esc(id)}|${h.id}|valor" value="${cstVal(h.valor)}"></div><div><label>Entrega</label>${sel(h, 'entrega', [['', 'Ainda não chegou'], ['ok', 'No prazo'], ['atraso', 'Atrasou']])}</div>${h.entrega === 'atraso' ? `<div><label>Atrasou quantos dias?</label><input inputmode="numeric" data-ch="${esc(id)}|${h.id}|dias" value="${h.dias || ''}"></div>` : ''}<div><label>Corte</label>${sel(h, 'corte', [['', 'Ainda não conferi'], ['ok', 'Certo'], ['erro', 'Veio com erro']])}</div></div>
    <label>Anotação</label><input data-ch="${esc(id)}|${h.id}|obs" placeholder="Ex.: trocaram 2 portas sem cobrar" value="${esc(h.obs || '')}"><p><button class="lnk" data-cmp="hdel|${esc(id)}|${h.id}">Apagar esta anotação</button></p></div>`).join('') : '<p>Nenhuma compra ainda. Quando você fecha um móvel com a loja, ele aparece aqui.</p>'}
    <div class="acts" style="margin-top:10px"><button data-cmp="hnova|${esc(id)}">+ Anotar uma compra antiga</button>${volta()}</div>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cmp]'); if (!b) return; const [a, id, hid] = b.dataset.cmp.split('|'), l = id && lojas().find(x => x.id === id), T = precos();
  if (!b.closest('#dlg')) LUGAR = 'cmp'; if (a === 'lojas') return lojasAbrir(); if (a === 'apagar') { if (lojaApagar(id)) { lojasAbrir(); htmlOpcoes(); render(); } return; }
  if (a === 'abrir') return cmpAbrir(); if (a === 'precos') return cmpPrecos(id); if (a === 'hist') return cmpHistAbrir(id);
  if (a === 'nova' || a === 'ficha') { $('#dlg').classList.remove('largo', 'cmpd'); CMPL = null; fichaAbrir(id, true); $('#dlg').scrollTop = 0; return; }
  if (a === 'copiar') { const O = orcs(), d = O.lojas[id] = COMPARAR.de(O, id), f = COMPARAR.vendeFerr(d, l); Object.keys(CSTI).forEach(k => { if (T.itens[k] && !d.itens[k] && (f || !/^fe\|/.test(k))) d.itens[k] = Object.assign({}, T.itens[k], { em: Date.now() }); }); orcSalvar(O); cmpPrecos(id); toast('Preços copiados. Confira se são desta loja.'); return; }
  if (a === 'vale') { const O = orcs(), d = O.lojas[CMPL] = COMPARAR.de(O, CMPL), mv = movCot(d), x = naLoja(lojas().find(y => y.id === CMPL)); if (x.R) { d.cot[mv] = Object.assign({}, d.cot[mv], { foto: COMPARAR.foto(x.R), em: Date.now() }); orcSalvar(O); cmpTopo(); } return; }
  if (a === 'hnova' || a === 'hdel') { const O = orcs(), d = O.lojas[id] = COMPARAR.de(O, id), em = Date.now(); if (a === 'hnova') { const n = (prompt('Qual móvel ou compra foi?') || '').trim(); if (!n) return; d.hist.push({ id: 'h' + em.toString(36), nome: n, data: em, em }); } else { const h = d.hist.find(y => y.id === hid); if (!h || !confirm('Apagar esta anotação?')) return; h.x = true; h.em = em; } orcSalvar(O); cmpHistAbrir(id); return; }
  if (a === 'soltar') {
    const x = Object.assign({}, extras(p, T)), O = orcs(), k = x.loja; if (p.par && p.par.papel === 'espelho') { toast('Este é o espelho: mude no móvel original.'); return; } x.loja = null; T.proj[p.id] = x; precosSalvar(T);
    if (O.lojas[k]) { O.lojas[k] = COMPARAR.de(O, k); O.lojas[k].hist.forEach(h => { if (h.movel === p.id && !h.x && typeof h.valor !== 'number' && !h.entrega && !h.corte) { h.x = true; h.em = Date.now(); } }); orcSalvar(O); } render(); if ($('#dlg').open) cmpAbrir(); toast('O custo voltou para a tabela geral. As medidas do móvel não mudaram.', 4000); return;
  }
  if (a !== 'fechar' || !l) return;
  const usa = p.lojas && p.lojas.chapas && p.lojas.chapas.id === id; if (p.par && p.par.papel === 'espelho') { toast('Este é o espelho: feche a loja no móvel original.'); return; } if (LOCK() && !usa) { toast('Este móvel já foi aprovado. Crie uma nova versão para mudar a loja.'); return; }
  const O = orcs(), x = avaliarLoja(l, O), av = cmpFrase(x); if (av && !confirm(`${av}\n\nFechar com a loja ${l.nome} mesmo assim?`)) return;
  const ex = Object.assign({}, extras(p, T), { loja: id }); T.proj[p.id] = ex; precosSalvar(T); COMPARAR.fechar(O, id, p.id, { nome: p.nome || 'Móvel', prev: x.total && !x.falta.length ? x.total : undefined, prazo: x.cond.prazo }); orcSalvar(O);
  const med = !!p.medidas, outra = p.lojas && p.lojas.chapas && !usa; if (!LOCK()) usarLoja(l); else render(); cmpAbrir();
  toast(`Fechado com ${l.nome}: as medidas e os preços dela estão neste móvel.${med && outra ? ' Meça a chapa de novo nesta loja antes de cortar.' : ''}${ex.outros ? ' Confira se o frete não está também em "Outros custos".' : ''}`, 6000);
});
// ---------- Vou à loja e Ficha da loja (Klaus 22/12) ----------
// A folha impressa e esta tela têm as mesmas perguntas e os mesmos números (ficha.js). A resposta fica na loja; o móvel só muda quando a pessoa salva a ficha ou escolhe a loja.
const FICK = 'csm_ficha_rasc_v1'; let FIC = null;
function htmlIrLoja() {
  const el = $('#docIr'); if (!el) return; const L = lojas().filter(l => l.ficha), lc = p.lojas && p.lojas.chapas, sv = lc && L.find(l => l.id === lc.id), pad = L.find(l => l.padrao) || L[0], velha = sv && (sv.atualizado !== lc.atualizado || lojaMudou('chapas') || sv.ferr && lojaMudou('ferragens')), alvo = velha ? sv : !lc && pad;
  el.innerHTML = `<h3>🛒 Vou à loja</h3><p>Imprima e marque no papel, ou responda direto no celular, na loja. São as mesmas perguntas. ${manualBt('comparar', 'Como comparar lojas')}</p><p class="hint">As lojas valem para todos os móveis. Todas ficam no botão <b>🏪 Lojas</b>, no alto da tela.</p>
    <div class="irb"><button class="pri" data-ir="baixar">1. Baixar tudo para imprimir</button><button class="pri" data-ir="ficha"${sv ? ` data-l="${esc(sv.id)}"` : ''}>2. Preencher a ficha da loja</button><button class="pri" data-cmp="abrir">3. Comparar lojas e preços</button></div>
    <p class="hint">Vêm ${R.alertas.length ? 'só a folha de marcar, porque há avisos em vermelho para corrigir antes dos pedidos' : '3 PDFs: a folha de marcar, o pedido para a loja e o pedido completo'}.${!R.alertas.length && juntoDe(p) ? ' Os dois pedidos são só deste móvel: para a compra de todos juntos, leve também o Plano de corte junto.' : ''} <button class="lnk" data-ir="enviar">Enviar para o computador ou WhatsApp</button> <button class="lnk" data-ir="branco">Só a folha em branco</button></p>
    ${alvo ? `<div class="al aviso">${velha ? `Este móvel não está igual à ficha da loja <b>${esc(alvo.nome)}</b>.` : `Você já tem a ficha da loja <b>${esc(alvo.nome)}</b>, mas este móvel ainda não usa.`} <button class="pri" data-ir="usar" data-l="${esc(alvo.id)}">Ajustar este móvel</button></div>` : sv ? `<p class="hint">✔ Este móvel está ajustado à loja <b>${esc(sv.nome)}</b>.</p>` : ''}`;
}
const usarLoja = l => mudar(() => { lojaAplicar('chapas', l); if (l.ferr) lojaAplicar('ferragens', l); });
const LOCK = () => TRAVA.includes(p.status) || p.par && p.par.papel === 'espelho';
function fichaAbrir(id, cmp) {   // cmp = veio da comparação: só salva a loja, sem mexer no móvel aberto
  const l = id && lojas().find(x => x.id === id); let r = null; if (!l) try { r = JSON.parse(localStorage.getItem(FICK)); } catch (e) { }
  FIC = l ? { id: l.id, nome: l.nome, contato: l.contato || '', v: JSON.parse(JSON.stringify(l.ficha || {})), t: {}, ferr: l.vende === undefined ? !!l.ferr : l.vende, padrao: !!l.padrao } : r && r.v ? r : { nome: '', contato: '', v: {}, t: {}, ferr: true, padrao: !lojas().some(x => x.padrao) };
  FIC.cmp = !!cmp;
  fichaTela();
}
function fichaTela() {
  const tipo = FIC.v.corrTipo || (MOVEL.corrDe(p.opt).tipo === 'oculta' ? 'oculta' : 'tele'), txt = v => typeof v === 'string' ? v.replace('x', ' x ') : nf(v);
  const item = x => {
    if (x.so && x.so !== tipo) return ''; const v = FIC.v[x.k], on = o => x.multi ? (v || []).includes(o) : v === o, fora = x.ops && !x.multi && v !== undefined && !x.ops.some(o => o[0] === v), t = FIC.t[x.k] !== undefined ? FIC.t[x.k] : fora ? txt(v) : '';
    return `<div class="fici ${v !== undefined && !(x.multi && !v.length) ? 'bom' : ''}" data-fici="${x.k}"><b>${x.n}. ${esc(x.t)}</b>${x.multi ? ' <small>(marque todas)</small>' : ''}
      ${x.txt ? `<input data-fict="${x.k}" placeholder="Ex.: FGV, Hafele, Blum Tandem" value="${esc(v || '')}">` : `<div class="seg">${x.ops.map((o, i) => `<button class="${on(o[0]) ? 'on' : ''}" data-fico="${x.k}|${i}">${esc(o[1])}</button>`).join('')}</div>`}
      ${x.outra || x.outraTxt ? `<input class="ficx" data-fict="${x.k}" ${x.outra ? 'inputmode="decimal"' : ''} placeholder="${x.outra ? 'Outra, em ' + x.outra[0] : 'Outra, ex.: 2800 x 2100'}" value="${esc(t)}">` : ''}<p class="mede"></p><small>Hoje: ${esc(x.usa(p, R))}. ${esc(x.muda)}</small></div>`; };
  const g = k => FICHA.ITENS.filter(x => x.g === k).map(item).join('');
  dialogo(`<h3 style="margin-top:0">🛒 Ficha da loja</h3><p class="hint">Use a folha que você marcou: os números são os mesmos. O que você não souber, deixe sem marcar, e o app continua como está. O rascunho fica guardado neste aparelho.</p>
    <div class="row2"><div><label>Nome da loja</label><input data-ficn="nome" placeholder="Ex.: Madeireira Centro" value="${esc(FIC.nome)}"></div><div><label>WhatsApp da loja</label><input data-ficn="contato" inputmode="tel" value="${esc(FIC.contato)}"></div></div>
    <h4 class="medh">A. Chapas, corte e fita</h4>${g('corte')}
    <h4 class="medh">B. Ferragens que mudam as medidas</h4><label class="chk"><input type="checkbox" data-ficc="ferr" ${FIC.ferr ? 'checked' : ''}> As ferragens também são desta loja</label>${FIC.ferr ? g('ferr') : '<p class="hint">As ferragens ficam como estão no projeto. Se forem de outra loja, faça outra ficha para ela.</p>'}
    <label class="chk"><input type="checkbox" data-ficc="padrao" ${FIC.padrao ? 'checked' : ''}> Usar esta loja em todo móvel novo</label>
    <h4 class="medh">C. Preços e condições</h4><p class="hint">Preço, frete, prazo, pagamento e validade ficam guardados nesta loja, para comparar com as outras. Salve e digite na próxima tela.</p>
    <div id="ficPrev"></div><div class="acts" style="margin-top:10px">${FIC.cmp ? '' : `<button class="pri" data-ficok="1">${LOCK() ? 'Salvar a loja' : 'Salvar e ajustar este móvel'}</button>`}<button ${FIC.cmp ? 'class="pri" ' : ''}data-ficok="precos">${FIC.cmp ? 'Salvar a loja e ir para os preços' : 'Salvar e ir para os preços'}</button></div>`);
  fichaPrever();
}
const fichaResp = () => { const v = {}; FICHA.ITENS.forEach(x => { const y = FIC.v[x.k]; if (y !== undefined && y !== '' && !(Array.isArray(y) && !y.length) && (x.g === 'corte' || FIC.ferr)) v[x.k] = y; }); return v; };
const fichaErros = () => FICHA.ITENS.filter(x => !x.txt && FIC.t[x.k] && FICHA.ler(x, FIC.t[x.k]) === null && (x.g === 'corte' || FIC.ferr));
function fichaPrever() {
  if (!FIC || !$('#ficPrev')) return; if (!FIC.id) try { localStorage.setItem(FICK, JSON.stringify(FIC)); } catch (e) { }
  const er = fichaErros(); document.querySelectorAll('.fici').forEach(d => { const x = er.find(y => y.k === d.dataset.fici); d.classList.toggle('ruim', !!x); d.querySelector('.mede').textContent = x ? (x.outra ? `Digite um número de ${nf(x.outra[1])} a ${nf(x.outra[2])}, em ${x.outra[0]}.` : 'Escreva assim: 2750 x 1850, em milímetros.') : ''; });
  const v = fichaResp(), n = Object.keys(v).length; let h = '';
  if (n && !LOCK()) { const q = JSON.parse(JSON.stringify(p)); if (q.modulos) { const m = q.modulos[q.mi || 0]; if (m) m.opt = JSON.parse(JSON.stringify(q.opt)); }
    delete q.corte; FICHA.aplicar(q, v); const r = calcTudo(q), dif = MOVEL.diferencas(R, r), av = r.avisos.filter(a => !R.avisos.includes(a));
    h = `<div class="al ${r.alertas.length ? 'erro' : 'ok'}"><b>${dif.length ? `${dif.length} ${dif.length > 1 ? 'itens mudam' : 'item muda'} neste móvel com esta loja.` : 'Nenhuma peça muda neste móvel.'}</b>${r.alertas.length ? ' Um ponto vai precisar de correção: ' + esc(r.alertas[0].txt) + ' Salve e toque em "Corrigir para mim".' : ''}${dif.length ? `<details><summary>Ver o que muda</summary><ul class="segl">${dif.map(d => `<li>${esc(d)}</li>`).join('')}</ul></details>` : ''}</div>${av.map(a => `<div class="al aviso">${esc(a)}</div>`).join('')}`; }
  else if (LOCK()) h = `<div class="al aviso">${p.par && p.par.papel === 'espelho' ? 'Este é o espelho: a loja fica salva, e você escolhe ela no móvel original.' : 'Este móvel já foi aprovado e não muda sozinho. A loja fica salva: crie uma nova versão do móvel e escolha a loja.'}</div>`;
  if (FIC.cmp) h = '<p class="hint">Salvar aqui guarda só a loja. O móvel aberto não muda.</p>';
  $('#ficPrev').innerHTML = h;
}
function fichaSalvar(precos) {
  const er = fichaErros(), nome = FIC.nome.trim(), v = fichaResp(); fichaPrever();
  if (er.length) { document.querySelector(`[data-fici="${er[0].k}"]`).scrollIntoView({ block: 'center' }); return; }
  if (!nome) { const i = document.querySelector('[data-ficn="nome"]'); i.scrollIntoView({ block: 'center' }); i.focus(); toast('Escreva o nome da loja.'); return; }
  if (!Object.keys(v).length && !FIC.cmp) { toast('Marque pelo menos uma resposta.'); return; }
  const q = FICHA.aplicar(JSON.parse(JSON.stringify(p)), v), l = Object.assign(lojaFoto(nome, FIC.id, q), { ficha: v, contato: FIC.contato.trim(), vende: !!FIC.ferr, ferr: FIC.ferr && FICHA.ITENS.some(x => x.g === 'ferr' && v[x.k] !== undefined), padrao: FIC.padrao }), lock = LOCK(), cmp = FIC.cmp;
  lojasSalvar(lojas().filter(x => x.id !== l.id).map(x => l.padrao ? Object.assign(x, { padrao: false }) : x).concat([l]));
  try { localStorage.removeItem(FICK); } catch (e) { } FIC = null; if (cmp) { toast(`Loja ${nome} salva.`); return cmpPrecos(l.id); } $('#dlg').close(); if (precos) { if (!lock) usarLoja(l); else render(); LUGAR = 'cmp'; toast(`Loja ${nome} salva.`); setTimeout(() => cmpPrecos(l.id), 60); return; } if (lock) { render(); toast(`Loja ${nome} salva. Este móvel não mudou.`); return; }
  usarLoja(l); toast(`Loja ${nome} salva e este móvel ajustado. Veja em "O que mudou".`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ir]'); if (b) { const d = b.dataset.ir, ts = ['ficha'].concat(R.alertas.length ? [] : ['loja', 'pedido']);
    if (d === 'ficha') return fichaAbrir(b.dataset.l);
    if (d === 'baixar') return baixar(ts); if (d === 'enviar') return void enviar(ts);
    if (d === 'branco') return void seguro(() => PDFS.ficha(null).save('folha-para-levar-a-loja.pdf'));
    const l = lojas().find(x => x.id === b.dataset.l); if (!l) return; if (LOCK()) { toast(p.par && p.par.papel === 'espelho' ? 'Este é o espelho: escolha a loja no móvel original.' : 'Este móvel já foi aprovado. Crie uma nova versão para mudar a loja.'); return; }
    usarLoja(l); toast(`Móvel ajustado à loja ${l.nome}. Veja em "O que mudou".`); return; }
  if (!FIC) return;
  const o = e.target.closest('[data-fico]'); if (o) { const [k, i] = o.dataset.fico.split('|'), x = FICHA.it(k), val = x.ops[+i][0]; delete FIC.t[k];
    if (x.multi) { const a = FIC.v[k] || []; FIC.v[k] = (a.includes(val) ? a.filter(y => y !== val) : a.concat(val)).sort((m, n) => m - n); if (!FIC.v[k].length) delete FIC.v[k]; } else if (FIC.v[k] === val) delete FIC.v[k]; else FIC.v[k] = val;
    const s = $('#dlg').scrollTop; fichaTela(); $('#dlg').scrollTop = s; return; }
  { const s = e.target.closest('[data-ficok]'); if (s) fichaSalvar(s.dataset.ficok === 'precos'); }
});
let ficEsp = 0;
$('#dlg').addEventListener('input', e => { if (!FIC) return; const d = e.target.dataset || {};
  if (d.ficn) FIC[d.ficn] = e.target.value;
  else if (d.ficc) { FIC[d.ficc] = e.target.checked; const s = $('#dlg').scrollTop; fichaTela(); $('#dlg').scrollTop = s; return; }
  else if (d.fict) { const x = FICHA.it(d.fict), s = e.target.value.trim(); if (x.txt) { if (s) FIC.v[x.k] = s; else delete FIC.v[x.k]; } else { FIC.t[x.k] = s; const n = s ? FICHA.ler(x, s) : null; if (n === null) delete FIC.v[x.k]; else FIC.v[x.k] = n; const c = e.target.closest('.fici'); c.querySelectorAll('.seg button').forEach((b, i) => b.classList.toggle('on', x.ops[i][0] === n)); c.classList.toggle('bom', n !== null); } }
  else return; clearTimeout(ficEsp); ficEsp = setTimeout(fichaPrever, 350); });
$('#dlg').addEventListener('close', () => { FIC = null; });
function formContrato() {
  const k = p.contrato || {}, f = (id, l, ph, t) => `<div><label>${l}</label><input data-ctf="${id}" ${t ? 'inputmode="' + t + '"' : ''} placeholder="${ph || ''}" value="${esc(k[id] || '')}"></div>`;
  dialogo(`<h3 style="margin-top:0">Contrato e recibo</h3><p class="hint">Preencha o que já souber. O que ficar vazio sai com uma linha para escrever à mão. Nome, WhatsApp e cidade vêm de "Profissional e cliente". Os valores são seus. Se você preencheu os preços na aba Custo, use o botão "Usar este preço no contrato" que está lá.</p>
    <div class="row2">${f('valor', 'Valor total (R$)', '0,00', 'decimal')}${f('entrada', 'Entrada (R$)', '0,00', 'decimal')}${f('resto', 'Restante (R$)', '0,00', 'decimal')}${f('prazo', 'Prazo (dias úteis)', '30', 'numeric')}</div>
    ${f('pagamento', 'Forma de pagamento', 'Pix, cartão, dinheiro...')}
    <div class="row2">${f('docProf', 'CPF ou CNPJ do profissional', '')}${f('docCli', 'CPF ou CNPJ do cliente', '')}</div>
    ${f('endereco', 'Endereço de entrega', 'Rua, número, bairro')}
    <div class="row2">${f('garantia', 'Garantia (dias)', '90', 'numeric')}<div><label>Instalação</label><select data-ctf="instala"><option value="">Só entrega</option><option value="1" ${k.instala ? 'selected' : ''}>Com instalação</option></select></div></div>
    ${f('obs', 'Observações (opcional)', '')}
    <div class="acts"><button class="pri" data-ctgo="env">Enviar PDF</button><button data-ctgo="bx">Baixar PDF</button></div>`);
}
document.addEventListener('input', e => { const i = e.target.closest('[data-ctf]'); if (!i) return; p.contrato = p.contrato || {}; let v = i.value; if (i.dataset.ctf === 'instala') v = !!v; if (i.dataset.ctf === 'garantia') v = Math.max(90, parseInt(v) || 90); p.contrato[i.dataset.ctf] = v; if (['valor', 'entrada'].includes(i.dataset.ctf)) { const num = x => parseFloat(String(x || '').replace(/\./g, '').replace(',', '.')); const t = num(p.contrato.valor), en = num(p.contrato.entrada); if (t > 0 && en >= 0 && en <= t) { p.contrato.resto = (t - en).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); const r2 = document.querySelector('[data-ctf=resto]'); if (r2) r2.value = p.contrato.resto; } } salvar(); });
document.addEventListener('change', e => { const i = e.target.closest('select[data-ctf]'); if (i) { p.contrato = p.contrato || {}; p.contrato.instala = !!i.value; salvar(); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-ctgo]'); if (!b) return; $('#dlg').close(); if (b.dataset.ctgo === 'env') enviar(['contrato']); else baixar(['contrato']); });
$('#bIrDocs').onclick = () => $('#docs').scrollIntoView({ behavior: 'smooth' });
function seguro(fn) { try { fn(); } catch (e) { console.error(e); dialogo('<h3>Não foi possível gerar o PDF</h3><p>Tente de novo. Se continuar, avise quem te passou o app e informe este erro:</p><pre style="white-space:pre-wrap">' + esc(e.message) + '</pre>'); } }
$('#bIA').onclick = async () => {
  const t = TEXTOS.textoIA(R);   // o móvel inteiro, não só o módulo aberto (24/12)
  try { await navigator.clipboard.writeText(t); toast('Texto copiado. Agora abra o ChatGPT, anexe a imagem e cole.'); }
  catch (e) { dialogo('<h3>Texto para a IA</h3><p class="hint">Selecione e copie:</p><textarea style="width:100%;height:260px;font:14px Inter">' + esc(t) + '</textarea>'); }
};
$('#bRef').onclick = () => {
  const fr = DESENHO.referencia(R);
  const s = DESENHO.svg(fr), img = new Image(), url = URL.createObjectURL(new Blob([s.replace('<svg ', '<svg width="1200" height="' + Math.round(1200 * (fr.h - fr.y0) / (fr.w - fr.x0)) + '" ')], { type: 'image/svg+xml' }));
  img.onload = () => { const c = document.createElement('canvas'); c.width = img.width + 160; c.height = img.height + 160; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 80, 80); c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `referencia-ia-${arq(p.nome)}.png`; a.click(); }); URL.revokeObjectURL(url); };
  img.src = url;
};
function dialogo(html) { $('#dlgBody').innerHTML = html; if (!$('#dlg').open) $('#dlg').showModal(); }
$('#dlgFechar').onclick = () => $('#dlg').close();
function htmlClientes(t) {   // clientes com 2 ou mais móveis: juntar as sobras das chapas
  const g = {}; t.forEach(x => { const k = normCli(nomeCli(x)); if (k) (g[k] = g[k] || []).push(x); });
  const cs = Object.values(g).filter(l => l.length > 1); if (!cs.length) return '';
  return '<h4 class="cat">♻ Plano de corte junto, por cliente</h4><p class="hint">Os móveis do mesmo cliente entram num plano de corte só: a sobra de um vira peça do outro.</p><div class="acts">' + cs.map(l => `<button data-junta="${esc(nomeCli(l[0]))}">${esc(nomeCli(l[0]))}: ${l.length} móveis</button>`).join('') + '</div>';
}
$('#bProjetos').onclick = () => {
  const t = Object.values(todos()).sort((a, b) => (b.atualizado || 0) - (a.atualizado || 0));
  dialogo('<h3 style="margin-top:0">Meus projetos</h3><p class="hint">Ficam salvos neste navegador, neste aparelho. Para levar a outro aparelho ou mandar a alguém, use o link ou o arquivo.</p>' + htmlSinc() + htmlClientes(t) + '<h4 class="cat">Um projeto</h4><div class="acts"><button data-act="link">Copiar link do projeto aberto</button><button data-act="exp">Salvar arquivo do projeto aberto</button><button data-act="imp">Abrir arquivo de projeto</button></div>' + (t.length ? t.map(x => `<div class="proj"><span><b>${esc(x.nome)}</b><br><small>v${x.versao} · ${esc(x.status)}${nomeCli(x) ? ' · cliente: ' + esc(nomeCli(x)) : ''}</small></span><button data-abrir="${x.id}">Abrir</button><button data-arq="${x.id}">Arquivo</button><button data-dup="${x.id}">Copiar</button><button data-espx="${x.id}" title="Cópia com as colunas e a porta do outro lado">Espelhar</button><button data-del="${x.id}">Apagar</button></div>`).join('') : '<p>Nenhum projeto salvo ainda.</p>'));
};
$('#dlgBody').addEventListener('click', e => {
  const mb = e.target.closest('[data-mod]'); if (mb && mb.dataset.mod === 'livre') { montarZero(); return; }
  if (mb) { $('#dlg').close(); iniciar(MODELOS.criar(mb.dataset.mod), true); toast('Modelo aberto. Agora ajuste as medidas.'); return; }
  const d = e.target.dataset, t = todos();
  if (d.act === 'link') return copiarLink();
  if (d.act === 'cpEnv') return enviarCopia();
  if (d.act === 'cpRec') return pedirCopia();
  if (d.act === 'cpDepois') { const sx = sinc(); sx.adiar = Date.now() + 864e5; sincSalvar(sx); $('#dlg').close(); toast('Combinado. Lembro de novo amanhã.'); return; }
  if (d.act === 'exp') return exportar();
  if (d.act === 'imp') return importar();
  if (d.abrir) { p = t[d.abrir]; pilha = []; anterior = null; mudou = []; $('#dlg').close(); preencher(); atualizar(false); }
  if (d.arq) { exportar(t[d.arq]); toast('Arquivo salvo em Downloads: ' + t[d.arq].nome); return; }
  if (d.espx) return espelharProjeto(t[d.espx]);
  if (d.dup) { const x = JSON.parse(JSON.stringify(t[d.dup])); delete x.par; x.id = novoId(); x.copiaDe = x.copiaDe || d.dup; x.nome += ' (cópia)'; x.status = 'rascunho'; x.versao = 1; x.historico = []; MOVEL.limparMedidas(x); p = x; pilha = []; anterior = null; mudou = []; $('#dlg').close(); preencher(); atualizar(false); }
  if (d.del) { if (e.target.textContent !== 'Confirmar') { e.target.textContent = 'Confirmar'; return; } delete t[d.del]; try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (er) { } { const sx = sinc(); sx.apagados = sx.apagados || {}; sx.apagados[d.del] = Date.now(); sincSalvar(sx); } $('#bProjetos').click(); }
});
function profSalvo() { try { return JSON.parse(localStorage.getItem('csm_prof_v1')) || null; } catch (e) { return null; } }
// novo = móvel começado agora: já nasce ajustado à loja de sempre. Projeto recebido ou aberto nunca muda sozinho
function iniciar(x, novo) { x.id = novoId(); x.historico = []; const pr = profSalvo(); if (pr) x.prof = pr; p = x; const lp = novo && lojas().find(l => l.padrao); if (lp) { lojaAplicar('chapas', lp); if (lp.ferr) lojaAplicar('ferragens', lp); } pilha = []; anterior = null; mudou = []; preencher(); atualizar(false); window.scrollTo(0, 0); }
// foto realista de cada modelo pronto (Klaus 22/12), feita com as peças do 3D (ferramentas/fotos). Sem foto ou sem internet, aparece o desenho que está por baixo
const fotoModelo = m => m.id === 'livre' ? '' : `<img src="fotos/${m.id}.jpg?f=4" alt="Foto de exemplo: ${esc(m.nome)}" loading="lazy" decoding="async" onerror="this.remove()">`;
function miniatura(x) { const rr = x.modulos ? MOVEL.calcProjeto(x) : MOVEL.calcular(x), v = DESENHO.vistas(rr); if (rr.mods) return DESENHO.svg(Object.assign({}, v, { items: v.items.filter(i => i.k !== 'd' && i.k !== 't') })); return DESENHO.svg({ w: x.L + 60, h: v.h, x0: -60, y0: -20, items: v.items.filter(i => i.k !== 'd' && i.k !== 't' && (i.x === undefined || i.x < x.L + 30) && (i.x1 === undefined || i.x1 < x.L + 30)) }); }
// ---------- Duplicar espelhado e Juntar sobras do cliente (Klaus 19/12) ----------
// Espelhado: o mesmo móvel do outro lado do quarto (colunas e porta trocam de lado). Juntar sobras: os móveis do mesmo
// cliente entram num plano de corte só, e a sobra da chapa de um vira peça do outro.
const normCli = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
const nomeCli = x => ((x && x.cli && x.cli.nome) || '').trim();
function doCliente(nome) { const k = normCli(nome); if (!k) return []; return Object.values(todos()).filter(x => normCli(nomeCli(x)) === k).sort((a, b) => String(a.id).localeCompare(String(b.id))); }
function nomeEspelhado(n) {
  const troca = { esquerdo: 'direito', direito: 'esquerdo', esquerda: 'direita', direita: 'esquerda', Esquerdo: 'Direito', Direito: 'Esquerdo', Esquerda: 'Direita', Direita: 'Esquerda', ESQ: 'DIR', DIR: 'ESQ', esq: 'dir', dir: 'esq' };
  const m = /\b(esquerd[oa]|direit[oa]|Esquerd[oa]|Direit[oa]|ESQ|DIR|esq|dir)\b/;
  return m.test(n) ? n.replace(m, w => troca[w]) : n + ' (espelhado)';
}
// par espelhado (Klaus 19/12): o original e o espelhado ficam ligados. O espelhado se refaz sozinho a cada mudança no
// original e fica travado; o botão não cria uma 3ª cópia, ele leva ao outro móvel do par.
function parDe(x, t) { t = t || todos(); const o = x && x.par && t[x.par.id]; return o && o.par && o.par.id === x.id ? o : null; }
function refazEspelho(orig, ant) {
  const e = MOVEL.espelhar(orig); e.id = ant.id; e.nome = nomeEspelhado(orig.nome || 'Móvel'); e.par = { id: orig.id, papel: 'espelho' }; e.historico = ant.historico || [];
  const sem = x => JSON.stringify(Object.assign({}, x, { atualizado: 0 })); e.atualizado = sem(e) === sem(ant) ? ant.atualizado : Date.now(); return e;
}
function abrirProjeto(x) { if (!x) return; p = x; pilha = []; anterior = null; mudou = []; if ($('#dlg').open) $('#dlg').close(); preencher(); atualizar(false); }
function espelharProjeto(x) {
  salvar(); const t = todos(); x = t[x.id] || x;
  const par = parDe(x, t);
  if (par) { abrirProjeto(par); toast('Este móvel já tem o par espelhado. Agora você está vendo: ' + par.nome + '.'); return; }
  const e = MOVEL.espelhar(x); e.id = novoId(); e.nome = nomeEspelhado(x.nome || 'Móvel'); e.historico = []; e.par = { id: x.id, papel: 'espelho' };
  x.par = { id: e.id, papel: 'original' }; t[x.id] = x; t[e.id] = e; try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (er) { }
  if (p.id === x.id) p.par = x.par;
  abrirProjeto(e); salvar(); window.scrollTo(0, 0);
  toast('Pronto: "' + e.nome + '" criado. Ele acompanha o original sozinho: para mudar, altere o original.');
}
const nomeLado = x => /esquerd/i.test(x.nome || '') ? 'Móvel da esquerda' : /direit/i.test(x.nome || '') ? 'Móvel da direita' : x.par && x.par.papel === 'espelho' ? 'Espelhado' : 'Original';
function chipsPar() {
  const o = parDe(p); if (!o || CLIENTE) return '';
  const ls = [p, o].sort((a, b) => (/direit/i.test(a.nome) - /direit/i.test(b.nome)) || (a.par.papel === 'espelho') - (b.par.papel === 'espelho'));
  return '<span class="vsep"></span>' + ls.map(x => `<button class="chip ${x.id === p.id ? 'on' : ''}" data-par="${x.id}" title="${esc(x.nome)}">${nomeLado(x)}</button>`).join('');
}
let JPIN = null;   // janela do desenho: fica no móvel escolhido (um monitor com cada móvel do par)
function espelhoTrava() {
  const esp = !!(!CLIENTE && !JANELA && p.par && p.par.papel === 'espelho' && parDe(p));
  document.body.classList.toggle('espelho', esp);
  let b = $('#espBanner'); if (!esp) { if (b) b.remove(); return; }
  const o = parDe(p);
  if (!b) { b = document.createElement('div'); b.id = 'espBanner'; b.className = 'espb'; $('#form').prepend(b); }
  b.innerHTML = `<b>⇆ Este é o espelho de "${esc(o.nome)}".</b> Ele muda sozinho junto com o original. Para alterar, mude o original. <button class="pri" data-par="${o.id}">Ir para o original</button>`;
  if (!$('#espCapa')) { const c = document.createElement('div'); c.id = 'espCapa'; c.title = 'Altere o móvel original'; $('#form').append(c); }
}
function avisoEspelho() {
  const o = parDe(p); if (!o) return;
  let a = $('#espAviso'); if (!a) { a = document.createElement('div'); a.id = 'espAviso'; document.body.append(a); }
  a.innerHTML = `<div class="espbox"><div style="font-size:54px">⇆</div><h2>Este móvel é o espelho</h2><p>Ele foi feito a partir de <b>${esc(o.nome)}</b> e muda sozinho a cada alteração no original. Assim os dois nunca ficam diferentes na hora de cortar.</p><p><b>Termine e altere só o original.</b> O espelhado acompanha.</p><div class="acts" style="justify-content:center"><button class="pri" data-par="${o.id}">Ir para o original</button><button data-espfecha="1">Só olhar este</button></div><p class="hint" style="margin-top:18px">Precisa que os dois sejam diferentes? <button class="lnk" data-espsep="1">Separar os dois móveis</button> (cada um passa a ser alterado sozinho).</p></div>`;
  a.style.display = 'flex';
}
document.addEventListener('click', e => {
  const pb = e.target.closest('[data-par]');
  if (pb) { const a = $('#espAviso'); if (a) a.style.display = 'none'; const x = todos()[pb.dataset.par]; if (!x) return;
    if (JANELA) { JPIN = x.id; janelaRecarregar(); return; }
    if (x.id === p.id) return; salvar(); abrirProjeto(x); window.scrollTo(0, 0); return; }
  if (e.target.closest('#espCapa')) { avisoEspelho(); return; }
  if (e.target.closest('[data-espfecha]')) { $('#espAviso').style.display = 'none'; return; }
  const sp = e.target.closest('[data-espsep]');
  if (sp) { if (sp.textContent !== 'Confirmar: separar') { sp.textContent = 'Confirmar: separar'; return; }
    const t = todos(), o = parDe(p, t); if (o) { delete o.par; t[o.id] = o; } delete p.par; t[p.id] = p; try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (er) { }
    $('#espAviso').style.display = 'none'; atualizar(false); toast('Pronto: os dois móveis agora são independentes.'); }
});
function cliBox() {
  const el = $('#cliJunto'); if (!el || CLIENTE || JANELA) return;
  const cn = nomeCli(p), outros = cn ? doCliente(cn).filter(x => x.id !== p.id) : [];
  const par = parDe(p);
  el.innerHTML = (par ? `<button id="bEspelhar" title="${esc(par.nome)}">⇆ Ver o ${p.par.papel === 'espelho' ? 'original' : 'espelhado'}</button>` : `<button id="bEspelhar" title="Cria uma cópia deste móvel com as colunas e a porta do outro lado">⇆ Duplicar espelhado</button>`) +
    (outros.length ? (() => { const fora = juntaFora(cn), tot = outros.length + 1, nJ = tot - fora.filter(id => id === p.id || outros.some(x => x.id === id)).length, aqui = !fora.includes(p.id);
      return `<button class="pri" data-junta="${esc(cn)}">♻ Plano de corte junto: ${nJ === tot ? tot : nJ + ' de ' + tot} móveis de ${esc(cn.split(' ')[0])}</button><button data-jeste="1" class="${aqui ? '' : 'jsepb'}" title="Escolha se este móvel entra no plano de corte junto">${aqui ? '✓ Este móvel está junto' : '✕ Este móvel está separado'}</button>`; })()
      : `<span class="hint">${cn ? `Os outros móveis de ${esc(cn.split(' ')[0])} aparecem aqui quando tiverem o mesmo nome de cliente. Aí dá para juntar as sobras das chapas.` : 'Preencha o nome do cliente (acima) em todos os móveis dele para juntar as sobras das chapas.'}</span>`);
}
let JSEL = null, JC = null;
const linhasTotal = C => PDFS.linhasTotal(C);
// quais móveis do cliente entram no plano junto (Klaus 22/12): fica guardado; móvel novo entra junto. O cliente pode pedir para separar.
const JKEY = 'csm_junta_v1';
function juntaFora(cli) { try { return (JSON.parse(localStorage.getItem(JKEY)) || {})[normCli(cli)] || []; } catch (e) { return []; } }
function juntaSalvar(cli, fora) { try { const j = JSON.parse(localStorage.getItem(JKEY)) || {}; j[normCli(cli)] = fora; localStorage.setItem(JKEY, JSON.stringify(j)); } catch (e) { } }
function juntaGuardar() { if (!JSEL) return; juntaSalvar(JSEL.nome, doCliente(JSEL.nome).map(x => x.id).filter(id => !JSEL.ids.includes(id))); cliBox(); }
const coresTxt = x => { try { return MOVEL.coresDe(x.opt).lista.map(c => c.txt); } catch (e) { return []; } };
function juntarSobras(nome) {
  salvar();
  const ls = doCliente(nome);
  if (ls.length < 2) { dialogo(`<h3 style="margin-top:0">Juntar sobras</h3><p>Só achei ${ls.length} móvel com o cliente <b>${esc(nome)}</b>. Abra os outros móveis dele e preencha o mesmo nome de cliente em "Profissional e cliente".</p>`); return; }
  if (!JSEL || JSEL.cli !== normCli(nome)) { const fora = juntaFora(nome); JSEL = { cli: normCli(nome), nome, ids: ls.map(x => x.id).filter(id => !fora.includes(id)) }; }
  const sel = ls.filter(x => JSEL.ids.includes(x.id));
  let h = `<h3 style="margin-top:0">♻ Plano de corte junto: ${esc(nome)}</h3><p style="margin:0 0 4px">${manualBt('plano', 'Como usar, passo a passo')} ${ajudaBt('quantidade')}</p><p class="hint">Marque os móveis que entram no plano de corte junto. Desmarcado, o móvel fica separado, com o plano de corte dele. A escolha fica guardada: se o cliente pedir para tirar um móvel, é só desmarcar. Nada muda dentro dos móveis.</p><div class="acts" style="margin:4px 0"><button data-jtodos="1">Juntar todos</button><button data-jtodos="0">Separar todos</button></div><div class="jlista">`;
  h += ls.map(x => { const k = sel.indexOf(x); return `<label class="jchk"><input type="checkbox" data-jsel="${x.id}" ${k >= 0 ? 'checked' : ''}> ${k >= 0 ? `<span class="jl">${String.fromCharCode(65 + k)}</span>` : ''}<span><b>${esc(x.nome)}</b> <small>${MOVEL.ehMulti(x) ? x.modulos.length + ' módulos' : `${nf(x.L / 10)} × ${nf(x.A / 10)} × ${nf(x.P / 10)} cm`} · v${x.versao}</small> ${k >= 0 ? '' : '<small class="jfora">separado</small>'}<br><small class="jcor">MDF: ${esc(coresTxt(x).join(' + '))}</small></span></label>`; }).join('') + '</div>';
  JC = null;
  if (sel.length < 2) h += `<div class="al aviso">${sel.length ? 'Só 1 móvel marcado' : 'Nenhum móvel marcado'}: cada móvel sai com o seu próprio plano de corte, como sempre. Para juntar, marque pelo menos 2.</div>`;
  else {
    let C; try { C = MOVEL.calcCliente(sel); } catch (er) { console.error(er); dialogo(h + '<div class="al erro">Não consegui juntar estes móveis: ' + esc(er.message) + '</div>'); return; }
    JC = { C, nome, sel };
    { const usa = {}; C.projs.forEach(x => coresTxt(x.p).forEach(c => (usa[c] = usa[c] || []).push(x.letra)));
      h += `<div class="jcores">${Object.keys(usa).map(c => usa[c].length > 1 ? `<div><b>MDF ${esc(c)}</b>: os móveis ${usa[c].join(', ')} dividem as chapas</div>` : `<div><b>MDF ${esc(c)}</b>: só no móvel ${usa[c][0]}, não junta com outro</div>`).join('')}</div>`; }
    const comAl = C.projs.filter(x => x.R.alertas.length);
    const ruins = C.projs.filter(x => !x.R.alertas.length && reprova(x.R).length), pl = SEGURANCA.conferirPlano(C.pecas, C.chapas); JC.trava = !!(comAl.length || ruins.length || !pl.ok);
    if (ruins.length) h += `<div class="al erro">🔒 ${ruins.map(x => `${x.letra} (${esc(x.p.nome)})`).join(', ')}: não passou na trava de segurança. Abra o móvel para ver o que não bateu.</div>`;
    if (!pl.ok) h += `<div class="al erro">🔒 O plano de corte junto não passou na conferência: ${esc(pl.falhas.slice(0, 2).join('; '))}. Mande cortar cada móvel com o seu pedido.</div>`;
    if (comAl.length) h += `<div class="al erro">🔒 ${comAl.map(x => `${x.letra} (${esc(x.p.nome)})`).join(', ')}: tem ponto em vermelho para corrigir. Abra o móvel e corrija antes de mandar cortar.</div>`;
    const semMed = JC.trava ? [] : C.projs.filter(x => !MOVEL.medidasOk(x.p, x.R)); JC.semMed = semMed.length;
    if (semMed.length) h += `<div class="al aviso medir"><b>📏 Só para orçar: faltam as medidas reais</b><p class="segp">Falta medir em ${semMed.map(x => `${x.letra} (${esc(x.p.nome)})`).join(', ')}. Até lá, o PDF sai com a faixa "não cortar". Medindo aqui, vale para todos os móveis marcados.</p><button class="pri" data-medir="junta">Preencher medidas reais</button></div>`;
    const ks = [...new Set(Object.keys(C.sep).concat(Object.keys(C.jun)))], fch = v => v === 0.5 ? 'meia' : nf(v);
    h += `<div class="al ${C.economia > 0 ? 'ok' : 'aviso'}" style="font-size:16px">${C.economia > 0 ? `<b>Juntando, você compra ${fch(C.economia)} chapa${C.economia > 1 ? 's' : ''} a menos</b>: ${C.tJun.txt} em vez de ${C.tSep.txt}.` : C.economia < 0 ? `<b>Aqui juntar não ajuda</b>: separados dá ${C.tSep.txt} e juntos ${C.tJun.txt}. Mande cortar cada móvel com o seu pedido.` : `<b>Juntando, a quantidade de chapas é a mesma (${C.tJun.txt}).</b> Mesmo assim, as sobras ficam maiores e numa chapa só.`}</div>`;
    h += `<table><thead><tr><th>MDF</th><th>Cada móvel sozinho</th><th>Todos juntos</th></tr></thead><tbody>${ks.map(k => `<tr><td>${esc(k)}</td><td>${fch(C.sep[k] || 0)}</td><td><b>${fch(C.jun[k] || 0)}</b></td></tr>`).join('')}${linhasTotal(C).map(l => `<tr class="tt"><td><b>${esc(l[0])}</b></td><td>${l[1]}</td><td><b>${l[2]}</b></td></tr>`).join('')}</tbody></table>`;
    C.quase.forEach(([a, b]) => h += `<div class="al aviso">Tem branco com nome ou marca diferente: <b>${esc(a)}</b> e <b>${esc(b)}</b>. Eles ficam em chapas separadas. Se for a mesma chapa, escolha a mesma marca e o mesmo nome nos dois móveis.</div>`);
    if (C.chapaDiferente) h += `<div class="al aviso">Os móveis estão com tamanhos de chapa diferentes. Usei a chapa do móvel A (${MOVEL.mmChapa(C.chapas.ch)}).</div>`;
    h += htmlGrupoCusto(C);
    const etq = etqLiga(), qM = l => C.pecas.reduce((t, x) => t + (x.movel === l ? x.qtd : 0), 0);
    h += `<div class="al junto"><b>Quantidade final: ${nPecas(C)} peças</b> (${C.projs.map(x => `${x.letra}: ${qM(x.letra)}`).join(' + ')})<p class="segp">${C.economia < 0 ? 'Se mesmo assim quiser cortar tudo junto, este' : 'Este'} PDF é o único que vai para a loja: peças, fita e ferragens dos ${C.projs.length} móveis já estão somadas nele. Não mande junto o "Pedido para a loja" de cada móvel, senão a loja pode cortar em dobro.</p></div>`;
    h += `<details class="jsep"><summary><b>🔢 Conferir a quantidade final de cada peça</b> (${C.separa.length} medidas diferentes)</summary><p class="hint">Qtd já é a soma dos móveis. Na chegada, separe pela espessura, depois pela medida maior, e faça as pilhas de cada móvel. Peças com a mesma medida servem em qualquer um.</p><table><thead><tr><th>Peça</th><th>Corte (mm)</th><th>Qtd</th><th>Vai para</th></tr></thead><tbody>${C.separa.map(g => `<tr><td><b>${g.ids.join(', ')}</b><br><small>${esc(g.nomes.join(', '))}</small></td><td><b>${nf(g.a)} × ${nf(g.b)}</b><br><small>${g.esp} mm ${esc(g.cor)}</small></td><td><b>${g.qtd}</b></td><td>${Object.keys(g.por).sort().map(k => `<div class="jvai"><b>${g.por[k]}</b> para ${movNome(k, C.nomes)}</div>`).join('')}</td></tr>`).join('')}<tr><td><b>Total</b></td><td></td><td><b>${nPecas(C)}</b></td><td></td></tr></tbody></table></details>`;
    h += `<label class="jchk" style="margin-top:8px!important"><input type="checkbox" data-jetq ${etq ? 'checked' : ''}> Incluir folha de etiquetas no PDF (1 por peça, para colar na hora de separar)</label><p class="hint" style="margin:2px 0 0 28px">Desmarque se a madeireira imprimir e colar as etiquetas. Pergunte: muitas fazem isso no programa de corte delas.</p>`;
    h += `<div class="acts" style="margin:10px 0"><button class="pri" data-jpdf="env" ${JC.trava ? 'disabled' : ''}>Enviar o PDF para a loja</button><button data-jpdf="bx" ${JC.trava ? 'disabled' : ''}>Baixar o PDF</button></div>${JC.trava ? '<p class="hint">O PDF fica trancado até todos os móveis marcados passarem na trava de segurança. Você também pode desmarcar o móvel com problema.</p>' : ''}`;
    h += legPlano(C.pecas, C.nomes).replace(' open>', '>');
    let s = 0; C.chapas.forEach(e => e.chapas.forEach(c => { (c.sobras || []).forEach(q => delete q.letra); sobrasUteis(c).forEach(q => q.letra = 'S' + (++s)); }));
    C.chapas.forEach(e => e.chapas.forEach((c, i) => { const ms = [...new Set(c.pecas.map(q => q.id[0]))].sort();
      h += `<p style="margin:10px 0 4px"><b>MDF ${e.esp} mm ${esc(e.cor || '')}, ${c.meia ? 'meia chapa' : 'chapa ' + (i + 1)}</b> · aproveitamento de ${c.aprov}% · peças ${ms.length > 1 ? 'destes móveis' : 'deste móvel'}:</p><div class="jmov">${ms.map(k => `<span>${movNome(k, C.nomes)}</span>`).join('')}</div>` + svgChapa(c, e.veio, C.chapas.ch) + sobrasHtml(c); }));
    h += '<p class="hint">A letra na frente do código é o móvel, e o resto é o mesmo código do app: A-P11 é a peça P11 do móvel A. As sobras (S1, S2...) ainda dá para aproveitar. A loja faz o plano final no programa dela; este serve para saber quantas chapas comprar.</p>';
  }
  $('#dlg').classList.add('largo'); dialogo(h);
  $('#dlg').addEventListener('close', () => $('#dlg').classList.remove('largo'), { once: true });
}
const etqLiga = () => { try { return localStorage.getItem('csm_etq_v1') !== '0'; } catch (e) { return true; } };
function pdfJunto() { const doc = PDFS.cliente(JC.C, { cli: JC.nome, prof: JC.sel[0].prof || {}, etiquetas: etqLiga() }); return { doc, nome: `${JC.semMed ? 'orcamento-junto-NAO-CORTAR' : 'plano-de-corte-junto'}-${arq(JC.nome)}.pdf` }; }
async function enviarJunto(env) {
  if (!JC || JC.trava) return; let g; try { g = pdfJunto(); } catch (e) { seguro(() => { throw e; }); return; }
  const f = new File([g.doc.output('blob')], g.nome, { type: 'application/pdf' });
  const txt = `Olá! Segue o pedido de orçamento de ${JC.C.projs.length} móveis do mesmo cliente, com o plano de corte junto e a quantidade final de tudo (${nPecas(JC.C)} peças, ${JC.C.tJun.txt}). ${JC.semMed ? 'Peço o orçamento do corte, da fita e das ferragens. Ainda não é para cortar: mando o pedido final depois de medir a chapa.' : 'As medidas são as finais, para cortar.'} Obrigado!` + PDFS.recadosMsg(JC.C.projs.flatMap(x => PDFS.recados(x.R, x.letra)));
  if (env && !EH_PC && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Plano de corte junto', text: txt }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  if (env) { try { await navigator.clipboard.writeText(txt); } catch (e) { } toast('PDF baixado e mensagem copiada. Anexe o PDF no WhatsApp ou no e-mail da loja.'); }
  else toast('PDF baixado: ' + g.nome);
}
document.addEventListener('click', e => {
  if (e.target.closest('#bEspelhar')) return espelharProjeto(p);
  const j = e.target.closest('[data-junta]'); if (j) { JSEL = null; return juntarSobras(j.dataset.junta); }
  const pf = e.target.closest('[data-jpdf]'); if (pf) return enviarJunto(pf.dataset.jpdf === 'env');
  const jt = e.target.closest('[data-jtodos]'); if (jt && JSEL) { JSEL.ids = jt.dataset.jtodos === '1' ? doCliente(JSEL.nome).map(x => x.id) : []; juntaGuardar(); return juntarSobras(JSEL.nome); }
  const js = e.target.closest('[data-jeste]'); if (js) { const cn = nomeCli(p), fora = juntaFora(cn); juntaSalvar(cn, fora.includes(p.id) ? fora.filter(x => x !== p.id) : fora.concat(p.id)); cliBox(); toast(fora.includes(p.id) ? 'Este móvel voltou para o plano junto.' : 'Este móvel ficou separado: sai com o plano de corte dele.'); return; }
});
document.addEventListener('change', e => {
  if (e.target.closest('[data-jetq]')) { try { localStorage.setItem('csm_etq_v1', e.target.checked ? '1' : '0'); } catch (er) { } toast(e.target.checked ? 'As etiquetas vão no PDF.' : 'O PDF sai sem etiquetas.'); return; }
  const c = e.target.closest('[data-jsel]'); if (!c || !JSEL) return;
  const id = c.dataset.jsel; JSEL.ids = c.checked ? JSEL.ids.concat(id) : JSEL.ids.filter(x => x !== id);
  juntaGuardar(); juntarSobras(JSEL.nome); toast(c.checked ? 'Móvel junto no plano de corte.' : 'Móvel separado: ele sai com o plano de corte dele.');
});
// ---------- Montar do zero (Klaus 18/12): escolhe tudo em botões e vê o desenho na hora ----------
let WZ = null;
const ZB = [['rodizio', 'Rodízios'], ['rodape', 'Rodapé'], ['solta', 'Base solta'], ['chao', 'Direto no chão'], ['parede', 'Suspenso na parede']];
const zTem = (lay, q) => q === 'gav' ? /gav|Gav/.test(lay) : q === 'prat' ? lay !== 'gav' && lay !== 'gavTemp' : false;
function zP() { return MODELOS.zero(Object.assign({}, WZ, { L: WZ.Lc * 10, A: WZ.Ac * 10, P: WZ.Pc * 10 })); }
function montarZero() {
  WZ = WZ || { nome: 'Meu móvel', Lc: 80, Ac: 90, Pc: 45, base: 'rodape', cols: [{ lay: 'gavPorta', ng: 2, npr: 1 }], fundo: { tipo: 'sobreposto', esp: 6 }, frentes: 'sobrepostas', puxador: 'perfil', cor: 'Branco', cor2: '', corIn: '', corGav: '', tamp: false };
  $('#dlg').classList.add('largo'); if (!$('#dlg').open) $('#dlg').showModal(); zRender();
  $('#dlg').addEventListener('close', () => $('#dlg').classList.remove('largo'), { once: true });
}
function zRender() {
  const W = WZ, seg = (k, ops, cur, extra) => `<div class="seg">${ops.map(([v, l]) => `<button data-z="${k}" data-v="${v}" ${extra || ''} class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const nums = (k, de, ate, cur, ck) => `<div class="seg">${Array.from({ length: ate - de + 1 }, (_, i) => de + i).map(v => `<button data-z="${k}" data-k="${ck}" data-v="${v}" class="${+cur === v ? 'on' : ''}">${v}</button>`).join('')}</div>`;
  let p0 = null, r0 = null, prev = '', info = '';
  try { p0 = zP(); r0 = MOVEL.calcular(p0); prev = DESENHO.svg(DESENHO.vistas(r0));
    const gabs = [...new Set(r0.pecas.filter(x => /^gab/.test(x.cod)).map(x => x.nome.replace(/^Gabarito (de |da |das |do )?/i, '')))];
    const e = TEXTOS.esforco(r0);
    info = `<p class="hint"><b>${r0.pecas.length} tipos de peça</b> · montagem ${esc(e.txt)}${gabs.length ? `<br>Gabaritos de montagem que já vêm na lista de corte: ${esc(gabs.join('; '))}` : ''}</p>` + (r0.alertas.length ? `<div class="al erro">${r0.alertas.length} ${r0.alertas.length > 1 ? 'pontos para ajustar' : 'ponto para ajustar'}: ${esc(r0.alertas[0].txt)} Ao criar, use "Corrigir para mim".</div>` : '<div class="al ok">As contas fecham. Pode criar.</div>');
  } catch (er) { prev = '<p class="hint">Não consegui desenhar com essas escolhas.</p>'; }
  const cols = W.cols.map((c, k) => `<div class="zcol"><h4>${W.cols.length > 1 ? `Coluna ${k + 1} <span class="hint">(da esquerda para a direita)</span>` : 'O que vai no móvel'}${k === 0 && W.cols.length > 1 ? ` <button class="lnk" data-z="copia">Copiar para todas</button>` : ''}</h4>
    <div class="seg zlay">${MODELOS.LAYOUTS.map(([v, l]) => `<button data-z="lay" data-k="${k}" data-v="${v}" class="${c.lay === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${/porta|Porta|gavInt/.test(c.lay) ? `<label>Porta${c.lay === 'porta' || c.lay === 'gavInt' ? '' : 's desta parte'}</label><div class="seg">${[['auto', 'Automático'], ['esq', '1 porta, abre para a esquerda'], ['dir', '1 porta, abre para a direita'], ['2', '2 portas']].map(([v, l]) => `<button data-z="pt" data-k="${k}" data-v="${v}" class="${(c.porta || 'auto') === v ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}
    ${c.lay === 'gavPorta' || c.lay === 'portaGav' ? `<label>A porta cobre as gavetas?</label><div class="seg">${[['', 'Não: gavetas à mostra'], ['1', 'Sim: uma porta cobre tudo']].map(([v, l]) => `<button data-z="cob" data-k="${k}" data-v="${v}" class="${(c.cobre ? '1' : '') === v ? 'on' : ''}">${l}</button>`).join('')}</div>${c.cobre ? `<p class="hint" style="margin:0">As gavetas ficam escondidas atrás da porta, num gaveteiro por dentro${c.lay === 'portaGav' ? ', apoiado no piso (por dentro elas ficam embaixo)' : ''}, com uma prateleira em cima dele.</p>` : ''}` : ''}
    ${zTem(c.lay, 'gav') ? `<label>${c.lay === 'gavTemp' ? 'Quantos cestos atrás da frente (um em cima do outro)' : `Quantas gavetas${c.lay === 'gavInt' || c.cobre ? ' escondidas atrás da porta' : ''} (uma em cima da outra)`}</label>${nums('ng', 1, 5, c.ng, k)}` : ''}
    ${zTem(c.lay, 'prat') ? `<label>Prateleiras ${/porta|Porta/.test(c.lay) && !/Baixo|Cima/.test(c.lay) ? 'dentro da porta' : 'em cada parte'}</label>${nums('npr', 0, 5, c.npr, k)}` : ''}</div>`).join('');
  $('#dlgBody').innerHTML = `<h3 style="margin-top:0">Montar do zero</h3>
  <p class="hint">Escolha nos botões. O desenho muda na hora. Depois de criar, você ainda pode mudar tudo no projeto.</p>
  <div class="zw"><div class="zform">
    <label>Nome do móvel</label><input data-zi="nome" value="${esc(W.nome)}">
    <label>Medidas por fora (cm)</label><div class="row"><div><label>Largura</label><input data-zi="Lc" type="number" step="0.1" value="${W.Lc}"></div><div><label>Altura</label><input data-zi="Ac" type="number" step="0.1" value="${W.Ac}"></div><div><label>Fundo</label><input data-zi="Pc" type="number" step="0.1" value="${W.Pc}"></div></div>
    <label>Como ele fica</label>${seg('base', ZB, W.base)}
    ${W.base === 'parede' ? '<p class="hint">Suspenso: fundo de 15 mm embutido, parafusado na parede, e parafusos reforçados (a cada 10 cm).</p>' : ''}
    <label>Colunas (partes em pé, lado a lado)</label>${seg('ncol', [[1, '1'], [2, '2'], [3, '3'], [4, '4']], W.cols.length)}
    ${cols}
    <label>Fundo</label>${W.base === 'parede' ? '<p class="hint" style="margin:0">Embutido, 15 mm (obrigatório no suspenso).</p>' : seg('ftipo', [['sobreposto', 'Por trás (sobreposto)'], ['embutido', 'Por dentro (embutido)']], W.fundo.tipo) + seg('fesp', [[6, '6 mm'], [9, '9 mm'], [15, '15 mm'], [18, '18 mm']], W.fundo.esp)}
    <label>Portas e frentes de gaveta</label>${seg('frentes', [['sobrepostas', 'Por fora, cobrindo a caixa'], ['embutidas', 'Por dentro, rentes']], W.frentes)}
    <label>Puxador</label>${seg('puxador', [['perfil', 'Perfil em cima'], ['perfilLado', 'Perfil na lateral da porta'], ['passante', 'Passante (a porta passa da caixa)'], ['cava', 'Cava reta (gaveta com frente larga)'], ['cavaL', 'Cava em L (tiras fixas no móvel)'], ['botao', 'Puxador comum'], ['nenhum', 'Sem puxador']], W.puxador)}${W.puxador === 'cavaL' ? '<p class="hint">A frente fica 3 cm menor. O vão das gavetas é fechado por 2 tiras presas no móvel: a gaveta é comum, só que uns 6 cm mais baixa. Nas portas e no aéreo, o app usa a cava reta.</p>' : ''}${W.puxador === 'cava' ? '<p class="hint">A frente fica 3 cm menor e abre um vão reto para os dedos. Feita só com tiras de MDF, sem comprar puxador. O tamanho do móvel não muda.</p>' : ''}${W.puxador === 'passante' ? '<p class="hint">A porta passa 2 cm da caixa' + (W.base === 'parede' ? ', para baixo,' : ', para cima,') + ' e a borda vira o puxador. A altura do móvel não muda.</p>' : ''}${W.base === 'parede' && W.puxador === 'perfil' ? '<p class="hint">Aéreo rente ao teto: com o perfil em cima não dá para puxar a porta. Prefira o perfil na lateral.</p>' : ''}
    <label>Cor da caixa</label>${seg('cor', MOVEL.TIPOS_COR.map(k => [k, k]), W.cor)}
    <label>Cor das portas</label>${seg('cor2', [['', 'A mesma da caixa']].concat(MOVEL.TIPOS_COR.filter(k => k !== W.cor).map(k => [k, k])), W.cor2)}
    <label>Cor das frentes de gaveta</label>${seg('corGav', [['', 'Igual às portas'], ['caixa', 'Igual à caixa']].concat(MOVEL.TIPOS_COR.map(k => [k, k])), W.corGav)}
    <label>Por dentro (prateleiras, divisórias, fundo, gavetas)</label>${seg('corIn', [['', 'Igual à caixa']].concat(W.cor !== 'Branco' ? [['Branco', 'Branco (mais barato)']] : []), W.corIn)}
    ${W.base === 'parede' ? '' : `<label>Tampo extra por cima (tamponamento)</label>${seg('tamp', [['0', 'Não'], ['1', 'Sim, sobrando 1 cm']], W.tamp ? '1' : '0')}`}
  </div><div class="zprev">${prev}${info}<button class="pri" data-z="criar" style="width:100%;margin-top:8px">Criar este móvel</button></div></div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-z]'); if (!b || !WZ || !$('#dlgBody').contains(b)) return;
  const W = WZ, k = +b.dataset.k, v = b.dataset.v, z = b.dataset.z;
  if (z === 'criar') { let x; try { x = zP(); } catch (er) { toast('Não consegui criar com essas escolhas.'); return; } $('#dlg').close(); iniciar(x, true); toast('Móvel criado. Ajuste o que quiser nos andares e no painel de opções.'); return; }
  if (z === 'base') { W.base = v; if (v === 'parede' && W.puxador === 'perfil') W.puxador = 'perfilLado'; } else if (z === 'ncol') { const n = +v; while (W.cols.length < n) W.cols.push(Object.assign({}, W.cols[W.cols.length - 1])); W.cols.length = n; if (W.Lc < n * 30) W.Lc = n * 40; }
  else if (z === 'lay') W.cols[k].lay = v; else if (z === 'cob') W.cols[k].cobre = v === '1'; else if (z === 'ng') W.cols[k].ng = +v; else if (z === 'pt') W.cols[k].porta = v; else if (z === 'npr') W.cols[k].npr = +v;
  else if (z === 'copia') W.cols = W.cols.map(() => Object.assign({}, W.cols[0]));
  else if (z === 'ftipo') W.fundo.tipo = v; else if (z === 'fesp') W.fundo.esp = +v; else if (z === 'frentes') W.frentes = v; else if (z === 'puxador') W.puxador = v;
  else if (z === 'cor') { W.cor = v; if (W.cor2 === v) W.cor2 = ''; if (v === 'Branco') W.corIn = ''; } else if (z === 'cor2') W.cor2 = v; else if (z === 'corGav') W.corGav = v; else if (z === 'corIn') W.corIn = v; else if (z === 'tamp') W.tamp = v === '1';
  zRender();
});
document.addEventListener('change', e => { const i = e.target; if (!i.dataset.zi || !WZ) return; const k = i.dataset.zi; if (k === 'nome') WZ.nome = i.value; else { const v = parseFloat(String(i.value).replace(',', '.')); if (v > 0) WZ[k] = v; } zRender(); });
function escolherModelo(primeira) {
  const card = m => { const x = MODELOS.criar(m.id), rr = x.modulos ? MOVEL.calcProjeto(x) : MOVEL.calcular(x), e = TEXTOS.esforco(rr);
    return `<button class="mod" data-mod="${m.id}" data-nivel="${e.nivel}"><span class="ft">${miniatura(x)}${fotoModelo(m)}</span><b>${esc(m.nome)}</b><span class="nvl ${e.nivel}">${e.txt.replace('cerca de ', '')}</span><span class="nch">🪵 ${MOVEL.totalChapas(rr).txt}</span><br><span>${esc(m.desc)}</span></button>`; };
  dialogo(`<h3 style="margin-top:0">${primeira ? 'Bem-vindo! Escolha um modelo para começar' : 'Novo móvel: escolha um modelo'}</h3>
  <p class="hint">Depois é só mudar as medidas e as opções. O app faz todas as contas, os desenhos e os documentos. O tempo de montagem vai de quem já monta móveis até quem monta pela primeira vez.</p>
  <p class="hint">📷 As fotos mostram o modelo com as medidas de fábrica. Os objetos de decoração não fazem parte do móvel.</p>
  <div class="filtro"><button class="on" data-nv="">Todos</button><button data-nv="Fácil">Fácil</button><button data-nv="Médio">Médio</button><button data-nv="Difícil">Difícil</button></div>
  ${MODELOS.CATS.map(c => `<div class="catb"><h4 class="cat">${c}</h4><div class="mods">${MODELOS.lista.filter(m => m.cat === c).map(card).join('')}</div></div>`).join('')}`);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-nv]'); if (!b) return; const v = b.dataset.nv;
  document.querySelectorAll('.filtro button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('#dlgBody .mod').forEach(m => m.style.display = !v || m.dataset.nivel === v ? '' : 'none');
  document.querySelectorAll('#dlgBody .catb').forEach(c => c.style.display = [...c.querySelectorAll('.mod')].some(m => m.style.display !== 'none') ? '' : 'none'); });
$('#bNovo').onclick = () => { salvar(); escolherModelo(false); };
$('#bDesfazer').onclick = $('#bDesfazer2').onclick = desfazer;
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !document.body.classList.contains('espelho') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); desfazer(); } });

// ---------- celular e computador iguais: cópia semanal de tudo (sem servidor) ----------
// A cópia leva todos os projetos, as lojas e os dados do profissional. Ao receber, nada se perde:
// projeto novo entra; o mais novo vence; se os dois aparelhos mexeram no mesmo projeto desde a última cópia, ficam as duas versões.
const SKEY = 'csm_sinc_v1', SEMANA = 7 * 864e5;
function sinc() { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } }
function sincSalvar(x) { try { localStorage.setItem(SKEY, JSON.stringify(x)); } catch (e) { } }
const ehCel = () => /Android|iPhone|iPad|Mobi/i.test(navigator.userAgent);
const aparelho = () => sinc().aparelho || (ehCel() ? 'Celular' : 'Computador');
const outro = () => aparelho() === 'Celular' ? 'computador' : 'celular';
const diasDesde = ts => ts ? Math.floor((Date.now() - ts) / 864e5) : null;
const quando = ts => { const d = diasDesde(ts); return d === null ? 'nunca' : d === 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`; };
function htmlSinc() {
  const sx = sinc(), prin = sx.principal !== false;
  return `<div class="al ok" style="margin:8px 0"><b>Celular e computador com os mesmos projetos</b><br>
    <span class="hint">Uma vez por semana: no aparelho que você mais usa, toque em <b>Enviar cópia de tudo</b> e mande o arquivo para você mesmo (WhatsApp ou e-mail). No outro aparelho, abra Meus projetos e toque em <b>Receber cópia</b>. Nada se perde: o app junta os dois e, se você mexeu no mesmo projeto nos dois aparelhos, guarda as duas versões.</span>
    <div class="row2" style="margin-top:6px"><div><label>Este aparelho é</label><select data-sinc="aparelho">${['Celular', 'Computador'].map(v => `<option ${aparelho() === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div><label>Onde você mais trabalha</label><select data-sinc="principal"><option value="1" ${prin ? 'selected' : ''}>Neste aparelho</option><option value="0" ${prin ? '' : 'selected'}>No ${outro()}</option></select></div></div>
    <p class="hint" style="margin:6px 0">Última cópia enviada daqui: ${quando(sx.ultimaEnvio)}. Última recebida: ${quando(sx.ultimaReceb)}.</p>
    <div class="acts"><button data-act="cpEnv">Enviar cópia de tudo</button><button data-act="cpRec">Receber cópia</button></div></div>`;
}
document.addEventListener('change', e => { const i = e.target.closest('select[data-sinc]'); if (!i) return; const sx = sinc(); if (i.dataset.sinc === 'aparelho') sx.aparelho = i.value; else sx.principal = i.value === '1'; sincSalvar(sx); $('#bProjetos').click(); });
function lojasLocais() { try { return JSON.parse(localStorage.getItem(LKEY)) || []; } catch (e) { return []; } }
function copiaTudo() {
  salvar(); const sx = sinc();
  return { app: 'construa-seu-movel', tipo: 'copia', ver: 1, de: aparelho(), em: Date.now(), projetos: todos(), lojas: lojasLocais(), precos: precos(), orcam: orcs(), prof: profSalvo(), apagados: sx.apagados || {} };
}
async function enviarCopia() {
  const c = copiaTudo(), n = Object.keys(c.projetos).length, d = new Date(), dt = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  // .txt: é o tipo de arquivo que o celular aceita mandar pelo WhatsApp
  const nome = `copia-construa-seu-movel-${arq(c.de)}-${dt}.txt`, f = new File([JSON.stringify(c)], nome, { type: 'text/plain' });
  const marca = () => { const sx = sinc(); sx.ultimaEnvio = Date.now(); sx.base = Date.now(); sincSalvar(sx); };
  const txt = `Cópia de ${n} projeto${n === 1 ? '' : 's'} do Construa seu Móvel (${c.de}, ${d.toLocaleDateString('pt-BR')}). Abra no ${outro()}: Meus projetos > Receber cópia.`;
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f], title: 'Cópia do Construa seu Móvel', text: txt }); marca(); $('#dlg').close(); toast('Cópia enviada. Agora abra no ' + outro() + ': Meus projetos > Receber cópia.'); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nome; a.click(); marca(); $('#dlg').close();
  dialogo(`<h3 style="margin-top:0">Cópia salva</h3><p>O arquivo <b>${esc(nome)}</b> foi para a pasta Downloads, com ${n} projeto${n === 1 ? '' : 's'}.</p><ol><li>Mande o arquivo para você mesmo: WhatsApp (conversa com você mesmo) ou e-mail.</li><li>No ${outro()}, baixe o arquivo.</li><li>Abra o app no ${outro()} e toque em Meus projetos > <b>Receber cópia</b>.</li></ol>`);
}
function pedirCopia() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,.json,text/plain,application/json'; i.onchange = () => { const f = i.files[0]; if (!f) return; f.text().then(t => { let c; try { c = JSON.parse(t); } catch (e) { } if (!c || c.tipo !== 'copia' || !c.projetos) { toast('Esse arquivo não é uma cópia do app. Use o arquivo "copia-construa-seu-movel".'); return; } receberCopia(c); }); }; i.click(); }
function receberCopia(c) {
  salvar();
  const sx = sinc(), base = sx.base || 0, t = todos(), r0 = { novos: 0, atual: 0, iguais: 0, aqui: 0, duas: 0, apag: 0 };
  const sem = x => JSON.stringify(Object.assign({}, x, { atualizado: 0 }));
  Object.values(c.projetos || {}).forEach(x => {
    const y = t[x.id], apg = (sx.apagados || {})[x.id];
    if (!y) { if (apg && apg > (x.atualizado || 0)) return; t[x.id] = x; r0.novos++; return; }
    if (sem(x) === sem(y)) { r0.iguais++; return; }
    const xa = x.atualizado || 0, ya = y.atualizado || 0;
    if (xa > base && ya > base) {   // mexeu nos dois aparelhos: fica o mais novo e a outra versão vira cópia
      const novo = xa >= ya ? x : y, velho = novo === x ? y : x, deOnde = velho === x ? (c.de || 'outro aparelho') : aparelho();
      t[novo.id] = novo; const cp = JSON.parse(JSON.stringify(velho)); cp.id = novoId(); cp.nome = `${velho.nome} (versão do ${deOnde.toLowerCase()})`; cp.atualizado = Date.now(); t[cp.id] = cp; r0.duas++; return;
    }
    if (xa > ya) { t[x.id] = x; r0.atual++; } else r0.aqui++;
  });
  Object.keys(c.apagados || {}).forEach(id => { const y = t[id]; if (y && (y.atualizado || 0) < c.apagados[id] && !(c.projetos || {})[id]) { delete t[id]; r0.apag++; } });
  try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) { toast('Não coube no aparelho. Apague projetos antigos e tente de novo.'); return; }
  // lojas: junta pelo id, a mais nova vence
  const L = lojasLocais(); (c.lojas || []).forEach(l => { const k = L.findIndex(y => y.id === l.id); if (k < 0) L.push(l); else if ((l.atualizado || 0) > (L[k].atualizado || 0)) L[k] = l; }); lojasSalvar(L);
  // preços: junta item por item, o mais novo vence
  if (c.precos && c.precos.itens) { const T = precos(), novo = (c.precos.em || 0) > T.em, em = Math.max(T.em, c.precos.em || 0); Object.entries(c.precos.itens).forEach(([k, i]) => { if (!T.itens[k] || (i.em || 0) > (T.itens[k].em || 0)) T.itens[k] = i; }); T.proj = novo ? Object.assign({}, T.proj, c.precos.proj) : Object.assign({}, c.precos.proj, T.proj); if (novo) T.lucro = c.precos.lucro || 0; T.em = em; try { localStorage.setItem(PKEY, JSON.stringify(T)); } catch (e) { } }
  if (c.orcam && c.orcam.lojas) orcSalvar(COMPARAR.juntar(orcs(), c.orcam));   // preços, notas e histórico de cada loja: em cada parte, vale a mais nova
  if (c.prof && c.prof.nome && !(profSalvo() || {}).nome) try { localStorage.setItem('csm_prof_v1', JSON.stringify(c.prof)); } catch (e) { }
  sx.base = Date.now(); sx.ultimaReceb = Date.now(); sx.apagados = Object.assign({}, c.apagados || {}, sx.apagados || {}); sincSalvar(sx);
  if (t[p.id]) { p = t[p.id]; pilha = []; anterior = null; mudou = []; preencher(); atualizar(false); }
  const li = [[r0.novos, 'projeto novo', 'projetos novos'], [r0.atual, 'atualizado com a versão mais nova', 'atualizados com a versão mais nova'], [r0.iguais, 'já estava igual', 'já estavam iguais'], [r0.aqui, 'ficou com a versão daqui, que é mais nova', 'ficaram com a versão daqui, que é mais nova'], [r0.duas, 'foi mexido nos dois aparelhos: ficaram as duas versões', 'foram mexidos nos dois aparelhos: ficaram as duas versões'], [r0.apag, 'apagado no outro aparelho', 'apagados no outro aparelho']].filter(x => x[0]).map(([q, a, b]) => `<li>${q} ${q === 1 ? a : b}</li>`).join('');
  dialogo(`<h3 style="margin-top:0">Cópia recebida</h3><p>Do ${esc((c.de || 'outro aparelho').toLowerCase())}, feita em ${new Date(c.em).toLocaleDateString('pt-BR')}.</p><ul>${li || '<li>Nada mudou.</li>'}</ul>${r0.duas ? '<p class="hint">As versões a mais estão em Meus projetos, com "(versão do ...)" no nome. Abra as duas, fique com a certa e apague a outra.</p>' : ''}${sinc().principal === false ? '<p class="hint">Mexeu em algo aqui? Toque em Enviar cópia de tudo e mande para o aparelho principal.</p>' : ''}<div class="acts"><button data-act="cpEnv">Enviar cópia de tudo</button></div>`);
}
// lembrete semanal, só no aparelho principal e só para quem já tem projetos
function lembrarCopia() {
  if (CLIENTE || /^#[pv]/.test(location.hash)) return;
  const sx = sinc(), n = Object.keys(todos()).length; if (sx.principal === false || n < 1) return;
  if (!sx.inicio) { sx.inicio = Date.now(); sincSalvar(sx); return; }
  const ult = Math.max(sx.ultimaEnvio || 0, sx.inicio); if (Date.now() - ult < SEMANA || (sx.adiar && Date.now() < sx.adiar)) return;
  dialogo(`<h3 style="margin-top:0">Hora da cópia da semana</h3><p>${sx.ultimaEnvio ? `A última cópia foi ${quando(sx.ultimaEnvio)}.` : 'Você ainda não fez nenhuma cópia.'} Envie uma cópia de tudo para o ${outro()}: assim os dois ficam com os mesmos projetos e nada se perde se este aparelho quebrar.</p><div class="acts"><button data-act="cpEnv">Enviar cópia de tudo</button><button data-act="cpDepois">Depois</button></div>`);
}

// ---------- link e arquivo do projeto ----------
const b64 = { de: s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))), para: s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') };
function pacote(x) { const y = JSON.parse(JSON.stringify(x)); delete y.historico; delete y.atualizado; return y; }
function receber(x, origem) { if (!x || !x.andares || !x.opt) throw new Error('arquivo inválido'); x.nome = x.nome || 'Projeto recebido'; const pr = p.prof; iniciar(Object.assign(MOVEL.padrao(), x)); toast('Projeto aberto (' + origem + ').'); }
async function copiarLink() {
  const url = location.origin + location.pathname + '#p' + await comp(JSON.stringify(pacote(p)));
  try { await navigator.clipboard.writeText(url); toast('Link copiado. Quem abrir vê uma cópia deste projeto.'); }
  catch (e) { dialogo('<h3>Link do projeto</h3><p class="hint">Copie e envie:</p><textarea style="width:100%;height:120px">' + esc(url) + '</textarea>'); }
}
function exportar(x) { x = x || p; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(pacote(x), null, 1)], { type: 'application/json' })); a.download = `projeto-${arq(x.nome)}-v${x.versao}.movel.json`; a.click(); }
function importar() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => { const f = i.files[0]; if (!f) return; f.text().then(t => { try { $('#dlg').close(); receber(JSON.parse(t), 'arquivo'); } catch (e) { toast('Não consegui abrir esse arquivo.'); } }); }; i.click(); }
// links curtos e seguros: #v. (cliente) e #p. (editar) + dados comprimidos. Sem "=", que o WhatsApp corta.
async function comp(s) {
  try { if (window.CompressionStream) { const buf = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let bin = ''; for (let k = 0; k < buf.length; k += 8192) bin += String.fromCharCode.apply(null, buf.subarray(k, k + 8192)); return 'z' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } } catch (e) { }
  return 'b' + b64.para(s);
}
async function decomp(t) {
  if (t[0] === 'z') { const bin = atob(t.slice(1).replace(/-/g, '+').replace(/_/g, '/')); const u = Uint8Array.from(bin, c => c.charCodeAt(0)); return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
  return b64.de(t[0] === 'b' ? t.slice(1) : t);
}
function lerHash() {
  const m = location.hash.match(/^#([vp])[.=]?(.*)$/); if (!m) return false;
  const tipo = m[1], dado = m[2] || '';
  (async () => {
    let x = null; try { x = JSON.parse(await decomp(dado)); if (!x || !x.andares || !x.opt) x = null; } catch (e) { x = null; }
    if (tipo === 'v') { if (x) abrirCliente(x); else linkQuebrado(); return; }
    if (x) { receber(x, 'link'); history.replaceState(null, '', location.pathname); } else toast('O link do projeto está incompleto.');
  })();
  return true;
}
function linkQuebrado() {
  CLIENTE = true; document.body.classList.add('cliente'); $('#dlg').open && $('#dlg').close();
  $('#draw').innerHTML = ''; $('#cliente').innerHTML = '<div class="card"><h2>Este link chegou incompleto</h2><p>O projeto não pôde ser aberto, porque o link foi cortado no caminho. Toque no link inteiro da mensagem ou peça ao profissional para enviar de novo pelo botão "Enviar" do app.</p></div>';
}
window.addEventListener('hashchange', lerHash);

// ---------- link para o cliente: só ver e aprovar ----------
let PROJ_CLI = null;
let LINKCLI = { j: '', url: '' };
function linkCliente() { const pc = pacote(p); delete pc.contrato; const j = JSON.stringify(pc); if (LINKCLI.j !== j) { LINKCLI = { j, url: location.origin + location.pathname + '#vb' + b64.para(j) }; comp(j).then(c => { if (LINKCLI.j === j) LINKCLI.url = location.origin + location.pathname + '#v' + c; }); } return LINKCLI.url; }
function soDig(t) { let d = String(t || '').replace(/\D/g, ''); if (d.length === 10 || d.length === 11) d = '55' + d; return d.length >= 12 ? d : ''; }
function wa(tel, txt) { return `https://wa.me/${soDig(tel)}?text=${encodeURIComponent(txt)}`; }
function abrirCliente(x) {
  PROJ_CLI = x;
  CLIENTE = true; document.body.classList.add('cliente'); $('#dlg').open && $('#dlg').close();
  p = Object.assign(MOVEL.padrao(), JSON.parse(JSON.stringify(PROJ_CLI))); pilha = []; anterior = null; mudou = []; preencher(); atualizar(false); window.scrollTo(0, 0);
  return true;
}
function textoGPT() { return TEXTOS.textoIA(R).split('\n').filter(l => !/^Use a imagem em anexo/.test(l)).join('\n'); }
function copiarSync(t) { const ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } ta.remove(); return ok; }
document.addEventListener('click', e => { if (!e.target.closest('[data-gpt]')) return; const t = textoGPT(); const ok = copiarSync(t); if (!ok) try { navigator.clipboard.writeText(t); } catch (er) { } });
const CZ_PAD = { pt: () => ({ usa: false, cor: 'Amadeirado', marca: '', nome: '', tamp: true, rod: false }), in: () => ({ usa: false, cor: 'Branco', marca: '', nome: '' }), gv: () => ({ modo: 'porta', cor: 'Amadeirado', marca: '', nome: '' }) };
const CZ_CAMPO = { pt: 'cor2', in: 'corIn', gv: 'corGav' };
function zonaDe(k) { const o = p.opt, c = CZ_CAMPO[k]; return o[c] = Object.assign(CZ_PAD[k](), o[c] || {}); }
function corMuda(i) { const o = p.opt; abertos.add('cor');
  if (i.dataset.cz) { const k = i.dataset.cz, f = i.dataset.cf, val = i.value.trim(); mudar(() => { const z = zonaDe(k); z[f] = val; if (f === 'nome') { const m = (MOVEL.MARCAS[z.marca] || []).find(([n]) => n === val); if (m) z.cor = m[1]; } }); return; }
  const k = i.dataset.cor; mudar(() => { const val = i.type === 'checkbox' ? i.checked : i.value.trim();
    if (k === 'marca') o.corMarca = val; else if (k === 'nome') { o.corNome = val; const f = (MOVEL.MARCAS[o.corMarca] || []).find(([n]) => n === val); if (f) o.cor = f[1]; }
    else if (k === 'tamp') zonaDe('pt').tamp = val; else if (k === 'rod') zonaDe('pt').rod = val; }); }
function corClique(d) {
  if (d.czm) { abertos.add('cor'); mudar(() => { const z = zonaDe(d.czm); if (d.czm === 'gv') z.modo = d.v; else z.usa = d.v === '1'; }); return true; }
  if (d.cz && d.cf === 'cor') { abertos.add('cor'); mudar(() => { const z = zonaDe(d.cz); z.cor = d.v; const l = MOVEL.MARCAS[z.marca] || []; if (z.nome && l.some(([n, tp]) => n === z.nome && tp !== d.v)) z.nome = ''; }); return true; }
  return false;
}
// o cliente escolhe a cor no link dele (Klaus 17/12, ideia do MarcenaPro): só a cor muda, e ela vai junto na mensagem de aprovação
const corFrase = o => corResumo(o, true);
const corChave = o => JSON.stringify(MOVEL.coresDe(o));
$('#cliente').addEventListener('change', e => { if (e.target.dataset.cor || e.target.dataset.cz) corMuda(e.target); });
$('#cliente').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (corClique(d)) return;
  if (d.clit) { mudar(() => OPCOES().find(x => x.id === 'cor').set(d.clit)); return; }
  if (d.clireset) { mudar(() => { ['cor', 'corMarca', 'corNome', 'cor2', 'corIn', 'corGav'].forEach(k => { const v = PROJ_CLI.opt[k]; if (v === undefined) delete p.opt[k]; else p.opt[k] = JSON.parse(JSON.stringify(v)); }); }); } });
function htmlCliente() {
  const cod = PDFS.codigo(p), e = TEXTOS.esforco(R), o = p.opt, pr = (p.prof && p.prof.nome) || '', cl = (p.cli && p.cli.nome) || '';
  const med = R.mods ? '' : `<tr><th>Medidas</th><td>${nf(p.L / 10)} cm de largura × ${nf(p.A / 10)} cm de altura × ${nf(p.P / 10)} cm de fundo</td></tr>`;
  const trocou = PROJ_CLI && corChave(o) !== corChave(PROJ_CLI.opt), frCor = trocou ? ` Escolhi a cor: ${corFrase(o)}.` : '';
  const ok = `Olá${pr ? ' ' + pr.split(' ')[0] : ''}! Aprovo o projeto "${p.nome}" (código ${cod}, versão v${p.versao}).${frCor}`;
  const muda = `Olá${pr ? ' ' + pr.split(' ')[0] : ''}! Sobre o projeto "${p.nome}" (código ${cod}, versão v${p.versao}),${frCor} gostaria de mudar: `;
  const tipos = MOVEL.TIPOS_COR.map(k => `<button data-clit="${k}" class="${o.cor === k ? 'on' : ''}">${k}</button>`).join('');
  const secCor = `<div class="clicor"><h3 style="margin:14px 0 4px">🎨 Escolha a cor do MDF</h3><p class="hint">Experimente: o desenho e o 3D mudam na hora. Só a cor muda; as medidas continuam as do projeto. ${trocou ? `<b>Você escolheu: ${esc(corFrase(o))}.</b> A cor vai junto na mensagem de aprovação.` : `Cor do projeto: ${esc(corFrase(o))}.`}</p>
    <label>${MOVEL.coresDe(o).duas ? 'Cor da caixa (por fora)' : 'Tipo de cor'}</label><div class="seg">${tipos}</div>${htmlCor(o)}
    ${trocou ? `<div class="acts" style="margin-top:8px"><button data-clireset="1">Voltar à cor do projeto</button></div>` : ''}
    <p class="hint">A cor da tela é aproximada. ${esc(pr || 'O profissional')} confirma se a loja tem a cor e se o preço muda.</p></div>`;
  $('#cliente').innerHTML = `<div class="card"><h2>${esc(p.nome)}</h2>
    <p class="hint">Projeto para aprovação · código ${esc(cod)} · versão v${p.versao}${cl ? ' · para ' + esc(cl) : ''}${pr ? ' · feito por ' + esc(pr) : ''}</p>
    <table><tbody>${med}<tr><th>Material</th><td>${esc(MOVEL.coresDe(o).duas ? `MDF ${o.t} mm: ${corResumo(o, true)}, bordas com fita da mesma cor de cada peça` : `MDF ${MOVEL.coresDe(o).caixa.txt} de ${o.t} mm, bordas com fita da mesma cor`)}</td></tr>
    <tr><th>Como é</th><td>${esc(PDFS.descricao(R))}</td></tr></tbody></table>
    ${secCor}
    <p class="hint">No desenho acima, toque em "3D" para ver o móvel de todos os lados (gire com o dedo) e em "Aberto" ou "Portas abertas" para ver por dentro. As cores da tela são aproximadas: confira a amostra do MDF na loja.</p>
    <div class="acts"><a class="btn pri" style="text-decoration:none" target="_blank" rel="noopener" href="${wa(p.prof && p.prof.tel, ok)}">✅ Aprovar este projeto</a><a class="btn" style="text-decoration:none" target="_blank" rel="noopener" href="${wa(p.prof && p.prof.tel, muda)}">✏️ Pedir uma mudança</a></div>
    <p class="hint">Os botões abrem o WhatsApp com a mensagem pronta${p.prof && soDig(p.prof.tel) ? ' para ' + esc(pr || 'o profissional') : ''}.</p></div>
    <p class="hint" style="text-align:center;font-size:12px;margin:6px 0 20px">Projeto feito com o app Construa seu Móvel em MDF</p>`;
}
document.addEventListener('click', async e => {
  if (e.target.closest('[data-cliedit]')) { CLIENTE = false; document.body.classList.remove('cliente'); history.replaceState(null, '', location.pathname); receber(PROJ_CLI, 'cópia do link do cliente'); return; }
  const b = e.target.closest('[data-cli]'); if (!b) return;
  const url = linkCliente(), txt = `Olá${p.cli && p.cli.nome ? ' ' + p.cli.nome.split(' ')[0] : ''}! Segue o projeto "${p.nome}" para você ver e aprovar (código ${PDFS.codigo(p)}, versão v${p.versao}). Toque no link abaixo:`;
  if (b.dataset.cli === 'env') {
    if (soDig(p.cli && p.cli.tel)) { window.open(wa(p.cli.tel, txt + '\n' + url), '_blank'); return; }
    if (navigator.share) { try { await navigator.share({ title: p.nome, text: txt, url }); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
  }
  try { await navigator.clipboard.writeText(txt + '\n' + url); toast('Link do cliente copiado. Cole no WhatsApp ou no e-mail.'); }
  catch (er) { dialogo('<h3>Link para o cliente</h3><p class="hint">Copie e envie:</p><textarea style="width:100%;height:140px">' + esc(txt + ' ' + url) + '</textarea>'); }
});

let primeira = false;
try { primeira = !localStorage.getItem(KEY); } catch (e) { }
// ---------- janela do desenho: acompanha o app pelo armazenamento do navegador ----------
let JWIN = null;
document.addEventListener('click', e => { if (!e.target.closest('[data-janela]')) return; salvar();
  JWIN = window.open(location.pathname + '?janela=1', 'csm_desenho', 'width=1000,height=800');
  if (JWIN) { try { JWIN.focus(); } catch (er) { } toast('O desenho abriu em outra janela. Arraste-a para o outro monitor: ela muda junto, a cada alteração.'); }
  else toast('O navegador bloqueou a janela nova. Permita janelas pop-up para este site e tente de novo.'); });
function janelaTopo() {
  let t = $('#jtopo'); if (!t) { t = document.createElement('div'); t.id = 'jtopo'; $('#draw').before(t); }
  const m = multi() ? ` · módulo ${(p.mi || 0) + 1} de ${p.modulos.length}` : '';
  t.innerHTML = `<b>${esc(p.nome || 'Móvel')}</b> · ${nf(p.L / 10)} × ${nf(p.A / 10)} × ${nf(p.P / 10)} cm${m} <span class="jvivo">● ao vivo</span>${R.alertas.length ? ` <span class="jal">${R.alertas.length} aviso${R.alertas.length > 1 ? 's' : ''} em vermelho no app</span>` : ''}`;
  document.title = 'Desenho · ' + (p.nome || 'Móvel');
}
function janelaRecarregar() {
  const t = todos(); let id = null; try { id = localStorage.getItem(KEY_AT); } catch (e) { }
  if (JPIN && t[JPIN]) id = JPIN;
  const x = id && t[id]; if (!x) return;
  const mudouProj = !p || p.id !== x.id; p = x; if (mudouProj) { anterior = null; mudou = []; }
  if (p.modulos) carregarMod(p.mi || 0);
  atualizar(!mudouProj);
}
if (JANELA) {
  document.body.classList.add('janela');
  p = carregar(); if (p.modulos) carregarMod(p.mi || 0); preencher(); atualizar(false);
  let hj = 0; window.addEventListener('storage', e => { if (e.key !== KEY && e.key !== KEY_AT) return; clearTimeout(hj); hj = setTimeout(janelaRecarregar, 120); });
  window.addEventListener('resize', () => { clearTimeout(hj); hj = setTimeout(render, 150); });
} else {
p = carregar(); preencher(); atualizar(false);
if (!lerHash() && primeira) escolherModelo(true);
else setTimeout(lembrarCopia, 1500);
}
window.APPUI = { dialogo, comparar: () => cmpAbrir(), lojas: () => lojasAbrir(), medir: () => { const b = document.querySelector('[data-medir]'); if (b) b.click(); else toast('As medidas reais deste móvel já estão preenchidas.'); }, junto: () => { const cn = nomeCli(p); JSEL = null; juntarSobras(cn); }, temJunto: () => !!juntoDe(p) || doCliente(nomeCli(p)).length > 1, aba: a => { const b = document.querySelector(`#tabs [data-t=${a}]`); if (b) b.click(); } };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
}