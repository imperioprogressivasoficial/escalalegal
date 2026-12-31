// Empresa de demonstração para as telas da loja: fala só com o servidor local do teste (nunca com o de produção).
// Uso: DATABASE_URL=... WEBHOOK_TOKEN=... node ios/telas/demo.js  → escreve "sid=..." para o app abrir já com a sessão.
const { Pool } = require('../../app/node_modules/pg');
const base = 'http://localhost:3000';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
async function chama(url, body, cookie) {
  const r = await fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${url}: ${r.status} ${await r.text()}`);
  return (r.headers.get('set-cookie') || '').split(';')[0];
}
(async () => {
  const email = `demo.${Date.now()}@exemplo.com`;
  await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { email });
  const { rows } = await pool.query('select texto from emails where para=$1', [email]);
  const token = /acesso=([\w-]+)/.exec(rows[0].texto)[1];
  const sid = await chama('/api/senha/definir', { token, senha: 'demonstracao', nome: 'Marina', empresa: 'Empório Bom Dia' });
  const br = new Date(Date.now() - 3 * 3600e3), seg = new Date(br - ((br.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
  const p = (cargo, entrada, saida, ...n) => n.map(nome => ({ nome, cargo, entrada, saida, intervalo_min: 60 }));
  await chama('/api/onboarding', { unidade: { nome: 'Loja Centro', setor: 'varejo' }, inicio: seg, semanas: 4,
    pessoas: [...p('Atendente', '08:00', '16:48', 'Ana Lima', 'Bruna Reis', 'Caio Souza', 'Davi Melo'), ...p('Caixa', '10:00', '18:48', 'Elisa Prado', 'Fábio Nunes', 'Gisele Dias')] }, sid);
  await pool.query("update empresa_config set cadastro_ok=true where conta_id=(select id from usuarios where email=$1)", [email]).catch(() => {});
  for (const chave of ['novaInterface4', 'push_pop', 'indica_pop', 'cont_ind']) await chama('/api/eu/visto', { chave }, sid);
  await pool.query("update usuarios set plano='mensal', plano_status='ativa', acesso_ate=now() + interval '20 days' where email=$1", [email]); // para a tela de renovar aparecer
  await pool.end();
  console.log(sid);
})().catch(e => { console.error(e); process.exit(1); });
