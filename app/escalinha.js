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
// Escalinha (conversa) liberada para todos desde 18/12/2026; ESCALINHA_TODOS=0 volta a liberar só quem foi marcado no /admin (usuarios.escalinha) ou está em ESCALINHA_EMAILS
const liberadaPara = (u, E) => !!u && (String(E.ESCALINHA_TODOS || '1') !== '0' || u.escalinha === true || String(E.ESCALINHA_EMAILS || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean).includes(String(u.email || '').toLowerCase()));
const DIA_CURTO = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

module.exports = function escalinha({ app, q, erro, limpa, L, soDono, limite, CICLOS, SETORES, E = process.env }) {
  const express = require('express');
  // áudio inteiro gravado no aparelho (webm/ogg/mp4) → texto. Usado no quiz e na conversa.
  app.post('/api/escalinha/audio', express.raw({ type: ['audio/*', 'application/octet-stream'], limit: '30mb' }), ...L, limite(40), erro(async (req, res) => {
    const buf = Buffer.isBuffer(req.body) ? req.body : null;
    if (!buf || buf.length < 800) return res.status(400).json({ erro: 'O áudio ficou muito curto. Grave de novo.' });
    const url = urlDo(E, 'audio');
    if (!url) return res.status(503).json({ erro: 'A Escalinha não está ouvindo agora. Escreva o que queria dizer.' });
    const mime = String(req.get('content-type') || 'audio/webm').split(';')[0].slice(0, 40);
    try {
      const r = await chamaN8n(url, { audio: buf.toString('base64'), mime }, E, 240000);
      const texto = limpa(r?.texto, 8000);
      if (!texto) return res.status(422).json({ erro: 'Não deu para entender o áudio. Fale mais perto do microfone ou escreva.' });
      res.json({ texto });
    } catch (e) {
      console.error('[escalinha audio]', e.message);
      res.status(503).json({ erro: 'A Escalinha não conseguiu ouvir agora. Tente de novo ou escreva.' });
    }
  }));

  // dados da empresa para a conversa: unidades, horário, mínimo, quem trabalha, ausências e a escala desta semana e da próxima
  const Escala = require('./public/scheduler.js');
  const br = d => String(d).slice(0, 10).split('-').reverse().join('/');
  async function contexto(contaId, nomeEmpresa) {
    const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    const dow = (new Date(hoje + 'T12:00:00Z').getUTCDay() + 6) % 7;
    const { rows: eqs } = await q('select id, nome, abertos, minimo, abre, fecha, setor, folgas_separadas, feriados_config, criticas, turnos from equipes where usuario_id=$1 order by id limit 30', [contaId]);
    const linhas = [`Empresa: ${nomeEmpresa || ''}`, `Hoje: ${DIA_CURTO[dow]} ${br(hoje)}`, `Limite semanal hoje: ${Escala.limiteSemanal(hoje)}h`, `Unidades: ${eqs.length}`];
    for (const e of eqs) {
      const ab = Array.isArray(e.abertos) ? e.abertos : [], mi = Array.isArray(e.minimo) ? e.minimo : [];
      linhas.push(`\n### Unidade ${e.nome} (${Escala.SETORES[e.setor]?.nome || e.setor || 'negócio'})`);
      linhas.push(`Abre: ${DIA_CURTO.map((d, i) => ab[i] ? `${d} (mínimo ${mi[i] || 1})` : null).filter(Boolean).join(', ') || '?'}${e.abre ? `; horário ${e.abre}–${e.fecha}` : ''}; feriados: ${e.feriados_config?.padrao === 'abre' ? 'abre' : 'fecha'}; folgas ${e.folgas_separadas ? 'sempre separadas' : 'juntas quando dá'}.`);
      if (Array.isArray(e.turnos) && e.turnos.length) linhas.push('Turnos: ' + e.turnos.map(t => `${t.nome} ${t.inicio}–${t.fim} (${Escala.hm(Escala.horasTurno(t))}, mínimo ${Math.max(...(t.minimo || [1]))}/dia)`).join('; '));
      if (Array.isArray(e.criticas) && e.criticas.length) linhas.push('Não pode faltar: ' + e.criticas.map(c => `${c.nome} (mínimo ${Math.max(...(c.minimo || [1]))}/dia)`).join(', '));
      const { rows: fs } = await q('select id, nome, cargo, entrada, saida, folga_fixa, regime, dias_semana, sem_feriado, turno from funcionarios where equipe_id=$1 and ativo is not false order by nome limit 120', [e.id]);
      linhas.push(`Colaboradores (${fs.length}): ` + fs.map(f => `${f.nome}${f.cargo ? ` (${f.cargo})` : ''}${f.turno ? ` [turno ${(e.turnos || []).find(t => t.id === f.turno)?.nome || f.turno}]` : ''}${f.entrada ? ` ${String(f.entrada).slice(0, 5)}–${String(f.saida).slice(0, 5)}` : ''}${f.regime && f.regime !== '5x2' ? ` ${f.regime}` : f.dias_semana && f.dias_semana !== 5 ? ` ${f.dias_semana} dias/sem` : ''}${f.folga_fixa?.length ? ` folga fixa ${f.folga_fixa.map(d => DIA_CURTO[d]).join('/')}` : ''}${f.sem_feriado ? ' não trabalha feriado' : ''}`).join('; '));
      const ids = fs.map(f => f.id);
      if (ids.length) {
        const { rows: oc } = await q(`select f.nome, o.tipo, o.inicio::text as inicio, o.fim::text as fim, o.horas from ocorrencias o join funcionarios f on f.id=o.funcionario_id
          where o.funcionario_id = any($1::int[]) and o.fim >= $2::date - 31 and o.inicio <= $2::date + 60 and o.tipo <> 'banco_horas' order by o.inicio limit 60`, [ids, hoje]);
        if (oc.length) linhas.push('Ausências (último mês e próximos 60 dias): ' + oc.map(o => `${o.nome}: ${Escala.OCORRENCIAS[o.tipo]?.nome || o.tipo} ${br(o.inicio)}${String(o.fim).slice(0, 10) !== String(o.inicio).slice(0, 10) ? ' a ' + br(o.fim) : ''}`).join('; '));
      }
      const { rows: escs } = await q(`select inicio::text as inicio, semanas, funcionarios, dados from escalas where equipe_id=$1 and inicio + semanas * 7 > $2::date and inicio <= $2::date + 7 order by criado_em desc, id desc`, [e.id, hoje]);
      for (const k of [0, 1]) {
        const alvo = Escala.somaDias(hoje, k * 7 - dow);
        const esc = escs.find(x => x.inicio <= alvo && Escala.somaDias(x.inicio, x.semanas * 7) > alvo);
        if (!esc) continue;
        const s = Math.round((new Date(alvo) - new Date(esc.inicio)) / (7 * 864e5)), sem = esc.dados?.[s];
        if (!Array.isArray(sem)) continue;
        const cab = DIA_CURTO.map((d, i) => `${d} ${br(Escala.somaDias(alvo, i)).slice(0, 5)}`).join(' | ');
        linhas.push(`Escala da ${k ? 'próxima semana' : 'semana atual'} (${cab}; T=trabalha, F=folga, ${Object.entries(Escala.COD_NOME).map(([c, n]) => c + '=' + n).join(', ')}): ` + (esc.funcionarios || []).map((f, i) => `${f.nome}: ${(sem[i] || []).join('')}`).join('; '));
      }
    }
    return linhas.join('\n').slice(0, 14000);
  }
  // conversas guardadas (lista estilo Claude): só as da pessoa, na empresa aberta
  const tituloDe = msgs => { const p = msgs.find(m => m.de === 'eu')?.t || 'Nova conversa'; const t = p.replace(/\s+/g, ' ').trim(); return t.length > 60 ? t.slice(0, 57).replace(/\s\S*$/, '') + '…' : t; };
  const historicoTxt = msgs => msgs.slice(-16).map(m => `${m.de === 'eu' ? 'Pessoa' : 'Escalinha'}: ${String(m.t).slice(0, 1500)}`).join('\n').slice(-14000);
  // memória entre conversas: o que a pessoa perguntou nas outras conversas recentes
  async function memoria(uid, contaId, atualId) {
    const { rows } = await q(`select titulo, msgs, atualizado_em from escalinha_conversas where usuario_id=$1 and conta_id=$2 and id<>$3 order by atualizado_em desc limit 8`, [uid, contaId, atualId]);
    return rows.map(r => {
      const pedidos = (r.msgs || []).filter(m => m.de === 'eu').slice(-3).map(m => String(m.t).replace(/\s+/g, ' ').slice(0, 200));
      return `- ${br(new Date(r.atualizado_em).toISOString())}: ${r.titulo}${pedidos.length > 1 ? ` (também: ${pedidos.slice(1).join(' | ')})` : ''}`;
    }).join('\n').slice(0, 4000);
  }
  const libera = async (req, res) => {
    const { rows: [eu] } = await q('select email, escalinha from usuarios where id=$1', [req.u.id]);
    if (liberadaPara(eu, E)) return true;
    res.status(403).json({ erro: 'A Escalinha chega em breve para a sua conta.', bloqueada: true }); return false;
  };
  const idConv = v => String(v || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
  app.get('/api/escalinha/conversas', ...L, erro(async (req, res) => {
    if (!await libera(req, res)) return;
    const { rows } = await q(`select id, titulo, atualizado_em from escalinha_conversas where usuario_id=$1 and conta_id=$2 order by atualizado_em desc limit 60`, [req.u.id, req.conta.id]);
    res.json({ conversas: rows });
  }));
  app.get('/api/escalinha/conversas/:id', ...L, erro(async (req, res) => {
    if (!await libera(req, res)) return;
    const { rows: [c] } = await q('select id, titulo, msgs from escalinha_conversas where usuario_id=$1 and conta_id=$2 and id=$3', [req.u.id, req.conta.id, idConv(req.params.id)]);
    if (!c) return res.status(404).json({ erro: 'Conversa não encontrada.' });
    res.json(c);
  }));
  app.delete('/api/escalinha/conversas/:id', ...L, erro(async (req, res) => {
    if (!await libera(req, res)) return;
    await q('delete from escalinha_conversas where usuario_id=$1 and conta_id=$2 and id=$3', [req.u.id, req.conta.id, idConv(req.params.id)]);
    res.json({ ok: true });
  }));
  app.post('/api/escalinha/mensagem', ...L, limite(60), erro(async (req, res) => {
    const { rows: [eu] } = await q('select email, escalinha from usuarios where id=$1', [req.u.id]);
    if (!liberadaPara(eu, E)) return res.status(403).json({ erro: 'A Escalinha chega em breve para a sua conta.', bloqueada: true });
    const mensagem = limpa(req.body?.mensagem, 20000);
    if (!mensagem) return res.status(400).json({ erro: 'Escreva ou grave a sua pergunta.' });
    const url = urlDo(E, 'chat');
    if (!url) return res.status(503).json({ erro: 'A Escalinha não está disponível agora.' });
    const conversa = String(req.body?.conversa_id || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40) || 'geral';
    // a conversa vem do banco: a Escalinha lembra o que já foi dito nela, mesmo depois de reiniciar
    const { rows: [atualConv] } = await q('select msgs from escalinha_conversas where usuario_id=$1 and id=$2', [req.u.id, conversa]);
    const antes = Array.isArray(atualConv?.msgs) ? atualConv.msgs : [];
    try {
      const r = await chamaN8n(url, { conversa_id: `${req.u.id}-${req.conta.id}-${conversa}`, mensagem, contexto: await contexto(req.conta.id, req.conta.empresa),
        historico: historicoTxt(antes), memoria: await memoria(req.u.id, req.conta.id, conversa),
        conhecimento: require('./suporte/escalinha-conhecimento.js').conhecimento()
          + (/\bSuaEscalaiOS\b/.test(req.get('user-agent') || '') ? '\n- Quem pergunta está no aplicativo do iPhone: a compra e a renovação são só pela App Store, em Menu → Minha Escala 5x2 → Meu plano. Não cite preço, Pix, cartão, cupom, indicação nem compra pelo site.' : '') }, E, 60000);
      const resposta = String(r?.resposta || '').slice(0, 8000).trim();
      if (!resposta) throw new Error('vazio');
      const msgs = [...antes, { de: 'eu', t: mensagem.slice(0, 6000) }, { de: 'ela', t: resposta }].slice(-80);
      const titulo = tituloDe(msgs);
      await q(`insert into escalinha_conversas (usuario_id, id, conta_id, titulo, msgs) values ($1,$2,$3,$4,$5::jsonb)
        on conflict (usuario_id, id) do update set msgs=excluded.msgs, titulo=excluded.titulo, atualizado_em=now()`, [req.u.id, conversa, req.conta.id, titulo, JSON.stringify(msgs)]);
      res.json({ resposta, titulo });
    } catch (e) {
      console.error('[escalinha chat]', e.message);
      res.status(503).json({ erro: 'A Escalinha não conseguiu responder agora. Tente de novo em instantes.' });
    }
  }));

  app.post('/api/onboarding/fala', L, soDono, limite(30), erro(async (req, res) => {
    const texto = limpa(req.body?.texto, 20000);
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
