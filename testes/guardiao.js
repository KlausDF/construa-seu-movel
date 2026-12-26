// GUARDIÃO DE IMPACTO (Klaus 25/12): em todo pedido novo, verificar o impacto no app inteiro, apontar o que precisa atualizar, fazer, e mostrar ao Klaus o que foi impactado.
// Compara o app de agora com o que está no ar (origin/main): monta todos os móveis nas duas versões e gera os documentos das duas. O que mudou é medido, não adivinhado.
// Cada ponto apontado precisa de uma resposta escrita. Se o código mudar depois, a resposta daquele ponto vence e o guardião pergunta de novo.
// Roda: node testes/guardiao.js                              o laudo (o rotina.js também roda e não libera com ponto em aberto)
//       node testes/guardiao.js --pedido "o que o Klaus pediu"
//       node testes/guardiao.js --responder pecas,fita "o que foi feito, ou por que está certo assim"
//       node testes/guardiao.js --klaus                      o resumo para mandar ao Klaus e pôr no pull request
//       GUARDIAO_BASE=<commit> compara com outro ponto do histórico. As respostas ficam em testes/impacto/<versão do app>.json. Regras: REG-BIB, parte G.
const vm = require('vm'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { spawn, execFileSync } = require('child_process');
const { VARIANTES, gavEstante, raiz } = require('./comum.js');
const conta = s => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 8), dif = (a, b) => b.filter(x => !a.includes(x));
const NOMES = { pecas: 'Peças e medidas de corte', plano: 'Plano de corte (chapas)', fita: 'Fita de borda', ferragens: 'Ferragens', alertas: 'Avisos vermelhos', prova: 'Trava de segurança e prova real', recados: 'Recados para a loja', des2d: 'Desenho 2D e figuras do manual', des3d: 'Desenho 3D', custo: 'Prévia de custo', loja: 'Documento 1, Pedido para a loja', pedido: 'Documento 2, Pedido completo', manual: 'Documento 3, Manual de montagem', contrato: 'Documento 5, Contrato e recibo', roteiro: 'Documento 6, Roteiro de produção', etiquetas: 'Documento 7, Etiquetas', vidro: 'Documento 8, Folha da vidraçaria', ficha: 'Folha para levar à loja', junto: 'Plano de corte junto e móvel espelhado' };
const DOCS = ['loja', 'pedido', 'manual', 'contrato', 'roteiro', 'etiquetas', 'vidro', 'ficha'], COMDOC = ['pronto', 'oculta'];   // documentos em 2 combinações por móvel, para não demorar; peças em todas

