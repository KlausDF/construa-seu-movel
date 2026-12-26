// Modelos prontos: o usuário começa de um deles e só ajusta as medidas.
(function (root) {
'use strict';
const M = root.MOVEL;
// Guarda-roupa sempre em módulos: gaveteiro (portas com gavetas dentro), cabideiro e maleiro, empilhados.
// Cada pilha tem 2 portas por módulo. A largura vem da parede e a altura do maleiro vem do pé-direito.
const roupMod = (nome, A, andares) => { const p = M.padrao(); Object.assign(p, { L: 900, A, P: 580 }); Object.assign(p.opt, { costas: false, frentes: 'sobrepostas', portaCheia: true, puxador: { tipo: 'botao', h: 25 }, fundo: { tipo: 'sobreposto', esp: 6 } }); p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = andares; return { nome, L: p.L, A: p.A, P: p.P, opt: p.opt, andares: p.andares }; };
function roupeiro(n) {
  const q = n / 2, GAV = 900, CAB = 1150, MAL = 440;
  const mods = [];
  for (let j = 0; j < q; j++) {
    const prim = j === 0, cheio = q === 2;   // 4 portas: a 2ª torre tem prateleiras embaixo e cabideiro em cima
    const m0 = prim ? roupMod('Gaveteiro', GAV, [{ tipo: 'portas', np: 0, gi: 4, h: 0 }]) : roupMod('Prateleiras', GAV, [{ tipo: 'portas', np: 0, pint: 3, h: 0 }]);
    const m1 = prim || cheio ? roupMod('Cabideiro', CAB, [{ tipo: 'portas', np: 0, cab: true, h: 0 }]) : roupMod('Prateleiras', CAB, [{ tipo: 'portas', np: 0, pint: 4, h: 0 }]);
    const m2 = roupMod('Maleiro', MAL, [{ tipo: 'portas', np: 0, h: 0 }]);
    m0.opt.rodape = { usa: true, h: 100, recuo: 30 };
    [m0, m1, m2].forEach((m, k) => mods.push(Object.assign(m, { torre: j, nivel: k, qtd: 1 })));
  }
  const p = M.padrao(); Object.assign(p, JSON.parse(JSON.stringify(mods[0])), { nome: `Guarda-roupa ${n} portas`, ambiente: 'Quarto' }); ['qtd', 'torre', 'nivel'].forEach(k => delete p[k]);
  p.modulos = JSON.parse(JSON.stringify(mods)); p.mi = 0;
  p.parede = { L: q * 900 + M.FOLGA.lados, folga: M.FOLGA.lados, n: q, larg: 0 };
  p.pilha = { pe: 2510, folga: M.FOLGA.teto, tira: false, ajusta: 2, alta: 2 };
  return p;
}
// baú: caixa com tampa que abre para cima. Fundo de 15 mm embutido (as dobradiças da tampa vão nele), rodapé, sem tamponamento.
function bau(p, nome, A, andares) {
  Object.assign(p, { nome, ambiente: 'Quarto', L: 1400, A, P: 450 });
  Object.assign(p.opt, { costas: false, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 }, fundo: { tipo: 'embutido', esp: 15 }, bau: { usa: true, pega: 20, abre: 'pistao', parede: true } });
  p.opt.rodape = { usa: true, h: 100, recuo: 30 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false;
  p.andares = andares; return p;
}
// Nichos (Klaus 19/12, ideias da "Biblioteca MDF – 100 projetos de nichos"): caixas abertas, a maioria presa na parede.
// Preso na parede = fundo de 15 mm embutido e parafusado (REG-BIB B8). Sobre o chão = fundo fino parafusado atrás.
function nicho(p, nome, amb, L, A, P, andares, colL, parede) {
  Object.assign(p, { nome, ambiente: amb, L, A, P }); if (colL) p.colL = colL;
  Object.assign(p.opt, { costas: false, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 } });
  p.opt.rodizio.usa = false; p.opt.tamp.usa = false;
  if (parede) { p.opt.parede = true; p.opt.portaCheia = true; p.opt.fundo = { tipo: 'embutido', esp: 15 }; }
  else { p.opt.fundo = { tipo: 'sobreposto', esp: 6 }; }
  p.andares = andares; return p;
}
// Estante da sala (Klaus 24/12, com as fotos dele): café, TV e cristaleira num projeto só. As medidas das caixas saem de p.estante (MOVEL.ajustarPilha)
function estanteSala() {
  const cx = (grupo, parte, nome, andares, colL) => { const p = M.padrao(), o = p.opt;
    Object.assign(o, { t: 18, costas: false, frentes: 'sobrepostas', portaCheia: true, puxador: { tipo: 'nenhum', h: 25 }, fundo: { tipo: 'embutido', esp: 18, auto: true }, cor: 'Amadeirado', cor2: { usa: true, cor: 'Fendi', marca: '', nome: '', tamp: false, rod: false }, rodCasa: { h: 90, e: 20 }, baseSolta: { usa: true, h: 100, recuo: 30 }, rodape: { usa: false, h: 100, recuo: 30 }, caixaDentro: true });   // caixaDentro: todas as caixas fechadas por dentro, tampo e base entre as laterais (Klaus 26/12)
    o.rodizio.usa = false; o.tamp.usa = false; const m = { nome, grupo, parte, qtd: 1, L: 800, A: 800, P: 432, opt: o, andares }; if (colL) m.colL = colL; return m; };
  const mods = [
    cx('cafe', 'baixo', 'Café, embaixo', [{ tipo: 'portas', np: 2, pint: 1, h: 0 }]),
    cx('cafe', 'cima', 'Café, em cima', [{ tipo: 'vao', h: 500 }, { tipo: 'portas', np: 2, pint: 2, h: 0 }]),
    cx('tv', 'baixo', 'TV, embaixo', [0, 1, 2].flatMap(col => [{ tipo: 'portas', np: 1, lado: col === 2 ? 'dir' : 'esq', h: 0, col }, { tipo: 'vao', h: 180, col }]), [0, 0, 0]),
    cx('tv', 'meio', 'TV, painel', [{ tipo: 'vao', h: 0 }]),
    cx('tv', 'cima', 'TV, nicho de cima', [{ tipo: 'vao', h: 0, nv: 2 }]),
    cx('cris', 'baixo', 'Cristaleira, embaixo', [{ tipo: 'portas', np: 2, pint: 1, h: 0 }]),
    cx('cris', 'cima', 'Cristaleira, em cima', [{ tipo: 'portas', np: 2, pint: 4, pfix: true, vidro: true, h: 0 }])];
  const p = M.padrao(); Object.assign(p, { nome: 'Estante da sala', ambiente: 'Sala' }); p.modulos = JSON.parse(JSON.stringify(mods)); p.mi = 0; p.estante = Object.assign({}, M.EST);
  M.abrirMod(p, 0); M.ajustarPilha(p); return p;
}
const vaos = (n, col) => Array.from({ length: n }, () => (col === undefined ? { tipo: 'vao', h: 0 } : { tipo: 'vao', h: 0, col }));
const MODELOS = [
  { cat: 'Cozinha', id: 'forno', nome: 'Móvel do forno', desc: 'Ilha com nicho para forno de bancada, 2 gavetas e rodízios.', f: p => p },
  { cat: 'Cozinha', id: 'ilha2', nome: 'Ilha com 2 colunas', desc: 'Forno com gaveta embaixo de um lado; nicho e 2 gavetas do outro.', f: p => { Object.assign(p, { nome: 'Ilha com 2 colunas', L: 1300, A: 900, P: 605, colL: [780, 0] }); p.andares = [{ tipo: 'gavetas', n: 1, lin: 1, h: 0, col: 0 }, { tipo: 'forno', fL: 580, fA: 370, fP: 480, folga: 100, peso: 10, col: 0 }, { tipo: 'gavetas', n: 1, lin: 2, h: 0, col: 1 }, { tipo: 'vao', h: 470, col: 1 }]; return p; } },
  { cat: 'Cozinha', id: 'pia', nome: 'Balcão de pia', desc: '2 portas com prateleira. Tampo em travessas para a cuba e o encanamento.', f: p => { Object.assign(p, { nome: 'Balcão de pia', ambiente: 'Cozinha', L: 1200, A: 820, P: 550 }); Object.assign(p.opt, { costas: false, travessas: true, frentes: 'sobrepostas', fundo: { tipo: 'sobreposto', esp: 6 } }); p.opt.rodape = { usa: true, h: 100, recuo: 30 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'portas', np: 0, pint: 1, h: 0 }]; return p; } },
  // Porta-temperos (Klaus 19/12, Reel de marceneiro): caixa estreita, frente única por fora e cestos presos atrás dela, que saem juntos.
  // Corrediça oculta com amortecedor em DIAGONAL (como o Blum SPACE TWIN, armário de 18,5 a 25 cm): a da direita embaixo do cesto de baixo, a da esquerda embaixo do de cima.
  { cat: 'Cozinha', id: 'temperos', nome: 'Porta-temperos', desc: 'Caixa estreita de 25 cm. Uma frente única puxa 2 cestos juntos, em corrediça oculta com amortecedor, uma embaixo e outra em cima (em diagonal).', f: p => { Object.assign(p, { nome: 'Porta-temperos', ambiente: 'Cozinha', L: 250, A: 820, P: 550 }); Object.assign(p.opt, { costas: false, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 }, fundo: { tipo: 'sobreposto', esp: 6 }, corredica: Object.assign({}, M.CORR_FICHAS.oculta, { ficha: 'oculta', amort: true }) }); p.opt.rodape = { usa: true, h: 100, recuo: 30 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'gavetas', n: 1, lin: 2, h: 0, unica: true, hc: 120 }]; return p; } },
  { cat: 'Cozinha', id: 'aereoCoz', nome: 'Aéreo de cozinha', desc: '2 portas e 1 prateleira. Parafusado na parede pelo fundo de 15 mm.', f: p => { Object.assign(p, { nome: 'Aéreo de cozinha', ambiente: 'Cozinha', L: 800, A: 700, P: 350 }); Object.assign(p.opt, { costas: false, parede: true, portaCheia: true, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 } }); p.opt.fundo = { tipo: 'embutido', esp: 15 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'portas', np: 0, pint: 1, h: 0 }]; return p; } },
  { cat: 'Sala', id: 'buffet', nome: 'Buffet', desc: 'Portas com prateleira nos lados e 3 gavetas no meio.', f: p => { Object.assign(p, { nome: 'Buffet', ambiente: 'Sala', L: 1600, A: 800, P: 450, colL: [0, 0, 0] }); Object.assign(p.opt, { costas: false, frentes: 'sobrepostas' }); p.opt.rodizio.usa = false; p.andares = [{ tipo: 'portas', np: 0, pint: 1, h: 0, col: 0 }, { tipo: 'gavetas', n: 1, lin: 3, h: 0, col: 1 }, { tipo: 'portas', np: 0, pint: 1, h: 0, col: 2 }]; return p; } },
  { cat: 'Sala', id: 'rack', nome: 'Rack de TV', desc: 'Portas nos lados, gaveta e nicho para aparelhos no meio.', f: p => { Object.assign(p, { nome: 'Rack de TV', ambiente: 'Sala', L: 1800, A: 500, P: 400, colL: [0, 0, 0] }); Object.assign(p.opt, { costas: false, frentes: 'sobrepostas' }); p.opt.rodizio.usa = false; p.andares = [{ tipo: 'portas', np: 1, lado: 'esq', h: 0, col: 0 }, { tipo: 'gavetas', n: 1, lin: 1, h: 160, col: 1 }, { tipo: 'vao', h: 0, col: 1 }, { tipo: 'portas', np: 1, lado: 'dir', h: 0, col: 2 }]; return p; } },
  { cat: 'Sala', id: 'estanteSala', nome: 'Estante da sala', desc: 'Café, TV e cristaleira num móvel só, com LED. Você dá o espaço da parede, a altura do buffet e o tamanho da TV; o app faz o resto. Portas de vidro só em cima ou de cima a baixo.', f: () => estanteSala() },
  { cat: 'Quarto', id: 'roupeiro2', nome: 'Guarda-roupa 2 portas', desc: 'Gaveteiro, cabideiro e maleiro empilhados até o teto. Porta alta (até 2,20 m) no gaveteiro e cabideiro; maleiro com porta própria.', f: () => roupeiro(2) },
  { cat: 'Quarto', id: 'roupeiro4', nome: 'Guarda-roupa 4 portas', desc: 'Portas 1-2: gaveteiro, cabideiro e maleiro. Portas 3-4: prateleiras, cabideiro e maleiro. Cada módulo pode mudar.', f: () => roupeiro(4) },
  { cat: 'Quarto', id: 'roupeiro6', nome: 'Guarda-roupa 6 portas', desc: 'Portas 1-2: gaveteiro, cabideiro e maleiro. Portas 3-4 e 5-6: prateleiras. Cada módulo pode mudar.', f: () => roupeiro(6) },
  { cat: 'Quarto', id: 'sapateira', nome: 'Sapateira', desc: '2 portas com 4 prateleiras reguláveis.', f: p => { Object.assign(p, { nome: 'Sapateira', ambiente: 'Quarto', L: 800, A: 1000, P: 350 }); Object.assign(p.opt, { costas: false, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 }, fundo: { tipo: 'sobreposto', esp: 6 } }); p.opt.rodape = { usa: true, h: 100, recuo: 30 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'portas', np: 0, pint: 4, h: 0 }]; return p; } },
  { cat: 'Quarto', id: 'aereoQuarto', nome: 'Aéreo sobre a cama', desc: '2 módulos de 80 cm com 2 portas cada. Parafusados na parede pelo fundo de 15 mm.', f: p => { Object.assign(p, { nome: 'Aéreo sobre a cama', ambiente: 'Quarto', L: 1600, A: 450, P: 350, colL: [0, 0] }); Object.assign(p.opt, { costas: false, parede: true, portaCheia: true, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 } }); p.opt.fundo = { tipo: 'embutido', esp: 15 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'portas', np: 0, h: 0, col: 0 }, { tipo: 'portas', np: 0, h: 0, col: 1 }]; return M.dividir(p, 2); } },
  { cat: 'Quarto', id: 'gaveteiro', nome: 'Gaveteiro', desc: '3 gavetas, uma em cima da outra. Mude a quantidade, o tamanho de cada uma e ponha um nicho onde quiser.', f: p => { Object.assign(p, { nome: 'Gaveteiro', ambiente: 'Quarto', L: 450, A: 700, P: 500 }); Object.assign(p.opt, { costas: false, frentes: 'sobrepostas' }); p.opt.rodape = { usa: true, h: 100, recuo: 30 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'gavetas', n: 1, lin: 3, h: 0 }]; return p; } },
  { cat: 'Quarto', id: 'criado', nome: 'Criado-mudo', desc: 'Só gavetas, só nicho ou os dois: até 6 gavetas, iguais ou menores em cima, e o nicho em cima, no meio ou embaixo.', f: p => { Object.assign(p, { nome: 'Criado-mudo', ambiente: 'Quarto', L: 450, A: 550, P: 400 }); Object.assign(p.opt, { costas: false, frentes: 'sobrepostas' }); p.opt.rodizio.usa = false; p.opt.puxador = { tipo: 'botao', h: 25 }; p.andares = [{ tipo: 'vao', h: 0 }, { tipo: 'gavetas', n: 1, h: 150 }]; return p; } },
  // Baú (Klaus 19/12): fica na cabeceira ou no pé da cama; a tampa abre para cima (dobradiças atrás + pistão a gás). Alto, vira cabeceira.
  { cat: 'Quarto', id: 'bau', nome: 'Baú da cama', desc: 'Tampa que abre para cima, com pistão a gás. Na cabeceira ou no pé da cama; mude a altura para virar cabeceira.', f: p => bau(p, 'Baú da cama', 1000, [{ tipo: 'vao', h: 0 }]) },
  { cat: 'Quarto', id: 'bauGav', nome: 'Baú com gaveta', desc: 'Baú em cima, com tampa e pistão a gás, e 2 gavetas largas embaixo para roupa de cama.', f: p => { const q = bau(p, 'Baú com gaveta', 1000, [{ tipo: 'gavetas', n: 2, lin: 1, h: 250 }, { tipo: 'vao', h: 0 }]); q.opt.frentes = 'embutidas'; return q; } },
  { cat: 'Sala', id: 'balcao', nome: 'Balcão / aparador', desc: '3 gavetas lado a lado em cima e um vão aberto embaixo.', f: p => { Object.assign(p, { nome: 'Balcão com gavetas', ambiente: 'Sala', L: 1200, A: 750, P: 450 }); p.opt.costas = false; p.opt.rodape = { usa: true, h: 100, recuo: 30 }; p.opt.rodizio.usa = false; p.andares = [{ tipo: 'vao', h: 0 }, { tipo: 'gavetas', n: 3, h: 180 }]; return p; } },
  { cat: 'Nichos', id: 'estante', nome: 'Estante de nichos', desc: '5 nichos abertos, fundo fino parafusado atrás.', f: p => { Object.assign(p, { nome: 'Estante de nichos', ambiente: 'Sala', L: 800, A: 1800, P: 300 }); p.opt.costas = false; p.opt.rodape = { usa: true, h: 100, recuo: 30 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.opt.fundo = { tipo: 'sobreposto', esp: 6 }; p.andares = [0, 0, 0, 0, 0].map(() => ({ tipo: 'vao', h: 0 })); return p; } },
  { cat: 'Sala', id: 'estanteP', nome: 'Estante de prateleiras', desc: 'Aberta, com 5 prateleiras reguláveis. Fundo parafusado.', f: p => { Object.assign(p, { nome: 'Estante de prateleiras', ambiente: 'Sala', L: 900, A: 2000, P: 350 }); p.opt.costas = false; p.opt.rodape = { usa: true, h: 100, recuo: 30 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.opt.fundo = { tipo: 'sobreposto', esp: 6 }; p.andares = [{ tipo: 'vao', h: 0, pint: 5 }]; return p; } },
  { cat: 'Quarto', id: 'armarioP', nome: 'Armário de prateleiras', desc: '2 portas altas com 5 prateleiras reguláveis por dentro.', f: p => { Object.assign(p, { nome: 'Armário de prateleiras', ambiente: 'Quarto', L: 800, A: 2000, P: 450 }); Object.assign(p.opt, { costas: false, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 }, fundo: { tipo: 'sobreposto', esp: 6 } }); p.opt.rodape = { usa: true, h: 100, recuo: 30 }; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'portas', np: 0, pint: 5, h: 0 }]; return p; } },
  { cat: 'Aéreos', id: 'aereoLivre', nome: 'Aéreo sob medida', desc: 'Você escolhe largura e altura. Portas que cobrem tudo, com prateleira; troque por gavetas ou nichos nos andares.', f: p => { Object.assign(p, { nome: 'Aéreo sob medida', ambiente: 'Outro', L: 900, A: 600, P: 350 }); Object.assign(p.opt, { costas: false, parede: true, portaCheia: true, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 }, fundo: { tipo: 'embutido', esp: 15 } }); p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'portas', np: 0, pint: 1, h: 0 }]; return p; } },
  { cat: 'Aéreos', id: 'aereoGav', nome: 'Aéreo com gavetas', desc: '2 gavetas embaixo e portas com prateleira em cima, preso na parede.', f: p => { Object.assign(p, { nome: 'Aéreo com gavetas', ambiente: 'Outro', L: 800, A: 700, P: 400 }); Object.assign(p.opt, { costas: false, parede: true, portaCheia: true, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 }, fundo: { tipo: 'embutido', esp: 15 } }); p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'gavetas', n: 2, lin: 1, h: 160 }, { tipo: 'portas', np: 0, pint: 1, h: 0 }]; return p; } },
  { cat: 'Aéreos', id: 'aereoMeia', nome: 'Aéreo meia porta', desc: 'Portas em cima e nicho aberto com prateleira embaixo. Troque a ordem com as setas.', f: p => { Object.assign(p, { nome: 'Aéreo meia porta', ambiente: 'Outro', L: 900, A: 700, P: 350 }); Object.assign(p.opt, { costas: false, parede: true, portaCheia: true, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 }, fundo: { tipo: 'embutido', esp: 15 } }); p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'vao', h: 250, pint: 0 }, { tipo: 'portas', np: 0, pint: 1, h: 0 }]; return p; } },
  { cat: 'Nichos', id: 'aereoNicho', nome: 'Aéreo de nichos', desc: 'Prateleiras abertas, sem portas, preso na parede.', f: p => { Object.assign(p, { nome: 'Aéreo de nichos', ambiente: 'Outro', L: 900, A: 600, P: 300 }); Object.assign(p.opt, { costas: false, parede: true, fundo: { tipo: 'embutido', esp: 15 } }); p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'vao', h: 0 }, { tipo: 'vao', h: 0 }]; return p; } },
  { cat: 'Nichos', id: 'nichoCubo', nome: 'Nicho de parede', desc: 'Caixa aberta de 40 × 40 cm presa na parede. Faça vários e monte uma composição.', f: p => nicho(p, 'Nicho de parede', 'Sala', 400, 400, 250, vaos(1), null, true) },
  { cat: 'Nichos', id: 'nichoDuplo', nome: 'Nicho duplo com prateleira', desc: 'Nicho comprido de parede, dividido no meio, com uma prateleira de cada lado.', f: p => nicho(p, 'Nicho duplo', 'Sala', 900, 450, 250, [{ tipo: 'vao', h: 0, col: 0 }, { tipo: 'vao', h: 0, col: 0 }, { tipo: 'vao', h: 0, col: 1 }, { tipo: 'vao', h: 0, col: 1 }], [0, 0], true) },
  { cat: 'Nichos', id: 'criadoFlut', nome: 'Criado flutuante', desc: 'Criado-mudo preso na parede, sem pés: 1 gaveta em cima e um nicho aberto embaixo. Mude a quantidade de gavetas e o lugar do nicho.', f: p => nicho(p, 'Criado flutuante', 'Quarto', 450, 350, 350, [{ tipo: 'vao', h: 0 }, { tipo: 'gavetas', n: 1, lin: 1, h: 150 }], null, true) },
  { cat: 'Nichos', id: 'cabeceiraGav', nome: 'Cabeceira com gavetas', desc: 'Painel de nichos preso na parede sobre a cama: gaveta em cada ponta e nicho aberto no meio.', f: p => nicho(p, 'Cabeceira com gavetas', 'Quarto', 1600, 350, 300, [{ tipo: 'gavetas', n: 1, lin: 1, h: 0, col: 0 }, { tipo: 'vao', h: 0, col: 1 }, { tipo: 'gavetas', n: 1, lin: 1, h: 0, col: 2 }], [450, 0, 450], true) },
  { cat: 'Nichos', id: 'toalheiro', nome: 'Toalheiro de nichos', desc: 'Coluna estreita de 4 nichos para toalhas, presa na parede do banheiro. Use MDF resistente à umidade (RU, verde).', f: p => nicho(p, 'Toalheiro de nichos', 'Banheiro', 350, 1200, 300, vaos(4), null, true) },
  { cat: 'Nichos', id: 'colmeia', nome: 'Estante colmeia 3 × 3', desc: '9 nichos quadrados iguais (3 colunas e 3 andares), sobre o chão. Cabe caixa organizadora.', f: p => nicho(p, 'Estante colmeia', 'Sala', 1150, 1150, 350, vaos(3, 0).concat(vaos(3, 1), vaos(3, 2)), [0, 0, 0], false) },
  { cat: 'Nichos', id: 'estanteAlt', nome: 'Estante alternada', desc: 'Estante de nichos em 3 colunas com prateleiras desencontradas (4, 5 e 4 nichos), sobre rodapé.', f: p => { const q = nicho(p, 'Estante alternada', 'Sala', 1200, 1800, 300, vaos(4, 0).concat(vaos(5, 1), vaos(4, 2)), [0, 0, 0], false); q.opt.rodape = { usa: true, h: 100, recuo: 30 }; return q; } },
  // Ideias do "Kit Marceneiro, 50 móveis" (Klaus 22/12): nomes e formas da página; as medidas e a construção são nossas.
  { cat: 'Quarto', id: 'penteadeira', nome: 'Penteadeira suspensa', desc: 'Bancada presa na parede, com 1 gaveta larga. Tampo a 75 cm do chão, com mãos francesas embaixo.', f: p => { const q = nicho(p, 'Penteadeira suspensa', 'Quarto', 900, 180, 400, [{ tipo: 'gavetas', n: 1, lin: 1, h: 0 }], null, true); q.opt.mesa = { usa: true, topo: 750 }; return q; } },
  { cat: 'Escritório', id: 'escrivaninha', nome: 'Escrivaninha suspensa', desc: 'Mesa presa na parede, com espaço para o notebook e 1 gaveta, e um nicho duplo preso acima dela. Tampo a 75 cm do chão, com mãos francesas embaixo.', f: p => { const q = nicho(p, 'Escrivaninha suspensa', 'Escritório', 1100, 180, 500, [{ tipo: 'vao', h: 0, col: 0 }, { tipo: 'gavetas', n: 1, lin: 1, h: 0, col: 1 }], [0, 400], true); q.opt.mesa = { usa: true, topo: 750 };
    const c = nicho(M.padrao(), 'Nicho', 'Escritório', 1100, 350, 250, [{ tipo: 'vao', h: 0, col: 0 }, { tipo: 'vao', h: 0, col: 1 }], [0, 0], true); c.opt.baixoEm = 1200;   // 45 cm livres entre o tampo e o nicho (tela do notebook)
    q.kit = true; q.mi = 0; q.modulos = JSON.parse(JSON.stringify([['Mesa', q], ['Nicho de cima', c]].map(([nome, m]) => ({ nome, qtd: 1, L: m.L, A: m.A, P: m.P, opt: m.opt, andares: m.andares, colL: m.colL })))); return q; } },
  { cat: 'Escritório', id: 'gavVolante', nome: 'Gaveteiro volante', desc: '3 gavetas sobre rodízios, para andar e guardar embaixo da mesa. Acabado também atrás.', f: p => { Object.assign(p, { nome: 'Gaveteiro volante', ambiente: 'Escritório', L: 400, A: 620, P: 450 }); Object.assign(p.opt, { costas: true, frentes: 'sobrepostas', puxador: { tipo: 'botao', h: 25 }, fundo: { tipo: 'embutido', esp: 15 } }); p.opt.tamp.usa = false; p.andares = [{ tipo: 'gavetas', n: 1, lin: 3, h: 0 }]; return p; } },
  // igual à foto que o Klaus mandou (22/12): caixa amadeirada por fora, forro fino preto por dentro, prateleira inteira e nicho de baixo dividido em 2
  { cat: 'Cozinha', id: 'cafe', nome: 'Cantinho do café', desc: 'Madeirado por fora, também atrás, e preto por dentro, com forro fino de acabamento. Um nicho largo em cima para as xícaras e dois embaixo para cápsulas e potes.', f: p => { const q = nicho(p, 'Cantinho do café', 'Cozinha', 800, 900, 350, [{ tipo: 'vao', h: 0, nv: 2, nvFita: true }, { tipo: 'vao', h: 0 }], null, false); Object.assign(q.opt, { rodape: { usa: true, h: 100, recuo: 0 }, cor: 'Amadeirado', corIn: { usa: true, cor: 'Preto', marca: '', nome: '' }, forro: { usa: true, esp: 6 }, fundo: { tipo: 'embutido', esp: 15 }, costas: true }); return q; } },
  { cat: 'Sala', id: 'bancoSap', nome: 'Banco com sapateira', desc: 'Banco de entrada com 4 nichos para sapatos embaixo. Assento de 25 mm, com divisória no meio para aguentar o peso.', f: p => { const q = nicho(p, 'Banco com sapateira', 'Sala', 1000, 480, 350, vaos(2, 0).concat(vaos(2, 1)), [0, 0], false); q.opt.rodape = { usa: true, h: 60, recuo: 30 }; q.opt.tamp = { usa: true, esp: 25, sobra: 10 }; return q; } },
  { cat: 'Nichos', id: 'kitCubo', nome: 'Kit 3 nichos cubo', desc: '3 caixas soltas de 30 × 30 cm presas na parede, onde você quiser. Mude a quantidade nos módulos.', f: p => { const q = nicho(p, 'Kit 3 nichos cubo', 'Sala', 300, 300, 200, vaos(1), null, true); q.kit = true; q.modulos = JSON.parse(JSON.stringify([{ nome: 'Nicho cubo', qtd: 3, L: q.L, A: q.A, P: q.P, opt: q.opt, andares: q.andares }])); q.mi = 0; return q; } },
  { cat: 'Nichos', id: 'escada', nome: 'Estante escada', desc: '5 torres de nichos em degraus, de 1 a 5 nichos, montadas separadas e parafusadas lado a lado. Vira do outro lado com "Duplicar espelhado".', f: p => { const q = nicho(p, 'Estante escada', 'Sala', 330, 330, 300, vaos(1), null, false); q.lado = true; q.mi = 0;
    q.modulos = [1, 2, 3, 4, 5].map(k => JSON.parse(JSON.stringify({ nome: `Degrau ${k}`, qtd: 1, L: 330, A: 300 * k + 15 * (k + 1), P: 300, opt: q.opt, andares: vaos(k) }))); return q; } },
  { cat: 'Outros', id: 'livre', nome: 'Começar do zero', desc: 'Monte do seu jeito: colunas, portas inteiras ou só em cima ou embaixo, gavetas, prateleiras, base, fundo e cores.', f: p => { Object.assign(p, { nome: 'Meu móvel', ambiente: 'Outro', L: 600, A: 800, P: 400 }); p.opt.costas = false; p.opt.rodizio.usa = false; p.opt.tamp.usa = false; p.andares = [{ tipo: 'vao', h: 0 }]; return p; } }
];
// ---------- Montar do zero (Klaus 18/12): o usuário escolhe base, colunas e o que vai em cada coluna ----------
// W = { L, A, P (mm), base: rodizio|rodape|chao|parede, cols: [{ lay, ng, npr, larg, porta: auto|esq|dir|2 (esq/dir = lado da dobradiça) }], fundo: { tipo, esp }, frentes, cor, cor2, tamp, nome }
const LAYOUTS = [
  ['prat', 'Só prateleiras (aberto)'], ['porta', 'Porta inteira'], ['gav', 'Só gavetas'],
  ['gavPorta', 'Gavetas embaixo + porta em cima'], ['portaGav', 'Porta embaixo + gavetas em cima'],
  ['gavPrat', 'Gavetas embaixo + aberto em cima'], ['pratGav', 'Aberto embaixo + gavetas em cima'],
  ['portaBaixo', 'Porta só embaixo (aberto em cima)'], ['portaCima', 'Porta só em cima (aberto embaixo)'],
  ['gavInt', 'Porta com gavetas escondidas dentro'], ['gavTemp', 'Porta-temperos (frente única que puxa os cestos)']];
