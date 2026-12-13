// Sua Escala 5x2 — o que vem do link do colaborador para o app do gestor:
// quem confirmou "Li e estou ciente" e os pedidos de troca de folga (aprovar aplica na escala; recusar só responde).
const DIA_SEM = d => DIAS[(new Date(d + 'T12:00:00').getDay() + 6) % 7];
const diaCurto = d => `${DIA_SEM(d)} ${dm(d)}`;
const ST_CI = { ciente: ['ok', 'Confirmou'], mudou: ['mudou', 'Escala mudou, falta confirmar de novo'], nao: ['nao', 'Ainda não confirmou'], sem: ['sem', 'Sem escala no período'] };

// faixa no topo da Escala: pedidos esperando resposta + quantos já confirmaram
async function pintaColab() {
  const alvo = $('#escColab');
  if (!alvo || !atual) return;
  const eq = atual.id;
  const [tr, ci] = await Promise.all([api(`/api/trocas?equipe=${eq}`).catch(() => []), api(`/api/equipes/${eq}/ciencias`).catch(() => null)]);
  if (!atual || atual.id !== eq || !$('#escColab')) return;
  const pend = tr.filter(t => t.status === 'pendente');
  let h = pend.map(t => `<div class="aviso amarelo aviso-acao ped-troca">${avc(t.nome)}<span><b>${esc(t.nome)}</b> pediu para folgar <b>${diaCurto(t.para)}</b> em vez de ${diaCurto(t.de)}${t.motivo ? `<small>“${esc(t.motivo)}”</small>` : ''}</span>
    ${podeEditar() ? `<button type="button" class="btn-mini" data-ok="${t.id}">Aprovar</button><button type="button" class="btn-mini sec" data-nao="${t.id}">Recusar</button>` : ''}</div>`).join('');
  if (ci && ci.link) {
    const com = ci.pessoas.filter(p => p.tem_escala), ok = com.filter(p => p.status === 'ciente').length, mud = com.filter(p => p.status === 'mudou').length;
    if (com.length) h += `<button type="button" class="ci-faixa" id="ciVer"><span class="ci-barra"><i style="width:${Math.round(ok / com.length * 100)}%"></i></span>
      <span><b>${ok} de ${com.length}</b> confirmaram que leram a escala${mud ? ` · ${plural(mud, 'precisa', 'precisam')} confirmar de novo` : ''}</span><span class="ci-ver">Ver quem</span></button>`;
  }
  alvo.innerHTML = h;
  $$('#escColab [data-ok]').forEach(b => b.onclick = () => respondeTroca(+b.dataset.ok, 'aprovar', b));
  $$('#escColab [data-nao]').forEach(b => b.onclick = () => respondeTroca(+b.dataset.nao, 'recusar', b));
  if ($('#ciVer')) $('#ciVer').onclick = () => folhaColab(ci, tr);
}
async function respondeTroca(id, acao, b) {
  let resposta = '';
  if (acao === 'recusar') { resposta = prompt('Quer explicar o motivo? (opcional, a pessoa vê no link)'); if (resposta === null) return; }
  b.disabled = true;
  try {
    await api(`/api/trocas/${id}/${acao}`, { method: 'POST', body: { resposta } });
    toast(acao === 'aprovar' ? 'Troca aprovada. A escala já mudou e a pessoa vê no link.' : 'Pedido recusado. A pessoa vê a resposta no link.');
    if (acao === 'aprovar') telaEscala(); else pintaColab();
  } catch (e) { toast(e.message); b.disabled = false; }
}
// folha "Ciência da escala": como está cada um e os pedidos dos últimos 30 dias
async function folhaColab(ci, tr) {
  if (!atual) return;
  ci = ci || await api(`/api/equipes/${atual.id}/ciencias`);
  tr = tr || await api(`/api/trocas?equipe=${atual.id}`);
  const quando = t => t ? `${new Date(t).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })} às ${new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })}` : '';
  const ST_TR = { pendente: 'Esperando', aprovada: 'Aprovado', recusada: 'Recusado' };
  folha(`<h2>Ciência da escala ${ii('ciencia')}</h2>
    <p class="dica" style="margin-top:4px">Cada colaborador abre o link da equipe, escolhe o nome e toca em <b>Li e estou ciente</b>. Se a escala dele mudar, ele confirma de novo.</p>
    ${ci.link ? '' : '<div class="aviso azul" style="margin-top:12px">A unidade ainda não tem link. Mande a escala pelo link da equipe em Enviar escala.</div>'}
    <ul class="ci-lista">${ci.pessoas.map(p => { const [k, t] = ST_CI[p.status]; return `<li>${avc(p.nome)}<span><b>${esc(p.nome)}</b><small>${esc(p.cargo || '')}</small></span><span class="ci-st ${k}">${t}${p.status === 'ciente' ? `<small>${quando(p.confirmado_em)}</small>` : ''}</span></li>`; }).join('')}</ul>
    <h3 style="margin-top:18px">Pedidos de troca de folga</h3>
    ${tr.length ? `<ul class="ci-lista">${tr.map(t => `<li>${avc(t.nome)}<span><b>${esc(t.nome)}</b><small>Folga de ${diaCurto(t.de)} para ${diaCurto(t.para)}${t.motivo ? ` · “${esc(t.motivo)}”` : ''}</small></span><span class="ci-st ${t.status === 'aprovada' ? 'ok' : t.status === 'recusada' ? 'nao' : 'mudou'}">${ST_TR[t.status]}</span></li>`).join('')}</ul>`
      : '<p class="dica" style="margin-top:6px">Nenhum pedido ainda. No link, cada colaborador pode pedir para trocar uma folga; o pedido aparece aqui e no sino.</p>'}
    <button class="btn cheio" style="margin-top:16px" data-ir="escala/publicar">Enviar o link da equipe</button>`);
}
