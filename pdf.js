// Geração dos PDFs no navegador (jsPDF + autotable): pedido de orçamento e manual de montagem.
(function (root) {
'use strict';
const NAVY = [31, 42, 68], RED = [180, 35, 24], GRAY = [110, 110, 110];
// APP.ver = versão do app: trocar junto com V do sw.js
const APP = { nome: 'Construa seu Móvel em MDF', ver: '2026-12-20b', link: (root.APP_LINK || location.origin + location.pathname).replace(/\/index\.html$/, '/') };
const san = s => String(s == null ? '' : s).replace(/−/g, '-').replace(/→/g, '>').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[“”]/g, '"').replace(/<\/?b>/g, '');
const n = v => String(Math.round(v * 10) / 10).replace('.', ',');
const mmcm = (a, b) => `${n(a)} × ${n(b)} mm\n(${n(a / 10)} × ${n(b / 10)} cm)`;
// cores do móvel (caixa e frentes) para os textos
const CORS = o => MOVEL.coresDe(o), corDesc = (o, r) => { const s = MOVEL.corResumo(o, true); return r && r.pecas && !r.pecas.some(x => /^(frente|cav[GTHV])$/.test(x.cod)) ? s.replace(/, [^,]* nas frentes de gaveta/, '') : s; };   // sem gaveta à vista: não fala da cor da frente dela
const FITAC = r => r.fitaC || { [CORS(r.p.opt).caixa.txt]: r.fita };
const codigo = p => 'CSM-' + String(p.id || 'x').slice(-6).toUpperCase() + '-v' + p.versao;
const hoje = () => { const d = new Date(), z = v => String(v).padStart(2, '0'); return z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + z(d.getHours()) + 'h' + z(d.getMinutes()); };
let GERADO = '';   // data e hora em que o PDF foi gerado (a mesma em todas as páginas)

function qr(doc, txt, x, y, size) {
  const q = qrcode(0, 'M'); q.addData(txt); q.make();
  const c = q.getModuleCount(), m = size / c;
  doc.setFillColor(255, 255, 255); doc.rect(x - 1, y - 1, size + 2, size + 2, 'F');
  doc.setFillColor(0, 0, 0);
  for (let i = 0; i < c; i++) for (let j = 0; j < c; j++) if (q.isDark(i, j)) doc.rect(x + j * m, y + i * m, m + 0.02, m + 0.02, 'F');
}

function novo(titulo) {
  GERADO = hoje();
  const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  doc.setProperties({ title: titulo, creator: APP.nome });
  return doc;
}

function capa(doc, r, tipo, desc) {
  const p = r.p, W = 210;
  doc.setFillColor(...NAVY); doc.rect(0, 0, W, 46, 'F');
  doc.setFillColor(255, 255, 255); doc.roundedRect(14, 11, 24, 24, 3, 3, 'F');
  doc.setTextColor(...NAVY); doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.text('SUA', 26, 21, { align: 'center' }); doc.text('LOGO', 26, 26, { align: 'center' });
  doc.setTextColor(255, 255, 255); doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.text(APP.nome.toUpperCase(), 44, 17);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text(san(tipo), 44, 27);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(san(`Projeto v${p.versao} · gerado em ${GERADO} · app ${APP.ver} · status: ${p.status}`), 44, 34);
  doc.setFont('helvetica', 'bold'); doc.setTextColor(240, 200, 120); doc.text('Código ' + codigo(p) + (root.SEGURANCA ? ' · conferência nº ' + root.SEGURANCA.numero(r) : ''), 44, 39.5); doc.setFont('helvetica', 'normal');
  doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.text(san(p.nome), 14, 60);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.setTextColor(...GRAY);
  doc.text(san(r.mods ? `${r.nMods} módulos · ${p.ambiente}` : `${n(p.L / 10)} × ${n(p.A / 10)} × ${n(p.P / 10)} cm (largura × altura × profundidade) · ${p.ambiente}`), 14, 68);
  doc.setFontSize(10); doc.setTextColor(40, 40, 40);
  const dl = doc.splitTextToSize(san(desc), 182); doc.text(dl, 14, 77);
  const ab0 = DESENHO.DES.abertas; DESENHO.DES.abertas = false;
  const y0 = Math.max(88, 77 + dl.length * 4.6 + 4), h = DESENHO.pdf(doc, DESENHO.vistas(r), 14, y0, 182, 180 - y0);
  DESENHO.DES.abertas = ab0;
  let y = y0 + h + 6;
  // ficha
  const o = p.opt, ficha = [
    ['Material', (C => C.duas ? `MDF ${o.t} mm, ${C.lista.length} cores` : `MDF ${(C.caixa.nome || C.caixa.tipo).slice(0, 18)} ${o.t} mm`)(CORS(o))], ['Fita', `${o.fitaLarg} × ${n(o.fita)} mm`],
    ['Fundo', `${o.fundo.esp} mm ${o.fundo.tipo}`], ['Base', o.rodizio.usa ? `Rodízio ${n(o.rodizio.h / 10)} cm` : o.parede ? 'Na parede (aéreo)' : r.rp ? `Rodapé ${n(r.hRod / 10)} cm` : r.bs ? `Base solta ${n(r.bs.h / 10)} cm, toda fitada` : 'Direto no chão (base fitada)'],
    ['Gavetas', r.nGav ? `${r.nGav} ${(r.gav || []).every(g => g.andar && g.andar.interno) ? 'atrás das portas' : o.frentes}${o.corredica.amort ? ', amortecedor' : ''}` : 'Sem gavetas'], ['Tampo', r.bau ? `Tampa de baú, ${r.bau.abre === 'pistao' ? 'pistão' : 'compasso'}` : o.tamp.usa ? `Tamponamento ${o.tamp.esp} mm` : 'Tampo da caixa']];
  ficha.forEach((f, i) => {
    const cx = 14 + (i % 3) * 61, cy = y + Math.floor(i / 3) * 14;
    doc.setFillColor(243, 245, 249); doc.roundedRect(cx, cy, 58, 12, 2, 2, 'F');
    doc.setFontSize(7); doc.setTextColor(...GRAY); doc.text(san(f[0]).toUpperCase(), cx + 3, cy + 4.5);
    doc.setFontSize(9.5); doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.text(san(f[1]), cx + 3, cy + 9.5); doc.setFont('helvetica', 'normal');
  });
  y += 32;
  [['Profissional', p.prof], ['Cliente', p.cli]].forEach(([t, c], i) => {
    const cx = 14 + i * 92;
    doc.setDrawColor(210, 214, 222); doc.roundedRect(cx, y, 88, 30, 2, 2, 'S');
    doc.setFontSize(8); doc.setTextColor(...NAVY); doc.setFont('helvetica', 'bold'); doc.text(t.toUpperCase(), cx + 4, y + 6);
    doc.setFont('helvetica', 'normal'); doc.setTextColor(30, 30, 30); doc.setFontSize(9);
    [c.nome || '—', 'Telefone/WhatsApp: ' + (c.tel || '—'), 'E-mail: ' + (c.email || '—'), 'Cidade: ' + (c.cidade || '—')].forEach((l, k) => doc.text(san(l), cx + 4, y + 12 + k * 4.6));
  });
  // rodapé com QR
  doc.setFillColor(...NAVY); doc.rect(0, 262, W, 35, 'F');
  qr(doc, APP.link, 172, 266, 26);
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text('Gostou? Projete o seu.', 14, 276);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(san('Grátis, no navegador, sem cadastro: ' + APP.link), 14, 284);
  doc.setTextColor(0, 0, 0);
}

function faixas(doc, tipo, nome, cod, naoCortar) {
  const tot = doc.getNumberOfPages();
  const capaCheia = !/junto/.test(tipo);   // a capa tem o QR code embaixo: a faixa vai logo abaixo do título
  if (naoCortar) for (let i = 1; i <= tot; i++) {   // medidas reais ainda não preenchidas: o aviso vai em todas as páginas
    doc.setPage(i); const y = i === 1 && capaCheia ? 46 : 291.5; doc.setFillColor(...RED); doc.rect(0, y, 210, 5.5, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text(san(naoCortar), 105, y + 3.9, { align: 'center' }); }
  for (let i = 2; i <= tot; i++) {
    doc.setPage(i);
    doc.setFillColor(...NAVY); doc.rect(0, 0, 210, 9, 'F');
    doc.setTextColor(255, 255, 255); doc.setFontSize(8); doc.setFont('helvetica', 'bold'); doc.text(APP.nome, 14, 6);
    doc.setFont('helvetica', 'normal'); doc.text(san(nome + (cod ? ' · ' + cod : '') + ' · ' + tipo), 196, 6, { align: 'right' });
    doc.setTextColor(...GRAY); doc.setFontSize(7); doc.text(san(APP.link + ' · ' + (cod || '') + ' · gerado em ' + (GERADO || hoje()) + ' · app ' + APP.ver + ' · página ' + i + ' de ' + tot), 14, 290);
  }
  doc.setTextColor(0, 0, 0);
}

// medidas reais (Klaus 22/12): sem elas o pedido só serve para orçar; com elas, a loja vê com que chapa e corrediça a conta foi feita
const NAO_CORTAR = 'SÓ PARA ORÇAR. NÃO CORTAR: falta preencher as medidas reais no app';
const semMedida = r => MOVEL.medidasOk(r.p, r) ? '' : NAO_CORTAR;
const n2 = v => String(Math.round(v * 100) / 100).replace('.', ',');
function medidasPdf(c, r) {
  if (semMedida(r)) return c.box('SÓ PARA ORÇAR. NÃO CORTAR.', 'As medidas deste pedido usam a espessura de tabela da chapa e da corrediça. Antes do corte, o cliente mede a chapa e a corrediça de verdade, preenche "Medidas reais" no app e manda o pedido final, sem esta faixa vermelha.', [253, 241, 240], RED);
  if (!r.p.medidas) return; const L = MOVEL.medirCampos(r.p, r).filter(m => !m.txt || m.val);
  c.box('MEDIDAS REAIS CONFERIDAS:', L.map(m => `${m.nome}: ${m.txt ? m.val : n2(m.val) + ' mm'}`).join('; ') + '. As peças foram calculadas com esses números. Se a chapa que vai para a serra tiver mais de 0,3 mm de diferença, pare e avise o cliente.', [230, 245, 234], [30, 123, 60]);
}

// plano de corte desenhado: uma chapa por bloco, peças coloridas com o Nº
function corPdf(id) { const h = MOVEL.matiz(id); const f = k => { const a = 0.6 * Math.min(0.82, 1 - 0.82); const kk = (k + h / 30) % 12; return Math.round(255 * (0.82 - a * Math.max(-1, Math.min(kk - 3, 9 - kk, 1)))); }; return [f(0), f(8), f(4)]; }
function planoPdf(c, r, op) {
  op = op || {};
  const doc = c.doc, CH = r.chapas.ch || MOVEL.CHAPA;
  c.h3('Plano de corte (estimativa, chapa de ' + MOVEL.mmChapa(CH) + ')');
  c.p('Cada cor é uma peça (Nº da tabela). Cinza com tracejado verde = sobra; as sobras (S1, S2...) estão na lista abaixo de cada chapa. Medidas de corte em mm. A loja pode fazer outro plano no programa dela; este serve para saber quantas chapas comprar.', { fs: 8.5 });
  let kS = 0; const uteis = ch => (ch.sobras || []).filter(q => Math.min(q.w, q.h) >= 60);
  r.chapas.forEach(e => e.chapas.forEach((ch, i) => {
    const Wm = ch.meia ? CH.L / 2 : CH.L, s = 182 / CH.L, w = Wm * s, hh = CH.C * s;
    c.need(hh + 10);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text(san(`MDF ${e.esp} mm${e.cor ? ' ' + e.cor : ''}, ${ch.meia ? 'meia chapa' : 'chapa ' + (i + 1)} - aproveitamento de ${ch.aprov}%`), 14, c.y + 4); c.y += 6;
    doc.setFillColor(227, 229, 232); doc.setDrawColor(80, 80, 80); doc.setLineWidth(0.3); doc.rect(14, c.y, w, hh, 'FD');
    ch.pecas.forEach(q => { const x = 14 + q.x * s, y = c.y + q.y * s, qw = q.w * s, qh = q.h * s;
      doc.setFillColor(...corPdf(q.id)); doc.setDrawColor(50, 50, 50); doc.setLineWidth(0.2); doc.rect(x, y, qw, qh, 'FD');
      const m = Math.min(qw, qh); if (m > 2.2) { const emPe = qh > qw * 1.2 && qw < 12, comp = emPe ? qh : qw; doc.setFont('helvetica', 'bold'); doc.setTextColor(20, 20, 20); let fs = Math.max(4.5, Math.min(9, m * 1.5)); doc.setFontSize(fs); fs = Math.max(4, Math.min(fs, fs * (comp - 1) / doc.getTextWidth(q.id))); doc.setFontSize(fs);
        if (emPe) doc.text(q.id, x + qw / 2 + fs * 0.12, y + qh / 2 + doc.getTextWidth(q.id) / 2, { angle: 90 }); else doc.text(q.id, x + qw / 2, y + qh / 2 + (m > 12 ? -0.5 : fs * 0.12), { align: 'center' });
        if (m > 12) { doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.text(`${n(q.w)} x ${n(q.h)}`, x + qw / 2, y + qh / 2 + 3.2, { align: 'center' }); } } });
    const let1 = uteis(ch).map(q => ({ q, l: 'S' + (++kS) }));
    doc.setDrawColor(30, 123, 60); doc.setLineWidth(0.35); doc.setLineDash([1.2, 0.8]); (ch.sobras || []).forEach(q => doc.rect(14 + q.x * s + 0.4, c.y + q.y * s + 0.4, q.w * s - 0.8, q.h * s - 0.8)); doc.setLineDash([]);
    let1.forEach(({ q, l }) => { const rr = Math.max(1.8, Math.min(4, Math.min(q.w, q.h) * s / 2 - 0.5)), cx = 14 + (q.x + q.w / 2) * s, cy = c.y + (q.y + q.h / 2) * s; doc.setFillColor(30, 123, 60); doc.circle(cx, cy, rr, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(rr * 3.2); doc.text(l, cx, cy + rr * 0.42, { align: 'center' }); doc.setTextColor(0, 0, 0); });
    ch._let = let1;
    if (e.veio !== undefined ? e.veio : r.chapas.veio) { doc.setDrawColor(138, 90, 43); doc.setLineWidth(0.5); const yy = c.y + hh + 3; doc.line(14 + w - 40, yy, 14 + w - 4, yy); doc.line(14 + w - 7, yy - 1.5, 14 + w - 4, yy); doc.line(14 + w - 7, yy + 1.5, 14 + w - 4, yy); doc.setFontSize(7.5); doc.setTextColor(138, 90, 43); doc.text('sentido do veio', 14 + w - 42, yy + 1, { align: 'right' }); doc.setTextColor(0, 0, 0); c.y += 4; }
    c.y += hh + 4;
    if (op.moveis) c.p('Móveis desta chapa: ' + op.moveis(ch) + '.', { fs: 8.5, b: true });
    if (ch._let.length) c.p('Sobras desta chapa: ' + ch._let.map(({ q, l }) => `${l}) ${n(Math.round(Math.max(q.w, q.h)))} x ${n(Math.round(Math.min(q.w, q.h)))} mm, ${MOVEL.usoSobra(q.w, q.h)}`).join('; ') + '.', { fs: 8 }); delete ch._let;
  }));
  (C => C.lista.forEach(cc => c.p(cc.tipo === 'Branco' ? `MDF ${cc.txt}: pergunte se a loja vende meia chapa ou só o pedaço usado. Se comprar inteira, peça as sobras cortadas nas medidas acima.` : `MDF ${cc.txt}: a loja costuma vender só a chapa inteira. A sobra é sua: peça para cortar nas medidas acima e levar junto.`, { fs: 8 })))(op.cores ? { lista: op.cores } : CORS(r.p.opt));
}

// plano junto (Klaus 23/12): todo documento de um móvel só diz que a conta é de um móvel e onde está a quantidade final. J vem do app: { letra, n, cod, cli }
const codJunto = (nome, ps) => 'CLI-' + String(nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z]/g, '').slice(0, 6).toUpperCase() + '-' + ps.map(x => String(x.id || '').slice(-3).toUpperCase()).join('');
function juntoPdf(c, r, J, tipo) {
  if (!J) return; const q = r.pecas.reduce((s, x) => s + x.qtd, 0), ex = r.pecas[0].id, doc = `"Plano de corte junto" (código ${J.cod})`;
  if (tipo === 'loja') c.box('QUANTIDADE DE 1 MÓVEL SÓ.', `Este pedido tem as ${q} peças de um móvel. O cliente tem ${J.n} móveis que podem ser cortados juntos. Se a loja recebeu também o ${doc}, use só ele: estas peças já estão lá, com a letra ${J.letra} na frente (${ex} = ${J.letra}-${ex}). Não corte pelos dois.`, [255, 243, 205], [224, 168, 0]);
  else if (tipo === 'manual') c.box(`ESTE É O MÓVEL ${J.letra}.`, `As quantidades deste manual são de 1 móvel (${q} peças). Se os ${J.n} móveis foram cortados juntos, separe as peças com a letra ${J.letra} na etiqueta: ${J.letra}-${ex} é a peça ${ex} deste manual. A quantidade final dos ${J.n} móveis está no PDF ${doc}.`, [255, 243, 205], [224, 168, 0]);
  else c.box('QUANTIDADE DE 1 MÓVEL SÓ.', `Este documento conta as ${q} peças de um móvel. Para cortar os ${J.n} móveis de ${J.cli} numa compra só, a quantidade final está no PDF ${doc}, e é só ele que vai para a loja. Nele, este é o móvel ${J.letra} (${ex} = ${J.letra}-${ex}). Para cortar separado, mande o "Pedido para a loja" de cada móvel. Nunca mande os dois: a loja pode cortar em dobro.`, [255, 243, 205], [224, 168, 0]);
}

// cursor de texto simples com quebra de página
function cursor(doc) {
  const c = { y: 16, doc };
  c.need = h => { if (c.y + h > 282) { doc.addPage(); c.y = 16; } };
  c.h2 = (t, cor) => { c.need(14); c.y += 3; doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); doc.setTextColor(...(cor || NAVY)); doc.text(san(t), 14, c.y + 4); c.y += 8; doc.setTextColor(0, 0, 0); };
  c.h3 = t => { c.need(10); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(30, 30, 30); doc.text(san(t), 14, c.y + 4); c.y += 6.5; };
  c.p = (t, o) => {
    o = o || {}; const fs = o.fs || 9.5, w = o.w || 182, x = o.x || 14;
    doc.setFont('helvetica', o.b ? 'bold' : 'normal'); doc.setFontSize(fs);
    const lines = doc.splitTextToSize(san(t), w), lh = fs * 0.42;
    c.need(lines.length * lh + 1);
    doc.setTextColor(...(o.cor || [25, 25, 25])); doc.text(lines, x, c.y + lh); c.y += lines.length * lh + (o.after == null ? 2 : o.after); doc.setTextColor(0, 0, 0);
  };
  c.box = (titulo, t, fill, borda) => {
    doc.setFontSize(9.2); const lh = 3.9; let tw = 0, lines;
    titulo = titulo ? san(titulo) : '';
    if (titulo) { doc.setFont('helvetica', 'bold'); tw = doc.getTextWidth(titulo + ' '); doc.setFont('helvetica', 'normal'); }
    const txt = san(t), w1 = doc.splitTextToSize(txt, 174 - tw), first = w1[0] || '';
    const resto = txt.slice(first.length).trim();
    lines = [first].concat(resto ? doc.splitTextToSize(resto, 174) : []);
    const h = lines.length * lh + 4;
    c.need(h + 2);
    doc.setFillColor(...fill); doc.setDrawColor(...borda); doc.setLineWidth(0.3); doc.roundedRect(14, c.y, 182, h, 1.5, 1.5, 'FD');
    doc.setTextColor(25, 25, 25);
    if (titulo) { doc.setFont('helvetica', 'bold'); doc.text(titulo, 18, c.y + 2 + lh); doc.setFont('helvetica', 'normal'); }
    doc.setFont('helvetica', 'normal'); doc.text(lines[0], 18 + tw, c.y + 2 + lh); if (lines.length > 1) doc.text(lines.slice(1), 18, c.y + 2 + 2 * lh);
    c.y += h + 2.5;
  };
  c.lista = (itens, num) => itens.forEach((t, i) => {
    doc.setFontSize(9.5); const pre = num ? (i + 1) + '. ' : '• ', lines = doc.splitTextToSize(san(t), 172), lh = 4;
    c.need(lines.length * lh + 1); doc.setFont('helvetica', 'bold'); doc.text(pre, 16, c.y + lh); doc.setFont('helvetica', 'normal'); doc.text(lines, 22, c.y + lh); c.y += lines.length * lh + 1.2;
  });
  c.check = t => { doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); const lines = doc.splitTextToSize(san(t), 172); c.need(lines.length * 4 + 1); doc.setDrawColor(60, 60, 60); doc.rect(15, c.y + 1, 3, 3); doc.text(lines, 21, c.y + 4); c.y += lines.length * 4 + 1.5; };
  c.tab = (head, body, widths, opts) => {
    doc.autoTable(Object.assign({ startY: c.y, head: [head.map(san)], body: body.map(r => r.map(san)), margin: { left: 14, right: 14, top: 14 }, rowPageBreak: 'avoid', styles: { font: 'helvetica', fontSize: 8.3, cellPadding: 1.5, valign: 'middle' }, headStyles: { fillColor: [232, 232, 232], textColor: 20 }, columnStyles: Object.fromEntries(widths.map((w, i) => [i, { cellWidth: w }])), theme: 'grid' }, opts || {}));
    c.y = doc.lastAutoTable.finalY + 4;
  };
  c.fig = (fig, maxH) => { DESENHO.arrumar(fig, Math.min(182 / (fig.w - fig.x0), (maxH || 70) / (fig.h - fig.y0))); const W = fig.w - fig.x0, H = fig.h - fig.y0, s = Math.min(182 / W, (maxH || 70) / H); c.need(H * s + 8); c.y += 4; DESENHO.pdf(doc, fig, 14, c.y, 182, maxH || 70); c.y += H * s + 4; };
  return c;
}

