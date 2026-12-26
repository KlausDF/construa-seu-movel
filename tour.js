// Navegação do celular (abas embaixo) e tour guiado da primeira vez.
(function () {
  const $ = s => document.querySelector(s), cel = () => matchMedia('(max-width:900px)').matches;

  // ---------- abas embaixo (só no celular) ----------
  const ABAS = [['medidas', '📏', 'Medidas'], ['opcoes', '⚙️', 'Opções'], ['pecas', '📋', 'Peças'], ['docs', '📄', 'Documentos']];
  const nav = document.createElement('nav'); nav.className = 'abas'; nav.setAttribute('aria-label', 'Partes do projeto');
  nav.innerHTML = ABAS.map(([id, ic, t]) => `<button data-aba="${id}"><span aria-hidden="true">${ic}</span>${t}</button>`).join('');
  document.body.appendChild(nav);
  function irAba(a, rolar) {
    document.body.dataset.aba = a;
    nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.aba === a)); if (window.avisosAba) window.avisosAba();
    try { localStorage.setItem('csm_aba', a); } catch (e) { }
    if (rolar !== false && cel()) window.scrollTo({ top: 0 });
  }
  nav.addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (b) irAba(b.dataset.aba); });
  let a0 = 'medidas'; try { a0 = localStorage.getItem('csm_aba') || 'medidas'; } catch (e) { }
  irAba(ABAS.some(x => x[0] === a0) ? a0 : 'medidas', false);
  window.irAba = irAba;
  // "Corrigir para mim" e alertas ficam visíveis em todas as abas; o botão Documentos antigo leva à aba
  const bd = $('#bIrDocs'); if (bd) bd.onclick = () => cel() ? irAba('docs') : $('#docs').scrollIntoView({ behavior: 'smooth' });

  // ---------- tour ----------
  const PASSOS = [
    { el: '#draw', aba: 'medidas', t: 'O seu móvel', x: 'O desenho muda na hora, a cada medida que você troca. Toque em "Portas abertas" para ver por dentro. No celular, puxe a barrinha para recolher o desenho.' },
    { el: '#cMedidas', aba: 'medidas', t: 'As medidas', x: 'Digite a largura, a altura e a profundidade do móvel pronto, em centímetros, por fora.' },
    { el: '#cAndares', aba: 'medidas', t: 'Os andares', x: 'Monte de baixo para cima: gavetas, portas, nicho de forno ou vão aberto. Se quiser, divida o móvel em colunas.' },
    { el: '#cOpcoes', aba: 'opcoes', t: 'As opções', x: 'Cor, fundo, rodízio, puxador, corrediça, tamanho da chapa da loja... Cada item tem "Editar" com uma explicação curta.' },
    { el: '#cPecas', aba: 'pecas', t: 'Peças e plano de corte', x: 'A lista de peças com medida final e de corte, a fita, as chapas desenhadas com o aproveitamento e as ferragens.' },
    { el: '#docs', aba: 'docs', t: 'Os documentos', x: 'Quando as contas fecham, saem o pedido para a loja, o manual de montagem e o link para o cliente aprovar. Se algo não fechar, aparece um aviso vermelho com o botão "Corrigir para mim".' },
    { el: '#bTour', aba: 'medidas', t: 'Ficou com dúvida?', x: 'Toque em "?" (Ajuda) quando quiser. Lá está o manual do usuário: escolha o assunto e ele abre, com o passo a passo. Ao lado ficam as perguntas rápidas.' }
  ];
  const ov = document.createElement('div'); ov.className = 'tour'; ov.hidden = true;
  ov.innerHTML = '<div class="tour-luz"></div><div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tourT"><div class="tour-et"></div><h3 id="tourT"></h3><p></p><div class="tour-barras"></div><div class="tour-bt"><button class="lnk" data-tr="pular">Pular</button><span style="flex:1"></span><button data-tr="voltar" aria-label="Voltar">←</button><button class="pri" data-tr="prox">Próximo →</button></div></div>';
  document.body.appendChild(ov);
  let i = 0;
  function mostra() {
    const s = PASSOS[i]; if (cel()) irAba(s.aba, false);
    const el = $(s.el); if (!el) return fim();
    el.scrollIntoView({ block: cel() ? 'start' : 'center' });
    setTimeout(() => {
      const r = el.getBoundingClientRect(), luz = ov.querySelector('.tour-luz'), m = 6, vh = innerHeight;
      const top = Math.max(4, r.top - m), bot = Math.min(vh - 4, r.bottom + m);
      Object.assign(luz.style, { top: top + 'px', left: Math.max(4, r.left - m) + 'px', width: Math.min(innerWidth - 8, r.width + 2 * m) + 'px', height: Math.max(40, bot - top) + 'px' });
      const c = ov.querySelector('.tour-card'), emBaixo = (top + bot) / 2 < vh / 2;
      c.style.top = emBaixo ? Math.min(vh - 230, bot + 10) + 'px' : 'auto'; c.style.bottom = emBaixo ? 'auto' : Math.max(10, Math.min(vh - 230, vh - top + 10)) + 'px';
    }, 120);
    ov.querySelector('.tour-et').textContent = `Passo ${i + 1} de ${PASSOS.length}`;
    ov.querySelector('h3').textContent = s.t; ov.querySelector('p').textContent = s.x;
    ov.querySelector('.tour-barras').innerHTML = PASSOS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('');
    ov.querySelector('[data-tr=voltar]').disabled = i === 0;
    ov.querySelector('[data-tr=prox]').textContent = i === PASSOS.length - 1 ? 'Começar' : 'Próximo →';
  }
  function fim() { ov.hidden = true; document.body.classList.remove('em-tour'); try { localStorage.setItem('csm_tour_v1', '1'); } catch (e) { } if (cel()) irAba('medidas'); window.scrollTo({ top: 0 }); }
  ov.addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (!b) return; const t = b.dataset.tr;
    if (t === 'pular') return fim(); if (t === 'voltar' && i > 0) i--; if (t === 'prox') { if (i === PASSOS.length - 1) return fim(); i++; } mostra(); });
  document.addEventListener('keydown', e => { if (!ov.hidden && e.key === 'Escape') fim(); });
  addEventListener('resize', () => { if (!ov.hidden) mostra(); });
  function tour() { if (document.body.classList.contains('cliente')) return; i = 0; ov.hidden = false; document.body.classList.add('em-tour'); mostra(); }
  window.TOUR = tour;
  const bt = $('#bTour'); if (bt) bt.onclick = () => window.MANUAL ? MANUAL.abrir() : tour();
  // 1ª vez: o tour começa quando a pessoa fecha a janela dos modelos (ou logo, se ela não abriu)
  let feito = true; try { feito = !!localStorage.getItem('csm_tour_v1'); } catch (e) { }
  if (!feito && !document.body.classList.contains('cliente') && !document.body.classList.contains('janela')) {
    const dlg = $('#dlg');
    if (dlg && dlg.open) dlg.addEventListener('close', () => setTimeout(tour, 300), { once: true }); else setTimeout(tour, 600);
  }
})();
