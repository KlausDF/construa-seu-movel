# Regras para móveis novos da biblioteca

**Código REG-BIB · versão 50 · 30/12/2026 (Brasília) · app 2026-12-20b**

Estas regras valem para todo móvel que entrar na biblioteca do app. Um móvel só entra, e uma mudança só é publicada, quando `node testes/rotina.js` termina com **LIBERADO PARA PUBLICAR** (parte S, abaixo).

## S. Rotina de segurança (Klaus, 22/12, app 19i)

Pedido do Klaus: ao criar ou mudar um móvel, conferir se a mudança atrapalhou gaveta, porta ou outra peça, para nunca mandar cortar errado.

**S1. No app, a cada mudança: a trava de segurança (`seguranca.js`).** Ela monta o móvel peça por peça, mede e compara com os manuais. Nunca usa as contas do `calc.js`: as medidas dos fabricantes ficam copiadas nela (`REF`), com a fonte.
- São 10 conferências: medida de fora, nenhuma peça faltando, encaixe, gaveta e corrediça, gaveta abrindo, portas e frentes, portas abrindo (S7), ferragens, fita e medida de corte, plano de corte.
- Se uma não bate, os documentos ficam trancados, a tela diz o que não bateu e oferece voltar a última mudança. Vale também no "Juntar sobras".
- "O que mudou" diz em que partes a mudança mexeu e quais ficaram iguais, no projeto inteiro (todos os módulos).
- **Conferência nº:** código de 6 letras e números que muda se qualquer peça mudar. O do PDF tem que ser igual ao da tela. Se o móvel mudar depois do PDF, aparece "PDF vencido".

**S2. Antes de publicar: `node testes/rotina.js`.** Os testes principais:
1. **Biblioteca** (`teste-biblioteca.js`): todos os modelos e as variações, com a trava dentro.
2. **Sabotagem** (`teste-sabotagem.js`): estraga uma conta de propósito e exige que a trava perceba. **Todo erro de verdade que aparecer vira uma linha nova nele.**
3. **Foto das medidas** (`foto-medidas.js`): compara a lista de corte de todos os móveis, em 12 combinações cada, com a foto guardada. Qualquer peça que mudou aparece. Só se aceita a foto nova (`--aceitar`) depois de ler a lista e explicar ao Klaus o que mudou.
4. **Documentos** (`teste-documentos.js`): gera todos os PDFs de todos os móveis e confere se saem inteiros e com o nº da conferência. Na 19h o manual não saía nos móveis sem tamponamento, e nenhum teste via.
5. **Medidas reais** (`teste-medidas-reais.js`): mede a chapa mais fina e mais grossa em cada móvel e confere se ele continua fechando.

**S3. Peça ou regra nova** entra junto na trava, com a medida vinda do manual do fabricante, e com um erro de propósito no teste de sabotagem.

**S4. Medidas reais (Klaus, 22/12).** A chapa de 15 quase nunca tem 15,0. Antes do corte, a pessoa digita o que mediu na loja: cada espessura de chapa, a fita, a corrediça (folga ou medidas do manual, marca), o rodízio e o perfil puxador.
- `o.reais = { 15: 14.8 }` guarda a medida em cada módulo. A peça continua se chamando 15 mm (`x.esp`); a conta usa a real (`x.er`, `realEsp`). Conta nova com espessura usa sempre `t`, `tf`, `tE`, `eP`, nunca `o.t` direto.
- Sem as medidas, o pedido, o manual e o plano junto saem com faixa vermelha "não cortar" e servem só para orçar. Trocar chapa, fita, corrediça, rodízio ou perfil depois tranca de novo (`p.medidas.sig`). Mudar largura ou altura não tranca.
- A medida de fora não muda e a corrediça comprada não troca de comprimento por causa de décimos. Mais de 1 mm de diferença (0,5 na de 3 mm) é outra chapa: o app não aceita.
- Vale para um móvel, para módulos e para o "Juntar sobras" (mede uma vez, aplica em todos os marcados).

**S5. O que a trava não vê:** erro de corte da loja, chapa trocada depois da medição e medida digitada errada dentro do limite. Confira as peças com a trena ao receber.

**S6. 3D.** Raio-X: chapas de fora transparentes; caixa da gaveta laranja, corrediça vermelha, prateleira e divisória verdes. Peça nova de dentro precisa de `cod` para ganhar cor. O giro vai até ver o móvel por baixo. Dois dedos (ou o botão direito do mouse) arrastam o móvel nos dois eixos da tela, e Enquadrar volta ao começo (Klaus, 26/12, app 19v).

**S7. Portas abrindo (Klaus, 27/12, app 19y).** Dúvida dele no aéreo de 4 portas: as duas do meio batem quando abrem juntas? Nenhum teste via isso. Agora a trava gira cada porta na dobradiça (`SEGURANCA.giro`) e compara com as vizinhas, também entre módulos encostados.
- Perto da dobradiça, a beirada da porta anda para o lado: 1 mm em porta de até 16 mm, 1,3 em 18, 1,5 em 19 (tabela "minimum reveal" da Salice, a mais exigente; a Hettich pede menos). De costas uma para a outra, cada porta só tem metade da fresta de 3 mm. Se não couber, tranca os documentos.
- As duas de costas abrem juntas até perto de 90°; com puxador comum (25 mm para fora), um pouco menos. Uma sozinha vai até 110°. Isso é informação, não erro: sai na trava, no manual de montagem e no 3D aberto, que para as duas antes de se cruzarem.
- Limitador de abertura (85° ou 86°) é opcional e não entra na lista de compra. Nunca indicar em porta com gaveta por dentro.
- Teste: `node testes/teste-abertura.js --lista`. Modelo novo entra sozinho.
- Limite: a conta supõe a dobradiça comum de 110°. A porta de vidro usa a dobradiça da vidraçaria, então só o ângulo é conferido.

## G. Guardião de impacto (Klaus, 25/12)

Pedido do Klaus: em tudo que for novo, verificar o impacto no app inteiro, apontar o que precisa atualizar, fazer, e sempre mostrar a ele o que o pedido impactou.

**G1. Quando roda.** Em todo pedido que muda o app, antes de publicar: `node testes/guardiao.js`. A rotina (parte S) também roda e não libera com ponto em aberto. O GitHub roda de novo no pull request.

**G2. O que ele mede sozinho.** Monta todos os móveis em todas as combinações de `VARIANTES`, na versão que está no ar e na nova, e compara: peças, plano de corte, fita, ferragens, avisos, prova real, recados para a loja, desenho 2D, 3D, custo, cada documento, o plano junto com móvel espelhado, e os projetos já salvos (feitos na versão antiga e abertos na nova).

**G3. O que ele cobra.**
- Só o conserto resolve: versão nova nos 3 lugares, arquivo novo no uso sem internet, Ajuda ou manual citando botão que não existe mais.
- Precisa de resposta escrita: cada área que mudou; o que saiu do app; Ajuda e manual para cada novidade; dado novo na cópia entre aparelhos; regra e erro de propósito para conta nova; e, em opção, móvel ou documento novo, se vale para todos os móveis, se o lojista e o montador entendem, se os testes montam com a novidade ligada, e se a tela do celular foi aberta.

**G4. Passo a passo.**
1. Guardar o pedido: `node testes/guardiao.js --pedido "..."`.
2. Fazer a mudança e rodar o guardião. Ler cada ponto e atualizar o que faltar.
3. Responder: `node testes/guardiao.js --responder pecas,fita "o que foi feito, ou por que está certo assim"`. Nunca responder sem ter conferido. Se o ponto mudar depois, a resposta vence e ele pergunta de novo.
4. Mandar ao Klaus o resumo, em português fácil, e pôr no pull request a saída de `node testes/guardiao.js --klaus`.

