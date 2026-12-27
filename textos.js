// Textos do manual de montagem (linguagem para um jovem de 14 anos) e do pedido de orçamento.
// Cada passo: t, tp (tempo/pessoas), usa, sub[], at (atenção), se (se der errado), conf (confira), fig.
(function (root) {
'use strict';
const n = v => String(Math.round(v * 10) / 10).replace('.', ',');
const lst = a => { const v = a.map(n); return v.length > 1 ? v.slice(0, -1).join(', ') + ' e ' + v[v.length - 1] : v.join(''); };
const FOLGA_TXT = 25, HC_TXT = 45, TIRA_TXT = 100;   // quanto a dobradiça entra no vão quando a porta abre (mesmo valor do calc.js)

const SEGURANCA = [
  'Monte sempre com um adulto por perto. As serras (tico-tico e serra copo) só podem ser usadas por um adulto ou com ele ao seu lado.',
  'Use óculos de proteção ao furar e serrar. Prenda o cabelo e não use pulseiras nem roupas largas perto da parafusadeira.',
  'Antes de trocar a broca, tire a bateria da parafusadeira (ou tire da tomada).',
  'As chapas são pesadas. Para virar ou levantar o móvel, chame mais uma pessoa.',
  'Trabalhe no chão, sobre um cobertor ou papelão grande (uns 2 × 2 m), para não riscar as peças.'];
const TEMPO = 'Um dia inteiro (6 a 8 horas) para quem monta pela primeira vez. Dá para parar entre um passo e outro. A cola precisa de 30 minutos antes de mexer muito na peça, e 24 horas para secar de vez.';
const GLOSSARIO = [
  ['Face', 'O lado grande e liso da chapa.'],
  ['Borda', 'O lado fino da chapa (15 ou 18 mm de espessura).'],
  ['Fita de borda', 'Fita colada na borda para ela ficar bonita. Borda com fita = borda que aparece.'],
  ['Frente, trás, cima, baixo', 'Sempre olhando o móvel de frente, como quando ele estiver pronto.'],
  ['Esquadro', 'Régua em L que mostra o ângulo de 90°.'],
  ['Furo-piloto', 'Furo fino (3 mm) feito antes do parafuso, para o MDF não rachar.'],
  ['Escarear', 'Fazer um rebaixo em funil na boca do furo, para a cabeça do parafuso ficar rente.'],
  ['Cadeirinha', 'Cantoneira pequena de metal, em L, que une duas chapas por dentro.'],
  ['Corrediça', 'O trilho de metal que faz a gaveta deslizar. Tem duas partes: uma vai no móvel, outra na gaveta.'],
  ['Calço', 'Pedacinho de papelão ou madeira para deixar uma folga igual (por exemplo, 2 mm).'],
  ['Grampo', 'Ferramenta de apertar, que segura duas peças juntas enquanto você parafusa.'],
  ['Embreagem (torque)', 'O anel com números da parafusadeira: controla a força para não espanar o parafuso.']];
const TECNICAS = [
  ['A. Marcar com trena e esquadro', [
    'Encoste o gancho da trena na borda de onde a medida começa (o manual sempre diz: "a partir da frente", "a partir de baixo").',
    'Faça um risquinho fino a lápis na medida certa.',
    'Encoste o esquadro na borda e passe o lápis pelo risquinho, fazendo uma linha reta em 90°.',
    'Para marcar um ponto de parafuso, meça as duas distâncias (por exemplo, 50 mm da frente e 7,5 mm de baixo) e faça um "x" pequeno onde as duas linhas se cruzam.']],
  ['B. Furo-piloto e escarear', [
    'O furo-piloto é um furo fino feito antes do parafuso. Ele guia o parafuso e não deixa o MDF rachar.',
    'Coloque a broca de 3 mm na parafusadeira, no modo furar.',
    'Segure a parafusadeira bem reta, em 90° com a chapa, e fure no "x" que você marcou.',
    'Quando o furo for na borda de outra peça, a broca tem que entrar uns 3 cm nela, bem no meio da espessura.',
    'Escarear é fazer um rebaixo em funil na boca do furo, para a cabeça do parafuso ficar rente. Use a broca escareadora só até a cabeça caber: 2 ou 3 segundos bastam.']],
  ['C. Parafusar sem espanar', [
    'Coloque a ponteira Phillips (a de cruz) e mude a parafusadeira para o modo parafusar.',
    'Gire o anel de torque para um número médio, por exemplo 8. Ele faz a parafusadeira "estalar" e parar quando o parafuso já está apertado.',
    'Aperte o gatilho devagar no começo e firme depois. Pare quando a cabeça encostar na chapa. Se continuar, o parafuso gira em falso: isso é "espanar".',
    'Se espanar, tire o parafuso, coloque palitos de dente com cola no furo, quebre rente e espere 30 minutos antes de parafusar de novo.']],
  ['D. Colar', [
    'Passe um filete fino de cola branca na borda que vai encostar na outra peça e espalhe com o dedo.',
    'Pouca cola é melhor: a que escorrer, limpe na hora com um pano úmido.',
    'Cola + parafuso juntos deixam o móvel muito mais firme do que só parafuso.']],
  ['E. Conferir o esquadro (se a caixa está "reta")', [
    'Meça com a trena de um canto até o canto oposto, em X: primeiro uma diagonal, depois a outra.',
    'Se as duas medidas forem iguais (até 2 mm de diferença), a caixa está no esquadro.',
    'Se forem diferentes, empurre devagar o canto da diagonal maior até as duas ficarem iguais. Só então prenda o fundo, que é o que segura o esquadro.']]];
const ORGANIZAR = [
  'Encoste as peças na parede, separadas por número. Cole em cada uma a etiqueta dela (documento 7 do app) ou um pedaço de fita crepe com o código (P01, P02...).',
  'Separe os parafusos em potes, um para cada tamanho, com o tamanho escrito na tampa.',
  'As bordas com fita ficam à mostra no móvel. A borda sem fita fica escondida.'];
const LER = 'Todas as medidas estão em milímetros (10 mm = 1 cm). Nos desenhos, os pontos coloridos mostram onde vai cada fixação: vermelho = parafuso nas chapas, azul = cadeirinha, laranja = parafuso de ferragem.';
const DUVIDA_GERAL = [
  'Pare. Não fure, não corte e não cole nada enquanto estiver em dúvida. Quase tudo pode ser desfeito antes da cola secar.',
  'Leia o passo de novo desde o começo e compare com o desenho e com a lista de peças.',
  'Confira o número da peça (P01, P02...) escrito nela e as medidas com a trena.',
  'Monte "a seco", sem parafuso, para ver como as peças se encaixam.',
  'Peça ajuda a um adulto. Se a dúvida continuar, fotografe a peça com a trena encostada e mostre para a loja ou para quem fez o projeto.',
  'Se a medida de uma peça comprada for diferente (perfil, rodízio, corrediça, forno), corrija no app pelo botão Editar antes de continuar.'];
const PROBLEMAS = [
  ['Parafuso espanou (gira e não aperta)', '1. Tire o parafuso. 2. Coloque 2 ou 3 palitos de dente com cola no furo. 3. Quebre rente. 4. Espere 30 min. 5. Faça furo-piloto e parafuse com torque baixo.'],
  ['Furo no lugar errado', '1. Não use esse furo. 2. Marque o certo de novo. 3. Se o novo ficar a menos de 2 cm do errado, preencha o errado com palitos e cola antes. 4. Tampe o errado com tapa-furo.'],
  ['Peça veio da loja com medida diferente', '1. Não monte. 2. Meça 3 vezes. 3. Compare com a coluna "Medida final". 4. Fotografe com a trena encostada. 5. Peça a troca (até 1 mm de diferença é normal; frente interna e traseira da gaveta não podem vir maiores).'],
  ['Falta peça ou parafuso', '1. Confira o checklist. 2. Procure na caixa e nos sacos. 3. Compre igual ao da lista (tipo e medida), nunca maior.'],
  ['Caixa fora de esquadro', '1. Meça as 2 diagonais. 2. Empurre o canto da diagonal maior. 3. Meça de novo até ficarem iguais (até 2 mm). 4. Só então fixe o fundo.'],
  ['Gaveta não fecha sozinha', '1. Confira se as corrediças estão na mesma altura na frente e atrás. 2. Confira se nada raspa. 3. Empurre até o fim: o amortecedor só puxa nos últimos centímetros.'],
  ['Frente da gaveta raspa', '1. Veja onde raspa. 2. Solte 2 parafusos da frente. 3. Recoloque os calços de 2 mm. 4. Aperte de novo.'],
  ['Lateral estufou ao parafusar', '1. Tire o parafuso. 2. Passe cola na rachadura e aperte com grampo por 30 min. 3. Faça um furo-piloto novo 2 cm ao lado. 4. Parafuse devagar.'],
  ['Fita de borda soltando', '1. Coloque um pano por cima. 2. Passe ferro morno. 3. Pressione com um taco de madeira até esfriar.']];
const DUVIDA_LOJA = [
  'Medida de peça comprada diferente (perfil, rodízio, corrediça, grelha, forno, fita): siga o passo a passo do quadro ATENÇÃO.',
  'A loja sugere mudar uma medida ou material (outra espessura, outra fita): não aceite direto. Corrija no app pelo Editar e mande o pedido novo.',
  'A loja já desconta a fita no programa dela: use a coluna "Medida final". Se não desconta, use a coluna "Medida de corte". Nunca as duas.',
  'A chapa da loja tem outro tamanho: sem problema, a loja refaz o plano de corte. As medidas das peças não mudam.',
  'Dúvida sobre uma usinagem (recorte, furo): peça para a loja olhar o desenho de usinagem, que tem todas as medidas a partir das bordas.',
  'Ao receber as peças: confira cada uma com a trena e com a coluna "Medida final" antes de sair da loja. Diferença de até 1 mm é normal, mas a frente interna e a traseira da gaveta não podem vir maiores. Fora disso, peça a troca na hora.'];
const DIVERGENCIA = [
  'Não mande cortar ainda.',
  'Anote a medida real da peça comprada (meça com a trena ou leia na embalagem).',
  'No app, toque em Editar no item e digite a medida nova.',
  'Leia o quadro "O que mudou": ele mostra cada peça que mudou de medida.',
  'Gere o pedido de novo: ele sai com a versão nova na capa.',
  'Mande à loja só a versão nova e peça para descartar a antiga.',
  'Se o projeto já estava aprovado ou cortado, a peça já cortada pode não servir: confira no quadro "O que mudou" antes de comprar de novo.'];

// puxador cava reto (Klaus 22/12): onde vai cada tira atrás da porta, medida pela própria porta (deitada, face de dentro para cima)
function cavaPorta(d, id) {
  const S = d.cavS || [], bordaDe = d.cavPos === 'topo' ? 'de cima' : d.cavPos === 'baixo' ? 'de baixo' : 'do lado que abre (oposto à dobradiça)', xD = q => d.lado === 'esq' ? q.x - d.x : d.x + d.w - q.x - q.w;
  return S.filter(q => q.cod === 'cavC').map((q, i) => { const fu = S.filter(x => x.cod === 'cavF')[i], ref = x => d.cavPos === 'lado' ? `${n(x.y - d.y)} mm da borda de baixo da porta` : `${n(xD(x))} mm da borda da dobradiça`;
    return `calço ${id('cavC', q)} (${n(Math.max(q.w, q.h))} × ${n(Math.min(q.w, q.h))} mm) a ${MOVEL.CAVA_CANAL} mm da borda ${bordaDe} e a ${ref(q)}; por cima dele, o fundo ${id('cavF', fu)} (${n(Math.max(fu.w, fu.h))} × ${n(Math.min(fu.w, fu.h))} mm) a ${ref(fu)}, alinhado com o calço na borda de dentro e passando da porta na borda da cava`; });
}
const idTira = pecas => (cod, q) => (pecas.find(x => x.cod === cod && Math.abs(x.L - Math.max(q.w, q.h)) < 0.6 && Math.abs(x.C - Math.min(q.w, q.h)) < 0.6) || pecas.find(x => x.cod === cod) || {}).id || '';

function atencao(r) {
  const o = r.p.opt, rows = [];
  if (r.nGav && o.puxador.tipo === 'perfil') rows.push(['Perfil puxador', `Para MDF 18 mm, encaixe na borda (tipo SP0046); ${n(o.puxador.h)} mm acima da chapa`, 'Quanto o perfil sobe acima da chapa e se o encaixe é para 18 mm.', '1. Meça no perfil da loja quanto ele sobe acima da chapa. 2. No app, Perfil > Editar > digite a medida. 3. A frente das gavetas muda de altura. 4. Gere o pedido novo.']);
  if (r.recorte) rows.push(['Rodapé da casa', `${o.rodCasa.h} mm de altura × ${o.rodCasa.e} mm de espessura (recorte de ${r.recorte.h} × ${r.recorte.e} mm nas laterais)`, 'Altura e espessura do rodapé na parede onde o móvel vai encostar.', '1. Meça com a trena em 2 pontos. 2. No app, Base do móvel > Editar > Rodapé da casa. 3. O recorte das laterais muda. 4. Gere o pedido novo.']);
  if (r.bs && r.bs.temRc) rows.push(['Rodapé da casa', `${o.rodCasa.h} mm de altura × ${o.rodCasa.e} mm de espessura (base solta de ${r.bs.h} mm, ${r.bs.recT} mm longe da parede)`, 'Altura e espessura do rodapé na parede onde o móvel vai encostar.', '1. Meça com a trena em 2 pontos. 2. No app, Base do móvel > Editar > Rodapé da casa. 3. A base solta muda sozinha. 4. Gere o pedido novo.']);
  if (r.forro) rows.push(['Forro interno (chapa fina)', `MDF ${r.forro.esp} mm ${MOVEL.coresDe(o).dentro.txt}, conta feita com ${n(r.forro.e)} mm de espessura real`, 'A espessura real da chapa fina, com paquímetro, e se a loja passa fita nela.', '1. Se a loja não passa fita nessa espessura: no app, em "Fita: a partir de que chapa a loja passa", marque o que ela faz. O app troca o forro. 2. Meça a chapa em 3 pontos. 3. No app, Forro interno > Editar > digite a espessura medida. 4. A prateleira, a divisória e o forro mudam de medida. 5. Gere o pedido novo antes de cortar.']);
  if (o.rodizio.usa) rows.push(['Rodízio', `${o.rodizio.h} mm do chão até a placa, roda de ${o.rodizio.roda} mm, ${o.rodizio.cap} kg cada, 2 com freio`, 'A altura total do chão até a placa.', '1. Meça do chão até a placa de cima. 2. No app, Rodízio > Editar > escolha a altura. 3. A altura da caixa e dos andares muda. 4. Gere o pedido novo.']);
  const CF = MOVEL.corrDe(o);
  if (r.gav.length && CF.tipo === 'oculta') rows.push(['Corrediça oculta', `${CF.marca || CF.nome}${o.corredica.amort ? ', com amortecedor' : ''}, ${r.gavs.map(x => x.cor).filter((v, j, a) => a.indexOf(v) === j).join(' e ')} mm. Gaveta ${n(CF.intOc)} mm mais estreita que o vão por dentro (${n(CF.folgaOc)} mm por fora)${CF.folgaMais ? ', mais 1 mm de folga que o app já deixou' : ''}, ${CF.menosComp ? n(CF.menosComp) + ' mm mais curta que a corrediça' : 'do comprimento da corrediça'}, fundo ${n(CF.rebaixo)} mm acima da borda`, 'No manual da marca: quanto a gaveta é mais estreita que o vão, o comprimento da gaveta, a altura do fundo e a grossura máxima da lateral. Cada marca é diferente.', '1. Leia o manual que vem na caixa. 2. No app, Corrediça > Editar > mude os números. 3. A caixa da gaveta muda. 4. Gere o pedido novo. Nunca troque de marca depois de cortar.']);
  r.gav.forEach((g, i) => { if (i === 0 && CF.tipo !== 'oculta') rows.push(['Corrediça', `Telescópica${o.corredica.amort ? ' com amortecedor' : ''}, ${r.gavs.map(x => x.cor).filter((v, j, a) => a.indexOf(v) === j).join(' e ')} mm, ${n(o.corredica.folga)} mm por lado, ${HC_TXT} mm de altura`, 'O comprimento, a folga por lado e a altura (o gabarito usa 45 mm).', '1. Leia na embalagem o comprimento e a folga. 2. No app, Corrediça > Editar. 3. A caixa da gaveta muda. 4. Gere o pedido novo. Nunca compre maior que o do projeto.']); });
  { const d = (r.gavs || [])[0], f = d && d.fg; if (f && f.fix === 'rasgo') rows.push(['Rasgo do fundo das gavetas', `${n(f.larg)} mm de largura × ${n(f.prof)} mm de fundura, a ${n(f.y)} mm da borda de baixo da lateral, para fundo de ${f.esp} mm`, 'Se a loja faz o rasgo e a espessura real da chapa do fundo. Encaixe um pedaço do fundo no primeiro rasgo antes de fazer os outros.', '1. Se a loja não faz: no app, em "Fundo das gavetas", escolha outra forma, e as peças mudam. 2. Se a chapa for mais grossa ou mais fina: digite em "Medidas reais" e o rasgo muda. 3. Gere o pedido novo antes de cortar.']); }
  if (r.forno) {
    rows.push(['Grelha de ventilação', `Recorte de cerca de ${o.grelha.L} × ${o.grelha.A} mm`, 'O tamanho do recorte que a grelha pede.', '1. Leia na embalagem a medida do recorte. 2. No app, Grelha > Editar. 3. Só a usinagem do fundo muda. 4. Gere o pedido novo.']);
    rows.push(['Forno', `${n(r.forno.fL / 10)} × ${n(r.forno.fA / 10)} × ${n(r.forno.fP / 10)} cm, cerca de ${r.forno.peso} kg`, 'As medidas do forno real.', '1. Meça largura, altura e fundo do forno (com puxador e pés). 2. No app, Forno > Editar. 3. O nicho e o móvel podem mudar. 4. Gere o pedido novo.']);
  }
  if (r.led) { const l = r.led; rows.push(['Perfil de LED', l.modo === 'sobrepor' ? 'De sobrepor, com difusor, sem rasgo' : `Rasgo de ${n(l.larg)} × ${n(l.prof)} mm, a ${n(l.y)} mm da borda de trás`, 'A largura e a fundura da parte do perfil que entra no rasgo. Compre o perfil antes de cortar.', '1. Meça o perfil com o paquímetro. 2. No app, em LED, digite a largura e a fundura do rasgo. 3. As usinagens mudam. 4. Gere o pedido novo.']); }
  if ((r.vidros || []).length) rows.push(['Porta de vidro', [...new Set(r.vidros.map(d => `${n(d.w)} × ${n(d.h)} mm`))].join(' e ') + ', com moldura de alumínio', 'Com a caixa montada, a medida do vão. Encomende só depois.', '1. Meça a caixa pronta. 2. Anote na Folha da vidraçaria. 3. A vidraçaria faz pela medida anotada. O corte do MDF não muda.']);
  if (r.nPor) rows.push(['Dobradiça', `Caneco de 35 mm, ${[...new Set(r.portas.map(d => d.dob))].join(' e ')}, com amortecedor`, 'O tipo (reta, curva ou supercurva) e o caneco de 35 mm.', '1. Compare com a tabela de ferragens: a reta serve quando a porta cobre de 8 a 19 mm da chapa; a curva, de 2 a 11 mm; a supercurva, em porta embutida. 2. Se o caneco não for 35 mm, peça a furação do tamanho certo. 3. Não troque o tipo sem refazer no app (Frentes > Editar).']);
  if ((r.pints || []).some(x => !x.fixa)) rows.push(['Pino de prateleira', 'Pino de 5 mm', 'A grossura do pino.', '1. Meça o pino. 2. Use broca da mesma medida do pino. 3. Nada muda no corte.']);
  { const fin = r.pecas.filter(x => /^(foLat|foHor|fundo)$/.test(x.cod) && x.mais + x.menos > 0 && x.esp < 15); if (fin.length) rows.push(['Fita em chapa fina', `${fin.map(x => x.id).join(', ')}: ${[...new Set(fin.map(x => x.esp))].join(' e ')} mm com fita`, 'Se a máquina da loja passa fita nessa espessura. A fita é sempre na máquina.', '1. Pergunte a partir de quantos mm a loja passa fita. 2. No app, marque em "Fita: a partir de que chapa a loja passa". 3. O app troca essas chapas e refaz as medidas. 4. Gere o pedido novo.']); }
  rows.push(['Fita de borda', `${MOVEL.coresDe(o).lista.map(c => c.txt).join(' e ')}, ${o.fitaLarg} × ${n(o.fita)} mm`, 'A espessura da fita.', '1. Pergunte à loja a espessura da fita. 2. No app, Fita > Editar. 3. As medidas de corte mudam. 4. Gere o pedido novo.']);
  return rows;
}

// LED (Klaus 24/12): preparar o perfil com as peças ainda soltas
function passoLed(r) {
  const o = r.p.opt, L = r.led, rg = L.modo !== 'sobrepor', ps = r.pecas.filter(x => x.led && !x.led.fio), fu = r.pecas.find(x => x.led && x.led.fio), pd = L.runs.map(x => `${x.qtd} de ${n(x.comp)} mm (${x.onde})`).join('; ');
  return { t: rg ? `LED: conferir os rasgos e cortar o perfil (${ps.map(x => x.id).join(', ')})` : 'LED: cortar o perfil de sobrepor', tp: '40 min · 1 pessoa', usa: `Perfil de LED com difusor, fita de LED 12 V, ${rg ? ps.map(x => x.id).join(', ') + ', ' : ''}arco de serra pequeno, trena, tesoura, furadeira com broca de 8 mm, fita crepe.`,
    sub: ['Faça isto antes de montar a caixa, com as peças ainda soltas na mesa.',
      `Pedaços de perfil deste módulo: ${pd}. Meça de novo o vão antes de cortar e deixe o perfil 1 mm menor.`,
      rg ? `Encaixe o perfil a seco no rasgo de cada peça. O rasgo fica a ${n(L.y)} mm da borda de trás e tem ${n(L.larg)} × ${n(L.prof)} mm. O perfil entra com a mão e fica rente. Tire de novo e guarde.` : `O perfil vai por baixo da peça, a ${n(L.y)} mm da borda de trás. Risque a linha e fure só até 10 mm de fundo, com broca de 2,5 mm, para os parafusos curtos do kit.`,
      'Corte a fita de LED só nas marcas de tesoura, um pouco menor que o perfil. Cole a fita dentro do perfil e deixe o fio sair sempre pelo mesmo lado: o esquerdo, com o móvel de frente.',
      fu ? `Fio: no fundo ${fu.id} há um canal nas costas, a ${n(fu.led.y)} mm da borda (${fu.led.borda}). Com a broca de 8 mm, fure o fundo dentro do canal, logo abaixo de cada peça que leva fita. O fio de cada fita passa pelo furo e desce pelo canal, escondido atrás do móvel.` : r.emb && !(o._acima && !o.parede) ? 'Fio: na loja de LED, compre canaleta adesiva fina. O fio desce por ela no canto de trás do lado esquerdo.' : 'Fio: na prateleira do nicho, no canto de trás, faça um furo de 8 mm por coluna. Os fios descem por ali para trás das portas, onde fica a fonte.',
      'Ligue cada pedaço na fonte antes de colar e veja se acende inteiro. Só cole ou aperte o perfil depois da caixa montada e limpa.'],
    at: 'Ligue sempre com a fonte de 12 V. A fita ligada direto na tomada queima e dá choque. A ligação na tomada (110 ou 220 V) é serviço de eletricista.',
    se: rg ? 'Se o perfil não entrar, não force: meça a largura e a fundura dele com o paquímetro e compare com o rasgo. Rasgo apertado se acerta com lixa. Rasgo largo se resolve com um fio de silicone.' : 'Se o perfil soltar, limpe com álcool e use os parafusos curtos do kit.',
    conf: 'Cada perfil encaixa no lugar dele, e todos os pedaços acenderam no teste.', fig: rg ? 'led' : null };
}
// porta de vidro: quem faz é a vidraçaria. Só se encomenda com a caixa pronta e medida
function passoVidro(r) {
  const vs = r.vidros, d = vs[0], nd = vs.reduce((s, x) => s + x.nd, 0);
  return { t: 'Portas de vidro', tp: '60 min · 2 adultos', usa: `${vs.length} portas de vidro prontas (${n(d.w)} × ${n(d.h)} mm cada), ${nd} dobradiças para moldura de alumínio, parafusos 3,5 × 14, luvas, trena, lápis.`,
    sub: ['Encomende as portas só depois da caixa montada. Meça o vão em 3 alturas e em 3 larguras, anote na Folha da vidraçaria e mande a menor medida.',
      'Quando chegarem, confira largura, altura e o lado das dobradiças antes de tirar o plástico.',
      `Marque nas laterais, por dentro, a altura de cada dobradiça a partir da borda de baixo da porta: ${lst(d.dy)} mm. A porta começa ${n(Math.abs(d.y))} mm ${d.y >= 0 ? 'acima' : 'abaixo'} da parte de baixo da caixa.`,
      'Parafuse os calços das dobradiças nas laterais, com furo-piloto de 2,5 mm. Siga a distância da frente que está no papel da dobradiça.',
      'Com luvas e em 2 pessoas, uma segura a porta e a outra encaixa as dobradiças, de cima para baixo. Regule até a fresta do meio ficar igual, de 3 mm.'],
    at: 'Vidro sempre temperado. Nunca apoie a porta de canto no chão duro: vidro temperado estoura pela quina. Coloque as portas por último, com o móvel já preso na parede.',
    se: 'Se a porta ficar torta, regule primeiro a dobradiça de cima. Se não couber, não lixe a moldura: volte à vidraçaria com as medidas anotadas.',
    conf: 'As portas abrem sem raspar e param fechadas, com a fresta do meio reta.' };
}
// juntar a estante da sala no lugar (Klaus 24/12)
function juntarEstante(R) {
  const e = R.p.estante, c = MOVEL.estanteConta(R.p), cm = v => n(v / 10), pos = (g, k) => R.pos.find(q => q.r.mod.grupo === g && q.r.mod.parte === k), t = R.p.opt.t, comp = t >= 18 ? 30 : 25;
  const baixo = R.pos.filter(q => q.r.mod.parte === 'baixo').sort((a, b) => a.x - b.x), cima = [pos('tv', 'meio'), pos('tv', 'cima'), pos('cafe', 'cima'), pos('cris', 'cima')].filter(Boolean), nm = q => q.r.mod.nome, led = R.led, canal = led && led.modo !== 'sobrepor', fonteEm = 'atrás da porta do meio do módulo da TV';
  const kg = q => Math.round(q.r.kg), dob = v => Math.max(...v);
  const P = [
    { t: 'Conferir a sala e marcar a parede', tp: '30 min · 2 pessoas', usa: 'Trena, nível, lápis, fita crepe.', sub: [
      `Meça a largura da parede em 3 alturas e a altura do teto em 3 pontos. O projeto usa ${cm(e.larg)} cm de largura e ${cm(e.alt)} cm de altura. ${e.folgaL || e.folgaT ? 'Vale sempre a menor medida.' : 'Essa medida já é a do móvel, com a folga descontada antes: a parede e o teto precisam ser maiores que isso em todos os pontos.'}`,
      `Risque na parede, com o nível, a linha de cima das caixas de baixo: ${cm(c.y)} cm do chão. Se o chão for torto, comece pelo ponto mais alto dele.`,
      `Risque as linhas em pé de cada módulo, a partir do canto esquerdo: ${baixo.map(q => `${nm(q).split(',')[0]} de ${cm(q.x)} a ${cm(q.x + q.r.p.L)} cm`).join('; ')}. ${e.folgaL ? `Sobra ${cm(e.folgaL / 2)} cm em cada ponta, de propósito.` : 'O que a parede tiver a mais, divida por igual nas 2 pontas.'}`,
      `Marque com fita crepe onde passam canos e fios e onde estão as tomadas. A tomada da TV fica melhor atrás do vão da TV, e a dos aparelhos ${led ? 'e da fonte do LED ' : ''}no nicho deles.`],
      at: 'Nunca fure em linha reta acima ou abaixo de tomada, interruptor ou registro.', se: `Se a sala tiver menos que ${cm(e.larg - e.folgaL + (e.folgaL ? 10 : 0))} cm de largura ou ${cm(e.alt - e.folgaT + (e.folgaT ? 10 : 0))} cm de altura em algum ponto, pare. Corrija o espaço no app antes de cortar.`, conf: 'As linhas estão no nível e no prumo, e as tomadas estão marcadas.' },
    { t: 'Caixas de baixo', tp: '60 min · 2 pessoas', usa: `As 3 caixas de baixo, parafusos 4,0 × ${comp}, calços, grampos, nível, broca de 3 mm e de 10 mm.`, sub: [
      baixo[0].r.bs ? `Ponha as 3 bases soltas no chão, com ${cm(baixo[0].r.bs.recT)} cm livres até a parede, por causa do rodapé da casa. Acerte o nível das 3 juntas com calços.` : 'Ponha as 3 caixas no lugar e acerte o nível delas com calços.',
      `Coloque as caixas nesta ordem, da esquerda para a direita: ${baixo.map(nm).join(', ')}. Encoste na parede, com as frentes rentes e a parte de cima na linha riscada.`,
      ...(baixo.some(q => (q.r.gis || []).length) ? [`${baixo.filter(q => q.r.gis.length).map(nm).join(' e ')}: tire as gavetas antes de carregar e trabalhe pelo lado da caixa da TV, porque o caixote das gavetas fecha o outro lado. Os parafusos e os furos dos fios são feitos de dentro da caixa da TV.`] : []),
      `Prenda as vizinhas com grampos. Por dentro, faça 3 furos-piloto atravessando as 2 laterais encostadas (perto de cima, no meio e perto de baixo, a 5 cm da frente) e parafuse com 4,0 × ${comp}.`,
      ...(led ? [`Fios: faça um furo de 10 mm atravessando as 2 laterais, atrás e em cima, com o centro a 25 mm do fundo e a 25 mm do tampo, entre a caixa da TV e cada vizinha que tem LED em cima. A fonte fica ${fonteEm}. Faça também 4 furos de 10 mm na prateleira em cima dela, perto do fundo, para o calor sair pelo nicho.`] : [])],
      at: `O parafuso de ${comp} mm é o máximo para unir duas chapas de ${t} mm. Um maior aparece do outro lado.`, se: 'Se as frentes não ficarem rentes, solte os grampos, calce a caixa mais baixa e aperte de novo.', conf: `As 3 caixas formam uma linha só em cima, a ${cm(c.y)} cm do chão. Com a base das caixas de cima, o buffet fica a ${cm(e.buffet)} cm.` },
    { t: 'Caixas de cima, uma de cada vez', tp: '2 h 30 min · 3 adultos', usa: 'Caixas de cima sem as portas, parafusos 5 × 60 com bucha 8 mm e arruela, furadeira com broca de 8 mm para parede e de 5 mm para madeira, nível, escada firme.', sub: [
      `Ordem: ${cima.map(q => `${nm(q)} (cerca de ${kg(q)} kg)`).join(', depois ')}. Tire as portas e as prateleiras soltas antes de levantar.`,
      `Levante cada caixa <b>já em pé</b>, reta. Não dá para tombar a caixa em cima do buffet: na diagonal ela bate no teto. ${e.folgaT ? `Sobram só ${cm(e.folgaT)} cm em cima.` : 'Em cima só sobra a folga que você deixou ao medir.'}`,
      ...(canal ? ['Antes de levantar, faça os entalhes para os fios: na borda de trás do tampo e da base, na linha do canal do fundo, corte 25 × 12 mm com a tico-tico. Faça igual no tampo da caixa de baixo.' + (baixo.some(q => q.r.emb) ? ' No fundo dela, que fica por dentro, corte um entalhe de 25 mm de largura por 30 mm de altura na borda de cima, na mesma linha: é por ele que os fios entram na caixa.' : '') + ' Assim o canal continua de uma caixa para a outra. Deixe os fios já passados e com 1 m de sobra.'] : []),
      ...cima.map(q => { const f = q.r.paredeFix || { xs: [], ys: [0, 0] }, r = q.r; return `${nm(q)}: a parte de baixo fica a ${cm(q.y)} cm do chão e o lado esquerdo a ${cm(q.x)} cm do canto. Fure o fundo com 5 mm em 2 fileiras, a ${n(r.H - r.t - f.ys[0])} mm abaixo do tampo e a ${n(f.ys[1] - r.t)} mm acima da base, a ${lst(f.xs.map(x => x + r.t))} mm da lateral esquerda (por fora). Marque a parede pelos furos, afaste a caixa, fure com 8 mm, ponha as buchas e parafuse com arruela, primeiro em cima.`; }),
      ...(R.mods.some(m => m.td) ? ['Confira o encontro: as laterais de cima apoiam direto em cima das laterais de baixo. Acerte até a coluna ficar reta de cima a baixo, na frente e de lado.'] : []),
      ...(R.mods.some(m => m.lb) ? ['Confira o encontro: a base da caixa de cima e o tampo da de baixo vão os dois de ponta a ponta. Acerte as frentes e os lados até as duas chapas ficarem rentes, uma em cima da outra.'] : []),
      `Por dentro, parafuse a base da caixa de cima no tampo da de baixo (2 parafusos 4,0 × ${comp} de cada lado, a 5 cm da frente e de trás). Una também as vizinhas, com 3 parafusos pelas laterais.`],
      at: `${canal ? 'Não fure em cima do canal dos fios. ' : ''}As caixas de cima só ficam seguras parafusadas na parede. Não solte a caixa antes de apertar os parafusos de cima.`, se: 'Se a parede for de gesso (drywall), pare: use bucha própria e prenda nos montantes de metal. Se um furo cair num tijolo que esfarela, mude o furo 3 cm para o lado.', conf: 'As caixas não mexem quando você puxa, e as frentes estão na mesma linha das de baixo.' },
    ...(led ? [{ t: 'Ligar o LED', tp: '60 min · 1 pessoa e um eletricista', usa: `Fonte${led.nFonte > 1 ? 's' : ''} 12 V, conectores, interruptor ou sensor, fita isolante.`, sub: [
      `Leve todos os fios até a fonte, ${fonteEm}. Cada fita tem o seu par de fios: nunca ligue uma fita no fim da outra.`,
      `Ligue todos os fios vermelhos (+) juntos na saída + da fonte e os pretos (-) na saída -, passando pelo interruptor. As fitas gastam ${led.watts} W.`,
      'Acenda e deixe ligado 1 hora. A fonte pode ficar morna, mas dá para segurar com a mão.', 'Encaixe os difusores e feche as pontas com as tampinhas.'],
      at: 'Desligue o disjuntor antes de mexer na tomada. A parte de 110 ou 220 V é do eletricista. Não cubra a fonte.', se: 'Se uma fita não acender, troque o vermelho com o preto dela. Se a ponta ficar mais fraca, leve um fio direto da fonte até essa ponta.', conf: 'Todas as fitas acendem com a mesma cor e a mesma força.' }] : []),
    { t: 'TV e portas', tp: '60 min · 2 adultos', usa: 'Suporte da TV, parafusos e buchas do suporte, broca para parede, portas, chave Phillips.', sub: [
      `Suporte da TV: fure o painel e a parede no mesmo lugar. Os parafusos atravessam o fundo do móvel (${n(t)} mm) e prendem na <b>parede</b>. Compre parafusos 2 cm mais compridos que os do kit.`,
      `Antes de comprar a TV ou o suporte, confira: o vão tem ${cm(e.tvL)} cm de largura e ${cm(e.tvA)} cm de altura. Deixe 5 cm livres em volta para o calor sair.`,
      'Passe o cabo da TV por um furo de 5 cm no fundo, escondido atrás dela.',
      `Coloque as portas de MDF, regule as dobradiças até a fresta ficar igual, de 3 mm${R.p.opt.puxador.tipo === 'nenhum' ? ', e prenda um fecho toque por porta, no canto que abre' : ''}. ${(R.vidros || []).length ? 'As portas de vidro entram por último.' : ''}`],
      at: 'O MDF sozinho não segura a TV. O parafuso tem que entrar na parede.', se: 'Se o fio do LED passar onde vai o suporte, mude o suporte de lugar. O canal fica do lado esquerdo do painel.', conf: 'A TV está firme e no nível, e todas as portas abrem sem bater uma na outra.' }];
  return P;
}
function passos(r) {
  const o = r.p.opt, t = r.t, P = [], id = r.idDe, esp = r.fix.esp;
  const nb = MOVEL.nPar(r.Dcx, esp), np = MOVEL.nPar(r.Din, esp);
  const posB = MOVEL.pos(r.Dcx, nb), rcF = r.forro ? r.forro.rec : 0, posP = MOVEL.pos(r.Din, np).map(z => z + rcF);   // rcF: filete da frente do forro
  const cols = r.colunas || [{ andares: r.andares, w: r.Wi, x0: 0 }], nC = cols.length;
  const prats = cols[0].andares.filter(a => a.pratY !== undefined), pratsD = cols[nC - 1].andares.filter(a => a.pratY !== undefined);
  const parafLat = 2 * nb + (prats.length + pratsD.length) * np;
  const temDiv = r.andares.some(a => a.tipo === 'gavetas' && a.n > 1);

  if (r.led) P.push(passoLed(r));
  if (r.emb) {
    const sub = ['Deite o fundo ' + id('fundo') + ' sobre o papelão. Escolha uma face e escreva "TRÁS" nela a lápis. É a face que vai ficar virada para fora, atrás do móvel.',
      `Gire a peça para a borda de ${n(r.Wi)} mm ficar deitada (largura) e a de ${n(r.Hi)} mm ficar em pé (altura). Escreva "CIMA" perto da borda de cima.`];
    if (r.forno) {
      const f = r.forno, gx = r.usin ? r.usin.gx : (r.Wi - o.grelha.L) / 2, topo = r.Hi - (f.y1 - t) ;
      const gy = f.y1 - t - 40; // topo do recorte, medido de baixo do fundo
      sub.push(`Recorte da grelha: meça ${n(r.Hi - gy)} mm a partir da borda de cima e risque uma linha de lado a lado. ${nC > 1 ? `Com a face "TRÁS" para cima, meça ${n(gx)} mm a partir da borda esquerda e risque uma linha em pé. Meça mais ${o.grelha.L} mm e risque outra.` : `Meça ${n(gx)} mm a partir de cada lado e risque duas linhas em pé.`} Desenhe o retângulo de ${o.grelha.L} × ${o.grelha.A} mm que começa nessas linhas.`,
        'Apoie a grelha que você comprou sobre o desenho. Se a moldura dela pedir outro tamanho de recorte, redesenhe pelo tamanho da grelha.',
        'Faça um furo de 8 mm dentro de cada canto do retângulo. Esses furos servem para a lâmina da tico-tico entrar.',
        'Com o adulto: corte pela linha com a tico-tico, de um furo até o outro. Lixe as bordas do corte.',
        `Furo do plugue: com a face "TRÁS" para cima, marque um ponto a ${n(r.usin ? r.usin.px : 100)} mm da borda esquerda e a ${n(f.y0 - t + 80)} mm da borda de baixo.`,
        'Com o adulto: fure com a serra copo de 80 mm até a ponta da broca do meio aparecer do outro lado. Vire a peça e termine o furo por esse lado. Assim a borda não lasca.');
    }
    P.push({ t: `Preparar o fundo (${id('fundo')})`, tp: r.forno ? '40 min · 1 pessoa + 1 adulto para serrar' : '10 min · 1 pessoa',
      usa: `${id('fundo')}, trena, esquadro, lápis` + (r.forno ? ', furadeira com broca de 8 mm, serra tico-tico, serra copo de 80 mm, lixa, óculos. Se a loja já fez o recorte e o furo, pule as partes de serrar.' : '.'),
      sub, at: r.forno ? 'As serras só com um adulto e com óculos de proteção.' : '',
      se: 'Se o recorte ou o furo não estiverem no lugar do desenho, pare e não monte o fundo. Meça de novo a partir da borda de baixo e da lateral. Se a loja usinou errado, fotografe com a trena encostada e peça a troca.',
      conf: r.forno ? (nC > 1 ? 'Com a face "TRÁS" virada para você, o recorte e o furo ficam atrás da coluna do forno (vista de trás, ela fica do lado oposto ao da frente).' : 'Com a face "TRÁS" virada para você, o recorte fica em cima e o furo fica à esquerda (com o móvel de frente, ele fica à direita).') : 'A face "TRÁS" está marcada e a borda de cima também.', fig: r.forno ? 'fundo' : null });
  }

  const fo = r.forro, cL = fo ? r.fix.compL : 40;
  const lb = r.lb || 0;   // base de ponta a ponta (Klaus 26/12): a lateral fica em cima da base, e as medidas dela começam ali
  const td = r.td, tt = td ? 0 : t, latP = r.pecas.find(x => x.cod === 'lat') || {}, fL = (Math.abs(latP.L - r.Dcx) < 0.6 && latP.C < latP.L ? latP.mais : latP.menos) || 0, topoL = !!td && !o._acima && !o.tamp.usa;   // td: caixa fechada por dentro (Klaus 26/12), o tampo entra entre as laterais, que vão inteiras
  const subL = [td ? 'Esta caixa é fechada <b>por dentro</b>: as laterais vão inteiras, de cima a baixo, e o tampo e a base ficam entre elas. ' + (fL === 1 ? `Uma ponta da lateral tem fita e a outra não: a ponta com fita vai para <b>${topoL ? 'cima' : 'baixo'}</b>. Escreva "CIMA" na ponta certa.` : `As duas pontas ${fL ? 'têm' : 'não têm'} fita: escolha a de cima e escreva "CIMA" nela.`) : lb ? 'As duas pontas de cada lateral <b>não têm fita</b>: uma fica embaixo do tampo e a outra em cima da base. Escolha a ponta de cima e escreva "CIMA" nela.' : 'Descubra a borda de cima de cada lateral: é a que vai ficar embaixo do tampo e por isso <b>não tem fita</b>.',
    'Escolha qual lateral vai ser a esquerda e qual a direita. Escreva "ESQ" e "DIR" na face que vai ficar <b>para dentro</b> do móvel.',
    'Escolha a borda da frente de cada lateral e escreva "FRENTE" nela. A partir de agora, todas as medidas saem <b>da frente</b> e <b>de baixo</b>.',
    lb ? 'Deite uma lateral com a face de dentro para cima. A base não encosta nesta face: ela vai embaixo da lateral, de ponta a ponta.' : `Deite uma lateral com a face de dentro para cima. A partir de baixo, marque ${n(t)} mm e risque com o esquadro de lado a lado. A faixa de 0 a ${n(t)} mm é o lugar da base.`];
  if (r.rp) subL.splice(3, 0, `Rodapé: esta lateral desce até o chão. No pé dela, marque ${n(r.hRod)} mm e risque de lado a lado. <b>Essa linha passa a ser o "baixo"</b>: todas as medidas deste passo saem dela, não do pé da lateral.`);
  if (r.recorte) subL.push(`Recorte do rodapé da casa: no canto de baixo, atrás (no pé da lateral, do lado oposto à FRENTE), marque ${n(r.recorte.h)} mm de altura e ${n(r.recorte.e)} mm de fundo e corte esse retângulo. Peça para a loja fazer, ou use serra tico-tico com um adulto. É por ele que o móvel passa por cima do rodapé da casa e encosta na parede.`);
  if (fo && prats.length) subL.push('As prateleiras só entram depois do forro, mas os furos delas são feitos agora, com a lateral ainda solta: é mais fácil e mais exato.');
  prats.forEach((a, i) => subL.push(`Ainda a partir de baixo, marque ${n(a.pratY - lb)} mm e ${n(a.pratY + t - lb)} mm e risque as duas linhas. A faixa entre elas é o lugar da prateleira ${prats.length > 1 ? i + 1 : ''}. Faça um "x" grande dentro dela.`));
  if (!lb) subL.push(`Pontos dos parafusos da base: no meio da faixa da base (${n(t / 2)} mm de baixo), marque ${nb} pontos a partir da frente: ${lst(posB)} mm.`);
  const hL = r.H, txTp = `Tampo: marque ${n(hL - t)} mm de baixo e risque de lado a lado. A faixa daí até em cima (${n(hL)} mm) é o lugar do tampo. No meio dela (${n(hL - t / 2)} mm), marque ${nb} pontos a partir da frente: ${lst(posB)} mm.`;
  if (td) subL.push(txTp);
  prats.forEach(a => subL.push(`Pontos da prateleira: no meio da faixa (${n(a.pratY + t / 2 - lb)} mm de baixo), marque ${np} pontos a partir da frente: ${lst(posP)} mm.`));
  const bz = r.bau, nbf = bz ? MOVEL.nPar(bz.hF, esp) : 0;
  if (bz) { subL[0] = 'Descubra a borda de cima de cada lateral: é a que vai ficar embaixo da tampa do baú e por isso <b>não tem fita</b>.';
    subL.push(`Frente fixa do baú: na borda da FRENTE, marque a faixa de 0 a ${n(t)} mm (a espessura da frente fixa), de ${n(bz.a.y0)} mm até o topo (${n(bz.a.y1)} mm de baixo). No meio dela (${n(t / 2)} mm da frente), marque ${nbf} pontos a partir de ${n(bz.a.y0)} mm: ${lst(MOVEL.pos(bz.hF, nbf).map(v => v + bz.a.y0))} mm de baixo.`); }
  const nFurL = (lb ? 0 : nb) + (td ? nb : 0) + prats.length * np + nbf;
  if (nFurL) subL.push(`Fure os ${nFurL} pontos com a broca de 3 mm, de dentro para fora, atravessando a lateral.`, 'Vire a lateral. Pelo lado de fora, escareie os furos.'); else subL.push('Esta lateral não leva furo: os parafusos dela entram por baixo, pela base, e por cima, pelo tampo.');
  if (nC > 1) {
    subL.push('Na outra lateral (DIR), ' + (lb ? 'escreva "CIMA" e "FRENTE" do mesmo jeito' : 'marque a base' + (td ? ' e o tampo' : '') + ' do mesmo jeito') + '. As prateleiras dela são outras, porque ela fica do lado da última coluna:');
    pratsD.forEach(a => subL.push(`Faixa de ${n(a.pratY - lb)} a ${n(a.pratY + t - lb)} mm de baixo; no meio dela (${n(a.pratY + t / 2 - lb)} mm), ${np} pontos a partir da frente: ${lst(posP)} mm.`));
    subL.push('Fure e escareie como na primeira. Confira com o desenho da lateral DIR no passo "Segunda lateral".');
  } else subL.push('Repita tudo na outra lateral.');
  P.push({ t: `${nFurL + pratsD.length ? 'Marcar e furar' : 'Marcar'} as laterais (${id('lat')})`, tp: '40 min · 1 pessoa', usa: `As 2 laterais ${id('lat')}, trena, esquadro, lápis, parafusadeira, broca de 3 mm, broca escareadora.`, sub: subL,
    at: 'As duas laterais são espelhadas: numa, a frente fica à esquerda; na outra, à direita. Por isso meça sempre a partir da borda escrita "FRENTE".',
    se: 'Se errar uma marca, apague ou risque com um "x" e marque de novo. Se furou no lugar errado, não use esse furo: tampe com tapa-furo ou massa e fure 2 cm ao lado.',
    conf: nC > 1 ? 'Confira cada faixa com o desenho: a lateral ESQ tem as prateleiras da coluna 1 e a DIR as da última coluna.' : 'Coloque as duas laterais lado a lado, com as faces de dentro viradas uma para a outra: as faixas e os furos ficam na mesma altura.', fig: 'lateral' });
  if (lb) P.push({ t: `Marcar e furar a base (${id('base')})`, tp: '15 min · 1 pessoa', usa: `Base ${id('base')}, trena, esquadro, lápis, broca de 3 mm, broca escareadora.`,
    sub: [`Esta base tem a largura toda da caixa (${n(r.W)} mm), igual ao tampo, e tem fita nas 2 pontas. Escreva "BAIXO" na face que vai ficar para baixo.`,
      `Na face BAIXO, risque duas linhas de frente a trás, a ${n(t / 2)} mm de cada ponta (o meio da espessura das laterais).`,
      `Nas linhas, marque ${nb} pontos a partir da frente: ${lst(posB)} mm. Fure com a broca de 3 mm, atravessando, e escareie pela face BAIXO.`],
    at: 'Escareie bem: a cabeça do parafuso tem que ficar rente ou um pouco para dentro, porque esta caixa apoia em cima da outra.', se: 'Se furou no lugar errado, tampe com massa e fure 2 cm ao lado.', conf: 'Ponha a base em cima do tampo: as duas têm o mesmo tamanho, e as linhas de furos ficam no mesmo lugar.' });

  const subB = ['O móvel vai ser montado <b>deitado de costas</b>: as peças ficam em pé sobre a borda de trás, com a frente virada para cima.',
    'Coloque a lateral ESQ em pé sobre a borda de trás, com a face de dentro virada para o meio do papelão. A outra pessoa segura.',
    ...(lb ? [`Base: passe cola na ponta de baixo da lateral. Encoste a base ${id('base')} nela, com a face BAIXO para fora: a ponta da base fica rente à face de fora da lateral, e a frente rente à frente.`,
      'Pela face BAIXO, faça os furos-piloto entrando na ponta da lateral pelos furos que você já fez (técnica B). Fure devagar e bem reto.'] : [`Base: passe cola na ponta da base ${id('base')}. Encoste a base na faixa de 0 a ${n(t)} mm, com a frente rente à frente da lateral.`,
    'Pelo lado de fora da lateral, faça os furos-piloto entrando na base pelos furos que você já fez (técnica B).']),
    `Parafuse os ${nb} parafusos 4,0 × 40. Comece pelos das pontas e termine pelos do meio.`];
  if (prats.length && !fo) subB.push(`Prateleira${prats.length > 1 ? 's' : ''} ${id('prat')}: ela tem ${n(r.Din)} mm de fundo, ${r.Dcx - r.Din > 0.05 ? `${n(r.Dcx - r.Din)} mm a menos que a lateral, porque atrás dela entra o fundo. Coloque um calço de ${n(r.Dcx - r.Din)} mm no chão, embaixo dela, para a frente ficar rente à frente da lateral.` : 'o mesmo da lateral: não precisa de calço.'}`,
    'Passe cola na ponta da prateleira, encoste na faixa marcada, faça os furos-piloto e parafuse, como na base.');
  P.push({ t: nC > 1 ? 'Base e prateleiras da coluna 1 na lateral esquerda' : fo ? 'Base na lateral esquerda' : 'Base e prateleiras na lateral esquerda', tp: '40 min · 2 pessoas', usa: `Lateral ESQ, base ${id('base')}${prats.length && !fo ? ', prateleira ' + id('prat') : ''}, cola, ${nb + (fo ? 0 : prats.length * np)} parafusos 4,0 × 40, parafusadeira, broca de 3 mm, ${fo || !(r.Dcx - r.Din > 0.05) ? '' : `calço de ${n(r.Dcx - r.Din)} mm (sobra de MDF), `}esquadro.`, sub: subB,
    at: 'Antes de cada parafuso, confira se a frente da peça está rente com a frente da lateral. Passe a mão: não pode ter degrau.',
    se: 'Se a frente ficar com degrau, solte o parafuso, alinhe passando a mão e aperte de novo. Se o parafuso espanou, use a técnica C (palitos com cola).',
    conf: 'Encoste o esquadro entre a lateral e cada peça: os cantos têm que fechar em 90°.' });

  if (nC > 1) r.divCol.forEach((x, k) => {
    const prL = cols[k].andares.filter(a => a.pratY !== undefined), prR = cols[k + 1].andares.filter(a => a.pratY !== undefined);
    const nc = MOVEL.nCad(r.Din), pc = MOVEL.pos(r.Din, nc), calco = r.Dcx - r.Din > 0 ? n(r.Dcx - r.Din) : '';
    const sub = [`A divisória ${id('dcol')} fica em pé, entre a base e o tampo, e separa a coluna ${k + 1} da coluna ${k + 2}. Ela tem ${n(r.Din)} mm de fundo, como as prateleiras${calco ? `: trabalhe sempre com o calço de ${calco} mm embaixo dela` : ''}.`,
      'Escreva "ESQ" numa face e "DIR" na outra, e "FRENTE" na borda com fita. Todas as medidas saem de baixo e da frente.'];
    if (prL.length) sub.push(`Na face ESQ, marque as faixas das prateleiras da coluna ${k + 1}: ${prL.map(a => `de ${n(a.pratY - t)} a ${n(a.pratY)} mm`).join('; ')} (de baixo). No meio de cada faixa, marque ${np} pontos a partir da frente: ${lst(posP)} mm. Fure com a broca de 3 mm atravessando a peça e escareie na face DIR.`);
    if (prR.length) sub.push(`Na face DIR, risque as faixas das prateleiras da coluna ${k + 2}: ${prR.map(a => `de ${n(a.pratY - t)} a ${n(a.pratY)} mm`).join('; ')}. Nessas faixas não tem furo: essas prateleiras vão presas com cadeirinhas por baixo.`);
    sub.push(`Na base, risque por cima uma linha de frente a trás a ${n(x)} mm da lateral ESQ (medida por dentro): é o meio da divisória. Na face de baixo da base, risque a mesma linha a ${n(x + t)} mm da face de fora da lateral ESQ e marque ${np} pontos a partir da frente: ${lst(posP)} mm. Fure com a broca de 3 mm e escareie por baixo.`,
      `Passe cola na borda de baixo da divisória e coloque-a em pé sobre a linha, com a face ESQ virada para a lateral ESQ${calco ? ' e o calço embaixo' : ''}. A outra pessoa segura no esquadro enquanto você parafusa por baixo da base.`);
    if (prL.length) sub.push(`Prateleiras da coluna ${k + 1}: passe cola na ponta livre de cada uma, encaixe na faixa da face ESQ e parafuse pelos furos da face DIR (${np} parafusos em cada).`);
    if (prR.length) sub.push(`Prateleiras da coluna ${k + 2}: ${calco ? 'com o calço embaixo, ' : ''}apoie cada uma na sua faixa da face DIR. Por baixo da prateleira, encoste ${nc} cadeirinhas na divisória, a ${lst(pc)} mm da frente. Faça furo-piloto de 2,5 mm e parafuse na divisória e na prateleira. Apoie a outra ponta num calço até ela ser presa na ${k + 2 < nC - 1 ? 'próxima divisória' : 'lateral DIR'}.`);
    P.push({ t: `Divisória entre colunas (${id('dcol')})${nC > 2 ? ' ' + (k + 1) : ''}`, tp: '40 min · 2 pessoas',
      usa: `Divisória ${id('dcol')}${prR.length ? ', prateleira' + (prR.length > 1 ? 's' : '') + ' ' + id('prat') + ' da coluna ' + (k + 2) : ''}, cola, ${np * (1 + prL.length)} parafusos 4,0 × 40${prR.length ? ', ' + nc * prR.length + ' cadeirinhas com parafusos' : ''}, trena, esquadro, lápis, broca de 3 mm e de 2,5 mm, escareadora${calco ? ', calço de ' + calco + ' mm' : ''}.`,
      sub, at: 'A divisória tem que ficar em pé e no esquadro: se ela entortar, as prateleiras e as gavetas não encaixam.',
      se: 'Se uma prateleira não entrar na faixa, solte os parafusos de baixo da base, acerte a divisória e aperte de novo. Se um furo saiu no lugar errado, faça outro 2 cm ao lado.',
      conf: `Com a trena, a coluna ${k + 1} tem ${n(cols[k].w)} mm de vão na frente e atrás, e a divisória está no esquadro com a base.`, fig: 'dcol:' + k });
  });

  r.gav.forEach(g => {
    if (g.nc < 2) return;
    const cs = g.divX, pp = MOVEL.pos(r.Din, np), ab = g.cols.filter((v, i, a) => a.findIndex(w => Math.abs(w - v) < 0.05) === i);
    P.push({ t: `Divisória${g.nc > 2 ? 's' : ''} (${id('div')})`, tp: `${15 + 15 * (g.nc - 1)} min · 2 pessoas`, usa: `${g.nc - 1} divisória${g.nc > 2 ? 's' : ''} ${id('div')}, cola, ${2 * np * (g.nc - 1)} parafusos 4,0 × 40, calço, trena, esquadro, broca de 3 mm, escareadora.`,
      sub: ['A divisória fica em pé entre as peças de baixo e de cima do andar das gavetas e separa uma gaveta da outra.',
        (() => { const ca = cols.find(k => k.andares.includes(g.andar)) || cols[0], ia = ca.andares.indexOf(g.andar), ult = ia === ca.andares.length - 1;
          const baixo = ia === 0 ? ['a base', cs.map(x => x + g.x0 + lb)] : ['a prateleira de baixo', cs], cima = ult ? ['o tampo', cs.map(x => x + g.x0 + tt)] : ['a prateleira de cima', cs];
          if (nC === 1 && ia > 0 && !ult) return `Na peça de baixo do andar (face de baixo) e na peça de cima (face de cima), risque ${cs.length > 1 ? 'as linhas' : 'uma linha'} de frente a trás a ${lst(cs)} mm da ponta encostada na lateral ESQ. Cada linha marca o meio de uma divisória.`;
          return `Risque ${cs.length > 1 ? 'as linhas' : 'uma linha'} de frente a trás que marcam o meio de cada divisória: em ${baixo[0]} (face de baixo), a ${lst(baixo[1])} mm da ponta esquerda; em ${cima[0]} (face de cima), a ${lst(cima[1])} mm da ${ult ? 'borda' : 'ponta'} esquerda.`; })(),
        `Nas linhas, marque ${np} pontos a partir da frente: ${lst(pp)} mm. Fure com a broca de 3 mm e escareie.`,
        'Coloque a divisória em pé sobre a borda de trás, com o calço embaixo dela. Passe cola nas duas bordas que encostam em cima e embaixo.',
        `Encaixe a divisória. Com a trena, confira o vão entre as peças em pé (${lst(g.cols)} mm, da esquerda para a direita), na frente e atrás.`,
        'Parafuse pelos furos, por baixo e por cima.'],
      at: 'A divisória tem que ficar reta: se ela entortar, a gaveta raspa.',
      se: `Se o vão não der a medida na frente e atrás, solte só os parafusos de um lado, empurre até acertar e aperte de novo.`,
      conf: `Os vãos têm ${lst(ab)} mm, iguais na frente e atrás.`, fig: 'divisoria:' + r.gav.filter(x => x.nc > 1).indexOf(g) });
  });

  // nichos lado a lado: a divisória que vai até o tampo entra depois dele
  const passoNicho = q => {
    const pp = MOVEL.pos(r.Din, np), va = q.nv > 2, cB = fo && q.baixo === 'base' ? cL : 40, cC = fo && q.cima === 'tampo' ? cL : 40, k = q.nv - 1, nc = MOVEL.nCad(r.Din);
    const lB = q.divX.map(x => x + (q.baixo === 'base' ? q.x0 + lb : 0)), lC = q.divX.map(x => x + (q.cima === 'tampo' ? q.x0 + tt : 0)), ppB = q.baixo === 'base' ? pp.map(z => z + rcF) : pp, ppC = q.cima === 'tampo' ? pp.map(z => z + rcF) : pp;   // na base e no tampo a frente da divisória fica recuada
    const nmB = q.baixo === 'base' ? 'base' : 'prateleira de baixo', nmC = q.cima === 'tampo' ? 'tampo' : 'prateleira de cima';
    const usa40 = (q.cad ? 0 : cB === 40 ? k * np : 0) + (cC === 40 ? k * np : 0), usaL = (q.cad ? 0 : cB !== 40 ? k * np : 0) + (cC !== 40 ? k * np : 0);
    P.push({ t: `Divisória${va ? 's' : ''} dos nichos (${id('div')})`, tp: `${10 + 15 * k} min · 2 pessoas`, usa: `${k} divisória${va ? 's' : ''} de ${n(r.Din)} × ${n(q.andar.hh - (fo ? fo.fg : 0))} mm, ${fo ? '' : 'cola, '}${[usa40 ? usa40 + ' parafusos 4,0 × 40' : '', usaL ? `${usaL} parafusos 4,0 × ${cL}` : '', q.cad ? 2 * k * nc + ' cadeirinhas com parafusos' : ''].filter(Boolean).join(', ')}, trena, esquadro, broca de 3 mm, escareadora.`,
      sub: [`A divisória fica em pé e separa um nicho do outro. Os vãos têm ${q.cols.map(n).join(' e ')} mm, da esquerda para a direita.`,
        ...(q.cad ? [] : [`${nmB[0].toUpperCase() + nmB.slice(1)}, pela face de baixo: risque de frente a trás, a ${lst(lB)} mm da ponta esquerda, o meio de cada divisória. Marque ${np} pontos a partir da frente: ${lst(ppB)} mm. Fure com 3 mm e escareie por baixo.`]),
        `${nmC[0].toUpperCase() + nmC.slice(1)}, pela face de cima: risque a ${lst(lC)} mm da ponta esquerda e marque ${np} pontos a partir da frente: ${lst(ppC)} mm. Fure com 3 mm e escareie por cima.`,
        `Encaixe a divisória em pé, com a fita para a frente${q.fora ? ' (a fita é da cor de fora)' : ''} e a borda da frente ${fo ? `rente com a do forro, ${n(rcF)} mm para dentro` : 'rente com a da prateleira'}. ${fo ? 'Ela apoia no forro, que já está colado.' : 'Passe cola nas bordas de cima e de baixo.'}`,
        'Confira o vão com a trena na frente e atrás e o canto com o esquadro.',
        q.cad ? `Parafuse por cima com 4,0 × ${cC}. Embaixo, prenda com ${nc} cadeirinhas em cada divisória, encostadas nela: ali há outra divisória e o parafuso de baixo não entra.` : `Parafuse por baixo com 4,0 × ${cB} e por cima com 4,0 × ${cC}.${cB !== cC ? ` O de ${cL} mm é o que atravessa também o forro.` : ''}`],
      at: 'Faça o furo-piloto no meio da espessura da divisória. Fora do meio, o parafuso estufa a chapa.',
      se: 'Se o vão não der igual na frente e atrás, solte os parafusos de cima, acerte e aperte de novo.',
      conf: `Os nichos medem ${q.cols.map(n).join(' e ')} mm na frente e atrás.`, fig: 'nicho:' + r.nichos.indexOf(q) });
  };
  if (!fo) (r.nichos || []).filter(q => q.cima !== 'tampo').forEach(passoNicho);

  const cols2 = nC > 1 ? [`Divisória${nC > 2 ? 's' : ''} entre colunas: antes de colocar o tampo, risque nele ${nC > 2 ? 'linhas' : 'uma linha'} de frente a trás a ${lst(r.divCol)} mm da ponta esquerda. Nelas, marque ${np} pontos a partir da frente: ${lst(posP)} mm. Fure com 3 mm e escareie por cima. Depois de prender o tampo na lateral, parafuse na${nC > 2 ? 's' : ''} divisória${nC > 2 ? 's' : ''}.`] : [];
  if (td) P.push({ t: `Tampo na lateral esquerda (${id('tampo')})`, tp: '20 min · 2 pessoas', usa: `Tampo ${id('tampo')}, cola, ${nb + (nC - 1) * np} parafusos 4,0 × 40, trena, esquadro, broca de 3 mm${nC > 1 ? ', escareadora' : ''}.`,
    sub: [`O tampo tem ${n(r.Wi)} mm de comprimento e fica <b>entre</b> as laterais, como a base. A fita fica na frente.`, ...cols2,
      `Passe cola na ponta do tampo e encoste na faixa de cima da lateral ESQ, com a frente rente. A face de cima dele fica rente à ponta da lateral.${r.pecas.some(x => x.cod === 'tampo' && x.led) ? ' O rasgo do LED fica virado para baixo, para dentro da caixa.' : ''}`,
      `Pelo lado de fora da lateral, faça os furos-piloto pelos furos que você já fez e parafuse os ${nb} parafusos 4,0 × 40.`],
    at: 'Passe a mão em cima e na frente: o tampo não pode ficar com degrau.', se: 'Se ficar com degrau, solte os parafusos, alinhe e aperte de novo antes de a cola secar.', conf: `O tampo e a base têm o mesmo comprimento (${n(r.Wi)} mm) e estão no esquadro com a lateral.` });
  P.push({ t: 'Segunda lateral', tp: '20 min · 2 pessoas', fig: nC > 1 ? 'lateralDir' : null, usa: `Lateral DIR, cola, ${nb + (td ? nb : 0) + (fo ? 0 : pratsD.length * np)} parafusos 4,0 × 40, broca de 3 mm.`,
    sub: [td ? 'Passe cola nas pontas livres da base, do tampo e das prateleiras.' : fo ? 'Passe cola na ponta livre da base. A outra pessoa segura as laterais até o tampo entrar.' : lb ? `Passe cola na ponta de baixo da lateral DIR${pratsD.length ? ' e nas pontas livres das prateleiras' : ''}.` : 'Passe cola nas pontas livres da base e das prateleiras.', lb ? `Apoie a lateral DIR na outra ponta da base, com a face de dentro virada para a ESQ. A face de fora dela fica rente à ponta da base${pratsD.length ? ', e cada prateleira entra na sua faixa marcada' : ''}.` : 'Encoste a lateral DIR nas pontas, com a face de dentro virada para as peças. Cada peça entra na sua faixa marcada.',
      lb ? `Confira se as frentes estão rentes. Faça os furos-piloto por baixo da base e parafuse, das pontas para o meio.${pratsD.length ? ' Depois parafuse as prateleiras pelos furos da lateral.' : ''}` : 'Confira se as frentes estão rentes. Faça os furos-piloto pelos furos da lateral e parafuse, das pontas para o meio.'],
    at: 'Não force com martelo. Se não encaixar, confira as faixas marcadas.' + (td ? ' Lado que aparece: tampe os furos com tapa-furo da cor. Se não quiser furo nenhum nele, prenda o tampo e a base por dentro, com cola e cantoneiras a cada 20 cm.' : ''),
    se: 'Se a lateral não encostar nas peças, confira se cada peça está na sua faixa. Solte, alinhe e parafuse de novo.',
    conf: `Com a trena, a largura da caixa tem ${n(r.W)} mm na frente e atrás.` });

  if (bz) { const nbB = MOVEL.nPar(r.Wi, esp), baixo = bz.a.y0 > t ? 'da prateleira que é o piso do baú' : 'da base';
    P.push({ t: `Frente fixa do baú (${id('bauF')})`, tp: '30 min · 2 pessoas', usa: `Frente fixa ${id('bauF')}, cola, ${r.fix.nBauF} parafusos 4,0 × 40, trena, esquadro, broca de 3 mm, escareadora.`,
      sub: ['A frente fixa fecha a frente do baú. Ela fica em pé, entre as laterais, rente à frente delas, e vai do piso do baú até o topo das laterais (não tem tampo: a tampa é colocada no fim).',
        `Na face de baixo ${baixo}, risque uma linha de lado a lado a ${n(t / 2)} mm da borda da frente. Nela, marque ${nbB} pontos: ${lst(MOVEL.pos(r.Wi, nbB))} mm da lateral esquerda (por dentro). Fure com 3 mm e escareie por baixo.`,
        'Passe cola na borda de baixo e nas pontas da frente fixa. Encaixe entre as laterais, com a fita virada para cima e a face mais bonita para fora, rente à frente das laterais.',
        `Faça os furos-piloto pelos furos das laterais e parafuse (${2 * nbf} parafusos). Depois parafuse por baixo (${nbB}).`],
      at: 'A borda de cima da frente fixa fica à vista quando a tampa abre: ela é a borda com fita.',
      se: 'Se a frente fixa ficar com degrau na frente, solte, alinhe passando a mão e parafuse de novo. Se sobrar fresta embaixo, confira se o piso do baú está na faixa marcada.',
      conf: `A frente fixa está rente às laterais e em cima fica na mesma altura delas (${n(bz.a.y1)} mm do piso da caixa).` }); }
  else if (o.travessas) P.push({ t: `Travessas do tampo (${id('tampo')})`, tp: '20 min · 2 pessoas', usa: `2 travessas ${id('tampo')}, cola, 8 parafusos 4,0 × 40, trena, broca de 3 mm, escareadora.`,
    sub: ['Com a caixa em pé, as travessas ficam por cima das laterais: uma rente na frente e outra rente atrás. O meio fica aberto para a cuba e o encanamento.',
      `Em cada ponta de cada travessa, marque 2 pontos a ${n(t / 2)} mm da ponta (o meio da espessura da lateral), a 30 mm e a 70 mm da borda comprida. Fure com a broca de 3 mm e escareie por cima.`,
      'Passe cola no topo das laterais, apoie a travessa rente à frente (ou atrás) e parafuse.'],
    at: 'A travessa da frente tem a fita virada para a frente.', se: 'Se a travessa não ficar rente, solte e acerte antes da cola secar.', conf: 'As 2 travessas estão rentes às laterais, sem degrau.' });
  else if (!td) P.push({ t: `Tampo da caixa (${id('tampo')})`, tp: '30 min · 2 pessoas', usa: `Tampo ${id('tampo')}, cola, ${2 * nb} parafusos 4,0 × 40, trena, esquadro, broca de 3 mm, escareadora.`,
    sub: [`Com a ajuda da outra pessoa, coloque a caixa em pé, apoiada ${lb ? 'na base' : 'nas bordas de baixo das laterais'}.`,
      `No tampo, risque duas linhas de frente a trás a ${n(t / 2)} mm de cada borda lateral (o meio da espessura das laterais).`,
      `Nas linhas, marque ${nb} pontos a partir da frente: ${lst(posB)} mm. Fure com a broca de 3 mm e escareie por cima.`,
      ...(nC > 1 ? [`Divisória${nC > 2 ? 's' : ''} entre colunas: risque também ${nC > 2 ? 'linhas' : 'uma linha'} de frente a trás a ${lst(r.divCol.map(x => x + t))} mm da borda esquerda do tampo. Nelas, marque ${np} pontos a partir da frente: ${lst(posP)} mm. Fure e escareie por cima.`] : []),
      'Passe cola no topo das laterais, apoie o tampo por cima, rente na frente e nos lados.',
      'Faça os furos-piloto entrando no topo das laterais e parafuse.'],
    at: 'Aqui o parafuso entra na borda da lateral. Se o furo-piloto sair torto, a lateral pode estufar. Fure devagar e bem em pé.',
    se: `Se o tampo não ficar rente, confira se a caixa tem ${n(r.W)} mm na frente e atrás. Se a lateral estufou, solte o parafuso, faça um furo-piloto novo 2 cm ao lado e aperte devagar.`,
    conf: 'Passe a mão nos 4 lados: o tampo está rente às laterais, sem degrau.' });

  if (!fo) (r.nichos || []).filter(q => q.cima === 'tampo').forEach(passoNicho);

  if (r.emb && !fo) P.push({ t: `Fundo (${id('fundo')}) e cadeirinhas`, tp: '40 min · 2 pessoas', usa: `Fundo ${id('fundo')}, ${r.cadFundo === undefined ? r.cad : r.cadFundo} cadeirinhas com parafusos, trena, parafusadeira, broca de 2,5 mm.`,
    sub: ['Com a caixa em pé, confira o esquadro pela parte de trás (técnica E): meça as duas diagonais e acerte até ficarem iguais.',
      'Encaixe o fundo por trás, com a face "TRÁS" para fora. Ele entra entre as laterais e fica rente atrás, apoiado nas prateleiras.',
      `Por dentro, coloque as cadeirinhas encostadas no fundo e na caixa: ${bz ? 'na borda de baixo' : 'nas bordas de baixo e de cima'}, nas duas laterais e embaixo de cada prateleira. Pontas a 50 mm dos cantos, no máximo 20 cm entre elas (${r.cad} no total).`,
      'Faça furo-piloto de 2,5 mm em cada furo da cadeirinha e parafuse.',
      ...(r.fix && r.fix.nFundoP ? [`${bz ? 'Baú: as dobradiças da tampa vão no fundo, então ele também é parafusado pela caixa' : o.parede ? 'Armário de parede: o fundo também é parafusado pela caixa' : 'O fundo também é parafusado pela caixa'}. Pelo lado de fora, risque uma linha a ${n(r.tf / 2)} mm da borda de trás nas laterais${bz ? ' e na base' : ', no tampo e na base'}. Marque pontos a cada ${n(r.fix.esp)} mm (pontas a 50 mm), fure com 3 mm, escareie e parafuse com 4,0 × 40 entrando na borda do fundo (${r.fix.nFundoP} parafusos).`] : [])],
    at: (r.tf < 12 ? `O fundo tem só ${n(r.tf)} mm: nele, use parafuso de no máximo ${r.tf < 8 ? '6' : '10'} mm na cadeirinha. ` : '') + 'Os parafusos da cadeirinha são curtos. Use torque baixo (número 3 a 5) para não atravessar o fundo.',
    se: 'Se as diagonais não ficarem iguais, solte as cadeirinhas de um lado, empurre o canto mais comprido até igualar e parafuse de novo. Até 2 mm de diferença é aceitável.',
    conf: 'Meça as diagonais de novo: continuam iguais. O fundo está firme, sem balançar.', fig: 'cadeirinhas' });
  if (r.emb && !fo && nC > 1) P[P.length - 1].sub[2] = P[P.length - 1].sub[2].replace('embaixo de cada prateleira', 'embaixo de cada prateleira e ao longo de cada divisória entre colunas').replace(`(${r.cad} no total)`, `(${r.cadFundo} no total)`);
  if (!r.emb) P.push({ t: `Fundo (${id('fundo')})`, tp: '30 min · 2 pessoas', usa: `Fundo ${id('fundo')}, parafusos ${r.tfN <= 6 ? '3,5 × 16' : r.tfN <= 10 ? '3,5 × 25' : '4,0 × 30'}, parafusadeira, broca de 2,5 mm.`,
    sub: ['Deite a caixa de frente, sobre o papelão.', 'Confira o esquadro pelas diagonais (técnica E).', 'Apoie o fundo por cima, rente em todas as bordas.', 'Parafuse a cada 15 cm, a 7 mm da borda, começando pelos cantos. Faça furo-piloto de 2,5 mm antes de cada parafuso. Não use prego: o parafuso segura o esquadro por muito mais tempo.'],
    se: 'Se o fundo sobrar de um lado, a caixa está fora de esquadro: solte, acerte as diagonais e fixe de novo.', conf: 'O fundo está rente em volta e a caixa não balança.' });

  const passoRodape = () => P.push({ t: `Rodapé do móvel (${[id('rodape'), id('rodapeT')].filter(Boolean).join(', ')})`, tp: '20 min · 2 pessoas', usa: `Tira da frente ${id('rodape')}, travessa de trás ${id('rodapeT')}, ${r.fix.nRodP} parafusos 4,0 × 40, cola, parafusadeira, broca de 3 mm.`,
    sub: ['Deixe o móvel deitado de costas. A parte das laterais que sobra embaixo da base é o espaço do rodapé.',
      `Tira da frente: fica embaixo da base, entre as laterais, ${o.rodape.recuo ? `recuada ${n(o.rodape.recuo)} mm da frente (assim o pé não bate nela)` : 'rente com a frente'}.`,
      `Travessa de trás: fica embaixo da base, entre as laterais, ${r.recorte ? `${n(r.recorte.e)} mm para a frente da borda de trás, para não bater no rodapé da casa` : 'rente com a borda de trás'}.`,
      'Passe cola nas pontas e na borda de cima de cada uma. Parafuse 2 parafusos em cada ponta, pelo lado de fora das laterais, e os outros por cima da base, descendo na borda da tira (furo-piloto antes).'],
    at: 'O rodapé é que segura o peso do móvel. Não esqueça a cola.',
    se: 'Se o chão não for plano, coloque calços de plástico embaixo das laterais antes de encostar o móvel na parede.',
    conf: 'O móvel em pé fica firme, sem balançar, e encosta na parede por cima do rodapé da casa.' });
  if (fo) {
    const corF = MOVEL.coresDe(o).dentro.txt, corC = MOVEL.coresDe(o).caixa.txt, nB = MOVEL.nPar(r.Wi, esp), nH = MOVEL.nPar(r.Hi, esp), h0 = r.HiF;
    P.push({ t: `Fundo da caixa (${id('fundo')})`, tp: '30 min · 2 pessoas', usa: `Fundo ${id('fundo')} (${corC}, ${n(r.tf)} mm), cola, ${r.fix.nFundoP} parafusos 4,0 × 40, trena, esquadro, parafusadeira, broca de 3 mm, escareadora.`,
      sub: [`O fundo fica por dentro da caixa, entre as laterais, a base e o tampo, com a face "TRÁS" (${corC}) para fora. Assim o móvel fica bonito também por trás.`,
        `Por fora, risque uma linha a ${n(r.tf / 2)} mm da borda de trás nas laterais, no tampo e na base. Marque ${nH} pontos em cada lateral: ${lst(MOVEL.pos(r.Hi, nH).map(v => v + t))} mm, a partir da face de baixo da base. No tampo e na base, ${nB} pontos cada: ${lst(MOVEL.pos(r.Wi, nB))} mm, a partir da face de dentro da lateral. Fure com 3 mm e escareie.`,
        'Deite a caixa de frente e confira as duas diagonais (técnica E). Acerte até ficarem iguais.',
        'Passe cola nas 4 bordas do fundo e encaixe por trás, rente com a borda de trás da caixa.',
        `Faça os furos-piloto entrando na borda do fundo e parafuse: primeiro os cantos, depois os outros (${r.fix.nFundoP} parafusos). Não vai cadeirinha: ela atrapalharia o forro.`],
      at: 'Fure no meio da espessura do fundo. Fora do meio, o parafuso estufa a chapa.',
      se: 'Se o fundo não entrar, a caixa está fora de esquadro: solte os parafusos de um canto, acerte as diagonais e tente de novo. Até 2 mm de diferença entre elas é aceitável.',
      conf: 'As diagonais continuam iguais, e o fundo está rente atrás, sem degrau.' });
    if (r.rp) passoRodape();
    P.push({ t: `Forro interno: conferir e cortar as escoras (${[id('foFun'), id('foLat'), id('foHor')].join(', ')})`, tp: '30 min · 1 pessoa', usa: `Forro do fundo ${id('foFun')}, 2 forros de lateral ${id('foLat')}, 2 forros de base e tampo ${id('foHor')}, trena, paquímetro, lixa 120, 4 ripas ou sobras de MDF.`,
      sub: ['A caixa já está inteira. O forro entra pela frente, nesta ordem: <b>fundo, laterais, base e tampo</b>. Cada peça esconde a borda da anterior (veja o desenho).',
        `Confira as medidas: ${id('foFun')} tem ${n(fo.funL)} × ${n(fo.funA)} mm (${n(fo.ff)} mm de espessura, sem fita); ${id('foLat')} tem ${n(fo.altL)} × ${n(fo.prof)} mm; ${id('foHor')} tem ${n(fo.comp)} × ${n(fo.prof)} mm (${n(fo.e)} mm de espessura). Se a espessura der diferente, corrija no app antes de continuar.`,
        'Encaixe tudo <b>sem cola</b>, na ordem, com a fita das laterais, da base e do tampo virada para a frente. Se alguma peça apertar, lixe a borda que não tem fita.',
        `Com o forro encaixado, risque na caixa uma linha a ${fo.rec} mm da borda da frente: todas as peças param nela. Essa faixa que sobra é o <b>filete de acabamento</b>: a borda da caixa faz uma moldura em volta do forro. Tire o forro.`,
        `Corte 4 escoras: 2 com ${n(r.WiF)} mm (apertam as laterais) e 2 com ${n(h0)} mm (seguram o tampo).`,
        'Lixe de leve, com lixa 120, as faces que vão colar e tire o pó. A cola branca não segura na face lisa do MDF revestido.'],
      at: 'Não use cola de contato aqui: ela gruda na hora e não deixa acertar a peça dentro da caixa. Use o adesivo de montagem.',
      se: 'Se uma peça ficar mais de 2 mm curta, não cole: confira a medida da caixa por dentro e peça a troca.',
      conf: 'Todas as peças entram sem força, e os cantos fecham.', fig: 'forro' });
    P.push({ t: `Colar o forro: fundo, laterais, base e tampo`, tp: '90 min · 2 pessoas', usa: `Forros ${[id('foFun'), id('foLat'), id('foHor')].join(', ')}, adesivo de montagem, espátula, 4 escoras, taco de madeira com pano, pesos, fita crepe.`,
      sub: [`1º, o fundo ${id('foFun')}: deite a caixa de costas, com o fundo apoiado no chão. Passe o adesivo em fios finos, a cada 10 cm, e espalhe com a espátula. Coloque ${id('foFun')} no fundo da caixa e aperte do meio para as bordas. Ponha peso.`,
        `2º, as laterais ${id('foLat')}: passe o adesivo do mesmo jeito, encoste a borda sem fita no forro do fundo e aperte contra a lateral. A fita fica na linha de ${fo.rec} mm.`,
        `3º, a base e o tampo ${id('foHor')}: entram entre os forros das laterais, com 0,5 mm de folga em cada ponta.`,
        `Ponha as escoras de ${n(r.WiF)} mm entre as laterais e as de ${n(h0)} mm entre a base e o tampo, com pano nas pontas para não marcar.`,
        'Limpe na hora o adesivo que sair pelos cantos. Espere secar o tempo da embalagem antes de tirar as escoras.'],
      at: 'Use pouco adesivo e aperte até ele espalhar: fio grosso deixa a chapa alta, e a prateleira não entra. Não use parafuso no forro.',
      se: 'Se sobrar uma fresta de até 1 mm no canto, passe um filete fino de selante da cor do forro.',
      conf: `Os forros (${corF}) ficam todos ${fo.rec} mm para dentro da frente, e o vão mede ${n(r.WiF)} mm de largura em cima, no meio e embaixo.` });
    if (prats.length) P.push({ t: `Prateleira${prats.length > 1 ? 's' : ''} (${id('prat')})`, tp: `${15 + 15 * prats.length} min · 2 pessoas`, usa: `Prateleira ${id('prat')}, ${2 * prats.length * np} parafusos 4,0 × ${cL}, parafusadeira, broca de 3 mm, esquadro, trena.`,
      sub: ['Pelo lado de fora, passe a broca de 3 mm pelos furos das prateleiras que você já fez nas laterais, até atravessar o forro. Os furos que aparecem por dentro mostram o meio da prateleira.',
        `Entre com a prateleira pela frente, com a fita virada para você. Ela tem 1 mm a menos que o vão (${n(r.WiF - fo.fg)} mm), para entrar sem arranhar o forro. A frente fica rente com a do forro, ${fo.rec} mm para dentro da borda da caixa: é o filete de acabamento.`,
        `A outra pessoa segura. A face de baixo fica a ${prats.map(a => n(a.pratY - t - fo.e)).join(' e a ')} mm do forro da base.`,
        `Faça os furos-piloto e parafuse com 4,0 × ${cL}: ele atravessa a lateral e o forro (${n(t + fo.e)} mm) e entra ${n(cL - t - fo.e)} mm na prateleira. Comece pelos das pontas.`],
      at: 'Encoste o esquadro entre a prateleira e o forro antes de cada parafuso.', se: 'Se a prateleira não entrar, procure adesivo alto no canto e raspe. Se faltar pouco, lixe uma das pontas (não têm fita).',
      conf: 'A prateleira está no esquadro e não balança.' });
    (r.nichos || []).filter(q => q.cima !== 'tampo').concat((r.nichos || []).filter(q => q.cima === 'tampo')).forEach(passoNicho);
  }

  if (r.p.opt.tamp.usa) {
    const tg = r.tGrid, fg0 = r.forro ? r.forro.e : 0, comp = MOVEL.parafTamp(Math.min(o.t + fg0 + (o.tamp.usa ? o.tamp.esp : 0), r.t + fg0 + (o.tamp.usa ? MOVEL.realEsp(o, o.tamp.esp) : 0)));
    const xs = tg.xs || Array.from({ length: tg.nx }, (_, i) => (r.Wi - (tg.nx - 1) * 190) / 2 + i * 190);
    const zs = Array.from({ length: tg.nz }, (_, i) => (r.Dcx - (tg.nz - 1) * 210) / 2 + i * 210);
    P.push({ t: `Tamponamento (${id('tamp')})`, tp: '30 min · 2 pessoas', usa: `Tamponamento ${id('tamp')}, cola, ${r.nTp} parafusos 4,0 × ${comp}, broca de 3 mm, fita crepe, trena.`,
      sub: [`Apoie o tamponamento sobre o tampo da caixa: ele sobra ${o.tamp.sobra} mm de cada lado e ${MOVEL.medidasFora(r).tm.rec ? 'fica recuado na frente' : n(r.tampP - MOVEL.medidasFora(r).cx.P) + ' mm na frente da caixa' + (r.eFr && o.tamp.fr ? ` (${n(r.eFr)} mm da espessura das portas e gavetas + ${o.tamp.sobra} mm)` : '')}, e fica rente atrás.`,
        'Marque por baixo, com lápis, o contorno da caixa. Tire o tamponamento, passe cola dentro do contorno e coloque de novo no lugar.',
        `Por dentro do último andar, marque no tampo da caixa os pontos: ${lst(xs)} mm a partir da lateral esquerda (por dentro) e ${lst(zs)} mm a partir da frente.`,
        `Enrole fita crepe na broca de 3 mm a ${comp - 3} mm da ponta. Fure de baixo para cima até a fita encostar.`,
        `Parafuse os ${r.nTp} parafusos de baixo para cima.`],
      at: `Use só parafuso de ${comp} mm. Um parafuso maior atravessa o tamponamento e aparece em cima.`,
      se: `Se o tamponamento não sobrar igual dos lados, solte os parafusos, centralize (${o.tamp.sobra} mm de cada lado) e parafuse de novo. Se um parafuso aparecer em cima, troque por um de ${comp} mm.`,
      conf: `Por cima não aparece nenhum parafuso, e o tamponamento sobra ${o.tamp.sobra} mm de cada lado.`, fig: 'tamp' });
  }
  if (r.rp && !fo) passoRodape();
  if (r.bs) { const b = r.bs, rc = o.rodCasa || {}, ids = ['bsF', 'bsT', 'bsLE', 'bsLD', 'bsTr'].map(id).filter(Boolean).join(', ');
    P.push({ t: `Base solta (${ids})`, tp: '40 min · 2 pessoas', usa: `Frente ${id('bsF')}, trás ${id('bsT')}, lateral esquerda ${id('bsLE')}, lateral direita ${id('bsLD')}${b.nTr ? ', ' + b.nTr + ' travessas ' + id('bsTr') : ''}, ${fo ? `${r.fix.nBsQ} parafusos 4,0 × 40, ${r.fix.nBsM} parafusos 4,0 × ${cL}` : `${r.fix.nBsQ + r.fix.nBsM} parafusos 4,0 × 40`}, cola, 8 calços plásticos, esquadro, 2 grampos de canto (grampo sargento angular 90°), nível de bolha, trena, parafusadeira, broca de 3 mm.`,
      sub: [`A base é uma moldura fechada de 4 peças, de ${n(b.Wb)} × ${n(b.Db)} mm (veja o desenho): a frente ${id('bsF')} e a trás ${id('bsT')} (${n(b.Wb)} mm) ficam por fora; a lateral esquerda ${id('bsLE')} e a direita ${id('bsLD')} (${n(b.Ls)} mm) ficam entre elas, nas pontas.`,
        'Monte no chão, de cabeça para cima. Em cada canto, encoste a lateral na frente (ou na trás), prenda as duas com o grampo de canto e confira com o esquadro: 90°.',
        'Com o grampo apertando, passe cola, faça furo-piloto e parafuse 2 parafusos, pela frente (ou pela trás), entrando no topo da lateral. Faça os 4 cantos.',
        b.nTr ? `Travessas ${id('bsTr')}: ${b.nTr} por dentro, em pé como as laterais, com o centro a ${b.xTr.map(n).join(', ')} mm da ponta esquerda da frente (marque na frente e na trás com trena e esquadro). Cada uma leva 2 parafusos pela frente e 2 pela trás, com cola. Elas dão firmeza para a base não envergar.` : 'Esta base é curta e não precisa de travessa por dentro.',
        'Confira o esquadro da moldura: meça as 2 diagonais, de canto a canto. Elas têm que dar a mesma medida (até 2 mm de diferença). Se não der, empurre o canto da diagonal maior.',
        `Ponha a base no lugar: ${o.costas ? `recuada ${n(b.recT)} mm de trás` : b.temRc ? `${n(b.recT)} mm longe da parede de trás (o rodapé da casa tem ${n(rc.e)} mm)` : 'encostada na parede de trás'}${b.parE || b.parD ? `, ${n(b.parE ? b.recL : b.recR)} mm longe da parede ${b.parE && b.parD ? 'de cada lado' : b.parE ? 'da esquerda' : 'da direita'}` : ''}. Com o móvel por cima, ela fica ${n(b.recF)} mm para dentro na frente${b.parE && b.parD ? '' : ' e nos lados livres'}.`,
        'Ponha o nível em cima, na frente, atrás e nos lados. Onde estiver baixo, ponha calços plásticos embaixo até ficar no nível.',
        `Com a ajuda de outra pessoa, ponha o móvel em cima da base e empurre até encostar na parede${b.temRc ? ', por cima do rodapé da casa' : ''}.`,
        `Por dentro do móvel, faça furo-piloto na base da caixa e parafuse ${r.fix.nBsM} parafusos de cima para baixo, entrando na borda da frente e da trás da base solta (${r.fix.nBsM / 2} em cada, a cada 15 cm). Cubra com tapa-furo.`],
      at: 'A base solta vai toda fitada, inclusive nas bordas que encostam no chão: a fita protege o MDF da umidade do piso. Sem esquadro, o móvel fica torto em cima dela: use o grampo de canto em cada canto antes de parafusar.',
      se: `Se o móvel não encostar na parede, puxe a base um pouco para a frente: ela tem que ficar longe do rodapé da casa. Se as diagonais não fecharem, solte os parafusos de um canto, acerte com o grampo de canto e parafuse de novo.`,
      conf: `A moldura está no esquadro (diagonais iguais) e no nível, e o móvel fica firme, encostado na parede${b.temRc ? ' por cima do rodapé' : ''}.`, fig: 'baseSolta' }); }
  if (o.rodizio.usa) P.push({ t: 'Rodízios', tp: '20 min · 2 pessoas', usa: '4 rodízios, 16 parafusos 4,0 × 12, broca de 2,5 mm, fita crepe, lápis.',
    sub: ['Com a ajuda de outra pessoa, deite o móvel de costas e depois de lado, sobre o papelão, para ver a base por baixo.',
      'Em cada canto, a placa do rodízio fica com o centro a 60 mm da lateral e a 50 mm da frente ou de trás.',
      'Apoie a placa, marque os 4 furos e faça furo-piloto com a broca de 2,5 mm. Enrole fita crepe a 10 mm da ponta, para não atravessar a base.',
      'Parafuse. Os 2 rodízios com freio vão na frente.'],
    at: 'O parafuso de 12 mm é o máximo: maior que isso atravessa a base.',
    se: `Se o móvel balançar, confira a posição das 4 placas e se o chão está nivelado. Se a altura do rodízio não for ${o.rodizio.h} mm, pare: as medidas mudam (ver quadro ATENÇÃO do pedido).`,
    conf: 'O móvel não balança e os freios da frente travam as rodinhas.', fig: 'rodizios' });

  (r.gis || []).forEach(x => {
    const g = r.gav.find(k => k.andar === x.sg), sp = MOVEL.pos(x.dg, MOVEL.nPar(x.dg, r.fix.esp)), sh = MOVEL.pos(x.hg, MOVEL.nPar(x.hg, 300));
    if (!x.andar.gtira) P.push({ t: `Gaveteiro interno: monte o gaveteiro fora do móvel (${id('gil')} e ${id('git')})`, tp: '30 min · 1 pessoa', usa: `2 laterais ${id('gil')}, tampo e base ${id('git')}, ${4 * sp.length} parafusos 4,0 × 40, cola, broca de 3 mm, escareadora, esquadro, trena.`,
      sub: ['O gaveteiro é um móvel à parte: 2 laterais, tampo e base inteiros. Ele é montado no chão, fora do armário, e entra no vão antes de colocar a porta.',
        `Por que ele é mais estreito que o vão: quando a porta abre, a dobradiça e o braço dela entram uns ${FOLGA_TXT} mm para dentro do vão. Os espelhos afastam o gaveteiro ${n(x.rl)} mm de cada lateral e fecham esse espaço. Assim a gaveta abre sem bater na dobradiça.`,
        `Deite as 2 laterais ${id('gil')} com a borda com fita para o mesmo lado (é a frente).`,
        `Coloque o tampo e a base ${id('git')} entre elas, rente em cima e embaixo, com a fita na frente. Passe cola nas bordas que encostam.`,
        `Faça furo-piloto, escareie e parafuse pela face de fora das laterais, ${sp.length} parafusos 4,0 × 40 em cada junção, a ${lst(sp)} mm da frente.`,
        'Confira o esquadro pelas diagonais (técnica E) antes de a cola secar.'],
      at: 'O gaveteiro fica aberto atrás: o fundo do móvel fecha esse lado.',
      se: 'Se o gaveteiro ficar torto, solte os parafusos de um canto, empurre até as diagonais ficarem iguais e aperte de novo.',
      conf: `O gaveteiro tem ${n(x.wg)} mm de largura por fora, ${n(x.hg)} mm de altura e ${n(x.dg)} mm de fundo. As diagonais da frente são iguais.` });
    else P.push({ t: `Gaveteiro interno: monte o gaveteiro fora do móvel (${id('gil')}, ${id('gtf')} e ${id('gtt')})`, tp: '30 min · 1 pessoa', usa: `2 laterais ${id('gil')}, 2 tiras da frente ${id('gtf')}, 2 tiras de trás ${id('gtt')}, 16 parafusos 4,0 × 40, cola, broca de 3 mm, escareadora, esquadro, trena.`,
      sub: ['O gaveteiro é um móvel à parte: 2 laterais e 4 tiras (2 em cima e 2 embaixo). Ele é montado no chão, fora do armário, e entra no vão antes de colocar a porta.',
        `Por que ele é mais estreito que o vão: quando a porta abre, a dobradiça e o braço dela entram uns ${FOLGA_TXT} mm para dentro do vão. Os espelhos afastam o gaveteiro ${n(x.rl)} mm de cada lateral e fecham esse espaço. Assim a gaveta abre sem bater na dobradiça.`,
        `Deite as 2 laterais ${id('gil')} com a borda com fita para o mesmo lado (é a frente).`,
        `Coloque as tiras deitadas entre as laterais, como um tampo estreito de ${TIRA_TXT} mm. Em cima, uma tira da frente ${id('gtf')} rente à frente, com a fita para a frente, e uma tira de trás ${id('gtt')} rente atrás. Embaixo, igual. Passe cola nas pontas.`,
        'Faça furo-piloto, escareie e parafuse pela face de fora das laterais: 2 parafusos 4,0 × 40 em cada ponta de tira, a 25 mm das bordas da tira.',
        'Confira o esquadro pelas diagonais (técnica E) antes de a cola secar.'],
      at: 'O gaveteiro fica aberto atrás e no meio de cima: o fundo do móvel e a prateleira de cima fecham.',
      se: 'Se o gaveteiro ficar torto, solte os parafusos de um canto, empurre até as diagonais ficarem iguais e aperte de novo.',
      conf: `O gaveteiro tem ${n(x.wg)} mm de largura por fora, ${n(x.hg)} mm de altura e ${n(x.dg)} mm de fundo. As diagonais da frente são iguais.` });
    x._depois = [];
    const nc = MOVEL.nCad(x.hg), pcd = MOVEL.pos(x.hg, nc);
    x._depois.push({ t: `Gaveteiro interno: espelhos nas laterais do móvel (${id('gef')} e ${id('get')})`, tp: '25 min · 1 pessoa', usa: `2 espelhos da frente ${id('gef')}, 2 espelhos de trás ${id('get')}, ${4 * nc} cadeirinhas com parafusos, broca de 2,5 mm, trena, esquadro, lápis.`,
      sub: [`Os espelhos são tiras em pé, de cima a baixo, que fecham o espaço de ${n(x.rl)} mm entre a lateral do móvel e a caixa do gaveteiro. Ficam com a face virada para a frente, como uma pequena parede.`,
        `Espelho da frente: em pé sobre a base do móvel, encostado na lateral, com a face da frente a ${n(x.zEsp)} mm da borda da lateral. Esses ${n(x.zEsp)} mm ficam livres para a base das dobradiças.`,
        x.fio ? `Espelho de trás: em pé, encostado na lateral, a ${n(x.fio + 25)} mm do fundo do móvel. Atrás dele passam os fios do LED.` : 'Espelho de trás: em pé, encostado na lateral e no fundo do móvel.',
        `Atrás de cada espelho, prenda ${nc} cadeirinhas no canto entre o espelho e a lateral do móvel, a ${lst(pcd)} mm de baixo: um furo na lateral e outro no espelho, com furo-piloto de 2,5 mm. Confira o prumo com o esquadro antes de apertar.`,
        'Repita do outro lado.'],
      at: `Não encoste o espelho da frente na borda da lateral: ali vai a base da dobradiça, e a porta não fecharia.`,
      se: 'Se o espelho ficar fora do prumo, solte as cadeirinhas, acerte com o esquadro e aperte de novo.',
      conf: `Entre os espelhos dos dois lados ficam ${n(x.wg)} mm, na frente e atrás (a largura da caixa). A caixa deve entrar justa, sem forçar.` });
    x._depois.push({ t: 'Gaveteiro interno: encaixe o gaveteiro no vão e prenda', tp: '15 min · 2 pessoas', usa: `A caixa montada, ${4 * sh.length} parafusos 4,0 × 40, broca de 3 mm, escareadora.`,
      sub: ['Antes de colocar a porta: com outra pessoa, empurre o gaveteiro para dentro do vão, apoiado na base do móvel, entre os espelhos, ' + (x.fio ? `até sobrar ${n(x.fio)} mm atrás. Não encoste no fundo: os fios do LED passam ali.` : 'até encostar no fundo.'),
        `A frente da caixa fica ${n(x.recP)} mm para dentro da borda da lateral do móvel. Os espelhos fecham o espaço dos lados.`,
        `Por dentro da caixa, faça furo-piloto e parafuse a lateral dela em cada espelho: ${sh.length} parafusos 4,0 × 40 por espelho, a ${lst(sh)} mm de baixo, no meio da espessura do espelho (${n(r.t / 2)} mm da face dele).`,
        `As gavetas entram depois, já com as corrediças: o vão de cada uma tem ${n(x.sg.w)} mm.`],
      at: 'Não prenda a caixa direto na lateral do móvel: sem os espelhos, a gaveta bate na dobradiça.',
      se: 'Se a caixa não entrar, confira a medida entre os espelhos. Nunca force: a lateral do móvel pode abrir.',
      conf: 'O gaveteiro está firme, sem folga, e as corrediças continuam alinhadas. Depois de pôr as gavetas: abra a porta toda e puxe cada gaveta até o fim; ela não pode encostar na dobradiça nem na porta.' });
    if (x.prat) x._depois.push({ t: `Prateleira sobre o gaveteiro (${id('gpr')})`, tp: '10 min · 1 pessoa', usa: `Prateleira ${id('gpr')}, 4 parafusos 4,0 × 40, broca de 3 mm, escareadora.`,
      sub: [`Apoie a prateleira ${id('gpr')} em cima do gaveteiro e dos espelhos, com a borda com fita para a frente, rente à frente do gaveteiro.`,
        'Faça furo-piloto e parafuse de cima para baixo nas 2 laterais do gaveteiro: 2 parafusos em cada uma, a 50 mm da frente e de trás, no meio da espessura da lateral.'],
      at: 'A prateleira cobre o gaveteiro e os espelhos por cima e serve de apoio para o que vai acima dele.',
      se: 'Se a prateleira não assentar, confira se os espelhos não ficaram mais altos que o gaveteiro.',
      conf: `A prateleira está a ${n(x.hg)} mm da base do móvel, firme e rente na frente.` });
  });
  const passosGav = (g, gi) => {
    const linhas = g.rows.reduce((acc, h, i) => { acc.push((i ? acc[i - 1] + g.rows[i - 1] : g.andar.y0)); return acc; }, []).map(y => y + 40);
    const ng = g.gavs.length, ca = cols.findIndex(k => k.andares.includes(g.andar.pai || g.andar)), mesmos = r.gav.filter(x => cols[ca] && cols[ca].andares.includes(x.andar.pai || x.andar)), naCol = mesmos.indexOf(g);
    const tit = nC > 1 ? ` (coluna ${ca + 1}${mesmos.length > 1 ? ', ' + (naCol + 1) + 'º andar de gavetas' : ''})` : r.gav.length > 1 ? ` (andar ${gi + 1})` : '';
    const gx = (r.gis || []).find(x => x.sg === g.andar), base0 = gx ? gx.y0 : 0;
    const lados = gx ? 'Nas laterais da caixa do gaveteiro interno, ainda fora do móvel e com a caixa deitada de costas' : nC > 1 ? `Nas peças em pé dos dois lados do vão (${[ca === 0 ? 'lateral ESQ' : 'divisória entre colunas', ca === nC - 1 ? 'lateral DIR' : 'divisória entre colunas'].filter((v, i, a) => a.indexOf(v) === i).join(' e ')})${g.nc > 1 ? ' e nas divisórias das gavetas' : ''}` : `Nas laterais${g.nc > 1 ? ' e nas divisórias' : ''}`;
    const gb = g.gab || { A: 17.5, Bs: [], Lg: g.cor, rel: 0 }, gid = (pre, h) => (r.pecas.find(x => x.cod === 'gab' && x.nome.startsWith(pre) && (Math.abs(x.L - h) < 0.6 || Math.abs(x.C - h) < 0.6)) || {}).id || '';
    const idA = gid('Gabarito da 1ª', gb.A), Bu = [...new Set(gb.Bs)], idB = Bu.map(b => gid('Gabarito entre', b));
    const lados2 = gx ? 'nas laterais da caixa do gaveteiro interno (ainda fora do móvel, com a caixa em pé no chão)' : nC > 1 ? `nas peças em pé dos dois lados do vão${g.nc > 1 ? ' e nas divisórias das gavetas' : ''}` : `nas laterais${g.nc > 1 ? ' e nas divisórias' : ''}`;
    const taco = gb.rel ? `, com o taco de ${n(gb.rel)} mm na ponta da frente, virado para cima` : '', oc = g.cf && g.cf.tipo === 'oculta';
    if (oc) {
      P.push({ t: (gx ? 'Corrediças ocultas na caixa do gaveteiro interno' : 'Corrediças ocultas no móvel') + tit, tp: `${10 + 5 * ng} min · 1 pessoa`, usa: `${ng} ${ng > 1 ? 'pares' : 'par'} de corrediças ocultas de ${g.cor} mm, parafusos 3,5 × 14${idB.filter(Boolean).length ? ', o gabarito ' + idB.filter(Boolean).join(' e ') : ''}, o manual da corrediça.`,
        sub: ['Leia o manual que veio com a corrediça. Se ele pedir medidas diferentes das do app, pare e corrija no app (Corrediça > Editar) antes de cortar.',
          `1ª corrediça: apoie o trilho deitado direto no piso do vão, encostado ${lados2}, ${gb.rel ? `a ${n(gb.rel)} mm da frente${gx ? ' da caixa' : ''}` : `com a ponta rente à frente${gx ? ' da caixa' : ' do móvel'}`}, e parafuse: primeiro o furo da frente e o de trás, depois os outros.`,
          ...(Bu.length ? [`${Bu.length > 1 ? 'Corrediças de cima: use' : 'Corrediça de cima: apoie'} ${Bu.length > 1 ? `os gabaritos nesta ordem, de baixo para cima: ${gb.Bs.map((b, k) => `${k + 2}ª corrediça, ${gid('Gabarito entre', b)} (${n(b)} mm)`).join('; ')}. Apoie cada um` : `o gabarito ${idB[0]} (${n(Bu[0])} mm)`} em cima do trilho que você acabou de prender${taco}. Apoie o próximo trilho em cima dele e parafuse. Repita até a última.`] : []),
          g.nc > 1 ? 'Faça o mesmo em cada lado de cada gaveta. Nas divisórias, os trilhos dos dois lados ficam na mesma altura.' : 'Faça o mesmo do outro lado.'],
        at: 'Os dois trilhos de cada gaveta têm que ficar na mesma altura e paralelos, senão a gaveta trava.',
        se: 'Se a gaveta não encaixar ou ficar torta, confira se os trilhos estão na mesma altura e na mesma distância da frente. Siga o manual da marca para regular as travas.',
        conf: `Os trilhos ficam no piso de cada gaveta${gb.rel ? `, começando a ${n(gb.rel)} mm da frente` : ''}, iguais dos dois lados.` });
      if (gx && gx._depois) gx._depois.forEach(s => P.push(s));
      const d0 = g.gavs[0];
      if (d0.cavT) { P.push(passoCaixaCava(g, tit, gi, true)); return; }
      if (g.gavs.some(d => d.cavL)) P.push(passoCavaL(g, tit));
      P.push({ t: 'Caixas das gavetas (corrediça oculta)' + tit, tp: `${25 * ng} min · 1 pessoa`, usa: `Para cada gaveta: 2 laterais ${id('glat')}, 1 fundo ${id('gfun')}, 2 peças ${id('gfr')}, cola, parafusos 4,0 × 40${usaFundo(d0.fg)}, esquadro, furadeira.`,
        sub: [`A caixa tem ${n(d0.bw)} mm de largura por fora e ${n(d0.cl)} mm de comprimento (a corrediça passa por baixo).`,
          ...(d0.fg.fix === 'rasgo' ? [fundoRasgo(d0.fg, `das 2 laterais ${id('glat')}`), `Parafuse a frente interna e a traseira ${id('gfr')} entre as laterais, com a borda de baixo delas a ${n(d0.fg.sobe)} mm da borda de baixo das laterais. Passe um fio de cola nos rasgos e empurre o fundo ${id('gfun')} por trás, até ficar rente nas duas pontas.`,
            `Por baixo, prenda o fundo na frente interna e na traseira com os 3,5 × 25, a cada 15 cm, com furo-piloto de 2,5 mm no meio da borda. Escareie: a cabeça não pode sobrar, porque o trilho corre ali.`] : [fundoEntre(d0.fg, id('glat'), id('gfun')),
          `Apoie a frente interna e a traseira ${id('gfr')} em cima do fundo, entre as laterais, e parafuse pelas laterais. Por baixo do fundo fica livre: é ali que o trilho corre.`]),
          'Confira o esquadro pelas diagonais.',
          'Faça os furos e encaixes que o manual da corrediça pede (furo atrás nas laterais e as travas da frente, embaixo do fundo). Cada marca é diferente.'],
        at: 'Não prenda o fundo por baixo das laterais: ele bateria no trilho.',
        se: 'Se a gaveta não encaixar no trilho, confira a largura por fora e o furo de trás, como no manual da marca.',
        conf: 'Encaixe cada gaveta nos trilhos: ela encaixa com um clique, entra e sai lisa' + (r.p.opt.corredica.amort ? ' e fecha sozinha no fim.' : '.'), fig: gi === 0 ? 'gaveta' : null, fig2: gi === 0 ? 'fundoGav' : null });
      return;
    }
    P.push({ t: (gx ? 'Corrediças na caixa do gaveteiro interno' : 'Corrediças no móvel') + tit + ', com o gabarito', tp: `${10 + 5 * ng} min · 1 pessoa`, usa: `${ng} ${ng > 1 ? 'pares' : 'par'} de corrediças de ${g.cor} mm, parafusos 3,5 × 14, o gabarito ${[idA].concat(idB).filter(Boolean).join(' e ')} (vem cortado da loja), cola.`,
      sub: [`Monte o gabarito uma vez só${gb.rel ? `: cole o taco ${id('gabt')} em pé na ponta da frente da borda de cima de cada tira do gabarito. Deixe secar 30 minutos` : ''}. Escreva "FRENTE" na ponta da frente. Ele não vai no móvel: serve para pôr todas as corrediças na altura certa sem medir.`,
        'Separe cada corrediça nas duas partes: a de fora vai no móvel e a de dentro vai na gaveta (aperte a trava plástica para soltar).',
        `1ª corrediça: coloque o gabarito ${idA} (${n(gb.A)} mm de altura) em pé no piso do vão, encostado ${lados2}, com a ponta da frente rente à frente${gx ? ' da caixa' : ' do móvel'}${taco}.`,
        `Apoie a parte de fora da corrediça em cima do gabarito, encostada ${gb.rel ? 'no taco' : 'na lateral, com a ponta rente à frente'}, e parafuse: primeiro o furo da frente e o de trás, depois os outros. Tire o gabarito.`,
        ...(Bu.length ? [`${Bu.length > 1 ? 'Corrediças de cima: use' : 'Corrediça de cima: apoie'} ${Bu.length > 1 ? `os gabaritos nesta ordem, de baixo para cima: ${gb.Bs.map((b, k) => `${k + 2}ª corrediça, ${gid('Gabarito entre', b)} (${n(b)} mm)`).join('; ')}. Apoie cada um` : `o gabarito ${idB[0]} (${n(Bu[0])} mm)`} em cima da corrediça que você acabou de prender, encostado na mesma peça${taco}. Deite a próxima corrediça em cima dele e parafuse. Repita até a última.`] : []),
        g.nc > 1 ? 'Faça o mesmo em cada lado de cada gaveta. Nas divisórias, as corrediças dos dois lados ficam na mesma altura. Para os parafusos não baterem dentro da divisória, use furos diferentes: num lado os furos da frente, no outro desloque uns 3 cm.' : 'Faça o mesmo do outro lado, com o mesmo gabarito.'],
      at: 'Com amortecedor, a corrediça só funciona bem se as duas de cada gaveta estiverem na mesma altura. O gabarito garante isso: use sempre o mesmo dos dois lados e confira que nada (serragem, cola) ficou embaixo dele.',
      se: `Se a gaveta não deslizar ou ficar torta, solte a corrediça mais alta, apoie de novo no gabarito e parafuse. Se a sua corrediça não tiver ${HC_TXT} mm de altura, as tiras "entre corrediças" mudam: peça ajuda antes de cortar.`,
      conf: `O centro das corrediças fica a ${lst(linhas.map(y => y - (gx ? gx.y0 + r.t : g.andar.y0)).map(v => v))} mm do piso do vão${gb.rel ? `, começando a ${n(gb.rel)} mm da frente` : ''}. Meça só para conferir.` });
    if (gx && gx._depois) gx._depois.forEach(s => P.push(s));
    if (g.gavs[0].cavT) { P.push(passoCaixaCava(g, tit, gi, false)); return; }
    if (g.gavs.some(d => d.cavL)) P.push(passoCavaL(g, tit));
    const tipos = {}; g.gavs.forEach(d => { const k = d.bw + 'x' + d.bh; (tipos[k] = tipos[k] || Object.assign({ q: 0 }, d)).q++; });
    const tl = Object.values(tipos), d0 = tl[0], nn = MOVEL.nPar(d0.bh, esp), pe = MOVEL.pos(d0.bh, nn);
    P.push({ t: 'Caixas das gavetas' + tit, tp: `${20 * ng} min · 1 pessoa`, usa: `Para cada gaveta: 2 laterais ${id('glat')}, 2 peças ${id('gfr')}, 1 fundo ${id('gfun')}, cola, parafusos 4,0 × 40${usaFundo(d0.fg)}, esquadro.`,
      sub: [tl.length > 1 ? `Aqui há ${tl.length} tamanhos de caixa: ${tl.map(x => `${x.q} de ${n(x.bw)} × ${n(x.bh)} mm`).join(', ')} (largura × altura). Separe as peças de cada tamanho antes de começar.` : `As ${ng > 1 ? ng + ' caixas são iguais' : 'caixa tem'}: ${n(d0.bw)} mm de largura e ${n(d0.bh)} mm de altura.`,
        `As laterais da gaveta (${g.cor} mm) ficam por fora e as peças ${id('gfr')} por dentro, entre elas.`,
        `Em cada ponta da lateral, a ${n(t / 2)} mm da ponta, marque os pontos a partir de baixo: ${lst(pe)} mm${tl.length > 1 ? ' (nas caixas de outro tamanho, pontas a 50 mm e o meio dividido igual)' : ''}. Fure e escareie.`,
        ...(d0.fg.fix === 'rasgo' ? [fundoRasgo(d0.fg, `das laterais ${id('glat')} e das peças ${id('gfr')}`), `Passe cola e parafuse as 2 laterais em uma só das peças ${id('gfr')}. Passe um fio de cola nos rasgos, escorregue o fundo ${id('gfun')} (${n(d0.fg.esp)} mm) até o fim e feche com a outra peça ${id('gfr')}. Confira o esquadro pelas diagonais antes de a cola secar.`]
          : d0.fg.fix === 'entre' ? [fundoEntre(d0.fg, id('glat'), id('gfun')), `Passe cola, apoie as peças ${id('gfr')} em cima do fundo, nas duas pontas, e parafuse pelas laterais. Confira o esquadro pelas diagonais.`]
          : ['Passe cola, encoste as peças e parafuse. Confira o esquadro pelas diagonais.', `Apoie o fundo ${id('gfun')} (${n(d0.fg.esp)} mm) por baixo, rente em volta, e parafuse com os ${parFundo(d0.fg)} a cada 10 cm.`]),
        `Risque uma linha a ${linhaCorr(d0)} mm de baixo nas laterais da gaveta e parafuse a parte de dentro da corrediça nela, rente à frente da caixa.`],
      at: 'Confira a largura de cada caixa antes de parafusar a corrediça: ' + lst(tl.map(x => x.bw).filter((v, i, a) => a.indexOf(v) === i)) + ' mm.',
      se: 'Se a caixa raspar, confira a largura e se as corrediças do móvel estão paralelas. Se a caixa ficou torta, solte a traseira e ajuste o esquadro.',
      conf: 'Encaixe cada caixa nos trilhos: ela entra e sai lisa, sem raspar' + (r.p.opt.corredica.amort ? ', e fecha sozinha no fim.' : '.'), fig: gi === 0 ? 'gaveta' : null, fig2: gi === 0 ? 'fundoGav' : null });
  };
  // fundo da gaveta (Klaus 23/12): parafusado por baixo, no rasgo ou chapa entre as laterais. pt = peças onde o fundo entra; la = laterais; fu = fundo; ap = peças que se apoiam nele
  const parFundo = f => f.fix === 'baixo' ? (f.esp > 6 ? '3,5 × 25' : '3,5 × 16') : f.fix === 'rasgo' && f.oc ? '3,5 × 25' : '';
  const usaFundo = f => parFundo(f) ? ' e ' + parFundo(f) : '';
  const linhaCorr = d => n(Math.round((d.g.cf.linha - (d.yb !== undefined ? d.yb - d.y0 : 15)) * 10) / 10);   // da borda de baixo da lateral até o meio da corrediça
  const fundoEntre = (f, la, fu) => `${f.y ? `Nas laterais ${la}, risque uma linha a ${n(f.y)} mm da borda de baixo. O fundo ${fu} fica entre as laterais, com a face de baixo nessa linha.` : `O fundo ${fu} (${n(f.esp)} mm) fica entre as laterais ${la}, rente à borda de baixo delas.`} Parafuse pelas laterais, a cada 15 cm${f.oc ? '' : `, a ${n(f.er / 2)} mm da borda de baixo, e escareie bem: a corrediça passa por cima da cabeça do parafuso`}.`;
  const fundoRasgo = (f, pcs) => `Os rasgos ${pcs} ficam virados para dentro, a ${n(f.y)} mm da borda de baixo das laterais. Antes de colar, encaixe o fundo sem cola, para testar: ele entra ${n(f.prof - 1)} mm em cada rasgo e corre sem força.`;
  // caixa da gaveta com puxador cava: 2 laterais, a traseira entre elas e a frente larga por fora das pontas, que fecha o vão da cava (Klaus 22/12)
  const lugarGav = (d, varios) => { const nl = d.g.nl, u = d.unica; return (nl < 2 ? (u ? 'cesto' : 'gaveta única do vão') : `${u ? 'cesto' : 'gaveta'} ${d.lin === 0 ? 'de baixo' : d.lin === nl - 1 ? 'de cima' : (d.lin + 1) + (u ? 'º' : 'ª') + ' de baixo para cima'}`) + (varios ? ` do andar ${d.g.ai + 1}` : ''); };
  const porLugar = (ds, f, varios) => { const m = new Map(); ds.forEach(d => { const k = f(d); if (!m.has(k)) m.set(k, new Set()); m.get(k).add(lugarGav(d, varios)); }); return [...m].map(([k, l]) => { const q = [...l].join(' e '); return m.size > 1 ? `${q[0].toUpperCase() + q.slice(1)}: ${k}.` : `${k[0].toUpperCase() + k.slice(1)}.`; }); };
  // cava em L (Klaus 22/12): as 2 tiras são juntadas na bancada e presas no móvel depois das corrediças, porque o gabarito delas passa por ali
  const passoCavaL = (g, tit) => {
    const ds = g.gavs.filter(d => d.cavL), itc = idTira(r.pecas), so = f => [...new Set(ds.map(f))].join(' ou '), idH = so(d => itc('cavH', { w: d.cavL.h.w, h: d.cavL.h.d })), idV = so(d => itc('cavV', d.cavL.v)), nu = MOVEL.nPar(ds[0].cavL.h.w, 200), z = ds[0].cavL.z, wH = ds[0].cavL.h.d;
    const med = porLugar(ds, d => `tira em pé ${itc('cavV', d.cavL.v)} (${n(d.cavL.v.w)} × ${n(d.cavL.v.h)} mm), com a face de baixo do L a ${n(d.cavL.h.y - g.andar.y0)} mm do piso do vão`);
    return { t: `Cava em L, fixa no móvel${tit}`, tp: `${15 * ds.length} min · 1 pessoa`, usa: `${ds.length} tira${ds.length > 1 ? 's' : ''} deitada${ds.length > 1 ? 's' : ''} ${idH}, ${ds.length} tira${ds.length > 1 ? 's' : ''} em pé ${idV}, ${ds.length * nu} parafusos 4,0 × 40, ${4 * ds.length} cadeirinhas com parafusos, cola, broca de 3 mm, escareadora, esquadro, trena, lápis.`,
      sub: [`Na bancada, risque na face de cima de cada tira deitada ${idH} (${n(ds[0].cavL.h.w)} × ${n(wH)} mm) uma linha a ${n(t)} mm da borda da frente (a que tem fita). A tira em pé ${idV} fica atrás dessa linha, com a borda com fita para cima.`,
        `Fure a tira deitada com broca de 3 mm, a ${n(1.5 * t)} mm da borda da frente: ${nu} furos, a ${lst(MOVEL.pos(ds[0].cavL.h.w, nu))} mm da ponta. Escareie por baixo. Passe cola, encoste a tira em pé na linha e parafuse os 4,0 × 40 por baixo. Confira com o esquadro.`,
        `No móvel, risque dos dois lados do vão a altura de cada L. ${med.join(' ')}`,
        `Prenda 2 cadeirinhas em cada ponta, atrás da tira em pé, uma ao lado da outra na altura: um lado na tira e o outro na peça em pé do móvel. A borda da frente da tira deitada fica ${z ? `a ${n(z)} mm da frente do móvel, para a frente embutida encostar nela` : 'rente à frente do móvel'}.`],
      at: `Prenda o L só depois das corrediças: o gabarito delas passa por esse lugar. A tira em pé fica sempre para cima, como no desenho.`,
      se: 'Se a gaveta raspar embaixo do L, ele ficou baixo ou torto: confira a medida dos dois lados, solte as cadeirinhas e ajuste.',
      conf: `Cada L fica firme e no nível, com ${n(t)} mm livres na frente da tira em pé para os dedos.`, fig: 'cava:gav' };
  };
  const passoCaixaCava = (g, tit, gi, oc) => {
    const ds = g.gavs, itc = idTira(r.pecas), lados = [...new Set(ds.map(d => n((d.cavT.w - d.bw) / 2)))], larg = [...new Set(ds.map(d => d.bw))], comp = ds[0].cl || g.cor, fg = ds[0].fg;
    const latD = d => itc('glat', { w: comp, h: d.bh }), trD = d => itc('gfr', { w: d.bw - 2 * t, h: Math.round((d.bh - fg.sobe) * 10) / 10 }), un = f => [...new Set(ds.map(f))].join(' ou '), iL = un(latD), iT = un(trD), iF = un(d => itc('cavT', d.cavT)), iB = un(d => itc('gfun', { w: d.fg.L, h: d.fg.C })), misto = iL.includes(' ou ');
    const med = porLugar(ds, d => `${itc('cavT', d.cavT)} (${n(d.cavT.w)} × ${n(d.cavT.h)} mm)${misto ? `, laterais ${latD(d)} e traseira ${trD(d)}` : ''}, com a borda de baixo das laterais a ${n(d.yb - d.cavT.y)} mm da borda de baixo dela; furos a ${lst(MOVEL.pos(d.bh, MOVEL.nPar(d.bh, esp)).map(y => Math.round((y + d.yb - d.cavT.y) * 10) / 10))} mm da borda de baixo dela`);
    return { t: `Caixas das gavetas${oc ? ' (corrediça oculta)' : ''}${tit}`, tp: `${(oc ? 25 : 20) * ds.length} min · 1 pessoa`, usa: `Para cada gaveta: 2 laterais ${iL}, 1 traseira ${iT}, 1 frente larga ${iF}, 1 fundo ${iB}, cola, parafusos 4,0 × 40${usaFundo(fg)}, esquadro.`,
      sub: [...(fg.fix === 'rasgo' ? [fundoRasgo(fg, `das laterais ${iL}${oc ? '' : `, da traseira ${iT}`} e da frente larga ${iF}`)] : []), fg.fix === 'entre' ? fundoEntre(fg, iL, iB) : fg.sobe ? `A traseira ${iT} vai entre as laterais ${iL} (${n(comp)} mm), atrás, com a borda de baixo dela a ${n(fg.sobe)} mm da borda de baixo das laterais. Passe cola e parafuse pelas laterais.` : `As laterais ${iL} (${n(comp)} mm) ficam por fora e a traseira ${iT} atrás, entre elas. Fure as laterais a ${n(t / 2)} mm da ponta de trás, passe cola e parafuse.`,
        ...(fg.fix === 'entre' ? [`Apoie a traseira ${iT} em cima do fundo, atrás, entre as laterais, e parafuse pelas laterais.${oc ? ' Por baixo do fundo fica livre: é ali que o trilho corre.' : ''}`] : []),
        ...(fg.fix === 'rasgo' ? [`Passe um fio de cola nos rasgos e escorregue o fundo ${iB} pela frente, ${oc ? `até ficar rente atrás. Por baixo, prenda na traseira com os 3,5 × 25, a cada 15 cm, com furo-piloto de 2,5 mm; escareie bem, porque o trilho corre ali` : 'até entrar no rasgo da traseira'}. Sobram ${n(fg.prof - 1)} mm na frente: eles entram no rasgo da frente larga.`] : []),
        `A frente larga ${iF} vai por fora, na ponta da frente das laterais. Ela é maior que a caixa de propósito: é ela que fecha o vão da cava. Deite a peça e risque onde vão as laterais: a ${lados.join(' ou ')} mm de cada ponta.`,
        `Use estas medidas. ${med.join(' ')}`,
        `Os furos ficam no meio da espessura da lateral, a ${lados.map(v => n(+String(v).replace(',', '.') + t / 2)).join(' ou ')} mm de cada ponta. Fure com broca de 3 mm e escareie na face da frente (o parafuso fica escondido). Passe cola nas pontas das laterais, encoste nos riscos e parafuse os 4,0 × 40. Confira o esquadro pelas diagonais.`,
        ...(oc ? ['Faça os furos e encaixes que o manual da corrediça pede (furo atrás nas laterais e as travas da frente, embaixo do fundo). Cada marca é diferente.'] : [...(fg.fix === 'baixo' ? [`Apoie o fundo ${iB} (${n(fg.esp)} mm) por baixo, encostado na frente larga, e parafuse nas laterais e na traseira com os ${parFundo(fg)} a cada 10 cm.`] : []),
          `Risque uma linha a ${linhaCorr(ds[0])} mm de baixo nas laterais da gaveta e parafuse a parte de dentro da corrediça nela, encostada na frente larga.`])],
      at: `Confira a largura de cada caixa, por fora das laterais, antes de parafusar a corrediça: ${lst(larg)} mm.${oc ? ' Não prenda o fundo por baixo das laterais: ele bateria no trilho.' : ''}`,
      se: `Se a frente larga raspar no móvel, ela ficou fora do meio: confira se sobram ${lados.join(' ou ')} mm dos dois lados, solte e ajuste.`,
      conf: 'Encaixe cada caixa nos trilhos: ela entra e sai lisa, sem raspar, e olhando de frente não se vê dentro da gaveta' + (r.p.opt.corredica.amort ? '. Ela fecha sozinha no fim.' : '.'), fig: gi === 0 ? 'gaveta' : null, fig2: gi === 0 ? 'fundoGav' : null };
  };
  // frente da gaveta (ou frente única) com puxador cava reto: os calços vão na caixa e a frente, neles
  const passoFrenteCava = (gs, unica) => {
    const ds = gs.flatMap(g => g.gavs), itc = idTira(r.pecas), cx = unica ? 'cesto' : 'gaveta', art = unica ? 'o' : 'a', fr = [...new Set(ds.filter(d => !d.sem).map(d => (r.pecas.find(x => x.cod === 'frente' && Math.abs(x.L - Math.max(d.fw, d.fh)) < 0.11 && Math.abs(x.C - Math.min(d.fw, d.fh)) < 0.11) || {}).id || id('frente')))];
    // cada gaveta pelo lugar dela (de baixo, 2ª, de cima): caixas do mesmo tamanho podem ter calços diferentes
    const pos = porLugar(ds.filter(d => d.cavS), d => d.cavS.map(q => `calço ${itc('cavG', q)} (${n(q.w)} × ${n(q.h)} mm) com a borda de baixo a ${n(q.y - d.cavT.y)} mm da borda de baixo da ${itc('cavT', d.cavT)}`).join('; '), gs.length > 1);
    if (pos.length) pos.push(`Centralize: sobram ${n((ds.find(d => d.cavS).cavT.w - ds.find(d => d.cavS).cavS[0].w) / 2)} mm livres em cada ponta.`);
    return { t: unica ? `Frente única do porta-temperos (${fr.join(', ')}), com puxador cava` : 'Frentes das gavetas, com puxador cava', tp: `${15 + 15 * ds.length} min · 2 pessoas`, usa: `Frente${fr.length > 1 ? 's' : ''} ${fr.join(', ')}, calços ${id('cavG')}, parafusos 4,0 × ${r.fix.compCav}, fita dupla face, calços de 2 mm, broca de 3 mm, escareadora, fita crepe, trena, lápis.`,
      sub: [`Prenda os calços na frente larga de cada caixa (${[...new Set(ds.filter(d => d.cavT).map(d => itc('cavT', d.cavT)))].join(', ')}) com fita dupla face, com a borda fitada ${o.parede ? 'para baixo' : 'para cima'}. ${pos.join(' ')}`,
        `Coloque ${art} ${cx} no trilho e feche. A frente vai ${o.frentes === 'embutidas' ? 'por dentro do vão, rente às laterais' : 'por fora, cobrindo a caixa'}: a borda da cava fica ${o.parede ? 'embaixo' : 'em cima'}.`,
        `Cole fita dupla face nos calços e encoste a frente na altura certa: ${o.parede ? 'a borda de cima dela' : 'a borda de baixo dela'} fica com ${o.frentes === 'embutidas' ? '2 mm de folga da caixa ou 3 mm da frente vizinha' : 'a fresta normal da frente vizinha'}, e do lado da cava sobra a abertura de ${n(r.cava.h)} mm.`,
        `Abra com cuidado. Por dentro, no meio da largura de cada calço, faça furos de 3 mm atravessando a caixa e o calço, a 5 cm das pontas e a cada 20 cm no máximo. Enrole fita crepe na broca a ${2 * t + 8} mm, para não furar a frente. Escareie.`,
        `Parafuse os 4,0 × ${r.fix.compCav} de dentro para fora. Feche e confira a folga; se estiver torta, solte, ajuste e aperte de novo.`],
      at: 'Nunca fure por fora: o parafuso apareceria na frente. Use calços e frente juntos: sem os calços, os dedos não entram.',
      se: 'Se a frente ficar torta, solte os parafusos, use os calços de 2 mm de novo e aperte.',
      conf: `Os dedos entram pela abertura de ${n(r.cava.h)} mm e seguram a frente por trás, com ${n(t)} mm de espaço. ${unica ? 'O conjunto sai e entra' : 'As gavetas saem e entram'} sem raspar.`, fig: 'cava:gav', fig2: 'frenteGav' };
  };
  // porta-temperos (Klaus 19/12): cestos no lugar de gavetas, corrediças em diagonal e uma frente única
  const cestos = x => typeof x === 'string' ? x.replace(/cada gaveta/g, 'cada cesto').replace(/ela encaixa/g, 'ele encaixa').replace(/das gavetas/g, 'dos cestos').replace(/Das gavetas/g, 'Dos cestos').replace(/da gaveta/g, 'do cesto').replace(/na gaveta/g, 'no cesto').replace(/cada gaveta/g, 'cada cesto').replace(/\bA gaveta/g, 'O cesto').replace(/\ba gaveta/g, 'o cesto').replace(/gavetas/g, 'cestos').replace(/gaveta/g, 'cesto') : Array.isArray(x) ? x.map(cestos) : x;
  r.gav.forEach((g, gi) => {
    const p0 = P.length; passosGav(g, gi);
    if (!g.unica) return;
    for (let k = p0; k < P.length; k++) ['t', 'usa', 'sub', 'at', 'se', 'conf'].forEach(c => { P[k][c] = cestos(P[k][c]); });
    if (g.diag) {
      const oc = g.cf.tipo === 'oculta', gb = g.gab || { A: 0, topo: 0, rel: 0 }, gidN = (pre, h) => (r.pecas.find(x => x.cod === 'gab' && x.nome.startsWith(pre) && (Math.abs(x.L - h) < 0.6 || Math.abs(x.C - h) < 0.6)) || {}).id || '';
      const idA = gb.A >= 10 ? gidN('Gabarito da 1ª', gb.A) : '', idT = gidN('Gabarito da corrediça de cima', gb.topo), ini = gb.rel ? `a ${n(gb.rel)} mm da frente do móvel (use o taco de recuo ${id('gabt')} na ponta do gabarito)` : 'com a ponta rente à frente do móvel';
      const yB = g.cf.linha, yT = g.cf.linha + g.rows.slice(0, -1).reduce((a2, h) => a2 + h, 0);
      P[p0] = { t: `Corrediças do porta-temperos, em diagonal${r.gav.length > 1 ? ' (andar ' + (gi + 1) + ')' : ''}`, tp: '20 min · 1 pessoa', usa: `1 par de corrediças ${oc ? 'ocultas' : 'telescópicas'} de ${g.cor} mm${r.p.opt.corredica.amort ? ' com amortecedor' : ''}, parafusos 3,5 × 14, o gabarito ${[idA, idT].filter(Boolean).join(' e ')} (vem cortado da loja), o manual da corrediça.`,
        sub: ['Leia o manual que veio com a corrediça. Se ele pedir medidas diferentes das do app, pare e corrija no app (Corrediça > Editar) antes de cortar.',
          'O par tem uma corrediça da DIREITA e uma da ESQUERDA (vem marcado nela, R e L). Aqui elas ficam em diagonal: a da direita embaixo e a da esquerda em cima, como o Blum SPACE TWIN dos armários estreitos.',
          oc ? `EMBAIXO, lateral DIREITA: deite o trilho da direita direto no piso do vão, encostado na lateral, ${ini}, e parafuse: primeiro o furo da frente e o de trás, depois os outros.`
            : `EMBAIXO, lateral DIREITA: coloque o gabarito ${idA} (${n(gb.A)} mm) em pé no piso do vão, encostado na lateral, ${ini}. Apoie a parte de fora da corrediça da direita em cima dele e parafuse: primeiro o furo da frente e o de trás. Tire o gabarito.`,
          `EM CIMA, lateral ESQUERDA: coloque o gabarito ${idT} (${n(gb.topo)} mm de altura) em pé no piso do vão, encostado na lateral esquerda, ${ini}. Apoie o trilho da esquerda em cima dele e parafuse do mesmo jeito. Tire o gabarito.`,
          g.nl > 2 ? `Os ${g.nl - 2} cesto${g.nl > 3 ? 's' : ''} do meio não ${g.nl > 3 ? 'têm' : 'tem'} corrediça: ${g.nl > 3 ? 'eles ficam presos' : 'ele fica preso'} só na frente única.` : 'Cada cesto tem uma corrediça só, de um lado: quem segura os dois juntos é a frente única.'],
        at: 'Os dois trilhos têm que ficar paralelos e na mesma distância da frente, senão o conjunto trava. Por isso use o gabarito, e nada de serragem embaixo dele.',
        se: 'Se o conjunto pesar ou travar ao abrir, solte o trilho de cima, apoie de novo no gabarito e parafuse. Confira se os dois começam na mesma distância da frente.',
        conf: `O trilho da direita fica com o centro a ${n(yB)} mm do piso do vão e o da esquerda a ${n(yT)} mm, os dois ${gb.rel ? 'a ' + n(gb.rel) + ' mm da frente' : 'rentes à frente'}. Meça só para conferir.` };
    }
    const d0 = g.gavs[0], np = 4 * g.nl;
    if (d0.cavT) { P.push(passoFrenteCava([g], true)); return; }
    P.push({ t: `Frente única do porta-temperos (${id('frente')})`, tp: '30 min · 2 pessoas', usa: `Frente ${id('frente')}, ${np} parafusos 3,5 × 25, fita dupla face, calços de 2 mm, broca de 3 mm, fita crepe.`,
      sub: [`Encaixe ${g.nl > 1 ? 'os ' + g.nl + ' cestos' : 'o cesto'} nos trilhos${g.diag && g.nl > 2 ? ' (os do meio você segura no lugar, apoiados num calço, até prender a frente)' : ''} e feche. As frentes dos cestos têm que ficar alinhadas, uma em cima da outra.`,
        'Cole 2 pedaços de fita dupla face na frente de cada cesto.',
        `Com a outra pessoa, encoste a frente ${id('frente')} (${n(d0.fw)} × ${n(d0.fh)} mm) ${r.p.opt.frentes === 'embutidas' ? 'por dentro do vão, com calços de 2 mm em volta' : 'por fora, com calços de 2 mm embaixo, cobrindo a caixa'}: a fita segura no lugar certo.`,
        `Abra devagar, segurando a frente. Por dentro de cada cesto, faça 4 furos de 3 mm atravessando a frente do cesto (a 30 mm das laterais e a 30 mm de baixo e de cima). Enrole fita crepe na broca a 25 mm, para não furar a frente.`,
        `Parafuse os ${np} parafusos 3,5 × 25 de dentro para fora. Comece pelo cesto de baixo e o de cima${g.diag ? ' (os que têm corrediça)' : ''}.`,
        'Feche e confira a folga em volta. Se estiver torta, solte os parafusos de um cesto, ajuste e aperte de novo.'],
      at: 'A frente é que une os cestos: aperte todos os parafusos. Nunca fure por fora, o parafuso apareceria na frente.',
      se: 'Se o conjunto raspar ou fechar torto, confira se os trilhos estão paralelos e regule as travas da frente da corrediça (veja o manual da marca).',
      conf: `A frente cobre a caixa com folga igual em volta, e os ${g.nl} cestos saem e entram juntos, lisos${r.p.opt.corredica.amort ? ', fechando sozinhos no fim' : ''}.`, fig: 'frenteGav' });
  });
  if ((r.nGav || r.nPor) && o.puxador.tipo === 'perfil') P.push({ t: 'Perfil puxador', tp: '20 min · 1 pessoa + adulto para serrar', usa: 'Perfil de alumínio, arco de serra, lima, trena, fita crepe.',
    sub: [`Marque no perfil ${(() => { const q = {}; r.gavs.filter(d => !d.g.andar.interno && !d.sem).forEach(d => q[d.fw] = (q[d.fw] || 0) + 1); (r.portas || []).forEach(d => { const l = d.perfPos === 'lado' ? d.hTot : d.w; q[l] = (q[l] || 0) + 1; }); return Object.keys(q).map(w => q[w] + ' pedaço' + (q[w] > 1 ? 's' : '') + ' de ' + w + ' mm').join(' e '); })()}. Enrole fita crepe no lugar do corte, para não riscar.`,
      'Com o adulto: corte com o arco de serra, bem reto. Lixe a rebarba com a lima.',
      (r.nGav ? 'Encaixe o perfil por cima de cada frente de gaveta' : 'Encaixe o perfil') + ((r.portas || []).length ? (o.puxador.pos === 'lado' ? '; nas portas, em pé, na borda do lado oposto à dobradiça' : '; nas portas, na borda de cima') : '') + '. Aperte com a mão. Se estiver duro, use um taco de madeira e batidas leves.'],
    at: 'A borda do alumínio cortado corta a mão. Lixe antes de pegar.',
    se: 'Se o perfil não encaixar justo, não force com martelo. Confira se ele é para MDF de 18 mm. Se for de outro tipo, pare e corrija no app pelo Editar.',
    conf: 'O perfil está firme, rente às duas pontas da frente.' });
  const gCava = o.puxador.tipo === 'cava' ? r.gav.filter(g => !g.unica && !g.andar.interno && g.gavs[0].cavT) : [], temL = r.gavs.some(d => !d.unica && d.cavL), fu = Math.min(60, ...r.gavs.filter(d => !d.unica).map(d => Math.round(d.bh / 4)));
  if (gCava.length) P.push(passoFrenteCava(gCava, false));
  const nGavF = r.gavs.filter(d => !d.unica && !(gCava.length && !d.g.andar.interno)).length;
  if (nGavF) P.push({ t: gCava.length ? 'Frentes das gavetas de dentro' : 'Frentes das gavetas', tp: '30 min · 2 pessoas', usa: `Frentes ${id(gCava.length ? 'gfi' : 'frente')}, ${4 * nGavF} parafusos 3,5 × 25, fita dupla face, calços de 2 mm, broca de 3 mm, fita crepe.`,
    sub: ['A gaveta já está pronta: a caixa tem 4 lados e fundo e funciona sozinha no trilho. A frente é a última peça e só é aplicada nela agora.', o.frentes === 'embutidas' ? 'Coloque a caixa da gaveta no trilho e feche. A frente vai entrar por dentro do vão, rente às laterais.' : 'Coloque a caixa da gaveta no trilho e feche. A frente vai ficar por fora, cobrindo a caixa.',
      'Cole 2 pedaços de fita dupla face na frente da caixa da gaveta.',
      temL ? `Coloque calços de 2 mm embaixo e dos lados e encoste a frente. Em cima dela sobra a abertura de ${n(r.cava.h)} mm da cava. A fita segura a frente no lugar certo.` : 'Coloque calços de 2 mm em volta e encoste a frente: a fita segura a frente no lugar certo.',
      `Abra a gaveta com cuidado. Por dentro, faça 4 furos de 3 mm atravessando a peça da frente da caixa (a 50 mm das laterais, a ${fu} mm de baixo e de cima). Enrole fita crepe na broca a 25 mm, para não furar a frente.`,
      'Parafuse os 4 parafusos 3,5 × 25 de dentro para fora.',
      'Feche a gaveta e confira a folga. Se estiver torta, solte 2 parafusos, ajuste e aperte de novo.'],
    at: 'Nunca fure por fora: o parafuso apareceria na frente.',
    se: 'Se a frente raspar ou a folga ficar desigual, solte 2 parafusos, use os calços de 2 mm de novo e aperte. Se a frente não couber, confira a altura do perfil.',
    conf: o.frentes === 'embutidas' ? 'As frentes ficam rente às laterais, com folga igual em volta (2 mm), e não raspam ao abrir.' : 'As frentes cobrem a caixa com folga igual entre elas e não raspam.', fig: 'frenteGav:' + (gCava.length || !r.gavs.some(d => !d.g.andar.interno && !d.unica) ? 'gfi' : 'frente') });
  (r.pints || []).forEach(x => {
    const a = x.andar, nC2 = MOVEL.nCad(x.prof), ff = n(r.Din + rcF - x.prof), rel = x.ys.map(y => y - a.y0), lados = nC > 1 ? 'nas duas peças em pé do vão (lateral ou divisória)' : 'nas duas laterais', tit = nC > 1 ? ` (coluna ${a.col + 1})` : '';
    const frente = r.Din + rcF - x.prof, pz = [frente + 50, r.Din + rcF - 50];
    const sub = [`Este vão tem ${x.ys.length} prateleira${x.ys.length > 1 ? 's' : ''} ${id('pint')} de ${n(x.larg)} × ${n(x.prof)} mm. ${x.ys.length > 1 ? 'Elas ficam' : 'Ela fica'} a ${lst(rel)} mm do piso do vão (medido da peça de baixo do vão até a face de baixo da prateleira).`,
      `${lados[0].toUpperCase() + lados.slice(1)}, marque cada altura e risque com o esquadro de frente a trás.`];
    if (x.fixa) sub.push(`Embaixo de cada linha, encoste ${nC2} cadeirinhas com a face de cima na linha, a ${lst(MOVEL.pos(x.prof, nC2).map(z => z + frente))} mm da frente. Faça furo-piloto de 2,5 mm e parafuse.`, 'Apoie a prateleira sobre as cadeirinhas, com a borda com fita para a frente, e parafuse por baixo, com furo-piloto de 2,5 mm.');
    else {
      const furos = x.ys.map(y => Math.round((y - x.yb) / 32)), gid = (r.pecas.find(q => q.cod === 'gabp' && Math.abs(q.L - x.gabL) < 0.6) || {}).id || id('gabp'), noGav = x.yb > a.y0 + 0.5;
      sub.length = 1;
      sub.push(`Prepare o gabarito ${gid} uma vez só: risque uma linha no meio dele, de ponta a ponta. Escreva "BAIXO" numa ponta. A partir dessa ponta, marque um ponto na linha a cada 32 mm e numere 1, 2, 3... Fure cada ponto com broca de 5 mm, bem reto, atravessando a tira.`,
        `${lados[0].toUpperCase() + lados.slice(1)}, risque 2 linhas em pé: a ${lst(pz)} mm da frente.`,
        `Apoie o gabarito em pé no piso do vão${noGav ? ' (em cima da prateleira sobre o gaveteiro)' : ''}, com a ponta "BAIXO" para baixo e a linha do meio em cima da linha riscada. Segure firme ou prenda com fita crepe.`,
        `Enrole fita crepe na broca de 5 mm a 10 mm da ponta. Fure pelos furos nº ${lst(furos)} do gabarito, até a fita encostar. Quer poder mudar a prateleira de lugar depois? Fure todos os furos.`,
        'Faça o mesmo nas outras 3 linhas, sempre com o gabarito apoiado no piso do vão: assim os 4 furos de cada prateleira ficam na mesma altura, sem medir.',
        'Coloque os 4 pinos e apoie a prateleira, com a borda com fita para a frente.');
    }
    P.push({ t: `Prateleiras internas${tit}`, tp: `${10 + 10 * x.ys.length} min · 1 pessoa`, usa: x.fixa ? `${x.ys.length} prateleira${x.ys.length > 1 ? 's' : ''} ${id('pint')}, ${x.ys.length * 2 * nC2} cadeirinhas com parafusos, trena, esquadro, lápis, broca de 2,5 mm.` : `${x.ys.length} prateleira${x.ys.length > 1 ? 's' : ''} ${id('pint')}, ${4 * x.ys.length} pinos de 5 mm, gabarito de furos ${(r.pecas.find(q => q.cod === 'gabp' && Math.abs(q.L - x.gabL) < 0.6) || {}).id || id('gabp')}, broca de 5 mm, fita crepe, trena, lápis.`,
      sub, at: 'Os 4 apoios de cada prateleira têm que ficar na mesma altura, senão ela balança.',
      se: x.fixa ? 'Se a prateleira ficar torta, solte as cadeirinhas do lado mais alto, acerte na linha e parafuse de novo.' : 'Se a prateleira balançar, confira se os 4 pinos estão no mesmo número de furo do gabarito. Se um furo ficou torto, use o furo de cima (32 mm acima) nos 4 lados.',
      conf: 'A prateleira fica firme e reta, sem balançar' + (r.nPor ? ', e a porta fecha sem bater nela.' : '.') });
  });
  (r.suportes || []).forEach(x => {
    const pos = Array.from({ length: x.n }, (_, i) => x.larg * (i + 1) / (x.n + 1)), pid = (r.pecas.find(q => q.cod === x.cod && Math.abs(q.L - x.larg) < 0.6) || {}).id || id(x.cod);
    P.push({ t: `Suportes no meio: ${x.nome.replace(/ \(com rasgo[^)]*\)/, '').toLowerCase()} de ${n(x.larg / 10)} cm`, tp: `${5 + 3 * x.n * x.qtd} min · 1 pessoa`, usa: `${x.n * x.qtd} suportes de prateleira redondos com parafuso, furadeira, broca de 2,5 mm, lápis, trena.`,
      sub: [`A prateleira ${pid} tem mais de 80 cm. Com peso (livros, louça), ela enverga no meio. Os suportes no fundo seguram o meio dela.`,
        'Com a prateleira já no lugar, risque no fundo a linha da face de baixo dela. Depois tire a prateleira.',
        `Na linha, marque ${x.n} pontos a ${lst(pos)} mm do lado esquerdo do vão.`,
        'Em cada ponto, segure o suporte com o topo encostado na linha, faça furo-piloto de 2,5 mm no centro e parafuse.',
        'Coloque a prateleira de volta: a parte de trás dela fica apoiada nos suportes.'],
      at: r.p.opt.fundo.esp < 12 ? 'O fundo é fino: use parafuso 3,5 × 14 mm, para a ponta não sair do outro lado.' : 'Use parafuso 3,5 × 25 mm, que entra firme no fundo de 15 mm ou mais.',
      se: 'Se a prateleira mudar de altura, mude os suportes junto. Se o suporte ficar baixo e a prateleira não encostar nele, solte e suba até encostar.',
      conf: 'A prateleira encosta nos suportes e não enverga quando você aperta o meio dela.' });
  });
  (r.cabs || []).forEach(c => {
    const a = c.andar;
    P.push({ t: 'Cabideiro' + (nC > 1 ? ` (coluna ${a.col + 1})` : ''), tp: '20 min · 1 pessoa + adulto para serrar', usa: 'Tubo de cabideiro, 2 suportes, parafusos 3,5 × 14, arco de serra, lima, trena, lápis.',
      sub: [`Com o adulto: corte o tubo com ${c.comp} mm, bem reto, e lixe a rebarba com a lima.`,
        `Nas duas peças em pé do vão, marque o centro do suporte a ${n(a.y1 - c.y)} mm abaixo do teto do vão e a ${n(r.Din / 2 + rcF)} mm da frente.`,
        'Parafuse um suporte de um lado. Encaixe o tubo nele, encaixe o outro suporte na outra ponta, encoste na outra peça e parafuse.'],
      at: 'A borda do tubo cortado corta a mão. Lixe antes de pegar.', se: 'Se o tubo ficar frouxo, confira o comprimento: ele tem que encostar no fundo dos 2 suportes.', conf: 'O tubo está firme e reto, no meio da profundidade.' });
  });
  if (r.nPor) {
    const dobs = [...new Set(r.portas.map(d => d.dob))], nd = r.portas.reduce((s, d) => s + d.nd, 0);
    const grupos = {}; r.portas.forEach(d => { const k = (d.wc || d.w) + 'x' + d.h; grupos[k] = grupos[k] || d; });
    const cvs = r.portas.filter(d => d.cavS);
    if (cvs.length) { const tx = [...new Set(cvs.flatMap(d => cavaPorta(d, idTira(r.pecas)).map(s => `Porta de ${n(d.wc)} × ${n(d.h)} mm com a dobradiça à ${d.lado === 'esq' ? 'esquerda' : 'direita'} (olhando de frente): ${s}.`)))];
      P.push({ t: 'Puxador cava das portas', tp: `${15 * cvs.length} min · 1 pessoa`, usa: `Portas ${id('porta')}, calços ${id('cavC')}, fundos da cava ${id('cavF')}, parafusos 4,0 × ${r.fix.compCav}, fita dupla face, broca de 3 mm, escareadora, fita crepe, trena, lápis.`,
        sub: ['Deite a porta num pano, com a face de dentro para cima. Faça isso antes de pendurar a porta.', ...tx,
          'Prenda cada tira no lugar com fita dupla face (a cola branca não segura na chapa revestida).',
          `Fure com a broca de 3 mm atravessando o fundo e o calço, no meio da largura do calço, a 5 cm das pontas e a cada 15 cm no máximo. Enrole fita crepe na broca a ${2 * r.t + 8} mm, para não furar a frente da porta. Escareie.`,
          `Parafuse os 4,0 × ${r.fix.compCav} de dentro para fora.`],
        at: 'Confira qual é a borda da cava antes de furar: ' + [...new Set(cvs.map(d => d.cavPos === 'topo' ? 'nas portas daqui, é a de cima' : d.cavPos === 'baixo' ? 'nas portas daqui, é a de baixo' : 'nas portas daqui, é a do lado oposto à dobradiça'))].join('; ') + '.',
        se: 'Se a porta bater ao fechar, veja se alguma tira ficou fora da medida: solte, acerte e parafuse de novo.',
        conf: `Os dedos entram atrás da borda da porta: ${n(r.t)} mm de espaço e ${MOVEL.CAVA_CANAL} mm para descer. As tiras não aparecem nem ficam para fora nas pontas.`, fig: 'cava:porta' }); }
    P.push({ t: `Portas (${id('porta')}) e dobradiças`, tp: `${15 * r.nPor} min · 2 pessoas + 1 adulto para furar`, usa: `${r.nPor} porta${r.nPor > 1 ? 's' : ''} ${id('porta')}, ${nd} dobradiças de caneco 35 mm (${dobs.join(' e ')}), parafusos 3,5 × 14, broca de 35 mm (se a loja não furou), fita crepe, calços de ${r.p.opt.frentes === 'embutidas' ? 2 : 3} mm, chave Phillips.`,
      sub: ['Se a loja já fez os furos de 35 mm nas portas, pule para o item 4.',
        `Deite a porta com a face de dentro para cima. Do lado da dobradiça, marque o centro de cada furo a 22 mm da borda, nestas alturas (de baixo da porta): ${Object.values(grupos).map(d => `porta de ${n(d.h)} mm: ${lst(d.dy)} mm`).join('; ')}.`,
        'Com o adulto: prenda a porta com grampo e fure com a broca de 35 mm bem em pé, até 12 mm de fundo (fita crepe na broca). Não atravesse a porta.',
        'Encaixe o caneco de cada dobradiça no furo, com o braço virado para fora da porta, e parafuse os 2 parafusos do caneco.',
        `Com a outra pessoa, encoste a porta no lugar com os calços embaixo${r.p.opt.frentes === 'embutidas' ? ' e em volta (2 mm)' : ''}. Marque os furos da base da dobradiça na peça em pé e parafuse.`,
        'Feche a porta e regule pelos parafusos da dobradiça: um mexe para os lados, outro para cima e para baixo, outro para frente e trás. Deixe a folga igual em volta.'],
      at: 'A broca de 35 mm puxa forte: só com o adulto, com a porta presa e com óculos.',
      se: 'Se a porta ficar torta ou raspar, regule nos parafusos da dobradiça, um pouco de cada vez. Se o furo de 35 mm saiu no lugar errado, não fure outro por cima: peça uma porta nova.',
      conf: 'As portas abrem e fecham sem raspar, com folga igual em volta, e fecham devagar no fim.', fig: 'porta:0' });
  }
  if (bz) { const pis = bz.abre === 'pistao', qual = pis ? `2 pistões a gás de ${bz.fN || 250} N` : '2 compassos com freio';
    P.push({ t: `Tampa do baú (${id('bauT')}), dobradiças e ${pis ? 'pistões' : 'compassos'}`, tp: '40 min · 2 pessoas + 1 adulto para furar', usa: `Tampa ${id('bauT')}, ${bz.nDob} dobradiças de caneco 35 mm ${bz.dob}s, ${qual}, parafusos 3,5 × 14, broca de 35 mm (se a loja não furou), fita crepe, trena, lápis, chave Phillips.`,
      sub: ['Se a loja já fez os furos de 35 mm na tampa, pule para o item 3.',
        `Deite a tampa com a face de baixo para cima e a borda de trás virada para você. Marque o centro de cada furo a 22 mm da borda de trás, a ${lst(bz.dobX)} mm da borda esquerda (olhando a tampa como ela fica no móvel).`,
        'Com o adulto: fure com a broca de 35 mm bem em pé, até 12 mm de fundo (fita crepe na broca). Não atravesse a tampa: ela tem 15 mm.',
        'Encaixe o caneco de cada dobradiça no furo, com o braço virado para fora da borda de trás, e parafuse.',
        `Com a outra pessoa, apoie a tampa fechada no lugar: ${bz.recB ? `${n(bz.recB)} mm para dentro atrás (encostado na parede: assim ela abre sem bater), rente nos lados` : 'rente atrás e nos lados'}${bz.pega ? `, passando ${n(bz.pega)} mm na frente` : ''}. Abra só um pouco e marque, no fundo (por dentro), os furos da base de cada dobradiça. Parafuse as bases no fundo.`,
        pis ? `Pistões: siga a folha que vem com eles. Em geral, a ponta grossa vai na lateral, por dentro, e a ponta fina vai na tampa, por baixo, um de cada lado (como no desenho: na lateral, cerca de ${n(bz.pis.sA)} mm à frente do fundo e ${n(bz.a.y1 - bz.pis.yA)} mm abaixo do topo; na tampa, cerca de ${n(bz.pis.sB)} mm à frente da dobradiça). Prenda primeiro com 1 parafuso em cada ponta, teste: a tampa tem que subir sozinha e ficar parada aberta. Se ela fechar sozinha, falta força; se subir rápido demais, sobra. Depois coloque os outros parafusos.`
          : 'Compassos: siga a folha que vem com eles. Um de cada lado, a base na lateral por dentro e o braço na tampa por baixo. Prenda com 1 parafuso em cada ponta, teste se a tampa fica aberta e desce devagar, e depois coloque os outros parafusos.',
        'Regule as dobradiças para a tampa fechar alinhada com as laterais, sem raspar.'],
      at: 'Teste a tampa várias vezes antes de guardar coisas dentro. Nunca deixe a tampa aberta sem o pistão ou o compasso preso: ela cai com força.',
      se: 'Se a tampa raspar nas laterais, regule o parafuso de lado das dobradiças. Se não ficar aberta, troque o pistão por um mais forte (leve o atual à loja).',
      conf: `A tampa abre, fica parada aberta e fecha devagar, alinhada com a caixa${bz.pega ? `, passando ${n(bz.pega)} mm na frente` : ''}.` }); }
  P.push({ t: 'Acabamento', tp: '20 min · 1 pessoa', usa: 'Tapa-furos, pano úmido.',
    sub: ['Cole os tapa-furos em todas as cabeças de parafuso que aparecem por fora.', 'Limpe restos de cola e marcas de lápis com pano úmido.', 'Confira toda a fita de borda: se alguma ponta soltar, passe ferro morno sobre um pano.'],
    se: 'Se faltar tapa-furo, cubra com massa de madeira da mesma cor.', conf: 'Nenhuma cabeça de parafuso aparece por fora e não há cola escorrida.' });
  if ((r.vidros || []).length) P.push(passoVidro(r));
  if (o.parede && !(r.mod && r.mod.grupo)) { const pf = r.paredeFix || { xs: [], ys: [], n: 0 }; P.push({ t: 'Prender na parede (pelo fundo)', tp: '40 min · 2 adultos', usa: `${pf.n} parafusos 5 × 60 com bucha 8 mm e arruela, furadeira com broca de 8 mm para parede, broca de 5 mm para madeira, nível, trena, lápis, 2 apoios (caixotes ou escora).`,
    sub: ['Esta etapa é feita por 2 adultos. Antes de furar, confira se não passa cano ou fio no lugar (nunca fure em linha reta acima ou abaixo de tomadas e interruptores).',
      `No fundo do armário, por dentro, marque os furos: uma fileira a ${n(r.H - r.t - pf.ys[0])} mm abaixo do tampo e outra a ${n(pf.ys[1] - r.t)} mm acima da base. Em cada fileira, ${pf.xs.length} furos a ${lst(pf.xs.map(x => x + r.t))} mm da lateral esquerda (por fora).`,
      'Fure as marcas no fundo com a broca de 5 mm.',
      `Marque na parede, com o nível, a linha onde vai ficar a parte de baixo do ${r.mesaFix ? `móvel: ${n(r.mesaFix.baixo / 10)} cm do chão (o tampo fica a ${n(r.mesaFix.topo / 10)} cm)` : o.baixoEm ? `móvel: ${n(o.baixoEm / 10)} cm do chão` : 'armário'}. Apoie o armário na linha (os 2 apoios ou a escora seguram o peso) e, pelos furos do fundo, marque a parede com o lápis.`,
      'Tire o armário, fure a parede com a broca de 8 mm, coloque as buchas.',
      'Volte o armário nos apoios, no nível, e parafuse os de cima primeiro, com arruela. Depois os de baixo. ' + (r.mesaFix ? 'Deixe os apoios: eles só saem no próximo passo.' : 'Só tire os apoios no fim.')],
    at: 'O fundo precisa ser de 15 mm: é ele que segura o armário na parede. Não pendure com as portas: tire as portas antes.',
    se: 'Se a parede for de gesso (drywall), pare: use bucha própria para drywall e prenda nos montantes de metal. Se um furo cair num tijolo oco que esfarela, mude o furo 3 cm para o lado.',
    conf: 'O armário está no nível, firme, e não mexe quando você puxa a porta.' }); }
  if (r.mesaFix) { const m = r.mesaFix; P.push({ t: 'Mãos francesas embaixo da mesa', tp: '20 min · 2 adultos', usa: `${m.n} mãos francesas de ${n(m.tam / 10)} cm, parafusos 5 × 60 com bucha 8 mm (parede), parafusos 3,5 × 14 (base), furadeira, broca de 8 mm para parede, broca de 2,5 mm para madeira, nível, lápis.`,
    sub: [`Com a mesa já presa pelo fundo e ainda nos apoios, encoste cada mão francesa embaixo da base e na parede, a ${lst(m.xs)} mm da lateral esquerda (por fora).`,
      'Com o lápis, marque os furos dela na parede e na base. Tire a mão francesa.', 'Fure a parede com a broca de 8 mm e coloque as buchas. Na base, fure com 2,5 mm só até 10 mm de fundo (marque a broca com fita crepe).',
      'Parafuse primeiro na parede e depois na base. Só então tire os apoios.'],
    at: 'Na base use parafuso de 14 mm no máximo: um maior atravessa a chapa de 15 mm e aparece por dentro. Não sente nem suba na mesa.',
    se: 'Se a mão francesa não encostar na base e na parede ao mesmo tempo, encoste bem na base e calce atrás com uma arruela.',
    conf: `O tampo está no nível, a ${n(m.topo / 10)} cm do chão, e não mexe quando você apoia as mãos na frente.` }); }
  if (r.forno) P.push({ t: 'Forno', tp: '10 min · 2 pessoas', usa: 'O forno.',
    sub: ['Passe o fio do forno pelo furo do plugue, por trás.', 'Apoie o forno direto no MDF, no meio do nicho.', `Confira ${r.forno.folga / 10} cm livres nos lados e em cima, e ${MOVEL.folgaTras(r.forno) / 10} cm atrás.`],
    at: 'Não encoste nada atrás nem em cima do forno: o ar quente sai pela grelha.',
    se: `Se o forno não couber com ${r.forno.folga / 10} cm livres nos lados e em cima e ${MOVEL.folgaTras(r.forno) / 10} cm atrás, não use o móvel com o forno ligado. Meça o forno de novo e corrija no app pelo Editar.`,
    conf: 'O forno está no meio, com o espaço livre em volta, e a grelha não está tampada.' });
  return P;
}

function conferenciaFinal(r) {
  const c = ['As duas diagonais da caixa têm a mesma medida.'];
  if (r.nGav) c.push('As gavetas abrem e fecham sem raspar' + (r.p.opt.corredica.amort ? ' e fecham sozinhas no fim.' : '.'));
  if (r.nGav && r.p.opt.frentes === 'embutidas') c.push('As frentes estão rente às laterais, com 2 mm de folga igual em volta.');
  if (r.nPor) c.push('As portas abrem e fecham sem raspar, com a folga igual em volta.');
  { const g = root.SEGURANCA && root.SEGURANCA.txtGiro(r); if (g) c.push(g); }
  if ((r.mods || [r]).some(m => m.led)) c.push('O LED acende inteiro, sem ponta apagada, e a fonte fica num lugar com ar em volta.');
  if ((r.vidros || []).length) c.push('As portas de vidro abrem sem raspar, e a fresta do meio está reta.');
  if (r.p.estante) c.push('As caixas de cima estão parafusadas na parede e não mexem.', 'O suporte da TV está preso na parede, não só no MDF.');
  if (r.forno) c.push(`O forno tem ${r.forno.folga / 10} cm livres nos lados e em cima, ${MOVEL.folgaTras(r.forno) / 10} cm atrás, e a grelha não está tampada.`);
  if (r.p.opt.tamp.usa) c.push(`O tamponamento está firme, sem parafuso aparente, sobrando ${r.p.opt.tamp.sobra} mm dos lados${r.eFr && !r.p.opt.tamp.fr || MOVEL.medidasFora(r).tm.rec ? '' : r.eFr ? ' e da frente das portas e gavetas' : ' e da frente'}.`);
  if (r.p.opt.rodizio.usa) c.push('Os rodízios com freio travam o móvel.');
  if (r.bau) c.push(`A tampa do baú abre, fica parada aberta e fecha devagar, sem raspar.${r.bau.parede ? ' Encostado na parede, ela abre sem bater.' : ' Atrás, ficou pelo menos 3 cm livres para ela abrir.'}`);
  return c;
}

// descrição de um andar, para a IA
function andarIA(r, a) {
  const o = r.p.opt;

  const pct = Math.round(a.hh / r.Hi * 100);
  if (r.bau && r.bau.a === a) return `baú (${n(a.hh / 10)} cm, ${pct}%): frente lisa e fechada, sem porta nem puxador; em cima, uma tampa inteira que abre para cima, presa atrás${r.bau.pega ? ' e passando ' + n(r.bau.pega / 10) + ' cm na frente' : ''}`;
  if (a.tipo === 'gavetas') return `${MOVEL.nomeAndar(a, r.gav.find(g => g.andar === a))} (${n(a.hh / 10)} cm, ${pct}% da altura)${o.puxador.tipo === 'perfil' ? ', com perfil puxador de alumínio fino no topo de cada frente' : o.puxador.tipo === 'passante' ? ', sem puxador aparente (puxador passante: fresta de 2 cm entre as frentes)' : o.puxador.tipo === 'cava' ? `, sem puxador aparente: puxador cava reto, um vão horizontal de ${n(MOVEL.cavaDe(o).h / 10)} cm, reto e sem inclinação, na borda de ${o.parede ? 'baixo' : 'cima'} de cada frente` : ''}, frentes ${o.frentes === 'embutidas' ? 'embutidas, rentes à caixa' : 'sobrepostas'}`;
  if (a.tipo === 'forno') return `nicho aberto com um forno elétrico de bancada (${n(a.hh / 10)} cm, ${pct}%), com um palmo livre em volta do forno`;
  const pts = (r.portas || []).filter(d => d.andar === a), pi = (r.pints || []).find(x => x.andar === a);
  if (a.tipo === 'portas' && pts.some(d => d.vidro)) return `${pts.length === 1 ? '1 porta de vidro' : pts.length + ' portas de vidro lado a lado'} (${n(a.hh / 10)} cm, ${pct}%), de vidro transparente com moldura fina de alumínio, sem puxador aparente; por trás do vidro aparecem ${pi ? pi.ys.length + ' prateleiras de MDF na cor da caixa' : a.gi ? a.gi + ' frentes de gaveta de MDF na cor da caixa, uma em cima da outra, cada uma com um furo redondo no meio para puxar' : 'só o fundo'}`;
  if (a.tipo === 'portas') return `${a._np === 1 ? '1 porta fechada' : (a._np || 2) + ' portas fechadas lado a lado'} (${n(a.hh / 10)} cm, ${pct}%)${o.puxador.tipo === 'perfil' ? (o.puxador.pos === 'lado' ? ', com perfil puxador de alumínio fino em pé, na borda do lado oposto às dobradiças' : ', com perfil puxador de alumínio fino no topo') : o.puxador.tipo === 'botao' ? ', com puxador pequeno' : o.puxador.tipo === 'passante' ? `, sem puxador aparente: a porta passa 2 cm da caixa ${o.parede ? 'para baixo' : 'para cima'} (puxador passante)` : o.puxador.tipo === 'cava' ? (q => `, sem puxador aparente: puxador cava reto, um vão de ${n(MOVEL.cavaDe(o).h / 10)} cm sem inclinação ${q === 'lado' ? 'em pé, na lateral oposta às dobradiças' : q === 'baixo' ? 'na borda de baixo' : 'na borda de cima'}`)(((r.portas || []).find(d => d.andar === a) || (r.portasExt || []).find(d => d.andar === a) || {}).cavPos) : o.puxador.tipo === 'nenhum' ? (a._np === 1 ? ', lisa, sem puxador aparente' : ', lisas, sem puxador aparente') : ''}`;
  const q = (r.nichos || []).find(x => x.andar === a);
  return `vão aberto sem porta (${n(a.hh / 10)} cm, ${pct}%)${q ? `, dividido em ${q.nv} nichos por ${q.nv - 1} divisória${q.nv > 2 ? 's' : ''} em pé (vãos de ${q.cols.map(c => n(c / 10)).join(' e ')} cm)${q.fora ? ', com a borda da frente da divisória na cor de fora' : ''}` : ''}${a.pint ? `, com ${a.pint} prateleira${a.pint > 1 ? 's' : ''} dentro` : ''}${a.cab ? ', com cabideiro' : ''}`;
}
// o que tem dentro de um móvel ou módulo (colunas e andares), a luz e a base, em frases
function moduloIA(r) {
  if ((r.portasExt || []).length) return ['Fica escondida atrás das portas altas.'];   // porta alta: cobre os 2 módulos de baixo
  const cols = r.colunas || [{ andares: r.andares, w: r.Wi }], o = r.p.opt, l = [], and = k => k.andares.slice().reverse();
  if (cols.length > 1) l.push(`Tem ${cols.length} colunas em pé, separadas por divisórias inteiras.`, ...cols.map((k, c) => `Coluna ${c + 1} (${c === 0 ? 'esquerda' : c === cols.length - 1 ? 'direita' : 'do meio'}, ${Math.round(k.w / r.Wi * 100)}% da largura), de cima para baixo: ${and(k).map((a, i) => (i + 1) + ') ' + andarIA(r, a)).join('; ')}.`));
  else { const f = and(cols[0]).map(a => andarIA(r, a)); l.push(f.length === 1 ? `Tem uma faixa só: ${f[0]}.` : `De cima para baixo, tem exatamente ${f.length} faixas: ${f.map((x, i) => (i + 1) + ') ' + x).join('; ')}.`); }
  const w = r.led && o.led && o.led.onde; if (w) l.push(`LED embutido, aceso, luz branca quente e suave (3000 K), sem a fita aparecer: ${[w.nicho && 'no teto do nicho, atrás, lavando o fundo de luz', w.tampo && `no teto${cols.length > 1 ? ' dos nichos de cima' : ''}, atrás, lavando o fundo de luz`, w.pint && 'embaixo de cada prateleira', w.lat && `uma linha em pé na lateral ${w.lat === 'dir' ? 'direita' : 'esquerda'}, no fundo`].filter(Boolean).join('; ')}.`);
  return l;
}
function baseIA(r) {
  const o = r.p.opt;
  return o.rodizio.usa ? `fica sobre 4 rodízios pequenos (${n(o.rodizio.h / 10)} cm)` : o.parede ? 'é preso na parede, sem tocar no chão' : r.bs ? `fica sobre uma base recuada de ${n(r.bs.h / 10)} cm de altura, que quase não aparece` : r.rp ? `tem embaixo um rodapé recuado de ${n(r.hRod / 10)} cm` : '';
}
function textoIA(r) {
  const p = r.p, o = p.opt, ini = 'Use a imagem em anexo como referência exata da estrutura (baixe em "Baixar imagem de referência" no app).', cores = q => MOVEL.coresDe(q.p.opt), claro = /branco|off|cinza claro|bege/i.test(o.cor);
  const temG = (r.mods || [r]).some(m => (m.gav || []).some(g => !g.andar.interno)), cor = (C => C.duas ? 'com ' + MOVEL.corResumo(o, true).toLowerCase().replace(temG ? /^$/ : /, [^,]* nas frentes de gaveta/, '') : (C.caixa.nome || C.caixa.tipo).toLowerCase())(cores(r.mods ? r.mods[0] : r)), dim = (a, b, c) => `${n(a / 10)} cm de largura × ${n(b / 10)} cm de altura × ${n(c / 10)} cm de profundidade`;
  const cena = `Cenário: ${p.ambiente.toLowerCase()}, com o móvel em destaque no centro. Fundo ${claro ? 'em tom médio ou escuro, para o móvel claro contrastar' : 'claro, para o móvel contrastar'}.`;
  const forro = q => q.forro ? `Todo o interior (laterais, base, tampo por dentro, fundo por dentro e prateleiras) é revestido na cor ${cores(q).dentro.txt.toLowerCase()}. As bordas da frente da caixa e o lado de fora, incluindo a parte de trás, ficam na cor ${cores(q).caixa.txt.toLowerCase()}.` : '';
  const forno = (r.mods || [r]).some(m => m.forno), fim = `Não acrescente portas, prateleiras, puxadores ou vãos que não estão descritos. Não mude as proporções.`, tampo = q => q.p.opt.tamp.usa ? `Em cima, um tampo de MDF ${q.p.opt.tamp.sobra ? 'que passa ' + n(q.p.opt.tamp.sobra / 10) + ' cm dos lados e da frente' : 'rente à caixa'}.` : '';
  if (!r.mods) { const b = baseIA(r);
    return [ini, `Crie uma foto realista de um móvel de MDF ${cor}, ${dim(p.L, p.A, p.P)}.`, ...moduloIA(r), tampo(r), b ? `O móvel ${b}.` : '', fim, forro(r), cena,
      `Antes de gerar, confira: número de colunas e de faixas, proporção entre elas${forno ? ' e tamanho do forno dentro do nicho' : ''}.`].filter(Boolean).join('\n'); }
  // vários módulos (Klaus 24/12): o texto descreve o móvel inteiro e o lugar de cada módulo; antes saía só o módulo aberto
  const ps = MOVEL.posicoes(r), T = ps.tot, es = p.estante, gr = [];
  ps.forEach(q => { const t = [...moduloIA(q.r), tampo(q.r), forro(q.r)].filter(Boolean).join(' '), k = q.r.mod.k + '|' + t, g = gr.find(x => x.k === k); if (g) g.l.push(q); else gr.push({ k, t, l: [q] }); });
  const luz = r.mods.some(m => m.led), vid = r.mods.some(m => (m.vidros || []).length), bs = [...new Set(r.mods.map(baseIA).filter(Boolean))];
  return [ini, `Crie uma foto realista de ${ps.solto ? `um conjunto de ${ps.length} peças de MDF` : `um móvel de MDF feito de ${ps.length} caixas encostadas, que parecem um móvel só,`} ${cor}.${ps.semTot ? '' : ` No total: ${dim(T.L, T.A, T.P)}.`}`,
    es ? `É uma estante de sala inteira, de parede a parede, com 3 módulos lado a lado: ${(es.inv ? ['cristaleira', 'TV', 'café'] : ['café', 'TV', 'cristaleira']).map((x, i) => `${x} ${['à esquerda', 'no centro', 'à direita'][i]}`).join(', ')}. O balcão (buffet) corre na mesma linha nos 3 módulos, a ${n(es.buffet / 10)} cm do chão. No vão do centro há uma TV fina e desligada, presa no painel de madeira.` : '',
    ...gr.map((g, i) => `Parte ${i + 1}${g.l.length > 1 ? ` (${g.l.length} iguais)` : ''}, ${[...new Set(g.l.map(q => q.onde))].join('; e ')}, ${dim(g.l[0].r.p.L, g.l[0].r.p.A, g.l[0].r.p.P)}. ${g.t}`),
    (r.altas || []).length ? `Na frente dos 2 andares de baixo há ${r.altas.length * (r.nPil || 1)} portas altas lado a lado, todas iguais: cada porta cobre os 2 andares de uma vez, sem emenda no meio.` : '',
    bs.length === 1 ? `O conjunto ${bs[0]}.` : bs.length > 1 && es ? `Só a parte de baixo ${bs[0]}; as de cima ficam apoiadas no balcão.` : '',
    fim, luz ? 'A luz de LED fica acesa em todos os pontos descritos.' : '', vid ? 'O vidro das portas é transparente e deixa ver as prateleiras e a luz de dentro.' : '', cena,
    `Antes de gerar, confira: ${ps.length} ${ps.solto ? 'peças' : 'caixas'} no lugar certo, número de portas e gavetas de cada uma e proporção entre elas${forno ? ' e tamanho do forno dentro do nicho' : ''}.`].filter(Boolean).join('\n');
}

// Nível e tempo de montagem, para quem nunca montou. O tempo vem da soma dos passos do manual.
function esforco(r) {
  const P = passos(r); let min = 0;
  P.forEach(s => { const x = String(s.tp || '').match(/(\d+)\s*(min|h)/); if (x) min += x[2] === 'h' ? +x[1] * 60 : +x[1]; });
  const ms = r.mods || [r];
  ms.forEach(m => { const q = (m.mod && m.mod.qtd) || 1; if (q > 1) min += (q - 1) * 8 * m.pecas.reduce((s, x) => s + (x.qtdMod || x.qtd), 0); });
  const nMods = ms.reduce((s, m) => s + ((m.mod && m.mod.qtd) || 1), 0);
  min = Math.max(min, 10 * r.pecas.reduce((s, x) => s + x.qtd, 0));
  const gi = ms.some(m => (m.gis || []).length), cols = ms.some(m => (m.nCol || 1) > 1), forno = ms.some(m => m.forno);
  let pts = 0;
  if (r.nGav) pts += r.nGav > 3 ? 2 : 1;
  if (r.nPor) pts += r.nPor / nMods > 2 ? 2 : 1;
  if (gi) pts += 2; if (cols) pts += 1; if (forno) pts += 1; if ((r.altas || []).length) pts += 1;
  if (nMods > 1) pts += nMods > 3 ? 2 : 1;
  if (r.p.opt.parede) pts += 1;
  const nivel = pts === 0 ? 'Fácil' : pts <= 3 ? 'Médio' : 'Difícil';
  const h = Math.max(1, Math.round(min / 30) / 2);
  const dias = h > 8 ? Math.ceil(h / 7) : 1;
  const alto = ms.some(m => m.p.A > 1500) || nMods > 1 || r.p.opt.parede;
  const hp = Math.max(1, Math.round(h * 0.45 * 2) / 2);   // quem já monta: cerca de 45% do tempo de quem monta a 1ª vez (Klaus: forno = 3 a 4 h)
  const tempo = dias > 1 ? `cerca de ${n(h)} h (${dias} dias)` : `cerca de ${n(h)} h`;
  return { nivel, horas: h, horasPro: hp, dias, pessoas: alto ? 2 : 1, txt: `${nivel} · ${n(hp)} a ${n(h)} h`,
    frase: `Nível ${nivel.toLowerCase()}. Quem já monta móveis leva cerca de ${n(hp)} h. Quem monta pela primeira vez leva ${tempo}, com ${alto ? '2 pessoas (uma segura enquanto a outra parafusa)' : '1 pessoa (e ajuda de outra para virar o móvel)'}.` };
}

root.TEXTOS = { juntarEstante, cavaPorta, idTira, SEGURANCA, TEMPO, GLOSSARIO, TECNICAS, ORGANIZAR, LER, DUVIDA_GERAL, PROBLEMAS, DUVIDA_LOJA, DIVERGENCIA, atencao, passos, conferenciaFinal, textoIA, esforco, n };
})(this);
