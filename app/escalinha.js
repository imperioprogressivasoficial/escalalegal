// Escalinha monta a escala por áudio (ou texto): no onboarding a pessoa conta como a equipe trabalha HOJE
// (6x1, folga fixa, quem trabalha no domingo...). O navegador transcreve o áudio (Web Speech API, no aparelho)
// e o servidor manda só o texto para a IA no n8n, que devolve os dados do quiz em JSON. O app preenche as
// perguntas com isso e a pessoa confere antes de gerar. A escala nova (5x2, nova lei) quem monta é o motor.
//
//   POST /api/onboarding/fala {texto, setor, unidade, funcoes} -> {abertos, feriados, folgas_separadas, funcoes:[{nome, entrada, saida, intervalo, pessoas:[{nome, nao_trabalha, regime}]}], resumo, duvidas}
//
// Webhook: ESCALINHA_N8N_URL, ou o mesmo n8n do suporte (SUPORTE_N8N_URL) no caminho fixo abaixo, com o mesmo token.
const CAMINHO = '/webhook/escalinha-escala-5x2-7c1e94b2d0';
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

function urlDe(E) {
  if (E.ESCALINHA_N8N_URL) return E.ESCALINHA_N8N_URL;
  try { return E.SUPORTE_N8N_URL ? new URL(E.SUPORTE_N8N_URL).origin + CAMINHO : null; } catch { return null; }
}

// o que volta da IA vira dados que o quiz entende; qualquer coisa fora do formato cai fora
function normaliza(r, CICLOS = {}) {
  r = r && typeof r === 'object' ? r : {};
  const txt = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const dias = l => [...new Set((Array.isArray(l) ? l : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d < 7))].sort((a, b) => a - b);
  const abertos = Array.isArray(r.abertos) && r.abertos.length === 7 && r.abertos.some(Boolean) ? r.abertos.map(x => (x ? 1 : 0)) : null;
  const vistos = new Set();
  const funcoes = (Array.isArray(r.funcoes) ? r.funcoes : []).slice(0, 20).map(f => {
    const pessoas = (Array.isArray(f?.pessoas) ? f.pessoas : []).slice(0, 200).map(p => ({
      nome: txt(p?.nome, 80), nao_trabalha: dias(p?.nao_trabalha).slice(0, 2),
      regime: CICLOS[p?.regime] || p?.regime === 'fds' ? p.regime : '' }));
    const n = Math.max(pessoas.length, Math.min(200, Math.round(+f?.quantidade) || 0));
    while (pessoas.length < n) pessoas.push({ nome: '', nao_trabalha: [], regime: '' });
    return { nome: txt(f?.nome, 40), entrada: HORA.test(f?.entrada) ? f.entrada : null, saida: HORA.test(f?.saida) ? f.saida : null,
      intervalo: f?.intervalo == null || f.intervalo === '' ? null : Math.max(0, Math.min(240, Math.round(+f.intervalo) || 0)), pessoas };
  }).filter(f => f.nome && f.pessoas.length && !vistos.has(f.nome.toLowerCase()) && vistos.add(f.nome.toLowerCase()));
  return {
    abertos, feriados: ['abre', 'fecha'].includes(r.feriados) ? r.feriados : null,
    folgas_separadas: typeof r.folgas_separadas === 'boolean' ? r.folgas_separadas : null,
    abre: HORA.test(r.abre) ? r.abre : null, fecha: HORA.test(r.fecha) ? r.fecha : null,
    funcoes, resumo: txt(r.resumo, 600), duvidas: (Array.isArray(r.duvidas) ? r.duvidas : []).map(d => txt(d, 200)).filter(Boolean).slice(0, 5),
  };
}