As respostas ficam em `testes/impacto/<versão do app>.json` e vão junto no commit. Opção nova entra desligada: para ele medir com ela ligada, acrescentar uma linha em `VARIANTES` (`testes/comum.js`).

**G5. O que ele não vê:** se a tela ficou bonita e fácil, e se a resposta escrita é verdadeira. Isso continua sendo conferido olhando o app.

## P. Prova real do corte (Klaus, 25/12, app 19r)

Pedido do Klaus: provar, antes de cortar, que o que vai para a serra funciona. Vale para todos os móveis, para todo modelo novo e para todo móvel que o usuário criar.

- **P1. O que é (`prova.js`).** Pega cada retângulo do plano de corte, cola a fita, usa a espessura medida da chapa, põe cada peça num lugar do móvel e encosta uma na outra. São 6 provas: da serra para o móvel (não falta nem sobra peça), peça com peça, tudo tem onde prender, gavetas, portas, parafusos.
- **P2. Diferença para a trava.** A trava compara o desenho com a lista. A prova parte da peça cortada. As referências dela ficam em `PROVA.REF`, com a fonte, nunca no `calc.js`.
- **P3. No app.** Roda sozinha a cada mudança. Se não fecha, tranca os documentos. Com as medidas reais preenchidas, usa essas. "Rodar em todos os móveis" testa os projetos salvos e a biblioteca com a chapa, a fita, a corrediça e a espessura do projeto aberto.
- **P4. Modelo novo entra sozinho** no `teste-prova-real.js`, que faz parte da rotina. O teste também estraga o corte de cada peça (3 mm a mais, 3 mm a menos, peça esquecida) e a prova tem que ver todas. Peça de tipo novo ganha uma linha em `APOIO` (o que segura ela).
- **P5. Dobradiça pelo que a porta cobre.** Mais de 11 mm da chapa: reta. Até 11 mm: curva. Porta embutida: supercurva (`dobTipo`). Conta do fabricante, com o caneco a 22 mm da borda: reta cobre 13 + 4,5 menos o calço; a curva, 9,5 mm a menos. Antes, a reta ia em toda porta de lateral, mesmo cobrindo só 6 mm.
- **P6. Dobradiças na mesma divisória, uma de cada lado,** ficam em alturas diferentes, para os parafusos não se encontrarem. Porta com menos de 30 cm de altura leva as dobradiças a 1/4 da altura (mínimo 4,5 cm da ponta): a 10 cm, como nas outras, os furos ficavam um em cima do outro.
- **P7. Corte com décimo de milímetro.** Se arredondar uma peça abrir ou prender uma junta, a tela e os pedidos dizem qual peça é (código, nome e módulo), o tamanho, o número inteiro que serve quando existe um e o motivo (`PROVA.recado`, 19s). Klaus, 25/12: todo aviso do app em português fácil, dizendo o que é, o que fazer e por quê. Aviso novo segue isso.
- **P9. Folga da corrediça oculta (Klaus, 25/12, app 19s).** A caixa sai 1 mm mais estreita que o número do manual (`corredica.folgaMais`; de 0,5 a 1,5 mm com o arredondamento, dentro do que a Blum aceita). Projeto salvo antes não muda sozinho: a prova mostra "Dar 1 mm de folga". Em Corrediça > Editar dá para tirar.
- **P10. Recados para a loja (Klaus, 25/12, app 19s).** O atendente cadastra as peças sozinho, pelo que recebe no WhatsApp. Tudo o que ele precisa saber além da lista sai de `PDFS.recados`, numa tabela vermelha no começo do pedido da loja, do pedido completo e do plano junto, na mensagem do WhatsApp e na tela de Documentos: peça, o que fazer, por quê. A peça na lista diz em que recado está, e a etiqueta traz "(EXATO)". Móvel ou opção nova que peça um cuidado da loja ganha uma linha em `recados`, nunca um aviso solto.
- **P8. O que a prova não vê:** erro da serra da loja e medida digitada errada dentro do limite. Confira as peças ao receber.

## L. Ficha da loja (Klaus, 22/12, app 19j)

Pedido do Klaus: uma folha para ticar na loja, e o app se ajustar ao que ela entrega sempre que for mandar cortar.

- **L1. Uma lista só.** As perguntas ficam em `ficha.js`. A folha impressa (`PDFS.ficha`) e a tela "Ficha da loja" saem dela, com os mesmos números. Pergunta nova entra só ali.
- **L2. Em branco não muda nada.** Só a resposta marcada mexe no projeto. Projeto salvo, recebido ou aprovado nunca muda sozinho: o app oferece "Ajustar este móvel". Móvel novo já nasce com a loja marcada como "usar em todo móvel novo".
- **L3. O que muda.** Tamanho da chapa, meia chapa e serra (plano de corte); fita (desconto, largura, chapa mínima); tira mais estreita da fita (tiras da cava); comprimentos de corrediça que a loja tem; folga, trilho, rodízio e perfil; pedido com medida pronta ou de corte.
- **L4. O que vira aviso com solução.** Espessura que a loja não tem, tira que ela não corta e tira em que ela não passa fita.
- **L5. Teste.** `testes/teste-ficha-loja.js` ajusta todos os modelos a 4 lojas diferentes, gera os PDFs e estraga 4 contas de propósito. Faz parte da rotina.
- **L8. Minhas lojas (Klaus, 30/12, app 20b).** O botão Lojas, no alto da tela, abre todas as lojas fora de qualquer móvel (`lojasAbrir`). Mexer ali nunca muda um móvel. Os preços de lá listam o que todos os móveis salvos usam, cada um refeito com a ficha da loja (`itensTodos`). O valor fechado, que é de um móvel só, fica apenas na comparação.
- **L7. Comparar lojas (Klaus, 30/12, app 20a).** `comparar.js`: o mesmo móvel é refeito com a ficha de cada loja e somado com os preços dela, mais o frete. Só a loja com a conta completa, no prazo e do móvel de agora entra na disputa da mais barata, e precisa de pelo menos 2. O que falta aparece como falta, nunca como zero. Quem decide é a pessoa: notas, 1ª, 2ª e 3ª escolha e histórico. Preços, notas e histórico ficam em `csm_orcam_v1`, nunca dentro da loja nem do projeto, que vão no link do cliente. "Fechar com esta loja" aplica as medidas e os preços. Trocar de loja apaga as medidas reais, porque a chapa medida era da outra. Teste: `testes/teste-comparar.js`.
- **L6. "Vou à loja".** O botão em Documentos baixa a folha, o pedido para a loja e o pedido completo. Se houver aviso vermelho, só a folha sai.

## F. Fotos da biblioteca (Klaus, 23/12, app 19k)

- **F1.** Todo modelo pronto tem foto realista na tela de escolher. A foto sai das peças exatas do 3D (`ferramentas/fotos`), nunca de IA que inventa a imagem.
- **F2.** Móvel branco precisa de contraste: parede de cor média, sombra marcada e frestas visíveis.
- **F3.** `testes/teste-fotos.js` reprova se faltar foto ou se o modelo mudar e a foto ficar antiga. Faz parte da rotina.

## A. Regras fixas do Klaus

- **A1. Gabaritos sempre.** Todo móvel com gaveta (aparente ou interna) leva na lista de corte:
  - o "Gabarito da 1ª corrediça" (17,5 mm, apoia no piso do vão);
  - o "Gabarito entre corrediças" (altura da gaveta − 45 mm), quando há gavetas empilhadas;
  - o "Taco de recuo", quando a corrediça começa recuada (frente embutida ou gaveteiro interno).
  - Todo móvel com prateleira regulável leva o "Gabarito de furos das prateleiras": uma tira de MDF de 5 cm, apoiada no piso do vão, com um furo de 5 mm a cada 32 mm. A altura de cada prateleira regulável sempre cai num desses furos.
  - Com corrediça oculta, a 1ª apoia direto no piso do vão (sem tira); as de cima usam o "Gabarito entre corrediças" (altura da gaveta − altura do trilho).
