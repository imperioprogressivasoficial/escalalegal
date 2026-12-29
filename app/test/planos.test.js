// Planos mensal e anual: vencimento (acesso_ate), renovação, cancelamento, atraso, reembolso, produto antigo e conta vencida.
const test = require('node:test');
const assert = require('node:assert');
const Planos = require('../planos.js');
const { interpretaPagamento: p } = require('../pagamento.js');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';

test('preços, links e contas de vencimento', () => {
  const c = Planos.config({});
  assert.equal(c.mensal, 19.9); assert.equal(c.anual, 97.9); assert.equal(c.por_mes_anual, 8.16);
  assert.equal(c.economia, 140.9); assert.equal(c.economia_pct, 59);
  assert.match(c.checkout.mensal, /TNDknXA$/); assert.match(c.checkout.anual, /HXpU6jp$/);
  assert.equal(Planos.config({ CHECKOUT_URL: 'https://x.com/a' }).checkout.anual, 'https://x.com/a'); // CHECKOUT_URL antigo vale para o anual
  assert.equal(Planos.config({ PRECO_MENSAL: '24,90', CHECKOUT_URL_ANUAL: 'https://x.com/b', CHECKOUT_URL: 'https://x.com/a' }).mensal, 24.9);
  const agora = new Date('2026-11-27T12:00:00Z');
  assert.equal(Planos.novoVencimento('mensal', null, agora).toISOString().slice(0, 10), '2026-12-30'); // +1 mês +3 dias
  assert.equal(Planos.novoVencimento('anual', null, agora).toISOString().slice(0, 10), '2027-11-30'); // +1 ano +3 dias
  assert.equal(Planos.novoVencimento('vitalicio', null, agora), null);
  // renovação antes do fim soma a partir do vencimento atual; vencido soma a partir de hoje
  assert.equal(Planos.novoVencimento('mensal', '2026-12-20T00:00:00Z', agora).toISOString().slice(0, 10), '2027-01-20');
  assert.equal(Planos.novoVencimento('mensal', '2026-01-01T00:00:00Z', agora).toISOString().slice(0, 10), '2026-12-30');
  assert.equal(Planos.somaMeses('2027-01-31T00:00:00Z', 1).toISOString().slice(0, 10), '2027-02-28');
});

test('webhook: lê plano e evento de assinatura da Kiwify', () => {
  const base = { order_id: 'o1', Customer: { email: 'a@x.com' }, order_status: 'paid' };
  const sub = (nome, freq, extra = {}) => ({ id: 'sub-1', status: 'active', next_payment: '2027-11-27', plan: { name: nome, frequency: freq }, ...extra });
  const anual = p({ ...base, webhook_event_type: 'order_approved', Subscription: sub('Anual', 'yearly') });
  assert.deepEqual([anual.acao, anual.plano, anual.assinatura_id], ['liberar', 'anual', 'sub-1']);
  assert.equal(p({ ...base, webhook_event_type: 'order_approved', Subscription: sub('Plano Mensal', 'monthly') }).plano, 'mensal');
  assert.equal(p({ ...base, webhook_event_type: 'order_approved', Subscription: sub('Plano Anual', null) }).plano, 'anual'); // pelo nome
  assert.equal(p({ ...base, webhook_event_type: 'order_approved', Subscription: sub('x', null), Commissions: { product_base_price: 9790 } }).plano, 'anual'); // pelo valor
  assert.equal(p({ ...base, webhook_event_type: 'order_approved', Subscription: sub('x', null), Commissions: { product_base_price: 1990 } }).plano, 'mensal');
  assert.equal(p({ ...base, webhook_event_type: 'subscription_renewed', Subscription: sub('Mensal', 'monthly') }).acao, 'liberar');
  const canc = p({ ...base, webhook_event_type: 'subscription_canceled', Subscription: sub('Mensal', 'monthly') });
  assert.deepEqual([canc.acao, canc.assinatura], ['ignorar', 'cancelada']); // mesmo com order_status "paid"
  const late = p({ ...base, webhook_event_type: 'subscription_late', Subscription: sub('Mensal', 'monthly') });
  assert.deepEqual([late.acao, late.assinatura], ['ignorar', 'atrasada']);
  assert.equal(p({ ...base, webhook_event_type: 'order_refunded', order_status: 'refunded', Subscription: sub('Mensal', 'monthly') }).acao, 'bloquear');
  // produto antigo (R$ 97 único) e corpo sem dados de assinatura = sem vencimento
  assert.equal(p({ ...base, webhook_event_type: 'order_approved', Product: { product_id: Planos.ID_PRODUTO_ANTIGO } }).plano, 'vitalicio');
  // pagamento único (desde 07/12/2026): produto mensal = 1 mês, anual = 1 ano, sem assinatura
  const m = p({ ...base, webhook_event_type: 'order_approved', Product: { product_id: Planos.ID_PRODUTO_MENSAL_UNICO }, Commissions: { product_base_price: 1990 } });
  assert.equal(m.plano, 'mensal'); assert.equal(m.assinatura_id, '');
  const an = p({ ...base, webhook_event_type: 'order_approved', Product: { product_id: Planos.ID_PRODUTO_ANUAL_UNICO }, Commissions: { product_base_price: 13780 } });
  assert.equal(an.plano, 'anual'); assert.equal(an.assinatura_id, '');
  assert.equal(p({ ...base, webhook_event_type: 'order_approved', Subscription: null }).plano, 'vitalicio');
  assert.equal(p({ email: 'a@x.com' }).plano, 'vitalicio');
});

