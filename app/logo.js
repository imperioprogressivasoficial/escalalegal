// Sua Escala 5x2 — logomarca da empresa (sai no topo da impressão, do PDF e da imagem da escala).
// O navegador já manda a logo reduzida (até 600x200, PNG/WebP com fundo transparente); aqui só confere e guarda.
// PUT /api/empresa/logo (só o dono; corpo = a imagem, até 300 KB)   DELETE /api/empresa/logo (só o dono)
// GET /api/empresa/logo (quem tem acesso à empresa: dono, gestor, contador)
const express = require('express');
const { tipoDaImagem } = require('./foto.js');

const MAX = 300 * 1024;
const SQL = `create table if not exists empresa_logo (
  conta_id integer primary key references usuarios(id) on delete cascade,
  logo bytea not null, tipo text not null, em timestamptz not null default now())`;

module.exports = function logo({ app, q, erro, L, LE, soDono, auditar, minhaEquipe }) {
  let pronto = null;
  const garante = () => (pronto ||= q(SQL).catch(e => { pronto = null; throw e; }));
  const corpo = express.raw({ type: () => true, limit: MAX });
  const recebe = (req, res, next) => corpo(req, res, err => {
    if (err) return res.status(err.type === 'entity.too.large' ? 413 : 400).json({ erro: err.type === 'entity.too.large' ? 'A logomarca passa de 300 KB.' : 'Não foi possível ler a imagem.' });
    next();
  });

  app.put('/api/empresa/logo', ...L, soDono, recebe, erro(async (req, res) => {
    const b = Buffer.isBuffer(req.body) ? req.body : null;
    if (!b || !b.length) return res.status(400).json({ erro: 'Envie a imagem da logomarca.' });
    if (b.length > MAX) return res.status(413).json({ erro: 'A logomarca passa de 300 KB.' });
    const tipo = tipoDaImagem(b);
    if (!tipo) return res.status(415).json({ erro: 'Use uma imagem em PNG, JPEG ou WebP.' });
    await garante();
    const { rows: [r] } = await q(`insert into empresa_logo (conta_id, logo, tipo, em) values ($1, $2, $3, now())
      on conflict (conta_id) do update set logo=excluded.logo, tipo=excluded.tipo, em=now() returning em`, [req.conta.id, b, tipo]);
    auditar?.(req, 'Trocou a logomarca');
    res.json({ ok: true, logo_em: r.em });
  }));

  app.delete('/api/empresa/logo', ...L, soDono, erro(async (req, res) => {
    await garante();
    const { rowCount } = await q('delete from empresa_logo where conta_id=$1', [req.conta.id]);
    if (rowCount) auditar?.(req, 'Tirou a logomarca');
    res.json({ ok: true });
  }));

  app.get('/api/empresa/logo', ...L, erro(async (req, res) => {
    await garante();
    const { rows: [r] } = await q('select logo, tipo, em from empresa_logo where conta_id=$1', [req.conta.id]);
    if (!r) return res.status(404).json({ erro: 'Sem logomarca.' });
    res.set({ 'Cache-Control': 'private, no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.type(r.tipo).send(r.logo);
  }));


  // logomarca de cada unidade (Configurações › Funcionamento): quem edita a escala pode trocar
  if (minhaEquipe) {
    app.put('/api/equipes/:id/logo', ...LE, minhaEquipe, recebe, erro(async (req, res) => {
      const b = Buffer.isBuffer(req.body) ? req.body : null;
      if (!b || !b.length) return res.status(400).json({ erro: 'Envie a imagem da logomarca.' });
      if (b.length > MAX) return res.status(413).json({ erro: 'A logomarca passa de 300 KB.' });
      const tipo = tipoDaImagem(b);
      if (!tipo) return res.status(415).json({ erro: 'Use uma imagem em PNG, JPEG ou WebP.' });
      const { rows: [r] } = await q(`insert into equipe_logo (equipe_id, logo, tipo, em) values ($1, $2, $3, now())
        on conflict (equipe_id) do update set logo=excluded.logo, tipo=excluded.tipo, em=now() returning em`, [req.equipe.id, b, tipo]);
      auditar?.(req, `Trocou a logomarca da unidade ${req.equipe.nome}`);
      res.json({ ok: true, logo_em: r.em });
    }));
    app.delete('/api/equipes/:id/logo', ...LE, minhaEquipe, erro(async (req, res) => {
      const { rowCount } = await q('delete from equipe_logo where equipe_id=$1', [req.equipe.id]);
      if (rowCount) auditar?.(req, `Tirou a logomarca da unidade ${req.equipe.nome}`);
      res.json({ ok: true });
    }));
    app.get('/api/equipes/:id/logo', ...L, minhaEquipe, erro(async (req, res) => {
      const { rows: [r] } = await q('select logo, tipo from equipe_logo where equipe_id=$1', [req.equipe.id]);
      if (!r) return res.status(404).json({ erro: 'Sem logomarca.' });
      res.set({ 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff' });
      res.type(r.tipo).send(r.logo);
    }));
  }
  // para o /api/conta dizer se há logo (e qual versão), sem carregar a imagem
  const logoEm = async contaId => { await garante(); return (await q('select em from empresa_logo where conta_id=$1', [contaId])).rows[0]?.em || null; };
  return { garante, logoEm };
};