// ---------- medir uma versão do app (roda num processo separado) ----------
function medir(dir, parte, partes, antigos) {
  let VA = null; if (!antigos) try { VA = require(path.join(dir, 'testes/comum.js')); } catch (e) { }   // o projeto salvo tem só o que a versão antiga gravava
  const HORA = 1767225600000, D = class extends Date { constructor(...a) { if (a.length) super(...a); else super(HORA); } static now() { return HORA; } };   // relógio parado: a data não pode parecer mudança
  const ctx = { console: { log() { }, warn() { }, error() { } }, Math, Date: D, setTimeout, clearTimeout, Uint8Array, ArrayBuffer, atob, btoa, TextEncoder, TextDecoder, Blob, URL, location: { origin: 'https://exemplo', pathname: '/' }, navigator: { userAgent: 'node' } };
  ctx.window = ctx.self = ctx.globalThis = ctx; vm.createContext(ctx); const ler = f => fs.readFileSync(path.join(dir, f), 'utf8');
  scripts(ler('index.html')).filter(f => !/^(app|ajuda|tour|manual)\.js$|three/.test(f)).forEach(f => vm.runInContext(ler(f), ctx, { filename: f }));
  const g = k => vm.runInContext(`typeof ${k} === 'undefined' ? null : ${k}`, ctx), MOVEL = g('MOVEL'), MODELOS = g('MODELOS'), PDFS = g('PDFS'), DESENHO = g('DESENHO'), DESENHO3D = g('DESENHO3D'), PROVA = g('PROVA'), SEGURANCA = g('SEGURANCA'), PRECO = g('PRECO');
  const calc = p => MOVEL.ehMulti(p) ? MOVEL.calcProjeto(p) : MOVEL.calcular(p), cp = x => JSON.parse(JSON.stringify(x)), lim = a => JSON.stringify(a, (k, v) => k === 'md' ? undefined : typeof v === 'number' ? Math.round(v * 10) / 10 : v);
  // texto do PDF, sem a versão do app e sem o nº da conferência (mudam sempre)
  const texto = d => [...d.output().matchAll(/\((.*?)\) Tj/g)].map(x => x[1].replace(/\\([()\\])/g, '$1').replace(/app 20\d\d-\d\d-\d\d\w*/g, 'app').replace(/\b[0-9A-Z]{3}-[0-9A-Z]{3}\b/g, 'nº')).filter(s => s.trim() && !/página \d+ de \d+/.test(s));
  const linhas = R => ({ alertas: [...new Set(R.alertas.map(a => a.id + ': ' + a.txt))].sort(), pecas: R.pecas.map(x => `${x.nome}: ${x.L} × ${x.C} × ${x.esp} mm (${x.qtd})`).sort(),
    fita: R.pecas.map(x => `${x.nome}: fita ${x.mais} no comprimento e ${x.menos} na largura`).sort(), ferragens: R.ferragens.map(f => `${f.item}${f.esp ? ' ' + f.esp : ''}: ${f.qtd} ${f.un || ''}`.trim()).sort(), plano: R.alertas.length ? [] : R.chapas.map(e => `${e.esp} mm ${e.cor || ''}: ${e.chapas.length} chapa(s), desenho ${conta(lim(e.chapas))}`) });
  const seg = (o, k, f) => { try { o[k] = f(); } catch (e) { o[k] = ['ERRO: ' + e.message]; } };
  const out = { nomes: {}, med: {}, proj: {}, antes: {}, velho: {} };
  const criar = (id, v, V, g) => { const p = MODELOS.criar(id); p.id = 'teste'; p.historico = []; if (v === 'alto' && !p.modulos) p.A = Math.min(1900, p.A + 500); [p.opt].concat((p.modulos || []).map(x => x.opt)).filter(Boolean).forEach(V[v]); if (g && MOVEL.estanteGavetas) g(MOVEL, p, v); return p; };
  MODELOS.lista.forEach((m, i) => { if (i % partes !== parte) return; out.nomes[m.id] = m.nome;
    if (VA) Object.keys(VA.VARIANTES).forEach(v => { try { const q = criar(m.id, v, VA.VARIANTES, VA.gavEstante), k = m.id + '/' + v; out.proj[k] = cp(q); out.antes[k] = linhas(calc(q)); } catch (e) { } });
    Object.keys(VARIANTES).forEach(v => { const k = m.id + '/' + v, o = out.med[k] = {}; let p, R;
      try { p = criar(m.id, v, VARIANTES, gavEstante); R = calc(p); Object.assign(o, linhas(R)); } catch (e) { o.pecas = ['ERRO: ' + e.message]; return; }
      if (R.alertas.length) return;
      seg(o, 'prova', () => (PROVA ? PROVA.provar(R).falhas.map(f => f.txt) : []).concat(SEGURANCA ? SEGURANCA.conferir(R).falhas.map(f => f.txt) : [])); if (PDFS.recados) seg(o, 'recados', () => PDFS.recados(R).map(x => `${x.alvo || ''}: ${x.faz} ${x.pq || ''}`)); if (PRECO) seg(o, 'custo', () => PRECO.itens(R).map(x => `${x.nome}: ${x.txt}`));
      if (!COMDOC.includes(v)) return;
      seg(o, 'des2d', () => { const l = []; [false, true].forEach(ab => { DESENHO.DES.abertas = ab; l.push(`vista${ab ? ' com portas abertas' : ''}: ${conta(lim(DESENHO.vistas(R).items))}`); }); DESENHO.DES.abertas = false;
        (R.mods || [R]).forEach((r, j) => Object.keys(DESENHO.FIGS).forEach(q => { let f = null; try { f = DESENHO.FIGS[q](r, 0); } catch (e) { } if (f && f.items) l.push(`figura ${q}${R.mods ? ' do módulo ' + (j + 1) : ''}: ${conta(lim(f.items))}`); })); return l; });
      seg(o, 'des3d', () => [false, true].map(ab => `${ab ? 'aberto' : 'fechado'}: ${conta(lim(DESENHO3D.caixas(R, ab).map(b => [b.cod, b.x, b.y, b.z, b.w, b.h, b.d, b.c])))}`));
      DOCS.filter(d => PDFS[d]).forEach(d => seg(o, d, () => texto(PDFS[d](R))));
      if (v === 'pronto') seg(o, 'junto', () => { const q = Object.assign(MOVEL.espelhar(cp(p)), { id: 'teste2', historico: [] }); return texto(PDFS.cliente(MOVEL.calcCliente([cp(p), q]), { cli: 'Teste', prof: {} })); }); }); });
  // projeto salvo no aparelho da pessoa, feito na versão que está no ar e aberto na nova
  if (antigos) { const A = JSON.parse(fs.readFileSync(antigos, 'utf8')); Object.keys(A).filter((k, i) => i % partes === parte).forEach(k => { try { out.velho[k] = linhas(calc(A[k])); } catch (e) { out.velho[k] = { pecas: ['ERRO: ' + e.message] }; } }); }
  return out;
}
const scripts = h => [...h.matchAll(/<script src="([^"?]+)/g)].map(x => x[1]);