- **A2. Avisar o Klaus.** Ao entregar um móvel novo, a mensagem diz quais gabaritos entraram nele, ou que ele não leva gabarito porque não tem gaveta.
- **A3. Nunca só aviso vermelho.** Todo alerta vermelho tem o botão "Corrigir para mim", e o conserto resolve de verdade, sem criar outro alerta.
- **A4. Sempre em módulos.** Peça grande se resolve dividindo em módulos que cabem na chapa, no elevador e na escada.
- **A5. Fita onde aparece.** Toda borda aparente leva fita, e portas e frentes de gaveta levam fita nos 4 lados.
- **A7. A altura nunca muda sozinha (Klaus, 17/12).** Quando mudam os espaços, as folgas ou as peças de dentro, a altura do móvel fica igual em todos os móveis. Quem absorve a diferença é a gaveta ou o vão do andar automático. Largura e profundidade podem se ajustar (ex.: espaço do forno). A altura só muda quando a pessoa digita outra altura ou aperta um "corrigir para mim" que diz isso.
- **A8. Forno: espaço mínimo de 5 cm** nos lados, em cima e atrás, com os botões "Mínimo possível" e "Padrão".
- **A9. Roteiro de produção em todo móvel (Klaus, 17/12).** Todo móvel gera o documento "6. Roteiro de produção (passo a passo)" (`PDFS.roteiro`), feito com os dados dele: medidas do lugar, peças compradas que definem medidas (quadro ATENÇÃO), lojas e marcas, perguntas à loja, gabaritos, avisos, aprovação, corte, recebimento e montagem, mais a folha de anotações. Ele vai junto no "Enviar todos" e no "Baixar todos" até virar rotina; o profissional desliga numa caixinha (fica guardado no aparelho, `csm_roteiro_v1`). Móvel novo: conferir que o roteiro sai sem erro.
- **A10. Montar do zero (Klaus, 18/12).** O modelo "Começar do zero" abre o assistente: base (rodízio, rodapé, direto no chão ou suspenso), 1 a 4 colunas e, em cada coluna, um dos 10 arranjos (`MODELOS.LAYOUTS`: prateleiras, porta inteira, só gavetas, gavetas + porta, porta + gavetas, gavetas + aberto, aberto + gavetas, porta só embaixo, porta só em cima, gavetas escondidas atrás da porta), com nº de gavetas e de prateleiras, fundo, frentes, puxador, cor da caixa e das portas e tamponamento. `MODELOS.zero(W)` monta o projeto e tira sozinho as prateleiras que não cabem e escolhe o rodízio pelo peso. Suspenso (aéreo) leva parafusos reforçados, a cada 10 cm.
- **A11. Puxador passante (Klaus, 18/12).** Todo móvel, da biblioteca e os novos, aceita o puxador passante (opção Puxador): a própria frente passa da caixa e a borda vira o puxador, sem comprar nada.
  - Passa 2 cm (padrão das marcenarias, editável de 1 a 5 cm). No aéreo passa para baixo; no chão, para cima.
  - A altura do móvel não muda (A7): a caixa fica 2 cm mais baixa. Com tamponamento, a frente sobe na altura dele (no máximo a espessura dele) e o tamponamento fica 3 cm atrás da frente da caixa.
  - Entre frentes empilhadas (gaveta sobre gaveta, gaveta sobre porta) fica uma fresta de 2 cm. Frente embutida ou módulo com outro encostado do lado de puxar: a frente não passa, fica a fresta.
  - Borda de puxar acima de 1,70 m (guarda-roupa, porta alta): aviso para usar perfil na lateral ou puxador comum.
  - O teste R10 confere: sem puxador nas ferragens, e toda frente dentro da altura do móvel.
- **A12. Baú (Klaus, 18/12, app 18i).** Modelos "Baú da cama" e "Baú com gaveta" (Quarto), e a opção "Tampo da caixa > Tampa de baú" em qualquer móvel de 1 coluna.
  - O tampo vira a tampa (`bauT`), do tamanho da caixa toda, com fita nos 4 lados. Ela passa 2 cm na frente (pega, editável 0, 2 ou 3 cm): a caixa fica mais rasa e a profundidade do móvel não muda. Sem pega, vai um puxador na tampa.
  - O andar de cima é o espaço do baú: vão vazio, fechado na frente por uma frente fixa embutida (`bauF`), do piso do baú ao topo das laterais. Embaixo podem ir gavetas, portas ou vãos.
  - Fundo de 15 mm embutido e parafusado, porque as dobradiças da tampa vão nele. Dobradiças de caneco 35 mm retas: 2 até 90 cm de largura, 3 até 160 cm e 4 acima.
  - Abertura: 2 pistões a gás (a força sai do peso da tampa: N = kg × 9,81 × fundo/2 ÷ (2 × 80 mm), arredondado para 60, 80, 100, 120, 150, 200 ou 250 N) ou 2 compassos com freio.
  - Sem tamponamento, sem travessas, sem parede e sem colunas: cada caso é um alerta com conserto. Tampa pesada demais para pistão de 250 N: o conserto divide em baús lado a lado.
  - Avisos: 3 cm livres atrás para a tampa abrir; baú com mais de 70 cm de fundo por dentro sugere gaveta embaixo; segurança com criança.
  - O `verificar` confere a tampa, a frente fixa, o fundo de 15 mm, as dobradiças e os pistões, e a profundidade com a pega.
- **A13. Encostado na parede do lado (Klaus, 19/12, app 18j; texto e desenhos na 18k).** Opção "Olhando o móvel de frente, tem parede encostada do lado?" (cada botão com desenho visto de cima; a parede aparece em cinza no 2D) (`o.encParede`: '', esq, dir, ambos), em todo móvel com portas sobrepostas. A porta do lado da parede fica 5 mm para dentro da lateral (`RECUO_PAR`, cobre t − 5 mm) e a dobradiça desse lado vira curva (meia sobreposição, calço 0; fonte: ficha Salice, cobertura = 6 + K). Assim ela abre sem bater na parede. Espelhar troca esq/dir. O `verificar` confere o recuo e a dobradiça curva.
- **A14. Nichos (Klaus, 19/12, app 18o).** Categoria "Nichos" na biblioteca, com ideias da "Biblioteca MDF – 100 projetos de nichos": Nicho de parede, Nicho duplo com prateleira, Criado flutuante, Cabeceira com gavetas, Toalheiro de nichos (banheiro, MDF RU), Estante colmeia 3 × 3 e Estante alternada, mais a Estante de nichos e o Aéreo de nichos, que mudaram para lá.
  - Preso na parede: fundo de 15 mm embutido e parafusos 5 × 60 com bucha a cada 40 cm (B8). Sobre o chão: fundo de 6 mm parafusado atrás.
  - Não precisam de peça nova: usam vãos, colunas e gavetas que já existem, então todas as regras (passante, cores, parede do lado, gabaritos) já valem para eles.