// o n8n da Escalinha: o mesmo host do suporte, um caminho por tarefa (fala do quiz, áudio inteiro, conversa)
const CAMINHOS = { audio: '/webhook/escalinha-audio-5x2-3b8d61f0a4', chat: '/webhook/escalinha-chat-5x2-9e2c47d1b6' };
function urlDo(E, tipo) {
  try { return E.SUPORTE_N8N_URL ? new URL(E.SUPORTE_N8N_URL).origin + CAMINHOS[tipo] : null; } catch { return null; }
}
async function chamaN8n(url, corpo, E, ms) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const resp = await fetch(url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-suporte-token': E.SUPORTE_N8N_TOKEN || '' }, body: JSON.stringify(corpo) });
    if (!resp.ok) throw new Error('n8n ' + resp.status);
    return await resp.json();
  } finally { clearTimeout(t); }
}
// quem tem a Escalinha (conversa) liberada: marcado no /admin (usuarios.escalinha) ou na lista ESCALINHA_EMAILS
const liberadaPara = (u, E) => !!u && (u.escalinha === true || String(E.ESCALINHA_EMAILS || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean).includes(String(u.email || '').toLowerCase()));
const DIA_CURTO = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

module.exports = function escalinha({ app, q, erro, limpa, L, soDono, limite, CICLOS, SETORES, E = process.env }) {
  const express = require('express');
  // áudio inteiro gravado no aparelho (webm/ogg/mp4) → texto. Usado no quiz e na conversa.
  app.post('/api/escalinha/audio', express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '12mb' }), ...L, limite(40), erro(async (req, res) => {
    const buf = Buffer.isBuffer(req.body) ? req.body : null;
    if (!buf || buf.length < 800) return res.status(400).json({ erro: 'O áudio ficou muito curto. Grave de novo.' });
    const url = urlDo(E, 'audio');
    if (!url) return res.status(503).json({ erro: 'A Escalinha não está ouvindo agora. Escreva o que queria dizer.' });
    const mime = String(req.get('content-type') || 'audio/webm').split(';')[0].slice(0, 40);
    try {
      const r = await chamaN8n(url, { audio: buf.toString('base64'), mime }, E, 90000);
      const texto = limpa(r?.texto, 8000);
      if (!texto) return res.status(422).json({ erro: 'Não deu para entender o áudio. Fale mais perto do microfone ou escreva.' });
      res.json({ texto });
    } catch (e) {
      console.error('[escalinha audio]', e.message);
      res.status(503).json({ erro: 'A Escalinha não conseguiu ouvir agora. Tente de novo ou escreva.' });
    }
  }));

  // dados da empresa para a conversa: unidades, horário, quem trabalha e a escala desta semana
  async function contexto(contaId, nomeEmpresa) {
    const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    const { rows: eqs } = await q('select id, nome, abertos, abre, fecha, setor, folgas_separadas, feriados_config from equipes where usuario_id=$1 order by id limit 30', [contaId]);
    const linhas = [`Empresa: ${nomeEmpresa || ''}`, `Hoje: ${hoje.split('-').reverse().join('/')}`];
    for (const e of eqs) {
      const ab = Array.isArray(e.abertos) ? e.abertos : [];
      linhas.push(`\nUnidade ${e.nome}: abre ${DIA_CURTO.filter((_, i) => ab[i]).join(', ') || '?'}${e.abre ? `, ${e.abre}–${e.fecha}` : ''}; feriados: ${e.feriados_config?.padrao === 'abre' ? 'abre' : 'fecha'}; folgas ${e.folgas_separadas ? 'separadas' : 'juntas quando dá'}.`);
      const { rows: fs } = await q('select id, nome, cargo, entrada, saida, folga_fixa, regime from funcionarios where equipe_id=$1 and ativo is not false order by nome limit 120', [e.id]);
      linhas.push(`Colaboradores (${fs.length}): ` + fs.map(f => `${f.nome}${f.cargo ? ` (${f.cargo})` : ''}${f.entrada ? ` ${f.entrada}–${f.saida}` : ''}${f.regime && f.regime !== '5x2' ? ` ${f.regime}` : ''}${f.folga_fixa?.length ? ` folga fixa ${f.folga_fixa.map(d => DIA_CURTO[d]).join('/')}` : ''}`).join('; '));
      const { rows: [esc] } = await q(`select inicio, funcionarios, dados from escalas where equipe_id=$1 and inicio <= $2::date and inicio + semanas * 7 > $2::date order by criado_em desc limit 1`, [e.id, hoje]);
      if (esc) {
        const ini = new Date(esc.inicio), s = Math.floor((new Date(hoje) - ini) / (7 * 864e5)), sem = esc.dados?.[s];
        if (Array.isArray(sem)) linhas.push('Escala desta semana (Seg..Dom, T=trabalha, F=folga): ' + (esc.funcionarios || []).map((f, i) => `${f.nome}: ${(sem[i] || []).join('')}`).join('; '));
      }
    }
    return linhas.join('\n').slice(0, 6000);
  }
  app.post('/api/escalinha/mensagem', ...L, limite(60), erro(async (req, res) => {
    const { rows: [eu] } = await q('select email, escalinha from usuarios where id=$1', [req.u.id]);
    if (!liberadaPara(eu, E)) return res.status(403).json({ erro: 'A Escalinha chega em breve para a sua conta.', bloqueada: true });
    const mensagem = limpa(req.body?.mensagem, 6000);
    if (!mensagem) return res.status(400).json({ erro: 'Escreva ou grave a sua pergunta.' });
    const url = urlDo(E, 'chat');
    if (!url) return res.status(503).json({ erro: 'A Escalinha não está disponível agora.' });
    const conversa = String(req.body?.conversa_id || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'geral';
    try {
      const r = await chamaN8n(url, { conversa_id: `${req.u.id}-${req.conta.id}-${conversa}`, mensagem, contexto: await contexto(req.conta.id, req.conta.empresa) }, E, 60000);
      const resposta = String(r?.resposta || '').slice(0, 8000).trim();
      if (!resposta) throw new Error('vazio');
      res.json({ resposta });
    } catch (e) {
      console.error('[escalinha chat]', e.message);
      res.status(503).json({ erro: 'A Escalinha não conseguiu responder agora. Tente de novo em instantes.' });
    }
  }));

  app.post('/api/onboarding/fala', L, soDono, limite(30), erro(async (req, res) => {
    const texto = limpa(req.body?.texto, 6000);
    if (!texto || texto.length < 15) return res.status(400).json({ erro: 'Conte um pouco mais: que dias abre, quantas pessoas em cada função e as folgas de hoje.' });
    const url = urlDe(E);
    if (!url) return res.status(503).json({ erro: 'A Escalinha não está disponível agora. Responda pelas perguntas, leva 2 minutos.' });
    const setor = SETORES[req.body?.setor] ? req.body.setor : 'outro';
    const corpo = { texto, setor, negocio: SETORES[setor].nome, unidade: limpa(req.body?.unidade, 80),
      funcoes_sugeridas: (Array.isArray(req.body?.funcoes) ? req.body.funcoes : []).map(f => limpa(f, 40)).filter(Boolean).slice(0, 30),
      regimes: Object.keys(CICLOS), dias: ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'] };
    let r;
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
      const resp = await fetch(url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-suporte-token': E.SUPORTE_N8N_TOKEN || '' }, body: JSON.stringify(corpo) });
      clearTimeout(t);
      if (!resp.ok) throw new Error('n8n ' + resp.status);
      r = await resp.json();
      if (typeof r?.dados === 'string') r = JSON.parse(r.dados);
      else if (r?.dados) r = r.dados;
      else if (r?.output) r = typeof r.output === 'string' ? JSON.parse(r.output) : r.output;
    } catch (e) {
      console.error('[escalinha]', e.message);
      return res.status(503).json({ erro: 'A Escalinha não conseguiu entender agora. Tente de novo ou responda pelas perguntas.' });
    }
    const d = normaliza(r, CICLOS);
    if (!d.funcoes.length && !d.abertos) return res.status(422).json({ erro: 'A Escalinha não achou a equipe no que você contou. Diga quantas pessoas em cada função, ex.: "3 caixas e 2 repositores".', resumo: d.resumo });
    res.json(d);
  }));
};
module.exports.normaliza = normaliza;
module.exports.urlDe = urlDe;
module.exports.liberadaPara = liberadaPara;
module.exports.urlDo = urlDo;