function tabelaPecas(c, r, marca) {
  c.tab(['Nº', 'Peça', 'Medida final', 'Medida de corte', 'Esp.', 'Qtd', 'Cor', 'Fita'],
    r.pecas.map(x => [x.id, x.nome + (marca ? marca(x.id) : ''), mmcm(x.L, x.C), mmcm(x.cL, x.cC), x.esp, x.qtd, x.corTxt || r.p.opt.cor, x.fitaTxt]), [11, 52, 24, 26, 11, 10, 18, 30]);
}

function pedido(r, J) {
  const p = r.p, o = p.opt, doc = novo('Pedido de orçamento: ' + p.nome);
  capa(doc, r, 'Pedido completo (construtor)', `Referência de quem vai construir: medidas finais e de corte, avisos e o que fazer em caso de divergência. Para a loja, envie o Pedido para a loja, com o mesmo código. ${descricao(r)}`);
  doc.addPage(); const c = cursor(doc);
  c.h2('Pedido de orçamento completo: versão do construtor');
  c.box('Este documento é a sua referência.', `Ele tem as duas medidas (final e de corte), os avisos e o que fazer em caso de divergência. Para a loja, envie o "Pedido para a loja", que é curto e só tem o necessário para cortar e orçar. Os dois têm o mesmo código: ${codigo(p)}. Nunca misture documentos com códigos diferentes. Se a loja pedir as medidas de corte, envie a tabela de peças deste documento.`, [234, 241, 251], [21, 101, 192]);
  c.p(`Móvel pronto: ${n(p.L / 10)} cm de largura × ${n(p.A / 10)} cm de altura${o.rodizio.usa ? ' (com rodízio de ' + n(o.rodizio.h / 10) + ' cm)' : r.rp ? ' (com rodapé de ' + n(r.hRod / 10) + ' cm)' : r.bs ? ' (sobre uma base solta de ' + n(r.bs.h / 10) + ' cm)' : ''} × ${n(p.P / 10)} cm de profundidade. MDF ${corDesc(o, r)}.`);
  if (lojasLinha(p)) c.p(lojasLinha(p) + (ferrOutra(p) ? ' Leve o pedido de ferragens para a loja ' + ferrOutra(p) + ' e confira se as marcas são as mesmas da ficha (corrediça, perfil, rodízio).' : ''), { fs: 9 });
  juntoPdf(c, r, J); medidasPdf(c, r);
  const RC = recados(r); recadosPdf(c, RC);
  // ATENÇÃO
  c.h2('ATENÇÃO NA HORA DA COMPRA', RED);
  c.p('Estas peças compradas definem medidas do móvel. Confira cada uma antes de cortar.', { fs: 8.5 });
  doc.autoTable({ startY: c.y, head: [['Item', 'Medida usada no projeto', 'Confira na hora da compra', 'Se for diferente, faça assim']], body: TEXTOS.atencao(r).map(x => x.map(san)), margin: { left: 14, right: 14 },
    styles: { fontSize: 7.8, cellPadding: 1.5, lineColor: [231, 180, 174], lineWidth: 0.2, fillColor: [253, 241, 240] }, headStyles: { fillColor: RED, textColor: 255 }, columnStyles: { 0: { cellWidth: 24, fontStyle: 'bold' }, 1: { cellWidth: 42 }, 2: { cellWidth: 44 }, 3: { cellWidth: 72 } }, theme: 'grid' });
  c.y = doc.lastAutoTable.finalY + 3;
  c.box('Se alguma medida for diferente, siga nesta ordem:', TEXTOS.DIVERGENCIA.map((t, i) => (i + 1) + '. ' + t).join(' '), [253, 241, 240], RED);
  c.h2('Desenho do móvel (medidas em mm)'); figAberta(c, r, 80);
  c.box('Como ler as medidas.', 'Todas em milímetros, sempre lado maior × lado menor. Medida final = peça pronta, já com a fita. Medida de corte = medida de serrar, com a fita de ' + n(o.fita) + ' mm já descontada (' + n(o.fita) + ' mm por borda fitada). Use UMA das duas colunas, para não descontar a fita duas vezes. Na coluna Fita: + = um lado maior fitado, - = um lado menor fitado (ex.: ++ -- = 4 bordas).', [255, 243, 205], [224, 168, 0]);
  c.h2('1. Peças'); tabelaPecas(c, r, marcaRec(RC)); gabNota(c, r);
  tabChapas(c, r); c.p('A loja faz o plano de corte no programa dela. O desenho de cada chapa está no fim deste item 2.' + (r.chapas.veio ? ' Veio da madeira respeitado: as peças não giram e o veio fica no sentido do lado maior de cada peça.' : ''));
  c.h2('2. Fita de borda');
  const ft = []; let tot = 0;
  const FC = FITAC(r); Object.keys(FC).forEach(cn => { const fit = FC[cn]; Object.keys(fit).forEach(l => Object.keys(fit[l]).forEach(e => { ft.push([`${cn} ${l} × ${n(o.fita)} mm`, `Peças de ${e} mm (${r.pecas.filter(x => x.esp == e && x.fitaMm && (!r.fitaC || x.corTxt === cn)).map(x => x.id).join(', ')})`, n(fit[l][e] / 1000) + ' m']); tot += fit[l][e]; })); });
  ft.push(['', 'Total, com 5 cm de sobra por borda', n(tot / 1000) + ' m']); c.tab(['Fita', 'Onde', 'Metragem'], ft, [45, 107, 30]);
  c.p('Rolos (de 20 m e 50 m, os mais vendidos): ' + Object.keys(FC).flatMap(cn => Object.keys(FC[cn]).map(l => { let m = 0; Object.keys(FC[cn][l]).forEach(e => m += FC[cn][l][e]); return `fita ${cn} ${l} mm: ${MOVEL.rolosFita(m).txt}`; })).join('; ') + '. Se a loja vende por metro, compre só os metros.', { fs: 8.5 });
  planoPdf(c, r);
  let sec = 3;
  if (r.nGav && o.puxador.tipo === 'perfil') {
    c.h2(`${sec++}. Frentes com perfil puxador de alumínio (atenção)`);
    c.box('', `As frentes ${r.idDe('frente')} são em MDF de 18 mm porque o perfil puxador é para chapa de 18 mm. Elas levam fita nos 4 lados. A altura da chapa já desconta o perfil: ${o.puxador.h} mm acima da chapa (padrão do app, tipo SP0046). Se o cliente comprar outro perfil, a frente muda: confirmar antes de cortar.`, [255, 243, 205], [224, 168, 0]);
  }
  if ((r.mods || [r]).some(m => m.nGav || m.nPor) && o.puxador.tipo === 'passante') {
    const pa = n((o.puxador.pas || 20) / 10);
    c.h2(`${sec++}. Puxador passante (atenção)`);
    c.box('', `Não há puxador comprado: ${o.parede ? 'a porta de baixo passa ' + pa + ' cm da caixa, para baixo' : 'a frente de cima passa ' + pa + ' cm da caixa, para cima'}, e a borda dela é o puxador. Entre frentes empilhadas fica uma fresta de ${pa} cm para os dedos. As medidas das portas e das frentes já contam isso: corte como está na lista. A altura do móvel é a mesma do projeto.${o.tamp && o.tamp.usa && !o.parede ? ' O tamponamento fica 3 cm atrás da frente da caixa.' : ''}`, [255, 243, 205], [224, 168, 0]);
  }
  if (temCava(r)) {
    c.need(90); c.h2(`${sec++}. Puxador cava reto (atenção)`);
    c.box('', txtCava(r), [255, 243, 205], [224, 168, 0]);
    (r.mods || [r]).some(rm => figC(c, rm));
  }
  (r.mods || [r]).forEach(rm => { if (rm.forno && rm.emb) { c.need(90); c.h2(`${sec++}. Usinagem no fundo ${rm.idDe('fundo')} (vista pela face de trás)${rm.mod ? ' - ' + rm.mod.nome : ''}`); c.fig(DESENHO.FIGS.fundo(rm), 75); c.p(`Recorte da grelha: ${o.grelha.L} × ${o.grelha.A} mm, ${rm.nCol > 1 ? 'a ' + n(rm.usin.gx) + ' mm da borda esquerda (vista de trás)' : 'centralizado'}, a 40 mm da borda de cima. Furo do plugue: Ø80 mm, a ${n(rm.usin.px)} mm da borda esquerda (vista de trás) e a ${n(rm.forno.y0 - rm.t + 80)} mm de baixo.`); } });
  (r.mods || [r]).forEach(rm => { if (rm.nPor) { c.need(80); c.h2(`${sec++}. Usinagem: furos das dobradiças nas portas ${rm.idDe('porta')}${rm.mod ? ' - ' + rm.mod.nome : ''}`); c.lista(txtPortas(rm)); c.fig(DESENHO.FIGS.porta(rm, 0), 60); } });
  if (rasgoPdf(c, r, sec)) sec++;
  if (ledPdf(c, r, sec)) sec++;
  c.h2(`${sec++}. Ferragens`);
  c.tab(['Item', 'Qtd', 'Especificação'], r.ferragens.map(f => [f.item, f.qtd + (f.un ? ' ' + f.un : ''), f.esp]), [70, 26, 86]);
  c.p('Quantidades de ferragens com cerca de 10% de reserva. Este pedido não traz preços: a loja preenche o orçamento.', { fs: 8.5 });
  { const V = MOVEL.verificar(r), S = SEGURANCA.conferir(r), nf = V.falhas.length + S.falhas.length; c.h2(`${sec++}. Trava de segurança`);
    c.p(nf ? `ATENÇÃO: ${nf} problema(s). Não corte antes de corrigir.` : `O app montou o móvel peça por peça, mediu e comparou com os manuais das ferragens: ${V.total + S.total} medidas, tudo certo. Antes de cortar, confira se a conferência nº ${SEGURANCA.numero(r)} é a mesma que aparece na tela do app. Se for diferente, o móvel mudou depois deste PDF: não corte.`, { fs: 9 });
    c.tab(['Conferência', 'Resultado', 'O que foi medido'], S.grupos.map(g => [g.nome, g.falhas.length ? 'NÃO PASSOU' : 'Passou', g.falhas.length ? g.falhas[0] : g.medi.slice(0, 3).join('; ')]), [44, 24, 114]);
    if (S.avisos.length) c.box('', 'Confirme antes de cortar: ' + S.avisos.join(' '), [255, 243, 205], [224, 168, 0]); }
  { const Q = PROVA.provar(r); c.h2(`${sec++}. Prova real do corte`);
    c.p(Q.ok ? `O app montou o móvel usando só as ${Q.pecas} peças do plano de corte, já com a fita, ${semMedida(r) ? 'na medida de tabela da chapa e das ferragens' : 'com as medidas reais da chapa e das ferragens'}. O móvel fecha.` : 'ATENÇÃO: o móvel não fecha com as peças do plano de corte. Não corte antes de corrigir.', { fs: 9 });
    c.tab(['Prova', 'Resultado', 'O que foi medido'], Q.grupos.map(g => [g.nome, g.falhas.length ? 'NÃO PASSOU' : 'Passou', g.falhas.length ? g.falhas[0] : g.medi.slice(0, 3).join('; ') || g.oque]), [44, 24, 114]);
    if (Q.arredonda.length) c.p(`Peças que precisam do tamanho exato: ${Q.arredonda.map(x => x.id).join(', ')}. Veja os recados em vermelho no começo.`, { fs: 9, b: true }); }
  c.h2(`${sec++}. Em caso de dúvida ou divergência`); c.lista(TEXTOS.DUVIDA_LOJA, true);
  faixas(doc, 'pedido completo (construtor)', p.nome, codigo(p), semMedida(r));
  return doc;
}