- **A15. Melhoria vale para todos (Klaus, 19/12).** Toda melhoria pedida num móvel é conferida em todos os móveis da biblioteca: ver quais já têm e aplicar nos que faltam, quando couber.
- **A6. Documentos com código.** Todo documento leva código, versão, data e hora de Brasília e a versão do app.
- **A16. Base solta e móvel no chão (Klaus, 19/12, app 18p).** Quando a parede tem rodapé, o móvel de chão vai sobre uma **base solta** (opção Base do móvel > Base solta, `o.baseSolta` {usa, h, recuo}): uma moldura fechada de **4 peças** montada à parte (frente e trás por fora, lateral esquerda e direita entre elas) e **travessas por dentro a cada 30 cm no máximo** (Klaus 19/12), **toda fitada** (fica no chão, umidade). Atrás e no lado da parede (`o.encParede`) a base fica a espessura do rodapé da casa + 5 mm para dentro; na frente e nos lados livres, o recuo escolhido (rente, 3 ou 5 cm). A altura da base (padrão 10 cm, no mínimo rodapé + 0,5 cm) sai da altura do móvel (A7). Ao digitar o rodapé da casa, móvel no chão ou com rodapé do móvel passa sozinho para base solta. Cada canto é montado com **grampo de canto 90° (grampo sargento angular)** e conferido com esquadro e diagonais iguais (até 2 mm). O manual tem o desenho da base vista de cima (`DESENHO.FIGS.baseSolta`), que também aparece no 2D do app. O móvel é parafusado na base por dentro, a cada 15 cm (Klaus 19/12), e leva calços para nivelar. **Todo móvel direto no chão** tem a base da caixa fitada nos 4 lados e a borda de baixo das laterais (e do fundo sobreposto) com fita. O `verificar` confere tudo isso; alertas `baseBaixa`, `baseMini` e `baseSug` têm conserto.
- **A17. O que é da casa em vermelho (Klaus, 19/12, app 18s).** Parede, rodapé da casa e teto aparecem em vermelho (contorno `C.casa`, fundo `C.casaF`) no 2D de todos os móveis, e o rodapé da casa aparece em vermelho no 3D (fixo, não explode). É ponto de atenção. Os textos ficam do lado de fora da parede, sem cobrir o móvel. Na 18t (Klaus 19/12): a parede fica sempre do lado de fora do móvel (encostada, nunca por dentro) e o rodapé da casa passa a ser LARANJA (`C.rodC`/`C.rodF`) no 2D, para não confundir com a parede vermelha.
- **A18. Cores do desenho 2D (Klaus, 19/12, app 18t).** Medidas e códigos das peças (P01, P02…, só o código) em AZUL (`C.cota`); o móvel em preto; o que é da casa em vermelho e o rodapé da casa em laranja. Peça com chapa de cor diferente da caixa (portas, frentes de gaveta) é pintada com a cor dela, com a linha "Cores: …" embaixo. Código e medida só entram onde cabem sem cobrir linha, outro texto ou outra medida; onde não cabem, ficam de fora. Na base solta vista de cima, a medida de TODOS os espaços entre travessas, até o último.
- **A19. Nada encavalado e parede em linha (Klaus, 19/12, app 18u).** A parede (do lado e atrás) é uma linha vermelha grossa, encostada no móvel pelo lado de fora, sem caixinha. Na 18v (Klaus 19/12): entre o móvel e a linha fica sempre um filete branco fino (~1 px na tela, 0,5 mm no PDF), calculado pelo tamanho real do desenho na tela (`paredeAfast`), para a linha nunca encostar nem encavalar no móvel. Nenhum texto fica em cima de linha, de medida ou de outro texto, na tela (com a espessura das linhas no celular) e no PDF (com a letra do PDF). O desenho se arruma sozinho (`DESENHO.arrumar`): cada texto vai para o lugar livre mais perto, sem atravessar linha (o código P fica sempre junto da peça dele); título e legenda ficam embaixo do desenho; medida encavalada vai um pouco mais para fora; texto explicativo pode diminuir até 55%. Código P ou texto pequeno que não cabe sai do desenho; a parede nunca sai.
- **A20. REGRA FIXA do desenho 2D (Klaus, 19/12, app 18w): vale para todo móvel, inclusive os próximos da biblioteca.** (1) Cada chapa fina (até 26 mm) é desenhada como UMA linha firme, cheia, na cor da linha do desenho, nunca como "caixinha" de duas linhas (`corR` no svg e no PDF). Na vista de trás com fundo embutido, a borda da caixa em volta também é linha firme. (2) Sempre que houver parede, ela é uma linha vermelha grossa com um filete branco bem fino entre ela e o móvel: ~0,5 px na tela (pelo tamanho real do desenho) e 0,3 mm no PDF (`paredeAfast`). Todo móvel novo já sai assim, sem nada a fazer no modelo.

- **A21. Porta-temperos: frente única com cestos (Klaus, 19/12, app 18x).** Modelo "Porta-temperos" (Cozinha) e a opção **Frente > Frente única** em qualquer andar de gavetas (`a.unica`), também no Montar do zero ("Porta-temperos"). Uma frente só, por fora, da altura do andar todo, com os cestos (`lin`, 1 a 6) presos atrás dela; todos saem juntos.
  - Corrediça oculta com amortecedor (padrão do modelo; telescópica também funciona). Corrediças **em diagonal** (padrão, `a.corr` 'diag', como o Blum SPACE TWIN, armário de 18,5 a 25 cm e até 20 kg): **1 par só**, a corrediça da DIREITA embaixo do cesto de baixo e a da ESQUERDA embaixo do cesto de cima; os cestos do meio ficam presos só na frente. Ou "Um par em cada cesto" (`'par'`, mais peso).
  - Altura das laterais dos cestos editável (`a.hc`, padrão 12 cm; vazio = a gaveta toda), altura de cada cesto pelas "Alturas". Cesto de pelo menos 14 cm por dentro (`CESTO_MIN_L`).
  - Gabaritos: oculta, a de baixo apoia no piso (sem tira); telescópica, "Gabarito da 1ª corrediça". A de cima, do outro lado, usa o "Gabarito da corrediça de cima, do outro lado": tira do piso do vão até a corrediça de cima. Frente embutida: taco de recuo.
  - Puxador, passante, perfil, cores (frente = cor das frentes de gaveta; cestos = cor de dentro) e base seguem as opções do móvel.
  - O `verificar` confere: 1 frente só que cobre o andar, corrediças em diagonal (direita embaixo, esquerda em cima) ou em par, e o gabarito de cima. O teste sorteia a frente única em todo móvel com gavetas.

- **A22. Móveis do Kit Marceneiro (Klaus, 22/12, app 18y).** Sete móveis com ideias das fotos da página "Kit Marceneiro, 50 móveis" (medidas e construção são nossas): Penteadeira suspensa, Escrivaninha suspensa e Gaveteiro volante (categoria nova Escritório), Cantinho do café, Banco com sapateira, Kit 3 nichos cubo e Estante escada.
  - **Mesa suspensa** (`o.mesa` {usa, topo}, opção "Usar como mesa" em todo móvel preso na parede): o manual diz a altura para marcar na parede (tampo a 72, 75, 78 ou 90 cm do chão) e entram mãos francesas embaixo: 2 até 120 cm de largura e 3 acima, com pelo menos 8 cm a menos que o fundo da mesa. O número de mãos francesas é proposta nossa; a carga é a da embalagem.
  - **Kit de caixas soltas** (`p.kit`): as caixas não são unidas entre si; saem os parafusos de união e o passo "Juntar os módulos". `o.baixoEm` diz no manual a altura da caixa na parede (nicho da escrivaninha: 120 cm, 45 cm acima do tampo).
  - **Módulos lado a lado** (`p.lado`, Estante escada): 5 torres de alturas diferentes, unidas pelas laterais; o manual não fala em empilhar.
  - Ficaram de fora, porque pedem peça que o app ainda não faz: Casinha para gatos (recorte redondo), Mesa infantil com 2 bancos (mesa com pés) e Kit gatificação (degraus com mão francesa, sem caixa).