test('planos no servidor: vencimento, renovação, cancelamento, atraso, reembolso, vencido e isolamento', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(() => srv.close()); // o banco fecha no último teste do arquivo
  let ip = 0;
  const chama = async (url, { method = 'GET', body, cookie } = {}) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.9.${(ip / 250) | 0}.${ip++ % 250}`, ...(cookie && { cookie }) }, body: body && JSON.stringify(body) });
    const txt = await r.text(); let json = null; try { json = JSON.parse(txt); } catch {}
    return { status: r.status, json, txt, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const webhook = body => chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body });
  const id = Date.now();
  const dias = d => (new Date(d) - Date.now()) / 864e5;
  const conta = async email => (await pool.query('select acesso_liberado, acesso_ate, plano, plano_status from usuarios where email=$1', [email])).rows[0];
  const evento = (email, ev, extra = {}) => ({ webhook_event_type: ev, order_status: ev === 'order_refunded' ? 'refunded' : 'paid', Customer: { email, full_name: 'Cliente ' + email.split('@')[0] }, ...extra });
  const sub = (nome, freq, sid) => ({ Subscription: { id: sid, status: 'active', plan: { name: nome, frequency: freq } }, Product: { product_id: Planos.ID_PRODUTO_ASSINATURA, product_name: 'Sua Escala 5x2' } });
  const entrar = async email => {
    const { rows } = await pool.query('select texto from emails where para=$1 order by id desc limit 1', [email]);
    return (await chama('/api/senha/definir', { method: 'POST', body: { token: /acesso=([\w-]+)/.exec(rows[0].texto)[1], senha: 'senha123', empresa: 'Loja ' + email.split('@')[0] } })).cookie;
  };

  // mensal: +1 mês +3 dias
  const m = `mensal${id}@t.com`;
  let r = await webhook({ ...evento(m, 'order_approved', { order_id: 'M1' }), ...sub('Mensal', 'monthly', 'S-M') });
  assert.equal(r.json.acao, 'liberar'); assert.equal(r.json.plano, 'mensal');
  let c = await conta(m);
  assert.equal(c.plano, 'mensal'); assert.equal(c.plano_status, 'ativa'); assert.ok(c.acesso_liberado);
  assert.ok(Math.abs(dias(c.acesso_ate) - 34) < 3.5, 'mensal vence em ~1 mês + 3 dias: ' + dias(c.acesso_ate));
  const venc1 = new Date(c.acesso_ate);

  // o mesmo pedido de novo (approved + renewed da mesma cobrança) não soma dois períodos
  await webhook({ ...evento(m, 'subscription_renewed', { order_id: 'M1' }), ...sub('Mensal', 'monthly', 'S-M') });
  assert.equal(+new Date((await conta(m)).acesso_ate), +venc1);
  // renovação (cobrança nova) soma a partir do vencimento atual
  await webhook({ ...evento(m, 'subscription_renewed', { order_id: 'M2' }), ...sub('Mensal', 'monthly', 'S-M') });
  const venc2 = new Date((await conta(m)).acesso_ate);
  // um mês do calendário tem de 28 (fevereiro) a 31 dias
  assert.ok((venc2 - venc1) / 864e5 > 27.9 && (venc2 - venc1) / 864e5 < 31.1, 'renovação soma ~1 mês: ' + (venc2 - venc1) / 864e5);

  // atraso não estende, só marca
  r = await webhook({ ...evento(m, 'subscription_late', { order_id: 'M3' }), ...sub('Mensal', 'monthly', 'S-M') });
  assert.equal(r.json.acao, 'ignorar'); assert.equal(r.json.assinatura, 'atrasada');
  c = await conta(m); assert.equal(c.plano_status, 'atrasada'); assert.equal(+new Date(c.acesso_ate), +venc2); assert.ok(c.acesso_liberado);
  // cancelada mantém o acesso até o fim do período pago
  r = await webhook({ ...evento(m, 'subscription_canceled', { order_id: 'M3' }), ...sub('Mensal', 'monthly', 'S-M') });
  assert.equal(r.json.assinatura, 'cancelada');
  c = await conta(m); assert.equal(c.plano_status, 'cancelada'); assert.equal(+new Date(c.acesso_ate), +venc2); assert.ok(c.acesso_liberado);
  const sM = await entrar(m);
  let eu = (await chama('/api/eu', { cookie: sM })).json;
  assert.equal(eu.acesso_liberado, true); assert.equal(eu.plano, 'mensal'); assert.equal(eu.plano_status, 'cancelada'); assert.equal(eu.vencido, false);
  assert.match(eu.checkouts.anual, /HXpU6jp/); assert.equal(eu.planos.economia, 140.9);

  // anual: +1 ano +3 dias
  const a = `anual${id}@t.com`;
  r = await webhook({ ...evento(a, 'order_approved', { order_id: 'A1' }), ...sub('Anual', 'yearly', 'S-A') });
  assert.equal(r.json.plano, 'anual');
  c = await conta(a); assert.ok(Math.abs(dias(c.acesso_ate) - 368) < 3.5, 'anual vence em ~1 ano + 3 dias: ' + dias(c.acesso_ate));
  const sA = await entrar(a);

  // produto antigo (R$ 97 único) e corpo simples: sem vencimento
  const v = `antigo${id}@t.com`;
  r = await webhook({ ...evento(v, 'order_approved', { order_id: 'V1' }), Product: { product_id: Planos.ID_PRODUTO_ANTIGO } });
  c = await conta(v); assert.equal(c.plano, 'vitalicio'); assert.equal(c.acesso_ate, null); assert.ok(c.acesso_liberado);
  await webhook({ ...evento(v, 'order_approved', { order_id: 'V2' }), ...sub('Mensal', 'monthly', 'S-V') }); // assinar depois não tira o acesso sem vencimento
  c = await conta(v); assert.equal(c.plano, 'vitalicio'); assert.equal(c.acesso_ate, null);
  const s0 = `simples${id}@t.com`;
  await webhook({ email: s0, nome: 'Simples' });
  c = await conta(s0); assert.equal(c.plano, 'vitalicio'); assert.equal(c.acesso_ate, null);

  // vencido: bloqueia gerar e ajustar, mas continua lendo e exportando
  const eq = (await chama('/api/equipes', { method: 'POST', cookie: sA, body: { nome: 'Loja Centro', setor: 'varejo' } })).json;
  await chama(`/api/equipes/${eq.id}/funcionarios`, { method: 'POST', cookie: sA, body: ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fábio'].map(nome => ({ nome })) });
  r = await chama(`/api/equipes/${eq.id}/escalas`, { method: 'POST', cookie: sA, body: { inicio: '2026-12-07', semanas: 2 } });
  assert.equal(r.status, 200, r.txt);
  const esc = r.json;
  await pool.query("update usuarios set acesso_ate=now() - interval '2 days' where email=$1", [a]);
  r = await chama(`/api/equipes/${eq.id}/escalas`, { method: 'POST', cookie: sA, body: { inicio: '2026-12-07', semanas: 2 } });
  assert.equal(r.status, 402); assert.equal(r.json.vencido, true); assert.match(r.json.erro, /venceu/); assert.match(r.json.checkout, /HXpU6jp/);
  assert.equal((await chama(`/api/escalas/${esc.id}`, { method: 'PATCH', cookie: sA, body: { semana: 0, funcionario: 0, dia: 2 } })).status, 402);
  assert.equal((await chama('/api/equipes', { cookie: sA })).json.length, 1); // leitura segue
  assert.equal((await chama(`/api/equipes/${eq.id}/funcionarios`, { cookie: sA })).json.length, 6);
  assert.equal((await chama(`/api/equipes/${eq.id}/semana?inicio=2026-12-07`, { cookie: sA })).status, 200);
  eu = (await chama('/api/eu', { cookie: sA })).json;
  assert.equal(eu.acesso_liberado, false); assert.equal(eu.vencido, true); assert.equal(eu.plano, 'anual');
  assert.equal((await chama('/api/conta', { cookie: sA })).json.vencido, true);
  // renovou: volta na hora, a partir de hoje (o vencimento antigo já passou)
  await webhook({ ...evento(a, 'subscription_renewed', { order_id: 'A2' }), ...sub('Anual', 'yearly', 'S-A') });
  assert.ok(Math.abs(dias((await conta(a)).acesso_ate) - 368) < 3.5);
  assert.equal((await chama(`/api/equipes/${eq.id}/escalas`, { method: 'POST', cookie: sA, body: { inicio: '2026-12-07', semanas: 2 } })).status, 200);

  // outra conta nunca é afetada nem enxerga a equipe
  eu = (await chama('/api/eu', { cookie: sM })).json;
  assert.equal(eu.acesso_liberado, true);
  assert.equal((await chama(`/api/equipes/${eq.id}/funcionarios`, { cookie: sM })).status, 404);
  assert.equal((await chama(`/api/equipes/${eq.id}/escalas`, { method: 'POST', cookie: sM, body: {} })).status, 404);

  // reembolso bloqueia na hora (outra cobrança já registrada também vale em assinatura)
  r = await webhook({ ...evento(m, 'order_refunded', { order_id: 'M2' }), ...sub('Mensal', 'monthly', 'S-M') });
  assert.equal(r.json.conta_bloqueada, true);
  c = await conta(m); assert.equal(c.acesso_liberado, false); assert.equal(c.plano_status, 'reembolsada');
  assert.equal((await chama('/api/eu', { cookie: sM })).json.acesso_liberado, false);
  assert.equal((await chama('/api/eu', { cookie: sA })).json.acesso_liberado, true, 'reembolso de um não mexe no outro');
  // comprar de novo depois do reembolso começa do zero
  await webhook({ ...evento(m, 'order_approved', { order_id: 'M9' }), ...sub('Mensal', 'monthly', 'S-M2') });
  c = await conta(m); assert.ok(c.acesso_liberado); assert.ok(Math.abs(dias(c.acesso_ate) - 34) < 3.5);

  // admin: lista plano e vencimento, estende à mão e libera sem vencimento
  const adm = { authorization: 'Basic ' + Buffer.from('admin:' + process.env.ADMIN_PASS).toString('base64') };
  const adminChama = async (url, o = {}) => { const x = await fetch(base + url, { method: o.method || 'GET', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.9.99.1', ...adm }, body: o.body && JSON.stringify(o.body) }); return { status: x.status, json: await x.json().catch(() => null) }; };
  const lista = (await adminChama('/api/admin/clientes')).json;
  const linha = lista.find(x => x.email === m);
  assert.equal(linha.plano, 'mensal'); assert.ok(linha.acesso_ate); assert.equal(linha.vencido, false);
  const antes = +new Date((await conta(m)).acesso_ate);
  r = await adminChama(`/api/admin/clientes/${linha.id}`, { method: 'PATCH', body: { estender: 15 } });
  assert.equal(r.status, 200); assert.ok(Math.abs((+new Date((await conta(m)).acesso_ate) - antes) / 864e5 - 15) < 0.01);
  r = await adminChama(`/api/admin/clientes/${linha.id}`, { method: 'PATCH', body: { estender: 'vitalicio' } });
  c = await conta(m); assert.equal(c.plano, 'vitalicio'); assert.equal(c.acesso_ate, null); assert.ok(c.acesso_liberado);
  r = await adminChama(`/api/admin/clientes/${linha.id}`, { method: 'PATCH', body: { estender: 'abc' } });
  assert.equal(r.status, 400);
});

test('textos: sem garantia (só nos Termos), sem "vitalício", dois planos de pagamento único na página', { skip: pular }, async t => {
  const fs = require('node:fs'), path = require('node:path');
  const raiz = path.join(__dirname, '..');
  const arquivos = [];
  for (const d of ['public', 'blog', 'suporte', 'views', '.']) for (const f of fs.readdirSync(path.join(raiz, d))) if (/\.(html|js)$/.test(f) && !['planos.js', 'pagamento.js'].includes(f)) arquivos.push(path.join(d, f));
  for (const f of arquivos) {
    const txt = fs.readFileSync(path.join(raiz, f), 'utf8').replace(/data:image\/[^"')]+/g, '');
    if (f !== path.join('public', 'termos.html')) assert.ok(!/garantia/i.test(txt), 'garantia em ' + f);
    if (![path.join('suporte', 'prompt.js'), path.join('suporte', 'escalinha-conhecimento.js')].includes(f)) assert.ok(!/vital[ií]cio/i.test(txt.replace(/'vitalicio'|\bvitalicio\b/g, '')), 'texto proibido em ' + f);
  }
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  const get = async u => (await fetch(base + u)).text();
  const home = await get('/');
  assert.ok(!/garantia|7 dias de|reembolso/i.test(home));
  // Página com um preço só: R$ 19,90 por 1 mês; o ano inteiro aparece só no checkout (+ R$ 78,00)
  assert.match(home, /19,90/); assert.match(home, /R\$&nbsp;78,00/); assert.match(home, /pay\.kiwify\.com\.br\/TNDknXA/);
  assert.ok(!/pay\.kiwify\.com\.br\/HXpU6jp/.test(home), 'checkout anual não fica na página');
  assert.ok(!home.includes('{{')); assert.match(home, /Pagamento único/); assert.ok(!/Renovação automática|Cancele quando quiser/.test(home));
  const ld = JSON.parse(/<script type="application\/ld\+json">(\[.*?\])<\/script>/s.exec(home)[1]);
  const ofertas = ld.find(x => x['@type'] === 'SoftwareApplication').offers;
  assert.deepEqual(ofertas.map(o => [o.price, o.priceSpecification.billingDuration]), [['19.90', 'P1M'], ['97.90', 'P1Y']]);
  assert.ok(!/garantia/i.test(await get('/llms.txt')));
  const termos = await get('/termos');
  assert.match(termos, /id="reembolso"/); assert.match(termos, /7 dias corridos/); assert.match(termos, /art\. 49/);
  const cfg = await (await fetch(base + '/api/config')).json();
  assert.equal(cfg.planos.mensal, 19.9); assert.equal(cfg.planos.anual, 97.9); assert.match(cfg.checkouts.mensal, /TNDknXA/); assert.match(cfg.checkouts.anual, /HXpU6jp/); assert.equal(cfg.checkout, cfg.checkouts.anual);
});
