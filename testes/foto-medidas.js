// FOTO DAS MEDIDAS (Klaus 22/12): guarda a lista de corte de todos os móveis da biblioteca, em 10 combinações de opções cada.
// Quando alguém muda uma conta, este teste mostra TODAS as peças que mudaram, inclusive nos móveis que não eram para mudar.
// Roda: node testes/foto-medidas.js            compara com a foto guardada; qualquer diferença reprova
//       node testes/foto-medidas.js --aceitar  guarda a foto nova, só depois de ler a lista e ver que cada mudança era para acontecer
const fs = require('fs'), path = require('path'), { carregar, montar, VARIANTES } = require('./comum.js');
const ARQ = path.join(__dirname, 'foto-medidas.json'), A = carregar(), nova = {};
A.MODELOS.lista.forEach(m => Object.keys(VARIANTES).forEach(v => { let R; try { R = montar(A, m.id, v); } catch (e) { nova[m.id + ' / ' + v] = ['ERRO ' + e.message]; return; }
  // uma linha por peça: nome, medida final, espessura, quantidade, fita. Com alerta, guarda só o alerta (o app não deixa cortar)
  nova[m.id + ' / ' + v] = R.alertas.length ? ['alerta: ' + [...new Set(R.alertas.map(a => a.id))].sort().join(', ')] : R.pecas.map(x => `${x.nome}: ${x.L} × ${x.C} × ${x.esp} mm (${x.qtd}) fita ${x.mais}+${x.menos}`).sort(); }));
const json = JSON.stringify(nova, null, 0).replace(/\],"/g, '],\n"') + '\n';
if (process.argv.includes('--aceitar')) { fs.writeFileSync(ARQ, json); console.log('Foto guardada: ' + Object.keys(nova).length + ' móveis e combinações.'); }
else {
  const velha = fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ, 'utf8')) : {}, por = {}; let n = 0, mov = 0;
  [...new Set(Object.keys(velha).concat(Object.keys(nova)))].forEach(k => { const a = velha[k] || [], b = nova[k] || [], sai = a.filter(x => !b.includes(x)), ent = b.filter(x => !a.includes(x)); if (!sai.length && !ent.length) return;
    mov++; n += Math.max(sai.length, ent.length); console.log('\n' + k); sai.forEach(x => console.log('  - ' + x)); ent.forEach(x => console.log('  + ' + x)); ent.concat(sai).forEach(x => { const q = x.split(':')[0]; por[q] = (por[q] || 0) + 1; }); });
  console.log(mov ? `\nFoto das medidas: ${n} peças mudaram em ${mov} de ${Object.keys(nova).length} móveis e combinações.\nPeças que mudaram: ${Object.keys(por).join('; ')}\nLeia a lista. Se TODAS as mudanças eram para acontecer, rode com --aceitar.` : `Foto das medidas: nenhuma peça mudou em ${Object.keys(nova).length} móveis e combinações.`);
  process.exitCode = mov ? 1 : 0;
}
