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

module.exports = function escalinha({ app, erro, limpa, L, soDono, limite, CICLOS, SETORES, E = process.env }) {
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
