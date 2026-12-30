// ROTINA DE SEGURANÇA (Klaus 22/12): roda tudo o que precisa passar antes de publicar, e dá o laudo.
// Roda: node testes/rotina.js [variações por modelo, padrão 150]     Só publica com "LIBERADO PARA PUBLICAR".
const { spawn } = require('child_process'), os = require('os'), path = require('path'), { carregar } = require('./comum.js');
const N = process.argv[2] || '150', ids = ['zero'].concat(carregar().MODELOS.lista.map(m => m.id)), arq = f => path.join(__dirname, f);
const rodar = (args, env) => new Promise(ok => { let s = ''; const c = spawn(process.execPath, args, { env: Object.assign({}, process.env, env) }); c.stdout.on('data', d => s += d); c.stderr.on('data', d => s += d); c.on('close', cod => ok({ cod, s })); });
(async () => {
  const t0 = Date.now(), fila = ids.slice(), falhas = [], tot = { verif: 0, test: 0 };
  const [sab, foto, pdf, med, fic, fts, cods, cus, prv, abr, cmp, gua] = await Promise.all(['teste-sabotagem.js', 'foto-medidas.js', 'teste-documentos.js', 'teste-medidas-reais.js', 'teste-ficha-loja.js', 'teste-fotos.js', 'teste-codigos.js', 'teste-custo.js', 'teste-prova-real.js', 'teste-abertura.js', 'teste-comparar.js', 'guardiao.js'].map(f => rodar([arq(f)])));
  await Promise.all(Array.from({ length: Math.max(1, Math.min(8, os.cpus().length)) }, async () => { while (fila.length) { const id = fila.shift(), r = await rodar([arq('teste-biblioteca.js'), N], { SO: id });
    const m = r.s.match(/variações testadas: (\d+).*verificações: (\d+)/); if (m) { tot.test += +m[1]; tot.verif += +m[2]; } if (r.cod || !m) falhas.push(id + '\n' + r.s.split('\n').filter(l => !/^OK/.test(l)).slice(0, 12).join('\n')); } }));
  if (falhas.length) console.log(falhas.join('\n\n') + '\n');
  if (sab.cod) console.log(sab.s.split('\n').filter(l => !/^PEGOU/.test(l)).join('\n')); if (foto.cod) console.log(foto.s); if (pdf.cod) console.log(pdf.s); if (med.cod) console.log(med.s); if (fic.cod) console.log(fic.s); if (fts.cod) console.log(fts.s); if (cods.cod) console.log(cods.s); if (cus.cod) console.log(cus.s); if (prv.cod) console.log(prv.s); if (abr.cod) console.log(abr.s); if (cmp.cod) console.log(cmp.s); if (gua.cod) console.log(gua.s);
  const linha = (ok, t) => console.log((ok ? '✔ ' : '✘ ') + t), ult = r => r.s.trim().split('\n').filter(l => /^(Sabotagem|Foto|Documentos|Medidas reais|Ficha da loja|Fotos|Códigos|Custo|Prova real|Portas abrindo|Comparar lojas|Guardião)/.test(l)).pop() || 'não terminou';
  console.log('LAUDO DA ROTINA DE SEGURANÇA'); linha(!falhas.length, `Móveis: ${ids.length - 1} modelos e o Montar do zero, ${tot.test} variações, ${tot.verif} medidas conferidas, ${falhas.length} com falha`);
  linha(!sab.cod, ult(sab)); linha(!foto.cod, ult(foto)); linha(!pdf.cod, ult(pdf)); linha(!med.cod, ult(med)); linha(!fic.cod, ult(fic)); linha(!fts.cod, ult(fts)); linha(!cods.cod, ult(cods)); linha(!cus.cod, ult(cus)); linha(!prv.cod, ult(prv)); linha(!abr.cod, ult(abr)); linha(!cmp.cod, ult(cmp)); linha(!gua.cod, ult(gua)); const ok = !falhas.length && !sab.cod && !foto.cod && !pdf.cod && !med.cod && !fic.cod && !fts.cod && !cods.cod && !cus.cod && !prv.cod && !abr.cod && !cmp.cod && !gua.cod;
  console.log((ok ? 'LIBERADO PARA PUBLICAR' : 'NÃO PUBLICAR') + ` (${Math.round((Date.now() - t0) / 1000)} s)`); process.exitCode = ok ? 0 : 1;
})();
