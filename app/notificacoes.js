// Sua Escala 5x2 — notificações do app (sino no topo).
// Cada notificação é da conta (empresa) e, se precisar, de um papel: 'dono' (dono e gerente) ou 'contador'.
// "chave" evita repetir o mesmo aviso (ex.: lei:30, fechar:2026-11, escala:12:2026-11-16:2026-11-15).
// Só eventos: escala gerada, ausência lançada pelo gerente, competência fechada (na hora) e, quando o sino é aberto,
// a contagem da lei, a contabilidade que entrou e o material liberado. Lembretes ficam no cartão de próximo passo.
const { CATALOGO } = require('./extras.js');
const webpush = require('web-push');
const iphone = require('./avisos-iphone.js');

const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const LEI = '2026-12-16';
const papelDe = req => (req.conta.papel === 'contador' ? 'contador' : 'dono');

// Avisos no celular (web push, também no app da Google Play): as chaves VAPID nascem no primeiro uso e ficam na tabela config.
// Vai para o celular só o que acontece longe do app (pedido de troca, contador, ausência lançada pelo gerente...);
// "escala gerada" quem fez já está vendo, e os avisos criados ao abrir o sino também.
const SEM_PUSH = new Set(['escala']);

module.exports = function notificacoes({ app, q, erro, L }) {
  let vapid = null;
  async function chaves() {
    if (vapid) return vapid;
    const { rows } = await q("select valor from config where chave='vapid'");
    if (rows[0]) vapid = JSON.parse(rows[0].valor);
    else {
      const k = webpush.generateVAPIDKeys();
      await q("insert into config (chave, valor) values ('vapid', $1) on conflict (chave) do nothing", [JSON.stringify(k)]);
      const { rows: r2 } = await q("select valor from config where chave='vapid'"); vapid = JSON.parse(r2[0].valor);
    }
    webpush.setVapidDetails(`mailto:${process.env.EMPRESA_EMAIL || 'contato@suaescala5x2.com'}`, vapid.publicKey, vapid.privateKey);
    return vapid;
  }
  // quem recebe: papel 'dono' = dono e gerentes; 'contador' = contadores; sem papel = todos da conta
  async function enviaPush(contaId, papel, aviso) {
    const { rows } = await q(`select p.id, p.endpoint, p.p256dh, p.auth from push_inscricoes p where p.usuario_id in (
        select $1::int where coalesce($2::text,'dono') = 'dono'
        union select usuario_id from membros where conta_id=$1 and ($2::text is null or ($2::text='dono' and papel in ('gestor','dono')) or ($2::text='contador' and papel='contador')))`,
    [contaId, papel]);
    // iPhone: o endereço guardado é "apns:<código do aparelho>" e o envio vai direto para a Apple
    const apns = rows.filter(r => r.endpoint.startsWith('apns:')), web = rows.filter(r => !r.endpoint.startsWith('apns:'));
    if (apns.length) {
      const mortos = await iphone.envia(apns.map(r => r.endpoint.slice(5)), aviso);
      if (mortos.length) await q('delete from push_inscricoes where endpoint = any($1)', [mortos.map(m => 'apns:' + m)]);
    }
    if (!web.length) return;
    await chaves();
    const corpo = JSON.stringify(aviso);
    for (const r of web) {
      await webpush.sendNotification({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, corpo, { TTL: 86400 })
        .catch(e => { if (e.statusCode === 404 || e.statusCode === 410) return q('delete from push_inscricoes where id=$1', [r.id]); console.error('push:', e.statusCode || e.message); });
    }
  }
  async function notificar(contaId, { tipo, titulo, texto = null, link = null, chave = null, papel = null, push = true }) {
    if (!contaId || !tipo || !titulo) return;
    const r = await q(`insert into notificacoes (conta_id, papel, tipo, titulo, texto, link, chave) values ($1,$2,$3,$4,$5,$6,$7)
      on conflict (conta_id, chave) where chave is not null do nothing`,
    [contaId, papel, tipo, String(titulo).slice(0, 160), texto && String(texto).slice(0, 400), link, chave]).catch(e => { console.error('notificação:', e.message); return null; });
    if (r?.rowCount && push && !SEM_PUSH.has(tipo)) enviaPush(contaId, papel, { titulo: String(titulo).slice(0, 160), texto: texto ? String(texto).slice(0, 400) : '', link: link || '' })
      .catch(e => console.error('push:', e.message));
  }

  // avisos que dependem do dia ou do estado da conta: criados quando o sino é consultado (a chave não deixa repetir)
  async function pendentes(req) {
    if (req.conta.papel === 'contador') return;
    const c = req.conta.id, hoje = hojeBR();
    const dias = Math.round((Date.parse(LEI) - Date.parse(hoje)) / 864e5);
    const marco = [30, 7, 1].find((m, i, a) => dias <= m && dias > (a[i + 1] ?? 0));
    if (marco) await notificar(c, { tipo: 'lei', titulo: dias === 1 ? 'Amanhã a escala 5x2 passa a valer' : `Faltam ${dias} dias para a escala 5x2 valer`,
      texto: 'A partir de 16/12/2026: 2 folgas por semana e limite de 42 horas.', link: 'aula', chave: `lei:${marco}`, push: false });
    const { rows: conts } = await q(`select u.id, u.nome from membros m join usuarios u on u.id=m.usuario_id
      where m.conta_id=$1 and m.papel='contador' and u.senha_hash is not null`, [c]);
    for (const x of conts) await notificar(c, { tipo: 'contador', papel: 'dono', titulo: `${x.nome || 'A contabilidade'} acessou o app`,
      texto: 'A contabilidade já vê a escala e o fechamento da competência.', link: 'fechamento/contabilidade', chave: `contador:${x.id}`, push: false });
    const { rows: ex } = await q(`select distinct x.extra from extras_compras x join usuarios u on lower(u.email)=lower(x.email)
      where u.id=$1 and x.status='aprovada'`, [c]).catch(() => ({ rows: [] }));
    for (const x of ex) await notificar(c, { tipo: 'material', papel: 'dono', titulo: `${CATALOGO[x.extra]?.nome || 'Material'} liberado`,
      texto: 'Já dá para baixar em Seus materiais.', link: 'materiais', chave: `extra:${x.extra}`, push: false });
  }

  app.get('/api/notificacoes', L, erro(async (req, res) => {
    await pendentes(req);
    const { rows } = await q(`select id, tipo, titulo, texto, link, lida, criado_em from notificacoes
      where conta_id=$1 and (papel is null or papel=$2) order by criado_em desc, id desc limit 40`, [req.conta.id, papelDe(req)]);
    res.json({ itens: rows, nao_lidas: rows.filter(r => !r.lida).length });
  }));
  app.post('/api/notificacoes/lidas', L, erro(async (req, res) => {
    await q('update notificacoes set lida=true where conta_id=$1 and (papel is null or papel=$2) and not lida', [req.conta.id, papelDe(req)]);
    res.json({ ok: true });
  }));
  app.post('/api/notificacoes/:id/lida', L, erro(async (req, res) => {
    const { rowCount } = await q('update notificacoes set lida=true where id=$1 and conta_id=$2 and (papel is null or papel=$3)',
      [+req.params.id || 0, req.conta.id, papelDe(req)]);
    if (!rowCount) return res.status(404).json({ erro: 'Notificação não encontrada.' });
    res.json({ ok: true });
  }));

  // inscrição do aparelho
  app.get('/api/push/chave', L, erro(async (req, res) => res.json({ chave: (await chaves()).publicKey })));
  app.post('/api/push/inscrever', L, erro(async (req, res) => {
    const s = req.body?.inscricao || {}, k = s.keys || {};
    if (!/^https:\/\//.test(s.endpoint || '') || String(s.endpoint).length > 1000 || !k.p256dh || !k.auth || String(k.p256dh).length > 200 || String(k.auth).length > 100)
      return res.status(400).json({ erro: 'Inscrição inválida.' });
    await q(`insert into push_inscricoes (usuario_id, endpoint, p256dh, auth, android) values ($1,$2,$3,$4,$5)
      on conflict (endpoint) do update set usuario_id=$1, p256dh=$3, auth=$4, android=$5`, [req.u.id, s.endpoint, k.p256dh, k.auth, !!req.body.android]);
    res.json({ ok: true });
  }));
  // app do iPhone: guarda o código que a Apple deu para este aparelho
  app.post('/api/push/iphone', L, erro(async (req, res) => {
    const codigo = String(req.body?.codigo || '').toLowerCase();
    if (!/^[0-9a-f]{64,200}$/.test(codigo)) return res.status(400).json({ erro: 'Aparelho inválido.' });
    await q(`insert into push_inscricoes (usuario_id, endpoint, p256dh, auth) values ($1,$2,'','')
      on conflict (endpoint) do update set usuario_id=$1`, [req.u.id, 'apns:' + codigo]);
    res.json({ ok: true });
  }));
  app.post('/api/push/sair', L, erro(async (req, res) => {
    await q('delete from push_inscricoes where endpoint=$1 and usuario_id=$2', [String(req.body?.endpoint || ''), req.u.id]);
    res.json({ ok: true });
  }));

  return { notificar };
};
