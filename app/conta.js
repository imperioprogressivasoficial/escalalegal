// Excluir a conta dentro do app (regra da App Store e da Google Play para apps com cadastro, e direito da LGPD).
// Apaga na hora: o login, as empresas em que a pessoa é a única dona (unidades, equipe, escalas, ausências, fechamentos, conversas),
// os acessos como gerente ou contador, os contatos do teste grátis e os e-mails enviados.
// Fica só o registro das compras (lei fiscal). Cópias de segurança somem em até 14 dias (deploy).
module.exports = function conta({ app, pool, erro, logado, limite, confereSenha, travado, falhou, acertou, MAX_POR_EMAIL, PRODUCAO }) {
  app.post('/api/eu/excluir', logado, limite(8), erro(async (req, res) => {
    const id = req.u.id, email = String(req.u.email).toLowerCase(), k = 'excluir:' + id;
    if (travado(k, MAX_POR_EMAIL)) return res.status(429).json({ erro: 'Muitas tentativas com senha errada. Espere 15 minutos.' });
    if (String(req.body?.confirma || '').trim().toUpperCase() !== 'EXCLUIR') return res.status(400).json({ erro: 'Escreva EXCLUIR para confirmar.' });
    const c = await pool.connect();
    try {
      const { rows: [u] } = await c.query('select senha_hash from usuarios where id=$1', [id]);
      if (!(await confereSenha(String(req.body?.senha || ''), u?.senha_hash))) { falhou(k); return res.status(400).json({ erro: 'A senha não confere.' }); }
      acertou(k);
      await c.query('begin');
      // empresas extras (sem login próprio) em que só esta pessoa é dona; se houver outro dono, a empresa continua com ele
      const { rowCount: extras } = await c.query(`delete from usuarios e where e.origem='empresa_extra'
        and exists (select 1 from membros m where m.conta_id=e.id and m.usuario_id=$1 and m.papel='dono')
        and not exists (select 1 from membros m where m.conta_id=e.id and m.usuario_id<>$1 and m.papel='dono')`, [id]);
      await c.query('delete from leads where lower(email)=$1', [email]);
      await c.query('delete from emails where lower(para)=$1', [email]);
      await c.query('delete from usuarios where id=$1', [id]); // o resto sai em cascata
      await c.query('commit');
      console.log(`conta excluída pelo próprio dono (id ${id}, ${extras} empresa(s) extra(s))`);
    } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
    res.setHeader('Set-Cookie', `sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${PRODUCAO ? '; Secure' : ''}`);
    res.json({ ok: true });
  }));
};