// puxador cava reto (Klaus 22/12): aviso para a loja e desenho em corte
const temCava = r => r.pecas.some(x => /^cav/.test(x.cod || ''));
function txtCava(r) { const o = r.p.opt, cv = MOVEL.cavaDe(o), ids = r.pecas.filter(x => /^cav/.test(x.cod || '')).map(x => x.id);
  return `Não há puxador comprado nem usinagem: a cava é reta, sem inclinação, feita com as peças ${ids.join(', ')}, cortadas em esquadro. As medidas das portas e das frentes já descontam a abertura de ${n(cv.h)} mm: corte como está na lista. Elas levam a fita indicada na lista, passada na máquina. Se a máquina da loja não pegar tira de ${n(cv.tira)} mm de largura, avise antes de cortar: no app, em Puxador > Editar, dá para usar tira mais larga.`; }
// rasgo do fundo da gaveta (Klaus 23/12): uma linha por peça que leva o canal
function rasgoPdf(c, r, sec, L) {
  const l = r.pecas.filter(x => x.rasgo), rm = (r.mods || [r]).find(m => m.pecas.some(x => x.rasgo)); if (!l.length || !rm) return false;
  c.need(100); c.h2(`${sec}. Usinagem: rasgo para o fundo das gavetas${L ? ' - móvel ' + L : ''}`);
  c.tab(['Nº', 'Peça', 'Qtd', 'Largura × fundura do rasgo', 'Da borda de baixo até o rasgo', 'Comprimento do rasgo'], l.map(x => [(L ? L + '-' : '') + x.id, x.nome + (x.modulo ? ' [' + x.modulo + ']' : ''), x.qtd, `${n(x.rasgo.larg)} × ${n(x.rasgo.prof)} mm`, n(x.rasgo.y) + ' mm', `${n(x.rasgo.comp)} mm, de ponta a ponta`]), [12, 58, 12, 34, 34, 32]);
  c.p(`Rasgo reto numa face só, a de dentro da gaveta. ${l.some(x => x.cod !== 'cavT') ? 'Nas laterais, na frente interna e na traseira, a borda de baixo é a que não tem fita. ' : ''}${l.some(x => x.cod === 'cavT') ? 'Na frente larga, marque a borda de baixo a lápis antes de fazer o rasgo. ' : ''}O rasgo é 0,5 mm mais largo que a chapa do fundo: teste com um pedaço dela na primeira peça. O fundo entra ${n(rm.gavs[0].fg.prof - 1)} mm, e a medida dele já conta isso.`, { fs: 8.5 });
  c.fig(DESENHO.FIGS.fundoGav(rm), 58);
  return true;
}
// rasgo do LED (Klaus 24/12): uma linha por peça
function ledPdf(c, r, sec, L) {
  const l = r.pecas.filter(x => x.led), rm = (r.mods || [r]).find(m => m.pecas.some(x => x.led && !x.led.fio)); if (!l.length || !rm) return false;
  c.need(100); c.h2(`${sec}. Usinagem: rasgo para o LED de embutir${L ? ' - móvel ' + L : ''}`);
  c.tab(['Nº', 'Peça', 'Qtd', 'Largura × fundura', 'Face do rasgo', 'Da borda até o rasgo', 'Comprimento'], l.map(x => [(L ? L + '-' : '') + x.id, x.nome.replace(/ \((com rasgo|com canal)[^)]*\)/, '') + (x.modulo ? ' [' + x.modulo + ']' : ''), x.qtd, `${n(x.led.larg)} × ${n(x.led.prof)} mm`, x.led.face, `${n(x.led.y)} mm da borda ${x.led.borda}`, `${n(x.led.comp)} mm`]), [12, 44, 10, 26, 32, 34, 24]);
  c.p('Rasgo reto numa face só, de ponta a ponta. Nas peças com fita só na frente, a borda de trás é a que não tem fita. Teste com um pedaço do perfil de LED na primeira peça: ele entra com a mão e fica rente. No fundo, o canal é só para passar os fios.', { fs: 8.5 });
  c.fig(DESENHO.FIGS.led(rm), 45);
  return true;
}
function figC(c, rm) { let ok = false; ['gav', 'porta'].forEach(k => { const f = DESENHO.FIGS.cava(rm, k); if (f) { c.fig(f, 58); ok = true; } }); return ok; }
function ONDE(r, x) {
  r = x._r || r; const o = r.p.opt;
  return ({ lat: 'Lados do móvel', tampo: r.td ? 'Em cima, entre as laterais' : 'Em cima, sobre as laterais', bauT: 'Em cima: a tampa que abre para cima (dobradiças atrás)', bauF: 'Na frente do baú, em pé entre as laterais', base: r.lb ? 'Embaixo das laterais, de ponta a ponta (igual ao tampo)' : 'Embaixo, entre as laterais', fundo: r.emb ? 'Atrás, entre laterais, tampo e base' : 'Atrás, por fora da caixa',
    foFun: 'Por dentro, encostado no fundo da caixa: é o primeiro forro a entrar', foLat: 'Por dentro, encostado nas laterais, de cima a baixo', foHor: 'Por dentro, em cima da base e embaixo do tampo, entre os forros das laterais',
    prat: 'Entre os andares', gfi: 'Frente da gaveta interna, atrás da porta', tira: 'Na frente, entre o módulo de cima e o teto', rodape: 'Embaixo da base, entre as laterais, recuada', rodapeT: 'Embaixo da base, atrás, entre as laterais', bsF: 'Base solta (no chão, embaixo do móvel): frente, por fora', bsT: 'Base solta: trás, por fora (lado da parede)', bsLE: 'Base solta: lateral esquerda, entre a frente e a trás', bsLD: 'Base solta: lateral direita, entre a frente e a trás', bsTr: 'Base solta: travessas por dentro, a cada 30 cm no máximo', gil: 'Lados da caixa do gaveteiro interno (montada fora do móvel)', git: 'Em cima e embaixo da caixa do gaveteiro interno, entre as laterais dela', gtf: 'Tiras de cima e de baixo do gaveteiro interno, na frente', gtt: 'Tiras de cima e de baixo do gaveteiro interno, atrás', gpr: 'Apoiada em cima do gaveteiro interno, de lateral a lateral', gef: 'Em pé, entre a lateral do móvel e o gaveteiro, 10 cm para dentro (fecha o espaço da dobradiça)', get: 'Em pé, entre a lateral do móvel e o gaveteiro, atrás', gab: 'Ferramenta: gabarito para pôr as corrediças (não vai no móvel)', gabt: 'Ferramenta: taco colado na ponta do gabarito (não vai no móvel)', gabp: 'Ferramenta: gabarito para furar os pinos das prateleiras (não vai no móvel)', porta: 'Na frente do vão, com dobradiças', pint: 'Dentro do vão (prateleira solta ou fixa)', dcol: 'Em pé, entre as colunas (da base ao tampo)', div: 'Entre as gavetas', frente: o.frentes === 'embutidas' ? 'No vão da gaveta' : 'Na frente da gaveta, por fora', glat: 'Lados das gavetas',
    cavT: 'Na frente da caixa da gaveta, por fora das laterais: fecha a cava', cavG: 'Entre a caixa da gaveta e a frente: abre o espaço dos dedos', cavH: 'Fixa no móvel, deitada, em cima de cada gaveta, rente à frente da caixa', cavV: 'Fixa no móvel, em pé em cima da tira deitada: fecha o vão da cava', cavC: 'Atrás da porta, perto da borda da cava', cavF: 'Atrás do calço da porta: fecha a cava por dentro',
    gfr: /^Traseira/.test(x.nome) ? 'Atrás da caixa da gaveta, entre as laterais' : 'Frente e traseira da caixa da gaveta. A frente que aparece vai por fora, depois', gfun: ({ rasgo: 'Fundo de cada gaveta, encaixado no rasgo', entre: 'Fundo de cada gaveta, entre as laterais' })[MOVEL.fundoGavDe(o).fix] || 'Embaixo de cada gaveta, por fora das laterais', tamp: (m => !m.tm ? '' : `Por cima de tudo. A caixa tem ${n(m.cx.L)} × ${n(m.cx.P)}; ele tem ${n(m.tm.L)} × ${n(m.tm.P)}`)(MOVEL.medidasFora(r)) })[x.cod] || '';
}
function BORDAS(r, x) {
  r = x._r || r;
  if (!x.mais && !x.menos) return 'Nenhuma';
  if (x.mais === 2 && x.menos === 2) return 'As 4 bordas';
  const o = r.p.opt, ond = {
    lat: [o.costas ? 'frente e trás' : 'frente', r.td && !o._acima && !o.tamp.usa ? (x.menos === 2 ? 'em cima e embaixo' : 'em cima') : 'embaixo'], base: [o.costas ? 'frente e trás' : 'frente', r.lb ? 'lados' : ''], tampo: [o.costas ? 'frente e trás' : 'frente', 'lados'],
    cavG: ['o lado da cava', ''], cavH: ['frente', ''], cavV: ['em cima', ''], cavC: ['', ''], bauF: ['em cima', ''], prat: ['frente', ''], tira: ['', 'pontas'], gil: ['frente', ''], git: ['frente', ''], gtf: ['frente', ''], gpr: ['frente', ''], pint: ['frente', ''], dcol: ['frente', ''], div: ['frente', 'frente'], glat: ['em cima', ''], gfr: ['em cima', ''], fundo: ['', ''] }[x.cod] || ['', ''];
  const lado = x.cod === 'div' ? 1 : 0; // a frente da divisória pode ser o lado maior ou o menor
  const parte = (q, med, i) => q ? `${q} lado${q > 1 ? 's' : ''} de ${n(med)}${ond[i] ? ' (' + ond[i] + ')' : ''}` : '';
  return [parte(x.mais, x.L, 0), parte(x.menos, x.C, lado)].filter(Boolean).join(' + ');
}
function portasDe(r, x) { return (r.portas || []).filter(d => { const w = d.wc || d.w; return w === x.L && d.h === x.C || w === x.C && d.h === x.L; }); }
function txtPortas(r) {
  const g = {}; (r.portas || []).forEach(d => { const k = (d.wc || d.w) + 'x' + d.h; (g[k] = g[k] || { d, e: 0, dr: 0 }); d.lado === 'esq' ? g[k].e++ : g[k].dr++; });
  return Object.values(g).map(({ d, e, dr }) => `Porta ${n(d.wc || d.w)} × ${n(d.h)} mm: ${d.nd} furos de 35 mm (12 mm de fundo), centro a 22 mm da borda da dobradiça e a ${d.dy.map(n).join(', ')} mm da borda de baixo. ${e ? e + ' com dobradiça à esquerda' : ''}${e && dr ? ' e ' : ''}${dr ? dr + ' com dobradiça à direita' : ''} (olhando a porta pela frente).`);
}
// medida de cada gaveta e de cada vão (Klaus 22/12)
function tabMedidas(c, r) {
  const m = MOVEL.medidasDentro(r), x = (a, b) => n(a) + ' × ' + n(b);
  if (m.gav.length) { c.h3('Medida de cada gaveta (mm)'); c.tab(['Gaveta', 'Frente: largura × altura', 'Por dentro: largura × profundidade × altura'], m.gav.map(g => [g.nome, g.frente ? (g.id ? g.id + ': ' : '') + x(...g.frente) : 'sem frente própria', x(g.dentro[0], g.dentro[1]) + ' × ' + n(g.dentro[2])]), [62, 50, 70]); }
  if (m.vaos.length) { c.h3('Medida livre de cada vão (mm)'); c.tab(['Vão', 'Largura × altura livre'], m.vaos.map(v => [v.nome, x(v.larg, v.alt)]), [112, 70]); }
}
function figAberta(c, r, h) {
  const ab0 = DESENHO.DES.abertas; DESENHO.DES.abertas = false; c.fig(DESENHO.vistas(r), h);
  if ((r.portas && r.portas.length) || (r.altas && r.altas.length)) { c.p('Com as portas abertas (o que fica por dentro):', { b: true, after: 1 }); DESENHO.DES.abertas = true; c.fig(DESENHO.vistas(r), h); }
  DESENHO.DES.abertas = ab0; tabMedidas(c, r);
}
function USIN(r, x) {
  r = x._r || r;
  if (x.cod === 'lat' && r.recorte) return `Recorte de ${n(r.recorte.h)} × ${n(r.recorte.e)} mm no canto de baixo, atrás (rodapé da casa)`;
  if (x.cod === 'gfi') return 'Furo de 35 mm no meio, a 30 mm da borda de cima (serve de puxador)';
  if (x.cod === 'porta') { const ps = portasDe(r, x); if (!ps.length) return '-'; const e = ps.filter(d => d.lado === 'esq').length; return `Furo de caneco Ø35 (${ps[0].nd} por porta): ${e ? e + ' à esq.' : ''}${e && ps.length - e ? ', ' : ''}${ps.length - e ? (ps.length - e) + ' à dir.' : ''}`; }
  if (x.led) return `${x.led.fio ? 'Canal dos fios' : 'Rasgo do LED'}: ${n(x.led.larg)} × ${n(x.led.prof)} mm, a ${n(x.led.y)} mm da borda ${x.led.borda}`;
  if (x.cod === 'fundo' && r.forno && r.emb) return `Recorte da grelha ${r.p.opt.grelha.L} × ${r.p.opt.grelha.A} e furo Ø80 (ver pedido)`;
  return '-';
}