function zero(W) {
  const p = M.padrao(), o = p.opt;
  Object.assign(p, { nome: W.nome || 'Meu móvel', ambiente: W.ambiente || 'Outro', L: W.L, A: W.A, P: W.P });
  o.tamp.usa = !!W.tamp && W.base !== 'parede'; o.costas = false; o.rodizio.usa = W.base === 'rodizio';
  o.rodape = { usa: W.base === 'rodape', h: 100, recuo: 30 };
  o.baseSolta = { usa: W.base === 'solta', h: 100, recuo: 30 };
  o.fundo = { tipo: (W.fundo && W.fundo.tipo) || 'sobreposto', esp: (W.fundo && W.fundo.esp) || 6 };
  if (W.base === 'parede') { o.parede = true; o.portaCheia = true; if (o.fundo.esp < 15 || o.fundo.tipo !== 'embutido') o.fundo = { tipo: 'embutido', esp: 15 }; }
  if (W.frentes) o.frentes = W.frentes;
  if (W.puxador === 'botao' || W.puxador === 'nenhum') o.puxador = { tipo: W.puxador, h: 25 };
  else if (W.puxador === 'passante') o.puxador = { tipo: 'passante', h: 25, pas: 20 };
  else if (W.puxador === 'cava') o.puxador = { tipo: 'cava', h: 25, pos: 'auto', livre: true };
  else if (W.puxador === 'cavaL') o.puxador = { tipo: 'cava', modelo: 'L', h: 25, pos: 'auto', livre: true };
  else if (W.puxador === 'perfilLado') o.puxador = { tipo: 'perfil', h: 25, pos: 'lado' };
  o.cor = W.cor || 'Branco';
  if (W.cor2 && W.cor2 !== o.cor) o.cor2 = { usa: true, cor: W.cor2, marca: '', nome: '', tamp: true, rod: false };
  if (W.corIn && W.corIn !== o.cor) o.corIn = { usa: true, cor: W.corIn, marca: '', nome: '' };
  if (W.corGav === 'caixa') o.corGav = { modo: 'caixa' }; else if (W.corGav) o.corGav = { modo: 'outra', cor: W.corGav, marca: '', nome: '' };
  const cols = W.cols && W.cols.length ? W.cols : [{ lay: 'porta' }];
  p.colL = cols.length > 1 ? cols.map(c => +c.larg || 0) : undefined; if (!p.colL) delete p.colL;
  p.andares = [];
  cols.forEach((c, k) => {
    const ng = Math.max(1, Math.min(6, +c.ng || 2)), npr = Math.max(0, Math.min(6, c.npr === undefined ? 1 : +c.npr)), hg = ng * 170, col = cols.length > 1 ? k : undefined;
    const G = h => ({ tipo: 'gavetas', n: 1, lin: ng, h }), V = h => ({ tipo: 'vao', h, pint: npr }), pt = c.porta === 'esq' || c.porta === 'dir' ? { np: 1, lado: c.porta } : c.porta === '2' ? { np: 2 } : { np: 0 }, D = h => Object.assign({ tipo: 'portas', pint: npr, h }, pt);
    const L = { prat: [V(0)], porta: [D(0)], gav: [G(0)], gavPorta: [G(hg), D(0)], portaGav: [D(0), G(hg)], gavPrat: [G(hg), V(0)], pratGav: [V(0), G(hg)],
      portaBaixo: [D(0), V(0)], portaCima: [V(0), D(0)], gavTemp: [{ tipo: 'gavetas', n: 1, lin: ng, h: 0, unica: true, hc: 120 }], gavInt: [Object.assign({ tipo: 'portas', gi: ng, h: 0, pint: npr }, pt)] }[c.cobre && /^(gavPorta|portaGav)$/.test(c.lay) ? 'gavInt' : c.lay] || [D(0)];
    L.forEach(x => { if (!x.pint) delete x.pint; if (col !== undefined) x.col = col; p.andares.push(x); });
  });
  // prateleiras que não cabem: o app tira uma por vez até caber (o usuário vê quantas ficaram)
  for (let k = 0; k < 30; k++) { const al = M.calcular(p).alertas, a = al.find(x => x.id === 'pint' && p.andares[x.andar] && p.andares[x.andar].pint > 0), rd = al.find(x => x.id === 'rod');
    const cap = rd ? [50, 60, 80, 100, 150].find(v => v >= rd.need) || 150 : 0; if (rd && o.rodizio.cap !== cap) { o.rodizio.cap = cap; continue; } if (!a) break; p.andares[a.andar].pint--; }
  return p;
}
function criar(id) { const m = MODELOS.find(x => x.id === id) || MODELOS[0]; return m.f(M.padrao()); }
const CATS = ['Cozinha', 'Sala', 'Quarto', 'Escritório', 'Aéreos', 'Nichos', 'Outros'];
root.MODELOS = { lista: MODELOS, criar, CATS, zero, LAYOUTS };
})(this);
