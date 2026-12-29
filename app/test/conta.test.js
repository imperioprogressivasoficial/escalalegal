// Excluir a conta dentro do app: exige senha e confirmação, apaga tudo da conta e preserva o que é de outras pessoas.
const test = require('node:test');
const assert = require('node:assert');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';

test('excluir conta: senha e confirmação, apaga os dados e mantém o que é de outro dono', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  let ip = 0;
  const chama = async (url, { method = 'POST', body, cookie } = {}) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.77.0.${ip++ % 250}`, ...(cookie && { cookie }) }, body: body && JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null), cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const sx = Date.now(), email = `sai${sx}@t.com`, socio = `fica${sx}@t.com`;
  const compra = async e => {
    await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { body: { order_id: 'ex-' + e, order_status: 'paid', webhook_event_type: 'order_approved', Product: { product_name: 'Sua Escala 5x2' }, Customer: { full_name: 'Pessoa', email: e } } });
    const { rows: [m] } = await pool.query('select texto from emails where para=$1 order by id limit 1', [e]);
    const r = await chama('/api/senha/definir', { body: { token: /acesso=([\w-]+)/.exec(m.texto)[1], senha: 'senha123', nome: 'Pessoa' } });
    assert.equal(r.status, 200);
    return { cookie: r.cookie, id: (await pool.query('select id from usuarios where email=$1', [e])).rows[0].id };
  };
  const a = await compra(email), b = await compra(socio);
  const { rows: [eq] } = await pool.query("insert into equipes (usuario_id, nome, setor, abertos, minimo) values ($1,'Loja','mercado','[true,true,true,true,true,true,true]','[1,1,1,1,1,1,1]') returning id", [a.id]);
  await pool.query("insert into funcionarios (equipe_id, nome) values ($1,'Ana')", [eq.id]);
  // duas empresas extras: uma só de A, outra dividida com B
  const extra = async nome => (await pool.query("insert into usuarios (nome, empresa, email, acesso_liberado, origem) values ($1,$1,$2,false,'empresa_extra') returning id", [nome, `${nome}${sx}@empresa.local`])).rows[0].id;
  const so = await extra('so'), dividida = await extra('dividida');
  await pool.query("insert into membros (conta_id, usuario_id, papel) values ($1,$2,'dono'),($3,$2,'dono'),($3,$4,'dono')", [so, a.id, dividida, b.id]);

  assert.equal((await chama('/api/eu/excluir', { body: { senha: 'senha123', confirma: 'EXCLUIR' } })).status, 401, 'sem login não');
  assert.equal((await chama('/api/eu/excluir', { cookie: a.cookie, body: { senha: 'senha123', confirma: 'sim' } })).status, 400, 'sem confirmar não');
  assert.equal((await chama('/api/eu/excluir', { cookie: a.cookie, body: { senha: 'errada', confirma: 'EXCLUIR' } })).status, 400, 'senha errada não');
  const existe = async (sql, p) => (await pool.query(sql, p)).rowCount > 0;
  assert.ok(await existe('select 1 from usuarios where id=$1', [a.id]));

  const r = await chama('/api/eu/excluir', { cookie: a.cookie, body: { senha: 'senha123', confirma: 'excluir' } });
  assert.equal(r.status, 200); assert.equal(r.cookie, 'sid=');
  for (const [sql, p] of [['select 1 from usuarios where id=$1', [a.id]], ['select 1 from equipes where id=$1', [eq.id]], ['select 1 from funcionarios where equipe_id=$1', [eq.id]], ['select 1 from usuarios where id=$1', [so]], ['select 1 from emails where para=$1', [email]]])
    assert.ok(!(await existe(sql, p)), 'devia ter sumido: ' + sql);
  assert.ok(await existe('select 1 from usuarios where id=$1', [dividida]), 'a empresa dividida fica com o outro dono');
  assert.ok(await existe('select 1 from usuarios where id=$1', [b.id]), 'a outra conta não muda');
  assert.ok(await existe('select 1 from compras where email=$1', [email]), 'o registro da compra fica');
  assert.equal((await chama('/api/eu', { method: 'GET', cookie: a.cookie })).status, 401);
  assert.equal((await chama('/api/entrar', { body: { email, senha: 'senha123' } })).status === 200, false);
});