// lojas do projeto: chapas e ferragens podem ser de lojas diferentes (cada uma com as marcas dela)
function lojasLinha(p) { const L = p.lojas || {}, a = L.chapas && L.chapas.nome, b = L.ferragens && L.ferragens.nome; if (!a && !b) return ''; return a && b && a === b ? `Loja: ${a} (chapas, corte, fita e ferragens).` : `Loja das chapas, do corte e da fita: ${a || 'a definir'}. Loja das ferragens: ${b || 'a definir'}.`; }
const ferrOutra = p => { const L = p.lojas || {}; return L.chapas && L.ferragens && L.chapas.id !== L.ferragens.id ? L.ferragens.nome : ''; };
// RECADOS PARA A LOJA (Klaus 25/12): o pedido vai pelo WhatsApp e o atendente cadastra sozinho, sem o marceneiro do lado. Tudo o que ele precisa saber além da lista fica numa tabela
// no começo de todo documento que vai para a loja, na mensagem e na tela. Cada recado: id, peças, o que fazer e o motivo, em português simples. L = letra do móvel no plano junto.
function recados(r, L) {
  const o = r.p.opt, l = [], ids = f => r.pecas.filter(f).map(x => x.id), Q = PROVA.provar(r), ex = Q.arredonda || [], pec = k => r.pecas.find(x => x.id === k), add = (id, i, faz, pq) => { if (i.length || !Array.isArray(i)) l.push({ id, ids: Array.isArray(i) ? i : [], alvo: Array.isArray(i) ? i.join(', ') : i, faz, pq }); };
  if (ex.length && ex.length <= 4) ex.forEach(x => { const q = PROVA.recado(x), y = pec(x.id), nm = q.peca.replace(/^P\d+, /, ''); add('exato', [x.id], `TAMANHO EXATO. ${nm.charAt(0).toUpperCase() + nm.slice(1)}: medida de corte ${q.medida}${y.mais + y.menos ? ` (pronta, com a fita: ${n(y.L)} × ${n(y.C)} mm)` : ''}. Não arredonde. ${q.inteiro}`, PROVA.PORQUE); });
  else if (ex.length) { const i = ex.filter(x => x.int && [x.cL, x.cC].some((v, k) => Math.abs(Math.round(v) - x.int[k]) > 0.04)); add('exato', ex.map(x => x.id), `TAMANHO EXATO. Corte estas peças com o número depois da vírgula, como está na lista. Não arredonde. Se a máquina só aceita número inteiro, ${i.length ? 'use: ' + i.map(x => `${x.id} com ${x.int[0]} × ${x.int[1]} mm de corte`).join('; ') + '.' : 'avise antes de cortar.'}`, 'Elas entram justas entre outras peças: maior, não entra; menor, fica uma fresta.'); }
  add('gaveta', ids(x => /^(gfr|cavT)$/.test(x.cod)), 'NÃO CORTAR MAIOR que a medida da lista, nem meio milímetro.', 'Essa medida dá a largura da gaveta. Se sair maior, a gaveta prende na corrediça.');
  add('baseFora', ids(x => x.cod === 'base' && (x._r || r).lb), 'NÃO IGUALE com as bases das caixas de baixo: esta base é mais larga, com a largura toda da caixa, e leva fita também nas 2 pontas, como o tampo.', 'Ela fica embaixo das laterais e aparece nos lados. As laterais dessa caixa já estão mais curtas na lista.');
  if (r.chapas.veio) add('veio', 'Peças amadeiradas', 'NÃO GIRE no plano de corte: o veio fica no sentido do lado maior da peça, que é a primeira medida da lista.', 'Peça girada fica com o desenho da madeira atravessado.');
  const us = ids(x => x.rasgo || x.led || x.cod === 'fundo' && (x._r || r).forno && (x._r || r).emb); add('usin', us, 'FAZER O RASGO OU O RECORTE, além do corte e da fita. O desenho e as medidas estão no PDF, em "Usinagem".', 'Se a loja não faz, avise antes de cortar: o app muda o projeto.');
  if ((r.p.corte || {}).furos === 'sim') add('furos', ids(x => x.cod === 'porta'), 'FURAR para as dobradiças de caneco de 35 mm. As medidas estão no PDF, em "Usinagem".', 'O cliente combinou a furação com a loja.');
  if (o.puxador.tipo === 'perfil' && o.puxador.pos === 'lado' && (r.portas || []).length) add('perfil', r.idDe('porta'), `A largura da lista já desconta ${o.puxador.h} mm do perfil puxador, que vai em pé, na borda do lado oposto à dobradiça. Não desconte de novo.`, 'O perfil ocupa esse espaço.');
  if (r.nGav && o.puxador.tipo === 'perfil') add('perfil18', r.idDe('frente'), 'MDF de 18 mm. Não troque a espessura.', 'O perfil puxador de alumínio é para chapa de 18 mm.');
  if (temCava(r)) add('cava', ids(x => /^cav/.test(x.cod || '')), 'Puxador cava reto. ' + txtCava(r), 'São tiras estreitas: confirme se a máquina passa a fita nelas.');
  if (L) l.forEach(x => { ['alvo', 'faz'].forEach(k => x[k] = x[k].replace(/\bP(?=\d)/g, L + '-P')); x.L = L; if (!x.ids.length && x.id === 'veio') x.alvo += ` do móvel ${L}`; });
  return l;
}
function recadosPdf(c, l) {
  if (!l.length) return; c.h2('RECADOS PARA QUEM VAI CADASTRAR E CORTAR', RED);
  c.p(`Leia antes de digitar as peças no programa de corte. ${l.length > 1 ? `São ${l.length} recados.` : 'É 1 recado.'} Dúvida: fale com o contato acima antes de cortar.`, { fs: 9 });
  c.tab(['', 'Peças', 'O que fazer', 'Por quê'], l.map((x, i) => [i + 1, x.alvo, x.faz, x.pq]), [8, 28, 90, 56], { styles: { font: 'helvetica', fontSize: 8.6, cellPadding: 1.7, valign: 'middle', lineColor: [231, 180, 174], lineWidth: 0.2, fillColor: [253, 241, 240] }, headStyles: { fillColor: RED, textColor: 255 }, columnStyles: { 0: { cellWidth: 8, fontStyle: 'bold' }, 1: { cellWidth: 28, fontStyle: 'bold' }, 2: { cellWidth: 90 }, 3: { cellWidth: 56 } } });
}
// na lista de peças: em que recado ela está
const marcaRec = l => id => { const k = l.map((x, i) => x.ids.includes(id) ? i + 1 : 0).filter(Boolean); return k.length ? ` (ver recado ${k.join(' e ')})` : ''; };
// o mesmo, para a mensagem do WhatsApp ou do e-mail
const recadosMsg = l => l.length ? `\n\nAntes de cadastrar as peças, veja ${l.length > 1 ? `estes ${l.length} recados` : 'este recado'} (também ${l.length > 1 ? 'estão' : 'está'} no PDF):\n` + l.map((x, i) => `${i + 1}. ${x.alvo}: ${x.faz} ${x.pq}`).join('\n') : '';
// usinagem que a loja faz (recorte da grelha, furos das dobradiças, rasgo do fundo): a mesma no pedido de um móvel e no plano junto (L = letra do móvel)
function usinLoja(c, r, sec, L) {
  const p = r.p, o = p.opt, mv = L ? ' - móvel ' + L : '', cod = t => L ? String(t).replace(/\bP(?=\d)/g, L + '-P') : t;
  (r.mods || [r]).forEach(rm => { if (rm.forno && rm.emb) { c.need(85); c.h2(`${sec++}. Usinagem: só na peça ${cod(rm.idDe('fundo'))} (vista pela face de trás)${rm.mod ? ' - ' + rm.mod.nome : ''}${mv}`); c.fig(DESENHO.FIGS.fundo(rm), 70); c.p(`Recorte da grelha: ${o.grelha.L} × ${o.grelha.A} mm (confirmar pela grelha comprada), ${rm.nCol > 1 ? 'a ' + n(rm.usin.gx) + ' mm da borda esquerda (vista de trás)' : 'centralizado'}, a 40 mm da borda de cima. Furo de 80 mm: centro a ${n(rm.usin.px)} mm da borda esquerda (vista de trás) e a ${n(rm.forno.y0 - rm.t + 80)} mm de baixo.`); } });
  (r.mods || [r]).forEach(rm => { if (rm.nPor) { c.need(80); c.h2(`${sec++}. Usinagem: furos das dobradiças nas portas ${cod(rm.idDe('porta'))}${rm.mod ? ' - ' + rm.mod.nome : ''}${mv}`); c.lista(txtPortas(rm)); c.fig(DESENHO.FIGS.porta(rm, 0), 60); c.p(({ sim: 'Furação por conta da loja: peço incluir no orçamento.', nao: 'Não precisa furar: o cliente faz em casa com broca de 35 mm (ver manual). Os desenhos são só referência.' })[(p.corte || {}).furos] || 'Se a loja não fizer a furação, o cliente faz em casa com broca de 35 mm (ver manual).', { fs: 8.5 }); } });
  if (rasgoPdf(c, r, sec, L)) { sec++; if ((p.corte || {}).rasgo !== 'sim') c.p('Se a loja não faz este rasgo, avise antes de cortar: o app troca a forma de prender o fundo e refaz as medidas das gavetas.', { fs: 8.5, b: true }); }
  if (ledPdf(c, r, sec, L)) { sec++; if ((p.corte || {}).rasgo !== 'sim') c.p('Se a loja não faz este rasgo, avise antes de cortar: no app, dá para trocar pelo LED de sobrepor, sem rasgo.', { fs: 8.5, b: true }); }
  return sec;
}
function loja(r, J) {
  const p = r.p, o = p.opt, doc = novo('Pedido para a loja: ' + p.nome), cod = codigo(p);
  capa(doc, r, 'Pedido para a loja', `Pedido de orçamento sem preços: a loja faz o plano de corte e o orçamento. ${descricao(r)}`);
  doc.addPage(); const c = cursor(doc);
  c.h2('Pedido para a loja: corte, fita e ferragens');
  c.tab(['Código do pedido', 'Versão', 'Data', 'Cliente', 'Contato para dúvidas'], [[cod, 'v' + p.versao, hoje(), (p.cli.nome || '-') + (p.cli.tel ? ' · ' + p.cli.tel : ''), (p.prof.nome || p.cli.nome || '-') + (p.prof.tel ? ' · ' + p.prof.tel : '')]], [36, 16, 22, 52, 56]);
  c.box('', `Orçar e cortar as peças abaixo em MDF ${corDesc(o, r)}, com fita ${o.fitaLarg} × ${n(o.fita)} mm da mesma cor de cada peça${CORS(o).duas ? ' (a cor de cada peça está na coluna Cor)' : ''}. Este pedido tem o mesmo código do pedido completo do cliente (${cod}). Se receber outro pedido deste móvel com código diferente, confirme com o cliente qual vale.`, [234, 241, 251], [21, 101, 192]);
  juntoPdf(c, r, J, 'loja'); medidasPdf(c, r);
  const RC = recados(r), marca = marcaRec(RC); recadosPdf(c, RC);
  if (lojasLinha(p)) c.p(lojasLinha(p) + ' As medidas do projeto seguem as marcas dessas lojas.', { fs: 9 });
  c.h2('1. Peças');
  const corte = (p.corte || {}).desconta === 'nao';   // Ficha da loja: o programa dela não desconta a fita, então o pedido já sai descontado
  if (corte) c.p('Medidas de CORTE, já com a fita descontada (lado maior × lado menor, em mm). Não desconte a fita de novo. Fita: + = um lado maior fitado, - = um lado menor fitado (ex.: ++ -- = 4 bordas).', { fs: 8.5, b: true });
  else c.p(`Medidas da peça pronta, já com a fita (lado maior × lado menor, em mm). Desconte a fita no corte (${n(o.fita)} mm por borda fitada). Fita: + = um lado maior fitado, - = um lado menor fitado (ex.: ++ -- = 4 bordas).`, { fs: 8.5 });
  const usin = r.mods ? r.mods.some(m => m.forno && m.emb) : r.forno && r.emb;
  c.tab(['Nº', 'Peça', corte ? 'Medida de corte (sem a fita)' : 'Medida pronta (com fita)', 'Esp. (mm)', 'Qtd', 'Cor', 'Fita'], r.pecas.map(x => [x.id, x.nome + (x.modulo ? ' [' + x.modulo + ']' : '') + (x.cod === 'fundo' && (x._r || r).forno && (x._r || r).emb ? ' (usinagem, ver item 3)' : '') + marca(x.id), corte ? mmcm(x.cL, x.cC) : mmcm(x.L, x.C), x.esp, x.qtd, x.corTxt || o.cor, x.fitaTxt]), [12, 58, 34, 16, 12, 28, 22]);
  tabChapas(c, r);
  if (r.chapas.veio) c.box('VEIO DA MADEIRA:', 'MDF amadeirado. Não girar as peças no plano de corte: o veio deve ficar no sentido do lado maior de cada peça (a primeira medida da tabela). Gabaritos (ferramenta) podem girar.', [255, 243, 205], [224, 168, 0]);
  c.h2('2. Fita de borda');
  let tot = 0; const ft = [];
  const FC2 = FITAC(r); Object.keys(FC2).forEach(cn => Object.keys(FC2[cn]).forEach(l => { let m = 0; Object.keys(FC2[cn][l]).forEach(e => m += FC2[cn][l][e]); tot += m; ft.push([`${cn} ${l} × ${n(o.fita)} mm`, n(m / 1000) + ' m (com 5 cm de sobra por borda)', MOVEL.rolosFita(m).txt]); }));
  c.tab(['Fita', 'Metragem', 'Ou em rolos'], ft, [70, 62, 50]);
  let sec = 3;
  sec = usinLoja(c, r, sec);
  c.h2(`${sec++}. ${ferrOutra(p) ? 'Ferragens (compradas em ' + ferrOutra(p) + ': só para referência, não orçar)' : 'Ferragens para orçar'}`);
  c.tab(['Item', 'Qtd', 'Especificação'], r.ferragens.map(f => [f.item, f.qtd + (f.un ? ' ' + f.un : ''), f.esp]), [70, 26, 86]);
  c.h2(`${sec++}. Observações`);
  const obs = []; if (RC.length) obs.push('Leia também os recados em vermelho no começo deste pedido.');
  obs.push('Não troque medida, espessura, cor ou fita sem falar com o cliente: qualquer mudança gera uma nova versão do pedido, com outro código.', 'Ao entregar, o cliente confere cada peça com a trena (até 1 mm de diferença é aceito; frente interna e traseira da gaveta não podem vir maiores).');
  c.lista(obs);
  faixas(doc, 'pedido para a loja', p.nome, cod, semMedida(r));
  return doc;
}

function descricao(r) {
  if (r.mods) return `${r.p.nome}: conjunto de ${r.nMods} módulos em MDF ${corDesc(r.p.opt, r)} de ${r.p.opt.t} mm. ` + r.mods.map(m => `${m.mod.nome}${m.mod.qtd > 1 ? ' (' + m.mod.qtd + ' iguais)' : ''}: ${n(m.p.L / 10)} × ${n(m.p.A / 10)} × ${n(m.p.P / 10)} cm`).join('; ') + (r.p.kit ? '. São caixas soltas: cada uma é presa sozinha na parede, na posição que você escolher.' : '. Cada módulo é uma caixa própria; no fim, os módulos são unidos com parafusos por dentro.');
  const p = r.p, o = p.opt, cols = r.colunas || [{ andares: r.andares }], partes = cols.map((k, c) => (cols.length > 1 ? `coluna ${c + 1}: ` : '') + k.andares.map(a => MOVEL.nomeAndar(a, r.gav.find(g => g.andar === a))).join(' + '));
  return `${p.nome}: ${CORS(o).duas ? `MDF de ${o.t} mm (${corDesc(o, r)})` : `caixa em MDF ${CORS(o).caixa.txt} de ${o.t} mm`}, ${cols.length > 1 ? cols.length + ' colunas (' + partes.join('; ') + ')' : partes[0]} (de baixo para cima)${o.tamp.usa ? ', com tamponamento de ' + o.tamp.esp + ' mm por cima' : ''}${o.rodizio.usa ? ', sobre rodízios' : ''}. Montagem com parafusos${r.emb && !r.forro ? ' e cadeirinhas' : ''}.`;
}