- **A23. Forro interno (Klaus, 22/12, app 18y; costas e ordem de montagem na 18z).** Caixa de 15 mm por fora numa cor (ex.: amadeirada) e chapa fina de outra cor revestindo por dentro o fundo, as laterais, a base e o tampo (`o.forro {usa, esp, real}`).
  - **O fundo da caixa fica sempre por dentro dela, com 15 mm, na cor de fora** (peça `fundo`), para o móvel ficar bonito também sem parede atrás. Fundo sobreposto ou fino com forro dá alerta `forroFundo` com conserto. Ele é preso com parafusos por fora, sem cadeirinha.
  - **Ordem de montagem: primeiro o caixote todo (laterais, base, tampo, fundo e rodapé), depois o forro: fundo, laterais, base e tampo.** Prateleiras e divisórias entram por último.
  - **O forro do fundo (`foFun`) tem até 6 mm e não leva fita**: as bordas ficam escondidas atrás dos outros forros. Mede o vão da caixa − 1 mm.
  - Juntas: o forro da lateral vai inteiro (vão da caixa − 1 mm); o da base e do tampo entra entre eles (vão livre − 1 mm, 0,5 mm em cada ponta). Com fita na borda da frente, feita na loja (A25).
  - **Filete de acabamento (Klaus, 22/12): todo o revestimento, a prateleira e a divisória param 1 cm antes da borda da frente** (`FORRO_REC`). A caixa de fora faz uma moldura em volta.
  - A medida de fora não muda. Vão livre = vão da caixa − 2 forros. Prateleira e divisória têm 1 mm a menos que o vão e que a profundidade, porque entram com a caixa pronta. `real` é a espessura medida no paquímetro.
  - Forro só colado, com adesivo de montagem para superfície revestida (cola de contato não deixa acertar a peça dentro da caixa). Prateleira e divisória: parafuso que atravessa chapa + forro e entra pelo menos 24 mm.
  - Só em móvel aberto de 1 coluna, com vãos; fora disso, alerta `forroConf`. Por enquanto só o Cantinho do café abre com ele; os outros abertos têm a opção no painel.
- **A24. Nichos lado a lado (app 18y).** Um vão pode ser dividido em 2 a 6 nichos (`a.nv`, larguras em `a.larg`, mínimo 10 cm); a fita da frente da divisória pode ter a cor de fora (`a.nvFita`).
- **A25. Fita só na máquina da loja (Klaus, 22/12, app 18y).** O app nunca manda fitar à mão. `o.fitaMin` diz a partir de que espessura a loja passa fita (padrão 6 mm, confirmar na loja; fica salvo com a loja). `MOVEL.ajustaFita` troca o forro e o fundo fitado pela chapa que a loja entrega; escolha fora disso dá alerta `forroFita` ou `fundoFita` com conserto.
- **A26. Sempre há solução no app (Klaus, 22/12).** Quando a loja não consegue entregar uma peça como o app pediu, o app precisa ter o ajuste que resolve e refaz o móvel. Nunca deixar a solução para ser improvisada na mão.
- **A27. Arranjos prontos de gavetas e nicho (Klaus, 22/12, app 19a).** Toda coluna só de gavetas, com ou sem 1 nicho, tem o quadro "Gavetas e nicho": só gavetas (1 a 6), só nicho (1 a 3) ou os dois; tamanhos iguais, as de cima menores, a penúltima um pouco maior e a última maior, ou crescendo; nicho em cima, embaixo ou entre duas gavetas, em 4 tamanhos ou com 15 cm para livros deitados.
- **A28. Medida de cada gaveta e de cada vão (Klaus, 22/12, app 19b).** Todo móvel mostra, dentro de cada frente de gaveta, largura × altura da frente, e dentro de cada vão (aberto, nicho ou entre prateleiras) a medida livre; sem lugar para as duas, fica a altura. No PDF de móvel muito largo, a gaveta que sai com menos de 3 mm no papel fica só na tabela. Vale na tela e nos PDFs. As tabelas "Medida de cada gaveta" (frente e por dentro) e "Medida livre de cada vão" ficam na aba Peças, no pedido completo e no manual. Teste R16.
  - Menor : um pouco maior : maior = 1 : 1,5 : 2 (`PESO`, proposta nossa). São proporções (`a.prop`, `a.f`): a altura do móvel não muda (A7) e as gavetas se refazem quando ela muda.
  - Gaveta de no mínimo 10 cm; andar de no mínimo 12 cm. Se não couber, alerta `arrAlt` com conserto.
  - Coluna com portas ou forno: os mesmos tamanhos ficam em "Alturas", dentro do andar de gavetas.

- **A29. Puxador cava reto (Klaus, 22/12, app 19c).** Todo móvel com porta ou gaveta à vista, da biblioteca e os novos, aceita a opção Puxador > "Cava reta (sem inclinação)" (`o.puxador` {tipo: 'cava', cav, tira, pos}). Móvel sem porta nem gaveta não tem o que puxar.
  - Feita por camadas de MDF reto, cortado e fitado na loja: sem fresa, sem chanfro de 45° e sem comprar puxador. Motivo: cava fresada em chapa de 15 mm fica frágil (JK Madeiras) e deixa o miolo do MDF à vista, sem fita.
  - A frente fica 3 cm menor (abertura, 2,5 a 4 cm). Atrás dela, 1 chapa de espaço (15 ou 18 mm) e 25 mm para os dedos descerem. As medidas 30, 25 e 15 são proposta nossa: testar com uma sobra.
  - Gaveta: `cavG`, calço entre a caixa e a frente (2 tiras, ou 1 na gaveta baixa); a frente da caixa é o fundo da cava (A30). A corrediça pode cair um tamanho. Em gaveta baixa, a descida dos dedos pode ir a 15 mm.
  - Porta: `cavC`, calço, e `cavF`, fundo da cava (fita nos 4 lados), por dentro do vão, com folga para girar. Prateleiras e gaveteiro interno recuam 2 chapas.
  - Onde fica: gaveta em cima (no aéreo, embaixo). Porta em cima até 1,20 m do chão; embaixo no aéreo e no módulo em cima de outro; em pé, na lateral oposta à dobradiça, na porta mais alta, com gavetas por dentro, em vão de menos de 30 cm ou na porta alta que cobre 2 módulos (tiras separadas por módulo).
  - A altura do móvel não muda (A7). Sem lugar para o calço: alerta `cavaBaixa`, com conserto para o passante. Loja que não fita tira de 4 cm: tira de 6 ou 8 cm (A26).
  - O `verificar` confere abertura, espaço dos dedos, tiras dentro do vão, dobradiças, prateleiras e lista de corte; o teste R17, o 3D e as ferragens.
- **A30. De fora não se vê dentro da gaveta (Klaus, 22/12, app 19d).** Com a cava reta, a frente da caixa da gaveta (`cavT`) é mais alta e vai quase de lado a lado do vão (3 mm de folga): sobe até 5 mm da caixa de cima, e para 2 mm antes da borda da frente vizinha (no aéreo, desce). Até a 19h ela passava de 2 a 11 mm por trás da frente vizinha, e a gaveta não abria com a outra fechada: erro achado pela trava de segurança e corrigido na 19i (`o.puxador.livre`; projeto antigo dá o alerta `cavaBate`, com conserto). Ela substitui a frente interna, então não há peça a mais. As laterais encostam atrás dela, com parafusos 4,0 × 40 escondidos pela frente. A corrediça começa 2 chapas para dentro e a folga atrás dela passa de 20 para 5 mm. Leva a cor das frentes e fita nos 4 lados. O `verificar` confere vão fechado e folgas em toda gaveta com cava.
- **A31. Cava em L, 2ª opção de cava (Klaus, 22/12, app 19e).** Ideia vista no canal Marcenaria de Hoje. `o.puxador` {tipo: 'cava', modelo: 'L'}. Em cima de cada gaveta vão 2 tiras fixas no móvel: `cavH`, deitada, rente à frente da caixa, e `cavV`, em pé em cima dela, 1 chapa para dentro. São elas que fecham o vão.
  - A gaveta é comum e a corrediça não recua. A caixa passa por baixo do L e fica uns 6 cm mais baixa que na cava reta.
  - Todas as tiras em pé do móvel têm a mesma altura, e gavetas de mesmo vão têm caixas iguais. A descida dos dedos é de 20 mm ou mais (15 mm em gaveta baixa).
  - As 2 tiras são unidas com 4,0 × 40 por baixo. O L é preso com 2 cadeirinhas em cada ponta, por trás, depois das corrediças (o gabarito delas passa por ali).
  - Onde não vale: no aéreo (o L ficaria embaixo, no lugar da corrediça) as gavetas usam a cava reta; nas portas também. No porta-temperos, só o cesto de cima tem o L.