// ---------- ler o que a pessoa vê, direto do código ----------
function inventario(dir) {
  const ler = f => { try { return fs.readFileSync(path.join(dir, f), 'utf8'); } catch (e) { return ''; } }, html = ler('index.html'), app = ler('app.js'), sc = scripts(html), cods = sc.filter(f => !f.includes('/')), tudo = cods.map(ler).join('\n');
  const op = (app.match(/function OPCOES\(\)[\s\S]*?\n}\n/) || [''])[0].split(/\n    \{ id: '/).slice(1).map(b => { const id = b.match(/^\w+/)[0], t = (b.match(/ t: '([^']+)'/) || [0, id])[1], se = (b.match(/\bseg2?: \[\[[\s\S]*?\]\]/g) || []).join(' '); return { id, t, esc: [...se.matchAll(/\['?[^,\[\]']*'?, '([^']+)'\]/g)].map(x => x[1]) }; });
  const limpo = s => s.replace(/<[^>]+>|\$\{[^}]*\}/g, ' ').replace(/\s+/g, ' ').trim(), aj = ler('ajuda.js'), guias = ['ajuda.js', 'tour.js', 'manual.js'].map(ler).join('\n');
  const obj = n => { const m = app.match(new RegExp('const ' + n + ' = \\{(.*)\\};')); return m ? m[1] : ''; };
  return { sc, cods, html, app, tudo, guias, sw: ler('sw.js'), ver: (ler('pdf.js').match(/ver: '([^']+)'/) || [])[1], opcoes: op, opPecas: obj('OP_PECAS'), copia: (app.match(/function copiaTudo\(\)[\s\S]*?\n}/) || [''])[0],
    docs: [...obj('DOCS').matchAll(/\w+: \['[^']+', '([^']+)'\]/g)].map(x => x[1]), abas: [...(html.match(/id="tabs"[\s\S]*?<\/div>/) || [''])[0].matchAll(/<button[^>]*>([^<]+)</g)].map(x => x[1]).concat([...ler('tour.js').matchAll(/\['\w+', '[^']+', '([^']+)'\]/g)].map(x => x[1])),
    avisos: [...app.matchAll(/^ {4}(\w+): \(\) =>/gm)].map(x => x[1]), chaves: [...new Set([...tudo.matchAll(/'(csm_\w+)'/g)].map(x => x[1]))], ajuda: [...aj.matchAll(/q: '([^']+)'/g)].map(x => x[1]),
    botoes: [...new Set([...(html + '\n' + app).matchAll(/<button[^>]*>([^<`]{3,60})<\/button>/g)].map(x => limpo(x[1])).filter(x => /[a-zà-ú]{3}/i.test(x) && !/[{}?]/.test(x)))], citados: [...new Set([...guias.matchAll(/<b>([^<]{3,60})<\/b>|"([^"\\<>]{3,60})"/g)].map(x => (x[1] || x[2]).trim()))], tela: limpo(html + ' ' + app + ' ' + ler('tour.js')) };
}

// ---------- comparar as duas versões e montar os pontos ----------
const rodar = (dir, parte, partes, antigos) => new Promise((ok, erro) => { const c = spawn(process.execPath, [__filename, '--medir', dir, parte, partes, antigos || '']), pd = []; let e = ''; c.stdout.on('data', d => pd.push(d)); c.stderr.on('data', d => e += d); c.on('close', cod => { try { if (cod) throw new Error(e); ok(JSON.parse(Buffer.concat(pd))); } catch (x) { erro(new Error('não consegui medir a versão em ' + dir + ': ' + (e || x.message).slice(0, 600))); } }); });
const junta = l => l.reduce((a, b) => { Object.keys(b).forEach(k => Object.assign(a[k] = a[k] || {}, b[k])); return a; }, {});
// mede em fatias, uma por processador, e guarda o resultado: responder um ponto não mede tudo de novo
async function medirTudo(dir, antigos) {
  const ler = f => fs.readFileSync(f, 'utf8'), f = ['index.html'].concat(scripts(ler(path.join(dir, 'index.html')))), PT = 8, fila = [...Array(PT).keys()], ps = [];
  const guarda = path.join(os.tmpdir(), 'guardiao-' + conta([ler(__filename), ler(path.join(__dirname, 'comum.js')), antigos ? ler(antigos) : ''].concat(f.map(x => ler(path.join(dir, x)))).join('|')) + '.json');
  try { return JSON.parse(ler(guarda)); } catch (e) { }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(PT, os.cpus().length)) }, async () => { while (fila.length) { const k = fila.shift(); ps[k] = await rodar(dir, k, PT, antigos); } }));
  const r = junta(ps); fs.writeFileSync(guarda + process.pid, JSON.stringify(r)); fs.renameSync(guarda + process.pid, guarda); return r;
}
const lista = (l, n) => l.slice(0, n).join('; ') + (l.length > n ? ` e mais ${l.length - n}` : '');
async function comparar(velho, mudou) {
  const tmp = path.join(path.dirname(velho), 'projetos.json'), A = await medirTudo(velho); fs.writeFileSync(tmp, JSON.stringify(A.proj));
  const B = await medirTudo(raiz, tmp), a = inventario(velho), b = inventario(raiz), pts = [];
  // tipo: 'auto' = o guardião confere sozinho e só o conserto resolve; 'resp' = precisa de resposta escrita
  const ponto = (tipo, id, nome, txt, det) => pts.push({ tipo, id, nome, txt, det: det || [], n: conta(txt + JSON.stringify(det || [])) }), nome = k => B.nomes[k.split('/')[0]] || A.nomes[k.split('/')[0]];
  const comuns = Object.keys(A.med).filter(k => B.med[k]), tot = Object.keys(B.nomes).filter(k => A.nomes[k]).length;
  Object.keys(NOMES).forEach(ar => { const ks = comuns.filter(k => JSON.stringify(A.med[k][ar] || []) !== JSON.stringify(B.med[k][ar] || [])); if (!ks.length) return; const mv = [...new Set(ks.map(nome))], ex = [];
    // mostra exemplos diferentes entre si, e não 40 vezes a mesma troca
    ks.forEach(k => { const x = A.med[k][ar] || [], y = B.med[k][ar] || []; dif(y, x).slice(0, 2).map(s => '- ' + s).concat(dif(x, y).slice(0, 2).map(s => '+ ' + s)).forEach(s => { if (ex.length < 6 && !ex.some(e => e.slice(-60) === s.slice(-60))) ex.push(s.slice(0, 160)); }); });
    const fora = [...new Set(comuns.map(nome))].filter(x => !mv.includes(x)); ponto('resp', ar, NOMES[ar], `mudou em ${mv.length} de ${tot} móveis: ${lista(mv, 6)}.${fora.length && fora.length <= 8 ? ' Não mudou em: ' + fora.join('; ') + '.' : ''}`, ex.concat('marca ' + conta(JSON.stringify(ks.map(k => [k, B.med[k][ar]]))))); });
  const sv = Object.keys(B.velho).filter(k => ['pecas', 'fita', 'ferragens', 'alertas'].some(q => JSON.stringify(B.velho[k][q]) !== JSON.stringify(A.antes[k][q])));
  if (sv.length) ponto('resp', 'salvos', 'Projetos já salvos', `ao abrir na versão nova, ${[...new Set(sv.map(nome))].length} móveis salvos mudam sozinhos: ${lista([...new Set(sv.map(nome))], 6)}. Regra: projeto salvo não muda sozinho; ele dá aviso com "Corrigir para mim".`, ['marca ' + conta(JSON.stringify(sv.map(k => B.velho[k])))]);
  // novidades que a pessoa vê
  const N = [], sai = [], cmp = (t, x, y) => { dif(x, y).forEach(s => N.push(`${t}: ${s}`)); dif(y, x).forEach(s => sai.push(`${t}: ${s}`)); };
  cmp('móvel', Object.values(A.nomes), Object.values(B.nomes)); cmp('opção', a.opcoes.map(o => o.t), b.opcoes.map(o => o.t)); b.opcoes.forEach(o => { const v = a.opcoes.find(x => x.id === o.id); if (v) cmp('escolha em ' + o.t, v.esc, o.esc); });
  cmp('documento', a.docs, b.docs); cmp('aba', a.abas, b.abas); cmp('botão', a.botoes, b.botoes); cmp('aviso com conserto', a.avisos, b.avisos); cmp('pergunta na Ajuda', a.ajuda, b.ajuda);
  const nv = N.filter(x => !/^pergunta/.test(x)), forte = nv.filter(x => /^(móvel|opção|escolha|documento)/.test(x)), noApp = mudou.filter(f => /^(lib\/|icons\/|fotos\/)|^[\w-]+\.(js|html|webmanifest)$/.test(f));
  if (noApp.length) {
    // conferências que o guardião faz sozinho
    const vs = [b.ver, (b.sw.match(/const V = 'csm-v1-([^']+)'/) || [])[1]], q = [...new Set([...b.html.matchAll(/\.js\?v=([\w-]+)/g)].map(x => x[1]))], curta = (b.ver || '').replace(/^\d{4}-\d\d-(\d\d\w*)$/, '$1');
    if (b.ver === a.ver) ponto('auto', 'versao', 'Versão do app', `o app mudou e continua como ${a.ver}. Sem versão nova, o celular da pessoa segue com o app antigo. Trocar no pdf.js, no sw.js e no index.html.`);
    else if (vs[0] !== vs[1] || q.length !== 1 || q[0] !== curta) ponto('auto', 'versao', 'Versão do app', `os 3 lugares não estão iguais: pdf.js ${vs[0]}, sw.js ${vs[1]}, index.html ${q.join(' e ')}.`);
    const semNet = b.sc.filter(f => !b.sw.includes(`'${f}'`)); if (semNet.length) ponto('auto', 'internet', 'Uso sem internet', `falta no sw.js: ${semNet.join(', ')}. Sem isso o app não abre sem internet.`);
    const tst = fs.readdirSync(__dirname).filter(f => /\.js$/.test(f)).map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n'), sem = dif(a.cods, b.cods).filter(f => f !== 'manual.js' && !tst.includes(`'${f}'`)); if (sem.length) ponto('resp', 'semteste', 'Arquivo novo sem teste', `nenhum teste usa ${sem.join(', ')}.`);
    // a Ajuda, o passeio e o manual não podem mandar tocar num botão que saiu
    const some = b.citados.filter(s => a.citados.includes(s) && a.tela.includes(s) && !b.tela.includes(s)); if (some.length) ponto('auto', 'citacao', 'Ajuda citando o que não existe mais', `a Ajuda, o passeio ou o manual ainda falam de: ${lista(some, 8)}. Isso saiu ou mudou de nome na tela.`);
    if (sai.length) ponto('resp', 'saiu', 'O que saiu do app', lista(sai, 12) + '. Conferir se era para sair.');
    if (nv.length) { const mx = mudou.filter(f => /^(ajuda|manual|tour)\.js$/.test(f)); ponto('resp', 'ajuda', 'Ajuda e manual do usuário', `novidade no app (${lista(nv, 6)}). ${mx.length ? 'Mudaram: ' + mx.join(', ') + '. Conferir se explicam cada novidade.' : 'A Ajuda e o manual NÃO mudaram.'}`, nv.concat(dif(a.ajuda, b.ajuda))); }
    const semP = dif(a.opcoes.map(o => o.id), b.opcoes.map(o => o.id)).filter(id => !new RegExp('\\b' + id + ': \\[').test(b.opPecas)); if (semP.length) ponto('resp', 'oppecas', 'Opção sem a lista de peças que ela muda', `${semP.join(', ')} não está em OP_PECAS (app.js).`);
    const ch = dif(a.chaves, b.chaves); if (ch.length) ponto('resp', 'copia', 'Cópia entre celular e computador', `o app guarda um dado novo no aparelho (${ch.join(', ')}). Decidir se ele vai na "Cópia de tudo" (copiaTudo no app.js).`);
    if (mudou.some(f => /^(calc|modelos|seguranca|prova)\.js$/.test(f)) && !mudou.includes('testes/REGRAS-BIBLIOTECA.md')) ponto('resp', 'regras', 'Regras da biblioteca (REG-BIB)', 'a conta dos móveis mudou e o documento de regras não.');
    if (mudou.includes('calc.js') && !mudou.includes('testes/teste-sabotagem.js') && !mudou.includes('testes/teste-prova-real.js')) ponto('resp', 'sabotagem', 'Erro de propósito para a conta nova', 'o calc.js mudou e nenhum erro de propósito novo entrou no teste de sabotagem nem no da prova real.');
    // opção nova entra desligada, então a medição não vê: aqui só perguntando
    if (forte.length) [['todos', 'Vale para todos os móveis?', 'em quais móveis a novidade entra, em quais não, e por quê.'], ['lojista', 'O lojista entende sozinho?', 'a novidade precisa de recado no pedido, no plano junto e no WhatsApp?'], ['montador', 'Quem monta entende?', 'o manual de montagem, as figuras e o roteiro mostram a novidade ligada?'], ['ligada', 'Desenho, prova real e custo com a novidade ligada', 'os testes montam o móvel com ela? (VARIANTES em comum.js)'], ['celular', 'Tela do celular e link do cliente', 'aberto no navegador, no tamanho celular e computador, e no link que o cliente recebe?']].forEach(([id, n, t]) => ponto('resp', id, n, `${lista(forte, 5)}: ${t}`, forte));
    // mexeu na tela sem novidade medida: mesmo assim alguém tem que olhar
    if (!forte.length && mudou.some(f => /^(app|tour|ajuda|manual)\.js$|^index\.html$/.test(f))) ponto('resp', 'celular', 'Tela do celular e do computador', 'a tela do app mudou: abrir no navegador, nos dois tamanhos, e no link do cliente.', [conta(mudou.filter(f => /^(app|tour|ajuda|manual)\.js$|^index\.html$/.test(f)).map(f => fs.existsSync(path.join(raiz, f)) ? fs.readFileSync(path.join(raiz, f), 'utf8') : '').join())]);
  }
  const mudaram = pts.map(p => p.id); return { pts, novas: N, sairam: sai, ver: b.ver, igual: Object.keys(NOMES).filter(k => !mudaram.includes(k)).map(k => NOMES[k]), nMov: tot, nComb: comuns.length, noApp };
}

async function principal() {
  const arg = process.argv.slice(2), git = (...a) => execFileSync('git', a, { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim(), existe = r => { try { return git('rev-parse', '--verify', '-q', r + '^{commit}'); } catch (e) { return ''; } };
  const ref = process.env.GUARDIAO_BASE || ['origin/main', 'main'].find(existe); if (!ref || !existe(ref)) throw new Error('não achei a versão que está no ar (origin/main). Rode: git fetch origin main');
  let base; try { base = git('merge-base', ref, 'HEAD'); } catch (e) { throw new Error('histórico incompleto. Rode: git fetch --unshallow origin main'); }
  const mudou = [...new Set(git('-c', 'core.quotepath=off', 'diff', '--name-only', '--no-renames', base).split('\n').concat(git('-c', 'core.quotepath=off', 'ls-files', '-o', '--exclude-standard').split('\n')))].filter(Boolean);
  if (!mudou.some(f => !/^(testes|ferramentas|\.github)\/|\.md$/.test(f))) return console.log('Guardião: o app está igual ao que está no ar, nenhum impacto para conferir');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'guardiao-')), velho = path.join(tmp, 'antes'); let C;
  try { fs.mkdirSync(velho); git('archive', '-o', path.join(tmp, 'antes.tar'), base); execFileSync('tar', ['xf', path.join(tmp, 'antes.tar'), '-C', velho]); C = await comparar(velho, mudou); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const ARQ = path.join(__dirname, 'impacto', C.ver + '.json'), J = Object.assign({ versao: C.ver, pedido: '', respostas: {} }, fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ, 'utf8')) : {}), grava = () => { fs.mkdirSync(path.dirname(ARQ), { recursive: true }); fs.writeFileSync(ARQ, JSON.stringify(J, null, 1) + '\n'); };
  const iP = arg.indexOf('--pedido'), iR = arg.indexOf('--responder');
  if (iP >= 0) { if (!(arg[iP + 1] || '').trim()) throw new Error('escreva o pedido entre aspas'); J.pedido = arg[iP + 1].trim(); grava(); }
  if (iR >= 0) { const ids = (arg[iR + 1] || '').split(','), t = (arg[iR + 2] || '').trim(); if (t.length < 15) throw new Error('a resposta precisa dizer o que foi feito, ou por que está certo assim');
    ids.forEach(id => { const p = C.pts.find(x => x.id === id); if (!p) throw new Error('não existe o ponto ' + id + '. Pontos: ' + C.pts.map(x => x.id).join(', ')); if (p.tipo === 'auto') throw new Error(`${id} não se responde, se conserta: ${p.txt}`); J.respostas[id] = { n: p.n, txt: t }; }); grava(); }
  C.pts.forEach(p => { const r = J.respostas[p.id]; p.r = p.tipo === 'resp' && r && r.n === p.n ? r.txt : null; p.venceu = !!(r && !p.r); });
  const falta = C.pts.filter(p => !p.r), ok = !falta.length && !!J.pedido;
  if (arg.includes('--klaus')) {
    console.log(`**Guardião de impacto, versão ${C.ver.slice(-3)}**\n\n**O pedido:** ${J.pedido || '(falta escrever com --pedido)'}\n`); const nv = C.novas.concat(C.sairam.map(x => 'saiu ' + x)); if (nv.length) console.log(`**O que há de novo na tela:** ${lista(nv, 15)}.\n`);
    console.log('| Onde mexeu | O que aconteceu | O que foi feito |\n|---|---|---|'); const cel = s => String(s).replace(/\|/g, '/').replace(/\n/g, ' '); C.pts.forEach(p => console.log(`| ${p.nome} | ${cel(p.txt)} | ${cel(p.r || '**EM ABERTO**')} |`));
    console.log(`\n**Conferido e ficou igual:** ${C.igual.join('; ') || 'nada'}.\n\nComparação de ${C.nMov} móveis, em ${C.nComb} combinações, com o app que está no ar.`); return;
  }
  console.log(`GUARDIÃO DE IMPACTO · app ${C.ver} comparado com o que está no ar (${base.slice(0, 7)})\nPedido: ${J.pedido || '✘ falta escrever: node testes/guardiao.js --pedido "..."'}`);
  C.pts.forEach(p => { console.log(`\n${p.r ? '✔' : '✘'} [${p.id}] ${p.nome}: ${p.txt}`); if (!p.r) p.det.filter(d => !/^marca |^[0-9a-f]{8}$/.test(d)).slice(0, 6).forEach(d => console.log('    ' + d)); console.log(p.r ? '    Resposta: ' + p.r : p.tipo === 'auto' ? '    CONSERTAR.' : p.venceu ? '    A resposta antiga venceu, porque isto mudou de novo depois dela.' : '    FALTA RESPONDER.'); });
  console.log(`\nIgual ao que está no ar: ${C.igual.join('; ') || 'nada'}`);
  console.log(`Guardião: ${C.nMov} móveis comparados em ${C.nComb} combinações, ${C.pts.length} pontos de impacto, ${falta.length} em aberto${J.pedido ? '' : ', e falta escrever o pedido'}`); process.exitCode = ok ? 0 : 1;
}
if (process.argv[2] === '--medir') { const s = JSON.stringify(medir(process.argv[3], +process.argv[4], +process.argv[5], process.argv[6])); process.stdout.write(s); }
else principal().catch(e => { console.log('Guardião: não terminou. ' + e.message); process.exitCode = 1; });