// aviso do bônus: os gabaritos (moldes) de montagem que o app coloca na lista de corte
function gabNota(c, r) {
  const g = r.pecas.filter(x => /^gab/.test(x.cod || ''));
  if (!g.length) return;
  c.box('Bônus do app: gabaritos de montagem inclusos', `O app Construa seu Móvel já colocou na lista de corte os gabaritos (moldes) em MDF para a montagem: ${g.map(x => x.id + ' ' + x.nome.replace(' (ferramenta)', '')).join(', ')}. Eles saem da sobra da chapa, sem custo a mais, e deixam ${[g.some(x => x.cod === 'gab') ? 'as corrediças na altura certa e iguais dos dois lados' : '', g.some(x => x.cod === 'gabp') ? 'os furos dos pinos das prateleiras na mesma altura' : ''].filter(Boolean).join(' e ')}, sem precisar medir. Não fazem parte do móvel: guarde para o próximo.`, [234, 246, 236], [30, 123, 60]);
}
// Folha da vidraçaria (Klaus 24/12): as portas de vidro não entram no corte do MDF; a vidraçaria faz pela medida da caixa pronta
function vidro(r) {
  const p = r.p, vs = r.vidros || [], doc = novo('Folha da vidraçaria: ' + p.nome), c = cursor(doc), cod = codigo(p);
  doc.setFillColor(...NAVY); doc.rect(0, 0, 210, 22, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(san('Folha da vidraçaria: portas de vidro'), 14, 11);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(san(`${p.nome} · projeto ${cod} · gerado em ${GERADO} · app ${APP.ver}`), 14, 17.5); doc.setTextColor(0, 0, 0); c.y = 27;
  c.box('Use para orçar.', 'Só mande fazer depois da caixa de MDF montada e medida. Anote a medida real na coluna da direita: é ela que vale.', [253, 241, 240], RED);
  c.h2('1. Portas');
  c.tab(['Porta', 'Módulo', 'Largura × altura da porta pronta', 'Dobradiça (olhando de frente)', 'Altura das dobradiças, da borda de baixo', 'Medida conferida na caixa pronta'], vs.map((d, i) => ['V' + (i + 1), d.modulo || p.nome, `${n(d.w)} × ${n(d.h)} mm`, `à ${d.lado === 'esq' ? 'esquerda' : 'direita'}, ${d.nd} peças, ${d.dob}`, d.dy.map(n).join(', ') + ' mm', '_______ × _______']), [14, 34, 36, 34, 36, 28]);
  const kg = vs.reduce((s, d) => Math.max(s, d.w * d.h / 1e6 * 10 * 1.15), 0);
  c.h2('2. Como é cada porta');
  c.lista(['A medida da tabela é a da porta pronta, com a moldura. A vidraçaria desconta a moldura para achar a medida do vidro.', 'Vidro temperado incolor de 4 mm, ou o que a vidraçaria indicar para essa altura.', 'Moldura de alumínio fina, com cerca de 2 cm. A cor é escolhida com o cliente.', `Peso de cada porta: até cerca de ${Math.ceil(kg)} kg. Confira se as dobradiças aguentam.`, 'Dobradiças próprias para moldura de alumínio, do modelo que a vidraçaria usa, com o calço delas.', r.p.opt.puxador.tipo === 'nenhum' ? 'Sem puxador: a porta abre com fecho toque. Confirme se a moldura aceita.' : 'Puxador: combine com o cliente.', 'Fresta de 3 mm entre as 2 portas.']);
  c.h2('3. Onde elas ficam'); { const ab = DESENHO.DES.abertas; DESENHO.DES.abertas = false; c.fig(DESENHO.vistas(r), 88); DESENHO.DES.abertas = ab; }
  c.h2('4. Perguntas para a vidraçaria');
  ['Qual a altura máxima da porta nessa moldura?', 'Quantas dobradiças ela pede nessa altura?', 'A furação da dobradiça já vem feita na moldura?', 'Vocês vão medir no local? Qual o prazo?'].forEach(c.check);
  faixas(doc, 'folha da vidraçaria', p.nome, cod, '');
  return doc;
}
function manual(r, J) {
  const p = r.p, o = p.opt, doc = novo('Manual de montagem: ' + p.nome);
  capa(doc, r, 'Manual de montagem', 'Passo a passo para montar em casa, escrito para quem nunca montou um móvel. ' + descricao(r));
  doc.addPage(); const c = cursor(doc);
  c.h2('1. Antes de começar');
  c.h3('Segurança (leia com um adulto)'); c.lista(TEXTOS.SEGURANCA);
  c.h3('Quanto tempo leva'); c.p(TEXTOS.esforco(r).frase + ' ' + TEXTOS.TEMPO.replace(/^Um dia inteiro \(6 a 8 horas\) para quem monta pela primeira vez\. /, ''));
  c.h3('Palavras que aparecem no manual'); c.tab(['Palavra', 'O que é'], TEXTOS.GLOSSARIO, [40, 142]);
  c.h3('As 5 técnicas que você vai repetir em todo o móvel');
  c.p('Treine cada uma numa sobra de MDF antes de usar nas peças de verdade.');
  TEXTOS.TECNICAS.forEach(([t, it]) => { c.p(t, { b: true, after: 1 }); c.lista(it, true); });
  c.h3('Como organizar as peças'); c.lista(TEXTOS.ORGANIZAR);
  c.h3('Como ler os desenhos'); c.p(TEXTOS.LER);
  c.h2('2. Confira as peças, ferragens e ferramentas');
  juntoPdf(c, r, J, 'manual'); figAberta(c, r, 70);
  c.p('Faça esta conferência assim que receber as peças, de preferência ainda na loja. Peça por peça:', { after: 1 });
  c.lista(['Quantidade: conte as peças de cada número (coluna Qtd).',
    'Medida: meça os dois lados com a trena. Tem que dar a medida final da tabela (já com a fita). Até 1 mm de diferença é normal.',
    'Espessura: meça a borda, como na coluna Esp.',
    'Cor e faces: a cor é a pedida e as duas faces estão sem riscos, manchas ou cantos lascados.',
    'Fita: as bordas com fita são as da coluna "Bordas com fita" e a fita está bem colada, sem pontas soltas.',
    'Usinagem: se a peça tem recorte ou furo, confira o lugar com o desenho do pedido.',
    'Marque: cole a etiqueta da peça (documento 7 do app) ou escreva o código (P01, P02...) em fita crepe, e marque o quadradinho da linha. Se a etiqueta vier com letra na frente (A-P01), a letra é o móvel e o resto é o mesmo código.'], true);
  c.p('Na coluna Fita: + = um lado maior fitado, - = um lado menor fitado. Medidas sempre lado maior × lado menor, em mm.', { fs: 8, cor: GRAY });
  c.tab(['OK', 'Nº', 'Peça e onde vai', 'Medida final', 'Esp.', 'Qtd', 'Cor', 'Fita', 'Bordas com fita', 'Usinagem'],
    r.pecas.map(x => ['[  ]', x.id, x.nome + (x.modulo ? ' [' + x.modulo + ']' : '') + '\n' + ONDE(r, x), mmcm(x.L, x.C), x.esp, x.qtd, x.corTxt || o.cor, x.fitaTxt, BORDAS(r, x), USIN(r, x)]), [9, 10, 38, 19, 9, 8, 14, 12, 34, 29], { styles: { fontSize: 7.6, cellPadding: 1.2, valign: 'middle' } });
  const comp = [];
  if (o.rodizio.usa) comp.push(`rodízio com ${o.rodizio.h} mm do chão até a placa`);
  if (r.nGav && o.puxador.tipo === 'perfil') comp.push(`perfil puxador que sobe ${o.puxador.h} mm acima da chapa e encaixa em MDF 18 mm`);
  r.gav.forEach((g, i) => { if (i === 0) comp.push(`corrediça de ${g.cor} mm`); });
  if (r.forno) comp.push(`forno de ${n(r.forno.fL / 10)} × ${n(r.forno.fA / 10)} × ${n(r.forno.fP / 10)} cm`);
  gabNota(c, r);
  if (comp.length) c.box('Confira também as peças compradas que definem medidas:', comp.join('; ') + '. Se alguma for diferente, pare: corrija no app pelo botão Editar antes de montar, porque as medidas das peças mudam.', [255, 243, 205], [224, 168, 0]);
  c.tab(['OK', 'Ferragem', 'Qtd'], r.ferragens.map(f => ['[  ]', f.item, f.qtd + (f.un ? ' ' + f.un : '')]), [12, 140, 30]);
  c.p('Ferramentas e materiais de apoio: parafusadeira com bateria carregada, brocas de 2,5, 3 e 8 mm, broca escareadora, ponteira Phillips, trena, esquadro, lápis, grampos, fita crepe, fita dupla face, calços de 2 mm, sobras de MDF para calço, cola branca, pano úmido, óculos de proteção' + (r.forno ? ', serra tico-tico e serra copo de 80 mm (com um adulto)' : '') + (r.nGav && o.puxador.tipo === 'perfil' ? ', arco de serra e lima' : '') + '.');
  c.h2('3. Montagem, passo a passo');
  c.p('Legenda dos desenhos: ponto vermelho = parafuso nas chapas · quadrado azul = cadeirinha · ponto laranja = parafuso de ferragem.', { fs: 8.5, cor: GRAY });
  let iP = 0;
  (r.mods || [r]).forEach(rm => {
  if (r.mods) { c.need(50); c.h2(`Módulo: ${rm.mod.nome}${rm.mod.qtd > 1 ? ` (monte ${rm.mod.qtd} iguais)` : ''}`); c.p(`Caixa de ${n(rm.p.L / 10)} × ${n(rm.p.A / 10)} × ${n(rm.p.P / 10)} cm. Use só as peças marcadas [${rm.mod.nome}] na tabela.${rm.mod.qtd > 1 ? ' Monte um módulo inteiro, confira, e só depois monte o próximo igual.' : ''}`); }
  TEXTOS.passos(rm).forEach(s => passoPdf(s, rm));
  });
  function passoPdf(s, r) {
    const i = iP++;
    c.need(40);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(...NAVY); doc.text(san(`Passo ${i + 1}: ${s.t}`), 14, c.y + 5); c.y += 7;
    c.p(s.tp, { fs: 8.5, cor: GRAY, after: 1 });
    c.box('Você vai usar:', s.usa, [234, 242, 252], [160, 190, 230]);
    c.p('Como fazer', { b: true, after: 1 }); c.lista(s.sub, true);
    [s.fig, s.fig2].filter(Boolean).forEach(q => { const [fn, fa] = String(q).split(':'), f = DESENHO.FIGS[fn] && DESENHO.FIGS[fn](r, fa); if (f) c.fig(f, 62); });
    if (s.at) c.box('Atenção:', s.at, [255, 243, 205], [224, 168, 0]);
    if (s.se) c.box('? Se der errado ou tiver dúvida:', s.se, [232, 241, 251], [21, 101, 192]);
    if (s.conf) c.box('Confira:', s.conf, [234, 246, 236], [140, 199, 154]);
    c.y += 2;
  }
  if (p.estante) { c.h2('Juntar tudo na sala'); TEXTOS.juntarEstante(r).forEach(s => passoPdf(s, r)); }
  else if (r.mods && !p.kit) {
    c.need(60); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.setTextColor(...NAVY); doc.text(san(`Passo ${++iP}: Juntar os módulos`), 14, c.y + 5); c.y += 7;
    c.p('30 min · 2 pessoas', { fs: 8.5, cor: GRAY, after: 1 });
    c.box('Você vai usar:', 'Os módulos montados, parafusos 4,0 × 25, parafusadeira, broca de 3 mm, grampos, nível.', [234, 242, 252], [160, 190, 230]);
    c.p('Como fazer', { b: true, after: 1 });
    const pl = p.pilha && p.pilha.pe ? p.pilha : null, pw = p.parede && p.parede.L ? p.parede : null, ordem = r.layout ? r.niveis.map((m, i) => 'andar ' + (i + 1)).join(', depois ') + ' (o nome de cada módulo diz as portas e o andar)' : r.mods.map(m => m.mod.nome).join(', depois ');
    const tira = r.pecas.find(x => x.cod === 'tira'), cmf = v => String(Math.round(v) / 10).replace('.', ',');
    c.lista([
      'Leve cada módulo separado até o lugar final, com as portas desmontadas. Assim eles passam por portas, corredores e elevador.',
      pl ? `Antes de tudo, meça o pé-direito em 3 pontos (esquerda, meio e direita). O projeto usa ${cmf(pl.pe)} cm. Se der menos em algum ponto, pare e corrija a altura pelo app antes de montar.` : 'Confira o chão com o nível. Se não for plano, calce os módulos de baixo.',
      pw ? `Marque na parede onde fica cada torre de portas: ${r.nPil || r.mods[0].mod.qtd} de ${cmf(r.mods[0].p.L)} cm, começando a ${cmf((pw.L - (r.nPil || r.mods[0].mod.qtd) * r.mods[0].p.L) / 2)} cm do canto.${r.layout ? ' Siga a ordem dos nomes: Portas 1-2 à esquerda, depois 3-4, depois 5-6.' : ''}` : 'Coloque os módulos de baixo lado a lado, encostados.',
      p.lado ? `Da esquerda para a direita, a ordem é: ${ordem}. Encoste um no outro, com as frentes rentes, e acerte o nível.` : `Empilhe de baixo para cima nesta ordem: ${ordem}. Cada um fica rente na frente e nos lados com o de baixo. Acerte o nível e a frente (as frentes ficam rentes).`,
      'Prenda os vizinhos com grampos. Por dentro, faça 3 furos-piloto atravessando as duas laterais encostadas (a 10 cm de cima, no meio e a 10 cm de baixo) e parafuse com 4,0 × 25.' + (p.lado ? ' Conte essas medidas na lateral mais baixa das duas.' : ''),
      ...(p.lado ? ['Prenda as 2 torres mais altas na parede com uma cantoneira em cima, atrás (parafuso 5 × 60 e bucha 8 mm na parede, parafuso 3,5 × 14 no tampo). Assim a estante não tomba se uma criança subir.'] : []),
      ...(p.lado ? [] : ['Por dentro do módulo de cima, parafuse a base dele no tampo do de baixo: 2 parafusos 4,0 × 25 de cada lado, a 5 cm da frente e de trás.']),
      ...(tira ? [`Tira de fechamento (${tira.id}): coloque em pé sobre o tampo do módulo de cima, na mesma linha da frente das portas, e prenda por trás com as cadeirinhas no tampo. Deixe 3 mm de fresta entre a tira e as portas, igual à fresta entre as portas.`] : pl ? [`${pl.folga ? `Sobra uma fresta de ${cmf(pl.folga)} cm até o teto` : 'Em cima sobra só a fresta que você deixou ao medir'}. Ela pode ficar aberta ou ser fechada com silicone da cor do móvel.`] : []),
      ...(r.altas && r.altas.length ? (() => { const pa = r.pecas.find(x => x.modulo === 'Portas altas'), d = r.altas[0]; return [`Portas altas (${pa ? pa.id : ''}): cada uma tem ${d.nd} furos de caneco de 35 mm, a 22 mm da borda da dobradiça e a ${d.dy.map(x => String(x).replace('.', ',')).join(', ')} mm da borda de baixo da porta. Pode pedir para a loja furar.`, ...(d.cavS ? [`Puxador cava reto: antes de pendurar, deite cada porta alta com a face de dentro para cima e prenda as tiras com fita dupla face, na borda do lado que abre (oposto à dobradiça). ${TEXTOS.cavaPorta(d, TEXTOS.idTira(r.pecas)).map((s, i) => `${i + 1}º módulo, de baixo para cima: ${s}.`).join(' ')} Entre as tiras de um módulo e as do outro fica um intervalo, para não bater na junção. Fure com broca de 3 mm (fita crepe a ${2 * r.mods[0].t + 8} mm) e parafuse 4,0 × ${r.mods[0].fix.compCav} por dentro, a cada 15 cm.`] : []), `Com os módulos já unidos, apoie a porta alta na frente deles, com a borda de baixo ${String(Math.abs(d.y)).replace('.', ',')} mm ${d.y >= 0 ? 'acima' : 'abaixo'} da parte de baixo da caixa do módulo de baixo${r.mods[0].rp ? ' (a porta não cobre o rodapé)' : ''}. Use um calço dessa medida. Marque nas laterais a altura de cada dobradiça e parafuse os calços ali: alguns ficam no módulo de baixo e outros no de cima, tudo bem.`, 'Encaixe as dobradiças nos calços. Entre a porta alta e a porta de cima fica uma fresta de 3 mm.']; })() : []),
      ...(p.lado ? [] : ['Por último, coloque as portas de volta e regule as dobradiças até ficar uma fresta igual de 3 mm entre todas as portas, em cima, embaixo e no meio.'])], true);
    c.box('Atenção:', 'O parafuso de 25 mm é o máximo para unir duas chapas de 15 mm. Um maior atravessa e aparece do outro lado.', [255, 243, 205], [224, 168, 0]);
    c.box('? Se der errado ou tiver dúvida:', 'Se as frentes não ficarem rentes, solte os grampos, calce o módulo mais baixo e aperte de novo. Se o chão não for plano, calce por baixo antes de unir.', [232, 241, 251], [21, 101, 192]);
    c.box('Confira:', 'Os módulos estão firmes entre si, as frentes rentes' + (p.lado ? '.' : ' e as portas abrem sem bater uma na outra.'), [234, 246, 236], [140, 199, 154]);
  }
  c.h2('4. Conferência final'); TEXTOS.conferenciaFinal(r).forEach(t => c.check(t));
  c.h2('5. Em caso de dúvida ou se algo der errado');
  c.p('Em qualquer dúvida, faça nesta ordem:', { b: true }); c.lista(TEXTOS.DUVIDA_GERAL, true);
  c.h3('Problemas comuns e como resolver'); c.tab(['Problema', 'O que fazer, passo a passo'], TEXTOS.PROBLEMAS, [48, 134]);
  faixas(doc, 'manual de montagem', p.nome, codigo(p), semMedida(r) ? 'MEDIDAS AINDA DE TABELA: preencha as medidas reais no app e gere este manual de novo antes de montar' : '');
  return doc;
}

// Contrato simples com recibo. Os valores são do profissional: o app não sugere preço.
function contrato(r) {
  const p = r.p, o = p.opt, k = p.contrato || {}, cod = codigo(p), doc = novo('Contrato e recibo: ' + p.nome), c = cursor(doc);
  const pr = p.prof || {}, cl = p.cli || {}, L = '______________________';
  const din = v => v ? 'R$ ' + v : 'R$ ' + L;
  doc.setFillColor(...NAVY); doc.rect(0, 0, 210, 22, 'F'); doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(san('Contrato de fabricação de móvel e recibo'), 14, 11);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(san(`Projeto ${cod} · versão v${p.versao} · gerado em ${GERADO} · app ${APP.ver}`), 14, 17.5); doc.setTextColor(0, 0, 0);
  c.y = 28;
  c.h3('1. Quem contrata e quem faz');
  c.tab(['', 'Nome', 'CPF ou CNPJ', 'WhatsApp', 'Cidade'], [['Profissional (contratado)', pr.nome || L, k.docProf || '______________', pr.tel || '-', pr.cidade || '-'], ['Cliente (contratante)', cl.nome || L, k.docCli || '______________', cl.tel || '-', cl.cidade || '-']], [38, 50, 34, 30, 30]);
  c.h3('2. O que será feito');
  c.p(`Fabricação${k.instala ? ' e instalação' : ''} do móvel "${p.nome}", exatamente como o projeto de código ${cod}, versão v${p.versao}, feito no app ${APP.nome}. ${descricao(r)}`);
  if (!r.mods) c.p(`Medidas do móvel pronto: ${n(p.L / 10)} cm de largura × ${n(p.A / 10)} cm de altura × ${n(p.P / 10)} cm de profundidade. MDF ${corDesc(o, r)} de ${o.t} mm, com fita de borda.`);
  if (k.endereco) c.p(`Local de entrega${k.instala ? ' e instalação' : ''}: ${k.endereco}.`);
  c.p('Desenho do projeto aprovado:', { b: true, after: 0 }); { const ab = DESENHO.DES.abertas; DESENHO.DES.abertas = false; c.fig(DESENHO.vistas(r), 55); DESENHO.DES.abertas = ab; }
  c.h3('3. Valor e pagamento');
  c.tab(['Valor total', 'Entrada', 'Restante', 'Forma de pagamento'], [[din(k.valor), din(k.entrada), din(k.resto), k.pagamento || L]], [40, 40, 40, 62]);
  c.h3('4. Prazo');
  c.p(`Entrega${k.instala ? ' e instalação' : ''} em até ${k.prazo ? k.prazo : '_____'} dias úteis, contados da aprovação do projeto e do pagamento da entrada.`);
  c.h3('5. Combinados');
  c.lista([
    `Vale só o projeto ${cod} na versão v${p.versao}. Qualquer mudança gera uma versão nova do projeto, com outro código, e pode mudar o valor e o prazo. A mudança só vale se as duas partes concordarem por escrito (pode ser por WhatsApp).`,
    'As cores da tela e do papel são aproximadas. O cliente confere a amostra do MDF antes do corte. Lotes diferentes de MDF podem ter pequena diferença de tom.',
    'Depois que as peças forem cortadas, o projeto não pode mais mudar sem novo custo de material.',
    `Garantia de ${k.garantia || 90} dias contra defeito de fabricação, contada da entrega (no mínimo os 90 dias do Código de Defesa do Consumidor, art. 26). Não cobre mau uso, umidade, água, peso acima do indicado nem mudanças feitas por terceiros.`,
    'Na entrega, o cliente confere o móvel com o profissional. O que estiver diferente do projeto é anotado e corrigido no prazo combinado.'
  ].concat(k.obs ? ['Observações: ' + k.obs] : []), true);
  c.need(40); c.y += 4;
  c.p(`${pr.cidade || cl.cidade || '______________'}, _____ de ________________ de ________.`);
  c.y += 14; doc.setDrawColor(60, 60, 60); doc.line(14, c.y, 94, c.y); doc.line(116, c.y, 196, c.y);
  doc.setFontSize(8.5); doc.text(san('Profissional: ' + (pr.nome || '')), 14, c.y + 4); doc.text(san('Cliente: ' + (cl.nome || '')), 116, c.y + 4); c.y += 10;
  c.p('Este é um modelo simples para combinar o trabalho com clareza. Para valores altos ou casos especiais, consulte um advogado.', { fs: 7.5, cor: GRAY });
  // recibo
  const recibo = (titulo, valor) => {
    c.need(62); c.y += 4; doc.setDrawColor(150, 150, 150); doc.setLineDash([2, 1.5]); doc.line(10, c.y, 200, c.y); doc.setLineDash([]); c.y += 5;
    c.h3(titulo + ` (projeto ${cod}, v${p.versao})`);
    c.p(`Recebi de ${cl.nome || L}${k.docCli ? ', CPF/CNPJ ' + k.docCli : ''}, a quantia de ${din(valor)} (${'_'.repeat(48)}), referente ${titulo === 'Recibo de entrada' ? 'à entrada' : 'ao pagamento'} da fabricação${k.instala ? ' e instalação' : ''} do móvel "${p.nome}", conforme o contrato acima.`);
    c.p('Forma de pagamento: ' + (k.pagamento || L) + '.');
    c.p(`${pr.cidade || '______________'}, _____ de ________________ de ________.`);
    c.y += 12; doc.line(14, c.y, 104, c.y); doc.setFontSize(8.5); doc.text(san('Assinatura de quem recebeu: ' + (pr.nome || '')), 14, c.y + 4); c.y += 8;
  };
  recibo('Recibo de entrada', k.entrada);
  recibo('Recibo do restante', k.resto);
  faixas(doc, 'contrato e recibo', p.nome, cod);
  return doc;
}

// Roteiro de produção (Klaus 17/12, REG-BIB A9): passo a passo do app até o móvel montado,
// feito com os dados deste móvel. Opcional: o profissional desliga quando já virou rotina.
// ---------- FOLHA PARA LEVAR À LOJA (Klaus 22/12) ----------
// r = móvel aberto (com as medidas dele) ou null (folha em branco, serve para qualquer loja). Perguntas e números vêm do ficha.js, os mesmos da tela
function ficha(r) {
  const p = r ? r.p : MOVEL.padrao(), doc = novo('Folha para levar à loja' + (r ? ': ' + p.nome : '')), c = cursor(doc), F = root.FICHA, cod = r ? codigo(p) : 'FOLHA-LOJA';
  const L = (p.lojas || {}).chapas, X0 = 14, W = 182;
  const caixa = (x, y) => { doc.setDrawColor(50, 50, 50); doc.setLineWidth(0.35); doc.rect(x, y, 3.6, 3.6); }, risco = (x, y, w) => { doc.setDrawColor(130, 130, 130); doc.setLineWidth(0.2); doc.line(x, y, x + w, y); };
  const cab = () => { doc.setFillColor(...NAVY); doc.rect(0, 0, 210, 21, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(san('Folha para levar à loja'), 14, 10); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(san(`${r ? p.nome + ' · código ' + cod + ' · ' : ''}gerada em ${GERADO} · app ${APP.ver}`), 14, 16.5); doc.setTextColor(0, 0, 0); };
  cab(); c.y = 24;
  c.box('Como usar:', 'marque com X o que a loja responder. O que está escrito em "Hoje" é o que o app usa. Em casa ou ali mesmo, abra o app, toque em Documentos > Preencher a ficha da loja e responda com os mesmos números. Também dá para responder tudo direto no celular, sem papel. Leve uma folha para cada loja e compare depois no app. Não sabe ou não perguntou? Deixe em branco.', [234, 241, 251], [21, 101, 192]);
  c.p('Leve: esta folha, caneta, trena, paquímetro (ou peça o da loja), celular com o app' + (r ? ', o "Pedido para a loja" e o "Pedido completo" impressos.' : ' e o pedido do seu móvel.'), { fs: 9 });
  const linha = (rot, ws) => { c.need(8); let x = X0; doc.setFontSize(9); doc.setFont('helvetica', 'normal'); rot.forEach((t, i) => { doc.text(san(t), x, c.y + 4.5); const a = doc.getTextWidth(san(t)) + 1.5; risco(x + a, c.y + 5.2, ws[i] - a - 4); x += ws[i]; }); c.y += 7.5; };
  linha([L ? `Loja (no projeto: ${L.nome}):` : 'Loja das chapas:', 'WhatsApp:'], [112, 70]); linha(['Quem atendeu:', 'Data:', 'Prazo de corte:'], [80, 42, 60]);
  const item = x => {
    doc.setFontSize(9.5); doc.setFont('helvetica', 'bold'); const tit = doc.splitTextToSize(san(`${x.n}. ${x.t}`), 118); doc.setFontSize(9); doc.setFont('helvetica', 'normal');
    const ops = (x.ops || []).map(o => o[1]).concat(x.outra ? ['Outra: ________ ' + x.outra[0]] : x.outraTxt ? [x.outraTxt + ': ______________'] : []), lin = [[]]; let lx = 0;
    ops.forEach(o => { const w = doc.getTextWidth(san(o)) + 10; if (lx + w > W - 6 && lx) { lin.push([]); lx = 0; } lin[lin.length - 1].push([lx, o]); lx += w; });
    const h = tit.length * 4.2 + (x.txt ? 5 : lin.length * 5.6) + 7; c.need(h);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text(tit, X0, c.y + 4);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...GRAY); doc.text(san('Hoje: ' + x.usa(p, r)), 196, c.y + 4, { align: 'right' }); doc.setTextColor(0, 0, 0);
    let y = c.y + tit.length * 4.2 + 1.4;
    if (x.txt) { risco(X0 + 4, y + 3.8, W - 4); y += 5; } else lin.forEach(l => { l.forEach(([dx, o]) => { caixa(X0 + 4 + dx, y); doc.setFontSize(9); doc.text(san(o), X0 + 9 + dx, y + 3); }); y += 5.6; });
    doc.setFontSize(7.5); doc.setTextColor(...GRAY); doc.text(san('No app: ' + x.muda), X0 + 4, y + 1.6); doc.setTextColor(0, 0, 0);
    doc.setDrawColor(225, 225, 225); doc.setLineWidth(0.2); doc.line(X0, y + 3.4, 196, y + 3.4); c.y = y + 4;
  };
  c.h2('A. Chapas, corte e fita'); F.ITENS.filter(x => x.g === 'corte').forEach(item);
  c.need(60); c.h2('B. Ferragens que mudam as medidas'); c.p('Pode ser outra loja. Pegue a peça na mão, leia a embalagem e fotografe o manual da corrediça.', { fs: 8.5 }); linha(['Loja das ferragens:', 'WhatsApp:'], [112, 70]); F.ITENS.filter(x => x.g === 'ferr').forEach(item);
  c.need(60); c.h2('C. Ferragens só para conferir'); c.p('Não mudam o corte, mas confira se a loja tem igual.', { fs: 8.5 });
  c.tab(['Peça', 'O app usa', 'Igual', 'Diferente: anote'], F.CONFERIR.map(([a, b]) => [a, b, '[   ]', '']), [38, 82, 14, 48], { columnStyles: { 0: { cellWidth: 38, fontStyle: 'bold' }, 1: { cellWidth: 82 }, 2: { cellWidth: 14, halign: 'center' }, 3: { cellWidth: 48 } } });
  c.need(70); c.h2('D. Medidas reais, na hora de mandar cortar');
  c.p('Cada lote de chapa é diferente. Meça a chapa que vai para a serra, em 3 pontos da borda, longe da fita. Sem paquímetro: junte 5 pedaços, meça a pilha e divida por 5. No app: "Preencher medidas reais".', { fs: 9 });
  const med = r ? MOVEL.medirCampos(p, r).map(m => [m.nome, m.txt ? m.val || '-' : n2(m.val) + ' mm']) : [['Chapa de 15 mm', '15 mm'], ['Chapa de 18 mm', '18 mm'], ['Chapa de 6 mm', '6 mm'], ['Chapa de ____ mm', ''], ['Fita de borda', '1 mm'], ['Corrediça: folga de cada lado', '12,7 mm'], ['Marca da corrediça', ''], ['Rodízio: altura', '70 mm'], ['Perfil: quanto sai da chapa', '25 mm']];
  c.tab(['O que medir', 'Hoje', '1ª medida', '2ª medida', '3ª medida', 'Vale'], med.map(m => m.concat(['', '', '', ''])), [62, 26, 23, 23, 23, 25], { styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.2, valign: 'middle' } });
  c.need(70); c.h2('E. Fotos para tirar');
  ['Mostruário de cores de cada marca de MDF, com os nomes legíveis (Arauco, Berneck, Duratex, Guararapes).', 'Etiqueta da chapa que vai ser cortada, com marca, cor e espessura.', 'Manual ou embalagem da corrediça, da dobradiça, do rodízio e do perfil.'].forEach(c.check);
  c.need(60); c.h2('F. Só mande cortar depois de marcar tudo isto', RED);
  ['As respostas desta folha estão no app, na Ficha da loja, e a loja está escolhida no móvel.', 'As medidas reais estão preenchidas no app e aparece "Trava de segurança: pode cortar".', 'O pedido foi gerado de novo e não tem a faixa vermelha "não cortar".', 'O código e a conferência nº do papel são iguais aos da tela.', 'A loja jogou fora o pedido antigo e confirmou cor, espessura, fita, quantidade de chapas e prazo.'].forEach(c.check);
  c.need(90); c.h2('G. Preços e condições desta loja'); c.p('Para comparar com as outras lojas. No app: Documentos > Comparar lojas e preços. Se a loja der um valor fechado, não precisa do preço de cada item.', { fs: 9 });
  linha(['Valor fechado deste móvel: R$', 'Frete: R$'], [112, 70]); linha(['Prazo de entrega (dias):', 'Preço vale até:'], [112, 70]); linha(['Forma de pagamento:'], [182]);
  c.y += 1; c.check('As ferragens estão no valor fechado.'); c.check('Esta loja não vende as ferragens.');
  let its = []; if (r && root.PRECO && !r.alertas.length) try { its = root.PRECO.itens(r); } catch (e) { }
  c.tab(['Item', 'Precisa', 'Preço (R$)', 'Vem quantos'], its.length ? its.map(i => [i.nome, i.txt, '', i.pac ? '' : 'por ' + (i.un === 'm' ? 'metro' : root.PRECO.UN[i.un][0])]) : ['Chapa de MDF ____ mm, cor:', 'Chapa de MDF ____ mm, cor:', 'Chapa de MDF ____ mm, cor:', 'Corte de cada chapa', 'Colagem da fita, por metro', 'Fita de borda', 'Corrediça, o par', 'Dobradiça', 'Puxador ou perfil', 'Parafusos, a caixa', ''].map(x => [x, '', '', '']), [84, 34, 34, 30], { styles: { font: 'helvetica', fontSize: 9, cellPadding: 2, valign: 'middle' } });
  c.p('Sua nota de 1 a 5:   corte ____   fita ____   atendimento ____', { fs: 10 });
  c.h2('H. Anotações'); const nL = Math.max(5, Math.min(9, Math.floor((280 - c.y) / 8))); c.need(nL * 8); for (let k = 0; k < nL; k++) { c.y += 8; risco(X0, c.y, W); }
  faixas(doc, 'folha para levar à loja', r ? p.nome : 'Para qualquer móvel', r ? cod : ''); return doc;
}

