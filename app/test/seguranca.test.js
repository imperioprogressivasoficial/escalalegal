// Segurança: planilha sem fórmula, uma empresa não enxerga a outra, limite de links de senha,
// convites, origem das chamadas e o e-mail do gerador grátis.
// Rode com: DATABASE_URL=postgres://... npm test
const test = require('node:test');
const assert = require('node:assert');
const E = require('../public/scheduler.js');

const pular = !process.env.DATABASE_URL && 'defina DATABASE_URL para rodar';
process.env.WEBHOOK_TOKEN ||= 'tk-teste';
process.env.ADMIN_PASS ||= 'adm-teste';
process.env.SESSION_SECRET ||= 'segredo-teste';
process.env.TESTES_GRATIS_MAX_IP ||= '100000';

test('planilha: texto que começa com = + - @ não vira fórmula', () => {
  assert.equal(E.textoPlanilha('=HYPERLINK("http://x","clique")'), '\'=HYPERLINK("http://x","clique")');
  assert.equal(E.textoPlanilha('+55 71'), "'+55 71");
  assert.equal(E.textoPlanilha('-cmd|calc'), "'-cmd|calc");
  assert.equal(E.textoPlanilha('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(E.textoPlanilha('\t=1+1'), "'\t=1+1");
  // o que é normal continua igual (inclusive número negativo do banco de horas)
  for (const v of ['Ana Maria', 'Caixa 1', '-2,5', '-3', '+4.5', '12', '', 'a=b', 'FOLGA']) assert.equal(E.textoPlanilha(v), v);
  assert.equal(E.textoPlanilha(null), ''); assert.equal(E.textoPlanilha(7), '7');
});

test('origem: em produção, localhost não fala com a API', () => {
  const pede = (seg, origin, host = 'suaescala5x2.com') => {
    let status = 200, seguiu = false;
    const req = { method: 'POST', path: '/api/admin/acessos', hostname: host, get: h => ({ origin, host })[h.toLowerCase()] };
    seg.confereOrigem(req, { status: s => { status = s; return { json() {} }; } }, () => { seguiu = true; });
    return seguiu ? 200 : status;
  };
  const prod = require('../seguranca.js')({ DOMAIN: 'suaescala5x2.com', APP_URL: 'https://suaescala5x2.com', PRODUCAO: true, BLOG_HOST: 'blog.suaescala5x2.com', E: {} });
  assert.equal(pede(prod, 'https://suaescala5x2.com'), 200);
  assert.equal(pede(prod, 'https://www.suaescala5x2.com'), 200);
  assert.equal(pede(prod, 'https://blog.suaescala5x2.com'), 200);
  assert.equal(pede(prod, undefined), 200, 'sem Origin (servidor, curl) segue: o navegador sempre manda');
  assert.equal(pede(prod, 'https://outro-site.com'), 403);
  assert.equal(pede(prod, 'http://localhost:8080'), 403);
  assert.equal(pede(prod, 'http://127.0.0.1:3000'), 403);
  assert.equal(pede(prod, 'null'), 403);
  // desenvolvimento: localhost continua valendo
  const dev = require('../seguranca.js')({ DOMAIN: 'suaescala5x2.com', APP_URL: 'https://suaescala5x2.com', PRODUCAO: false, E: {} });
  assert.equal(pede(dev, 'http://localhost:3000'), 200);
  assert.equal(pede(dev, 'https://outro-site.com'), 403);
});

test('segurança: isolamento entre empresas, planilhas, links de senha, convites e gerador', { skip: pular }, async t => {
  const { app, migrar, pool } = require('../server.js');
  await migrar();
  const srv = app.listen(0), base = `http://127.0.0.1:${srv.address().port}`;
  t.after(async () => { srv.close(); await pool.end(); });
  const sx = Date.now();
  let ip = 0;
  const chama = async (url, { method = 'GET', body, cookie, conta, origin } = {}) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `10.8.${(ip / 250) | 0}.${ip++ % 250}`,
      ...(cookie && { cookie }), ...(conta && { 'x-conta': String(conta) }), ...(origin && { origin }) }, body: body && JSON.stringify(body) });
    const txt = await r.text(); let json = null; try { json = JSON.parse(txt); } catch {}
    return { status: r.status, json, txt, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const linkDe = async email => /acesso=([\w-]+)/.exec((await pool.query('select texto from emails where para=$1 order by id desc limit 1', [email])).rows[0].texto)[1];
  const compra = async (email, empresa) => {
    await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body: { email } });
    return (await chama('/api/senha/definir', { method: 'POST', body: { token: await linkDe(email), senha: 'senha123', empresa } })).cookie;
  };
  const eA = `sega${sx}@t.com`, eB = `segb${sx}@t.com`;
  const A = await compra(eA, 'Empresa A'), B = await compra(eB, 'Empresa B');
  const idA = (await chama('/api/eu', { cookie: A })).json.id;

  // ---------- empresa A com dados; o nome de um colaborador tenta virar fórmula ----------
  const eq = (await chama('/api/equipes', { method: 'POST', cookie: A, body: { nome: '=Loja', setor: 'mercado' } })).json;
  const FORMULA = '=HYPERLINK("http://mal.example/x";"clique")';
  const fs = (await chama(`/api/equipes/${eq.id}/funcionarios`, { method: 'POST', cookie: A,
    body: [{ nome: FORMULA, cargo: '@caixa', matricula: '+123x' }, ...['Bia', 'Caio', 'Duda', 'Edu', 'Fábio'].map(nome => ({ nome }))] })).json;
  const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const esc = (await chama(`/api/equipes/${eq.id}/escalas`, { method: 'POST', cookie: A, body: { inicio: hoje, semanas: 4 } })).json;
  assert.ok(esc.id, 'escala gerada');
  const oc = (await chama('/api/ocorrencias', { method: 'POST', cookie: A, body: { funcionario_id: fs[1].id, tipo: 'banco_horas', inicio: hoje, horas: -2.5 } })).json;
  const setor = (await chama(`/api/equipes/${eq.id}/setores`, { method: 'POST', cookie: A, body: { nome: 'Açougue', minimo: 1 } })).json;
  const { link } = (await chama(`/api/equipes/${eq.id}/link`, { method: 'POST', cookie: A, body: {} })).json;

  // fechamento (CSV do contador): nenhuma célula começa com = + @ ; o banco de horas negativo continua número
  const csv = (await chama(`/api/relatorio?formato=csv&mes=${hoje.slice(0, 7)}`, { cookie: A })).txt;
  const celulas = csv.replace(/^﻿/, '').split('\r\n').flatMap(l => l.split(';')).map(c => c.replace(/^"/, ''));
  assert.ok(celulas.some(c => c.startsWith("'=HYPERLINK")), 'o nome com fórmula saiu com apóstrofo');
  assert.ok(celulas.some(c => c === "'@caixa") && celulas.some(c => c === "'+123x") && celulas.some(c => c === "'=Loja"));
  assert.ok(!celulas.some(c => /^[=@]/.test(c) || /^[+-](?!\d+(,\d+)?$)/.test(c)), 'sobrou célula que a planilha leria como fórmula');
  assert.ok(celulas.includes('-2,5'), 'banco de horas negativo continua número');
  // planilha pública (Google Planilhas / Excel)
  const pub = (await chama(`/api/publico/planilha/${link.split('/e/')[1]}`)).txt;
  assert.match(pub, /^"'=Loja — escala/); assert.ok(pub.includes(`"'=HYPERLINK(""http://mal.example/x"";""clique"")"`));
  assert.ok(!/(^|,)"[=+@-]/m.test(pub), 'planilha pública sem célula começando com = + - @');
  // a rota pública só mostra nome, função e escala: nada de matrícula, telefone ou e-mail
  const pubJson = (await chama(`/api/publico/escala/${link.split('/e/')[1]}`)).json;
  assert.deepEqual(Object.keys(pubJson.pessoas[0]).sort(), ['antes', 'cargo', 'ciente', 'dias', 'hora_base', 'horario', 'horarios', 'horarios_datas', 'nome', 'trocas', 'versao']); // ciência e pedidos de troca são da própria equipe; horário de trabalho entra de propósito (a equipe precisa ver); nada de telefone, matrícula ou e-mail
  assert.ok(!JSON.stringify(pubJson).includes(eA) && !JSON.stringify(pubJson).includes('+123x'));

  // ---------- a empresa B não lê nem mexe em nada da A (com o próprio login e também forçando o x-conta) ----------
  for (const conta of [undefined, idA]) {
    const nega = conta ? 403 : 404, o = { cookie: B, conta };
    assert.equal((await chama(`/api/equipes/${eq.id}/funcionarios`, o)).status, nega);
    assert.equal((await chama(`/api/equipes/${eq.id}/escalas`, o)).status, nega);
    assert.equal((await chama(`/api/equipes/${eq.id}/semana`, o)).status, nega);
    assert.equal((await chama(`/api/equipes/${eq.id}/setores`, o)).status, nega);
    assert.equal((await chama(`/api/equipes/${eq.id}`, { ...o, method: 'PUT', body: { nome: 'Invadida' } })).status, nega);
    assert.equal((await chama(`/api/equipes/${eq.id}`, { ...o, method: 'DELETE' })).status, nega);
    assert.equal((await chama(`/api/equipes/${eq.id}/link`, { ...o, method: 'POST', body: { novo: true } })).status, nega);
    assert.equal((await chama(`/api/equipes/${eq.id}/escalas`, { ...o, method: 'POST', body: { semanas: 1 } })).status, nega);
    assert.equal((await chama(`/api/funcionarios/${fs[0].id}`, { ...o, method: 'PUT', body: { nome: 'Invadido' } })).status, nega);
    assert.equal((await chama(`/api/funcionarios/${fs[0].id}/setor`, { ...o, method: 'PUT', body: { setor_id: null } })).status, nega);
    assert.equal((await chama(`/api/escalas/${esc.id}`, { ...o, method: 'PATCH', body: { semana: 0, funcionario: 0, dia: 0 } })).status, nega);
    assert.equal((await chama('/api/ocorrencias', { ...o, method: 'POST', body: { funcionario_id: fs[0].id, tipo: 'falta', inicio: hoje } })).status, nega);
    assert.equal((await chama(`/api/ocorrencias/${oc.id}`, { ...o, method: 'DELETE' })).status, nega);
    assert.equal((await chama(`/api/setores/${setor.id}`, { ...o, method: 'PUT', body: { nome: 'Invadido' } })).status, nega);
    assert.equal((await chama(`/api/setores/${setor.id}`, { ...o, method: 'DELETE' })).status, nega);
    assert.equal((await chama(`/api/usuarios/${idA}/foto`, o)).status, 404);
    if (conta) for (const u of ['/api/equipes', '/api/funcionarios', '/api/ocorrencias', '/api/visao', '/api/relatorio', '/api/fechamentos', '/api/historico', '/api/membros', '/api/empresa', '/api/conta', '/api/notificacoes', '/api/jornada'])
      assert.equal((await chama(u, o)).status, 403, u);
  }
  // apagar funcionário de outra empresa responde ok mas não apaga nada
  await chama(`/api/funcionarios/${fs[0].id}`, { method: 'DELETE', cookie: B });
  const depois = (await chama(`/api/equipes/${eq.id}/funcionarios`, { cookie: A })).json;
  assert.equal(depois.length, 6); assert.equal(depois.find(f => f.id === fs[0].id).nome, FORMULA);
  assert.equal((await chama('/api/equipes', { cookie: A })).json[0].nome, '=Loja');
  // as listas da B continuam vazias
  assert.deepEqual((await chama('/api/equipes', { cookie: B })).json, []);
  assert.deepEqual((await chama('/api/funcionarios', { cookie: B })).json, []);
  assert.deepEqual((await chama(`/api/ocorrencias?funcionario=${fs[1].id}`, { cookie: B })).json, []);
  // sem login, nada
  for (const u of ['/api/equipes', '/api/eu', '/api/membros', `/api/equipes/${eq.id}/funcionarios`, '/api/extras']) assert.equal((await chama(u)).status, 401, u);
  // sessão adulterada (outro id com a mesma assinatura) não vale
  const [id, v, exp, sig] = A.replace('sid=', '').split('.');
  assert.equal((await chama('/api/eu', { cookie: `sid=${+id + 1}.${v}.${exp}.${sig}` })).status, 401);
  // chamada vinda de outro site é recusada (CSRF)
  assert.equal((await chama('/api/equipes', { method: 'POST', cookie: A, origin: 'https://site-do-golpista.com', body: { nome: 'x' } })).status, 403);
  // webhook sem o token certo não libera ninguém
  for (const tk of ['', 'errado', process.env.WEBHOOK_TOKEN + 'x'])
    assert.equal((await chama(`/api/webhook/pagamento?token=${tk}`, { method: 'POST', body: { email: `golpe${sx}@t.com` } })).status, 401);
  assert.equal((await pool.query('select 1 from usuarios where email=$1', [`golpe${sx}@t.com`])).rowCount, 0);

  // ---------- acessos: o "dono" de uma empresa extra não é rebaixado nem removido pela rota de acessos ----------
  const extra = (await chama('/api/empresas', { method: 'POST', cookie: A, body: { nome: 'Filial' } })).json;
  const membros = (await chama('/api/membros', { cookie: A, conta: extra.id })).json;
  const dono = membros.find(m => m.papel === 'dono');
  assert.ok(dono, 'quem criou aparece como dono da empresa extra');
  assert.equal((await chama(`/api/membros/${dono.id}`, { method: 'PATCH', cookie: A, conta: extra.id, body: { papel: 'contador' } })).status, 404);
  await chama(`/api/membros/${dono.id}`, { method: 'DELETE', cookie: A, conta: extra.id });
  assert.equal((await pool.query("select papel from membros where id=$1", [dono.id])).rows[0]?.papel, 'dono');
  // convites: no máximo 30 e-mails por dia por empresa
  await pool.query(`insert into auditoria (conta_id, usuario_id, acao) select $1, $1, 'Deu acesso de contador para x' || g || '@t.com' from generate_series(1, 30) g`, [idA]);
  const conv = await chama('/api/membros', { method: 'POST', cookie: A, body: { email: `conv${sx}@t.com`, papel: 'contador' } });
  assert.equal(conv.status, 429);
  assert.equal((await pool.query('select 1 from emails where para=$1', [`conv${sx}@t.com`])).rowCount, 0);

  // ---------- links de senha ----------
  const tokens = async () => (await pool.query('select count(*)::int n from acesso_tokens t join usuarios u on u.id=t.usuario_id where u.email=$1 and t.usado_em is null', [eB])).rows[0].n;
  assert.equal(await tokens(), 0);
  const envelhece = () => pool.query("update acesso_tokens t set criado_em = t.criado_em - interval '10 minutes' from usuarios u where u.id=t.usuario_id and u.email=$1", [eB]);
  await envelhece(); // o link de boas-vindas acabou de sair: sem isso o pedido cairia no intervalo de 2 minutos
  // resposta igual para e-mail que existe e que não existe (não revela quem é cliente)
  const r1 = await chama('/api/senha/esqueci', { method: 'POST', body: { email: eB } });
  const r2 = await chama('/api/senha/esqueci', { method: 'POST', body: { email: `naoexiste${sx}@t.com` } });
  assert.deepEqual([r1.status, r1.json], [r2.status, r2.json]);
  assert.equal(await tokens(), 1);
  await chama('/api/senha/esqueci', { method: 'POST', body: { email: eB } });
  assert.equal(await tokens(), 1, 'pedir de novo em seguida não manda outro e-mail');
  // trocar a senha logado derruba o link pendente e as outras sessões
  const tk = await linkDe(eB);
  const troca = await chama('/api/eu/senha', { method: 'POST', cookie: B, body: { atual: 'senha123', nova: 'outra-senha-9' } });
  assert.equal(troca.status, 200);
  assert.equal(await tokens(), 0);
  assert.equal((await chama(`/api/senha/token?t=${tk}`)).status, 404);
  assert.equal((await chama('/api/senha/definir', { method: 'POST', body: { token: tk, senha: 'invasor123' } })).status, 404);
  assert.equal((await chama('/api/eu', { cookie: B })).status, 401, 'a sessão antiga caiu');
  assert.equal((await chama('/api/eu', { cookie: troca.cookie })).status, 200);
  // no máximo 8 links por dia para a mesma conta (robô não enche a caixa do cliente)
  await envelhece();
  await pool.query(`insert into acesso_tokens (token_hash, usuario_id, expira_em, criado_em, usado_em)
    select md5(random()::text || g), u.id, now() + interval '1 day', now() - interval '1 hour', now() from usuarios u, generate_series(1, 8) g where u.email=$1`, [eB]);
  await chama('/api/senha/esqueci', { method: 'POST', body: { email: eB } });
  assert.equal(await tokens(), 0, 'passou do limite do dia: não cria outro link');
  await pool.query("update acesso_tokens t set criado_em = now() - interval '2 days' from usuarios u where u.id=t.usuario_id and u.email=$1", [eB]);
  await chama('/api/senha/esqueci', { method: 'POST', body: { email: eB } });
  assert.equal(await tokens(), 1, 'no dia seguinte volta a funcionar');
  // link usado uma vez não vale de novo
  const eC = `segc${sx}@t.com`;
  await chama(`/api/webhook/pagamento?token=${process.env.WEBHOOK_TOKEN}`, { method: 'POST', body: { email: eC } });
  const tkC = await linkDe(eC);
  assert.equal((await chama('/api/senha/definir', { method: 'POST', body: { token: tkC, senha: 'senha123' } })).status, 200);
  assert.equal((await chama('/api/senha/definir', { method: 'POST', body: { token: tkC, senha: 'senha456' } })).status, 404);

  // ---------- gerador grátis do blog: o e-mail não leva link de terceiros e não vira disparo ----------
  const alvo = `alvo${sx}@t.com`;
  const zapAlvo = '719' + String(Date.now()).slice(-8);
  const lead = () => chama('/api/leads', { method: 'POST', origin: base, body: { origem: 'blog-gerador', nome: 'Teste', whatsapp: zapAlvo, email: alvo, consentimento: true,
    escala: { inicio: '2026-12-14', linhas: [{ nome: 'Ganhe em http://golpe.example: clique', dias: 'TTTTTFF' }, { nome: 'Caixa 1', dias: 'FTTTTTF' }] } } });
  assert.equal((await lead()).status, 200);
  const { rows: [m] } = await pool.query('select texto, html from emails where para=$1', [alvo]);
  assert.ok(m.texto.includes('Caixa 1: folga Seg e Dom'));
  assert.ok(!/golpe\.example|http:\/\/golpe/.test(m.texto + m.html), 'o nome da linha não leva endereço');
  for (let i = 0; i < 4; i++) assert.equal((await lead()).status, 200);
  assert.equal((await pool.query('select 1 from emails where para=$1', [alvo])).rowCount, 3, 'no máximo 3 por dia para o mesmo e-mail');
  // 6ª escala da mesma pessoa: acabou o teste grátis (5 por pessoa)
  const sexta = await lead();
  assert.equal(sexta.status, 429); assert.equal(sexta.json.limite, true);
  // de outro site, o formulário é recusado
  assert.equal((await chama('/api/leads', { method: 'POST', origin: 'https://copia.example', body: { nome: 'x', whatsapp: '71999990000' } })).status, 403);
});
