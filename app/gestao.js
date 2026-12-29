const express = require('express');
// Gestão da empresa: equipes, funcionários, escalas, ocorrências (férias, atestado, falta...),
// acesso de gestor e contador, visão geral, fechamento do mês e histórico.
//
// "Conta" = a empresa (o usuário dono). Quem entra pode ser o dono, um gestor (edita tudo)
// ou o contador (só consulta e baixa relatórios). O front manda a conta escolhida no cabeçalho x-conta.
const crypto = require('crypto');
const { gerarEscala, estadoAnterior, SETORES, OCORRENCIAS, COD_NOME, DIAS, UFS, feriado, somaDias, gruposDaUnidade, domingoSemanasDe, diasFeriadoFechado, diasFeriadoAberto, configFeriados, textoPlanilha, ehCiclo, INICIO_5X2, domingoSemanasPessoa, horasRelogio, ehFuncaoGenerica, turnosComoCriticas } = require('./public/scheduler.js');
// dia em que a 5x2 passa a valer (nova lei, 16/12/2026): semana inteira antes é 6x1. ESCALA_INICIO='' desliga (testes).
const INICIO = process.env.ESCALA_INICIO ?? INICIO_5X2;

const Cadastro = require('./public/cadastro.js');
const TIPOS = Object.keys(OCORRENCIAS);
const COD_AUSENCIA = new Set([...Object.values(OCORRENCIAS).map(o => o.cod).filter(Boolean), 'B']);
const dataValida = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(Date.parse(v)) ? String(v) : null;
const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // horário de Brasília
const PAPEL_NOME = { dono: 'Dono', gestor: 'Gestor', contador: 'Contador' };