- **A32. Gaveta pronta, frente aplicada (Klaus, 22/12, app 19f).** Em todo móvel a gaveta é uma caixa completa (2 laterais, frente da caixa, traseira e fundo) que funciona sozinha no trilho. A frente que aparece é aplicada por fora dela, por último, com parafusos de dentro para fora.
  - Profundidade: a caixa tem o comprimento da corrediça e nunca ocupa o lugar da frente. Frente sobreposta: a caixa para rente à borda do móvel. Embutida ou interna: a caixa recua a espessura da frente. Cava reta: recua também o calço, e a frente larga (`cavT`) é a frente da caixa.
  - 3D: na vista explodida a caixa anda inteira (`bloco`) e a frente se solta para a frente dela. O manual tem a figura `frenteGav`. O teste R18 confere caixa completa, profundidade e frente por fora.
  - Gaveta baixa demais (caixa com menos de 5,2 cm, ou 6 cm com corrediça oculta): alerta `cavaL`, com conserto para a cava reta.
  - O `verificar` confere tiras na lista, vão fechado, dedos, e a passagem da caixa, da corrediça e da gaveta de cima. O teste R17 confere o 3D.

- **A33. Fundo das gavetas (Klaus, 23/12, app 19l).** Todo móvel com gaveta tem a opção "Fundo das gavetas" (`o.fundoGav` {fix, esp}). Sem escolha, vale o de sempre, e projeto salvo não muda.
  - **Por baixo** (`baixo`): 6 ou 9 mm, por fora das laterais, parafusado a cada 10 cm. Só na telescópica: na oculta o trilho corre ali.
  - **No rasgo** (`rasgo`): 6 ou 9 mm. Canal de 7 mm de fundura (nunca mais que metade da chapa), 0,5 mm mais largo que o fundo medido. O fundo entra 6 mm. Na telescópica, a 10 mm da borda de baixo, nas 4 peças; na oculta, na altura do manual (13 mm na Blum), só nas laterais, com a frente interna e a traseira apoiadas no fundo. Com cava reta, a frente larga também leva o rasgo. O canal fica a 3 mm ou mais do parafuso da corrediça.
  - **Chapa grossa** (`entre`): a chapa da caixa entre as laterais, parafusada pelos lados.
  - Loja que não faz rasgo (Ficha da loja, pergunta 22): alerta com conserto. Fundo que desce mais de 5 mm no meio: aviso amarelo com a sugestão. A conta (60 kg/m², 3000 N/mm², o dobro com o tempo) é nossa e serve para comparar.
  - 3 mm ficou de fora: desce demais.
  - Fontes: [encaixe em rasgo de 6 × 10 mm com fundo de 6 mm](https://studio1202.com.br/tutorial/como-fazer-gabinete-de-banheiro-mdf), [teste de carga, fundo no rasgo × colado por baixo](https://woodgears.ca/joint_strength/drawer.html), [Blum Tandem, fundo a 13 mm e lateral até 16 mm](https://cdn.shopify.com/s/files/1/0709/8495/8225/files/Blum-Tandem-Plus-563H-Specs.pdf), [rigidez do MDF](https://demos-trade.cz/file/82460). A fundura de 7 mm e a distância de 10 mm são escolhas nossas, para a chapa de 15 mm.
  - **Erro corrigido:** o manual e o desenho mandavam prender a corrediça telescópica a 28 mm da borda da gaveta; no móvel montado ela fica a 25. O teste dos documentos agora mede isso no 3D.
- **A34. Total de chapas (Klaus, 24/12, app 19o).** Todo móvel mostra o total de chapas por cor e no geral: na escolha do modelo, no topo da tela, nas abas Peças e Fita e chapas, no pedido para a loja, no pedido completo, no roteiro e no Plano de corte junto. A conta é uma só (`MOVEL.totalChapas`). Meia chapa é contada como meia. O teste dos códigos confere com o plano de corte.
- **A35. Prévia de custo (Klaus, 25/12, app 19p).** A aba Custo soma chapas, corte, colagem da fita, fita e ferragens com os preços digitados pela pessoa (`preco.js`). Item sem preço aparece como "falta preço" e o total sai como parcial, nunca como zero escondido. Caixa, rolo e cartela contam a embalagem inteira. Com cópias, par espelhado ou móveis do mesmo cliente, mostra o valor de cada um, o total e a compra junta. Preço nunca entra no projeto, no link do cliente nem no pedido para a loja. Teste: `testes/teste-custo.js`.

## B. Medidas e limites (com fonte)

- **B1. Chapa.** Toda peça deve caber na chapa de 2750 × 1830 mm, a menor chapa comum. Com veio (amadeirado), a peça não gira: o comprimento fica no sentido de 2750.
- **B2. Porta.** A porta tem de 15 cm a 60 cm de largura.
  - A quantidade de dobradiças segue a altura: 2 até 90 cm, 3 até 160 cm, 4 até 200 cm e 5 acima disso.
  - A porta alta tem no máximo 2,20 m.
  - A dobradiça nunca fica na altura de uma prateleira nem na junção dos módulos.
  - Fontes: Blum, Hettich, IKEA PAX e WOODWEB, já no Levantamento.
- **B3. Folgas.**
  - Portas: 2 mm nas bordas e 3 mm entre portas.
  - Frente de gaveta: vão − 4 mm, com 3 mm entre frentes.
  - A dobradiça entra cerca de 25 mm no vão, por isso o recuo de qualquer peça interna perto dela é de pelo menos 28 mm.
- **B4. Corrediça telescópica.**
  - 12,7 mm de cada lado.
  - Comprimentos de 250 a 600 mm, de 50 em 50 mm.
  - A caixa da gaveta é o vão menos as 2 corrediças.
  - O fundo livre deve ser de pelo menos o comprimento da corrediça + 20 mm.
  - Fontes: catálogos Hettich KA-5632 e Accuride DZ3832.
- **B5. Gaveta.** A gaveta tem pelo menos 20 cm de largura e 10 cm de altura. O ideal é até 60 cm de largura, e o máximo é 90 cm.
- **B6. Prateleira longa (Klaus, 17/12).** Acima de 80 cm, a prateleira enverga com peso (tabelas de flecha da Woodbin e estudo da UnB).
  - O app coloca sozinho suportes de prateleira redondos, com parafuso (branco, tipo botão), parafusados no fundo, embaixo dela.
  - São 2 suportes até 110 cm e 3 acima disso.
  - A prateleira regulável longa chega a 3 mm do fundo, para apoiar no suporte.
  - O manual tem o passo "Suportes no meio". Acima de 120 cm, o app sugere também dividir em colunas.
- **B7. Prateleira com porta embutida.** A prateleira nunca é mais funda que o espaço por dentro menos a frente: ela não pode bater na porta.
- **B8. Aéreo.**
  - O fundo tem 15 mm ou mais, embutido.
  - É parafusado na parede com 5 × 60 mm, bucha 8 e arruela, a cada 40 cm no máximo, em 2 fileiras.
- **B9. Forno.**
  - 10 cm nos lados e em cima.
  - Atrás, o espaço é escolhido à parte, com mínimo recomendado de 5 cm.
  - Abertura traseira de pelo menos 45 mm, grelha e furo do plugue.
- **B10. Corte e fita.**
  - Nenhuma peça tem menos de 30 mm de largura.
  - Gabaritos e tacos podem ter 15 mm. **Conferir na loja se cortam tira de 17,5 mm.**
  - Fita de 22 mm para 15/18 mm e de 35 mm para 25 mm.

- **B11. Marcas e lojas (Klaus, 17/12).** Nenhuma medida de peça comprada é fixa no código: ela vem da ficha da marca, que fica no projeto e pode ser editada.
  - Corrediça: telescópica (12,7 mm por lado, 45 mm de altura) ou oculta. Na oculta manda a largura **por dentro** da gaveta: vão - 42 mm (Blum Tandem, +0/-1,5), qualquer que seja a espessura da lateral; a gaveta é 10 mm mais curta que a corrediça e o fundo fica 13 mm acima da borda. Até a 19g o app descontava 10 mm por fora, certo só para lateral de 16 mm (erro corrigido na 19h, Klaus 22/12). Fonte: [Blum Tandem 560H](https://www.lignoshop.de/out/media/blum-560h-tandem-plus-tipon.pdf). Fontes: [Blum Tandem (Popular Woodworking)](https://popularwoodworking.com/editors-blog/sizing-parts-for-drawers-on-blum-tandem-slides), [Salice Progressa](https://www.salice.com/downloads/4491/6536/Salice-Progressa-technical-information-POR.pdf).
  - Lojas: cada loja salva as medidas das peças que vende (chapa, fita, corrediça, perfil, rodízio). A loja das chapas e a das ferragens podem ser diferentes. Trocar a loja refaz o móvel todo e mostra "O que mudou".
  - Todo móvel novo deve funcionar com qualquer ficha: o teste sorteia telescópica, oculta genérica e Blum Tandem.

- **B12. Marca e cor do MDF (Klaus, 17/12).** Cada projeto tem tipo, marca (Duratex, Arauco, Berneck, Guararapes ou outra) e nome da cor do mostruário. Cores por parte (Klaus, 18/12): caixa por fora (laterais, tampo, base), por dentro (prateleiras, divisórias, fundo, caixas das gavetas e gabaritos; branco deixa mais barato), portas, e frentes de gaveta (iguais às portas, à caixa ou outra cor); tamponamento e rodapé à escolha (cor das portas ou da caixa). Partes com a mesma cor dividem as chapas. Cada cor tem chapas, plano de corte e fita separados (`MOVEL.coresDe`, `planoCor`, `fitaC`). O teste R7 confere.

## C. O que o teste automático confere (TB-BIB)

O teste roda para cada um dos 39 modelos, na chapa de 1850 e na de 1830, e em 150 variações aleatórias de cada modelo:

1. **C1.** O modelo pronto abre com 0 alertas.
2. **C2.** O `MOVEL.verificar` passa com 0 falhas: encaixe em mm, gavetas, corrediças, portas sem sobrepor, dobradiças, fita, chapa, plano de corte e veio.
3. **C3.** Se tem corrediça, tem o "Gabarito da 1ª corrediça" na lista de corte.
4. **C4.** Porta e frente têm fita nos 4 lados, e a porta tem no máximo 600 mm.
5. **C5.** Nenhuma peça tem medida zero, negativa ou estreita demais.
6. **C6.** Toda peça cabe na chapa de 2750 × 1830.
7. **C7b.** Se tem prateleira regulável, tem o gabarito de furos, e cada altura cai num furo. Se tem prateleira com mais de 80 cm, tem suportes no fundo.
8. **C7.** Todo alerta vermelho tem um conserto que existe no app. O teste lê os consertos do app.js.
9. **C9. Desenho = peça (Klaus 19/12).** Cada peça do 3D tem o código da peça da lista (`cod`). O teste confere, fechado e aberto, que a cor do 3D é a cor da peça (R11; pegou o fundo bege fixo, que não seguia "Por dentro: igual à caixa") e que as medidas do 3D batem com as da lista de corte (R12; pegou a frente da gaveta interna com 18 mm no 3D em vez de 15).
10. **C10. Nada encavalado (Klaus 19/12, teste R13).** Para cada modelo e variação, o teste confere a tela (portas fechadas e abertas), o PDF e todas as figuras do manual com `DESENHO.encavalados`: texto × texto, texto × linha, texto × medida, medida × medida e texto de medida × linha. Precisa dar 0. Sem a arrumação automática, o mesmo teste acha centenas de casos.
9. **C8.** "Montar do zero": 300 combinações sorteadas de base, colunas, arranjos, fundo, frentes e cores passam por todas as regras acima; nenhuma sobra com alerta de prateleira ou rodízio (o app ajusta sozinho), e o suspenso tem parafusos a cada 10 cm.

## D. Passo a passo para criar um móvel novo

1. **D1.** Pesquisar as medidas do móvel: altura de uso, profundidade e cargas.
2. **D2.** Montar o modelo em `modelos.js` usando os andares que já existem.
3. **D3.** Se faltar um tipo de peça ou alerta, criar junto:
   - a conta em `calc.js`;
   - a conferência no `verificar`;
   - o "corrigir para mim" no `app.js`;
   - o passo do manual em `textos.js`;
   - o 2D e o 3D.
4. **D4.** Rodar `node testes/rotina.js` até sair LIBERADO PARA PUBLICAR, e ler a foto das medidas (parte S).
5. **D5.** Abrir no navegador, nos tamanhos celular e computador, conferir 2D, 3D, os 3 PDFs e o roteiro de produção.
6. **D6.** Avisar o Klaus: o que o móvel tem, quais gabaritos entraram e o resultado do teste.
- **B13. Puxador (Klaus, 18/12, app 18d).** Perfil em cima (desconta a altura da porta), perfil na lateral da porta, do lado oposto à dobradiça (desconta a largura; certo para aéreo rente ao teto e porta alta; nas gavetas o perfil continua em cima), puxador comum ou sem puxador. O teste R9 confere a medida da porta, a peça na lista de corte e o perfil nas ferragens.
- **A11. Porta cobrindo as gavetas (Klaus, 18/12, app 18e).** No Montar do zero, "Gavetas embaixo + porta em cima" e "Porta embaixo + gavetas em cima" perguntam se a porta cobre as gavetas. Se cobre, vira uma porta inteira com gaveteiro interno no piso do vão e prateleira em cima dele (as gavetas por dentro ficam sempre embaixo). O teste C8 sorteia as duas formas.
- **B14. Tamponamento, caixa e frentes (Klaus, 22/12, app 19h).** A largura e a profundidade digitadas são as de fora, com a sobra. A tela mostra juntas a medida da caixa, a do tamponamento e a das portas e gavetas. A sobra da frente conta a partir da face das portas e gavetas (`o.tamp.fr`), senão a frente de 15 ou 18 mm passa dele. Projeto antigo continua contando a partir da caixa até a pessoa trocar a opção.
- **C11. Conferência separada (Klaus, 22/12, testes R19 e R20; desde a 19i é a trava `seguranca.js`, parte S).** O teste monta cada móvel peça por peça, sem usar as contas do `calc.js`: quantidade de cada peça, nenhuma peça no lugar da outra, medidas de fora, tamponamento, desconto da fita e folga da corrediça. O plano de corte é conferido à parte: toda peça na quantidade e na medida certas, dentro da chapa, com 4 mm de serra entre elas, também no "Juntar sobras".
- **Regra para corrigir conta errada.** Projeto salvo não muda sozinho: ele dá alerta vermelho com "corrigir para mim", que trava os documentos até a correção.

## Q. Códigos e quantidade final (Klaus, 23/12, app 19m)

- **Q1. Um código só.** A peça tem o mesmo código na tela, no desenho, no plano de corte, nos PDFs e na etiqueta (P11). No Plano de corte junto, só entra a letra do móvel na frente: A-P11 é a P11 do móvel A. Letra sozinha é sempre móvel. Sobra é S1, S2.
- **Q2. Móvel com módulos.** O módulo aberto usa os códigos do projeto inteiro (`MOVEL.codigosDoProjeto`), e a aba Peças abre em "Móvel inteiro", com a mesma quantidade dos PDFs.
- **Q3. Quantidade final.** Com 2 ou mais móveis do cliente no plano junto, ou com par espelhado, a tela e os PDFs de um móvel dizem que a conta é de 1 móvel só e onde está a soma: parte 3 do Plano de corte junto. A loja recebe esse PDF ou o pedido de cada móvel, nunca os dois.
- **Q4. O Plano de corte junto vale sozinho.** Ele leva também as usinagens (furos das dobradiças, recorte da grelha, rasgos) e as observações de cada móvel. Usinagem nova entra em `usinLoja`, que serve para os dois pedidos.
- **Q6. Etiquetas em todo móvel (Klaus, 23/12).** Documento 7, uma por peça, também para móvel sozinho. Num plano junto sai com a letra do móvel, igual às do plano. Sem as medidas reais, sai "medida provisória".
- **Q8. Nome do móvel junto do código (Klaus, 27/12, app 19z).** A letra sozinha não basta quando a loja não cola etiqueta. No Plano de corte junto, o nome do móvel aparece ao tocar na peça, na lista "Qual peça é qual", em "Vai para", embaixo de cada chapa e no alto da lista de peças de cada móvel (repetido em toda página). O nome vem sempre de `C.nomes` (`calcCliente`). Ao tocar, aparece também a medida pronta, que é a que a trena mostra.
- **Q5. Ajuda.** Tela ou documento novo ganha uma pergunta em `ajuda.js` e, se puder confundir, um botão "Entenda" (`ajudaBt`).
- **Q7. Manual do usuário (Klaus, 25/12, app 19t).** `manual.js`, código MAN: abre em Ajuda, por assunto, com busca no manual e nas perguntas. Curto e fácil, "não um livro". **Toda novidade do app entra nos dois:** um assunto (ou uma linha nele) em `TEMAS` e uma pergunta em `ajuda.js`, ligada ao assunto pelo campo `faq`. Mudou o texto: aumente `VERSAO` e `DATA`. Tela nova com algo difícil ganha `manualBt('assunto')`. O `teste-codigos.js` barra botão sem assunto, pergunta fora do manual e exemplo de chapas que não bate mais com a conta do app.
- Teste: `testes/teste-codigos.js`, dentro da rotina.

## E. LED, porta de vidro e Estante da sala (Klaus, 24/12, app 19n)

- **E1. LED de embutir.** A loja faz um rasgo reto, de ponta a ponta, e o perfil com difusor entra nele. A medida do rasgo é a do perfil comprado (`o.led`, padrão 23 × 8 mm): comprar o perfil antes de cortar. O rasgo fica a 80 mm da borda de trás, longe dos parafusos, e nunca passa da metade da chapa. Prateleira com LED é fixa.
- **E2. Loja que não faz o rasgo.** Alerta vermelho com "Corrigir para mim": troca para perfil de sobrepor, sem rasgo.
- **E3. Fonte.** 12 V, com 20% de sobra, em lugar ventilado. Cada fita vai direto à fonte. A parte de 110 ou 220 V é do eletricista.
- **E4. Porta de vidro.** Aparece no 2D e no 3D, mas nunca entra no corte do MDF nem na fita. A medida é a da porta pronta, com a moldura de alumínio, e sai na Folha da vidraçaria (documento 8). Só se encomenda depois da caixa montada e medida. Altura máxima de 2,20 m.
- **E5. Estante da sala.** Um projeto só, com 3 módulos em 7 caixas, e o móvel inteiro sempre na tela. A altura do buffet é contada do chão, com a base, e comanda o resto. O cliente dá o vão da TV (mínimo 1,55 × 0,90 m). O nicho de cima fica com a sobra. O tampo do buffet segue a mesma linha nos 3 módulos.
- **E6. Vão da TV até 1,77 m.** Mais que isso, cada uma das 3 portas de baixo passa de 60 cm.
- **E7. Folgas (Klaus, 25/12, app 19q).** O app pergunta se a medida digitada é exata. Exata: desconta 2 cm de cada lado e 2 cm no teto (`MOVEL.FOLGA`), valores que o usuário pode mudar. Já tem folga: não desconta nada e não dá alerta vermelho; a tela e os PDFs dizem que o lugar tem que ser maior que o móvel. A mesma pergunta vale para todo móvel encaixado na parede e no teto (`p.parede`, `p.pilha`). O vão da TV é digitado já com a folga. As caixas de cima vão presas na parede.
- **E8. Texto e imagem para outra IA.** Usam o projeto inteiro (`R`), nunca só o módulo aberto. Vale para todo móvel com módulos.
- **E9. Prateleira ou gavetas embaixo (Klaus, 24/12).** No café e na cristaleira, atrás das portas: prateleira, 3 ou 4 gavetas, com corrediça telescópica ou oculta. As gavetas vão no caixote que já existe (gaveteiro interno, `a.gi`), montado fora e encaixado.
- **E10. Caixote e fios do LED.** O caixote fica a 30 mm de cada lateral (a dobradiça entra 25), a 15 mm do fundo, e o espelho de trás a 40 mm do fundo (`a.fios`, `EST_FIOS`), para os fios passarem. Na cristaleira toda de vidro, as gavetas aparecem pelo vidro e a parte de baixo fica sem LED.
- **E11. Caixote no 3D (todo móvel).** As peças do caixote aparecem no 3D e a trava confere cada uma com a lista de corte.
- **E12. Fechamento das caixas empilhadas (Klaus, 26/12, app 19w; troca a regra da 19u).** Na estante da sala, todas as caixas são fechadas por dentro: tampo e base entre as laterais, e as laterais inteiras, de cima a baixo (`opt.caixaDentro`, resultado `r.td`). De lado só se vê a lateral. O tampo tem a medida da base, com fita só na frente; a lateral leva fita em cima quando não há outra caixa nem tamponamento sobre ela. Os parafusos entram pela lateral, na ponta do tampo; no lado que aparece, tapa-furo ou cantoneira por dentro. O tamanho de fora, os vãos e o número de parafusos não mudam. Não vale com baú, forro ou travessas. Outros jeitos, na opção "Fechamento das caixas": de ponta a ponta (`opt.baseFora`, `r.lb`, o da 19u) e só a base por dentro. Os outros móveis continuam como estavam até a revisão de cada um. Projeto salvo não muda sozinho.
- **E14. Fundo da estante por dentro (Klaus, 26/12, app 19x).** Nas 7 caixas o fundo é embutido, entre as laterais, o tampo e a base. Nas 4 de cima é sempre a chapa da caixa (18 mm), que segura na parede e leva o canal dos fios. Nas 3 de baixo são 3 jeitos (`MOVEL.estanteFundo`): 18 mm, o padrão (`fundo.auto`, segue a chapa da caixa), preso com parafuso e cantoneira; 9 mm, só cantoneira, porque o parafuso pela borda racha chapa fina; e 6 mm por trás, o de antes. Escolhido 18 e não 15: não obriga a comprar outra chapa. Os fios do LED entram na caixa de baixo por um entalhe na borda de cima do fundo. O caixote das gavetas guarda os 15 mm dos fios contados da frente do fundo. Projeto salvo não muda sozinho.
- **E13. Plano de corte mais econômico (26/12, app 19u, todo móvel).** O app monta o plano de 4 jeitos (`planoCorte`: peça até 30, 45, 60 ou 100 cm mais curta que a faixa) e fica com o que gasta menos chapa. No empate, vale o de antes. As peças não mudam, só o lugar delas na chapa.
- Testes: a trava confere rasgo, vidro, vão da TV, buffet, profundidade e caixote. O teste de sabotagem tem 16 erros de propósito sobre isso.