// prévia de custo (Klaus 25/12): documento só do profissional. K = PRECO.conta; G = resumo dos móveis juntos (ou null)
function custo(r, K, G) {
  const p = r.p, cod = codigo(p), doc = novo('Prévia de custo: ' + p.nome), c = cursor(doc), d = root.PRECO.din, nf = root.PRECO.nf;
  const pr = l => l.v === null ? '-' : d(l.v) + (l.pac && l.q ? ` por ${nf(l.q)}${l.un === 'm' ? ' m' : ''}` : '');
  c.y = 16; c.h2('Prévia de custo: ' + p.nome);
  c.p(`Código ${cod} · versão v${p.versao} · gerado em ${GERADO} · app ${APP.ver}`, { fs: 8.5 });
  c.box('SÓ PARA VOCÊ.', 'Tem os seus custos e o seu lucro: não mande ao cliente nem à loja. É uma estimativa com os preços que você digitou no app.', [253, 241, 240], RED);
  if (K.faltam) c.box(`PRÉVIA PARCIAL: ${K.faltam > 1 ? `faltam ${K.faltam} preços` : 'falta 1 preço'}.`, 'O valor ainda vai subir. Os itens sem preço estão marcados na lista.', [255, 243, 205], [224, 168, 0]);
  if (K.loja) c.box(`Fechado com a loja ${K.loja}.`, `${K.fech ? 'Vale o valor fechado que ela passou.' : 'Valem os preços dela.'}${K.semFrete ? ' FALTA dizer o frete.' : ''}${K.velho && K.velho.length ? ' ATENÇÃO: o móvel mudou depois do orçamento. Peça o valor de novo.' : ''}`, [234, 241, 251], [21, 101, 192]);
  c.tab(['Resumo', 'Valor'], (K.fech ? [['Valor fechado da loja', d(K.fech.v)]] : []).concat(K.grupos.filter(g => !g.cob).map(g => [g.t + (g.faltam ? ` (${g.faltam > 1 ? `faltam ${g.faltam} preços` : 'falta 1 preço'})` : ''), d(g.total)]), K.loja ? [['Frete da loja', K.semFrete ? '-' : d(K.frete)]] : [], [['Mão de obra', d(K.mao)], ['Outros custos', d(K.outros)], ['Total do custo' + (K.faltam ? ' até agora' : ''), d(K.custo)], [`Lucro (${nf(K.pct)}% sobre o custo)`, d(K.lucro)], [K.faltam ? 'Total: preço parcial' : 'Total: preço sugerido', d(K.preco)]]), [132, 50], NEGTOT);
  if (G) { c.h3(`Valor de cada móvel (${G.ls.length} móveis)`);
    c.tab(['Móvel', 'Material', 'Mão de obra e outros', 'Lucro', 'Preço'], G.ls.map(l => [`${l.letra}: ${l.nome}`, d(l.k.material), d(l.k.mao + l.k.outros + l.k.frete), d(l.k.lucro), d(l.k.preco)]).concat([['Total', d(G.material), d(G.extra), d(G.lucro), d(G.preco)]]), [62, 30, 32, 28, 30], NEGTOT);
    if (G.frete) c.p('O frete está somado em cada móvel. Se a loja entregar tudo de uma vez, conte um frete só.', { fs: 9 });
    if (G.junto === null) c.p('Os móveis estão em lojas diferentes ou com valor fechado. Por isso, o app não calcula o preço da compra toda junta.', { fs: 9 }); else c.p(`Comprando tudo junto, o material dos ${G.ls.length} móveis custa ${d(G.junto)}.${G.faltam ? ` ${G.faltam > 1 ? `Faltam ${G.faltam} preços` : 'Falta 1 preço'} nesta conta.` : ''}`, { fs: 9 }); }
  c.h2('Lista com preços deste móvel');
  K.grupos.forEach(g => { c.need(24); c.h3(g.t); c.tab(['Item', 'Precisa', 'Preço', 'Subtotal'], g.linhas.map(l => [l.nome, l.txt, l.cob ? '-' : pr(l), l.cob ? 'no valor fechado' : l.falta ? l.falta.toUpperCase() : d(l.sub)]), [84, 32, 36, 30]); });
  c.p('Itens vendidos em caixa, rolo ou cartela contam a embalagem inteira. Meia chapa conta metade do preço da chapa.', { fs: 8.5 });
  faixas(doc, 'prévia de custo · só para você', p.nome, cod); return doc;
}
// total de chapas por cor e no geral (Klaus 24/12)
const NEGTOT = { didParseCell: d => { if (d.section === 'body' && /^total/i.test(String(d.row.raw[0]))) { d.cell.styles.fontStyle = 'bold'; d.cell.styles.fillColor = [227, 237, 251]; } } };
function tabChapas(c, r) {
  const T = MOVEL.totalChapas(r);
  c.need(24 + T.cores.reduce((s, x) => s + 4 + 4 * x.esps.length, 0));   // a tabela não fica cortada entre duas páginas
  c.h3('Total de chapas deste móvel: ' + T.txt);
  c.tab(['Cor do MDF', 'Por espessura', 'Chapas'], T.cores.map(x => [x.cor, x.esps.map(e => `${n(e.esp)} mm: ${e.txt}`).join('\n'), x.txt]).concat([['TOTAL', '', T.txt]]), [66, 66, 50], NEGTOT);
  c.p(`Estimativa com a chapa de ${MOVEL.mmChapa(r.chapas.ch || MOVEL.CHAPA)}. O plano de corte final é da loja.`, { fs: 8.5 });
}
// linhas de total do plano junto: por cor (quando há mais de uma) e o total geral
const linhasTotal = C => (C.tJun.cores.length > 1 ? C.tJun.cores.map(x => ['Total ' + x.cor, (C.tSep.cores.find(y => y.cor === x.cor) || { txt: '' }).txt, x.txt]) : []).concat([['TOTAL', C.tSep.txt, C.tJun.txt]]);
function roteiro(r, J) {
  const p = r.p, o = p.opt, cod = codigo(p), doc = novo('Roteiro de produção: ' + p.nome), c = cursor(doc);
  const cm = v => n(v / 10), pr = p.prof || {}, cl = p.cli || {};
  const TC = MOVEL.totalChapas(r);
  const gab = r.pecas.filter(x => /^gab/.test(x.cod || '')), CH = MOVEL.chapaDe(p), at = TEXTOS.atencao(r), esf = TEXTOS.esforco(r);
  const outra = ferrOutra(p), L = p.lojas || {}, min1 = s => String(s).charAt(0).toLowerCase() + String(s).slice(1);
  doc.setFillColor(...NAVY); doc.rect(0, 0, 210, 22, 'F'); doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(san('Roteiro de produção: do app ao móvel montado'), 14, 11);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(san(`Projeto ${cod} · versão v${p.versao} · gerado em ${GERADO} · app ${APP.ver}`), 14, 17.5); doc.setTextColor(0, 0, 0);
  c.y = 27;
  c.p(`${p.nome} · ${r.mods ? r.nMods + ' módulos' : cm(p.L) + ' × ' + cm(p.A) + ' × ' + cm(p.P) + ' cm (largura × altura × profundidade)'} · MDF ${corDesc(o, r)} ${o.t} mm · ${r.pecas.reduce((s, x) => s + x.qtd, 0)} peças · ${TC.txt} · montagem: ${esf.nivel}`, { b: true });
  c.box('Como usar:', 'Imprima e faça um item de cada vez, na ordem, marcando o quadradinho. Não pule para a loja antes de terminar as partes 1 a 4. Quando isso virar rotina, desligue o roteiro no app (Documentos > Roteiro de produção).', [234, 241, 251], [21, 101, 192]);

  juntoPdf(c, r, J);
  c.h2('0. Antes de começar');
  [`Separe: este roteiro, trena de 5 m, lápis, celular com o app aberto no projeto ${cod}.`,
    'Todos os documentos deste móvel devem ter o mesmo código e a mesma versão do topo desta folha. Se o código for outro, gere tudo de novo.',
    'Regra de ouro: só mande cortar depois de medir o lugar e as peças compradas e de o cliente aprovar.'].forEach(c.check);

  c.h2('1. Conferir o projeto no app');
  [`Abra Meus projetos > "${p.nome}". Confira no topo: versão v${p.versao}, situação "${p.status}".`,
    'Profissional e cliente: ' + (pr.nome && pr.tel ? 'seus dados já estão preenchidos.' : 'preencha seu nome e WhatsApp (saem nos PDFs e no botão de aprovar do cliente).') + (cl.nome ? '' : ' Preencha o nome e o WhatsApp do cliente.')].forEach(c.check);

  const lugar = p.estante ? { L: p.estante.larg, A: p.estante.alt, sL: !p.estante.folgaL, sA: !p.estante.folgaT } : { L: p.parede && p.parede.L, A: p.pilha && p.pilha.pe, sL: p.parede && !p.parede.folga, sA: p.pilha && !p.pilha.folga };
  const semF = ', já com a folga descontada: o lugar tem que ser maior';
  c.h2('2. Medir o lugar e as peças compradas');
  c.check(r.mods ? `Meça a parede: largura${lugar.L ? ' (o projeto usa ' + cm(lugar.L) + ' cm' + (lugar.sL ? semF : '') + ')' : ''}, pé-direito em 3 pontos${lugar.A ? ' (o projeto usa ' + cm(lugar.A) + ' cm' + (lugar.sA ? semF : '; vale o menor') + ')' : ''} e a profundidade livre (rodapé, tomadas, janelas, portas que abrem perto).` : `Meça o lugar do móvel: largura livre (o móvel tem ${cm(p.L)} cm), altura livre (${cm(p.A)} cm) e profundidade livre (${cm(p.P)} cm). Olhe rodapé, tomadas, canos e portas que abrem perto.`);
  if (r.forno) c.check(`Forno: meça o forno de verdade (largura, altura e fundo, com puxador e pés). O projeto usa ${cm(r.forno.fL)} × ${cm(r.forno.fA)} × ${cm(r.forno.fP)} cm. Diferente? Forno > Editar. Leia no manual do forno o espaço mínimo de ventilação (o app usa no mínimo 5 cm).`);
  at.filter(x => !/^Forno$/.test(x[0])).forEach(x => c.check(`${x[0]}: o projeto usa ${min1(x[1])}. Confira ${min1(x[2])}`));
  c.check('Se alguma medida for diferente: corrija no app pelo Editar, leia o quadro "O que mudou" e só então siga em frente. A altura do móvel nunca muda sozinha: a diferença vai para a gaveta ou para o vão.');

  c.h2('3. Lojas e marcas');
  c.check(lojasLinha(p) ? lojasLinha(p) + ' Confira se ainda é isso.' : 'No painel de opções, abra "Lojas e marcas" e escolha a loja das chapas e a das ferragens (podem ser lojas diferentes).');
  if (outra) c.check(`As ferragens vêm da loja ${outra}: confira se as marcas de lá são as da ficha do projeto (corrediça, dobradiça, perfil, rodízio). Marca diferente = mude a ficha no app antes de cortar.`);
  c.check((p.lojas || {}).chapas && p.lojas.chapas.ficha ? 'A ficha desta loja já está no app. Se faz tempo que você foi lá, leve a "Folha para levar à loja" e confira de novo.' : 'Leve a "Folha para levar à loja" (documento 7): ela tem todas as perguntas para marcar. Depois, digite as respostas no app, em "Ficha da loja", com os mesmos números.');
  c.check('Pergunte também o prazo de corte, se entregam e se têm a cor exata (' + corDesc(o, r) + ').');
  c.y += 1;

  c.h2('4. Revisar o projeto no app');
  c.check(r.alertas.length ? `Avisos vermelhos: hoje há ${r.alertas.length}. Toque em "Corrigir para mim" em cada um até sumirem.` : 'Avisos vermelhos: nenhum. Confira de novo depois de qualquer mudança.');
  if (r.avisos.length) c.check(`Leia os ${r.avisos.length} avisos amarelos (lembretes de montagem e de compra).`);
  ['Olhe o desenho em 2D e em 3D, com portas e gavetas fechadas e abertas. Mostre ao cliente se tiver dúvida.',
    `Aba Peças: ${r.pecas.length} linhas de peças. Confira se nada parece estranho (peça muito fina ou muito grande).`,
    `Aba Fita e chapas: total de ${TC.txt}${TC.cores.length > 1 ? ' (' + TC.cores.map(x => x.cor + ': ' + x.txt).join('; ') + ')' : ''}. Anote as sobras que quer levar.`].forEach(c.check);
  if (gab.length) c.check(`Gabaritos (bônus do app, vêm na lista de corte): ${gab.map(x => x.id + ' ' + x.nome.replace(' (ferramenta)', '')).join('; ')}. Não jogue fora: servem para a montagem e para o próximo móvel.`);

  c.h2('5. Documentos, cliente e orçamento');
  ['Mude a situação para "Em orçamento".',
    `Envie o "Pedido para a loja"${outra ? ' (chapas e corte para uma loja, ferragens para a outra)' : ''} e peça o orçamento.`,
    'Guarde o "Pedido completo (construtor)" com você: ele tem as medidas de corte e o que fazer se algo for diferente.',
    'Envie ao cliente o "Link para o cliente aprovar". Espere o "Aprovado" pelo WhatsApp.',
    'Preencha o "Contrato e recibo" com valor, entrada, prazo e garantia. Assine com o cliente e receba a entrada.'].forEach(c.check);

  c.h2('6. Aprovar, comprar, cortar, receber e montar');
  ['Mude a situação para "Aprovado". A versão fica travada: qualquer mudança depois disso cria uma versão nova, com PDFs novos.',
    'Compre as ferragens ANTES de mandar cortar. Leve um paquímetro e meça a chapa que vai ser cortada, em 3 pontos da borda, longe da fita. Anote na tabela abaixo.'].forEach(c.check);
  c.tab(['O que medir', 'Onde', 'O projeto usa', 'Medi na loja'], MOVEL.medirCampos(p, r).map(m => [m.nome, m.onde, m.txt ? m.val || '-' : n2(m.val) + ' mm', p.medidas && MOVEL.medidasOk(p, r) ? 'conferido' : '____________']), [48, 72, 30, 32]);
  ['No app, toque em "Medidas reais", digite o que anotou e gere o pedido final. O pedido com faixa vermelha é só para orçar.',
    `Mande cortar: confirme com a loja o código ${cod}, a cor (${corDesc(o, r)}) e a espessura ${o.t} mm.`,
    'Ao receber as peças, confira na loja mesmo com a lista do manual (parte 2): quantidade, medida, fita e cor. Até 1 mm de diferença é normal.',
    'Mude a situação para "Cortado".',
    'Cole em cada peça a etiqueta dela (documento 7, "Etiquetas das peças", impresso depois das medidas reais). Se a loja já colou, confira os códigos com a lista.',
    `Monte seguindo o "Manual de montagem", passo a passo. ${esf.frase}`,
    'Faça a conferência final do manual. Mude a situação para "Montado" e peça ao cliente uma foto.'].forEach(c.check);

  c.h2('7. Quando parar e corrigir', RED);
  c.p('Se qualquer medida real for diferente do projeto, faça nesta ordem:', { b: true }); c.lista(TEXTOS.DIVERGENCIA, true);

  c.h2('Folha de anotações');
  c.tab(['O quê', 'No projeto', 'Medida real / resposta', 'Ok?'], [
    ['Largura livre do lugar', r.mods ? (lugar.L ? cm(lugar.L) + ' cm' : '-') : cm(p.L) + ' cm', '', ''], ['Altura livre', r.mods ? (lugar.A ? cm(lugar.A) + ' cm' : '-') : cm(p.A) + ' cm', '', ''], ['Profundidade livre', r.mods ? (p.estante ? cm(p.estante.prof) + ' cm' : '-') : cm(p.P) + ' cm', '', ''],
    ...(r.forno ? [['Forno (L × A × P)', `${cm(r.forno.fL)} × ${cm(r.forno.fA)} × ${cm(r.forno.fP)} cm`, '', '']] : []),
    ...at.filter(x => !/^Forno$/.test(x[0])).map(x => [x[0], x[1], '', '']),
    ['Tamanho da chapa', MOVEL.mmChapa(CH), '', ''], ['Loja das chapas', (L.chapas && L.chapas.nome) || '', '', ''], ['Loja das ferragens', (L.ferragens && L.ferragens.nome) || '', '', ''],
    ['Orçamento da loja (R$)', '', '', ''], ['Data do corte / entrega', '', '', '']], [46, 62, 58, 16], { styles: { fontSize: 8, cellPadding: 2.2, minCellHeight: 8, valign: 'middle' } });
  faixas(doc, 'roteiro de produção', p.nome, cod);
  return doc;
}

