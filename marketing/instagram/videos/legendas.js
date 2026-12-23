// Gera legendas-videos.md: gancho + o que o vídeo diz + CTA + hashtags, na ordem de postagem.
// Uso: node legendas.js
const fs = require('fs'), path = require('path');
const R = require('./roteiros.js');
const HASH = '#escala5x2 #fimda6x1 #escala6x1 #pequenasempresas #comercio #departamentopessoal #empreendedor';
const CTA = 'Monte a sua escala 5x2 em suaescala5x2.com, link na bio.';
const limpa = s => String(s || '').replace(/[*\[\]]/g, '').replace(/\n/g, ' ').trim();
const ponto = s => /[.!?:]$/.test(s) ? s : s + '.';
const GRUPOS = [[1, 'Lei e urgência'], [11, 'Nichos'], [21, 'Dúvidas frequentes'], [31, 'App e oferta'], [39, 'Contador e gestão'], [47, 'Datas'], [54, 'Antes x depois']];

let md = '# Legendas dos 60 Reels (@suaescala5x2)\n\nUm vídeo por dia, na ordem. O primeiro quadro de cada vídeo já é a capa.\nOs vídeos não têm narração: escolha um áudio em alta no próprio Instagram na hora de postar.\n';
R.forEach((r, i) => {
  const g = GRUPOS.find(([n]) => n === i + 1); if (g) md += `\n## ${g[1]}\n`;
  const corpo = [];
  for (const c of r.cenas.slice(1, -1)) {
    if (c.tipo === 'frase') corpo.push(ponto(limpa(c.t)) + (c.s ? ' ' + ponto(limpa(c.s)) : ''));
    else if (c.tipo === 'quiz') corpo.push(`${limpa(c.p)} ${limpa(c.r)}. ${ponto(limpa(c.e))}`);
    else if (c.tipo === 'num' && c.s && !/h$/.test(c.para)) corpo.push(ponto(limpa(c.s)));
    else if (c.tipo === 'num') corpo.push(`${c.de ? limpa(c.de) + ' → ' : ''}${limpa(c.para)}${c.t ? ' (' + limpa(c.t).toLowerCase() + ')' : ''}.${c.s ? ' ' + ponto(limpa(c.s)) : ''}`);
    else if ((c.tipo === 'lista' || c.tipo === 'passos') && c.itens) corpo.push((c.t ? limpa(c.t) + ' ' : '') + c.itens.map(x => limpa(Array.isArray(x) ? x[0] : x)).join('; ') + '.');
    else if (c.tipo === 'linha') corpo.push(c.itens.map(([d, s]) => `${d}: ${limpa(s)}`).join('. ') + '.');
    else if (c.tipo === 'vs') corpo.push(`${c.a}: ${c.ai.join(', ').toLowerCase()}. ${c.b}: ${c.bi.join(', ').toLowerCase()}.`);
    else if (c.tipo === 'chat') corpo.push(c.msgs.map(([, s]) => limpa(s)).filter(s => s !== '???').join(' '));
    else if ((c.tipo === 'semana' || c.tipo === 'tabela' || c.tipo === 'rodizio' || c.tipo === 'cal') && c.s) corpo.push((c.t ? ponto(limpa(c.t)) + ' ' : '') + ponto(limpa(c.s)));
    else if (c.tipo === 'preco') corpo.push('R$ 19,90 por 1 mês, sem assinatura. ' + ponto(limpa(c.s || 'Só paga de novo se quiser renovar')));
  }
  const texto = [...new Set(corpo)].slice(0, 4).join('\n');
  md += `\n### ${r.arq}.mp4\n\n${limpa(r.gancho || r.cenas[0].t)}\n\n${texto}\n\n${CTA}\n\n${HASH}\n`;
});
fs.writeFileSync(path.join(__dirname, 'legendas-videos.md'), md);
console.log('legendas-videos.md', R.length, 'vídeos');