const { jornada } = require('./jornada.js');
module.exports = function gestao({ app, q, pool, erro, limpa, logado, limite, LIBERAR_TUDO, CHECKOUT_URL, CHECKOUTS = {}, criaLink, fila, modelo, APP_URL, rodapeSuporte, PCT_COMISSAO = 0, CUPOM_INDICACAO = '' }) {
  // ---------- conta e permissões ----------
  const naConta = erro(async (req, res, next) => {
    const cid = +req.get('x-conta') || req.u.id;
    if (cid === req.u.id) {
      req.conta = { id: req.u.id, papel: 'dono', liberado: req.u.acesso_liberado || LIBERAR_TUDO === '1', empresa: req.u.empresa,
        vencido: !!req.u.vencido, acesso_ate: req.u.acesso_ate, plano: req.u.plano };
      return next();
    }
    // acesso_liberado "efetivo": plano vencido (acesso_ate passou) conta como não liberado
    const { rows } = await q(`select m.papel, (u.acesso_liberado and (u.acesso_ate is null or u.acesso_ate > now())) acesso_liberado,
      (u.acesso_liberado and u.acesso_ate is not null and u.acesso_ate <= now()) vencido, u.acesso_ate, u.plano, u.empresa from membros m join usuarios u on u.id=m.conta_id
      where m.conta_id=$1 and m.usuario_id=$2`, [cid, req.u.id]);
    if (!rows[0]) return res.status(403).json({ erro: 'Você não tem acesso a esta empresa.', trocar_conta: true });
    const liberado = rows[0].papel === 'dono' ? req.u.acesso_liberado : rows[0].acesso_liberado; // empresa extra: vale o acesso de quem criou
    // empresa extra: o dono é membro da conta e vale o acesso (e o vencimento) de quem criou, que é o próprio req.u
    const donoDaExtra = rows[0].papel === 'dono';
    req.conta = { id: cid, papel: rows[0].papel, liberado: liberado || LIBERAR_TUDO === '1', empresa: rows[0].empresa,
      vencido: donoDaExtra ? !!req.u.vencido : rows[0].vencido, acesso_ate: donoDaExtra ? req.u.acesso_ate : rows[0].acesso_ate, plano: donoDaExtra ? req.u.plano : rows[0].plano };
    next();
  });
  const edita = (req, res, next) => req.conta.papel === 'contador'
    ? res.status(403).json({ erro: 'Seu acesso é de consulta. Peça ao dono da empresa para fazer essa alteração.' }) : next();
  const soDono = (req, res, next) => req.conta.papel === 'dono'
    ? next() : res.status(403).json({ erro: 'Só o dono da empresa pode gerenciar os acessos.' });
  // resposta quando o plano não está ativo: o app mostra a tela calma de renovação (vencido) ou de liberar o acesso
  const avisoPlano = req => ({
    vencido: !!req.conta.vencido, acesso_ate: req.conta.acesso_ate || null, plano: req.conta.plano || null,
    checkout: CHECKOUTS[req.conta.plano === 'mensal' ? 'mensal' : 'anual'] || CHECKOUT_URL, checkouts: CHECKOUTS });
  const semAcesso = req => ({
    erro: req.conta.vencido ? 'O plano desta empresa venceu. Renove para voltar a gerar e ajustar escalas. Tudo o que você já fez continua salvo.'
      : 'O acesso desta empresa ainda não foi liberado. Conclua o pagamento para gerar escalas.',
    ...avisoPlano(req) });
  const pago = (req, res, next) => req.conta.liberado
    ? next() : res.status(402).json(semAcesso(req));
  const L = [logado, naConta], LE = [logado, naConta, edita];
  const { notificar } = require('./notificacoes.js')({ app, q, erro, L });
  const foto = require('./foto.js')({ app, q, erro, logado });
  // dados da empresa pelo CNPJ (cadastro): Receita Federal via BrasilAPI, com CNPJ.ws de reserva; guarda 24h em memória
  const Cnpj = require('./cnpj.js'), cnpjs = new Map();
  app.get('/api/cnpj/:cnpj', logado, limite(40), erro(async (req, res) => {
    const cnpj = Cadastro.soCnpj(req.params.cnpj);
    if (!Cadastro.cnpjValido(cnpj)) return res.status(400).json({ erro: 'Esse CNPJ não confere.' });
    const c = cnpjs.get(cnpj);
    if (c && Date.now() - c.em < 864e5) return res.json(c.dados);
    const dados = await Cnpj.buscaCnpj(cnpj);
    if (!dados) return res.status(404).json({ erro: 'Não encontramos os dados deste CNPJ.' }); // não guarda: pode ter sido uma queda das fontes
    if (cnpjs.size > 5000) cnpjs.clear();
    cnpjs.set(cnpj, { em: Date.now(), dados });
    res.json(dados);
  }));
  const br = d => d.split('-').reverse().slice(0, 2).join('/');

  const minhaEquipe = erro(async (req, res, next) => {
    const { rows } = await q('select * from equipes where id=$1 and usuario_id=$2', [+req.params.id || 0, req.conta.id]);
    if (!rows[0]) return res.status(404).json({ erro: 'Unidade não encontrada.' });
    req.equipe = rows[0]; next();
  });
  const auditar = (req, acao) => q('insert into auditoria (conta_id, usuario_id, acao) values ($1,$2,$3)', [req.conta.id, req.u.id, String(acao).slice(0, 300)])
    .catch(e => console.error('auditoria:', e.message));
  // setores da unidade (mínimo por setor; tabela própria em db/setores.sql)
  const Setores = require('./setores.js');
  const setores = Setores({ app, q, erro, L, LE, minhaEquipe, auditar });
  const logo = require('./logo.js')({ app, q, erro, L, LE, soDono, auditar, minhaEquipe });

  // ---------- ocorrências na escala ----------
  // ocorrências de dia inteiro dos funcionários no período [de, ate]
  async function ocorrenciasDe(ids, de, ate) {
    if (!ids.length) return [];
    const { rows } = await q(`select o.id, o.funcionario_id, o.tipo, o.inicio, o.fim,
        exists(select 1 from ocorrencias b where b.vinculo = o.id and b.tipo = 'banco_horas') as banco from ocorrencias o
      where o.funcionario_id = any($1) and o.tipo <> 'banco_horas' and o.inicio <= $3 and o.fim >= $2`, [ids, de, ate]);
    return rows;
  }
  // mapa "funcionarioId|data" -> código
  function mapaOcorrencias(ocs) {
    const m = new Map();
    for (const o of ocs) {
      const cod = o.tipo === 'folga_extra' && o.banco ? 'B' : OCORRENCIAS[o.tipo]?.cod;
      if (!cod) continue;
      // folga extra num feriado nacional (ex.: Natal) é a folga do feriado: aparece como F, não FX
      for (let d = o.inicio; d <= o.fim; d = somaDias(d, 1)) m.set(o.funcionario_id + '|' + d, cod === 'E' && feriado(d) ? 'F' : cod);
    }
    return m;
  }
  // aplica as ocorrências atuais sobre a escala salva (uma ocorrência lançada depois aparece na hora)
  function sobrepor(escala, mapa) {
    const dados = escala.dados.map((sem, s) => sem.map((dias, f) => dias.map((c, d) => {
      const fid = escala.funcionarios[f]?.id, data = somaDias(escala.inicio, s * 7 + d);
      const oc = fid && mapa.get(fid + '|' + data);
      if (oc && escala.abertos[d]) return oc;
      // ocorrência apagada: o certo é regenerar (o DELETE /api/ocorrencias já regenera no
      // servidor). Este 'T' só vale como último recurso, quando a regeneração não foi possível
      // (ex.: mês fechado) — nesse caso o dia volta a aparecer como trabalho até reabrir.
      return COD_AUSENCIA.has(c) ? 'T' : c; // ocorrência apagada: volta a trabalhar
    })));
    return { ...escala, dados };
  }
  // "08:00–14:00" quando a pessoa tem entrada e saída no cadastro (meio período, turno)
  // dias com horário diferente (ex.: sábado 08:00–12:00) entram depois: "08:00–17:00 · Sáb 08:00–12:00"
  const DIA_CURTO = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const horariosDe = f => { const h = f?.horarios_dia || {}, o = {};
    for (let d = 0; d < 7; d++) { const x = h[d]; if (x && x.entrada && x.saida) o[d] = `${x.entrada}–${x.saida}`; }
    return Object.keys(o).length ? o : null; };
  // horário só de uma data: {"2026-12-24": "08:00–14:00"}
  const datasDe = f => { const h = f?.horarios_data || {}, o = {}; for (const [d, x] of Object.entries(h)) if (x?.entrada && x?.saida) o[d] = `${x.entrada}–${x.saida}`; return Object.keys(o).length ? o : null; };
  const horarioDe = f => { if (!f) return null; const base = f.entrada && f.saida ? `${f.entrada}–${f.saida}` : null, h = horariosDe(f);
    const extra = h ? Object.entries(h).map(([d, t]) => `${DIA_CURTO[d]} ${t}`).join(' · ') : '';
    return [base, extra].filter(Boolean).join(' · ') || null; };
  async function escalasComOcorrencias(escalas) {
    if (!escalas.length) return escalas;
    const ids = [...new Set(escalas.flatMap(e => e.funcionarios.map(f => f.id)))];
    const de = escalas.reduce((a, e) => (e.inicio < a ? e.inicio : a), escalas[0].inicio);
    const ate = escalas.reduce((a, e) => { const f = somaDias(e.inicio, e.semanas * 7 - 1); return f > a ? f : a; }, de);
    const [mapa, { rows: hs }] = await Promise.all([ocorrenciasDe(ids, de, ate).then(mapaOcorrencias),
      q('select id, nome, cargo, entrada, saida, horarios_dia, horarios_data, regime, confianca, prestador, so_fds, oculto from funcionarios where id = any($1)', [ids])]);
    // nome e cargo de hoje: trocar "Caixa 1" pelo nome da pessoa vale também na escala já salva
    const vivo = new Map(hs.map(h => [h.id, h]));
    return escalas.map(e => { const s = sobrepor(e, mapa); return { ...s, funcionarios: s.funcionarios.map(f => { const v = vivo.get(f.id);
      return { ...f, ...(v && { nome: v.nome, cargo: v.cargo, regime: v.regime || '5x2', confianca: !!v.confianca, prestador: !!v.prestador, soFds: !!v.so_fds, oculto: !!v.oculto }), horario: horarioDe(v), horarios: horariosDe(v), horarios_datas: datasDe(v), hora_base: v?.entrada && v?.saida ? `${v.entrada}–${v.saida}` : null }; }) }; });
  }

  // ---------- conta: empresas que a pessoa acessa ----------
  app.get('/api/contas', logado, erro(async (req, res) => {
    const { rows } = await q(`select m.conta_id id, coalesce(u.empresa, u.nome) empresa, m.papel from membros m
      join usuarios u on u.id=m.conta_id where m.usuario_id=$1 order by u.empresa`, [req.u.id]);
    res.json([{ id: req.u.id, empresa: req.u.empresa || req.u.nome, papel: 'dono' }, ...rows]);
  }));
  app.get('/api/conta', L, erro(async (req, res) => {
    const [c, logo_em] = await Promise.all([configDe(req.conta.id), logo.logoEm(req.conta.id).catch(() => null)]);
    res.json({ ...req.conta, logo_em, papel_nome: PAPEL_NOME[req.conta.papel], ctx: ctxFeriados(c), porte: c.porte || null, uf: c.uf || null,
      segmento: c.segmento || null, cadastro_ok: !!c.cadastro_em, unidades_qtd: c.unidades_qtd || null, unidades_nomes: c.unidades_nomes || [], unidades_cnpj: c.unidades_cnpj || [], unidades_end: c.unidades_end || [], cor_marca: c.cor_marca || null, cor_folga: c.cor_folga || null });
  }));

  // ---------- equipes ----------
  function validaEquipe(b) {
    const setor = SETORES[b.setor] ? b.setor : 'outro';
    const abertos = Array.isArray(b.abertos) && b.abertos.length === 7 ? b.abertos.map(x => (x ? 1 : 0)) : SETORES[setor].abertos;
    const minimo = Array.isArray(b.minimo) && b.minimo.length === 7 ? b.minimo.map(x => Math.max(0, Math.min(200, Math.round(+x) || 0))) : SETORES[setor].minimo;
    const horas_dia = Math.max(1, Math.min(12, Math.round((horasRelogio(b.horas_dia ?? 8) || 8) * 60) / 60));
    const hora = v => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? String(v) : null);
    const abre = hora(b.abre) || SETORES[setor].abre, fecha = hora(b.fecha) || SETORES[setor].fecha;
    // função que não pode faltar: vem do segmento e a empresa ajusta o mínimo por dia
    const base = Array.isArray(b.criticas) ? b.criticas : SETORES[setor].criticas;
    const criticas = base.slice(0, 10).map(c => ({ nome: limpa(c?.nome, 40), chave: limpa(c?.chave, 20).toLowerCase(), ...(limpa(c?.cargo, 60) && { cargo: limpa(c.cargo, 60) }),
      minimo: Array.isArray(c?.minimo) && c.minimo.length === 7 ? c.minimo.map((x, d) => abertos[d] ? Math.max(0, Math.min(50, Math.round(+x) || 0)) : 0) : [0, 0, 0, 0, 0, 0, 0],
      explica: limpa(c?.explica, 300) })).filter(c => c.nome && c.chave && !ehFuncaoGenerica(c));
    // turnos da unidade (manhã, tarde, noite, plantão dia/noite): cada um com horário e mínimo de pessoas por dia
    const usados = new Set();
    const turnos = (Array.isArray(b.turnos) ? b.turnos : []).slice(0, 6).map((t, i) => {
      let id = limpa(t?.id, 20).toLowerCase().replace(/[^a-z0-9_-]/g, '') || 't' + (i + 1);
      while (usados.has(id)) id += 'x'; usados.add(id);
      const ini = hora(t?.inicio), fim = hora(t?.fim);
      return { id, nome: limpa(t?.nome, 30), inicio: ini, fim, minimo: Array.isArray(t?.minimo) && t.minimo.length === 7 ? t.minimo.map((x, d) => abertos[d] ? Math.max(0, Math.min(50, Math.round(+x) || 0)) : 0) : abertos.map(a => (a ? 1 : 0)) };
    }).filter(t => t.nome && t.inicio && t.fim && t.inicio !== t.fim);
    // jornada e folgas de cada função, como o dono respondeu no primeiro acesso
    const funcoes = (Array.isArray(b.funcoes) ? b.funcoes : []).slice(0, 20).map(f => ({
      nome: limpa(f?.nome, 60), n: Math.max(0, Math.min(200, Math.round(+f?.n) || 0)), dias: Math.max(1, Math.min(5, Math.round(+f?.dias) || 5)),
      entrada: hora(f?.entrada), saida: hora(f?.saida), intervalo: Math.max(0, Math.min(240, Math.round(+f?.intervalo) || 0)),
      folga: { modo: ['rodizio', 'preferidos', 'fixa'].includes(f?.folga?.modo) ? f.folga.modo : 'rodizio', dias: fixosDias(f?.folga?.dias) },
      minimo: Math.max(0, Math.min(50, Math.round(+f?.minimo) || 0)), critica: !!f?.critica })).filter(f => f.nome);
    const cnpj = Cadastro.soCnpj(b.cnpj || ''), ufU = String(b.uf || '').toUpperCase();
    // onde fica a unidade (vazio = o endereço da empresa); o estado daqui manda nos feriados estaduais da unidade
    const local = { cep: String(b.cep || '').replace(/\D/g, '').slice(0, 8) || null, uf: UFS.includes(ufU) ? ufU : null, cidade: limpa(b.cidade, 80) || null, endereco: limpa(b.endereco, 160) || null };
    return { ...local, modelo: b.modelo === '6x1' ? '6x1' : '5x2', folgas_separadas: !!b.folgas_separadas, cnpj: cnpj.length === 14 && Cadastro.cnpjValido(cnpj) ? cnpj : null, nome: limpa(b.nome, 80) || SETORES[setor].nome, setor, abertos, minimo, horas_dia, abre, fecha, criticas, turnos, funcoes, feriados_config: validaFeriados(b.feriados_config) };
  }
  // feriados da unidade: datas em que abre, datas tratadas como dia normal e feriados a mais (ex.: padroeiro do bairro)
  function validaFeriados(v) {
    v = v && typeof v === 'object' ? v : {};
    const datas = l => [...new Set((Array.isArray(l) ? l : []).map(dataValida).filter(Boolean))].sort().slice(-400);
    const extras = (Array.isArray(v.extras) ? v.extras : []).map(x => ({ data: dataValida(x?.data), nome: limpa(x?.nome, 60) || 'Feriado' }))
      .filter(x => x.data).filter((x, i, l) => l.findIndex(y => y.data === x.data) === i).sort((a, b) => a.data < b.data ? -1 : 1).slice(-200);
    return { abre: datas(v.abre), fecha: datas(v.fecha), removidos: datas(v.removidos), extras, ...(['abre', 'fecha'].includes(v.padrao) && { padrao: v.padrao }) };
  }
  const fixosDias = v => [...new Set((Array.isArray(v) ? v : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d < 7))].slice(0, 6);
  app.get('/api/equipes', L, erro(async (req, res) => {
    const { rows } = await q(`select e.*, (select count(*)::int from funcionarios f where f.equipe_id=e.id and f.ativo) total,
      (select l.em from equipe_logo l where l.equipe_id=e.id) logo_em,
      (select max(criado_em) from escalas s where s.equipe_id=e.id) ultima,
      (e.link_token is not null or exists (select 1 from escalas s where s.equipe_id=e.id and s.inicio <= current_date)
        or exists (select 1 from empresa_config c where c.conta_id=e.usuario_id and c.escala_enviada_em is not null)) publicada
      from equipes e where usuario_id=$1 order by e.id`, [req.conta.id]);
    res.json(rows);
  }));
  app.post('/api/equipes', LE, erro(async (req, res) => {
    const e = validaEquipe(req.body || {});
    const { rows: n } = await q('select count(*)::int c from equipes where usuario_id=$1', [req.conta.id]);
    if (n[0].c >= 300) return res.status(400).json({ erro: 'Limite de 300 unidades por empresa. Crie outra empresa em Mais.' });
    const { rows } = await q('insert into equipes (usuario_id, nome, setor, abertos, minimo, horas_dia, abre, fecha, criticas, feriados_config, funcoes, cep, uf, cidade, endereco, turnos) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning *',
      [req.conta.id, e.nome, e.setor, JSON.stringify(e.abertos), JSON.stringify(e.minimo), e.horas_dia, e.abre, e.fecha, JSON.stringify(e.criticas), JSON.stringify(e.feriados_config), JSON.stringify(e.funcoes), e.cep, e.uf, e.cidade, e.endereco, JSON.stringify(e.turnos)]);
    auditar(req, `Criou a unidade ${e.nome}`);
    res.json(rows[0]);
  }));
  // Colaboradores › Funções: a lista de funções da unidade; renomear muda a função de quem já tem, remover deixa a pessoa sem função
  app.put('/api/equipes/:id/funcoes', LE, minhaEquipe, erro(async (req, res) => {
    const b = req.body || {}, antes = Array.isArray(req.equipe.funcoes) ? req.equipe.funcoes : [];
    const nomes = [...new Set((Array.isArray(b.nomes) ? b.nomes : []).map(n => limpa(n, 60)).filter(Boolean))].slice(0, 30);
    const de = limpa(b.renomear?.de, 60), para = limpa(b.renomear?.para, 60);
    // mantém jornada e folgas já combinadas de cada função (renomeada leva junto)
    const funcoes = nomes.map(n => ({ ...(antes.find(f => f.nome === n) || (de && n === para && antes.find(f => f.nome === de)) || { n: 0 }), nome: n }));
    // a função que não pode faltar (criticas) acompanha: renomeada troca o nome, removida sai da exigência
    const removida = limpa(b.remover, 60), mesma = (c, n) => (c.cargo || c.nome) === n;
    const criticas = (Array.isArray(req.equipe.criticas) ? req.equipe.criticas : [])
      .filter(c => !(removida && mesma(c, removida)))
      .map(c => de && para && de !== para && mesma(c, de) ? { ...c, nome: para, cargo: para } : c);
    const e = validaEquipe({ ...req.equipe, funcoes, criticas });
    await q('update equipes set funcoes=$1, criticas=$2 where id=$3', [JSON.stringify(e.funcoes), JSON.stringify(e.criticas), req.equipe.id]);
    if (de && para && de !== para) await q('update funcionarios set cargo=$1 where equipe_id=$2 and cargo=$3', [para, req.equipe.id, de]);
    if (removida) await q("update funcionarios set cargo='' where equipe_id=$1 and cargo=$2", [req.equipe.id, removida]);
    auditar(req, de && para ? `Renomeou a função ${de} para ${para}` : removida ? `Removeu a função ${removida}` : 'Alterou as funções da unidade');
    const { rows } = await q('select * from equipes where id=$1', [req.equipe.id]);
    res.json(rows[0]);
  }));
  app.put('/api/equipes/:id', LE, minhaEquipe, erro(async (req, res) => {
    const cb = Cadastro.soCnpj(req.body?.cnpj || '');
    if (cb && !(cb.length === 14 && Cadastro.cnpjValido(cb))) return res.status(400).json({ erro: 'Esse CNPJ não confere. Veja se algum número ficou trocado.' });
    const e = validaEquipe({ ...req.equipe, ...req.body });
    const { rows } = await q('update equipes set nome=$1, setor=$2, abertos=$3, minimo=$4, horas_dia=$5, abre=$6, fecha=$7, criticas=$8, feriados_config=$9, funcoes=$10, cnpj=$12, folgas_separadas=$13, cep=$14, uf=$15, cidade=$16, endereco=$17, modelo=$18, turnos=$19 where id=$11 returning *',
      [e.nome, e.setor, JSON.stringify(e.abertos), JSON.stringify(e.minimo), e.horas_dia, e.abre, e.fecha, JSON.stringify(e.criticas), JSON.stringify(e.feriados_config), JSON.stringify(e.funcoes), req.equipe.id, e.cnpj, e.folgas_separadas, e.cep, e.uf, e.cidade, e.endereco, e.modelo, JSON.stringify(e.turnos)]);
    // quem está num turno leva o horário dele; turno apagado solta as pessoas
    await q("update funcionarios set turno=null where equipe_id=$1 and turno is not null and not (turno = any($2::text[]))", [req.equipe.id, e.turnos.map(t => t.id)]);
    for (const t of e.turnos) await q('update funcionarios set entrada=$3, saida=$4 where equipe_id=$1 and turno=$2 and (entrada is distinct from $3 or saida is distinct from $4)', [req.equipe.id, t.id, t.inicio, t.fim]);
    auditar(req, `Alterou o funcionamento da unidade ${e.nome}`);
    res.json(rows[0]);
  }));
  app.delete('/api/equipes/:id', LE, minhaEquipe, erro(async (req, res) => {
    await q('delete from equipes where id=$1', [req.equipe.id]);
    auditar(req, `Excluiu a unidade ${req.equipe.nome}`);
    res.json({ ok: true });
  }));

  // ---------- funcionários ----------
  const fixos = v => [...new Set((Array.isArray(v) ? v : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d < 7))].slice(0, 2);
  const sexoValido = v => (['F', 'M'].includes(String(v || '').toUpperCase()) ? String(v).toUpperCase() : null);
  const horaFunc = v => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? String(v) : null);
  // CPF: só os 11 números; salário: número com 2 casas (vem do campo editável em "Seus materiais")
  const cpfLimpo = v => { const d = String(v || '').replace(/\D/g, ''); return d.length === 11 ? d : null; };
  const salarioNum = v => { if (v == null || v === '') return null; let t = String(v).replace(/[^\d.,-]/g, ''); if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.'); const n = Math.round(+t * 100) / 100; return Number.isFinite(n) && n > 0 && n <= 10000000 ? n : null; };
  const dadosFunc = f => ({
    nome: limpa(f.nome, 60), cargo: limpa(f.cargo, 60), folga_fixa: fixos(f.folga_fixa),
    // folga preferida ("prefiro folgar"): dias de preferência, nunca os mesmos da folga fixa
    folga_pref: fixosDias(f.folga_pref).filter(d => !fixos(f.folga_fixa).includes(d)),
    dias_semana: Math.max(1, Math.min(f.confianca || f.prestador ? 6 : 5, Math.round(+f.dias_semana) || 5)), confianca: !!f.confianca,
    prestador: !!f.prestador, so_fds: !!f.so_fds,
    matricula: limpa(f.matricula, 30) || null, admissao: dataValida(f.admissao), telefone: limpa(f.telefone, 20).replace(/\D/g, '') || null,
    cpf: cpfLimpo(f.cpf), salario_mensal: salarioNum(f.salario_mensal),
    sexo: sexoValido(f.sexo), entrada: horaFunc(f.entrada), saida: horaFunc(f.saida),
    horarios_dia: (() => { const o = {}; const h = f.horarios_dia && typeof f.horarios_dia === 'object' ? f.horarios_dia : {};
      for (let d = 0; d < 7; d++) { const x = h[d]; const e = horaFunc(x?.entrada), s = horaFunc(x?.saida); if (e && s) o[d] = { entrada: e, saida: s }; }
      return Object.keys(o).length ? o : null; })(),
    intervalo_min: f.intervalo_min == null || f.intervalo_min === '' ? null : Math.max(0, Math.min(240, Math.round(+f.intervalo_min) || 0)),
    regime: ehCiclo(f.regime) ? f.regime : '5x2', plantao_inicio: ehCiclo(f.regime) ? dataValida(f.plantao_inicio) || hojeBR() : null,
    folga_alterna: (() => { const a = f.folga_alterna; if (ehCiclo(f.regime) || !a || typeof a !== 'object') return null;
      const dias = fixos(a.dias).filter(d => !fixos(f.folga_fixa).includes(d)); return dias.length && fixos(f.folga_fixa).length ? { dias, par: +a.par === 1 ? 1 : 0 } : null; })(),
    fds_alterna: !ehCiclo(f.regime) && (f.fds_alterna === 0 || f.fds_alterna === 1 || f.fds_alterna === '0' || f.fds_alterna === '1') ? +f.fds_alterna : null,
  });
  app.get('/api/equipes/:id/funcionarios', L, minhaEquipe, erro(async (req, res) => {
    const { rows } = await q('select * from funcionarios where equipe_id=$1 and ativo order by por_ultimo, nome', [req.equipe.id]);
    res.json(rows);
  }));
  app.get('/api/funcionarios', L, erro(async (req, res) => {
    const { rows } = await q(`select f.id, f.nome, f.cargo, f.matricula, e.id equipe_id, e.nome equipe from funcionarios f
      join equipes e on e.id=f.equipe_id where e.usuario_id=$1 and f.ativo order by e.nome, f.nome`, [req.conta.id]);
    res.json(rows);
  }));
  app.post('/api/equipes/:id/funcionarios', LE, minhaEquipe, erro(async (req, res) => {
    const lista = (Array.isArray(req.body) ? req.body : [req.body]).filter(f => limpa(f?.nome));
    if (!lista.length) return res.status(400).json({ erro: 'Informe o nome do funcionário.' });
    const { rows: n } = await q('select count(*)::int c from funcionarios where equipe_id=$1 and ativo', [req.equipe.id]);
    if (n[0].c + lista.length > 200) return res.status(400).json({ erro: 'Limite de 200 funcionários por equipe.' });
    const { rows } = await q(`insert into funcionarios (equipe_id, nome, cargo, folga_fixa, folga_pref, dias_semana, matricula, admissao, telefone, sexo, cpf, salario_mensal)
      select $1, x.nome, x.cargo, x.folga_fixa, x.folga_pref, x.dias_semana, x.matricula, x.admissao, x.telefone, x.sexo, x.cpf, x.salario_mensal
      from jsonb_to_recordset($2::jsonb) as x(nome text, cargo text, folga_fixa jsonb, folga_pref jsonb, dias_semana int, matricula text, admissao date, telefone text, sexo text, cpf text, salario_mensal numeric) returning *`,
    [req.equipe.id, JSON.stringify(lista.map(dadosFunc))]);
    auditar(req, `Cadastrou ${rows.length === 1 ? rows[0].nome : rows.length + ' funcionários'} em ${req.equipe.nome}`);
    res.json(rows);
  }));
  // turno da pessoa (manhã, tarde, noite...): copia o horário do turno para a entrada/saída dela. Sem turno_id volta ao horário da unidade.
  app.put('/api/funcionarios/:fid/turno', LE, erro(async (req, res) => {
    const { rows: fr } = await q(`select f.id, f.nome, f.equipe_id, e.turnos from funcionarios f join equipes e on e.id=f.equipe_id where f.id=$1 and e.usuario_id=$2 and f.ativo`, [+req.params.fid || 0, req.conta.id]);
    if (!fr[0]) return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    const id = req.body?.turno_id ? String(req.body.turno_id) : null;
    const t = id ? (fr[0].turnos || []).find(x => x.id === id) : null;
    if (id && !t) return res.status(400).json({ erro: 'Esse turno não existe nesta unidade.' });
    const { rows } = await q('update funcionarios set turno=$2, entrada=$3, saida=$4 where id=$1 returning *', [fr[0].id, t ? t.id : null, t ? t.inicio : null, t ? t.fim : null]);
    auditar(req, t ? `Colocou ${fr[0].nome} no turno ${t.nome}` : `Tirou ${fr[0].nome} do turno`);
    res.json(rows[0]);
  }));
  // põe as linhas das escalas da unidade na ordem do cadastro (por último, depois o nome). Não refaz nada:
  // permuta funcionarios, as linhas de dados e o índice dos ajustes; trocas à mão (overrides) são por id.
  async function reordenarEscalas(equipeId) {
    const { rows: ordem } = await q('select id from funcionarios where equipe_id=$1 and ativo order by por_ultimo, nome', [equipeId]);
    const pos = new Map(ordem.map((r, i) => [r.id, i]));
    const client = await pool.connect();
    try {
      await client.query('begin');
      const { rows } = await client.query('select id, funcionarios, dados, ajustes from escalas where equipe_id=$1 for update', [equipeId]);
      for (const e of rows) {
        const fs = Array.isArray(e.funcionarios) ? e.funcionarios : [];
        const idx = fs.map((_, i) => i).sort((a, b) => (pos.get(fs[a]?.id) ?? 1e6 + a) - (pos.get(fs[b]?.id) ?? 1e6 + b));
        if (idx.every((v, i) => v === i)) continue;
        const novoDe = new Map(idx.map((v, i) => [v, i]));
        const dados = (e.dados || []).map(sem => idx.map(i => sem[i]));
        const ajustes = (Array.isArray(e.ajustes) ? e.ajustes : []).map(a => Number.isInteger(a.funcionario) && novoDe.has(a.funcionario) ? { ...a, funcionario: novoDe.get(a.funcionario) } : a);
        await client.query('update escalas set funcionarios=$1, dados=$2, ajustes=$3 where id=$4', [JSON.stringify(idx.map(i => fs[i])), JSON.stringify(dados), JSON.stringify(ajustes), e.id]);
      }
      await client.query('commit');
    } catch (err) { await client.query('rollback').catch(() => {}); throw err; } finally { client.release(); }
  }
  // ---------- mover colaborador para outra unidade (da mesma empresa ou de outra empresa que a pessoa administra) ----------
  // unidades para onde dá para mover: as da empresa aberta e as das empresas em que quem está logado é dono ou gestor
  const destinosSql = `select e.id, e.nome, e.usuario_id conta_id, coalesce(u.empresa, c.razao_social, u.nome) empresa
    from equipes e join usuarios u on u.id=e.usuario_id left join empresa_config c on c.conta_id=e.usuario_id
    where e.usuario_id=$1 or e.usuario_id=$2 or e.usuario_id in (select conta_id from membros where usuario_id=$2 and papel in ('dono','gestor'))`;
  app.get('/api/funcionarios/:fid/destinos', LE, erro(async (req, res) => {
    const { rows: fr } = await q('select f.equipe_id from funcionarios f join equipes e on e.id=f.equipe_id where f.id=$1 and e.usuario_id=$2', [+req.params.fid || 0, req.conta.id]);
    if (!fr[0]) return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    const { rows } = await q(destinosSql + ' order by (e.usuario_id=$1) desc, empresa, e.nome', [req.conta.id, req.u.id]);
    res.json(rows.filter(r => r.id !== fr[0].equipe_id).map(r => ({ ...r, mesma_empresa: r.conta_id === req.conta.id })));
  }));
  app.post('/api/funcionarios/:fid/mover', LE, limite(30), erro(async (req, res) => {
    const b = req.body || {};
    const { rows: fr } = await q(`select f.*, e.nome equipe_nome from funcionarios f join equipes e on e.id=f.equipe_id where f.id=$1 and e.usuario_id=$2 and f.ativo`, [+req.params.fid || 0, req.conta.id]);
    if (!fr[0]) return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    const { rows: ds } = await q(`select * from (${destinosSql}) x where x.id=$3`, [req.conta.id, req.u.id, +b.equipe_id || 0]);
    if (!ds[0]) return res.status(404).json({ erro: 'Unidade não encontrada.' });
    if (ds[0].id === fr[0].equipe_id) return res.status(400).json({ erro: 'Já está nesta unidade.' });
    const { rows: [orig] } = await q('select * from equipes where id=$1', [fr[0].equipe_id]);
    const { rows: [dest] } = await q('select * from equipes where id=$1', [ds[0].id]);
    // o setor é da unidade antiga: na nova a pessoa fica sem setor
    await q('update funcionarios set equipe_id=$2, setor_id=null where id=$1', [fr[0].id, dest.id]);
    // as trocas à mão dessa pessoa nas escalas da unidade antiga não valem mais
    const h = hojeBR(), seg = somaDias(h, -((new Date(h + 'T12:00:00Z').getUTCDay() + 6) % 7));
    await q(`update escalas set overrides = coalesce((select jsonb_agg(o) from jsonb_array_elements(overrides) o where (o->>'fid')::int <> $1), '[]'::jsonb)
      where equipe_id=$2 and inicio + semanas * 7 > $3::date and exists (select 1 from jsonb_array_elements(overrides) o where (o->>'fid')::int = $1)`, [fr[0].id, orig.id, seg]);
    // refaz as duas unidades: já nesta semana (agora) ou a partir da semana que vem; o que não der (mês fechado, plano) fica com o botão Refazer
    const de = b.agora === false ? somaDias(seg, 7) : seg, avisos = [];
    const reqDest = { ...req, conta: { ...req.conta, id: dest.usuario_id } };
    if (req.conta.liberado) for (const [r, eq] of [[req, orig], [reqDest, dest]]) {
      try { await gerarParaEquipe(r, eq, de, 4); }
      catch (e) { if (!e.status) throw e; if (e.status !== 400) avisos.push(`${eq.nome}: ${e.message}`); }
    }
    auditar(req, `Moveu ${fr[0].nome} de ${orig.nome} para ${dest.nome}`);
    if (dest.usuario_id !== req.conta.id) auditar(reqDest, `Recebeu ${fr[0].nome} de ${orig.nome}`);
    res.json({ ok: true, de, para: { id: dest.id, nome: dest.nome, conta_id: dest.usuario_id }, aviso: avisos.join(' ') || null });
  }));
  // horário de um dia mudado na escala: só naquela data, ou em todo dia da semana igual (vira horarios_dia).
  // entrada/saída vazias = volta ao horário normal daquele dia
  app.put('/api/funcionarios/:fid/horario-dia', LE, erro(async (req, res) => {
    const b = req.body || {}, data = dataValida(b.data);
    if (!data) return res.status(400).json({ erro: 'Data inválida.' });
    const hora = v => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? String(v) : null);
    const ent = hora(b.entrada), sai = hora(b.saida), limpar = !b.entrada && !b.saida;
    if (!limpar && (!ent || !sai)) return res.status(400).json({ erro: 'Informe a entrada e a saída.' });
    if (!limpar && ent === sai) return res.status(400).json({ erro: 'A entrada e a saída não podem ser iguais.' });
    const { rows: fr } = await q(`select f.id, f.horarios_dia, f.horarios_data from funcionarios f join equipes e on e.id=f.equipe_id where f.id=$1 and e.usuario_id=$2 and f.ativo`, [+req.params.fid || 0, req.conta.id]);
    if (!fr[0]) return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    const travado = await mesFechadoEntre(req.conta.id, data, data);
    if (travado) return res.status(409).json({ erro: erroFechado(travado) });
    const dias = { ...(fr[0].horarios_dia || {}) }, datas = {};
    // só guarda as datas dos últimos 120 dias em diante
    const corte = somaDias(hojeBR(), -120);
    for (const [d, x] of Object.entries(fr[0].horarios_data || {})) if (d >= corte) datas[d] = x;
    const dow = (new Date(data + 'T12:00:00Z').getUTCDay() + 6) % 7;
    if (b.todo) { delete datas[data]; if (limpar) delete dias[dow]; else dias[dow] = { entrada: ent, saida: sai }; }
    else if (limpar) delete datas[data];
    else datas[data] = { entrada: ent, saida: sai };
    const { rows } = await q('update funcionarios set horarios_dia=$2, horarios_data=$3 where id=$1 returning *', [fr[0].id,
      Object.keys(dias).length ? JSON.stringify(dias) : null, Object.keys(datas).length ? JSON.stringify(datas) : null]);
    res.json(rows[0]);
  }));
  // olhinho: esconde a pessoa da escala enviada (ela continua trabalhando e contando na cobertura)
  app.put('/api/funcionarios/:fid/oculto', LE, erro(async (req, res) => {
    const { rows } = await q(`update funcionarios f set oculto=$3 from equipes e where e.id=f.equipe_id and f.id=$1 and e.usuario_id=$2 returning f.id, f.nome, f.oculto`,
      [+req.params.fid || 0, req.conta.id, !!req.body?.oculto]);
    if (!rows[0]) return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    auditar(req, `${rows[0].oculto ? 'Escondeu' : 'Mostrou de novo'} ${rows[0].nome} na escala enviada`);
    res.json(rows[0]);
  }));
  app.put('/api/funcionarios/:fid', LE, erro(async (req, res) => {
    const b = req.body || {};
    if (!limpa(b.nome)) return res.status(400).json({ erro: 'Informe o nome do funcionário.' });
    if (b.cpf && String(b.cpf).replace(/\D/g, '').length !== 11) return res.status(400).json({ erro: 'O CPF precisa ter 11 números.' });
    if (b.salario_mensal !== undefined && b.salario_mensal !== '' && b.salario_mensal !== null && !(+b.salario_mensal > 0 && +b.salario_mensal <= 10000000)) return res.status(400).json({ erro: 'O salário mensal precisa ser um valor maior que zero.' });
    const f = dadosFunc(b);
    // folga fixa e folga preferida nunca dividem o mesmo dia: ao mudar uma, limpa o dia na outra.
    // Se o pedido só traz uma delas, usa o valor atual da outra (lido do banco) para filtrar.
    const { rows: atuais } = await q(`select f.folga_fixa, f.folga_pref, f.por_ultimo, f.nome from funcionarios f join equipes e on e.id=f.equipe_id
      where f.id=$1 and e.usuario_id=$2`, [+req.params.fid || 0, req.conta.id]);
    if (!atuais[0]) return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    const fixaAtual = fixos(atuais[0].folga_fixa), prefAtual = fixosDias(atuais[0].folga_pref), porUltimoAntes = !!atuais[0].por_ultimo, nomeAntes = atuais[0].nome;
    if ('folga_fixa' in b) f.folga_pref = ('folga_pref' in b ? f.folga_pref : prefAtual).filter(d => !f.folga_fixa.includes(d));
    else if ('folga_pref' in b) f.folga_pref = f.folga_pref.filter(d => !fixaAtual.includes(d));
    else f.folga_pref = prefAtual.filter(d => !fixaAtual.includes(d));
    // sexo e horário só mudam quando vêm no pedido (quem não manda, não apaga)
    const { rows } = await q(`update funcionarios f set nome=$1, cargo=$2, folga_fixa=$3, matricula=$4, admissao=$5, telefone=$6,
      sexo=case when $9 then $10 else f.sexo end, entrada=case when $11 then $12 else f.entrada end, saida=case when $11 then $13 else f.saida end,
      regime=case when $14 then $15 else f.regime end, plantao_inicio=case when $14 then $16::date else f.plantao_inicio end,
      intervalo_min=case when $17 then $18::int else f.intervalo_min end,
      folga_pref=case when $19 then $20::jsonb else f.folga_pref end, dias_semana=case when $21 then $22::int else f.dias_semana end,
      cpf=case when $23 then $24 else f.cpf end, salario_mensal=case when $25 then $26::numeric else f.salario_mensal end,
      fds_alterna=case when $27 then $28::smallint when $14 and $15 <> '5x2' then null else f.fds_alterna end,
      por_ultimo=case when $29 then $30 else f.por_ultimo end,
      sem_feriado=case when $31 then $32 else f.sem_feriado end,
      horarios_dia=case when $33 then $34::jsonb else f.horarios_dia end,
      confianca=case when $35 then $36 else f.confianca end,
      prestador=case when $37 then $38 else f.prestador end,
      so_fds=case when $39 then $40 else f.so_fds end,
      folga_alterna=case when $41 then $42::jsonb when $14 and $15 <> '5x2' then null else f.folga_alterna end,
      fora_banco=case when $43 then $44::boolean else f.fora_banco end
      from equipes e where f.id=$7 and f.equipe_id=e.id and e.usuario_id=$8 returning f.*`,
    [f.nome, f.cargo, JSON.stringify(f.folga_fixa), f.matricula, f.admissao, f.telefone, +req.params.fid || 0, req.conta.id,
      'sexo' in b, f.sexo, 'entrada' in b || 'saida' in b, f.entrada, f.saida, 'regime' in b, f.regime, f.plantao_inicio, 'intervalo_min' in b, f.intervalo_min,
      'folga_fixa' in b || 'folga_pref' in b, JSON.stringify(f.folga_pref), 'dias_semana' in b, f.dias_semana,
      'cpf' in b, f.cpf, 'salario_mensal' in b, f.salario_mensal, 'fds_alterna' in b, f.fds_alterna, 'por_ultimo' in b, !!b.por_ultimo, 'sem_feriado' in b, !!b.sem_feriado, 'horarios_dia' in b, f.horarios_dia ? JSON.stringify(f.horarios_dia) : null, 'confianca' in b, !!b.confianca, 'prestador' in b, !!b.prestador, 'so_fds' in b, !!b.so_fds, 'folga_alterna' in b, f.folga_alterna ? JSON.stringify(f.folga_alterna) : null, 'fora_banco' in b, b.fora_banco == null ? null : !!b.fora_banco]);
    if (!rows[0]) return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    // folga fixa nova é a decisão mais recente do dono: as trocas à mão dessa pessoa nas semanas que vêm saem,
    // senão o refazer reaplica a troca antiga (ex.: domingo de trabalho) por cima da folga fixa nova
    if ('folga_fixa' in b && [...f.folga_fixa].sort().join() !== [...fixaAtual].sort().join()) {
      const h = hojeBR(), prox = somaDias(h, 7 - ((new Date(h + 'T12:00:00Z').getUTCDay() + 6) % 7));
      await q(`update escalas set overrides = coalesce((select jsonb_agg(o) from jsonb_array_elements(overrides) o
          where not ((o->>'fid')::int = $1 and o->>'data' >= $2)), '[]'::jsonb)
        where equipe_id = $3 and exists (select 1 from jsonb_array_elements(overrides) o where (o->>'fid')::int = $1 and o->>'data' >= $2)`,
        [rows[0].id, prox, rows[0].equipe_id]);
    }
    // por último / nome novo: a ordem das escalas já salvas acompanha (só troca a posição das linhas, as folgas não mudam)
    if (('por_ultimo' in b && !!b.por_ultimo !== porUltimoAntes) || f.nome !== nomeAntes) await reordenarEscalas(rows[0].equipe_id);
    auditar(req, `Editou o cadastro de ${f.nome}`);
    res.json(rows[0]);
  }));
  app.delete('/api/funcionarios/:fid', LE, erro(async (req, res) => {
    const { rows } = await q(`update funcionarios f set ativo=false from equipes e where f.id=$1 and f.equipe_id=e.id and e.usuario_id=$2
      returning f.nome`, [+req.params.fid || 0, req.conta.id]);
    if (rows[0]) auditar(req, `Removeu ${rows[0].nome}`);
    res.json({ ok: true });
  }));
  // desfazer a remoção: o colaborador volta para a equipe
  app.post('/api/funcionarios/:fid/reativar', LE, erro(async (req, res) => {
    const { rows } = await q(`update funcionarios f set ativo=true from equipes e where f.id=$1 and f.equipe_id=e.id and e.usuario_id=$2
      returning f.*`, [+req.params.fid || 0, req.conta.id]);
    if (!rows[0]) return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    auditar(req, `Desfez a remoção de ${rows[0].nome}`);
    res.json(rows[0]);
  }));

  // ---------- escalas ----------
  const proximaSegunda = () => { const h = hojeBR(), dow = (new Date(h + 'T12:00:00Z').getUTCDay() + 6) % 7; return somaDias(h, dow === 0 ? 0 : 7 - dow); };
  // funções que não podem faltar + cada turno com o mínimo de gente (turno é uma exigência de cobertura por grupo)
  const criticasEfetivas = eq => [...(eq.criticas || []), ...turnosComoCriticas(eq.turnos || [], eq.abertos || [])];
  // gera e salva a escala da unidade (férias, atestados etc. já lançados entram no cálculo)
  // domingoLivre: ids de quem folga no domingo nesta geração (semana passada montada depois das seguintes, para
  // não emendar domingos trabalhados com a escala que já existe)
  async function gerarParaEquipe(req, equipe, inicio, semanas, domingoLivre) {
    const sets = await setores.daEquipe(equipe.id);
    const { rows: fs } = await q(`select id, nome, cargo, folga_fixa, folga_pref, dias_semana, setor_id, sexo, regime, to_char(plantao_inicio, 'YYYY-MM-DD') plantao, fds_alterna, sem_feriado, confianca, prestador, so_fds, turno, folga_alterna from funcionarios where equipe_id=$1 and ativo order by por_ultimo, nome`, [equipe.id]);
    if (!fs.length) { const e = new Error('Cadastre pelo menos uma pessoa antes de gerar a escala.'); e.status = 400; throw e; }
    const travado = await mesFechadoEntre(req.conta.id, inicio, somaDias(inicio, semanas * 7 - 1));
    if (travado) { const e = new Error(erroFechado(travado)); e.status = 409; throw e; }
    const mapa = mapaOcorrencias(await ocorrenciasDe(fs.map(f => f.id), inicio, somaDias(inicio, semanas * 7 - 1)));
    const ausencias = Array.from({ length: semanas }, (_, s) => fs.map(f => Array.from({ length: 7 }, (_, d) =>
      mapa.get(f.id + '|' + somaDias(inicio, s * 7 + d)) || null)));
    const grupos = [...gruposDaUnidade(fs, criticasEfetivas(equipe)), ...Setores.gruposDosSetores(fs, sets)];
    const fechadosFer = await feriadosFechadosDe(req.conta.id, equipe, inicio, semanas);
    // continua o rodízio da escala que cobre a semana anterior (domingos e dias seguidos de cada pessoa)
    const { rows: antes } = await q(`select inicio, funcionarios, abertos, dados from escalas where equipe_id=$1 and inicio < $2::date and inicio + semanas * 7 >= $2::date
      order by criado_em desc limit 10`, [equipe.id, inicio]);
    const ant = antes.find(e => diasEntre(e.inicio, inicio) % 7 === 0);
    const ds = domingoSemanasDe(equipe.setor);
    // semana montada para trás: o domingo de folga sai só para quem já teria domingos seguidos demais depois
    const anteriores = domingoLivre ? fs.map(f => ({ domingos: domingoLivre.has(f.id) ? domingoSemanasPessoa(f, ds) - 1 : 0, seguidos: 0 })) : ant ? estadoAnterior(ant, diasEntre(ant.inicio, inicio) / 7 - 1, fs.map(f => f.id)) : undefined;
    const r = gerarEscala({ funcionarios: fs.map(f => ({ nome: f.nome, fixo: f.folga_fixa, fixoAlt: f.folga_alterna || null, pref: f.folga_pref || [], dias: f.dias_semana || 5, confianca: !!f.confianca, prestador: !!f.prestador, soFds: !!f.so_fds, sexo: f.sexo, regime: f.regime, plantao: f.plantao, fds: f.fds_alterna, semFeriado: !!f.sem_feriado, fora: Setores.foraDoSetor(sets.find(x => x.id === f.setor_id)) })), abertos: equipe.abertos, minimo: equipe.minimo, semanas, ausencias,
      grupos, domingoSemanas: domingoSemanasDe(equipe.setor), feriadosFechados: fechadosFer, feriadosAbertos: await feriadosAbertosDe(req.conta.id, equipe, inicio, semanas), anteriores, inicio, aPartirDe: equipe.modelo === '6x1' ? '2999-12-27' : INICIO || undefined, semRodizio: !!domingoLivre, folgasSeparadas: !!equipe.folgas_separadas });
    // A3 — ajustes manuais não podem sumir em silêncio no refazer: a escala antiga que cobre
    // este período pode ter células trocadas à mão (PATCH). Reaplica cada override na grade nova
    // quando a pessoa ainda está na equipe, o dia ainda é T/F e não tem ocorrência nele.
    // Overrides de antes desta correção não foram registrados e não dá para recuperar.
    const { rows: velhas } = await q(`select overrides from escalas where equipe_id=$1 and inicio <= $2::date
      and inicio + semanas * 7 > $2::date order by criado_em desc limit 1`, [equipe.id, inicio]);
    const fim = somaDias(inicio, semanas * 7 - 1);
    const overrides = (Array.isArray(velhas[0]?.overrides) ? velhas[0].overrides : [])
      .map(o => ({ fid: +o.fid || 0, data: dataValida(o.data), valor: o.valor === 'F' ? 'F' : 'T' }))
      .filter(o => o.fid && o.data && o.data >= inicio && o.data <= fim);
    let reaplicados = 0;
    for (const o of overrides) {
      const f = fs.findIndex(x => x.id === o.fid), s = Math.floor(diasEntre(inicio, o.data) / 7), d = diasEntre(inicio, o.data) % 7;
      if (f < 0 || s < 0 || s >= semanas || !['T', 'F'].includes(r.escala[s][f][d])) continue;
      if (mapa.get(o.fid + '|' + o.data)) continue; // dia com ocorrência: a ocorrência manda
      if (r.escala[s][f][d] === o.valor) continue;
      r.escala[s][f][d] = o.valor; reaplicados++;
      // o ajuste que dizia que a pessoa trabalha no dia da folga fixa não vale mais se ela agora folga
      if (o.valor === 'F' && Array.isArray(r.ajustes)) r.ajustes = r.ajustes.filter(a => !(a.semana === s && a.funcionario === f && a.dia === d));
    }
    const { rows } = await q(`insert into escalas (equipe_id, inicio, semanas, funcionarios, abertos, minimo, dados, alertas, ajustes, setores, feriados, criticas, setor, overrides, folgas_separadas, modelo)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning *`,
    [equipe.id, inicio, semanas, JSON.stringify(fs.map(f => ({ id: f.id, nome: f.nome, cargo: f.cargo, setor_id: f.setor_id, folga_fixa: f.folga_fixa || [], folga_pref: f.folga_pref || [], dias_semana: f.dias_semana || 5, ...(f.sexo && { sexo: f.sexo }), ...(ehCiclo(f.regime) && { regime: f.regime, plantao: f.plantao }), ...(f.fds_alterna != null && { fds: f.fds_alterna }), ...(f.sem_feriado && { sem_feriado: true }), ...(f.confianca && { confianca: true }), ...(f.prestador && { prestador: true }), ...(f.so_fds && { so_fds: true }), ...(f.turno && { turno: f.turno }), ...(f.folga_alterna && { folga_alterna: f.folga_alterna }) }))),
      JSON.stringify(equipe.abertos), JSON.stringify(equipe.minimo), JSON.stringify(r.escala), JSON.stringify(r.alertas), JSON.stringify(r.ajustes || []),
      JSON.stringify(Setores.assinatura(sets)), JSON.stringify(fechadosFer.map(i => somaDias(inicio, i))),
      JSON.stringify(criticasEfetivas(equipe)), equipe.setor || null, JSON.stringify(overrides), !!equipe.folgas_separadas, equipe.modelo || '5x2']);
    auditar(req, `Gerou escala de ${semanas} semana(s) para ${equipe.nome} a partir de ${inicio.split('-').reverse().join('/')}${reaplicados ? `, mantendo ${reaplicados} ${reaplicados === 1 ? 'ajuste manual' : 'ajustes manuais'}` : ''}`);
    await notificar(req.conta.id, { tipo: 'escala', titulo: `Escala de ${equipe.nome} gerada`, texto: `${semanas} ${semanas === 1 ? 'semana' : 'semanas'} a partir de ${br(inicio)}, dentro da lei.`,
      link: 'escala', chave: `escala:${equipe.id}:${hojeBR()}` });
    const nova = (await escalasComOcorrencias(rows))[0];
    nova.overrides_aplicados = reaplicados;
    return nova;
  }
  // feriados em que a unidade abre no período (quem não trabalha nos feriados folga neles)
  async function feriadosAbertosDe(contaId, equipe, inicio, semanas) {
    return diasFeriadoAberto(inicio, semanas, ctxDaUnidade(await ctxDe(contaId), equipe), equipe.abertos);
  }
  // feriados em que a unidade fecha no período (dias contados a partir do início)
  async function feriadosFechadosDe(contaId, equipe, inicio, semanas) {
    return diasFeriadoFechado(inicio, semanas, ctxDaUnidade(await ctxDe(contaId), equipe), equipe.abertos);
  }
  app.post('/api/equipes/:id/escalas', LE, pago, minhaEquipe, limite(30), erro(async (req, res) => {
    const semanas = Math.max(1, Math.min(8, Math.round(+req.body?.semanas) || 4));
    const inicio = dataValida(req.body?.inicio) || hojeBR();
    try { res.json(await gerarParaEquipe(req, req.equipe, inicio, semanas)); }
    catch (e) { if (e.status) return res.status(e.status).json({ erro: e.message }); throw e; }
  }));
  app.get('/api/equipes/:id/escalas', L, minhaEquipe, erro(async (req, res) => {
    const { rows } = await q('select * from escalas where equipe_id=$1 order by criado_em desc limit 20', [req.equipe.id]);
    res.json(await escalasComOcorrencias(rows));
  }));
  // a semana (segunda a domingo) da unidade. Mecanismo único: se não existe escala para a semana,
  // ela é montada sozinha; se a equipe ou o funcionamento mudou, as semanas futuras são refeitas sozinhas.
  const segundaDe = d => somaDias(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
  app.get('/api/equipes/:id/semana', L, minhaEquipe, erro(async (req, res) => {
    const hoje = hojeBR(), seg = segundaDe(dataValida(req.query.data) || hoje), dom = somaDias(seg, 6);
    const eq = req.equipe;
    const sets = await setores.daEquipe(eq.id);
    const { rows: fs } = await q(`select id, setor_id, cargo, sexo, regime, to_char(plantao_inicio, 'YYYY-MM-DD') plantao, folga_fixa, folga_pref, dias_semana, fds_alterna, sem_feriado, confianca, prestador, so_fds, turno, folga_alterna from funcionarios where equipe_id=$1 and ativo`, [eq.id]);
    const { rows: cand } = await q(`select * from escalas where equipe_id=$1 and inicio <= $2 and inicio + semanas * 7 > $3::date
      order by criado_em desc limit 10`, [eq.id, seg, dom]);
    let escala = cand.find(e => diasEntre(e.inicio, seg) % 7 === 0) || null;
    // semana inteira antes da nova lei: não mostra nem monta escala
    // nova lei: semana inteira antes de INICIO é 6x1 (1 folga). Escala feita antes dessa regra (5x2, ou com 'P' da versão
    // que escondia os dias de antes) fica desatualizada.
    const segLei = INICIO ? segundaDe(INICIO) : '';
    const semAtual = escala ? escala.dados[diasEntre(escala.inicio, seg) / 7] || [] : [];
    const comP = semAtual.some(l => l.includes('P'));
    const ferDatas = new Set(escala?.feriados || []);
    // semana toda antes da lei montada em 5x2: todo mundo com 2 dias de descanso (folga ou dia em que a unidade fecha, fora feriado).
    // É refeita em 6x1, inclusive a semana em curso (pedido de cliente: o mês de dezembro inteiro certo até o dia 15).
    const doCiclo = f => !ehCiclo(escala.funcionarios[f]?.regime);
    const descansos = l => l.filter((c, d) => (c === 'F' || !escala.abertos[d]) && !ferDatas.has(somaDias(seg, d))).length;
    // conta só quem trabalha 5 dias e não é 12x36; basta a maioria com 2 descansos (uma pessoa de 6 dias, de meio período
    // ou com um ajuste à mão não pode travar a correção da semana, como aconteceu num hospital). Com menos de 6 dias abertos
    // a 6x1 e a 5x2 dão o mesmo descanso: não refaz (senão refaria toda vez que a semana é aberta).
    const conta5 = semAtual.map((l, f) => f).filter(f => doCiclo(f) && (+escala.funcionarios[f]?.dias_semana || 5) === 5);
    const diasAbertos = escala ? escala.abertos.filter((a, d) => a && !ferDatas.has(somaDias(seg, d))).length : 0;
    const era5x2 = !!(escala && INICIO && dom < INICIO && diasAbertos >= 6 && conta5.length && conta5.filter(f => descansos(semAtual[f]) >= 2).length * 2 > conta5.length);
    const semPre = comP || era5x2;
    const podeMontar = req.conta.papel !== 'contador' && req.conta.liberado && fs.length > 0;
    const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // feriados fechados: escala antiga (sem a coluna) só fica velha se o período tiver feriado fechado
    const ferEsperado = escala ? (await feriadosFechadosDe(req.conta.id, eq, escala.inicio, escala.semanas)).map(i => somaDias(escala.inicio, i)) : [];
    const desatualizada = escala && (
      !igual(escala.funcionarios.map(f => [f.id, f.setor_id ?? null, f.cargo || null, f.sexo || null, ehCiclo(f.regime) ? f.regime + ' ' + f.plantao : null, [...(f.folga_fixa || [])].sort((a, b) => a - b), [...(f.folga_pref || [])].sort((a, b) => a - b), f.dias_semana || 5, f.fds ?? null, !!f.sem_feriado, !!f.confianca, !!f.prestador, !!f.so_fds, f.turno || null, JSON.stringify(f.folga_alterna || null)]).sort((a, b) => a[0] - b[0]),
        fs.map(f => [f.id, f.setor_id ?? null, f.cargo || null, f.sexo || null, ehCiclo(f.regime) ? f.regime + ' ' + f.plantao : null, [...(f.folga_fixa || [])].sort((a, b) => a - b), [...(f.folga_pref || [])].sort((a, b) => a - b), f.dias_semana || 5, f.fds_alterna ?? null, !!f.sem_feriado, !!f.confianca, !!f.prestador, !!f.so_fds, f.turno || null, JSON.stringify(f.folga_alterna || null)]).sort((a, b) => a[0] - b[0]))
      || !igual(escala.feriados || [], ferEsperado)
      || !igual(escala.setores || [], Setores.assinatura(sets))
      || !igual(escala.abertos, eq.abertos) || !igual(escala.minimo, eq.minimo)
      // A1: o que muda a escala também é o mínimo da função que não pode faltar e o segmento.
      // Escalas antigas não têm esses campos no snapshot: comparam como vazio e disparam o refazer uma vez.
      || !igual(escala.criticas || [], criticasEfetivas(eq)) || (escala.setor ?? null) !== (eq.setor ?? null) || !!escala.folgas_separadas !== !!eq.folgas_separadas || (escala.modelo || '5x2') !== (eq.modelo || '5x2') || semPre);
    let montada = false, avisoRefazer = null;
    // monta: semana sem escala (da atual em diante) ou semana futura desatualizada. A semana em curso nunca é refeita sozinha.
    // semana que já passou, sem escala, no mês em que a lei começa: monta a 6x1 para o mês ficar completo (só até a lei)
    const passadaDoMes = !!(INICIO && !escala && seg < segundaDe(hoje) && seg < segLei && dom >= INICIO.slice(0, 8) + '01');
    if (podeMontar && passadaDoMes) {
      // só as semanas sem escala até a próxima que já existe (ou até a lei); quem já trabalha os domingos seguintes folga neste
      const { rows: [prox] } = await q(`select inicio from escalas where equipe_id=$1 and inicio > $2 and inicio < $3 order by inicio limit 1`, [eq.id, seg, segLei]);
      const ate = prox ? prox.inicio : segLei, semanas = Math.max(1, Math.min(4, diasEntre(seg, ate) / 7));
      // monta de trás para frente, uma semana por vez: cada uma olha os domingos da semana seguinte
      const livreAntes = async proxSeg => {
        const livre = new Set();
        const { rows: cobre } = await q(`select * from escalas where equipe_id=$1 and inicio < $3::date and inicio + semanas * 7 > $2::date order by criado_em desc`, [eq.id, proxSeg, somaDias(proxSeg, 28)]);
        // escala que vale em cada uma das 4 semanas seguintes (a mais nova que cobre a semana)
        const sems = [0, 1, 2, 3].map(k => { const w = somaDias(proxSeg, k * 7); const e = cobre.find(x => x.inicio <= w && diasEntre(x.inicio, w) < x.semanas * 7 && diasEntre(x.inicio, w) % 7 === 0); return e && { e, s: diasEntre(e.inicio, w) / 7 }; });
        if (!sems[0] || !sems[0].e.abertos?.[6]) return livre;
        sems[0].e.funcionarios.forEach(f => {
          let c = 0;
          for (const x of sems) { const i = x ? x.e.funcionarios.findIndex(g => g.id === f.id) : -1; if (i < 0 || x.e.dados[x.s]?.[i]?.[6] !== 'T') break; c++; }
          if (c >= domingoSemanasPessoa(f, domingoSemanasDe(eq.setor)) - 1) livre.add(f.id);
        });
        return livre;
      };
      try {
        for (let k = semanas - 1; k >= 0; k--) {
          const ini = somaDias(seg, k * 7);
          escala = await gerarParaEquipe(req, eq, ini, 1, await livreAntes(somaDias(ini, 7)));
        }
        montada = true;
      }
      catch (e) { if (!e.status) throw e; avisoRefazer = e.message; }
    } else if (podeMontar && ((!escala && seg >= segundaDe(hoje)) || (desatualizada && (seg > hoje || comP || era5x2))) && seg <= somaDias(hoje, 26 * 7)) {
      try { escala = await gerarParaEquipe(req, eq, seg, 4); montada = true; }
      catch (e) { if (!e.status) throw e; avisoRefazer = e.message; }
    }
    if (escala && !montada) escala = (await escalasComOcorrencias([escala]))[0];
    const semana = escala ? diasEntre(escala.inicio, seg) / 7 : null;
    const motivo = escala ? null : !fs.length ? 'sem_pessoas' : !req.conta.liberado ? 'nao_pago' : seg < segundaDe(hoje) ? 'passado' : 'sem_escala';
    // semana em curso com equipe diferente (regime 12x36, setor, sexo...): não refaz sozinha, mas oferece
    const refazerAtual = !!(escala && !montada && desatualizada && podeMontar && seg <= hoje && seg === segundaDe(hoje));
    // M1: semana futura desatualizada que não foi refeita sozinha (mês fechado, por exemplo) também oferece o botão
    const refazerFuturo = !!(escala && !montada && desatualizada && podeMontar && seg > hoje);
    // semana que já passou e foi montada antes de a equipe mudar (ex.: pessoas novas): só refaz quando o dono pede
    const novos = escala ? fs.filter(f => !escala.funcionarios.some(x => x.id === f.id)).length : 0;
    const refazerPassada = !!(escala && !montada && podeMontar && seg < segundaDe(hoje) && (novos || (desatualizada && dom >= hoje.slice(0, 8) + '01')));
    res.json({ inicio: seg, escala, semana, montada, motivo, refazerAtual, refazerFuturo, refazerPassada, avisoRefazer, novos, ...avisoPlano(req) });
  }));
  // refaz as semanas a partir de uma data (depois de lançar férias ou afastamento). Nunca mexe na semana em curso.
  app.post('/api/equipes/:id/refazer', LE, pago, minhaEquipe, limite(30), erro(async (req, res) => {
    const hoje = hojeBR(), de = dataValida(req.body?.de) || hoje, ate = dataValida(req.body?.ate) || de;
    // passada: o dono pediu para refazer uma semana que já passou (ex.: incluir quem entrou depois). Só aquela semana.
    if (req.body?.passada && segundaDe(de) < segundaDe(hoje)) {
      const sp = segundaDe(de);
      try { const nova = await gerarParaEquipe(req, req.equipe, sp, 1); return res.json({ ok: true, refeito: true, de: sp, overrides: nova.overrides_aplicados || 0 }); }
      catch (e) { if (e.status) return res.json({ ok: true, refeito: false, aviso: e.message }); throw e; }
    }
    let seg = segundaDe(de > hoje ? de : hoje);
    // atual: o dono pediu para refazer a semana em curso (mudou a equipe depois de gerar)
    if (seg <= hoje && !req.body?.atual) seg = somaDias(seg, 7);
    if (ate < seg) return res.json({ ok: true, refeito: false });
    const semanas = Math.max(4, Math.min(8, Math.ceil((diasEntre(seg, ate) + 1) / 7)));
    try { const nova = await gerarParaEquipe(req, req.equipe, seg, semanas); res.json({ ok: true, refeito: true, de: seg, overrides: nova.overrides_aplicados || 0 }); }
    catch (e) { if (e.status) return res.json({ ok: true, refeito: false, aviso: e.message }); throw e; }
  }));
  // fechar ou abrir a unidade num dia só (feriado, véspera, inventário...): toque no cabeçalho do dia na Escala.
  // Grava em feriados_config como os feriados de Funcionamento e refaz a semana daquele dia (inclusive a semana em curso).
  app.put('/api/equipes/:id/dia', LE, pago, minhaEquipe, limite(60), erro(async (req, res) => {
    const data = dataValida(req.body?.data), fecha = !!req.body?.fecha;
    if (!data) return res.status(400).json({ erro: 'Data inválida.' });
    const travado = await mesFechadoEntre(req.conta.id, data, data);
    if (travado) return res.status(409).json({ erro: erroFechado(travado) });
    const e = req.equipe, fc = validaFeriados(e.feriados_config), padraoAbre = configFeriados(fc, e.abertos).padraoAbre;
    const tira = (l, d) => { const i = l.indexOf(d); if (i >= 0) l.splice(i, 1); };
    const dow = (new Date(data + 'T12:00:00Z').getUTCDay() + 6) % 7;
    const c0 = await ctxDe(req.conta.id), base = { uf: e.uf || c0?.uf, locais: c0?.locais };
    const ehFeriado = !!feriado(data, base), extra = fc.extras.find(x => x.data === data);
    tira(fc.removidos, data); tira(fc.abre, data); tira(fc.fecha, data);
    if (fecha) {
      if (!ehFeriado && !extra) fc.extras.push({ data, nome: limpa(req.body?.nome, 60) || 'Fechado' });
      if (padraoAbre) fc.fecha.push(data);
    } else {
      if (!(e.abertos || [])[dow]) return res.status(400).json({ erro: `A unidade não abre ${['às segundas', 'às terças', 'às quartas', 'às quintas', 'às sextas', 'aos sábados', 'aos domingos'][dow]}. Mude os dias em Menu → Configurações → Funcionamento.` });
      if (extra && ['Fechado', 'Recesso'].includes(extra.nome) && !ehFeriado) fc.extras = fc.extras.filter(x => x.data !== data);
      else if (!padraoAbre) fc.abre.push(data);
    }
    const nova = validaFeriados(fc);
    await q('update equipes set feriados_config=$1 where id=$2', [JSON.stringify(nova), e.id]);
    req.equipe = { ...e, feriados_config: nova };
    auditar(req, `${fecha ? 'Fechou' : 'Abriu'} a unidade ${e.nome} em ${data.split('-').reverse().join('/')}`);
    const hoje = hojeBR(), seg = segundaDe(data);
    let refeito = false;
    if (somaDias(seg, 6) >= hoje) {
      try { await gerarParaEquipe(req, req.equipe, seg < segundaDe(hoje) ? segundaDe(hoje) : seg, 4); refeito = true; } catch (err) { if (!err.status) throw err; }
    }
    res.json({ ok: true, feriados_config: nova, refeito });
  }));
  // ajuste manual de uma célula (trabalha <-> folga)
  app.patch('/api/escalas/:eid', LE, erro(async (req, res) => {
    const { semana, funcionario, dia } = req.body || {};
    if (![semana, funcionario, dia].every(Number.isInteger) || dia < 0 || dia > 6) return res.status(400).json({ erro: 'Célula inválida.' });
    const client = await pool.connect();
    try {
      await client.query('begin');
      const { rows } = await client.query(`select s.*, e.nome equipe from escalas s join equipes e on e.id=s.equipe_id
        where s.id=$1 and e.usuario_id=$2 for update`, [+req.params.eid || 0, req.conta.id]);
      if (!rows[0]) { await client.query('rollback'); return res.status(404).json({ erro: 'Escala não encontrada.' }); }
      if (!req.conta.liberado) { await client.query('rollback'); return res.status(402).json(semAcesso(req)); } // plano vencido: o ajuste espera a renovação
      const esc = rows[0], d = esc.dados;
      if (!Array.isArray(d[semana]?.[funcionario])) { await client.query('rollback'); return res.status(400).json({ erro: 'Célula inválida.' }); }
      const fid = esc.funcionarios[funcionario]?.id, data = somaDias(esc.inicio, semana * 7 + dia);
      const travado = await mesFechadoEntre(req.conta.id, data, data);
      if (travado) { await client.query('rollback'); return res.status(409).json({ erro: erroFechado(travado) }); }
      const oc = await ocorrenciasDe([fid], data, data);
      if (oc.length) {
        await client.query('rollback');
        return res.status(409).json({ erro: `Esse dia tem ${OCORRENCIAS[oc[0].tipo].nome.toLowerCase()} lançado. Remova a ocorrência para mudar.` });
      }
      const novo = d[semana][funcionario][dia] === 'F' ? 'T' : 'F';
      d[semana][funcionario][dia] = novo;
      // M2: o aviso da folga fixa não pode ficar obsoleto — se a pessoa agora folga no dia,
      // o ajuste que dizia que ela trabalha ali some junto com a troca.
      let ajustes = Array.isArray(esc.ajustes) ? esc.ajustes : [];
      if (novo === 'F') ajustes = ajustes.filter(a => !(a.semana === semana && a.funcionario === funcionario && a.dia === dia));
      // A3: registra a troca manual para o próximo refazer reaplicá-la em vez de apagá-la.
      const overrides = (Array.isArray(esc.overrides) ? esc.overrides : [])
        .filter(o => !(+o.fid === fid && o.data === data));
      if (fid) overrides.push({ fid, data, valor: novo });
      await client.query('update escalas set dados=$1, ajustes=$2, overrides=$3 where id=$4',
        [JSON.stringify(d), JSON.stringify(ajustes), JSON.stringify(overrides), esc.id]);
      await client.query('commit');
      auditar(req, `Ajustou a escala de ${esc.equipe}: ${esc.funcionarios[funcionario]?.nome} ${novo === 'F' ? 'folga' : 'trabalha'} em ${data.split('-').reverse().join('/')}`);
      if (req.conta.papel === 'gestor') await notificar(req.conta.id, { tipo: 'troca', papel: 'dono', titulo: `${req.u.nome} trocou uma folga`,
        texto: `${esc.funcionarios[funcionario]?.nome} ${novo === 'F' ? 'folga' : 'trabalha'} em ${br(data)} (${esc.equipe}).`, link: 'escala' });
      const depois = (await escalasComOcorrencias([{ ...esc, dados: d, ajustes }]))[0];
      res.json({ ok: true, dados: depois.dados, ajustes: depois.ajustes });
    } catch (e) { await client.query('rollback').catch(() => {}); throw e; } finally { client.release(); }
  }));

  // ---------- ocorrências ----------
  app.get('/api/ocorrencias', L, erro(async (req, res) => {
    const de = dataValida(req.query.de) || somaDias(hojeBR(), -60), ate = dataValida(req.query.ate) || somaDias(hojeBR(), 120);
    const { rows } = await q(`select o.*, f.nome funcionario, f.cargo, e.id equipe_id, e.nome equipe, u.nome criado_por_nome,
        (select a.nome from ocorrencia_anexos a where a.ocorrencia_id=o.id) anexo_nome,
        (select a.tipo from ocorrencia_anexos a where a.ocorrencia_id=o.id) anexo_tipo
      from ocorrencias o join funcionarios f on f.id=o.funcionario_id join equipes e on e.id=f.equipe_id
      left join usuarios u on u.id=o.criado_por
      where e.usuario_id=$1 and o.inicio <= $3 and o.fim >= $2 and ($4::int is null or e.id=$4) and ($5::int is null or f.id=$5)
      order by o.inicio desc, f.nome limit 1000`, [req.conta.id, de, ate, +req.query.equipe || null, +req.query.funcionario || null]);
    res.json(rows);
  }));
  app.post('/api/ocorrencias', LE, limite(60), erro(async (req, res) => {
    const b = req.body || {};
    const tipo = TIPOS.includes(b.tipo) ? b.tipo : null;
    if (!tipo) return res.status(400).json({ erro: 'Escolha o tipo da ocorrência.' });
    const inicio = dataValida(b.inicio), fim = tipo === 'banco_horas' ? inicio : (dataValida(b.fim) || inicio);
    if (!inicio) return res.status(400).json({ erro: 'Informe a data.' });
    if (fim < inicio) return res.status(400).json({ erro: 'A data final é antes da inicial.' });
    if (diasEntre(inicio, fim) > 366) return res.status(400).json({ erro: 'Período longo demais (máximo 1 ano).' });
    let horas = null;
    if (tipo === 'banco_horas') {
      horas = Math.round(parseFloat(String(b.horas).replace(',', '.')) * 100) / 100;
      if (!horas || Math.abs(horas) > 200) return res.status(400).json({ erro: 'Informe as horas (positivo = crédito, negativo = desconto).' });
    }
    const travado = await mesFechadoEntre(req.conta.id, inicio, fim);
    if (travado) return res.status(409).json({ erro: erroFechado(travado) });
    const { rows: fr } = await q(`select f.id, f.nome from funcionarios f join equipes e on e.id=f.equipe_id
      where f.id=$1 and e.usuario_id=$2 and f.ativo`, [+b.funcionario_id || 0, req.conta.id]);
    if (!fr[0]) return res.status(404).json({ erro: 'Funcionário não encontrado.' });
    if (tipo !== 'banco_horas') {
      let conflito = await ocorrenciasDe([fr[0].id], inicio, fim);
      // férias, afastamento ou atestado por cima de folga extra: a folga sai (e o desconto do banco dela) se quem lança confirmar
      const troca = ['ferias', 'afastamento', 'atestado'].includes(tipo) && conflito.length && conflito.every(c => c.tipo === 'folga_extra');
      if (troca && b.substituir) {
        const ids = conflito.map(c => c.id).filter(Boolean);
        if (ids.length) {
          await q(`delete from ocorrencias where vinculo = any($1) and tipo='banco_horas' and funcionario_id=$2`, [ids, fr[0].id]);
          await q(`delete from ocorrencias where id = any($1) and funcionario_id=$2`, [ids, fr[0].id]);
          auditar(req, `Tirou ${ids.length === 1 ? 'a folga extra' : ids.length + ' folgas extras'} de ${fr[0].nome} para lançar ${OCORRENCIAS[tipo].nome.toLowerCase()}`);
        }
        conflito = await ocorrenciasDe([fr[0].id], inicio, fim);
      }
      if (conflito.length) {
        const c = conflito[0], per = c.inicio === c.fim ? `em ${c.inicio.split('-').reverse().join('/')}` : `de ${c.inicio.split('-').reverse().join('/')} a ${c.fim.split('-').reverse().join('/')}`;
        return res.status(409).json({ erro: `${fr[0].nome} já tem ${OCORRENCIAS[c.tipo].nome.toLowerCase()} ${per}.`, pode_substituir: !!troca });
      }
    }
    const { rows } = await q(`insert into ocorrencias (funcionario_id, tipo, inicio, fim, horas, obs, criado_por)
      values ($1,$2,$3,$4,$5,$6,$7) returning *`, [fr[0].id, tipo, inicio, fim, horas, limpa(b.obs, 300) || null, req.u.id]);
    // folga de compensação: desconta do banco as horas dos dias de folga (jornada do cadastro; sem horário, as horas/dia da unidade)
    if (tipo === 'folga_extra' && b.compensa_banco) {
      const dias = diasEntre(inicio, fim) + 1;
      let soma = 0; for (let i = 0; i < dias; i++) soma += await horasDoDia(fr[0].id, somaDias(inicio, i));
      const desconto = -Math.round(soma * 100) / 100;
      await q(`insert into ocorrencias (funcionario_id, tipo, inicio, fim, horas, obs, criado_por, vinculo) values ($1,'banco_horas',$2,$2,$3,$4,$5,$6)`,
        [fr[0].id, inicio, desconto, `Folga de compensação (${dias} ${dias === 1 ? 'dia' : 'dias'})`, req.u.id, rows[0].id]);
      rows[0].desconto_banco = desconto;
    }
    const periodo = inicio === fim ? inicio.split('-').reverse().join('/') : `${inicio.split('-').reverse().join('/')} a ${fim.split('-').reverse().join('/')}`;
    auditar(req, `Lançou ${OCORRENCIAS[tipo].nome.toLowerCase()}${horas ? ` (${horas > 0 ? '+' : ''}${horas}h)` : ''} para ${fr[0].nome}: ${periodo}`);
    if (req.conta.papel === 'gestor') await notificar(req.conta.id, { tipo: 'ocorrencia', papel: 'dono', titulo: `${req.u.nome} lançou ${OCORRENCIAS[tipo].nome.toLowerCase()}`,
      texto: `${fr[0].nome}: ${periodo}.`, link: 'colaboradores/ausencias' });
    res.json(rows[0]);
  }));
  app.delete('/api/ocorrencias/:oid', LE, erro(async (req, res) => {
    const { rows: o } = await q(`select o.inicio, o.fim, o.tipo, f.id funcionario_id, f.equipe_id from ocorrencias o join funcionarios f on f.id=o.funcionario_id join equipes e on e.id=f.equipe_id
      where o.id=$1 and e.usuario_id=$2`, [+req.params.oid || 0, req.conta.id]);
    const travado = o[0] && await mesFechadoEntre(req.conta.id, o[0].inicio, o[0].fim);
    if (travado) return res.status(409).json({ erro: erroFechado(travado) });
    const { rows } = await q(`delete from ocorrencias o using funcionarios f, equipes e
      where o.id=$1 and f.id=o.funcionario_id and e.id=f.equipe_id and e.usuario_id=$2 returning o.tipo, o.inicio, f.nome`, [+req.params.oid || 0, req.conta.id]);
    if (!rows[0]) return res.status(404).json({ erro: 'Ocorrência não encontrada.' });
    auditar(req, `Apagou ${OCORRENCIAS[rows[0].tipo]?.nome.toLowerCase()} de ${rows[0].nome} (${rows[0].inicio.split('-').reverse().join('/')})`);
    // M5: apagar férias/atestado não pode "adivinhar" que a pessoa volta a trabalhar naquele dia
    // (o sobrepor() chutava 'T'). Regenera as semanas afetadas no servidor, como ao lançar.
    // Se não der para regenerar (mês fechado, por exemplo), avisa — o front tenta de novo.
    let refeito = false, aviso = null;
    if (o[0] && o[0].tipo !== 'banco_horas') {
      const { rows: eqs } = await q('select * from equipes where id=$1 and usuario_id=$2', [o[0].equipe_id, req.conta.id]);
      if (eqs[0]) {
        const seg = segundaDe(o[0].inicio), semanas = Math.max(4, Math.min(8, Math.ceil((diasEntre(seg, o[0].fim) + 1) / 7)));
        try { await gerarParaEquipe(req, eqs[0], seg, semanas); refeito = true; }
        catch (e) { aviso = e.status ? e.message : null; if (!e.status) throw e; }
      }
    }
    res.json({ ok: true, refeito, aviso });
  }));

  // ---------- atestado (foto ou PDF) guardado na ausência ----------
  // O arquivo vai no corpo da requisição, cru (até 6 MB). Confere o tipo pelos primeiros bytes, não só pelo cabeçalho.
  const TIPOS_ANEXO = { 'image/jpeg': [0xff, 0xd8, 0xff], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/webp': [0x52, 0x49, 0x46, 0x46], 'application/pdf': [0x25, 0x50, 0x44, 0x46] };
  const anexoDaConta = async (oid, contaId) => (await q(`select o.id, o.tipo, o.inicio, o.fim, f.nome from ocorrencias o join funcionarios f on f.id=o.funcionario_id join equipes e on e.id=f.equipe_id
      where o.id=$1 and e.usuario_id=$2`, [+oid || 0, contaId])).rows[0];
  app.put('/api/ocorrencias/:oid/anexo', LE, limite(30), express.raw({ type: Object.keys(TIPOS_ANEXO), limit: '6mb' }), erro(async (req, res) => {
    const o = await anexoDaConta(req.params.oid, req.conta.id);
    if (!o) return res.status(404).json({ erro: 'Ausência não encontrada.' });
    const tipo = String(req.headers['content-type'] || '').split(';')[0].trim(), buf = req.body, magia = TIPOS_ANEXO[tipo];
    if (!magia || !Buffer.isBuffer(buf) || !buf.length) return res.status(400).json({ erro: 'Envie uma foto (JPG, PNG) ou um PDF.' });
    if (!magia.every((b, i) => buf[i] === b)) return res.status(400).json({ erro: 'O arquivo não parece ser uma foto ou um PDF.' });
    let nome = ''; try { nome = decodeURIComponent(String(req.headers['x-nome'] || '')); } catch {}
    nome = limpa(nome, 120) || (tipo === 'application/pdf' ? 'atestado.pdf' : 'atestado.jpg');
    await q(`insert into ocorrencia_anexos (ocorrencia_id, nome, tipo, tamanho, dados, criado_por) values ($1,$2,$3,$4,$5,$6)
      on conflict (ocorrencia_id) do update set nome=$2, tipo=$3, tamanho=$4, dados=$5, criado_por=$6, criado_em=now()`, [o.id, nome, tipo, buf.length, buf, req.u.id]);
    auditar(req, `Guardou o comprovante (${OCORRENCIAS[o.tipo]?.nome.toLowerCase()}) de ${o.nome}`);
    res.json({ ok: true, nome, tipo });
  }));
  app.get('/api/ocorrencias/:oid/anexo', L, erro(async (req, res) => {
    const o = await anexoDaConta(req.params.oid, req.conta.id);
    const { rows: [a] } = o ? await q('select nome, tipo, dados from ocorrencia_anexos where ocorrencia_id=$1', [o.id]) : { rows: [] };
    if (!a) return res.status(404).json({ erro: 'Nenhum arquivo guardado nesta ausência.' });
    res.set({ 'Content-Type': a.tipo, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(a.nome || 'atestado')}` });
    res.send(a.dados);
  }));
  app.delete('/api/ocorrencias/:oid/anexo', LE, erro(async (req, res) => {
    const o = await anexoDaConta(req.params.oid, req.conta.id);
    if (!o) return res.status(404).json({ erro: 'Ausência não encontrada.' });
    await q('delete from ocorrencia_anexos where ocorrencia_id=$1', [o.id]);
    auditar(req, `Tirou o comprovante (${OCORRENCIAS[o.tipo]?.nome.toLowerCase()}) de ${o.nome}`);
    res.json({ ok: true });
  }));

  // ---------- banco de horas ----------
  // horas de um dia de trabalho da pessoa: entrada/saída menos o almoço; sem horário, as horas/dia da unidade (padrão 8)
  async function horasDoDia(fid, data) {
    const { rows } = await q(`select f.entrada, f.saida, f.horarios_dia, f.horarios_data, f.intervalo_min, e.horas_dia from funcionarios f join equipes e on e.id=f.equipe_id where f.id=$1`, [fid]);
    const r = rows[0] || {};
    const min = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; };
    // dia com horário diferente (ex.: sábado mais curto)
    const dd = data ? r.horarios_data?.[data] || r.horarios_dia?.[(new Date(data + 'T12:00:00Z').getUTCDay() + 6) % 7] : null;
    const ent = min(dd?.entrada || r.entrada), sai = min(dd?.saida || r.saida);
    if (ent != null && sai != null) {
      let tot = sai - ent; if (tot <= 0) tot += 24 * 60;
      // dia curto com horário próprio (ex.: sábado 08:00–12:00): até 4h sem intervalo, até 6h 15 min (CLT, art. 71)
      tot -= dd && tot <= 360 ? Math.min(+r.intervalo_min || 0, tot > 240 ? 15 : 0) : +r.intervalo_min || 0;
      if (tot > 0 && tot <= 16 * 60) return antesDaLei(data, Math.round(tot / 60 * 100) / 100);
    }
    return antesDaLei(data, +r.horas_dia > 0 ? +r.horas_dia : 8);
  }
  // antes de 16/12/2026 a jornada era de 8h por dia (44h): as 8h24 da nova lei (42h) só valem dali em diante
  // quem fica fora do banco de horas: marcado no cadastro; sem marcar, prestador (não é CLT) e cargo de confiança (art. 62) ficam fora
  const FORA_BANCO = 'coalesce(fora_banco, prestador or confianca)';
  function antesDaLei(data, h) { return data && INICIO && data < INICIO && h > 8 && h <= 8.5 ? 8 : h; }
  app.get('/api/equipes/:id/banco', L, erro(async (req, res) => {
    const { rows: eq } = await q('select id from equipes where id=$1 and usuario_id=$2', [+req.params.id || 0, req.conta.id]);
    if (!eq[0]) return res.status(404).json({ erro: 'Unidade não encontrada.' });
    const { rows: cfg } = await q('select banco_prazo_meses from empresa_config where conta_id=$1', [req.conta.id]);
    const prazo = cfg[0]?.banco_prazo_meses === 12 ? 12 : 6;
    const { rows: fs } = await q(`select id, nome, cargo, setor_id from funcionarios where equipe_id=$1 and ativo and not ${FORA_BANCO} order by por_ultimo, nome`, [eq[0].id]);
    const { rows: ls } = await q(`select o.id, o.funcionario_id, to_char(o.inicio,'YYYY-MM-DD') data, o.horas::float horas, o.obs, o.vinculo, u.nome por
      from ocorrencias o left join usuarios u on u.id=o.criado_por where o.funcionario_id = any($1) and o.tipo='banco_horas'
      order by o.inicio, o.id`, [fs.map(f => f.id)]);
    const hoje = hojeBR();
    const somaMeses = (d, m) => { const [a, mm, dd] = d.split('-').map(Number); const x = new Date(Date.UTC(a, mm - 1 + m, dd)); return x.toISOString().slice(0, 10); };
    // saldo até o fim deste mês, igual à planilha do mês; o que já está marcado para depois (ex.: folga banco em janeiro) vem à parte
    const fimEste = fimMes(hoje.slice(0, 7));
    const pessoas = fs.map(f => {
      // folga banco que ainda não chegou só desconta no dia dela, como o relógio de ponto
      const conta = l => l.data <= fimEste && !(l.vinculo && l.data > hoje);
      const todos = ls.filter(l => l.funcionario_id === f.id), meus = todos.filter(conta);
      const depois = Math.round(todos.filter(l => !conta(l)).reduce((t, l) => t + l.horas, 0) * 100) / 100;
      // compensação na ordem: as horas a menos gastam primeiro o crédito mais antigo
      const fila = []; let devendo = 0;
      for (const l of meus) {
        let h = l.horas;
        if (h > 0) { if (devendo > 0) { const u = Math.min(devendo, h); devendo -= u; h -= u; } if (h > 0) fila.push({ data: l.data, h }); }
        else { let d = -h; while (d > 0 && fila.length) { const u = Math.min(d, fila[0].h); fila[0].h -= u; d -= u; if (fila[0].h <= 0.001) fila.shift(); } devendo += d; }
      }
      const r2 = n => Math.round(n * 100) / 100;
      const saldo = r2(meus.reduce((t, l) => t + l.horas, 0));
      const aberto = fila.filter(x => x.h > 0.001);
      const venc = aberto.map(x => ({ ...x, vence: somaMeses(x.data, prazo) }));
      const vencendo = r2(venc.filter(x => x.vence <= somaMeses(hoje, 1)).reduce((t, x) => t + x.h, 0));
      return { id: f.id, nome: f.nome, cargo: f.cargo, setor_id: f.setor_id, saldo, depois, creditos: r2(meus.filter(l => l.horas > 0).reduce((t, l) => t + l.horas, 0)),
        debitos: r2(-meus.filter(l => l.horas < 0).reduce((t, l) => t + l.horas, 0)), vence_primeiro: venc[0]?.vence || null, vencendo, vencidas: r2(venc.filter(x => x.vence < hoje).reduce((t, x) => t + x.h, 0)),
        horas_dia: null, lancamentos: todos.slice().reverse() };
    });
    await Promise.all(pessoas.map(async p => { p.horas_dia = await horasDoDia(p.id); }));
    res.json({ prazo, pessoas });
  }));
  // ---------- planilha do mês do banco de horas (como a planilha que o cliente faz com o ponto) ----------
  // Cada célula é um lançamento 'banco_horas' com obs 'Do ponto'; o saldo de antes é um lançamento 'Saldo inicial' no último dia do mês anterior.
  // Os outros lançamentos (à mão, folga de compensação) entram no saldo mas não são editados aqui.
  const DO_PONTO = 'Do ponto', SALDO_INI = 'Saldo inicial', auditBanco = new Map();

  const fimMes = m => { const [a, mm] = m.split('-').map(Number); return new Date(Date.UTC(a, mm, 0)).toISOString().slice(0, 10); };
  async function bancoMes(equipeId, mes) {
    const de = mes + '-01', ate = fimMes(mes), antes = somaDias(de, -1);
    const { rows: fs } = await q(`select id, nome, cargo, setor_id from funcionarios where equipe_id=$1 and ativo and not ${FORA_BANCO} order by por_ultimo, nome`, [equipeId]);
    const ids = fs.map(f => f.id);
    const { rows: ls } = await q(`select funcionario_id fid, to_char(inicio,'YYYY-MM-DD') data, horas::float horas, obs, vinculo from ocorrencias
      where funcionario_id = any($1) and tipo='banco_horas' and inicio <= $2`, [ids, ate]);
    // todos os dias das folgas banco (uma folga de 2 dias tem o desconto no 1º, mas os 2 são FB)
    const { rows: fbs } = await q(`select o.funcionario_id fid, to_char(greatest(o.inicio, $2::date),'YYYY-MM-DD') ini, to_char(least(o.fim, $3::date),'YYYY-MM-DD') fim from ocorrencias o
      where o.funcionario_id = any($1) and o.tipo='folga_extra' and o.inicio <= $3 and o.fim >= $2
      and exists (select 1 from ocorrencias b where b.vinculo=o.id and b.tipo='banco_horas')`, [ids, de, ate]);
    const hoje = hojeBR();
    const pessoas = fs.map(f => {
      const todosL = ls.filter(l => l.fid === f.id), r4 = n => Math.round(n * 10000) / 10000;
      // folga banco que ainda não chegou só entra no saldo no dia dela (igual ao relógio de ponto)
      const futuras = todosL.filter(l => l.vinculo && l.data > hoje && l.obs !== DO_PONTO), meus = todosL.filter(l => !futuras.includes(l));
      const dias = {};
      meus.filter(l => l.obs === DO_PONTO && l.data >= de).forEach(l => { dias[l.data] = r4((dias[l.data] || 0) + l.horas); });
      const ini = meus.find(l => l.obs === SALDO_INI && l.data === antes);
      const fbDias = []; fbs.filter(x => x.fid === f.id).forEach(x => { for (let d = x.ini; d <= x.fim; d = somaDias(d, 1)) fbDias.push(d); });
      // o que foi digitado num dia de FB não aparece: a folga já desconta
      fbDias.forEach(d => { delete dias[d]; });
      return { id: f.id, nome: f.nome, cargo: f.cargo, setor_id: f.setor_id, dias, fb_dias: fbDias,
        anterior: r4(meus.filter(l => l.data < de).reduce((t, l) => t + l.horas, 0)),
        // saldo inicial só se pode editar enquanto não há nada antes do mês além dele
        inicial_editavel: !meus.some(l => l.data < de && !(l.obs === SALDO_INI && l.data === antes)), inicial: ini ? ini.horas : 0,
        outros: r4(meus.filter(l => l.data >= de && l.obs !== DO_PONTO).reduce((t, l) => t + l.horas, 0)),
        // parte de "outros" que veio de folga banco (FB): débito ligado à folga por vinculo
        folga_banco: r4(meus.filter(l => l.data >= de && l.obs !== DO_PONTO && l.vinculo).reduce((t, l) => t + l.horas, 0)),
        // o débito da folga banco aparece no dia da folga, para a linha somar igual ao No mês
        fb: meus.filter(l => l.data >= de && l.obs !== DO_PONTO && l.vinculo).reduce((o, l) => { o[l.data] = r4((o[l.data] || 0) + l.horas); return o; }, {}),
        fb_futura: futuras.filter(l => l.data >= de).reduce((o, l) => { o[l.data] = r4((o[l.data] || 0) + l.horas); return o; }, {}) };
    });
    return { mes, de, ate, pessoas };
  }
  app.get('/api/equipes/:id/banco/mes', L, minhaEquipe, erro(async (req, res) => {
    const mes = mesValido(req.query.mes) || hojeBR().slice(0, 7), r = await bancoMes(req.equipe.id, mes);
    const { rows: [fx] } = await q('select 1 from fechamentos where conta_id=$1 and mes=$2', [req.conta.id, mes]);
    res.json({ ...r, fechado: !!fx });
  }));
  // o ano inteiro: quanto cada pessoa fez em cada mês e o saldo
  async function bancoAno(equipeId, ano) {
    const de = `${ano}-01-01`, ate = `${ano}-12-31`;
    const { rows: fs } = await q(`select id, nome, cargo, setor_id from funcionarios where equipe_id=$1 and ativo and not ${FORA_BANCO} order by por_ultimo, nome`, [equipeId]);
    const { rows: ls0 } = await q(`select funcionario_id fid, to_char(inicio,'YYYY-MM-DD') data, horas::float horas, vinculo from ocorrencias
      where funcionario_id = any($1) and tipo='banco_horas' and inicio <= $2`, [fs.map(f => f.id), ate]);
    const hoje = hojeBR(), ls = ls0.filter(l => !(l.vinculo && l.data > hoje));
    const r4 = n => Math.round(n * 10000) / 10000;
    return { ano, pessoas: fs.map(f => {
      const meus = ls.filter(l => l.fid === f.id), meses = Array(12).fill(0);
      meus.filter(l => l.data >= de).forEach(l => { meses[+l.data.slice(5, 7) - 1] += l.horas; });
      const anterior = r4(meus.filter(l => l.data < de).reduce((t, l) => t + l.horas, 0));
      return { id: f.id, nome: f.nome, cargo: f.cargo, setor_id: f.setor_id, anterior, meses: meses.map(r4), saldo: r4(anterior + meses.reduce((a, b) => a + b, 0)) };
    }) };
  }
  app.get('/api/equipes/:id/banco/ano', L, minhaEquipe, erro(async (req, res) => {
    const ano = /^20\d\d$/.test(String(req.query.ano)) ? +req.query.ano : +hojeBR().slice(0, 4);
    res.json(await bancoAno(req.equipe.id, ano));
  }));
  // link para o Google Planilhas (=IMPORTDATA): token próprio, separado do link da equipe (banco de horas é dado sensível)
  // Configurações → Recomeçar do zero (só o dono): apaga unidades (e com elas colaboradores, escalas e ausências),
  // o cadastro da empresa, fechamentos e avisos. Login, plano e compras continuam.
  app.post('/api/conta/recomecar', L, soDono, limite(5), erro(async (req, res) => {
    const c = String(req.body?.confirma || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
    if (c !== 'RECOMECAR') return res.status(400).json({ erro: 'Escreva RECOMEÇAR para confirmar.' });
    const id = req.conta.id;
    const { rowCount: unidades } = await q('delete from equipes where usuario_id=$1', [id]);
    await q('delete from empresa_config where conta_id=$1', [id]);
    await q('delete from fechamentos where conta_id=$1', [id]);
    await q('delete from notificacoes where conta_id=$1', [id]);
    await q("update usuarios set vistos='{}'::jsonb where id=$1", [id]);
    await auditar(req, `Recomeçou do zero (${unidades} unidades apagadas)`)?.catch?.(() => {});
    res.json({ ok: true, unidades });
  }));
  app.get('/api/empresa/banco/link', L, soDono, erro(async (req, res) => {
    const { rows: [c] } = await q('select banco_token from empresa_config where conta_id=$1', [req.conta.id]);
    res.json({ token: c?.banco_token || null });
  }));
  app.post('/api/empresa/banco/link', L, soDono, limite(20), erro(async (req, res) => {
    const token = req.body?.desligar ? null : crypto.randomBytes(18).toString('base64url');
    await q(`insert into empresa_config (conta_id, banco_token) values ($1,$2) on conflict (conta_id) do update set banco_token=excluded.banco_token`, [req.conta.id, token]);
    auditar(req, token ? 'Criou um novo link do banco de horas para planilha' : 'Desligou o link do banco de horas para planilha');
    res.json({ token });
  }));
  app.get('/api/publico/banco/:token', limite(120), erro(async (req, res) => {
    const tk = String(req.params.token || '').replace(/\.csv$/, '');
    res.set('Content-Type', 'text/csv; charset=utf-8').set('Cache-Control', 'no-store').set('X-Robots-Tag', 'noindex');
    const { rows: [c] } = tk.length >= 20 ? await q('select conta_id usuario_id from empresa_config where banco_token=$1', [tk]) : { rows: [] };
    if (!c) return res.status(404).send('"Link desligado. Gere um novo na Sua Escala 5x2."\n');
    const { rows: eqs } = await q('select id, nome from equipes where usuario_id=$1 order by id', [c.usuario_id]);
    const cel = v => `"${(/^-?\d{2,}:\d{2}$/.test(String(v)) ? String(v) : textoPlanilha(v)).replace(/"/g, '""')}"`, hm = n => { if (!n) return '00:00'; const v = Math.round(Math.abs(n) * 60); return `${n < 0 ? '-' : ''}${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };
    const L2 = [];
    if (req.query.ano) {
      const ano = /^20\d\d$/.test(String(req.query.ano)) ? +req.query.ano : +hojeBR().slice(0, 4);
      L2.push([`Banco de horas ${ano} (atualiza sozinho)`], [], ['Unidade', 'Colaborador', 'Antes de ' + ano, ...['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'], 'Saldo']);
      for (const e of eqs) for (const p of (await bancoAno(e.id, ano)).pessoas) L2.push([e.nome, p.nome, hm(p.anterior), ...p.meses.map(x => x ? hm(x) : ''), hm(p.saldo)]);
    } else {
      const mes = mesValido(req.query.mes) || hojeBR().slice(0, 7), n = +fimMes(mes).slice(8);
      const dias = Array.from({ length: n }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`);
      L2.push([`Banco de horas ${mesBR(mes)} (atualiza sozinho)`], [], ['Unidade', 'Colaborador', 'Saldo de antes', ...dias.map(d => d.slice(8)), 'No mês', 'Saldo']);
      for (const e of eqs) for (const p of (await bancoMes(e.id, mes)).pessoas) {
        const noMes = Object.values(p.dias).reduce((a, b) => a + b, 0) + p.outros;
        L2.push([e.nome, p.nome, hm(p.anterior), ...dias.map(d => p.fb[d] ? 'FB' : p.fb_futura[d] ? 'FB'  : p.dias[d] ? hm(p.dias[d]) : ''), hm(noMes), hm(p.anterior + noMes)]);
      }
    }
    L2.push([], ['Feito na Sua Escala 5x2. Horas a mais com sinal +, a menos com sinal -.']);
    res.send(L2.map(l => l.map(cel).join(',')).join('\n') + '\n');
  }));
  app.put('/api/equipes/:id/banco/mes', LE, minhaEquipe, limite(30), erro(async (req, res) => {
    const b = req.body || {}, mes = mesValido(b.mes);
    if (!mes) return res.status(400).json({ erro: 'Mês inválido.' });
    const de = mes + '-01', ate = fimMes(mes), antes = somaDias(de, -1);
    if (await mesFechadoEntre(req.conta.id, de, ate)) return res.status(409).json({ erro: erroFechado(mes) });
    const { rows: fs } = await q('select id, nome from funcionarios where equipe_id=$1 and ativo', [req.equipe.id]);
    const ok = new Set(fs.map(f => f.id)), linhas = b.linhas && typeof b.linhas === 'object' ? b.linhas : {}, iniciais = b.iniciais && typeof b.iniciais === 'object' ? b.iniciais : {};
    const num = v => { const n = Math.round(parseFloat(v) * 10000) / 10000; return Number.isFinite(n) && Math.abs(n) <= 999 ? n : null; };
    const ins = [];
    // dia de folga banco (FB): as horas já saem do banco pela folga; o que vier digitado nesse dia não conta de novo
    const { rows: fbs } = await q(`select o.funcionario_id fid, to_char(o.inicio,'YYYY-MM-DD') ini, to_char(o.fim,'YYYY-MM-DD') fim from ocorrencias o
      where o.funcionario_id = any($1) and o.tipo='folga_extra' and o.inicio <= $3 and o.fim >= $2
      and exists (select 1 from ocorrencias b where b.vinculo=o.id and b.tipo='banco_horas')`, [[...ok], de, ate]);
    const ehFB = (fid, data) => fbs.some(x => x.fid === fid && x.ini <= data && x.fim >= data);
    for (const [fid, dias] of Object.entries(linhas)) {
      if (!ok.has(+fid) || !dias || typeof dias !== 'object') continue;
      for (const [data, h] of Object.entries(dias)) {
        if (!dataValida(data) || data < de || data > ate || ehFB(+fid, data)) continue;
        const n = num(h); if (n === null) return res.status(400).json({ erro: `Horas inválidas em ${data.split('-').reverse().join('/')}.` });
        if (n) ins.push([+fid, data, n, DO_PONTO]);
      }
    }
    const fids = Object.keys(linhas).map(Number).filter(f => ok.has(f));
    const iniFids = Object.keys(iniciais).map(Number).filter(f => ok.has(f));
    // saldo inicial: só para quem não tem outro lançamento antes do mês
    const { rows: comAntes } = await q(`select distinct funcionario_id fid from ocorrencias where funcionario_id = any($1) and tipo='banco_horas' and inicio < $2
      and not (obs=$3 and inicio=$4::date)`, [iniFids, de, SALDO_INI, antes]);
    const bloqueados = new Set(comAntes.map(r => r.fid));
    for (const f of iniFids) { if (bloqueados.has(f)) continue; const n = num(iniciais[f]); if (n === null) return res.status(400).json({ erro: 'Saldo de antes inválido.' }); if (n) ins.push([f, antes, n, SALDO_INI]); }
    const iniOk = iniFids.filter(f => !bloqueados.has(f));
    if (iniOk.length && await mesFechadoEntre(req.conta.id, antes, antes)) return res.status(409).json({ erro: erroFechado(antes.slice(0, 7)) });
    const c = await pool.connect();
    try {
      await c.query('begin');
      if (fids.length) await c.query(`delete from ocorrencias where funcionario_id = any($1) and tipo='banco_horas' and obs=$2 and inicio between $3 and $4`, [fids, DO_PONTO, de, ate]);
      if (iniOk.length) await c.query(`delete from ocorrencias where funcionario_id = any($1) and tipo='banco_horas' and obs=$2 and inicio=$3`, [iniOk, SALDO_INI, antes]);
      for (const [fid, data, h, obs] of ins) await c.query(`insert into ocorrencias (funcionario_id, tipo, inicio, fim, horas, obs, criado_por) values ($1,'banco_horas',$2,$2,$3,$4,$5)`, [fid, data, h, obs, req.u.id]);
      await c.query('commit');
    } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
    const ka = `${req.conta.id}|${req.equipe.id}|${mes}|${req.u.id}`;
    if (!(Date.now() - (auditBanco.get(ka) || 0) < 30 * 60000)) { auditBanco.set(ka, Date.now()); auditar(req, `Salvou a planilha do banco de horas de ${mesBR(mes)} (${fids.length} colaboradores)`); }
    res.json({ ok: true, lancamentos: ins.length });
  }));
  // Importar o banco do programa de ponto (Control iD): o cliente manda nome já casado + banco saldo.
  // destino 'antes': o saldo importado vira o saldo de antes do mês; 'fechar': o saldo final do mês
  // fica igual ao do ponto. Nos dois casos entra um ajuste (diferença), substituindo a importação
  // anterior do mesmo mês, para importar de novo não somar duas vezes.
  const IMPORT_PONTO = 'Importado do ponto (Control iD)';
  app.post('/api/equipes/:id/banco/importar', LE, minhaEquipe, limite(20), erro(async (req, res) => {
    const b = req.body || {}, mes = mesValido(b.mes), destino = b.destino === 'fechar' ? 'fechar' : 'antes';
    if (!mes) return res.status(400).json({ erro: 'Mês inválido.' });
    const linhas = Array.isArray(b.linhas) ? b.linhas.slice(0, 500) : [];
    if (!linhas.length) return res.status(400).json({ erro: 'Nenhum colaborador para importar.' });
    const de = mes + '-01', ate = fimMes(mes), antes = somaDias(de, -1), dataAjuste = destino === 'antes' ? antes : ate;
    if (await mesFechadoEntre(req.conta.id, dataAjuste, dataAjuste)) return res.status(409).json({ erro: erroFechado(dataAjuste.slice(0, 7)) });
    const { rows: fs } = await q(`select id from funcionarios where equipe_id=$1 and ativo and not ${FORA_BANCO}`, [req.equipe.id]);
    const ok = new Set(fs.map(f => f.id)), num = v => { const n = Math.round(parseFloat(v) * 10000) / 10000; return Number.isFinite(n) && Math.abs(n) <= 9999 ? n : null; };
    const pedidos = [];
    for (const l of linhas) {
      const fid = +l?.funcionario_id, saldo = num(l?.saldo);
      if (!ok.has(fid) || saldo === null) return res.status(400).json({ erro: 'Linha de importação inválida. Confira a prévia e tente de novo.' });
      if (!pedidos.some(x => x.fid === fid)) pedidos.push({ fid, saldo });
    }
    // base atual sem a importação anterior deste destino/mês, para o ajuste fechar no saldo importado
    const { rows: somas } = await q(`select funcionario_id fid, coalesce(sum(horas),0)::float total from ocorrencias
      where funcionario_id = any($1) and tipo='banco_horas' and inicio ${destino === 'antes' ? '< $2' : '<= $2'}
        and not (obs=$3 and inicio=$4::date)
      group by funcionario_id`, [pedidos.map(x => x.fid), destino === 'antes' ? de : ate, IMPORT_PONTO, dataAjuste]);
    const base = new Map(somas.map(r => [r.fid, r.total]));
    const r4 = n => Math.round(n * 10000) / 10000;
    const ajustes = pedidos.map(x => ({ ...x, ajuste: r4(x.saldo - (base.get(x.fid) || 0)) }));
    const c = await pool.connect();
    try {
      await c.query('begin');
      await c.query(`delete from ocorrencias where funcionario_id = any($1) and tipo='banco_horas' and obs=$2 and inicio=$3`,
        [pedidos.map(x => x.fid), IMPORT_PONTO, dataAjuste]);
      for (const a of ajustes) if (a.ajuste) await c.query(
        `insert into ocorrencias (funcionario_id, tipo, inicio, fim, horas, obs, criado_por) values ($1,'banco_horas',$2,$2,$3,$4,$5)`,
        [a.fid, dataAjuste, a.ajuste, IMPORT_PONTO, req.u.id]);
      await c.query('commit');
    } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
    auditar(req, `Importou o banco de horas do ponto (Control iD) em ${mesBR(mes)}: ${pedidos.length} colaboradores, destino ${destino === 'antes' ? 'saldo de antes' : 'fechar o mês'}`);
    res.json({ ok: true, importados: pedidos.length, ajustes: ajustes.filter(a => a.ajuste).length });
  }));
  app.put('/api/empresa/banco', L, erro(async (req, res) => {
    if (req.conta.papel !== 'dono') return res.status(403).json({ erro: 'Só o dono da empresa muda o prazo do banco de horas.' });
    const prazo = +req.body?.prazo === 12 ? 12 : 6;
    await q(`insert into empresa_config (conta_id, banco_prazo_meses) values ($1,$2) on conflict (conta_id) do update set banco_prazo_meses=$2`, [req.conta.id, prazo]);
    auditar(req, `Mudou o prazo do banco de horas para ${prazo} meses`);
    res.json({ prazo });
  }));

  // ---------- visão geral (hoje e próximos 7 dias) ----------
  // escala vigente de cada funcionário em cada dia: a gerada por último que cobre o dia
  async function vigentes(contaId, de, ate, equipeId) {
    const { rows } = await q(`select s.*, e.nome equipe from escalas s join equipes e on e.id=s.equipe_id
      where e.usuario_id=$1 and s.inicio <= $3 and s.inicio + s.semanas * 7 > $2::date and ($4::int is null or e.id=$4)
      order by s.criado_em desc`, [contaId, de, ate, equipeId || null]);
    const escalas = await escalasComOcorrencias(rows);
    const cel = new Map(); // "fid|data" -> código
    const cob = new Map(); // "equipeId|data" -> escala usada no dia
    for (const e of escalas) { // da mais nova para a mais velha: a primeira que preencher fica
      e.dados.forEach((sem, s) => sem.forEach((dias, f) => dias.forEach((c, d) => {
        const data = somaDias(e.inicio, s * 7 + d), fid = e.funcionarios[f]?.id;
        if (data < de || data > ate || !fid) return;
        const k = fid + '|' + data;
        if (!cel.has(k)) cel.set(k, e.abertos[d] ? c : 'F');
      })));
      for (let i = 0; i < e.semanas * 7; i++) { const k = e.equipe_id + '|' + somaDias(e.inicio, i); if (!cob.has(k)) cob.set(k, e); }
    }
    return { cel, cob };
  }

  app.get('/api/visao', L, erro(async (req, res) => {
    const hoje = dataValida(req.query.data) || hojeBR(), fim = somaDias(hoje, 6), ctx = await ctxDe(req.conta.id);
    const [{ rows: equipes }, { rows: funcs }] = await Promise.all([
      q('select * from equipes where usuario_id=$1 order by id', [req.conta.id]),
      q(`select f.id, f.nome, f.cargo, f.equipe_id from funcionarios f join equipes e on e.id=f.equipe_id
        where e.usuario_id=$1 and f.ativo order by f.nome`, [req.conta.id]),
    ]);
    const { cel, cob } = await vigentes(req.conta.id, hoje, somaDias(hoje, 13));
    const mapaOc = mapaOcorrencias(await ocorrenciasDe(funcs.map(f => f.id), hoje, fim));
    const out = equipes.map(e => {
      const fe = funcs.filter(f => f.equipe_id === e.id);
      const dias = Array.from({ length: 7 }, (_, i) => {
        const data = somaDias(hoje, i), dow = (new Date(data + 'T12:00:00Z').getUTCDay() + 6) % 7;
        const tem = cob.has(e.id + '|' + data);
        const presentes = fe.filter(f => (cel.get(f.id + '|' + data) || (tem ? '' : null)) === 'T').length;
        return { data, dia: DIAS[dow], aberto: !!e.abertos[dow], minimo: e.minimo[dow], presentes: tem ? presentes : null, feriado: feriado(data, ctxDaUnidade(ctx, e)) };
      });
      const st = f => cel.get(f.id + '|' + hoje) || mapaOc.get(f.id + '|' + hoje) || null;
      const semEscala = [7, 8, 9, 10, 11, 12, 13].filter(i => !cob.has(e.id + '|' + somaDias(hoje, i))).length;
      return {
        id: e.id, nome: e.nome, total: fe.length, dias,
        hoje: {
          trabalham: fe.filter(f => st(f) === 'T').map(f => ({ nome: f.nome, cargo: f.cargo })),
          folgam: fe.filter(f => st(f) === 'F').map(f => ({ nome: f.nome })),
          ausentes: fe.filter(f => COD_NOME[st(f)]).map(f => ({ nome: f.nome, motivo: COD_NOME[st(f)] })),
        },
        proxima_semana_sem_escala: semEscala >= 7,
      };
    });
    const { rows: ocs } = await q(`select o.tipo, o.inicio, o.fim, o.horas, f.nome funcionario, e.nome equipe from ocorrencias o
      join funcionarios f on f.id=o.funcionario_id join equipes e on e.id=f.equipe_id
      where e.usuario_id=$1 and o.fim >= $2 and o.inicio <= $3 and o.tipo <> 'banco_horas' order by o.inicio limit 50`, [req.conta.id, hoje, somaDias(hoje, 30)]);
    res.json({ data: hoje, feriado: feriado(hoje, ctx), equipes: out, ocorrencias: ocs });
  }));

  // ---------- fechamento do mês (para o contador) ----------
  const mesValido = m => (/^\d{4}-(0[1-9]|1[0-2])$/.test(m || '') ? m : null);
  const fimDoMes = de => somaDias(somaDias(de, 32).slice(0, 7) + '-01', -1);
  const mesBR = m => m.split('-').reverse().join('/');

  // números do mês por funcionário, calculados das escalas vigentes + ocorrências
  async function calcularFechamento(contaId, mes, equipeId) {
    const de = mes + '-01', ate = fimDoMes(de);
    const { rows: funcs } = await q(`select f.id, f.nome, f.cargo, f.matricula, f.admissao, f.ativo, f.entrada, f.saida, f.horarios_dia, f.horarios_data, e.id equipe_id, e.nome equipe
      from funcionarios f join equipes e on e.id=f.equipe_id where e.usuario_id=$1 and ($2::int is null or e.id=$2)
      and (f.ativo or exists (select 1 from ocorrencias o where o.funcionario_id=f.id and o.fim >= $3 and o.inicio <= $4))
      order by e.nome, f.nome`, [contaId, equipeId || null, de, ate]);
    const { cel } = await vigentes(contaId, de, ate, equipeId);
    const { rows: banco } = await q(`select funcionario_id,
        sum(horas) filter (where inicio between $2 and $3 and horas > 0) credito,
        sum(horas) filter (where inicio between $2 and $3 and horas < 0) debito,
        sum(horas) total
      from ocorrencias where funcionario_id = any($1) and tipo='banco_horas' and inicio <= $3
        and funcionario_id in (select id from funcionarios where id = any($1) and not ${FORA_BANCO}) group by funcionario_id`, [funcs.map(f => f.id), de, ate]);
    const mapaOc = mapaOcorrencias(await ocorrenciasDe(funcs.map(f => f.id), de, ate));
    const bancoDe = Object.fromEntries(banco.map(b => [b.funcionario_id, b]));
    const ctx = await ctxDe(contaId);
    const dias = []; for (let d = de; d <= ate; d = somaDias(d, 1)) dias.push({ data: d, dia: DIAS[(new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7], feriado: feriado(d, ctx) });
    // feriado trabalhado conta pelos feriados de cada unidade (a unidade pode ter tirado ou somado um feriado)
    const { rows: cfgs } = await q('select id, feriados_config, abertos, uf from equipes where usuario_id=$1', [contaId]);
    const ctxEq = Object.fromEntries(cfgs.map(e => [e.id, ctxDaUnidade(ctx, e)]));
    const linhas = funcs.map(f => {
      const c = { trabalhados: 0, folgas: 0, domingos: 0, feriados: 0, faltas: 0, atestado: 0, ferias: 0, afastamento: 0, folga_extra: 0, sem_escala: 0 };
      const codigos = dias.map(({ data, dia }) => {
        const v = cel.get(f.id + '|' + data) || mapaOc.get(f.id + '|' + data) || '';
        if (v === 'T') { c.trabalhados++; if (dia === 'Dom') c.domingos++; if (feriado(data, ctxEq[f.equipe_id] || ctx)) c.feriados++; }
        else if (v === 'F') c.folgas++;
        else if (v === 'X') c.faltas++;
        else if (v === 'M') c.atestado++;
        else if (v === 'V') c.ferias++;
        else if (v === 'L') c.afastamento++;
        else if (v === 'E' || v === 'B') c.folga_extra++;
        else c.sem_escala++;
        return v;
      });
      const b = bancoDe[f.id] || {};
      const credito = +b.credito || 0, debito = -(+b.debito || 0);
      const { entrada: _en, saida: _sa, horarios_dia: _hd, horarios_data: _hx, ...base } = f;
      return { ...base, horario: horarioDe(f), ...c, horas_credito: credito, horas_debito: debito, banco_mes: Math.round((credito - debito) * 100) / 100, banco_saldo: +b.total || 0, codigos };
    });
    return { mes, de, ate, dias, linhas };
  }

  // mês fechado: devolve os números congelados no fechamento
  async function fechamentoDoMes(contaId, mes, equipeId) {
    const { rows } = await q(`select f.dados, f.fechado_em, u.nome fechado_por from fechamentos f left join usuarios u on u.id=f.fechado_por
      where f.conta_id=$1 and f.mes=$2`, [contaId, mes]);
    if (rows[0]) {
      const d = rows[0].dados;
      return { ...d, linhas: equipeId ? d.linhas.filter(l => l.equipe_id === equipeId) : d.linhas, fechado: { em: rows[0].fechado_em, por: rows[0].fechado_por } };
    }
    return { ...(await calcularFechamento(contaId, mes, equipeId)), fechado: null };
  }
  // trava: algum dia do período está num mês fechado?
  async function mesFechadoEntre(contaId, de, ate) {
    const { rows } = await q(`select mes from fechamentos where conta_id=$1 and mes between $2 and $3 order by mes limit 1`, [contaId, de.slice(0, 7), ate.slice(0, 7)]);
    return rows[0]?.mes || null;
  }
  const erroFechado = mes => `O mês ${mesBR(mes)} já foi fechado e entregue ao contador. Peça ao dono para reabrir antes de alterar.`;

  const numBR = v => String(Math.round(v * 100) / 100).replace('.', ',');
  // textoPlanilha: nome, cargo ou unidade começando com = + - @ não vira fórmula na planilha do contador
  const celCsv = v => { const s = textoPlanilha(v); return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

  function csvCompleto(f) {
    const leg = { T: 'T', F: 'F', X: 'FALTA', M: 'ATEST', V: 'FÉRIAS', L: 'AFAST', E: 'F.EXTRA', B: 'F.BANCO', '': '' };
    const cab = ['Equipe', 'Matrícula', 'Funcionário', 'Cargo', 'Dias trabalhados', 'Folgas', 'Domingos trabalhados', 'Feriados trabalhados',
      'Faltas', 'Atestado (dias)', 'Férias (dias)', 'Afastamento (dias)', 'Folgas extras', 'Horas extras (banco)', 'Horas a descontar (banco)',
      'Banco de horas no mês', 'Saldo banco de horas', 'Dias sem escala', ...f.dias.map(d => d.data.slice(8) + '/' + d.data.slice(5, 7)), 'Horário'];
    const corpo = f.linhas.map(l => [l.equipe, l.matricula, l.nome, l.cargo, l.trabalhados, l.folgas, l.domingos, l.feriados, l.faltas, l.atestado,
      l.ferias, l.afastamento, l.folga_extra, numBR(l.horas_credito || 0), numBR(l.horas_debito || 0), numBR(l.banco_mes), numBR(l.banco_saldo), l.sem_escala,
      ...l.codigos.map(c => leg[c]), l.horario || ''].map(celCsv).join(';'));
    return '﻿' + [cab.join(';'), ...corpo].join('\r\n');
  }
  // arquivo de eventos para importar na folha: uma linha por funcionário x evento com quantidade
  // ---------- dados da empresa (porte, estado, feriados da cidade) ----------
  const PORTES = { mei: 'MEI', me: 'Microempresa (ME)', epp: 'Empresa de Pequeno Porte (EPP)', media: 'Média ou grande', nao_sei: 'Não sei' };
  async function configDe(contaId) {
    const { rows } = await q(`select c.*, u.empresa nome from usuarios u left join empresa_config c on c.conta_id=u.id where u.id=$1`, [contaId]);
    return rows[0] || {};
  }
  const ctxFeriados = c => ({ uf: c.uf || null, locais: c.feriados_locais || [] });
  async function ctxDe(contaId) { return ctxFeriados(await configDe(contaId)); }
  // feriados de uma unidade: o estado dela (se tiver endereço próprio) + a configuração de feriados dela
  const ctxDaUnidade = (base, e) => ({ ...base, ...(e?.uf && { uf: e.uf }), config: configFeriados(e?.feriados_config, e?.abertos) });

  async function enviarPlanilha(res, contaId, mes, equipeId) {
    const f = await fechamentoDoMes(contaId, mes, equipeId);
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="fechamento-${mes}.csv"` }).send(csvCompleto(f));
  }

  app.get('/api/relatorio', L, erro(async (req, res) => {
    const mes = mesValido(req.query.mes) || hojeBR().slice(0, 7);
    const cont = req.conta.papel === 'contador';
    if (req.query.formato === 'csv') {
      await auditar(req, `Baixou a planilha do fechamento de ${mesBR(mes)}`);
      if (cont) await notificar(req.conta.id, { tipo: 'contador', papel: 'dono', titulo: `${req.u.nome || 'A contabilidade'} baixou o fechamento de ${mesBR(mes)}`,
        texto: 'A planilha com dias trabalhados, folgas, ausências e feriados.', link: 'fechamento/contabilidade', chave: `cont-baixou:${req.u.id}:${mes}` });
      return enviarPlanilha(res, req.conta.id, mes, +req.query.equipe || null);
    }
    // a contabilidade abriu a competência: registra uma vez por dia (o dono vê em Acesso da contabilidade e no Fechamento)
    if (cont) {
      const acao = `Abriu o fechamento de ${mesBR(mes)}`;
      const { rows: [ja] } = await q(`select 1 from auditoria where conta_id=$1 and usuario_id=$2 and acao=$3 and criado_em > now() - interval '20 hours' limit 1`, [req.conta.id, req.u.id, acao]);
      if (!ja) await auditar(req, acao);
    }
    const f = await fechamentoDoMes(req.conta.id, mes, +req.query.equipe || null);
    const cfg = await configDe(req.conta.id);
    // última vez que a contabilidade abriu ou baixou esta competência
    const { rows: [viu] } = await q(`select a.criado_em em, a.acao, u.nome from auditoria a join membros m on m.usuario_id=a.usuario_id and m.conta_id=a.conta_id and m.papel='contador'
      join usuarios u on u.id=a.usuario_id where a.conta_id=$1 and a.acao like $2 order by a.id desc limit 1`, [req.conta.id, `% fechamento de ${mesBR(mes)}`]);
    res.json({ ...f, empresa: cfg.razao_social || cfg.nome || req.conta.empresa, cnpj: cfg.cnpj || null, sem_matricula: f.linhas.filter(l => !l.matricula).length, contabilidade_viu: viu || null });
  }));

  // fechar o mês: congela os números, trava alterações e avisa o contador
  app.get('/api/fechamentos', L, erro(async (req, res) => {
    const { rows } = await q(`select f.mes, f.fechado_em, u.nome fechado_por from fechamentos f left join usuarios u on u.id=f.fechado_por
      where f.conta_id=$1 order by f.mes desc limit 36`, [req.conta.id]);
    res.json(rows);
  }));
  app.post('/api/fechamentos', LE, erro(async (req, res) => {
    const mes = mesValido(req.body?.mes);
    if (!mes) return res.status(400).json({ erro: 'Mês inválido.' });
    if (mes > hojeBR().slice(0, 7)) return res.status(400).json({ erro: 'Não dá para fechar um mês que ainda não começou.' });
    const f = await calcularFechamento(req.conta.id, mes, null);
    const { rowCount } = await q(`insert into fechamentos (conta_id, mes, fechado_por, dados) values ($1,$2,$3,$4) on conflict do nothing`,
      [req.conta.id, mes, req.u.id, JSON.stringify(f)]);
    if (!rowCount) return res.status(409).json({ erro: `O mês ${mesBR(mes)} já está fechado.` });
    auditar(req, `Fechou o mês ${mesBR(mes)} e enviou ao contador`);
    await notificar(req.conta.id, { tipo: 'fechado', papel: 'contador', titulo: `Competência ${mesBR(mes)} fechada`, texto: `${req.conta.empresa || req.u.nome}: dias trabalhados, ausências e feriados prontos para a folha.`, link: 'fechamento', chave: `fechado:${mes}` });
    const { rows: conts } = await q(`select u.email, u.nome from membros m join usuarios u on u.id=m.usuario_id where m.conta_id=$1 and m.papel='contador'`, [req.conta.id]);
    const empresa = req.conta.empresa || req.u.nome;
    for (const c of conts) {
      await fila.enfileirar(c.email, `Fechamento de ${mesBR(mes)} da ${empresa} está pronto`, modelo({
        titulo: `Fechamento de ${mesBR(mes)} pronto para a folha`,
        paragrafos: [`${req.u.nome} fechou o mês ${mesBR(mes)} da ${empresa}.`, `São ${f.linhas.length} funcionário(s): dias trabalhados, folgas, domingos e feriados trabalhados, faltas, atestados, férias e banco de horas.`,
          'Entre no seu Espaço do contador para ver e baixar a planilha.'],
        botao: 'Abrir o Espaço do contador', link: `${APP_URL}/app#contador`, rodape: rodapeSuporte,
      }));
    }
    res.json({ ok: true, contadores_avisados: conts.length });
  }));
  app.delete('/api/fechamentos/:mes', L, soDono, erro(async (req, res) => {
    const mes = mesValido(req.params.mes);
    const { rowCount } = await q('delete from fechamentos where conta_id=$1 and mes=$2', [req.conta.id, mes]);
    if (rowCount) auditar(req, `Reabriu o mês ${mesBR(mes)}`);
    res.json({ ok: true });
  }));

  app.get('/api/empresa', L, erro(async (req, res) => {
    const c = await configDe(req.conta.id);
    res.json({ nome: c.nome || '', razao_social: c.razao_social || '', cnpj: c.cnpj || '', porte: c.porte || '', uf: c.uf || '', cidade: c.cidade || '',
      feriados_locais: c.feriados_locais || [], portes: PORTES, ufs: UFS,
      sem_cnpj: !!c.sem_cnpj, telefone: c.telefone || '', responsavel: c.responsavel || '', responsavel_cargo: c.responsavel_cargo || '',
      cep: c.cep || '', endereco: c.endereco || '', segmento: c.segmento || '', funcionarios_qtd: c.funcionarios_qtd || null, unidades_qtd: c.unidades_qtd || null, unidades_nomes: c.unidades_nomes || [], unidades_cnpj: c.unidades_cnpj || [], unidades_end: c.unidades_end || [],
      como_conheceu: c.como_conheceu || '', como_conheceu_outro: c.como_conheceu_outro || '', cadastro_em: c.cadastro_em || null,
      testemunha1_nome: c.testemunha1_nome || '', testemunha1_cpf: c.testemunha1_cpf || '', testemunha2_nome: c.testemunha2_nome || '', testemunha2_cpf: c.testemunha2_cpf || '' });
  }));
  const validaEmpresa = (b, atual = {}) => {
    const cnpj = Cadastro.soCnpj(b.cnpj ?? atual.cnpj);
    if (cnpj && cnpj.length !== 14) return { erro: 'CNPJ precisa ter 14 caracteres.' };
    if (cnpj && !Cadastro.cnpjValido(cnpj)) return { erro: 'Esse CNPJ não confere. Veja se algum número ficou trocado.' };
    const txt = (k, max) => (b[k] === undefined ? atual[k] : limpa(b[k], max)) || null;
    const cpfT = k => { const d = String(b[k] === undefined ? atual[k] || '' : b[k] || '').replace(/\D/g, ''); return d.length === 11 ? d : null; };
    const cpfBruto = k => String(b[k] || '').replace(/\D/g, '');
    if ((cpfBruto('testemunha1_cpf') && !cpfT('testemunha1_cpf')) || (cpfBruto('testemunha2_cpf') && !cpfT('testemunha2_cpf'))) return { erro: 'O CPF da testemunha precisa ter 11 números.' };
    const num = (k, max) => { const v = b[k] === undefined ? atual[k] : Math.round(+b[k]); return v >= 1 && v <= max ? v : null; };
    const locais = [...new Set((Array.isArray(b.feriados_locais) ? b.feriados_locais : String(b.feriados_locais || '').split(/[\s,;]+/))
      .map(x => { const m = /^(\d{1,2})\/(\d{1,2})$/.exec(String(x).trim()) || /^(\d{2})-(\d{2})$/.exec(String(x).trim()); if (!m) return null;
        const [d, mm] = /\//.test(x) ? [m[1], m[2]] : [m[2], m[1]]; const md = `${String(mm).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        return +mm >= 1 && +mm <= 12 && +d >= 1 && +d <= 31 ? md : null; }).filter(Boolean))].slice(0, 20);
    return {
      razao_social: limpa(b.razao_social ?? atual.razao_social, 120) || null, cnpj: cnpj || null,
      porte: PORTES[b.porte] ? b.porte : (atual.porte || null), uf: UFS.includes(b.uf) ? b.uf : (b.uf === '' ? null : atual.uf || null),
      cidade: limpa(b.cidade ?? atual.cidade, 80) || null, feriados_locais: b.feriados_locais === undefined ? (atual.feriados_locais || []) : locais,
      telefone: (b.telefone === undefined ? atual.telefone : Cadastro.soNum(b.telefone).replace(/^55(?=\d{10,11}$)/, '').slice(0, 11)) || null,
      responsavel: txt('responsavel', 80), responsavel_cargo: txt('responsavel_cargo', 60), endereco: txt('endereco', 160),
      cep: (b.cep === undefined ? atual.cep : Cadastro.soNum(b.cep).slice(0, 8)) || null,
      segmento: SETORES[b.segmento] ? b.segmento : (atual.segmento || null),
      funcionarios_qtd: num('funcionarios_qtd', 100000), unidades_qtd: num('unidades_qtd', 1000),
      unidades_nomes: b.unidades_nomes === undefined ? (atual.unidades_nomes || null) : Cadastro.nomesUnidades(b.unidades_nomes),
      unidades_cnpj: b.unidades_cnpj === undefined ? (atual.unidades_cnpj || null) : Cadastro.cnpjsUnidades(b.unidades_cnpj),
      unidades_end: b.unidades_end === undefined ? (atual.unidades_end || null) : Cadastro.endsUnidades(b.unidades_end),
      como_conheceu: Cadastro.ORIGENS[b.como_conheceu] ? b.como_conheceu : (atual.como_conheceu || null), como_conheceu_outro: txt('como_conheceu_outro', 80),
      sem_cnpj: b.sem_cnpj === undefined ? !!atual.sem_cnpj : !!b.sem_cnpj && !cnpj,
      testemunha1_nome: txt('testemunha1_nome', 80), testemunha1_cpf: cpfT('testemunha1_cpf'),
      testemunha2_nome: txt('testemunha2_nome', 80), testemunha2_cpf: cpfT('testemunha2_cpf'),
    };
  };
  const CAMPOS = ['razao_social', 'cnpj', 'porte', 'uf', 'cidade', 'feriados_locais', 'telefone', 'responsavel', 'responsavel_cargo', 'cep', 'endereco',
    'segmento', 'funcionarios_qtd', 'unidades_qtd', 'unidades_nomes', 'unidades_cnpj', 'unidades_end', 'como_conheceu', 'como_conheceu_outro', 'sem_cnpj',
    'testemunha1_nome', 'testemunha1_cpf', 'testemunha2_nome', 'testemunha2_cpf'];
  async function salvaEmpresa(contaId, v, concluir = false) {
    await q(`insert into empresa_config (conta_id, ${CAMPOS.join(', ')}, cadastro_em) values ($1, ${CAMPOS.map((_, i) => '$' + (i + 2)).join(', ')}, ${concluir ? 'now()' : 'null'})
      on conflict (conta_id) do update set ${CAMPOS.map(k => `${k}=excluded.${k}`).join(', ')}, atualizado_em=now()
      ${concluir ? ', cadastro_em=coalesce(empresa_config.cadastro_em, now())' : ''}`,
    [contaId, ...CAMPOS.map(k => k === 'unidades_end' ? (v[k] ? JSON.stringify(v[k]) : null) : v[k] ?? (k === 'feriados_locais' ? [] : k === 'sem_cnpj' ? false : null))]);
  }
  // cadastro completo da empresa (primeiro acesso, antes do quiz da escala): tudo obrigatório, CNPJ conferido
  app.post('/api/empresa/cadastro', L, soDono, limite(30), erro(async (req, res) => {
    const c = Cadastro.confere(req.body);
    if (c.erro) return res.status(400).json(c);
    const d = c.dados;
    if (!UFS.includes(d.uf)) return res.status(400).json({ campo: 'uf', erro: 'Escolha o estado.' });
    if (!SETORES[d.segmento]) return res.status(400).json({ campo: 'segmento', erro: 'Escolha o tipo de negócio.' });
    const atual = await configDe(req.conta.id);
    await salvaEmpresa(req.conta.id, { ...d, feriados_locais: atual.feriados_locais || [] }, true);
    await q('update usuarios set empresa=$1, whatsapp=coalesce(whatsapp, $2) where id=$3', [d.nome, d.telefone, req.conta.id]);
    auditar(req, 'Completou o cadastro da empresa');
    res.json({ ok: true });
  }));
  // área do cliente: o que já foi feito (checklist da tela inicial)
  app.get('/api/inicio', L, erro(async (req, res) => {
    const { rows: [r] } = await q(`select
        (select cadastro_em from empresa_config where conta_id=$1) cadastro_em,
        (select escala_enviada_em from empresa_config where conta_id=$1) enviada_em,
        (select count(*)::int from equipes where usuario_id=$1) unidades,
        (select count(*)::int from equipes where usuario_id=$1 and link_token is not null) links,
        (select count(*)::int from funcionarios f join equipes e on e.id=f.equipe_id where e.usuario_id=$1 and f.ativo) pessoas,
        (select count(*)::int from membros where conta_id=$1 and papel='contador') contadores`, [req.conta.id]);
    const indicou = req.conta.papel === 'dono' && req.conta.id === req.u.id ? await contadorQueIndicou(req.conta.id) : null;
    res.json({ cadastro_ok: !!r.cadastro_em, unidades: r.unidades, pessoas: r.pessoas, escala_enviada: !!r.enviada_em || r.links > 0, contador: r.contadores > 0,
      contador_indicou: indicou && { nome: indicou.nome, email: indicou.email } });
  }));
  // estado da jornada (próximo passo por papel), lido dos dados reais da empresa: app/jornada.js
  app.get('/api/jornada', L, erro(async (req, res) => {
    res.json(await jornada(q, req.conta.id, req.conta.papel));
  }));
  app.post('/api/inicio/enviada', LE, erro(async (req, res) => {
    await q(`insert into empresa_config (conta_id, escala_enviada_em) values ($1, now())
      on conflict (conta_id) do update set escala_enviada_em=coalesce(empresa_config.escala_enviada_em, now())`, [req.conta.id]);
    await q("update notificacoes set lida=true where conta_id=$1 and tipo='enviar' and not lida", [req.conta.id]);
    res.json({ ok: true });
  }));
  // cores da escala (Dados da empresa → Cores da escala): #rrggbb ou null = padrão (azul nos dias de trabalho, amarelo na folga)
  app.put('/api/empresa/cor', L, soDono, erro(async (req, res) => {
    const ok = v => v === null || v === undefined || /^#[0-9a-fA-F]{6}$/.test(String(v));
    const { cor = null, folga = null } = req.body || {};
    if (!ok(cor) || !ok(folga)) return res.status(400).json({ erro: 'Escolha uma cor válida.' });
    const c = cor ? String(cor).toLowerCase() : null, f = folga ? String(folga).toLowerCase() : null;
    await q(`insert into empresa_config (conta_id, cor_marca, cor_folga) values ($1,$2,$3)
      on conflict (conta_id) do update set cor_marca=excluded.cor_marca, cor_folga=excluded.cor_folga`, [req.conta.id, c, f]);
    auditar(req, c || f ? 'Trocou as cores da escala' : 'Voltou às cores padrão da escala');
    res.json({ ok: true, cor_marca: c, cor_folga: f });
  }));
  app.put('/api/empresa', L, soDono, erro(async (req, res) => {
    const b = req.body || {}, v = validaEmpresa(b, await configDe(req.conta.id));
    if (v.erro) return res.status(400).json(v);
    await salvaEmpresa(req.conta.id, v);
    if (limpa(b.nome)) await q('update usuarios set empresa=$1 where id=$2', [limpa(b.nome), req.conta.id]);
    auditar(req, 'Alterou os dados da empresa');
    res.json({ ok: true });
  }));

  // Escalinha: monta as respostas do quiz a partir do que a pessoa contou (áudio transcrito no aparelho ou texto)
  require('./escalinha.js')({ app, q, erro, limpa, L, soDono, limite, CICLOS: require('./public/scheduler.js').CICLOS, SETORES });

  // ---------- primeiro acesso: em um passo cria empresa, unidade, pessoas e já gera a escala ----------
  app.post('/api/onboarding', L, soDono, limite(20), erro(async (req, res) => {
    const b = req.body || {};
    if (b.empresa) {
      const v = validaEmpresa(b.empresa, await configDe(req.conta.id));
      if (v.erro) return res.status(400).json(v);
      await salvaEmpresa(req.conta.id, v);
      if (limpa(b.empresa.nome)) { await q('update usuarios set empresa=$1 where id=$2', [limpa(b.empresa.nome), req.conta.id]); req.conta.empresa = limpa(b.empresa.nome); }
    }
    const u = validaEquipe(b.unidade || {});
    const hora = v => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')) ? String(v) : null);
    const pessoas = (Array.isArray(b.pessoas) ? b.pessoas : []).map(p => ({ nome: limpa(p?.nome, 60), cargo: limpa(p?.cargo, 60),
      folga_fixa: fixos(p?.folga_fixa), folga_pref: fixosDias(p?.folga_pref), dias_semana: Math.max(1, Math.min(5, Math.round(+p?.dias_semana) || 5)),
      entrada: hora(p?.entrada), saida: hora(p?.saida), intervalo_min: p?.intervalo_min == null ? null : Math.max(0, Math.min(240, Math.round(+p.intervalo_min) || 0)),
      regime: ehCiclo(p?.regime) ? p.regime : '5x2', plantao_inicio: ehCiclo(p?.regime) ? dataValida(p?.plantao_inicio) || hojeBR() : null,
      fds_alterna: !ehCiclo(p?.regime) && (p?.fds_alterna === 0 || p?.fds_alterna === 1) ? p.fds_alterna : null, sem_feriado: !!p?.sem_feriado, turno: u.turnos.some(t => t.id === String(p?.turno)) ? String(p.turno) : null }))
      .map(p => { const t = p.turno && u.turnos.find(x => x.id === p.turno); return t ? { ...p, entrada: t.inicio, saida: t.fim } : p; })
      .filter(p => p.nome).slice(0, 200);
    if (!pessoas.length) return res.status(400).json({ erro: 'Informe pelo menos uma pessoa da equipe.' });
    const { rows: n } = await q('select count(*)::int c from equipes where usuario_id=$1', [req.conta.id]);
    if (n[0].c >= 300) return res.status(400).json({ erro: 'Limite de 300 unidades por empresa. Crie outra empresa em Mais.' });
    const { rows: [eq] } = await q('insert into equipes (usuario_id, nome, setor, abertos, minimo, horas_dia, abre, fecha, criticas, funcoes, feriados_config, cnpj, folgas_separadas, cep, uf, cidade, endereco, modelo, turnos) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) returning *',
      [req.conta.id, u.nome, u.setor, JSON.stringify(u.abertos), JSON.stringify(u.minimo), u.horas_dia, u.abre, u.fecha, JSON.stringify(u.criticas), JSON.stringify(u.funcoes), JSON.stringify(u.feriados_config), u.cnpj, u.folgas_separadas, u.cep, u.uf, u.cidade, u.endereco, u.modelo, JSON.stringify(u.turnos)]);
    if (b.empresa || !(await configDe(req.conta.id)).segmento) await q(`insert into empresa_config (conta_id, segmento) values ($1,$2)
      on conflict (conta_id) do update set segmento=coalesce(empresa_config.segmento, excluded.segmento)`, [req.conta.id, u.setor]);
    await q(`insert into funcionarios (equipe_id, nome, cargo, folga_fixa, folga_pref, dias_semana, entrada, saida, intervalo_min, regime, plantao_inicio, fds_alterna, sem_feriado, turno)
      select $1, x.nome, x.cargo, x.folga_fixa, x.folga_pref, x.dias_semana, x.entrada, x.saida, x.intervalo_min, x.regime, x.plantao_inicio, x.fds_alterna, coalesce(x.sem_feriado, false), x.turno
      from jsonb_to_recordset($2::jsonb) as x(nome text, cargo text, folga_fixa jsonb, folga_pref jsonb, dias_semana int, entrada text, saida text, intervalo_min int, regime text, plantao_inicio date, fds_alterna smallint, sem_feriado boolean, turno text)`,
    [eq.id, JSON.stringify(pessoas)]);
    if (Array.isArray(b.setores) && b.setores.length) await setores.criaLote(eq.id, b.setores);
    auditar(req, `Cadastrou a unidade ${u.nome} com ${pessoas.length} pessoa(s)`);
    let escala = null;
    if (req.conta.liberado) {
      const inicio = dataValida(b.inicio) || proximaSegunda();
      escala = await gerarParaEquipe(req, eq, inicio, Math.max(1, Math.min(8, +b.semanas || 4)));
    }
    res.json({ ok: true, equipe: eq, escala, liberado: req.conta.liberado, ...avisoPlano(req) });
  }));

  // ---------- várias empresas na mesma conta ----------
  // cria uma empresa nova (ex.: outro CNPJ, ou a empresa de um cliente). Quem criou é o dono dela.
  app.post('/api/empresas', logado, limite(20), erro(async (req, res) => {
    const nome = limpa(req.body?.nome, 80);
    if (!nome) return res.status(400).json({ erro: 'Escreva o nome da empresa.' });
    const { rows: n } = await q("select count(*)::int c from membros where usuario_id=$1 and papel='dono'", [req.u.id]);
    if (n[0].c >= 100) return res.status(400).json({ erro: 'Limite de 100 empresas por conta.' });
    const email = `empresa-${crypto.randomBytes(8).toString('hex')}@empresa.invalid`;
    const { rows } = await q(`insert into usuarios (nome, empresa, email, acesso_liberado, origem) values ($1,$2,$3,false,'empresa_extra') returning id`,
      [req.u.nome, nome, email]);
    await q("insert into membros (conta_id, usuario_id, papel) values ($1,$2,'dono')", [rows[0].id, req.u.id]);
    await q('insert into auditoria (conta_id, usuario_id, acao) values ($1,$2,$3)', [rows[0].id, req.u.id, `Criou a empresa ${nome}`]).catch(() => {});
    res.json({ id: rows[0].id, empresa: nome });
  }));

  // ---------- indique e ganhe ----------
  const novoCodigo = () => crypto.randomBytes(5).toString('base64url').replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 7).padEnd(6, 'x');
  // código de indicação da pessoa (cria na primeira vez)
  async function codigoDe(u) {
    let codigo = u.ref_codigo;
    for (let i = 0; !codigo && i < 5; i++) {
      const c = novoCodigo();
      const r = await q('update usuarios set ref_codigo=$1 where id=$2 and ref_codigo is null and not exists (select 1 from usuarios where ref_codigo=$1) returning ref_codigo', [c, u.id]);
      codigo = r.rows[0]?.ref_codigo || (await q('select ref_codigo from usuarios where id=$1', [u.id])).rows[0].ref_codigo;
    }
    return codigo;
  }
  app.get('/api/indicacao', logado, erro(async (req, res) => {
    const codigo = await codigoDe(req.u);
    // desconto: liberado depois de 7 dias (prazo de arrependimento do indicado); 'paga' = desconto já usado
    const { rows } = await q(`select count(*) filter (where status<>'cancelada')::int vendas,
        count(*) filter (where status='devida' and criado_em < now() - interval '7 days')::int liberados,
        count(*) filter (where status='devida' and criado_em >= now() - interval '7 days')::int em_espera,
        count(*) filter (where status='paga')::int usados
      from comissoes where afiliado_id=$1`, [req.u.id]);
    res.json({ codigo, link: `${APP_URL}/?ind=${codigo}`, percentual: PCT_COMISSAO, ...rows[0], cupom: rows[0].liberados && CUPOM_INDICACAO ? CUPOM_INDICACAO : null });
  }));
  app.put('/api/indicacao/pix', logado, erro(async (req, res) => {
    await q('update usuarios set pix=$1 where id=$2', [limpa(req.body?.pix, 120) || null, req.u.id]);
    res.json({ ok: true });
  }));

  // ---------- painel do contador: todas as empresas que ele atende ----------
  // Uma linha por empresa com o que o escritório precisa no mês: competências (6 meses), faltas e atestados,
  // quem está ausente hoje, se a empresa tem escala no mês, plano ativo ou vencido e o contato do dono.
  app.get('/api/contador', logado, erro(async (req, res) => {
    const hoje = hojeBR(), mesAt = hoje.slice(0, 7), mesAnt = somaDias(mesAt + '-01', -1).slice(0, 7);
    const meses = [mesAt]; for (let i = 0; i < 5; i++) meses.push(somaDias(meses[meses.length - 1] + '-01', -1).slice(0, 7));
    const { rows } = await q(`select m.conta_id id, coalesce(c.razao_social, u.empresa, u.nome) empresa, u.empresa nome_fantasia, c.cnpj, c.porte, c.uf, c.cidade,
        u.nome dono_nome, u.email dono_email, u.whatsapp dono_whatsapp, u.ultimo_acesso dono_acesso, m.criado_em desde,
        (u.acesso_liberado and (u.acesso_ate is null or u.acesso_ate > now())) plano_ativo,
        (u.acesso_liberado and u.acesso_ate is not null and u.acesso_ate <= now()) plano_vencido, u.acesso_ate,
        (select count(*)::int from equipes e where e.usuario_id=m.conta_id) unidades,
        (select count(*)::int from funcionarios f join equipes e on e.id=f.equipe_id where e.usuario_id=m.conta_id and f.ativo) funcionarios,
        (select coalesce(json_agg(fe.mes), '[]') from fechamentos fe where fe.conta_id=m.conta_id and fe.mes = any($4::text[])) fechados,
        to_char(u.criado_em at time zone 'America/Sao_Paulo', 'YYYY-MM') criada_mes,
        (select count(*)::int from ocorrencias o join funcionarios f on f.id=o.funcionario_id join equipes e on e.id=f.equipe_id
          where e.usuario_id=m.conta_id and o.tipo in ('falta','atestado') and o.inicio <= (($2 || '-01')::date + interval '1 month' - interval '1 day') and o.fim >= ($2 || '-01')::date) faltas_atestados_ant,
        (select count(*)::int from ocorrencias o join funcionarios f on f.id=o.funcionario_id join equipes e on e.id=f.equipe_id
          where e.usuario_id=m.conta_id and o.tipo in ('falta','atestado') and o.inicio <= (($3 || '-01')::date + interval '1 month' - interval '1 day') and o.fim >= ($3 || '-01')::date) faltas_atestados_at,
        (select count(distinct f.id)::int from ocorrencias o join funcionarios f on f.id=o.funcionario_id join equipes e on e.id=f.equipe_id
          where e.usuario_id=m.conta_id and f.ativo and o.tipo in ('ferias','atestado','afastamento','falta') and o.inicio <= $5::date and o.fim >= $5::date) ausentes_hoje,
        (select count(distinct f.id)::int from ocorrencias o join funcionarios f on f.id=o.funcionario_id join equipes e on e.id=f.equipe_id
          where e.usuario_id=m.conta_id and f.ativo and o.tipo='ferias' and o.inicio <= $5::date and o.fim >= $5::date) ferias_hoje,
        exists (select 1 from escalas s join equipes e on e.id=s.equipe_id where e.usuario_id=m.conta_id
          and s.inicio <= (($3 || '-01')::date + interval '1 month' - interval '1 day') and s.inicio + s.semanas * 7 > ($3 || '-01')::date) tem_escala,
        (select max(a.criado_em) from auditoria a where a.conta_id=m.conta_id and a.usuario_id=$1) visto_em
      from membros m join usuarios u on u.id=m.conta_id left join empresa_config c on c.conta_id=m.conta_id
      where m.usuario_id=$1 and m.papel='contador' order by 2`, [req.u.id, mesAnt, mesAt, meses, hoje]);
    // convite: o link de indicação do contador e quantos clientes vieram por ele
    const codigo = await codigoDe(req.u);
    const { rows: [ind] } = await q(`select count(*)::int indicados,
        count(*) filter (where exists (select 1 from membros m where m.conta_id=u.id and m.usuario_id=$1 and m.papel='contador'))::int com_acesso
      from usuarios u where u.indicado_por=$1`, [req.u.id]);
    res.json({ mes_anterior: mesAnt, mes_atual: mesAt, meses: meses.slice().reverse(),
      convite: { link: `${APP_URL}/?ind=${codigo}`, email: req.u.email, ...ind },
      empresas: rows.map(r => ({ ...r, porte_nome: PORTES[r.porte] || null })) });
  }));

  // o cliente veio pelo link do contador: o Início oferece liberar o acesso da contabilidade com um toque
  async function contadorQueIndicou(contaId) {
    const { rows: [r] } = await q(`select c.id, c.nome, c.email from usuarios u join usuarios c on c.id=u.indicado_por
      where u.id=$1 and c.senha_hash is not null
        and (c.origem='contador' or exists (select 1 from membros x where x.usuario_id=c.id and x.papel='contador'))
        and not exists (select 1 from membros m where m.conta_id=u.id and m.usuario_id=c.id)`, [contaId]);
    return r || null;
  }
  app.post('/api/contabilidade/indicacao', L, soDono, erro(async (req, res) => {
    const c = await contadorQueIndicou(req.conta.id);
    if (!c) return res.status(404).json({ erro: 'Não encontramos o contador que indicou.' });
    await q(`insert into membros (conta_id, usuario_id, papel) values ($1,$2,'contador') on conflict (conta_id, usuario_id) do nothing`, [req.conta.id, c.id]);
    const empresa = req.conta.empresa || req.u.nome;
    auditar(req, `Deu acesso de contador para ${c.email}`);
    await notificar(c.id, { tipo: 'contador', titulo: `${empresa} liberou o acesso para você`, texto: 'A empresa já aparece no seu painel.', link: 'contador', chave: `cliente:${req.conta.id}` });
    await fila.enfileirar(c.email, `${empresa} liberou o acesso para você`, modelo({
      titulo: `${empresa} já está no seu painel`,
      paragrafos: [`${req.u.nome} liberou o acesso da contabilidade para você na Sua Escala 5x2.`, 'Você vê a escala, as faltas, os atestados e baixa o fechamento do mês.'],
      botao: 'Abrir o painel', link: `${APP_URL}/app#contador`, rodape: rodapeSuporte,
    })).catch(() => {});
    res.json({ ok: true, nome: c.nome });
  }));

  // ---------- link da escala para os funcionários (só leitura, sem login) ----------
  app.post('/api/equipes/:id/link', LE, minhaEquipe, erro(async (req, res) => {
    let token = req.equipe.link_token;
    if (!token || req.body?.novo) {
      token = crypto.randomBytes(12).toString('base64url');
      await q('update equipes set link_token=$1 where id=$2', [token, req.equipe.id]);
      auditar(req, `${req.equipe.link_token ? 'Trocou' : 'Criou'} o link da escala de ${req.equipe.nome} para os funcionários`);
    }
    res.json({ link: `${APP_URL}/e/${token}` });
  }));
  app.delete('/api/equipes/:id/link', LE, minhaEquipe, erro(async (req, res) => {
    await q('update equipes set link_token=null where id=$1', [req.equipe.id]);
    auditar(req, `Desligou o link da escala de ${req.equipe.nome}`);
    res.json({ ok: true });
  }));
  // escala das 4 semanas a partir da semana atual, pelo link da equipe (sem login)
  // cada pessoa leva a "versao" (resumo dos dias dela): mudou um dia, muda a versão e a ciência pede nova confirmação
  async function escalaDaEquipe(e) {
    const hoje = hojeBR(), dow = (new Date(hoje + 'T12:00:00Z').getUTCDay() + 6) % 7, de = somaDias(hoje, -dow), ate = somaDias(de, 27);
    const { rows: fs } = await q('select id, nome, cargo, entrada, saida, horarios_dia, horarios_data, oculto from funcionarios where equipe_id=$1 and ativo order by por_ultimo, nome', [e.id]);
    const { cel } = await vigentes(e.usuario_id, de, ate, e.id);
    const ctx = ctxDaUnidade(await ctxDe(e.usuario_id), e);
    const dias = Array.from({ length: 28 }, (_, i) => { const d = somaDias(de, i); return { data: d, dia: DIAS[i % 7], aberto: !!e.abertos[i % 7], feriado: feriado(d, ctx) }; });
    const pessoas = fs.map(f => {
      const ds = dias.map(d => { const c = cel.get(f.id + '|' + d.data) || ''; return c === 'P' ? '' : c; });
      // a versão só olha de hoje em diante: o dia que passou não pede nova ciência
      const futuro = dias.map((d, i) => d.data >= hoje && ds[i] ? d.data + ds[i] : '').filter(Boolean).join(',');
      return { id: f.id, nome: f.nome, cargo: f.cargo, horario: horarioDe(f), horarios: horariosDe(f), horarios_datas: datasDe(f), hora_base: f.entrada && f.saida ? `${f.entrada}–${f.saida}` : null, dias: ds, ...(f.oculto && { oculto: true }),
        versao: futuro ? crypto.createHash('sha1').update(futuro).digest('base64url').slice(0, 16) : '' };
    });
    return { empresa: e.empresa, equipe: e.nome, hoje, dias, pessoas };
  }
  async function equipeDoToken(token) {
    const { rows } = await q(`select e.*, coalesce(c.razao_social, u.empresa) empresa from equipes e join usuarios u on u.id=e.usuario_id
      left join empresa_config c on c.conta_id=e.usuario_id where e.link_token=$1`, [String(token || '').slice(0, 40)]);
    return rows[0] || null;
  }
  async function escalaPublica(token) {
    const e = await equipeDoToken(token);
    return e ? escalaDaEquipe(e) : null;
  }
  // a última ciência de cada pessoa da equipe
  async function cienciasDe(equipeId) {
    const { rows } = await q(`select distinct on (nome) nome, versao, dias, confirmado_em from ciencias where equipe_id=$1
      order by nome, confirmado_em desc`, [equipeId]);
    return new Map(rows.map(r => [r.nome, r]));
  }
  app.get('/api/publico/escala/:token', limite(60), erro(async (req, res) => {
    const e = await equipeDoToken(req.params.token);
    if (!e) return res.status(404).json({ erro: 'Link desligado ou inválido. Peça um novo ao seu gestor.' });
    const r = await escalaDaEquipe(e), ci = await cienciasDe(e.id);
    const { rows: tr } = await q(`select id, nome, de::text, para::text, motivo, status, resposta, criado_em from trocas
      where equipe_id=$1 and (status='pendente' or resolvido_em > now() - interval '30 days') order by criado_em desc limit 200`, [e.id]);
    r.pessoas = r.pessoas.map(({ id, ...p }) => {
      const c = ci.get(p.nome);
      return { ...p, ciente: c && c.versao === p.versao ? c.confirmado_em : null,
        // confirmou uma versão antiga: manda os dias que ela viu para o link marcar o que mudou
        antes: c && c.versao !== p.versao ? { em: c.confirmado_em, dias: c.dias } : null,
        trocas: tr.filter(t => t.nome === p.nome).map(({ nome, ...t }) => t) };
    });
    res.json(r);
  }));
  // "Li e estou ciente": grava a versão que a pessoa viu
  app.post('/api/publico/ciencia/:token', limite(20), erro(async (req, res) => {
    const e = await equipeDoToken(req.params.token);
    if (!e) return res.status(404).json({ erro: 'Link desligado. Peça um novo ao seu gestor.' });
    const r = await escalaDaEquipe(e), p = r.pessoas.find(x => x.nome === String(req.body?.nome || ''));
    if (!p) return res.status(400).json({ erro: 'Escolha seu nome na lista.' });
    if (!p.versao) return res.status(400).json({ erro: 'Ainda não tem escala para confirmar.' });
    if (String(req.body?.versao || '') !== p.versao) return res.status(409).json({ erro: 'A escala acabou de mudar. Confira de novo antes de confirmar.' });
    const dias = r.dias.map((d, i) => ({ data: d.data, c: p.dias[i] }));
    const { rows } = await q(`insert into ciencias (equipe_id, nome, versao, dias) values ($1,$2,$3,$4)
      on conflict (equipe_id, nome, versao) do update set nome=excluded.nome returning confirmado_em`, [e.id, p.nome, p.versao, JSON.stringify(dias)]);
    res.json({ ok: true, confirmado_em: rows[0].confirmado_em });
  }));
  // pedido de troca de folga: a pessoa escolhe a folga que quer mudar e o dia em que prefere folgar
  app.post('/api/publico/troca/:token', limite(10), erro(async (req, res) => {
    const e = await equipeDoToken(req.params.token);
    if (!e) return res.status(404).json({ erro: 'Link desligado. Peça um novo ao seu gestor.' });
    const r = await escalaDaEquipe(e), p = r.pessoas.find(x => x.nome === String(req.body?.nome || ''));
    if (!p) return res.status(400).json({ erro: 'Escolha seu nome na lista.' });
    const de = dataValida(req.body?.de), para = dataValida(req.body?.para), motivo = String(req.body?.motivo || '').trim().slice(0, 200) || null;
    const iDe = r.dias.findIndex(d => d.data === de), iPara = r.dias.findIndex(d => d.data === para);
    if (iDe < 0 || iPara < 0 || de <= r.hoje || para <= r.hoje) return res.status(400).json({ erro: 'Escolha dias a partir de amanhã.' });
    if (p.dias[iDe] !== 'F') return res.status(400).json({ erro: 'Escolha uma das suas folgas.' });
    if (p.dias[iPara] !== 'T' || !r.dias[iPara].aberto) return res.status(400).json({ erro: 'Escolha um dia em que você trabalha.' });
    if (Math.floor(iDe / 7) !== Math.floor(iPara / 7)) return res.status(400).json({ erro: 'Escolha um dia da mesma semana da folga.' });
    const { rows: [{ n }] } = await q(`select count(*)::int n from trocas where equipe_id=$1 and nome=$2 and status='pendente'`, [e.id, p.nome]);
    if (n >= 3) return res.status(429).json({ erro: 'Você já tem 3 pedidos esperando resposta. Aguarde o gestor responder.' });
    const { rows: dup } = await q(`select 1 from trocas where equipe_id=$1 and nome=$2 and de=$3 and status='pendente'`, [e.id, p.nome, de]);
    if (dup.length) return res.status(409).json({ erro: 'Você já pediu para trocar essa folga. Aguarde a resposta.' });
    await q(`insert into trocas (equipe_id, funcionario_id, nome, de, para, motivo) values ($1,$2,$3,$4,$5,$6)`, [e.id, p.id, p.nome, de, para, motivo]);
    await notificar(e.usuario_id, { tipo: 'pedido', papel: 'dono', titulo: `${p.nome} pediu para trocar uma folga`,
      texto: `Folga de ${br(de)} para ${br(para)} (${e.nome}).${motivo ? ' Motivo: ' + motivo : ''}`, link: 'escala/pedidos' });
    res.json({ ok: true });
  }));

  // ---------- no app: quem confirmou a escala e os pedidos de troca ----------
  app.get('/api/equipes/:id/ciencias', L, minhaEquipe, erro(async (req, res) => {
    const r = await escalaDaEquipe({ ...req.equipe, empresa: '' }), ci = await cienciasDe(req.equipe.id);
    res.json({ link: !!req.equipe.link_token, pessoas: r.pessoas.map(p => {
      const c = ci.get(p.nome);
      return { id: p.id, nome: p.nome, cargo: p.cargo, tem_escala: !!p.versao,
        status: !p.versao ? 'sem' : !c ? 'nao' : c.versao === p.versao ? 'ciente' : 'mudou', confirmado_em: c?.confirmado_em || null };
    }) });
  }));
  app.get('/api/trocas', L, erro(async (req, res) => {
    const { rows } = await q(`select t.id, t.equipe_id, e.nome equipe, t.nome, t.de::text, t.para::text, t.motivo, t.status, t.resposta, t.criado_em, t.resolvido_em
      from trocas t join equipes e on e.id=t.equipe_id where e.usuario_id=$1 and ($2::int is null or e.id=$2)
      and (t.status='pendente' or t.resolvido_em > now() - interval '30 days') order by t.status='pendente' desc, t.criado_em desc limit 100`,
    [req.conta.id, +req.query.equipe || null]);
    res.json(rows);
  }));
  // troca uma célula da escala salva mais nova que cobre o dia (o mesmo caminho do ajuste à mão, com o registro para o refazer)
  async function poeCelula(client, equipeId, fid, data, valor) {
    const { rows } = await client.query(`select * from escalas where equipe_id=$1 and inicio <= $2 and inicio + semanas * 7 > $2::date
      order by criado_em desc for update`, [equipeId, data]);
    const esc = rows.find(x => x.funcionarios.some(f => +f.id === +fid));
    if (!esc) return false;
    const i = Math.round((Date.parse(data) - Date.parse(String(esc.inicio).slice(0, 10))) / 864e5), s = Math.floor(i / 7), d = i % 7;
    const f = esc.funcionarios.findIndex(x => +x.id === +fid);
    if (!Array.isArray(esc.dados[s]?.[f])) return false;
    esc.dados[s][f][d] = valor;
    let ajustes = Array.isArray(esc.ajustes) ? esc.ajustes : [];
    if (valor === 'F') ajustes = ajustes.filter(a => !(a.semana === s && a.funcionario === f && a.dia === d));
    const overrides = (Array.isArray(esc.overrides) ? esc.overrides : []).filter(o => !(+o.fid === +fid && o.data === data));
    overrides.push({ fid: +fid, data, valor });
    await client.query('update escalas set dados=$1, ajustes=$2, overrides=$3 where id=$4', [JSON.stringify(esc.dados), JSON.stringify(ajustes), JSON.stringify(overrides), esc.id]);
    return true;
  }
  app.post('/api/trocas/:id/:acao(aprovar|recusar)', LE, erro(async (req, res) => {
    const { rows } = await q(`select t.*, t.de::text de, t.para::text para, e.nome equipe from trocas t join equipes e on e.id=t.equipe_id
      where t.id=$1 and e.usuario_id=$2`, [+req.params.id || 0, req.conta.id]);
    const t = rows[0];
    if (!t) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    if (t.status !== 'pendente') return res.status(409).json({ erro: 'Esse pedido já foi respondido.' });
    const resposta = String(req.body?.resposta || '').trim().slice(0, 200) || null;
    if (req.params.acao === 'recusar') {
      await q(`update trocas set status='recusada', resposta=$2, resolvido_em=now(), resolvido_por=$3 where id=$1`, [t.id, resposta, req.u.id]);
      auditar(req, `Recusou o pedido de ${t.nome} para trocar a folga de ${br(t.de)} por ${br(t.para)}`);
      return res.json({ ok: true });
    }
    if (!req.conta.liberado) return res.status(402).json(semAcesso(req));
    if (t.de <= hojeBR()) return res.status(409).json({ erro: 'A folga pedida já passou. Recuse o pedido.' });
    const travado = await mesFechadoEntre(req.conta.id, t.de < t.para ? t.de : t.para, t.de < t.para ? t.para : t.de);
    if (travado) return res.status(409).json({ erro: erroFechado(travado) });
    const oc = await ocorrenciasDe([t.funcionario_id], t.de < t.para ? t.de : t.para, t.de < t.para ? t.para : t.de);
    if (oc.some(o => o.inicio <= t.para && o.fim >= t.para || o.inicio <= t.de && o.fim >= t.de))
      return res.status(409).json({ erro: 'Um desses dias tem ausência lançada. Resolva a ausência antes de aprovar.' });
    const client = await pool.connect();
    try {
      await client.query('begin');
      const ok = await poeCelula(client, t.equipe_id, t.funcionario_id, t.de, 'T') && await poeCelula(client, t.equipe_id, t.funcionario_id, t.para, 'F');
      if (!ok) { await client.query('rollback'); return res.status(409).json({ erro: 'A escala desses dias mudou. Ajuste direto na escala e recuse o pedido.' }); }
      await client.query(`update trocas set status='aprovada', resposta=$2, resolvido_em=now(), resolvido_por=$3 where id=$1`, [t.id, resposta, req.u.id]);
      await client.query('commit');
    } catch (e) { await client.query('rollback').catch(() => {}); throw e; } finally { client.release(); }
    auditar(req, `Aprovou o pedido de ${t.nome}: folga de ${br(t.de)} passou para ${br(t.para)} (${t.equipe})`);
    res.json({ ok: true });
  }));
  // a mesma escala em CSV: o Google Planilhas puxa com =IMPORTDATA("link") e se atualiza sozinho
  app.get('/api/publico/planilha/:token', limite(120), erro(async (req, res) => {
    const r = await escalaPublica(String(req.params.token || '').replace(/\.csv$/, ''));
    res.set('Content-Type', 'text/csv; charset=utf-8').set('Cache-Control', 'no-store');
    if (!r) return res.status(404).send('"Link desligado. Gere um novo na Sua Escala 5x2."\n');
    const c = v => `"${textoPlanilha(v).replace(/"/g, '""')}"`, dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
    const L = [[`${r.equipe} — escala (atualiza sozinha)`], []];
    for (let s = 0; s < 4; s++) {
      const ds = r.dias.slice(s * 7, s * 7 + 7);
      L.push([`Semana de ${dm(ds[0].data)} a ${dm(ds[6].data)}`]);
      L.push(['Pessoa', ...ds.map(d => `${d.dia} ${dm(d.data)}${d.feriado ? ' (feriado)' : ''}`)]);
      for (const p of r.pessoas.filter(x => !x.oculto)) L.push([p.horario ? `${p.nome} (${p.horario})` : p.nome, ...p.dias.slice(s * 7, s * 7 + 7).map((x, i) => !ds[i].aberto ? 'Fechado' : x === 'T' ? 'Trabalha' : x === 'F' ? 'FOLGA' : COD_NOME[x] || '')]);
      L.push([]);
    }
    L.push(['Feita na Sua Escala 5x2, dentro da nova lei. Feriado trabalhado: pague em dobro ou dê outra folga.']);
    res.send(L.map(l => l.map(c).join(',')).join('\n') + '\n');
  }));

  // ---------- histórico ----------
  app.get('/api/historico', L, erro(async (req, res) => {
    const { rows } = await q(`select a.id, a.criado_em, a.acao, coalesce(u.nome, 'Sistema') quem from auditoria a
      left join usuarios u on u.id=a.usuario_id where a.conta_id=$1 order by a.id desc limit 300`, [req.conta.id]);
    res.json(rows);
  }));

  // ---------- o que a contabilidade fez (só o dono vê) ----------
  app.get('/api/contabilidade/atividade', L, soDono, erro(async (req, res) => {
    await foto.garante().catch(() => {});
    const { rows } = await q(`select a.id, a.criado_em, a.acao, u.id usuario_id, u.nome, u.foto_em from auditoria a
      join membros m on m.usuario_id=a.usuario_id and m.conta_id=a.conta_id and m.papel='contador'
      join usuarios u on u.id=a.usuario_id where a.conta_id=$1 order by a.id desc limit 40`, [req.conta.id]);
    res.json(rows);
  }));

  // ---------- acessos: gestor e contador ----------
  app.get('/api/membros', L, soDono, erro(async (req, res) => {
    await foto.garante().catch(() => {});
    const { rows } = await q(`select m.id, m.papel, m.criado_em, u.id usuario_id, u.foto_em, u.nome, u.email, u.senha_hash is not null ativo, u.ultimo_acesso
      from membros m join usuarios u on u.id=m.usuario_id where m.conta_id=$1 order by m.criado_em`, [req.conta.id]);
    res.json(rows);
  }));
  app.post('/api/membros', L, soDono, limite(20), erro(async (req, res) => {
    const email = limpa(req.body?.email, 160).toLowerCase(), nome = limpa(req.body?.nome);
    const papel = ['gestor', 'contador'].includes(req.body?.papel) ? req.body.papel : 'contador';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ erro: 'Informe um e-mail válido.' });
    if (email === req.u.email) return res.status(400).json({ erro: 'Esse é o seu próprio e-mail.' });
    const { rows: n } = await q('select count(*)::int c from membros where conta_id=$1', [req.conta.id]);
    if (n[0].c >= 20) return res.status(400).json({ erro: 'Limite de 20 acessos por empresa.' });
    // cada convite manda um e-mail: no máximo 30 por dia por empresa (tirar e pôr de novo não pode virar disparo de e-mail)
    const { rows: [dia] } = await q("select count(*)::int c from auditoria where conta_id=$1 and acao like 'Deu acesso de %' and criado_em > now() - interval '24 hours'", [req.conta.id]);
    if (dia.c >= 30) return res.status(429).json({ erro: 'Muitos convites hoje. Tente de novo amanhã.' });
    let { rows: [u] } = await q('select * from usuarios where email=$1', [email]);
    // o link de criar senha só volta para quem convidou se a conta acabou de nascer neste convite.
    // Conta que já existia sem senha (comprou e não criou a senha, ou foi convidada por outra empresa) recebe só por e-mail:
    // devolver o link deixaria qualquer um tomar a conta de outra pessoa.
    let novo = false;
    if (!u) {
      const r = await q(`insert into usuarios (nome, email, origem) values ($1,$2,'convite') on conflict (email) do nothing returning *`, [nome || email.split('@')[0], email]);
      if (r.rows[0]) { u = r.rows[0]; novo = true; } else ({ rows: [u] } = await q('select * from usuarios where email=$1', [email]));
    }
    await q(`insert into membros (conta_id, usuario_id, papel) values ($1,$2,$3)
      on conflict (conta_id, usuario_id) do update set papel=excluded.papel`, [req.conta.id, u.id, papel]);
    const empresa = req.conta.empresa || req.u.nome;
    const link = u.senha_hash ? `${APP_URL}/app` : await criaLink(u.id, 24 * 14);
    await fila.enfileirar(email, `${req.u.nome} liberou seu acesso à escala da ${empresa}`, modelo({
      titulo: `Você tem acesso à escala da ${empresa}`,
      paragrafos: [
        `${req.u.nome} liberou seu acesso como ${PAPEL_NOME[papel].toLowerCase()} na Sua Escala 5x2.`,
        papel === 'contador' ? 'Você pode ver as escalas, folgas, férias, atestados e baixar o fechamento do mês em planilha.' : 'Você pode montar e ajustar escalas, lançar férias, atestados e faltas.',
        u.senha_hash ? 'Entre com o seu e-mail e senha de sempre e escolha a empresa no menu.' : 'Clique no botão para criar sua senha. O link vale 14 dias.',
      ],
      botao: u.senha_hash ? 'Entrar na Sua Escala 5x2' : 'Criar minha senha', link, rodape: rodapeSuporte,
    }));
    auditar(req, `Deu acesso de ${PAPEL_NOME[papel].toLowerCase()} para ${email}`);
    if (papel === 'contador') await notificar(u.id, { tipo: 'contador', titulo: `${empresa} liberou o acesso para você`, texto: 'A empresa já aparece no seu painel.', link: 'contador', chave: `cliente:${req.conta.id}` });
    res.json({ ok: true, link: novo ? link : null });
  }));
  app.patch('/api/membros/:mid', L, soDono, erro(async (req, res) => {
    const papel = ['gestor', 'contador'].includes(req.body?.papel) ? req.body.papel : null;
    if (!papel) return res.status(400).json({ erro: 'Papel inválido.' });
    // o acesso de dono (quem criou a empresa extra) não muda de papel nem é removido por aqui
    const { rows } = await q(`update membros m set papel=$1 from usuarios u where m.id=$2 and m.conta_id=$3 and m.papel<>'dono' and u.id=m.usuario_id returning u.email`,
      [papel, +req.params.mid || 0, req.conta.id]);
    if (!rows[0]) return res.status(404).json({ erro: 'Acesso não encontrado.' });
    auditar(req, `Mudou ${rows[0].email} para ${PAPEL_NOME[papel].toLowerCase()}`);
    res.json({ ok: true });
  }));
  app.delete('/api/membros/:mid', L, soDono, erro(async (req, res) => {
    const { rows } = await q(`delete from membros m using usuarios u where m.id=$1 and m.conta_id=$2 and m.papel<>'dono' and u.id=m.usuario_id returning u.email`,
      [+req.params.mid || 0, req.conta.id]);
    if (rows[0]) auditar(req, `Removeu o acesso de ${rows[0].email}`);
    res.json({ ok: true });
  }));
};