// etiquetas: 1 por peça, folha A4 3 x 8 (70 x 37 mm), com linhas de corte para papel comum
// etiquetas de um móvel sozinho (Klaus 23/12): o código é o da lista de peças; se o móvel está num plano junto, vai com a letra dele, igual às do plano
function etiquetasMovel(r, J) {
  const doc = novo('Etiquetas: ' + r.p.nome), cor = CORS(r.p.opt).caixa.txt, L = J ? J.letra : '';
  folhasEtq(doc, { projs: [{ letra: L, p: r.p, R: r }], pecas: r.pecas.map(x => Object.assign({}, x, { id: (L ? L + '-' : '') + x.id, movel: L, corTxt: x.corTxt || cor })) }, (r.p.cli && r.p.cli.nome) || '', true);
  return doc;
}
function folhasEtq(doc, C, cli, nova) {
  const M = {}; C.projs.forEach(x => M[x.letra] = { nome: x.p.nome, prov: !!semMedida(x.R), cod: codigo(x.p), exato: (PROVA.provar(x.R).arredonda || []).map(q => q.id) });
  const lista = []; C.pecas.forEach(x => { for (let i = 0; i < x.qtd; i++) lista.push({ x, k: i + 1 }); });
  const LW = 70, LH = 37.125, y0 = 0;
  lista.forEach((e, i) => {
    const j = i % 24; if (j === 0 && !(nova && i === 0)) doc.addPage();
    const cx = (j % 3) * LW, cy = y0 + Math.floor(j / 3) * LH, x = e.x, m = M[x.movel];
    doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.1); doc.setLineDash([1, 1]); doc.rect(cx, cy, LW, LH); doc.setLineDash([]);
    doc.setTextColor(...NAVY); doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.text(x.id, cx + 5, cy + 12);
    doc.setFontSize(8); doc.setTextColor(...GRAY); doc.text(san(`${e.k} de ${x.qtd}`), cx + LW - 5, cy + 7, { align: 'right' }); doc.text(san(x.esp + ' mm'), cx + LW - 5, cy + 11.5, { align: 'right' });
    doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text(doc.splitTextToSize(san(x.nome), LW - 10).slice(0, 1), cx + 5, cy + 18);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(san(`Corte ${n(x.cL)} x ${n(x.cC)} mm${m.exato.includes(x.id.replace(/^[A-Z]-/, '')) ? ' (EXATO)' : ''} · ${x.corTxt || ''}`), cx + 5, cy + 23);
    doc.text(san(/sem/.test(x.fitaTxt) ? 'Sem fita' : `Fita: ${x.fitaTxt}`), cx + 5, cy + 27.5);
    if (m.prov) { doc.setTextColor(...RED); doc.setFont('helvetica', 'bold'); doc.setFontSize(7); doc.text('medida provisória', cx + LW - 5, cy + 27.5, { align: 'right' }); doc.setFont('helvetica', 'normal'); }   // sem as medidas reais a peça ainda pode mudar
    doc.setTextColor(...GRAY); doc.setFontSize(7.5); doc.text(doc.splitTextToSize(san(`Móvel${x.movel ? ' ' + x.movel : ''}: ${m.nome || ''}${cli ? ' · ' + cli : ''}`), LW - 10).slice(0, 1), cx + 5, cy + 31.8);
    doc.setFontSize(6.5); doc.text(doc.splitTextToSize(san((x.modulo ? x.modulo + ' · ' : '') + m.cod), LW - 10).slice(0, 1), cx + 5, cy + 35);
  });
  doc.setTextColor(0, 0, 0);
}

// plano de corte junto: vários móveis do mesmo cliente numa compra só (Klaus 19/12)
function cliente(C, info) {
  const nome = info.cli || 'Cliente', pr = info.prof || {}, doc = novo('Plano de corte junto: ' + nome), W = 210;
  const cod = codJunto(nome, C.projs.map(x => x.p)), q1 = C.pecas[0], qtM = l => C.pecas.reduce((t, x) => t + (x.movel === l ? x.qtd : 0), 0), nPc = C.pecas.reduce((t, x) => t + x.qtd, 0);
  const fch = v => v === 0.5 ? 'meia chapa' : n(v) + (v === 1 ? ' chapa' : ' chapas');
  doc.setFillColor(...NAVY); doc.rect(0, 0, W, 40, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(APP.nome.toUpperCase(), 14, 13);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(19); doc.text(san('Plano de corte junto'), 14, 24);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text(san(`${C.projs.length} móveis de ${nome} numa compra só · gerado em ${GERADO} · app ${APP.ver}`), 14, 31);
  doc.setFont('helvetica', 'bold'); doc.setTextColor(240, 200, 120); doc.text('Código ' + cod, 14, 36.5);
  doc.setTextColor(0, 0, 0);
  const c = cursor(doc); c.y = 46;
  c.tab(['Cliente', 'Contato para dúvidas', 'Data'], [[nome + (C.projs[0].p.cli && C.projs[0].p.cli.tel ? ' · ' + C.projs[0].p.cli.tel : ''), (pr.nome || nome) + (pr.tel ? ' · ' + pr.tel : ''), hoje()]], [70, 76, 36]);
  c.box('', `Orçar e cortar as peças dos ${C.projs.length} móveis abaixo numa compra só. A sobra da chapa de um móvel é usada nas peças do outro. O código da peça é o mesmo do app e do manual, com a letra do móvel na frente: ${q1.id} = peça ${q1.idOrig} do móvel ${q1.movel}.`, [234, 241, 251], [21, 101, 192]);
  c.box(`QUANTIDADE FINAL: ${nPc} peças.`, `É a soma dos ${C.projs.length} móveis (${C.projs.map(x => x.letra + ': ' + qtM(x.letra)).join(', ')}). Este é o único documento que vai para a loja: peças, fita e ferragens já estão somadas aqui. O "Pedido para a loja" de cada móvel tem as mesmas peças contadas sozinhas: não some nem corte pelos dois. Para conferir a quantidade de cada peça, use a parte 3.`, [255, 243, 205], [224, 168, 0]);
  { const falta = C.projs.filter(x => semMedida(x.R));
    if (falta.length) medidasPdf(c, falta[0].R); else { const v = {}; C.projs.forEach(x => { if (x.p.medidas) MOVEL.medirCampos(x.p, x.R).filter(m => !m.txt || m.val).forEach(m => { const k = `${m.nome}: ${m.txt ? m.val : n2(m.val) + ' mm'}`; (v[k] = v[k] || []).push(x.letra); }); }); const ks = Object.keys(v);
      if (ks.length) c.box('MEDIDAS REAIS CONFERIDAS:', ks.map(k => k + (v[k].length < C.projs.length ? ` (${v[k].join(', ')})` : '')).join('; ') + '. Se a chapa que vai para a serra tiver mais de 0,3 mm de diferença, pare e avise o cliente.', [230, 245, 234], [30, 123, 60]); } }
  const RC = C.projs.flatMap(x => recados(x.R, x.letra)), mr = {}; RC.forEach((x, i) => x.ids.forEach(k => (mr[x.L + '-' + k] = mr[x.L + '-' + k] || []).push(i + 1))); recadosPdf(c, RC);
  c.h2('1. Móveis');
  c.tab(['Letra', 'Móvel', 'Medidas por fora (L × A × P)', 'Código do móvel', 'Peças', 'Chapas sozinho'], C.projs.map(({ p, R, letra }) => {
    const t = {}; (R.chapas || []).forEach(e => t[e.esp] = (t[e.esp] || 0) + e.chapas.reduce((s, x) => s + (x.meia ? 0.5 : 1), 0));
    const q = R.mods ? MOVEL.posicoes(R) : null, m = q ? q.tot : p;   // conjunto de módulos: a medida do conjunto, não a do primeiro módulo
    return [letra, p.nome, q && q.semTot ? `${R.nMods} peças separadas` : `${n(m.L / 10)} × ${n(m.A / 10)} × ${n(m.P / 10)} cm`, codigo(p), qtM(letra), Object.keys(t).sort((a, b) => b - a).map(e => `${e} mm: ${fch(t[e])}`).concat('Total: ' + MOVEL.totalChapas(R).txt).join('\n')]; }), [12, 48, 42, 36, 12, 32]);
  c.h2('2. Quantas chapas');
  const ks = [...new Set(Object.keys(C.sep).concat(Object.keys(C.jun)))];
  c.tab(['MDF', 'Cada móvel sozinho', 'Todos juntos'], ks.map(k => [k, fch(C.sep[k] || 0), fch(C.jun[k] || 0)]).concat(linhasTotal(C)), [80, 51, 51], NEGTOT);
  if (C.economia > 0) c.box('ECONOMIA:', `juntando os móveis, a compra cai de ${C.tSep.txt} para ${C.tJun.txt} (${fch(C.economia)} a menos).`, [230, 245, 234], [30, 123, 60]);
  else c.box('', `Juntando, a quantidade de chapas é a mesma (${C.tJun.txt}), mas as sobras ficam maiores e numa chapa só.`, [255, 243, 205], [224, 168, 0]);
  if (C.chapas.veio) c.box('VEIO DA MADEIRA:', 'MDF amadeirado. Não girar as peças no plano de corte: o veio deve ficar no sentido do lado maior de cada peça (a primeira medida da tabela). Gabaritos (ferramenta) podem girar.', [255, 243, 205], [224, 168, 0]);
  planoPdf(c, { chapas: C.chapas, p: C.projs[0].p }, { cores: C.cores, moveis: ch => [...new Set(ch.pecas.map(q => q.id[0]))].sort().map(k => `${k} = ${C.nomes[k]}`).join('; ') });
  c.h2('3. Quantidade final de cada peça e como separar na chegada');
  c.p('A coluna Qtd é a quantidade final, já somando todos os móveis. Na chegada, não precisa medir uma por uma: peças com a mesma medida de corte, espessura e cor servem em qualquer móvel. 1) Separe pela espessura. 2) Em cada espessura, pela medida maior (comece pelas maiores). 3) Conte e faça uma pilha para cada móvel, como na coluna "Vai para". Marque o quadrado quando terminar a linha. A medida aqui é sem a fita: a peça já fitada mede um pouco mais (a medida pronta está na parte 4).', { fs: 9 });
  c.tab(['OK', 'Esp.', 'Medida de corte (mm)', 'Cor', 'Qtd', 'Vai para', 'Peças'], C.separa.map(g => ['[  ]', g.esp + ' mm', `${n(g.a)} x ${n(g.b)}`, g.cor, g.qtd, Object.keys(g.por).sort().map(k => `${g.por[k]} para ${k} (${C.nomes[k]})`).join('\n'), g.nomes.join(', ') + ' (' + g.ids.join(', ') + ')']).concat([['', '', '', 'Total', nPc, C.projs.map(x => `${qtM(x.letra)} para ${x.letra}`).join('\n'), 'Todas as peças']]), [9, 13, 28, 21, 10, 51, 50]);
  c.box('ETIQUETAS:', info.etiquetas ? 'a última parte deste PDF tem uma etiqueta por peça. Imprima em folha A4 de etiquetas 3 x 8 (70 x 37 mm) ou em papel comum, recorte e cole com fita. Se a madeireira imprimir etiquetas no programa de corte, peça para colar com os códigos deste pedido (A-P01, B-P01...).' : 'peça para a madeireira imprimir e colar as etiquetas com os códigos deste pedido (A-P01, B-P01...). Se ela não fizer, escreva o código a lápis ou em fita crepe na hora de separar.', [234, 241, 251], [21, 101, 192]);
  c.h2('4. Peças, móvel por móvel');
  c.p('O nome do móvel está na faixa escura de cada tabela. Se a loja não colar etiquetas: ache o código no desenho da chapa ou meça a peça com a trena, procure aqui na coluna Medida pronta e escreva o código nela. A coluna Qtd é de cada móvel; a soma está na parte 3. Medida de corte = medida pronta menos a fita. Lado maior × lado menor, em mm. Fita: + = um lado maior fitado, - = um lado menor fitado.', { fs: 8.5 });
  // uma tabela por móvel, com o nome dele na faixa de cima, repetida em toda página (Klaus 27/12): com muitas peças impressas, dá para saber de qual móvel é cada uma
  const cabP = ['Nº', 'Peça', 'Medida pronta (com fita)', 'Medida de corte', 'Esp.', 'Qtd', 'Cor', 'Fita'];
  C.projs.forEach(m => { c.need(34);
    c.tab(cabP, C.pecas.filter(x => x.movel === m.letra).map(x => [x.id, x.nome + (x.modulo ? ' [' + x.modulo + ']' : '') + (mr[x.id] ? ` (ver recado ${mr[x.id].join(' e ')})` : ''), mmcm(x.L, x.C), mmcm(x.cL, x.cC), x.esp, x.qtd, x.corTxt || '', x.fitaTxt]), [15, 47, 28, 28, 11, 10, 20, 23],
      { head: [[{ content: san(`Móvel ${m.letra}: ${C.nomes[m.letra]} (${qtM(m.letra)} peças)`), colSpan: 8, styles: { fillColor: NAVY, textColor: 255, fontSize: 10.5 } }], cabP] }); });
  c.h2('5. Fita de borda (com 5 cm de sobra por borda)');
  const fk = Object.keys(C.fita); let tot = 0;
  c.tab(['Fita', 'Peças de', 'Metros', 'Rolos'], fk.map(k => { const [cn, l, e] = k.split('|'); tot += C.fita[k]; return [`${cn} ${l} mm`, e + ' mm', n(C.fita[k] / 1000) + ' m', MOVEL.rolosFita(C.fita[k]).txt]; }).concat([['Total', '', n(tot / 1000) + ' m', '']]), [70, 30, 36, 46]);
  c.h2('6. Ferragens (já com cerca de 10% de reserva)');
  c.tab(['Item', 'Qtd', 'Detalhe'], C.ferragens.map(f => [f.item, f.qtd + (f.un ? ' ' + f.un : ''), f.esp || '']), [70, 20, 92]);
  let sec = 7; C.projs.forEach(x => { sec = usinLoja(c, x.R, sec, x.letra); });   // sem isto a loja que recebe só este PDF não faria os furos e rasgos (23/12)
  { c.h2(`${sec}. Observações`);
    c.lista((RC.length ? ['Leia também os recados em vermelho no começo deste pedido.'] : []).concat('Não troque medida, espessura, cor ou fita sem falar com o cliente.', 'Ao entregar, o cliente confere cada peça com a trena (até 1 mm de diferença é aceito; frente interna e traseira da gaveta não podem vir maiores).')); }
  faixas(doc, 'plano de corte junto', nome, cod, C.projs.some(x => semMedida(x.R)) ? NAO_CORTAR : '');
  if (info.etiquetas) folhasEtq(doc, C, nome);
  return doc;
}

root.PDFS = { recados, recadosMsg, custo, vidro, cliente, linhasTotal, etiquetas: etiquetasMovel, pedido, loja, manual, contrato, roteiro, ficha, APP, codigo, codJunto, descricao };
})(this);
