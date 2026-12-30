// Sua Escala 5x2 — app (JS puro). Um mecanismo só: abriu, vê a semana. Quem trabalha, quem folga.
// Toca no nome para trocar a folga ou lançar falta. A escala se monta e se ajusta sozinha.
const DIAS = Escala.DIAS, SETORES = Escala.SETORES, COD = Escala.COD_NOME;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const br = d => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '';
const dm = d => d.slice(8, 10) + '/' + d.slice(5, 7);
const soma = Escala.somaDias;
const DIA_LONGO = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const ROTULO = {ferias: 'Férias', atestado: 'Atestado', falta: 'Falta', afastamento: 'Afastamento', folga_extra: 'Folga extra', banco_horas: 'Banco de horas'};
const TIPOS = [
  ['falta', 'Faltou', 'sem avisar ou sem atestado'], ['atestado', 'Atestado', 'trouxe atestado médico'],
  ['ferias', 'Férias', 'a escala se refaz sozinha'], ['afastamento', 'Afastamento', 'INSS, licença'],
  ['folga_extra', 'Folga extra', 'compensação, banco'], ['banco_horas', 'Banco de horas', 'hora extra ou a menos']];
const CURTO = {T: 'T', F: 'F', V: 'FE', M: 'AT', X: 'FA', L: 'AF', E: 'FX', B: 'FB'};
// No Mês cada dia mostra a palavra inteira dentro da barrinha, nunca só a cor ou a letra.
// izinho (i dentro de um círculo): toca e aparece uma explicação curta. Use ii('chave') com um texto de II_TEXTO.
const II_TEXTO = {
  fx: 'Folga extra (FX): uma folga a mais, lançada à mão, além das 2 da semana que a 5x2 já dá. Não é falta e não desconta salário nem banco de horas. Acontece muito no Natal e no Ano Novo.',
  fb: 'Folga banco (FB): um dia de folga pago com as horas do banco. As horas de um dia de trabalho saem do saldo da pessoa sozinhas. Não digite o negativo de novo na planilha.',
  turnos: 'Turno é um horário fixo dentro do dia (manhã, tarde, noite ou plantão). Cada pessoa fica num turno e a escala garante o mínimo de gente em cada um, todo dia aberto. Para o plantão de 12 horas use o modelo dia e noite.',
  minimo: 'Quantas pessoas trabalham no dia e, entre parênteses, o mínimo que você definiu em Menu → Configurações → Funcionamento. Em vermelho: faltou gente.',
  saldoAntes: 'Horas que a pessoa já trazia antes deste mês. Só dá para digitar no primeiro mês dela; depois vem sozinho do mês anterior.',
  noMes: 'Soma do mês: as horas digitadas em cada dia mais a folga banco (FB) e o que foi lançado à mão em Ausências.',
  saldo: 'Saldo de antes mais o mês. Positivo: a empresa deve horas para a pessoa. Negativo: a pessoa deve horas para a empresa.',
  prazo: 'Tempo para compensar as horas do banco: 6 meses com acordo individual por escrito, 12 meses só com acordo ou convenção coletiva (CLT, art. 59). Hora não compensada no prazo é paga como hora extra.',
  feriadoAbre: 'Marcado: o feriado vira dia de trabalho, e quem trabalha recebe em dobro ou ganha outra folga. Desmarcado: ninguém trabalha e cada pessoa continua com as 2 folgas da semana. Se a unidade abre aos domingos, vem marcado.',
  descontar: 'Marcado: vira FB (folga banco) e as horas do dia saem do banco de horas. Desmarcado: fica FX (folga extra), uma folga a mais sem desconto.',
  folgaAlterna: 'Para quem troca de folga toda semana. Ex.: numa semana folga quinta e sexta, na outra sábado e domingo. Marque a folga fixa de uma semana, os dias da outra semana e em qual das duas estamos agora. O app alterna sozinho dali em diante.',
  foraBanco: 'Quem entra no banco de horas aparece na Planilha do mês e nos saldos. Prestador de serviço e cargo de confiança já ficam fora sozinhos; marque aqui se algum deles também tem banco de horas. As horas que já foram lançadas ficam guardadas e voltam se você marcar de novo.',
  prestador: 'Para quem não é empregado CLT (autônomo, PJ, médico ou veterinário terceirizado). O app aceita até 6 dias de trabalho, tira a pessoa da conta de horas e do rodízio de domingo da CLT, e ela continua contando na cobertura do dia. Use folga fixa e "Dias com horário diferente" para o combinado com ela.', soFds: 'Para o plantonista de fim de semana: a pessoa trabalha todo sábado, todo domingo e todo feriado em que a unidade abre, e folga nos outros dias, sem entrar no rodízio de folgas. Se a unidade fecha no feriado, ela folga também.', confianca: 'Gerente ou quem tem cargo de confiança (CLT, art. 62, II): fica fora do controle de jornada, então o app não avisa horas por dia ou por semana e aceita até 6 dias de trabalho. O descanso semanal continua: pelo menos 1 dia de folga por semana (Lei 605/49). O dia em que a unidade fecha conta como esse descanso. Na escala aparece um escudo ao lado do nome. Para valer, a pessoa precisa ter poder de gestão e, em geral, gratificação de pelo menos 40% do salário. Confirme com o contador.',
  horaDif: 'Para quem entra ou sai em outro horário em algum dia, como o sábado que fecha mais cedo. A escala, as horas da semana, o PDF e o link do colaborador mostram o horário certo de cada dia. Nos outros dias vale a entrada e a saída de cima.',
  jornada: '5x2: 5 dias de trabalho e 2 folgas por semana. Plantão (12x36, 12x60, 24x48, 24x72, 24x96): um plantão e depois os dias de descanso. Ciclos (2x2, 3x3, 4x2, 6x2, 5x1): dias seguidos de trabalho e de folga, contados do primeiro dia. Quem faz plantão de 12 horas precisa estar numa jornada de plantão; na 5x2 a escala acusa fora da lei.',
  folgaFixa: 'O dia que a pessoa sempre folga, se vocês combinaram. O app monta a outra folga em volta. Mudar aqui refaz a escala a partir da semana que vem.',
  ultimo: 'Coloca a pessoa no fim da lista da escala, por exemplo o gerente.',
  competencia: 'Competência é o mês de referência da folha. Fechar congela os números do mês e avisa a contabilidade. Só o dono reabre.',
  horasSetor: 'Quantas horas cada pessoa deste setor trabalha por dia. Serve quando um setor tem jornada diferente do resto da unidade (ex.: recepção 8h24 e o resto em plantão). Em branco, vale o que está em Funcionamento.',
  horasDia: 'Quantas horas cada pessoa trabalha por dia nesta unidade, como no relógio (08:24 = 8 horas e 24 minutos). Se um setor tem outra jornada, mude no setor (Configurações → Setores). O app confere com o limite da semana: 42h a partir de 16/12/2026 (8h24 por dia em 5 dias). Quem faz plantão de 12h fica na jornada 12x36, no cadastro da pessoa.',
  minimoDia: 'Marque os dias em que a unidade abre e quantas pessoas precisam estar trabalhando em cada um. O app distribui as folgas sem deixar o dia abaixo desse número.',
  enviar: 'Manda a escala pronta para a equipe: imagem no WhatsApp, PDF, planilha ou o link da equipe, que cada um abre no celular sem login. A Escala individual manda só a agenda de uma pessoa.',
  ciencia: 'Cada colaborador abre o link da escala e toca em "Li e estou ciente". Se a escala dele mudar, ele precisa confirmar de novo. Os pedidos de troca de folga chegam aqui para você aprovar ou recusar.',
  fds: 'Revezar: num fim de semana a pessoa folga no sábado e trabalha no domingo, no seguinte o contrário, sozinho. "A escala decide" deixa o app escolher pelo rodízio de domingo da lei.',
  preferencia: 'Dias em que a pessoa prefere folgar. O app tenta, mas pode mudar para cobrir o mínimo do dia ou cumprir a lei. Para garantir, use a folga fixa.',
  feriadoPessoa: 'Marcado: nos feriados em que a unidade abre, a pessoa entra na escala normalmente (recebe o dia em dobro ou ganha outra folga). Desmarcado: ela folga em todo feriado e continua com as 2 folgas da semana, sem você lançar nada à mão.',
  diasSemana: 'Quantos dias a pessoa trabalha por semana. 5 = 2 folgas (a 5x2). Com 4 dias ela ganha 3 folgas toda semana. Se alguém aparece com folga demais, confira aqui.',
  telaColab: 'Aqui fica cada pessoa da equipe. Toque no nome para mudar função, setor, jornada (5x2, 12x36, só fim de semana), horário, folga fixa e dias por semana. A escala usa tudo isso para montar as folgas.',
  telaFuncoes: 'Função é o trabalho da pessoa: Caixa, Cozinha, Gerente. Crie as funções da unidade aqui e escolha a de cada colaborador. Renomear leva todo mundo junto. A função que não pode faltar em dia nenhum tem o mínimo em Configurações → Funcionamento.',
  telaSetores: 'Setor é uma parte da unidade com o próprio mínimo de gente por dia, como açougue, caixa ou cozinha. Sem setor, a escala vale para a unidade toda. Setor é o lugar; função é o trabalho.',
  telaAusencias: 'Falta, atestado, afastamento e folga extra. Lançou, a escala se ajusta sozinha e o lançamento entra no fechamento do mês. Dá para guardar a foto do atestado.',
  telaFerias: 'Quem está de férias e quem vai sair. Lance com antecedência: nos dias de férias a pessoa sai da escala e as folgas dos outros são refeitas para cobrir. Entra no fechamento do mês.',
  telaBanco: 'Horas a mais viram crédito e horas a menos viram débito. Digite na Planilha do mês, como na planilha do ponto. Folga banco (FB) desconta as horas de um dia. O saldo entra no fechamento.',
  contabilidade: 'Libere o e-mail do seu contador: ele vê as escalas, faltas, atestados e férias, e baixa o fechamento do mês, sem poder mudar nada. Não tem custo.',
};
// para cada izinho: [aula (#aula/...), categoria da Central de ajuda]
const II_LINK = { telaColab: [null, 'colaboradores'], telaFuncoes: ['funcoes', 'colaboradores'], telaSetores: ['setores', 'escala'], telaAusencias: ['ausencias', 'colaboradores'], telaFerias: ['ferias', 'colaboradores'], telaBanco: ['banco', 'banco'], fx: ['folgas', 'colaboradores'], fb: ['folgas', 'banco'], minimo: [null, 'escala'], saldoAntes: ['banco', 'banco'], noMes: ['banco', 'banco'], saldo: ['banco', 'banco'],
  prazo: ['banco', 'banco'], feriadoAbre: ['4', 'escala'], descontar: ['folgas', 'banco'], jornada: [null, 'colaboradores'], folgaFixa: ['folgas', 'colaboradores'], ultimo: [null, 'colaboradores'],
  competencia: [null, 'fechamento'], horasDia: ['virada', 'escala'], horasSetor: [null, 'escala'], minimoDia: [null, 'escala'], enviar: [null, 'publicar'], ciencia: [null, 'publicar'], fds: ['folgas', 'colaboradores'],
  preferencia: ['folgas', 'colaboradores'], contabilidade: [null, 'fechamento'], diasSemana: [null, 'colaboradores'], feriadoPessoa: ['4', 'escala'] };
const ii = k => II_TEXTO[k] ? `<button type="button" class="ii" data-ii="${k}" aria-label="O que é isso?" aria-expanded="false">i</button>` : '';
(function ligaII() {
  let pop = null, dono = null;
  const fecha = () => { if (pop) pop.remove(); if (dono) dono.setAttribute('aria-expanded', 'false'); pop = dono = null; };
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.ii');
    if (!b) { if (pop && !e.target.closest('.ii-pop')) fecha(); return; }
    e.preventDefault(); e.stopPropagation();
    if (dono === b) return fecha();
    fecha();
    pop = document.createElement('div'); pop.className = 'ii-pop'; pop.setAttribute('role', 'note');
    const k = b.dataset.ii, [aula, cat] = II_LINK[k] || [];
    pop.innerHTML = `<p>${esc(II_TEXTO[k] || '')}</p>${aula || cat ? `<div class="ii-links">${aula ? `<a href="#aula/${aula}">Ver a aula</a>` : ''}${cat ? `<button type="button" data-iicat="${cat}">Central de ajuda</button>` : ''}</div>` : ''}`;
    pop.querySelector('a')?.addEventListener('click', () => fecha());
    pop.querySelector('[data-iicat]')?.addEventListener('click', ev => { const c = ev.currentTarget.dataset.iicat; fecha(); ir('central/' + c); });
    document.body.appendChild(pop); dono = b; b.setAttribute('aria-expanded', 'true');
    // mini pop-up colado no i: à direita se couber, senão à esquerda, senão embaixo
    const r = b.getBoundingClientRect(), w = Math.min(230, innerWidth - 16);
    pop.style.width = w + 'px';
    const h = pop.offsetHeight, meio = r.top + r.height / 2;
    let left, top, lado;
    if (r.right + 8 + w <= innerWidth - 8) { lado = 'dir'; left = r.right + 8; top = meio - 18; }
    else if (r.left - 8 - w >= 8) { lado = 'esq'; left = r.left - 8 - w; top = meio - 18; }
    else { lado = 'baixo'; left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)); top = r.bottom + 8; }
    if (top + h > innerHeight - 8) top = Math.max(8, innerHeight - 8 - h);
    top = Math.max(8, top);
    pop.dataset.lado = lado; pop.style.left = left + 'px'; pop.style.top = top + 'px';
    pop.style.setProperty('--seta', lado === 'baixo' ? (r.left + r.width / 2 - left) + 'px' : (meio - top) + 'px');
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && pop) { const b = dono; fecha(); b?.focus(); } });
  addEventListener('scroll', () => pop && fecha(), true); addEventListener('hashchange', fecha);
})();
const PALAVRA_MES = {T: 'Trabalha', F: 'Folga', V: 'Férias', M: 'Atestado', X: 'Falta', L: 'Afastado', E: 'Folga extra', B: 'Folga banco'};
// "Resumido": a sigla (T, F, FE...), para caber o mês inteiro numa tela só. Escolha salva no aparelho (mes:curto).
const SIGLA_MES = {T: 'T', F: 'F', V: 'FE', M: 'AT', X: 'FA', L: 'AF', E: 'FX', B: 'FB'};
let mesSigla = false; // lido junto com esc:vista, depois que ler() existe
// no computador o mês cabe inteiro na tela (sem rolar para o lado): sempre com a sigla; no celular vale a chavinha Resumido
const mesCabe = () => typeof celular !== 'undefined' && !celular.matches;
const siglaMes = () => mesSigla || mesCabe();
const PAPEL = {dono: 'Dono', gestor: 'Gerente', contador: 'Contador'};
const PORTES = {mei: ['MEI', 'até 1 funcionário'], me: ['Microempresa', 'ME'], epp: ['Pequena empresa', 'EPP'], media: ['Média ou grande', ''], nao_sei: ['Não sei', 'vejo depois']};
const SEG_ORDEM = ['mercado', 'farmacia', 'varejo', 'restaurante', 'padaria', 'salao', 'clinica', 'academia', 'posto', 'escritorio', 'seguranca', 'hospital', 'hotel', 'industria', 'escola', 'logistica', 'callcenter', 'outro'];
const seg = k => SETORES[k] || SETORES.outro;

let eu = null, conta = null, equipes = [], atual = null, funcs = [], semana = null, semData = null, diaSel = null, modoEsc = 'dia', recem = false, modo = 'login', tipoCadastro = '';
let semsMes = null, quadroMesAtual = null, mesTodasDados = null; // mês: as semanas que o quadro carregou (o PDF do mês usa as mesmas)
const hojeIso = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const segundaDe = d => soma(d, -((new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7));
const mesAtual = () => hojeIso().slice(0, 7);
// a semana que importa: no sábado e no domingo já é a que vem (a atual está acabando)
const semanaInicial = () => { const h = hojeIso(), dow = new Date(h + 'T12:00:00').getDay(), s = dow === 0 || dow === 6 ? segundaDe(soma(h, 7)) : segundaDe(h); return s; };
const ler = k => { try { return localStorage.getItem(k); } catch { return null; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v ?? ''); } catch {} };
const podeEditar = () => conta && conta.papel !== 'contador';
const ehModoContador = () => eu?.contador && conta?.id === eu.id && !eu.empresa;
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const dataLonga = d => { const x = new Date(d + 'T12:00:00'); return `${DIA_LONGO[(x.getDay() + 6) % 7]}, ${x.getDate()} de ${MES[x.getMonth()]}`; };
const nomeCurto = n => { const t = String(n || '').trim(); return /\s\d+$/.test(t) ? t : t.split(' ')[0]; };
const naDia = d => (d >= 5 ? 'no ' : 'na ') + DIA_LONGO[d].toLowerCase();
const hora = h => { const [a, b] = String(h || '').split(':'); return a ? `${+a}h${b && b !== '00' ? b : ''}` : ''; };

async function api(url, opts = {}) {
  const headers = {'Content-Type': 'application/json'};
  if (conta?.id) headers['x-conta'] = conta.id;
  let r;
  try { r = await fetch(url, {method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined}); }
  catch (err) { window.Atualizando?.talvez(); throw new Error('Sem conexão com o servidor. Tente de novo em instantes.'); }
  // servidor reiniciando (atualização): o proxy responde 502/503/504 ou 404 em texto; mostra a Escalinha trabalhando
  if ([502, 503, 504].includes(r.status) || (r.status === 404 && !/json/.test(r.headers.get('content-type') || ''))) window.Atualizando?.talvez();
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (j.trocar_conta) { gravar('conta', ''); location.hash = ''; location.reload(); }
    const e = new Error(j.erro || 'Algo deu errado. Tente de novo.'); e.status = r.status; e.campo = j.campo; e.dados = j; throw e;
  }
  return j;
}
// toast(msg, desfazer?): com desfazer, mostra o botão "Desfazer" por 8 s e chama a ação inversa
function toast(msg, desfazer) {
  $$('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast' + (desfazer ? ' com-acao' : ''); t.setAttribute('role', 'status');
  const sp = document.createElement('span'); sp.textContent = msg; t.append(sp);
  if (desfazer) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-desfazer'; b.textContent = 'Desfazer';
    b.onclick = async () => { b.disabled = true; t.remove(); try { await desfazer(); toast('Desfeito.'); } catch (err) { toast(err.message); } };
    t.append(b);
  }
  document.body.append(t); setTimeout(() => t.remove(), desfazer ? 8000 : 3600);
}
// feriados da empresa (estado, cidade) + escolhas da unidade (abre, removidos, extras)
const ctxU = (u = atual) => ({...(conta?.ctx || {}), ...(u?.uf && {uf: u.uf}), config: Escala.configFeriados(u?.feriados_config, u?.abertos)});
// unidade já com escala publicada ou em uso: mudar horário ou folga de quem já trabalha pede cuidado (CLT, art. 468)
function avisoArt468() {
  return new Promise(ok => {
    folha(`<h2>Antes de mudar</h2><div class="nota" style="margin-top:8px">Mudar um horário que o colaborador já pratica pode exigir acordo e não pode prejudicar o colaborador (CLT, art. 468). Confira o contrato e a convenção coletiva.</div>
      <button class="btn cheio" id="a468Ok" style="margin-top:14px">Continuar</button><button class="btn cheio sec" id="a468Nao" style="margin-top:8px">Cancelar</button>`);
    $('#a468Ok').onclick = () => ok(true); $('#a468Nao').onclick = () => { fechaFolha(); ok(false); };
  });
}
async function copiar(texto, msg) { try { await navigator.clipboard.writeText(texto); toast(msg); } catch { prompt('Copie:', texto); } }
function folha(html) { $('#folhaCorpo').innerHTML = html; const d = $('#folha'); if (!d.open) { d.showModal(); d.focus(); } d.scrollTop = 0; return d; }
const fechaFolha = () => $('#folha').close();

// ================= entrada =================
// só entra quem comprou: a conta da empresa nasce no pagamento aprovado (o acesso chega por e-mail).
// O contador é o único que cria conta aqui, de graça.
function modoEntrada(m) {
  modo = m;
  const cont = m === 'contador';
  $$('.so-cad').forEach(x => x.classList.toggle('hide', !cont));
  $$('.so-login').forEach(x => x.classList.toggle('hide', cont));
  $('#entTit').textContent = cont ? 'Conta de contador' : 'Entrar';
  $('#entSub').textContent = cont ? 'Grátis. Depois, cada cliente libera o acesso dele para o seu e-mail.' : 'Use o e-mail da compra e a senha que você criou.';
  $('#entradaTitulo').textContent = cont ? 'Seus clientes liberam o acesso e você vê escalas, faltas e o fechamento do mês num lugar só.' : 'A escala da sua equipe pronta em 2 minutos, dentro da nova lei.';
  $('#btnEntrar').textContent = cont ? 'Criar conta de contador' : 'Entrar';
  $('#cSenha').autocomplete = cont ? 'new-password' : 'current-password';
  $('#erroEntrada').textContent = '';
}
$('#btnSouContador').onclick = () => modoEntrada('contador');
$('#btnVoltaLogin').onclick = () => modoEntrada('login');
$('#formEntrada').onsubmit = async e => {
  e.preventDefault(); $('#erroEntrada').textContent = ''; $('#btnEntrar').disabled = true;
  try {
    if (modo === 'login') await api('/api/login', {method: 'POST', body: {email: $('#cEmail').value, senha: $('#cSenha').value}});
    else {
      let ref = ''; try { ref = JSON.parse(localStorage.getItem('ind') || 'null')?.c || ''; } catch {}
      await api('/api/cadastro', {method: 'POST', body: {tipo: 'contador', nome: $('#cNome').value, email: $('#cEmail').value, senha: $('#cSenha').value, ref}});
      window.rastrear?.('CompleteRegistration');
    }
    await iniciar();
  } catch (err) { $('#erroEntrada').textContent = err.message; }
  $('#btnEntrar').disabled = false;
};
$('#btnEsqueci').onclick = () => { $('#eqEmail').value = $('#cEmail').value; $('#erroEsqueci').textContent = ''; $('#dlgEsqueci').showModal(); };
$('#formEsqueci').onsubmit = async e => {
  if (e.submitter?.value !== 'ok') return;
  e.preventDefault(); $('#btnEsqueciEnviar').disabled = true; $('#erroEsqueci').textContent = '';
  try { await api('/api/senha/esqueci', {method: 'POST', body: {email: $('#eqEmail').value}}); $('#dlgEsqueci').close(); toast('Se o e-mail tiver conta, o link chega em instantes. Olhe também o spam.'); }
  catch (err) { $('#erroEsqueci').textContent = err.message; }
  $('#btnEsqueciEnviar').disabled = false;
};
const tokenAcesso = new URLSearchParams(location.search).get('acesso');
async function telaSenha() {
  $('#telaEntrada').classList.remove('hide'); $('#formEntrada').classList.add('hide'); $('#formSenha').classList.remove('hide');
  let t;
  try { t = await api('/api/senha/token?t=' + encodeURIComponent(tokenAcesso)); }
  catch (err) {
    $('#sTitulo').textContent = 'Link expirado'; $('#sTexto').textContent = err.message;
    $('#formSenha').querySelectorAll('label,input,#sDados,#btnSenha').forEach(x => x.classList.add('hide'));
    $('#formSenha').insertAdjacentHTML('beforeend', '<a class="btn cheio" style="margin-top:16px" href="/app">Ir para o login</a>');
    return;
  }
  $('#sTitulo').textContent = t.tem_senha ? 'Crie uma senha nova' : 'Falta só criar sua senha';
  $('#sTexto').innerHTML = `Conta: <b>${esc(t.email)}</b>`;
  if (!t.tem_senha && !t.convidado) $('#sTexto').innerHTML = `Pagamento confirmado. Sua conta: <b>${esc(t.email)}</b>`;
  $('#sNome').value = t.nome || '';
  $('#sDados').classList.toggle('hide', !!t.tem_senha);
  $('#formSenha').onsubmit = async e => {
    e.preventDefault(); $('#erroSenha').textContent = '';
    if ($('#sSenha').value !== $('#sSenha2').value) return $('#erroSenha').textContent = 'As duas senhas não são iguais.';
    $('#btnSenha').disabled = true;
    try {
      await api('/api/senha/definir', {method: 'POST', body: {token: tokenAcesso, senha: $('#sSenha').value, nome: $('#sNome').value}});
      history.replaceState(null, '', '/app'); $('#formSenha').classList.add('hide'); $('#formEntrada').classList.remove('hide');
      await iniciar();
    } catch (err) { $('#erroSenha').textContent = err.message; }
    $('#btnSenha').disabled = false;
  };
}

// Nos apps das lojas (Google Play e App Store) a compra só pode ser pela própria loja: some com os links de checkout.
// checkout da Kiwify já abre com o e-mail da conta: a compra é ligada à conta pelo e-mail, então outro e-mail viraria outra conta
function comEmail(url, u = eu) {
  try { const x = new URL(url); if (/kiwify\.com/.test(x.hostname) && u?.email) { x.searchParams.set('email', u.email); if (u.nome) x.searchParams.set('name', u.nome); } return x.toString(); } catch { return url; }
}
function semCompraNoApp(u) {
  if (window.APP_LOJA && u) u.checkouts = null;
  else if (u?.checkouts) for (const k of Object.keys(u.checkouts)) if (u.checkouts[k]) u.checkouts[k] = comEmail(u.checkouts[k], u);
  return u;
}

// ================= início =================
async function iniciar() {
  try { eu = semCompraNoApp(await api('/api/eu')); } catch {
    $('#telaEntrada').classList.remove('hide'); $('#telaApp').classList.add('hide');
    const qs = new URLSearchParams(location.search);
    modoEntrada(qs.has('contador') ? 'contador' : 'login');
    return;
  }
  await iniciaPlay();
  const salva = +ler('conta') || null;
  const escolhida = eu.contas.find(c => c.id === salva) || (!eu.empresa && !eu.contador && eu.contas[1]) || eu.contas[0];
  conta = {id: escolhida.id};
  conta = await api('/api/conta');
  gravar('conta', conta.id);
  document.body.classList.toggle('so-leitura', !podeEditar());
  $('#telaEntrada').classList.add('hide'); $('#telaApp').classList.remove('hide');
  pintaLateral();
  await carregaEquipes();
  rota();
  carregaNotificacoes();
  carregaFoto();
}
async function carregaEquipes() {
  if (ehModoContador()) { equipes = []; atual = null; return pintaTopo(); }
  equipes = await api('/api/equipes');
  atual = equipes.find(e => e.id === +ler('unidade')) || equipes[0] || null;
  if (atual) { gravar('unidade', atual.id); funcs = await api(`/api/equipes/${atual.id}/funcionarios`); }
  await carregaSetores();
  pintaTopo();
}
// ===== setores da unidade (Empresa > Unidade > Setores > Colaboradores) =====
let setoresU = [], setorSel = []; // setorSel: ids dos setores escolhidos na Escala e no Publicar (vazio = todos; dá para escolher mais de um)
async function carregaSetores() {
  setoresU = atual && !ehModoContador() ? await api(`/api/equipes/${atual.id}/setores`).catch(() => []) : [];
  const ids = String(ler('setor:' + atual?.id) || '').split(',').map(Number).filter(Boolean);
  setorSel = ids.filter(i => setoresU.some(x => x.id === i));
}
const setorDe = id => funcs.find(f => f.id === id)?.setor_id ?? null;
const naVisao = f => !setorSel.length || (!!f && setorSel.includes(setorDe(f.id)));
const setoresVistos = () => setoresU.filter(s => setorSel.includes(s.id));
const setorVisto = () => { const v = setoresVistos(); return v.length === 1 ? v[0] : null; };
const nomeSetoresVistos = () => { const v = setoresVistos(); return v.length <= 2 ? v.map(s => s.nome).join(' + ') : v.length + ' setores'; };
// mínimo do que está na tela: o do setor; com mais de um setor, a soma dos mínimos deles em cada dia
const minVisto = min => { const v = setoresVistos(); return v.length ? min.map((_, d) => v.reduce((t, s) => t + ((s.minimo || [])[d] || 0), 0)) : min; };
const nomeVisao = () => atual.nome + (setoresVistos().length ? ' · ' + nomeSetoresVistos() : '');
const minSetor = s => { const m = (s.minimo || []).filter((x, i) => atual?.abertos?.[i]); return m.length ? Math.max(...m) : 0; };
function chipsSetor() {
  if (!setoresU.length) return '';
  const chip = (id, t, on) => `<button type="button" data-setor="${id}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(t)}</button>`;
  return `<div class="setor-chips" role="group" aria-label="Setor (toque em mais de um para juntar)">${chip('', 'Todos', !setorSel.length)}${setoresU.map(s => chip(s.id, s.nome, setorSel.includes(s.id))).join('')}</div>`;
}
function ligaChipsSetor(redesenha) {
  $$('[data-setor]').forEach(b => b.onclick = () => {
    const id = +b.dataset.setor || 0;
    setorSel = !id ? [] : setorSel.includes(id) ? setorSel.filter(x => x !== id) : [...setorSel, id];
    gravar('setor:' + atual.id, setorSel.join(',')); redesenha();
  });
}
function telaSetores() {
  queueMicrotask(() => pintaAbas('colaboradores', 'setores'));
  const v = $('#v-setores'), ed = podeEditar(), sugest = (seg(atual?.setor).funcoes || []).filter(n => !setoresU.some(s => s.nome.toLowerCase() === n.toLowerCase())).slice(0, 5);
  if (!atual) return ir('comecar');
  v.innerHTML = `<div class="abas" data-abas="colaboradores"></div><h1>Setores${ii('telaSetores')}<a class="h1-aula" href="#aula/setores">Ver a aula</a></h1>
    <p class="sub">Divida ${esc(atual.nome)} em setores, como açougue ou frente de caixa. Cada setor tem o próprio mínimo por dia, e a escala garante esse número.</p>
    ${ed ? `<form class="add-pessoa" id="formSetor"><input id="setNome" placeholder="Nome do setor. Ex.: Açougue" maxlength="60" autocomplete="off"><button class="btn">Adicionar</button></form>
      ${sugest.length ? `<p class="setor-sug">Sugestões: ${sugest.map(n => `<button type="button" class="chip-sug" data-sug="${esc(n)}">+ ${esc(n)}</button>`).join('')}</p>` : ''}` : ''}
    <ul class="lista-p">${setoresU.length ? setoresU.map(s => `<li data-sid="${s.id}"><div><b>${esc(s.nome)}</b><small>${plural(s.pessoas || 0, 'colaborador', 'colaboradores')} · ${minSetor(s) ? `pelo menos ${minSetor(s)} por dia` : 'sem mínimo'}${s.horas_dia != null ? ' · ' + Escala.hm(+s.horas_dia) + ' por dia' : ''}${Array.isArray(s.funcionamento) && s.funcionamento.some((a, d) => !a && atual.abertos[d]) ? ' · fecha ' + DIAS.filter((_, d) => !s.funcionamento[d] && atual.abertos[d]).join(', ') : ''}</small></div>${ed ? '<span class="seta">›</span>' : ''}</li>`).join('')
      : '<li class="lista-vazia"><b>Nenhum setor ainda</b><span class="dica">Sem setor, a escala vale para a unidade toda, como já é hoje.</span></li>'}</ul>
    ${setoresU.length ? '<p class="dica" style="margin-top:12px">Para colocar alguém em um setor, toque no colaborador em Colaboradores.</p><button class="btn sec cheio" data-ir="colaboradores" style="margin-top:8px">Ir para Colaboradores</button>' : ''}`;
  if (!ed) return;
  const cria = async nome => {
    try { await api(`/api/equipes/${atual.id}/setores`, {method: 'POST', body: {nome, minimo: atual.abertos.map(a => a ? 1 : 0)}}); await carregaSetores(); telaSetores(); toast(`Setor ${nome} criado. Agora coloque os colaboradores nele.`); }
    catch (err) { toast(err.message); }
  };
  $('#formSetor').onsubmit = e => { e.preventDefault(); const n = $('#setNome').value.trim(); if (!n) return $('#setNome').focus(); cria(n); };
  $$('[data-sug]').forEach(b => b.onclick = () => cria(b.dataset.sug));
  $$('#v-setores [data-sid]').forEach(li => li.onclick = () => folhaSetor(setoresU.find(s => s.id === +li.dataset.sid)));
}
function folhaSetor(s) {
  let n = minSetor(s);
  const total = s.pessoas || 0;
  folha(`<h2>${esc(s.nome)}</h2>
    <label for="stNome">Nome do setor</label><input id="stNome" value="${esc(s.nome)}" maxlength="60">
    <label>Dias que o setor abre</label><div class="dias-chip" id="stDias"></div>
    <p class="dica" style="margin-top:4px">Ex.: laboratório que só abre de segunda a sábado. Quem é do setor folga nos dias em que ele fecha.</p>
    <label for="stHoras">Horas de cada um por dia ${ii('horasSetor')}</label><input id="stHoras" type="text" inputmode="text" autocomplete="off" value="${s.horas_dia != null ? hhmmDia(s.horas_dia) : ''}" placeholder="${hhmmDia(+atual.horas_dia || 8)} (as da unidade)">
    <p class="dica" style="margin-top:4px">Em branco, vale o que está em Funcionamento (${Escala.hm(+atual.horas_dia || 8)}). Para 42h na semana em 5 dias, 8,4. Quem faz plantão 12x36 não depende disso: a jornada fica no cadastro da pessoa.</p>
    <label>Pelo menos quantos trabalhando por dia?</label>
    <div class="jn-dias"><button type="button" id="stMenos" aria-label="Menos um">−</button><output id="stVal"><b>${n}</b></output><button type="button" id="stMais" aria-label="Mais um">+</button></div>
    <p class="dica" id="stDica"></p>
    <p class="erro" id="stErro"></p>
    <button class="btn cheio" id="stSalvar">Salvar</button>
    <button class="btn cheio perigo" id="stApagar" style="margin-top:8px">Apagar o setor</button>`);
  const mostra = () => { $('#stVal').innerHTML = `<b>${n}</b>`; $('#stMenos').disabled = n <= 0;
    $('#stDica').textContent = n === 0 ? 'Sem mínimo: o setor serve só para organizar e filtrar a escala.' : total && n > total ? `O setor tem ${plural(total, 'colaborador', 'colaboradores')}. Coloque mais gente nele ou diminua o mínimo.` : `Vale para todo dia que ${atual.nome} abre.`; };
  const dias = atual.abertos.map((a, d) => a && (!Array.isArray(s.funcionamento) || s.funcionamento[d]) ? 1 : 0);
  const chipsDias = () => { $('#stDias').innerHTML = DIAS.map((d, i) => `<button type="button" data-d="${i}" class="${dias[i] ? 'on' : ''}" aria-pressed="${!!dias[i]}" ${atual.abertos[i] ? '' : 'disabled title="A unidade fecha neste dia"'}>${d}</button>`).join('');
    $$('#stDias button').forEach(b => b.onclick = () => { const i = +b.dataset.d; dias[i] = dias[i] ? 0 : 1; chipsDias(); }); };
  chipsDias();
  $('#stMenos').onclick = () => { n = Math.max(0, n - 1); mostra(); };
  $('#stMais').onclick = () => { n = Math.min(50, n + 1); mostra(); };
  mostra();
  $('#stSalvar').onclick = async () => {
    if (!dias.some(x => x)) { $('#stErro').textContent = 'Marque pelo menos um dia.'; return; }
    if ($('#stHoras').value.trim() && !(leHorasDia($('#stHoras').value) >= 1 && leHorasDia($('#stHoras').value) <= 24)) { toast('Horas por dia: escreva como no relógio, por exemplo 08:24.'); return; }
    try { await api(`/api/setores/${s.id}`, {method: 'PUT', body: {nome: $('#stNome').value, minimo: atual.abertos.map(a => a ? n : 0), funcionamento: atual.abertos.map((a, d) => a ? dias[d] : 1), horas_dia: $('#stHoras').value.trim() ? leHorasDia($('#stHoras').value) : null}}); fechaFolha();
      const antes = atual.abertos.map((a, d) => a && (!Array.isArray(s.funcionamento) || s.funcionamento[d]) ? 1 : 0).join();
      let msg = 'Salvo. As próximas semanas já seguem o setor.';
      if (antes !== dias.join() && total) { try { const r = await api(`/api/equipes/${atual.id}/refazer`, {method: 'POST', body: {de: hojeIso(), ate: soma(hojeIso(), 34), atual: true}}); semsMes = null; msg = r.refeito ? 'Salvo. A escala foi refeita a partir desta semana com os dias do setor.' : (r.aviso || msg); } catch (e) { msg = e.message; } }
      await carregaSetores(); semana = null; telaSetores(); toast(msg); }
    catch (err) { $('#stErro').textContent = err.message; }
  };
  $('#stApagar').onclick = async () => {
    if (!confirm(`Apagar o setor ${s.nome}? Os colaboradores continuam na unidade, só ficam sem setor.`)) return;
    try { await api(`/api/setores/${s.id}`, {method: 'DELETE'}); fechaFolha(); await carregaSetores(); funcs = await api(`/api/equipes/${atual.id}/funcionarios`); semana = null; telaSetores(); toast('Setor apagado.'); }
    catch (err) { $('#stErro').textContent = err.message; }
  };
}

function pintaTopo() {
  const sel = $('#selUnidade');
  sel.classList.toggle('hide', equipes.length < 2);
  // "Todas as unidades": abre o mês com o quadro de todas juntas (a escala é por unidade; ver todas é só leitura lado a lado)
  const vendoTodas = equipes.length > 1 && mesTodas && rotaAtual === 'escala/mes';
  sel.innerHTML = equipes.map(e => `<option value="${e.id}" ${!vendoTodas && e.id === atual?.id ? 'selected' : ''}>${esc(e.nome)}</option>`).join('')
    + (equipes.length > 1 ? `<option value="todas" ${vendoTodas ? 'selected' : ''}>Todas as unidades</option>` : '');
  $('#topoQuem').classList.toggle('hide', equipes.length > 1);
  const ini = (eu.nome || eu.email || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  $('#btnUser').innerHTML = typeof meuAvatar === 'function' ? meuAvatar() : ini; $('#muNome').textContent = eu.nome || ''; $('#muEmail').textContent = eu.email || '';
  $('#topoQuem').textContent = ehModoContador() ? eu.nome : conta.papel === 'contador' ? (conta.empresa || '') : (atual?.nome || conta.empresa || '');
}
async function trocaUnidade(id) {
  if (mesTodas) { mesTodas = false; gravar('mes:todas', ''); }
  atual = equipes.find(e => e.id === id) || atual; gravar('unidade', atual.id);
  funcs = await api(`/api/equipes/${atual.id}/funcionarios`); semana = null; await carregaSetores(); pintaTopo();
  if (/^#escala(\/(semana|mes))?$/.test(location.hash)) rota(); else ir('escala');
}
$('#selUnidade').onchange = () => { const v = $('#selUnidade').value; if (v === 'todas') { mesTodas = true; gravar('mes:todas', '1'); ir('escala/mes'); } else trocaUnidade(+v); };

// rotas: #inicio #escala[/semana|pessoa|mes|publicar] #colaboradores[/ausencias] #fechamento[/contabilidade] #mais #funcionamento #unidades #empresa #conta #aula #materiais #comecar #contador
window.onhashchange = () => { const d = $('#folha'); if (d && d.open && !/^#?escala\/publicar/.test(location.hash)) d.close(); rota(); };
const ir = h => { if (location.hash === '#' + h) rota(); else location.hash = h; };
window.ir = ir; // inicio.js e suporte.js chamam por window.ir
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ir]'); if (b) { e.preventDefault(); if ($('#folha').open) fechaFolha(); ir(b.dataset.ir); if (b.dataset.foco) setTimeout(() => { const x = document.getElementById(b.dataset.foco); if (x) { x.scrollIntoView({block: 'center'}); x.focus({preventScroll: true}); } }, 300); }
  if (e.target.closest('[data-faltar]')) { if (location.hash.startsWith('#colaboradores/ferias')) folhaAusencia({tipo: 'ferias', data: hojeIso()}); else folhaFaltar(); }
});
// endereços antigos (links salvos, avisos, e-mails) -> os de agora
const ALIAS = { resultado: 'escala', personalizar: 'escala', tabela: 'escala/mes', ocorrencias: 'colaboradores/ausencias', pessoas: 'colaboradores',
  equipe: 'colaboradores', 'equipe/faltas': 'colaboradores/ausencias', mes: 'fechamento', 'mes/contador': 'fechamento/contabilidade', acessos: 'fechamento/contabilidade',
  loja: 'funcionamento', lojas: 'unidades', mais: 'configuracoes', setores: 'colaboradores/setores' };
// ===== guia da jornada =====
// GET /api/jornada (app/jornada.js) lê os dados reais da empresa e devolve UM próximo passo para o papel de quem entrou.
// Cada tela principal mostra no máximo esse passo; o que ainda não serve para a etapa fica escondido.
let jor = null;
async function carregaJornada() { try { jor = await api('/api/jornada'); } catch { jor = null; } return jor; }
const fato = k => jor?.fatos?.[k];
const raizTela = r => String(r || '').split('/')[0];
// a faixa só aparece quando o passo é em outra tela; na tela do passo, o próprio botão dela fica em destaque
let ultGuia = null; // [vista, rota] da tela aberta, para repintar a faixa quando o passo muda
function pintaGuia(vista, v) {
  const sec = document.getElementById('v-' + vista); if (!sec) return;
  const velha = sec.querySelector(':scope > .guia'); if (velha) velha.outerHTML = '';
  $$(`#v-${vista} [data-guia-sec]`).forEach(b => { b.classList.remove('sec'); if (b.dataset.guiaSec === 'azul') b.classList.add('azul'); delete b.dataset.guiaSec; });
  const p = jor?.proximo;
  if (!p || !['escala', 'colaboradores', 'fechamento'].includes(v)) return;
  const aqui = raizTela(p.tela) === v && (p.tela === v || rotaAtual === p.tela);
  if (aqui && v !== 'colaboradores') return;
  const el = document.createElement('aside');
  el.className = 'guia'; el.setAttribute('aria-label', 'Próximo passo');
  el.innerHTML = `<div><small>Próximo passo</small><b>${esc(p.tit)}</b><span>${esc(p.txt)}</span></div>${aqui ? '' : `<button class="btn" data-ir="${esc(p.ir)}">${esc(p.btn)}</button>`}`;
  const abas = sec.querySelector(':scope > .abas');
  const antes = sec.querySelector(':scope > #escModos') || (abas ? abas.nextElementSibling : sec.firstElementChild);
  if (antes) sec.insertBefore(el, antes); else sec.append(el);
  // um destaque por tela: com a faixa, os botões em destaque da própria tela viram secundários
  if (!aqui) $$(`#v-${vista} .btn:not(.sec)`).forEach(b => { if (!b.closest('.guia') && !b.closest('.vazio') && !b.closest('.avaliador')) { b.dataset.guiaSec = b.classList.contains('azul') ? 'azul' : '-'; b.classList.add('sec'); b.classList.remove('azul'); } });
}
// rota -> seção da página
const VISTA = { configuracoes: () => 'mais', colaboradores: x => x === 'ausencias' || x === 'ferias' ? 'ocorrencias' : x === 'banco' ? 'banco' : x === 'funcoes' ? 'funcoes' : x === 'setores' ? 'setores' : 'pessoas', fechamento: x => x === 'contabilidade' ? 'acessos' : 'fechamento', relatorios: () => 'relatorios' };
let rotaAtual = '';
let mesTodas = ler('mes:todas') === '1'; // mês: quadro de todas as unidades juntas
// modo de ver a escala dentro de Dia/Semana/Mês: quadro (padrão), por colaborador ou agenda
let vistaEsc = ['quadro', 'pessoa', 'agenda'].includes(ler('esc:vista')) ? ler('esc:vista') : 'quadro';
mesSigla = ler('mes:curto') === '1';
async function rota() {
  if (!conta) return;
  let h = location.hash.slice(1) || '';
  const al = ALIAS[h] || ALIAS[h.split('/')[0]];
  if (al) { h = ALIAS[h] || al; history.replaceState(null, '', '#' + h); }
  let [v, extra] = h.split('/');
  if (v === 'escala' && ['agenda', 'pessoa'].includes(extra)) { vistaEsc = extra; gravar('esc:vista', extra); extra = 'semana'; history.replaceState(null, '', '#escala/semana'); }
  // #ajuda é do suporte (suporte.js abre o painel pelo próprio evento): a tela atual fica onde está
  if (v === 'ajuda') { if (rotaAtual) { history.replaceState(null, '', '#' + rotaAtual); return; } history.replaceState(null, '', location.pathname + location.search); h = ''; [v, extra] = []; }
  const mc = ehModoContador(), dono = conta.papel === 'dono', cont = conta.papel === 'contador';
  if (mc && !['contador', 'conta', 'configuracoes', 'aula', 'instalar', 'materiais', 'unidades', 'central'].includes(v)) v = 'contador';
  // contador dentro de uma empresa cliente: "Suas empresas" volta para o painel do escritório
  if (v === 'contador' && !mc && cont && eu.contador && conta.id !== eu.id) { gravar('conta', eu.id); gravar('unidade', ''); location.hash = 'contador'; location.reload(); return; }
  if (!v) v = cont ? 'fechamento' : 'inicio';
  // dono sem unidade: primeiro o cadastro completo da empresa, depois o quiz da escala
  if (!mc && dono && !equipes.length && !conta.cadastro_ok && !['comecar', 'cadastro', 'conta'].includes(v)) v = 'cadastro';
  if (!mc && dono && !equipes.length && ['escala', 'colaboradores', 'funcionamento'].includes(v)) v = 'inicio';
  if (v === 'comecar' && dono && !conta.cadastro_ok && extra !== 'unidade') v = 'cadastro';
  if (v === 'fechamento' && extra === 'contabilidade' && !dono) extra = '';
  const vista = VISTA[v] ? VISTA[v](extra) : v;
  if (!document.getElementById('v-' + vista) || (['empresa', 'cadastro'].includes(v) && !dono)
    || (['comecar', 'funcionamento'].includes(v) && !podeEditar())) return ir(mc ? 'contador' : cont ? 'fechamento' : 'inicio');
  $$('.vista').forEach(x => x.classList.toggle('hide', x.id !== 'v-' + vista));
  fechaGaveta();
  ['cadastro', 'comecar'].forEach(k => { if (k !== v) $('#v-' + k).innerHTML = ''; }); // ids do quiz não se repetem
  const foco = ['comecar', 'cadastro'].includes(v); // quiz e cadastro: tela limpa, sem menu
  rotaAtual = extra ? `${v}/${extra}` : v;
  carregaExtrasMenu(); pintaLateral(); marcaLateral(v, extra); marcaNoticiasNovas();
  if (equipes.length > 1 && $('#selUnidade').value === 'todas' !== (mesTodas && rotaAtual === 'escala/mes')) pintaTopo();
  pintaAbas(v, extra);
  $('#principal').classList.toggle('larga', ['fechamento', 'relatorios', 'contador', 'inicio'].includes(v) || v === 'escala');
  document.body.classList.toggle('pg-escalinha', v === 'escalinha');
  $('#principal').classList.toggle('quiz-pg', foco);
  document.body.classList.toggle('modo-foco', foco);
  pintaAvisoPlano();
  document.body.classList.toggle('ini-escuro', v === 'inicio');
  window.scrollTo(0, 0);
  if (['inicio', 'escala', 'colaboradores', 'fechamento'].includes(v)) { await carregaJornada(); pintaAbas(v, extra); }
  try {
    if (v === 'comecar') wizInicio(extra === 'unidade');
    else if (v === 'cadastro') await telaCadastro();
    else if (v === 'inicio') await telaInicio();
    else if (v === 'escala') { modoEsc = ['semana', 'mes'].includes(extra) ? extra : 'dia'; await telaEscala(); if (extra === 'publicar') folhaExportar(); if (extra === 'pedidos' && typeof folhaColab === 'function') folhaColab().catch(e => toast(e.message)); }
    else if (vista === 'pessoas') telaPessoas();
    else if (vista === 'ocorrencias') { ocModo = extra === 'ferias' ? 'ferias' : 'ausencias'; await telaOcorrencias(); }
    else if (vista === 'banco') await telaBanco();
    else if (vista === 'funcoes') telaFuncoes();
    else if (vista === 'setores') telaSetores();
    else if (v === 'feriados') telaFeriados();
    else if (v === 'noticias') telaNoticias();
    else if (v === 'central') await telaCentral(extra);
    else if (vista === 'fechamento') await telaFechamento();
    else if (vista === 'acessos') await telaAcessos();
    else if (v === 'relatorios') await telaRelatorios(extra || '');
    else if (v === 'aula') { if (extra === undefined || extra === '') telaAulas(); else { aulaI = aulaIndice(extra); telaAula(); } }
    else if (v === 'materiais') await renderizarMateriais($('#v-materiais'), extra);
    else if (v === 'instalar') telaInstalar();
    else if (v === 'indique') { if (window.APP_IOS) await telaPlano(); else await telaIndique(); }
    else if (v === 'plano') await telaPlano();
    else if (v === 'configuracoes') { telaConfig(); if (extra === 'aparencia') $('#aparencia')?.scrollIntoView({ block: 'start' }); }
    else if (v === 'unidades') telaUnidades();
    else if (v === 'funcionamento') desenhaConfig();
    else if (v === 'contador') await telaContador();
    else if (v === 'empresa') { await telaEmpresa(); if (extra === 'historico') $('#listaHist')?.scrollIntoView({block: 'start'}); }
    else if (v === 'conta') telaConta();
    else if (v === 'escalinha') { if (window.telaEscalinha) telaEscalinha($('#v-escalinha')); else return ir('inicio'); }
    explicaTela(vista);
    ultGuia = [vista, v]; pintaGuia(vista, v);
  } catch (err) { toast(err.message); }
}
// abas no topo de Colaboradores (colaboradores | ausências) e de Fechamento (competência | contabilidade)
function pintaAbas(v, extra) {
  const abas = { colaboradores: [['colaboradores', 'Colaboradores'], ['colaboradores/ausencias', 'Ausências'], ['colaboradores/ferias', 'Férias'], ['colaboradores/funcoes', 'Funções'], ...(ehModoContador() ? [] : [['colaboradores/setores', 'Setores']]), ['colaboradores/banco', 'Banco de horas']],
    relatorios: REL_TIPOS.map(([t, n]) => [t ? 'relatorios/' + t : 'relatorios', n]),
    fechamento: conta.papel === 'dono' && (!jor || fato('publicada') || fato('contador') || extra === 'contabilidade') ? [['fechamento', 'Fechar competência'], ['fechamento/contabilidade', 'Acesso da contabilidade']] : [] }[v];
  $$('[data-abas]').forEach(el => {
    const lista = el.dataset.abas === v ? abas || [] : [];
    el.innerHTML = lista.length > 1 ? lista.map(([r, t]) => `<button type="button" data-ir="${r}" class="${r === (extra ? v + '/' + extra : v) ? 'on' : ''}" ${r === (extra ? v + '/' + extra : v) ? 'aria-current="page"' : ''}>${t}</button>`).join('') : '';
  });
}

// ================= primeiro acesso: quiz (uma pergunta por tela) =================
// Vem depois do cadastro da empresa: o tipo de negócio já vem de lá. Monta a unidade, a equipe e a escala.
let wz = null;
// unidades que a pessoa disse no cadastro e ainda não têm escala (o quiz monta uma por vez, na ordem)
function unidadesFaltando() {
  const nomes = conta?.papel === 'dono' ? conta.unidades_nomes || [] : [], feitas = new Set(equipes.map(e => semAcentoWz(e.nome)));
  return nomes.length >= 2 ? nomes.filter(n => !feitas.has(semAcentoWz(n))) : [];
}
// ant: o quiz da unidade anterior (várias unidades): os dias, o feriado e as funções já vêm como estavam, com 0 pessoas
function wizInicio(soUnidade, ant) {
  const base = soUnidade ? (atual?.setor || '') : (conta.segmento || '');
  // várias unidades: as respondidas ficam guardadas (pendentes) e todas são criadas juntas no fim
  const pendentes = ant?.pendentes || [], jaResp = new Set(pendentes.map(x => semAcentoWz(x.unidade.nome)));
  const fila = soUnidade ? [] : unidadesFaltando().filter(n => !jaResp.has(semAcentoWz(n)));
  wz = {i: 0, soUnidade, setor: base, temSegmento: !soUnidade && !!conta.segmento, funcoes: [],
    nomeUn: soUnidade ? '' : (fila[0] || conta.empresa || ''), fila: fila.length ? fila : null,
    totalUn: (conta.unidades_nomes || []).length, feitas: ant?.feitas || [], pendentes};
  aplicaSetor(base || 'outro');
  if (!base) wz.setor = '';
  if (ant?.un && ant.setor === wz.setor) {
    wz.un = JSON.parse(JSON.stringify(ant.un));
    const nomesAnt = ant.funcoes.map(f => f.nome), resto = wz.funcoes.filter(f => !nomesAnt.some(n => semAcentoWz(n) === semAcentoWz(f.nome)));
    wz.funcoes = [...ant.funcoes.map(f => ({nome: f.nome, n: 0, critica: !!f.critica})), ...resto];
  }
  quizDir = 1;
  wizDesenha();
}
// funções que a pessoa criou (no quiz ou em outra unidade): entram sempre como sugestão, com 0 pessoas
const chaveFnCriadas = () => 'funcoesCriadas:' + (conta?.id || '');
function funcoesCriadas() { try { return JSON.parse(ler(chaveFnCriadas()) || '[]'); } catch { return []; } }
function guardaFuncaoCriada(nome) {
  const l = funcoesCriadas(); if (l.some(n => semAcentoWz(n) === semAcentoWz(nome))) return;
  gravar(chaveFnCriadas(), JSON.stringify([...l, nome].slice(-40)));
}
function funcoesSugeridas() {
  const das = equipes.flatMap(e => (e.funcoes || []).map(f => f?.nome)).filter(Boolean);
  const vistos = new Set(); return [...funcoesCriadas(), ...das].filter(n => { const k = semAcentoWz(n); if (!k || vistos.has(k)) return false; vistos.add(k); return true; });
}
function aplicaSetor(k) {
  const s = seg(k); wz.setor = k;
  wz.un = {abertos: [...s.abertos], minimo: [...s.minimo], abre: s.abre, fecha: s.fecha, horas_dia: 8, criticas: s.criticas.map(c => ({...c, minimo: [...c.minimo]}))};
  // funções do segmento, a que não pode faltar primeiro. A equipe é contada por função, sem digitar nomes.
  const crit = s.criticas.map(c => c.nome), resto = (s.funcoes || []).filter(f => !crit.includes(f));
  wz.funcoes = [...crit, ...resto].map(nome => ({nome, n: 0, critica: crit.includes(nome)}));
  // as funções criadas antes (outra unidade, outro quiz) aparecem também, para não ter que criar de novo
  funcoesSugeridas().forEach(nome => { if (!wz.funcoes.some(x => semAcentoWz(x.nome) === semAcentoWz(nome))) wz.funcoes.push({nome, n: 0, critica: false}); });
  if (!wz.funcoes.length) wz.funcoes = [{nome: 'Funcionário(a)', n: 0, critica: false}];
}
// "Caixa 1" com cargo Caixa: o nome já diz a função, não repete embaixo
const cargoVisivel = f => f?.cargo && !semAcentoWz(f.nome).startsWith(semAcentoWz(rotuloFuncao(f.cargo))) ? f.cargo : '';
const totalWz = () => wz.funcoes.reduce((a, f) => a + f.n, 0);
// "Repositor(a)" vira "Repositor 1", "Garçom/Garçonete" vira "Garçom 1"; o cargo fica com o nome inteiro da função
const rotuloFuncao = f => f.replace(/\(a\)/gi, '').split('/')[0].replace(/\s+/g, ' ').trim() || 'Pessoa';
const artigo = s => ['farmácia', 'clínica', 'academia', 'padaria', 'loja', 'fábrica', 'escola', 'empresa', 'central'].includes(s.local) ? 'a' : 'o';
const comPessoas = () => wz.funcoes.map((f, i) => [f, i]).filter(([f]) => f.n > 0);
// a lista de perguntas muda conforme as respostas: cada função com gente tem a jornada e as folgas
function perguntas() {
  const q = [];
  // a partir da 2a unidade, uma tela de passagem: a anterior ficou pronta, agora esta
  if (wz.fila && wz.totalUn - wz.fila.length > 0) q.push('oi');
  if (wz.soUnidade || !wz.temSegmento) q.push('negocio');
  if (wz.soUnidade || (!wz.fila && (conta.unidades_qtd || 1) > 1)) q.push('nome');
  // falar com a Escalinha (áudio ou texto) ou responder pergunta por pergunta; pela fala, as perguntas vêm preenchidas para conferir
  q.push('modelo', 'como');
  if (wz.como === 'audio') q.push('audio', 'revisao');
  // em 6x1 só há 1 folga: não tem "juntas ou separadas"
  q.push('dias', 'feriados', 'turnos', ...(wz.modelo === '6x1' ? [] : ['jeito']), 'funcoes', 'nomes');
  if (comPessoas().length >= 2) q.push('setores');
  if (!wz.un?.turnosOpt || wz.un.turnosOpt === 'nao') q.push('regimes');
  // dias certos de não trabalhar: só para quem está em 5x2 (plantão e fim de semana revezado já têm os dias definidos)
  if (comPessoas().some(([x, fi2]) => Array.from({length: x.n}, (_, k) => wz.regimes?.[fi2 + ':' + k]).some(r => !Escala.ehCiclo(r) && r !== 'fds'))) q.push('naotrab');
  if (wz.ajustar) comPessoas().forEach(([, i]) => q.push('jornada:' + i, 'folgas:' + i));
  return q;
}
const DIAS_OP = [['1111111', 'Todo dia', 'De segunda a domingo'], ['1111110', 'Segunda a sábado', 'Fecha no domingo'], ['1111100', 'Segunda a sexta', 'Fecha sábado e domingo']];
const semAcentoWz = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
function linhaFuncao(f, i) {
  const r = esc(rotuloFuncao(f.nome));
  return `<div class="fn-linha ${f.critica ? 'crit' : ''} ${f.n ? 'tem' : ''}" data-i="${i}">
    <b class="fn-nome">${esc(f.nome)}</b>${f.critica ? '<small class="fn-tag">Não pode faltar no dia</small>' : ''}
    <div class="fn-passo"><button type="button" data-menos aria-label="Uma pessoa a menos em ${r}" ${f.n ? '' : 'disabled'}>−</button>
      <input type="number" inputmode="numeric" pattern="[0-9]*" min="0" max="200" value="${f.n}" aria-label="Pessoas em ${r}">
      <button type="button" data-mais aria-label="Uma pessoa a mais em ${r}">+</button></div>
  </div>`;
}

// o que a Escalinha entendeu da fala vira as respostas do quiz (a pessoa confere na revisão ou pergunta por pergunta).
// A fala descreve a escala de HOJE: horário que passa do limite da nova lei volta para a sugestão (8h por dia) e avisa.
// nenhum dia descoberto: folga fixa que deixaria a função sem gente suficiente num dia aberto (o mínimo, pelo menos 1)
function diasDescobertos(fi) {
  const f = wz.funcoes[fi]; if (!f || f.n < 2) return [];
  const precisa = Math.max(1, Math.min(f.minimo || 1, f.n - 1)), out = [];
  wz.un.abertos.forEach((a, d) => {
    if (!a) return;
    let fora = 0; for (let k = 0; k < f.n; k++) if ((wz.naoTrab?.[fi + ':' + k] || []).includes(d)) fora++;
    if (f.n - fora < precisa) out.push(d);
  });
  return out;
}
// tira das folgas fixas o dia que descobre a função (fica com quem pediu primeiro)
function corrigeDescobertos() {
  const avisos = [];
  wz.funcoes.forEach((f, fi) => {
    let dias = diasDescobertos(fi);
    while (dias.length) {
      const d = dias[0];
      for (let k = f.n - 1; k >= 0 && diasDescobertos(fi).includes(d); k--) {
        const l = wz.naoTrab?.[fi + ':' + k]; const j = l ? l.indexOf(d) : -1;
        if (j >= 0) { l.splice(j, 1); avisos.push(`${f.nomes?.[k] || rotuloFuncao(f.nome) + ' ' + (k + 1)}: a folga fixa de ${DIAS[d].toLowerCase()} saiu, senão ${DIAS[d].toLowerCase()} ficava sem ${rotuloFuncao(f.nome).toLowerCase()} suficiente.`); }
      }
      dias = diasDescobertos(fi);
    }
  });
  return avisos;
}
function aplicaFala(d) {
  const u = wz.un; wz.fala = d; wz.falaAjustes = [];
  if (d.abertos) {
    u.abertos = d.abertos;
    u.minimo = u.minimo.map((m, i) => u.abertos[i] ? (m || Math.max(...u.minimo, 1)) : 0);
    u.criticas.forEach(c => c.minimo = c.minimo.map((m, i) => u.abertos[i] ? (m || Math.max(...c.minimo, 1)) : 0));
  }
  if (d.feriados) u.feriados = d.feriados;
  if (d.folgas_separadas != null) u.folgas_separadas = d.folgas_separadas;
  if (d.abre) u.abre = d.abre; if (d.fecha) u.fecha = d.fecha;
  wz.funcoes.forEach(f => { f.n = 0; f.nomes = []; f.dias = 0; });
  wz.regimes = {}; wz.naoTrab = {}; wz.ajustar = false;
  (d.funcoes || []).forEach(df => {
    const chave = n => semAcentoWz(rotuloFuncao(n));
    let i = wz.funcoes.findIndex(x => chave(x.nome) === chave(df.nome) || semAcentoWz(x.nome) === semAcentoWz(df.nome));
    if (i < 0) { wz.funcoes.push({nome: df.nome, n: 0, critica: false}); i = wz.funcoes.length - 1; guardaFuncaoCriada(df.nome); }
    const f = wz.funcoes[i];
    f.n = Math.min(200, df.pessoas.length); f.nomes = df.pessoas.map(p => p.nome || '');
    sugereFuncao(f);
    if (df.entrada && df.saida) {
      const antes = {entrada: f.entrada, saida: f.saida, intervalo: f.intervalo};
      Object.assign(f, {entrada: df.entrada, saida: df.saida, intervalo: df.intervalo ?? 60});
      if (jornadaDe(f).bloqueia.length) {
        Object.assign(f, antes);
        wz.falaAjustes.push(`${rotuloFuncao(f.nome)}: hoje ${df.entrada}–${df.saida} passa do limite da nova lei. Na escala nova fica ${f.entrada}–${f.saida} (8h por dia, 5 dias). Dá para mudar em Colaboradores.`);
      }
    }
    f.minMudou = false; f.minimo = minimoSugerido(f);
    df.pessoas.forEach((p, k) => {
      if (p.regime) wz.regimes[i + ':' + k] = p.regime;
      if (p.nao_trabalha?.length && !Escala.ehCiclo(p.regime)) wz.naoTrab[i + ':' + k] = p.nao_trabalha.filter(x => u.abertos[x]).slice(0, 2);
    });
  });
  wz.falaAjustes.push(...corrigeDescobertos());
}

// ---- jornada: horas dentro da lei ----
const minDe = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const horaDe = m => `${String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
const fmtMin = m => m < 60 ? `${m} minutos` : Escala.hm(m / 60);
// limite que vale para a escala que está sendo montada (olha 60 dias à frente: a lei muda em 16/12/2026 e 16/12/2027)
const limiteWz = () => Escala.limiteSemanal(soma(hojeIso(), 60));
function jornadaDe(f) {
  let bruto = minDe(f.saida) - minDe(f.entrada); if (bruto <= 0) bruto += 1440;
  const dia = Math.max(0, bruto - f.intervalo), semana = f.semanaMin != null ? f.semanaMin / 60 : dia * f.dias / 60, lim = limiteWz();
  const bloqueia = [], avisa = [];
  if (semana > lim) bloqueia.push(`Passa de ${lim}h por semana. Diminua ${fmtMin(Math.ceil((semana - lim) * 60 / f.dias / 5) * 5)} por dia${f.dias > 1 ? ' ou tire um dia' : ''}.`);
  if (dia > 600) bloqueia.push('Passa de 10h por dia, o máximo mesmo com hora extra (CLT, art. 59).');
  if (dia > 360 && f.intervalo < 60) bloqueia.push('Mais de 6h por dia precisa de pelo menos 1h de intervalo para almoço (CLT, art. 71).');
  else if (dia > 240 && dia <= 360 && f.intervalo < 15) bloqueia.push('De 4h a 6h por dia precisa de 15 minutos de intervalo (CLT, art. 71).');
  if (!bloqueia.length && dia > 480) avisa.push(lim === 42 && dia <= 504 ? 'Até 8h24 por dia vale só na transição, até 15/12/2027 (decisão provisória do STF). O simples é 8h por dia.'
    : 'Mais de 8h por dia só com acordo de compensação de horas. O simples é 8h por dia.');
  if (f.intervalo > 120) avisa.push('Intervalo acima de 2h só com acordo escrito.');
  const hoje = Escala.limiteSemanal(hojeIso());
  if (!bloqueia.length && lim < hoje && semana > lim - 0.01 && semana <= lim) avisa.push(`No limite: a partir de ${lim === 42 ? '16/12/2026' : '16/12/2027'} são ${lim}h por semana.`);
  return {dia, semana, lim, bloqueia, avisa};
}
// sugestão dentro da lei: 5 dias, 8h por dia (40h, já no limite final), 1h de almoço, começando quando abre
function sugereFuncao(f) {
  if (f.dias) return;
  f.dias = 5; f.intervalo = 60; f.entrada = wz.un.abre || '08:00'; f.saida = horaDe(minDe(f.entrada) + (wz.modelo === '6x1' ? 7 : 8) * 60 + 60);
  f.folga = {modo: 'rodizio', dias: []}; f.minMudou = false; f.minimo = minimoSugerido(f);
}
const abertosN = () => wz.un.abertos.filter(Boolean).length || 1;
// a unidade abre nos feriados? o que a pessoa respondeu no quiz, senão o padrão: abre no domingo = abre no feriado
const feriadoAbreWz = () => wz.un.feriados ? wz.un.feriados === 'abre' : !!wz.un.abertos[6];
// jornada sugerida pelo segmento (ex.: enfermagem em 12x36), só para quem ainda não escolheu
function regimesSugeridos() {
  wz.regimes ||= {};
  const sug = seg(wz.setor || 'outro').regimes || {};
  // escolheu "12x36 ou outro plantão": todo mundo começa em 12x36 e a pessoa troca o que for diferente
  comPessoas().forEach(([x, fi2]) => { for (let k = 0; k < x.n; k++) { const ch = fi2 + ':' + k; if (!(ch in wz.regimes) && (sug[x.nome] || wz.modelo === 'plantao')) wz.regimes[ch] = sug[x.nome] || '12x36'; } });
}
// dias de trabalho por semana de cada pessoa (5x2 = dias da função; ciclo = média do ciclo)
const diasSemanaWz = (x, ch) => { const c = Escala.CICLOS[wz.regimes?.[ch]]; return c ? c.trab / c.ciclo * 7 : (x.dias || 5); };
const minimoMax = f => Math.floor(f.n * f.dias / abertosN());
function minimoSugerido(f) {
  // deixa folga para o rodízio do domingo e as preferências: não sugere o máximo apertado
  const cap = Math.floor(Math.max(0, f.n * f.dias - Math.ceil(f.n / 2)) / abertosN()), c = wz.un.criticas.find(x => x.nome === f.nome);
  if (f.critica) return Math.max(1, Math.min(cap, c ? Math.max(...c.minimo) : 1));
  return Math.min(cap, 1);
}
const intervalos = [[15, '15 min'], [30, '30 min'], [60, '1h'], [90, '1h30'], [120, '2h']];

function wizResumo() {
  const u = wz.un, n = totalWz(), pad = u.abertos.join('');
  const dias = DIAS_OP.find(o => o[0] === pad)?.[1] || DIAS.filter((_, i) => u.abertos[i]).join(', ');
  const fs = comPessoas().map(([f]) => f);
  const extra = fs.length ? `<ul class="qr-funcs">${fs.map(f => `<li><b>${esc(f.nome)}</b><span>${plural(f.n, 'pessoa', 'pessoas')}${f.dias ? ` · ${f.dias} dias · ${Escala.hm(jornadaDe(f).dia / 60)}` : ''}</span></li>`).join('')}</ul>
    <p class="qr-nota">Cada um com 2 folgas por semana, dentro da nova lei.</p>` : '';
  return resumoLinhas('Sua escala', [
    ['Negócio', wz.setor ? SEG_CURTO[wz.setor] : ''], ['Unidade', wz.nomeUn], ['Abre', (wz.i > perguntas().indexOf('dias') || wz.fala?.abertos) ? dias + (u.abre && u.fecha ? ` · ${u.abre}–${u.fecha}` : '') : ''],
    ['Equipe', n ? plural(n, 'pessoa', 'pessoas') : ''],
  ], extra);
}
function wizDesenha() {
  const lista = perguntas(), cheio = lista[wz.i] || '', [id, fiStr] = cheio.split(':');
  // contagem fixa: os passos de ajuste (jornada e folgas) não entram no total
  const base = lista.filter(x => !x.includes(':')), ajuste = lista.filter(x => x.includes(':'));
  // "Setores" só entra na lista depois que a equipe tem 2 funções: conta desde o início para o total não mudar no meio (2 de 2 -> 3 de 3)
  const total = base.length + (base.includes('setores') ? 0 : 1), num = cheio.includes(':') ? total : base.indexOf(cheio) + 1;
  const s = seg(wz.setor || 'outro'), u = wz.un, fi = +fiStr, f = wz.funcoes[fi];
  const local = wz.fila ? `a unidade ${esc(wz.nomeUn)}` : `${artigo(s)} ${esc(s.local)}`;
  const posUn = wz.fila ? wz.totalUn - wz.fila.length + 1 : 0;
  let corpo = '', botao = 'Continuar', etapa = '', desl = false;
  if (id === 'oi') {
    const ultimaFeita = wz.pendentes[wz.pendentes.length - 1]?.unidade.nome || wz.feitas[wz.feitas.length - 1]?.unidade || '';
    const selo = wz.fila && ultimaFeita ? `${esc(ultimaFeita)} anotada` : 'Cadastro salvo';
    const tit = !wz.fila ? `Agora a <mark>escala 5x2</mark> ${wz.nomeUn ? `da ${esc(wz.nomeUn)}` : 'da sua equipe'}.`
      : posUn === 1 ? `Agora a escala das <mark>${wz.totalUn} unidades</mark>, uma por vez.` : `Agora a unidade <mark>${esc(wz.nomeUn)}</mark>.`;
    const txt = !wz.fila ? 'Que dias abre, quantas pessoas em cada função e o nome de cada uma. A escala sai pronta, dentro da nova lei.'
      : posUn === 1 ? `Começando pela <b>${esc(wz.nomeUn)}</b>: que dias abre, quantas pessoas em cada função e o nome de cada uma. Depois vem ${wz.fila.length === 2 ? `a <b>${esc(wz.fila[1])}</b>` : 'a próxima'}.`
      : `Unidade ${posUn} de ${wz.totalUn}. Os dias, o horário e as funções da anterior já vêm marcados; é só conferir e dizer quem trabalha aqui. No fim, a escala das ${wz.totalUn} sai junta.`;
    $('#v-comecar').innerHTML = `<div class="quiz-wrap"><div class="quiz-card quiz-oi">
      <div class="oi-txt"><span class="q-selo">${selo}</span><img src="/img/mascote.svg?v=20261115b" alt="" class="oi-masc">
      <h1>${tit}</h1>
      <p>${txt}</p></div>
      <div class="oi-lado"><ul class="q-chips"><li>Uns 2 minutos</li><li>Sem planilha</li><li>Dentro da nova lei</li></ul>
      <div class="q-rodape"><button class="btn q-continuar" id="qOk" type="button">Começar<span aria-hidden="true" class="q-seta">→</span></button></div></div>
    </div></div>`;
    $('#qOk').onclick = () => { quizDir = 1; wz.i = 1; wizDesenha(); };
    return;
  }
  const ultima = wz.i === lista.length - 1;
  if (id === 'negocio') {
    etapa = 'Seu negócio';
    corpo = `<h1>${wz.soUnidade ? 'Que tipo de <mark>negócio</mark> é esta unidade?' : 'Qual é o seu <mark>negócio</mark>?'}</h1>
      <p class="sub">Cada negócio tem suas regras. A gente já traz os dias, o horário e as funções certas.</p>${cartoesSegmento(wz.setor)}`;
    desl = !wz.setor;
  } else if (id === 'nome') {
    etapa = 'Unidade';
    corpo = `<h1>Qual o <mark>nome</mark> ${wz.soUnidade ? 'desta unidade' : 'da primeira unidade'}?</h1>
      <p class="sub">${wz.soUnidade ? 'Para você saber de qual escala está falando.' : `Você disse que tem ${conta.unidades_qtd} lojas ou unidades. Comece por uma; as outras você cria em Configurações → Unidades e empresas.`}</p>
      <label for="qTxt">Nome da unidade</label><input id="qTxt" class="q-grande" value="${esc(wz.nomeUn)}" placeholder="Ex.: Loja Centro" autocomplete="off">`;
  } else if (id === 'dias') {
    etapa = 'Funcionamento';
    const pad = u.abertos.join(''), igual = DIAS_OP.some(o => o[0] === pad);
    const comum = DIAS_OP.find(o => o[0] === s.abertos.join(''))?.[1].toLowerCase();
    corpo = `<h1>Que <mark>dias e horários</mark> ${local} abre?</h1><p class="sub">${comum ? `${esc(SEG_CURTO[wz.setor] || 'Seu negócio')} costuma abrir ${comum}.` : 'Escolha os dias de funcionamento.'} Cada unidade tem o seu.</p>
      <div class="q-ops">${DIAS_OP.map(([k, n, d]) => opcao('data-dias', k, n, d, pad === k)).join('')}${opcao('id', 'qOutros', 'Outros dias', 'Escolher um por um', !igual)}</div>
      <div id="qDiasBox" class="${igual ? 'hide' : ''}" style="margin-top:14px"><div class="dias-conf">${DIAS.map((d, i) => `<div><button type="button" class="tg ${u.abertos[i] ? 'on' : ''}" data-ab="${i}">${d}</button></div>`).join('')}</div></div>
      <div class="q-hor"><label for="qAbre">Abre às<input type="time" id="qAbre" value="${esc(u.abre || s.abre || '08:00')}" required></label><label for="qFecha">Fecha às<input type="time" id="qFecha" value="${esc(u.fecha || s.fecha || '18:00')}" required></label></div>`;
  } else if (id === 'feriados') {
    etapa = 'Funcionamento';
    const abre = feriadoAbreWz();
    corpo = `<h1>Nos <mark>feriados</mark>, ${local} abre?</h1><p class="sub">Natal, Ano Novo, Carnaval... Dá para mudar um feriado de cada vez depois, em Configurações.</p>
      <div class="q-ops">${opcao('data-fer', 'abre', 'Abre nos feriados', 'Quem trabalha recebe em dobro ou ganha outra folga', abre)}${opcao('data-fer', 'fecha', 'Fecha nos feriados', 'Todo mundo folga, fora as 2 folgas da semana', !abre)}</div>`;
  } else if (id === 'turnos') {
    etapa = 'Funcionamento';
    const t = u.turnosOpt || 'nao';
    corpo = `<h1>${local[0].toUpperCase() + local.slice(1)} trabalha por <mark>turnos</mark>?</h1><p class="sub">Turno é um horário fixo dentro do dia: manhã, tarde, noite ou plantão. Se tiver, a escala garante gente em cada turno, todo dia. Dá para ajustar depois em Menu → Configurações → Funcionamento.</p>
      <div class="q-ops">${opcao('data-turnos', 'nao', 'Não, todos no mesmo horário', 'O horário de abrir e fechar vale para todo mundo.', t === 'nao')}${opcao('data-turnos', 'duas', 'Manhã e tarde', 'Manhã 08:00–14:00 e tarde 14:00–20:00.', t === 'duas')}${opcao('data-turnos', 'tres', 'Manhã, tarde e noite (24 horas)', 'Manhã 06:00–14:00, tarde 14:00–22:00 e noite 22:00–06:00.', t === 'tres')}${opcao('data-turnos', 'plantao', 'Plantão de dia e de noite (12 horas)', 'Dia 07:00–19:00 e noite 19:00–07:00, em 12x36. Hospital, clínica veterinária, portaria.', t === 'plantao')}</div>`;
  } else if (id === 'modelo') {
    etapa = 'Escala';
    corpo = `<h1>Qual <mark>escala</mark> você está montando?</h1><p class="sub">${wz.nomeUn ? `Para a unidade ${esc(wz.nomeUn)}. ` : ''}A gente monta a que você escolher.</p>
      <div class="q-ops">${opcao('data-modelo', '5x2', '5x2, a nova lei', '2 folgas por semana para cada um. É a que vale desde 16/12/2026.', (wz.modelo || '5x2') === '5x2')}${opcao('data-modelo', '6x1', '6x1', '1 folga por semana. O app monta, mas avisa que a nova lei pede 2 folgas.', wz.modelo === '6x1')}${opcao('data-modelo', 'plantao', '12x36 ou outro plantão', '12x36, 24x48, 2x2, 4x2, 6x2... Você escolhe a de cada pessoa mais à frente.', wz.modelo === 'plantao')}</div>`;
  } else if (id === 'como') {
    etapa = 'Como prefere';
    corpo = `<h1>Como você quer <mark>contar</mark> como é a equipe hoje?</h1><p class="sub">${wz.modelo === '6x1' ? 'Do jeito que é agora. A gente monta a 6x1, com 1 folga por semana para cada um.' : wz.modelo === 'plantao' ? 'Do jeito que é agora. Os plantões de cada um você confere mais à frente.' : 'Do jeito que é agora, mesmo que seja 6x1. A gente transforma na escala 5x2 da nova lei.'}</p>
      <div class="q-ops">${opcao('data-como', 'audio', 'Falar com a Escalinha', 'Você conta em um áudio e ela preenche tudo. Depois é só conferir.', wz.como === 'audio')}${opcao('data-como', 'manual', 'Responder pergunta por pergunta', 'Uma pergunta por tela, com toques. Uns 2 minutos.', wz.como === 'manual')}</div>`;
  } else if (id === 'audio') {
    etapa = 'Escalinha';
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition || (window.MediaRecorder && navigator.mediaDevices?.getUserMedia);
    corpo = `<div class="fala-topo"><img src="/img/mascote.svg?v=20261115b" alt="" width="64" height="64"><h1>Me conta como a equipe <mark>trabalha hoje</mark>${wz.fila ? ` na ${esc(wz.nomeUn)}` : ''}.</h1></div>
      <p class="sub">Fale do seu jeito. Por exemplo: <i>"Abre de segunda a sábado, das 8 às 18. Tenho 3 caixas, a Ana, o João e a Bia, e 2 repositores, o Carlos e o Davi. A Ana folga sempre na quarta. Fecha nos feriados."</i></p>
      <ul class="fala-dicas"><li>Que dias abre e o horário</li><li>Quantas pessoas em cada função e o nome delas</li><li>Quem folga em dia certo, quem faz plantão 12x36</li><li>Se abre nos feriados</li></ul>
      ${SR ? `<button type="button" class="fala-mic" id="falaMic" aria-pressed="false"><span class="fala-bola" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0M12 17v4m-3 0h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span><span id="falaMicTxt">Tocar para falar</span></button>`
        : '<p class="nota info">Este navegador não grava aqui. Escreva abaixo ou use o microfone do teclado do celular.</p>'}
      ${SR ? '<p class="dica fala-dica">Pode falar com calma, até 30 minutos. Esqueceu algo? Toque de novo e grave outro áudio: ele entra depois do anterior.</p>' : ''}
      <label for="falaTxt">${SR ? 'O que a Escalinha ouviu (dá para corrigir)' : 'Conte aqui'}</label>
      <textarea id="falaTxt" rows="6" maxlength="20000" placeholder="Abre de segunda a sábado, das 8 às 18. Tenho 3 caixas...">${esc(wz.falaTexto || '')}</textarea>`;
    botao = 'Montar com a Escalinha';
  } else if (id === 'revisao') {
    etapa = 'Escalinha';
    const d = wz.fala || {}, pad = u.abertos.join('');
    const diasTxt = DIAS_OP.find(o => o[0] === pad)?.[1] || DIAS.filter((_, i) => u.abertos[i]).join(', ');
    const linhas = comPessoas().map(([x, fi2]) => `<li><b>${esc(x.nome)}</b> · ${plural(x.n, 'pessoa', 'pessoas')}${x.dias ? ` · ${x.entrada}–${x.saida}` : ''}
      <small>${Array.from({length: x.n}, (_, k) => { const nm = (x.nomes?.[k] || '').trim() || `${rotuloFuncao(x.nome)} ${k + 1}`, ch = fi2 + ':' + k, r = wz.regimes?.[ch], nt = wz.naoTrab?.[ch] || [];
        return esc(nm) + (Escala.ehCiclo(r) ? ` (${Escala.CICLOS[r].curto})` : '') + (nt.length ? ` (não trabalha ${nt.map(i => DIAS[i]).join(' e ')})` : ''); }).join(', ')}</small></li>`).join('');
    corpo = `<div class="fala-topo"><img src="/img/mascote.svg?v=20261115b" alt="" width="64" height="64"><h1>Entendi assim. <mark>Confere?</mark></h1></div>
      ${d.resumo ? `<p class="sub">${esc(d.resumo)}</p>` : ''}
      <ul class="fala-rev"><li><b>Abre</b> · ${esc(diasTxt)}${u.abre && u.fecha ? ` · ${esc(u.abre)} às ${esc(u.fecha)}` : ''}</li><li><b>Feriados</b> · ${feriadoAbreWz() ? 'abre' : 'fecha'}</li><li><b>Folgas da semana</b> · ${u.folgas_separadas ? 'separadas' : 'juntas'}</li>${linhas}</ul>
      ${(wz.falaAjustes || []).map(t => `<div class="nota info">${esc(t)}</div>`).join('')}
      ${(d.duvidas || []).length ? `<div class="nota"><b>Ficou em dúvida:</b> ${esc(d.duvidas.join(' · '))}. Confira pergunta por pergunta.</div>` : ''}
      <p class="dica">A escala nova sai em 5x2, com 2 folgas por semana e o domingo em rodízio, dentro da nova lei. Quem tem dia certo de folga continua com ele.</p>
      <p class="q-cancelar"><button type="button" class="link" id="falaConferir">Conferir pergunta por pergunta</button> · <button type="button" class="link" id="falaDeNovo">Falar de novo</button></p>`;
    botao = 'Gerar a escala nova';
    desl = !totalWz();
  } else if (id === 'jeito') {
    etapa = 'Folgas';
    const sep = !!u.folgas_separadas;
    corpo = `<h1>As 2 folgas da semana ficam <mark>juntas</mark> ou <mark>separadas</mark>?</h1><p class="sub">Vale para todos${wz.fila ? ` da unidade ${esc(wz.nomeUn)}` : ''}. Dá para mudar depois em Configurações → Funcionamento.</p>
      <div class="q-ops">${opcao('data-jeito', 'juntas', 'Juntas, em dias seguidos', 'Ex.: segunda e terça. Descansa 2 dias de uma vez.', !sep)}${opcao('data-jeito', 'separadas', 'Separadas', 'Ex.: terça e sexta. Nunca duas folgas coladas, quando der.', sep)}</div>`;
  } else if (id === 'naotrab') {
    etapa = 'Folgas';
    const ps = comPessoas().flatMap(([x, fi2]) => Array.from({length: x.n}, (_, k) => ({x, ch: fi2 + ':' + k, nm: (x.nomes?.[k] || '').trim() || `${rotuloFuncao(x.nome)} ${k + 1}`})))
      .filter(p => !Escala.ehCiclo(wz.regimes?.[p.ch]) && wz.regimes?.[p.ch] !== 'fds');
    wz.naoTrab ||= {};
    corpo = `<h1>Alguém <mark>não trabalha</mark> em algum dia certo?</h1><p class="sub">Ex.: a Maria nunca trabalha na quarta. Marque até 2 dias por pessoa. Quem não tem dia certo, deixe em branco e o app faz o rodízio.</p>
      ${ps.length ? `<div class="q-nt">${ps.map(p => `<div class="q-nt-l"><b>${esc(p.nm)}</b><div class="fg-dias">${DIAS.map((d, i) => `<button type="button" data-nt="${p.ch}" data-d="${i}" class="${(wz.naoTrab[p.ch] || []).includes(i) ? 'on' : ''}" aria-pressed="${(wz.naoTrab[p.ch] || []).includes(i)}" ${u.abertos[i] ? '' : 'disabled'}>${d}</button>`).join('')}</div></div>`).join('')}</div>`
        : '<p class="dica">Todos estão em plantão ou fim de semana revezado: os dias deles já estão definidos.</p>'}
      <p class="dica">A lei do domingo continua valendo: se precisar, o app troca um desses dias pelo domingo de folga e avisa.</p>`;
    botao = ultima ? 'Gerar escala' : 'Continuar';
  } else if (id === 'funcoes') {
    etapa = 'Colaboradores';
    corpo = `<h1>Quais <mark>funções</mark> existem${wz.fila ? ` na unidade ${esc(wz.nomeUn)}` : ''} e quantos colaboradores em cada?</h1><p class="sub">Inclua todos os turnos. Função que não tem aqui, deixe em 0. Os nomes você coloca na próxima tela.</p>
      <div class="fn-lista">${wz.funcoes.map((x, i) => linhaFuncao(x, i)).join('')}</div>
      <div class="fn-nova hide" id="fnNovaBox"><input id="fnNova" maxlength="40" placeholder="Ex.: Entregador" autocomplete="off" aria-label="Nome da função"><button type="button" class="btn pq azul" id="fnNovaOk">Adicionar</button></div>
      <div class="fn-rodape"><button type="button" class="link" id="fnOutra">+ Outra função</button><p class="fn-total" aria-live="polite"><b id="fnTotal">${totalWz()}</b> ${totalWz() === 1 ? 'pessoa' : 'pessoas'}</p></div>
      <div id="qConta"></div>
      <p class="fn-ajustar"><button type="button" class="link" id="qAjustar">Ajustar horário e folgas antes</button><small>Opcional. A sugestão já está dentro da lei: 5 dias, 8h por dia, folgas em rodízio.</small></p>`;
  } else if (id === 'nomes') {
    etapa = 'Nomes';
    corpo = `<h1>Qual o <mark>nome</mark> de cada colaborador?</h1><p class="sub">É o nome que aparece na escala. Pode ser só o primeiro nome.</p>
      <div class="q-nomes">${comPessoas().map(([x, fi2]) => `<div class="q-nomes-fn"><p class="jn-tit">${esc(x.nome)}</p>${Array.from({length: x.n}, (_, k) =>
        `<input class="q-nome" data-f="${fi2}" data-k="${k}" maxlength="80" autocomplete="off" autocapitalize="words" value="${esc(x.nomes?.[k] || '')}" placeholder="${esc(rotuloFuncao(x.nome))} ${k + 1}" aria-label="Nome ${k + 1} de ${esc(rotuloFuncao(x.nome))}">`).join('')}</div>`).join('')}</div>
      <p class="dica">Sem o nome agora, a escala sai com "${esc(rotuloFuncao(comPessoas()[0]?.[0].nome || 'Caixa'))} 1" e você troca depois em Colaboradores.</p>`;
    botao = ultima ? 'Gerar escala' : 'Continuar';
  } else if (id === 'setores') {
    etapa = 'Setores';
    const fs2 = comPessoas().map(([x]) => { sugereFuncao(x); return x; });
    wz.setores ||= {sim: false, fora: []};
    corpo = `<h1>Sua unidade tem <mark>setores</mark>?</h1>
      <p class="sub">Com setores, cada um tem o próprio mínimo por dia e você vê a escala de cada setor separada.</p>
      <div class="q-ops">${opcao('data-temset', 'nao', 'Não, uma escala só', 'A equipe toda junta', !wz.setores.sim)}${opcao('data-temset', 'sim', 'Sim, um setor por função', esc(fs2.map(x => rotuloFuncao(x.nome)).join(', ')), wz.setores.sim)}</div>
      <div id="qSetBox" class="${wz.setores.sim ? '' : 'hide'}"><p class="jn-tit">Setores (toque para tirar)</p>
        <div class="fg-dias q-setores">${fs2.map(x => `<button type="button" data-qset="${esc(x.nome)}" class="${wz.setores.fora.includes(x.nome) ? '' : 'on'}" aria-pressed="${!wz.setores.fora.includes(x.nome)}">${esc(x.nome)}<small>mín. ${x.minimo}/dia</small></button>`).join('')}</div>
        <p class="dica">Dá para mudar nomes, mínimos e quem está em cada setor depois, em Configurações.</p></div>`;
    botao = ultima ? 'Gerar escala' : 'Continuar';
  } else if (id === 'regimes') {
    etapa = 'Jornada';
    regimesSugeridos();
    const fdsOk = wz.un.abertos[5] && wz.un.abertos[6], ferAbre = feriadoAbreWz();
    const ops = [['', '5x2 (2 folgas na semana)'], ...Object.entries(Escala.CICLOS).map(([k, c]) => [k, c.nome]), ...(fdsOk ? [['fds', 'Reveza sábado e domingo']] : [])];
    const sel = (attr, v, rot, lista = ops) => `<select ${attr} aria-label="${esc(rot)}">${lista.map(([k, t]) => `<option value="${k}" ${(v || '') === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    corpo = `<h1>Qual a <mark>escala</mark> de cada um?</h1>
      <p class="sub">5x2, 12x36, 24x48, 2x2, 6x2... Escolha para a função inteira ou pessoa por pessoa.${ferAbre ? ' Desmarque quem não trabalha nos feriados.' : ''}</p>
      ${comPessoas().map(([x, fi2]) => { const tit = rotuloFuncao(x.nome), chs = Array.from({length: x.n}, (_, k) => fi2 + ':' + k), mesma = chs.every(c => (wz.regimes[c] || '') === (wz.regimes[chs[0]] || ''));
        return `<div class="q-reg-fn"><div class="q-reg-tit"><b>${esc(tit)}</b>${x.n > 1 ? `<label class="q-reg-todos">Todos: ${sel(`data-regfn="${fi2}"`, mesma ? wz.regimes[chs[0]] : '-', 'Escala de todos de ' + tit, mesma ? ops : [['-', 'Cada um a sua'], ...ops])}</label>` : ''}</div>
        <div class="q-reg">${chs.map((ch, k) => { const nm = (x.nomes?.[k] || '').trim() || `${tit} ${k + 1}`;
          return `<div class="q-reg-l"><span>${esc(nm)}${ferAbre ? `<label class="q-reg-fer"><input type="checkbox" data-regfer="${ch}" ${wz.semFeriado?.[ch] ? '' : 'checked'}> Trabalha nos feriados</label>` : ''}</span>${sel(`data-reg="${ch}"`, wz.regimes[ch], 'Escala de ' + nm)}</div>`; }).join('')}</div></div>`; }).join('')}
      <p class="dica">O app alterna os plantões e os fins de semana entre as pessoas para não deixar dia descoberto. Dá para mudar depois em Colaboradores.</p>`;
    botao = ultima ? 'Gerar escala' : 'Continuar';
  } else if (id === 'jornada') {
    sugereFuncao(f);
    etapa = esc(rotuloFuncao(f.nome));
    const j = jornadaDe(f);
    corpo = `<h1>Como é a jornada de <mark>${esc(rotuloFuncao(f.nome).toLowerCase())}</mark>?</h1>
      <p class="sub">${plural(f.n, 'pessoa', 'pessoas')}. A sugestão já está dentro da lei. Ajuste se for diferente.</p>
      <p class="jn-tit">Dias de trabalho por semana</p>
      <div class="jn-dias"><button type="button" id="jnMenos" aria-label="Um dia a menos" ${f.dias <= 1 ? 'disabled' : ''}>−</button>
        <output id="jnDias"><b>${f.dias}</b> ${f.dias === 1 ? 'dia' : 'dias'}</output>
        <button type="button" id="jnMais" aria-label="Um dia a mais" ${f.dias >= 5 ? 'disabled' : ''}>+</button></div>
      <p class="dica">Máximo da nova lei: 5 dias, com 2 folgas por semana.</p>
      <p class="jn-tit">Horário</p>
      <div class="jn-hora"><div><label for="jnEnt">Entrada</label><input id="jnEnt" type="time" value="${f.entrada}"></div>
        <div><label for="jnSai">Saída</label><input id="jnSai" type="time" value="${f.saida}"></div>
        <div><label for="jnInt">Intervalo</label><select id="jnInt">${intervalos.map(([m, t]) => `<option value="${m}" ${m === f.intervalo ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
      <div id="jnConta" aria-live="polite">${contaJornada(j)}</div>`;
    desl = j.bloqueia.length > 0;
  } else if (id === 'folgas') {
    etapa = esc(rotuloFuncao(f.nome));
    const fo = f.folga, max = fo.modo === 'fixa' ? Math.min(2, 7 - f.dias) : 7 - f.dias;
    const dom = u.abertos[6] ? `<p class="nota info jn-dom"><b>Domingo:</b> a lei garante folga em 1 a cada ${Escala.domingoSemanasDe(wz.setor || 'outro')} domingos. O app cuida disso sozinho.</p>` : '';
    corpo = `<h1>Quais dias de folga são melhores para <mark>${esc(rotuloFuncao(f.nome).toLowerCase())}</mark>?</h1>
      <p class="sub">Quem decide é você. A escala segue a sua escolha dentro da lei: ${7 - f.dias} folgas por semana para cada um.</p>
      <div class="q-ops">${opcao('data-modo', 'rodizio', 'Deixar o app escolher', 'Rodízio justo entre todos. Recomendado.', fo.modo === 'rodizio')}
        ${opcao('data-modo', 'preferidos', 'Prefiro alguns dias', 'O app dá a folga nesses dias sempre que der', fo.modo === 'preferidos')}
        ${opcao('data-modo', 'fixa', 'Folga fixa, igual para todos', `Todos de ${esc(rotuloFuncao(f.nome).toLowerCase())} folgam nos mesmos dias`, fo.modo === 'fixa')}</div>
      <div id="fgDiasBox" class="${fo.modo === 'rodizio' ? 'hide' : ''}"><p class="jn-tit">Escolha até ${max} ${max === 1 ? 'dia' : 'dias'}</p>
        <div class="fg-dias">${DIAS.map((d, i) => `<button type="button" data-fg="${i}" class="${fo.dias.includes(i) ? 'on' : ''}" aria-pressed="${fo.dias.includes(i)}" ${u.abertos[i] ? '' : 'disabled'}>${d}</button>`).join('')}</div></div>
      ${dom}
      <p class="jn-tit">Pelo menos quantos de ${esc(rotuloFuncao(f.nome).toLowerCase())} trabalhando por dia?</p>
      <div class="jn-dias"><button type="button" id="mnMenos" aria-label="Menos um">−</button><output id="mnVal"><b>${f.minimo}</b></output><button type="button" id="mnMais" aria-label="Mais um">+</button></div>
      <div id="fgConta" aria-live="polite"></div>`;
    botao = ultima ? 'Gerar escala' : 'Continuar';
  }
  const restam = total - num + 1;
  const pular = (id === 'jornada' || id === 'folgas') && comPessoas().some(([, i]) => i > fi)
    ? '<p class="q-cancelar"><button class="link" id="qSugestao" type="button">Usar a sugestão para as outras funções</button></p>' : '';
  if (cheio.includes(':')) etapa = `Ajuste ${ajuste.indexOf(cheio) + 1} de ${ajuste.length} · ${etapa}`;
  if (wz.fila) etapa = `${esc(wz.nomeUn)} (${posUn} de ${wz.totalUn}) · ${etapa}`;
  $('#v-comecar').innerHTML = quizMoldura({etapa, num, total, minutos: `~${Math.max(1, Math.round(restam * 12 / 60))} min`, corpo, botao, botaoDesligado: desl, resumo: wizResumo(), fase: wz.soUnidade ? 0 : 2,
    rodapeExtra: (wz.soUnidade && wz.i === 0 ? '<p class="q-cancelar"><button class="link" data-ir="unidades">Cancelar</button></p>' : '') + pular});
  const prox = () => { quizDir = 1; if (wz.i >= perguntas().length - 1) return wizGerar(); wz.i++; wizDesenha(); };
  const erro = m => { $('#wzErro').textContent = m; };
  $('#qVolta').onclick = () => { quizDir = -1; if (wz.i === 0) return ir(wz.soUnidade ? 'unidades' : 'inicio'); wz.i--; wizDesenha(); };
  const ok = fn => { const b = $('#qOk'); if (b) b.onclick = fn; const t = $('#qTxt'); if (t) { if (matchMedia('(min-width: 700px)').matches) t.focus(); t.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); fn(); } }; } };
  if ($('#qSugestao')) $('#qSugestao').onclick = () => {
    if (id === 'jornada' && jornadaDe(f).bloqueia.length) return erro('Ajuste o horário desta função antes.');
    comPessoas().forEach(([x]) => sugereFuncao(x)); wizGerar();
  };
  if (id === 'negocio') {
    ligaSegmentos(() => wz.setor, (k, seguir) => { if (k && k !== wz.setor) aplicaSetor(k); if (seguir) prox(); });
    ok(() => wz.setor ? prox() : erro('Escolha o tipo de negócio.'));
  }
  if (id === 'nome') ok(() => {
    const v = $('#qTxt').value.trim();
    if (!v) return erro('Dê um nome. Ex.: Loja Centro.');
    wz.nomeUn = v; prox();
  });
  if (id === 'modelo') {
    escolheESegue($$('[data-modelo]'), b => { wz.modelo = b.dataset.modelo; }, prox);
    ok(() => { wz.modelo ||= '5x2'; prox(); });
  }
  if (id === 'como') {
    escolheESegue($$('[data-como]'), b => { wz.como = b.dataset.como; }, prox);
    ok(() => wz.como ? prox() : erro('Escolha um jeito.'));
  }
  if (id === 'audio') {
    const txt = $('#falaTxt'), mic = $('#falaMic');
    // áudio inteiro: ouve até a pessoa tocar de novo (sem limite de tempo); sem reconhecimento no aparelho, grava e o servidor transcreve
    const esc_ = window.Escuta ? Escuta({ aoTexto: t => { txt.value = t; wz.falaTexto = t; txt.scrollTop = txt.scrollHeight; }, aoErro: m => { erro(m + ' Ou escreva abaixo.'); visual(false); }, aoFim: () => para() }) : null;
    let relogio = null;
    const visual = on => {
      if (!mic) return; mic.classList.toggle('on', on); mic.setAttribute('aria-pressed', on); clearInterval(relogio);
      const rot = () => { $('#falaMicTxt').textContent = `${esc_?.modo === 'gravar' ? 'Gravando' : 'Ouvindo'} ${esc_.tempo()} · toque para parar`; };
      if (on) { rot(); relogio = setInterval(rot, 1000); } else $('#falaMicTxt').textContent = txt.value.trim() ? 'Gravar mais um áudio' : 'Tocar para falar';
    };
    const para = async () => {
      if (!esc_?.ativo) return;
      visual(false); $('#falaMicTxt').textContent = esc_.modo === 'gravar' ? 'Transcrevendo o áudio…' : 'Tocar para falar';
      try { txt.value = await esc_.para(); wz.falaTexto = txt.value; } catch (err) { erro(err.message); }
      visual(false);
    };
    if (mic) mic.onclick = async () => {
      if (!esc_?.modo) return erro('Este aparelho não grava aqui. Escreva abaixo.');
      if (esc_.ativo) return para();
      if (!(await autorizaIA())) return;
      try { await esc_.comeca(txt.value); visual(true); erro(''); } catch { erro('Não deu para usar o microfone. Libere o microfone ou escreva abaixo.'); }
    };
    txt.oninput = () => { wz.falaTexto = txt.value; };
    ok(async () => {
      await para(); wz.falaTexto = txt.value.trim();
      if (wz.falaTexto.length < 15) return erro('Conte um pouco mais: que dias abre, quantas pessoas em cada função e as folgas de hoje.');
      if (!(await autorizaIA())) return;
      const b = $('#qOk'); b.disabled = true; b.firstChild.textContent = 'A Escalinha está montando…';
      try {
        const d = await api('/api/onboarding/fala', {method: 'POST', body: {texto: wz.falaTexto, setor: wz.setor || conta.segmento || 'outro', unidade: wz.nomeUn, funcoes: wz.funcoes.map(f => f.nome)}});
        aplicaFala(d); prox();
      } catch (err) { b.disabled = false; b.firstChild.textContent = 'Montar com a Escalinha'; erro(err.message); }
    });
  }
  if (id === 'revisao') {
    $('#falaConferir').onclick = () => { quizDir = 1; wz.i++; wizDesenha(); };
    $('#falaDeNovo').onclick = () => { quizDir = -1; wz.i--; wizDesenha(); };
    ok(() => { if (!totalWz()) return erro('A Escalinha não achou ninguém da equipe. Fale de novo ou confira pergunta por pergunta.'); comPessoas().forEach(([x]) => sugereFuncao(x)); wizGerar(); });
  }
  if (id === 'turnos') {
    escolheESegue($$('[data-turnos]'), b => { u.turnosOpt = b.dataset.turnos; }, prox);
    ok(() => { u.turnosOpt ||= 'nao'; prox(); });
  }
  if (id === 'jeito') {
    escolheESegue($$('[data-jeito]'), b => { u.folgas_separadas = b.dataset.jeito === 'separadas'; }, prox);
    ok(prox);
  }
  if (id === 'naotrab') {
    $$('[data-nt]').forEach(b => b.onclick = () => {
      const ch = b.dataset.nt, d = +b.dataset.d, l = (wz.naoTrab[ch] ||= []), k = l.indexOf(d);
      if (k >= 0) l.splice(k, 1); else {
        const antes = [...l]; if (l.length >= 2) l.shift(); l.push(d);
        const fi = +ch.split(':')[0];
        if (diasDescobertos(fi).includes(d)) { l.splice(0, l.length, ...antes); return erro(`Com essa folga, ${DIAS[d].toLowerCase()} fica sem ${rotuloFuncao(wz.funcoes[fi].nome).toLowerCase()} suficiente. Escolha outro dia para essa pessoa.`); }
      }
      erro('');
      l.sort((a, c) => a - c);
      $$(`[data-nt="${ch}"]`).forEach(x => { const on = l.includes(+x.dataset.d); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    });
    ok(() => { corrigeDescobertos(); prox(); });
  }
  if (id === 'feriados') {
    escolheESegue($$('[data-fer]'), b => { u.feriados = b.dataset.fer; }, prox);
    ok(() => { u.feriados ||= feriadoAbreWz() ? 'abre' : 'fecha'; prox(); });
  }
  if (id === 'dias') {
    const aplica = pad => { u.abertos = pad.split('').map(Number); u.minimo = u.minimo.map((m, i) => u.abertos[i] ? (m || Math.max(...u.minimo, 1)) : 0); u.criticas.forEach(c => c.minimo = c.minimo.map((m, i) => u.abertos[i] ? (m || Math.max(...c.minimo, 1)) : 0)); };
    // não avança sozinho: na mesma tela vem o horário de abrir e fechar desta unidade
    $$('[data-dias]').forEach(b => b.onclick = () => { $$('.q-op').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); aplica(b.dataset.dias); $('#qDiasBox').classList.add('hide'); });
    $('#qOutros').onclick = () => { $('#qDiasBox').classList.remove('hide'); $$('.q-op').forEach(x => x.classList.toggle('on', x.id === 'qOutros')); };
    $$('[data-ab]').forEach(b => b.onclick = () => { const i = +b.dataset.ab, p = [...u.abertos]; p[i] = p[i] ? 0 : 1; aplica(p.join('')); b.classList.toggle('on'); });
    ok(() => {
      if (!u.abertos.some(Boolean)) return erro('Marque pelo menos um dia.');
      const a = $('#qAbre').value, f = $('#qFecha').value;
      if (!a || !f) return erro('Diga a hora de abrir e de fechar.');
      if (a === f) return erro('A hora de fechar precisa ser diferente da de abrir.');
      u.abre = a; u.fecha = f; prox();
    });
  }
  const contagem = () => {
    const n = totalWz(), minDia = Math.max(1, comPessoas().reduce((a, [x]) => { const d = x.dias || 5, cap = Math.floor(Math.max(0, x.n * d - Math.ceil(x.n / 2)) / abertosN()); return a + (x.critica ? Math.max(1, Math.min(cap, Math.max(...(u.criticas.find(c => c.nome === x.nome)?.minimo || [1])))) : Math.min(cap, 1)); }, 0));
    const totalMin = u.abertos.filter(Boolean).length * minDia, precisa = Math.ceil(totalMin / 5);
    let html = '';
    if (n) html += n >= precisa ? `<div class="nota ok">${plural(n, 'pessoa', 'pessoas')}. Dá para cobrir todos os dias com 2 folgas por semana para cada um.</div>`
      : `<div class="nota">${plural(n, 'pessoa', 'pessoas')}. Para cobrir todos os dias precisa de ${precisa}. A escala sai, mas alguns dias ficam com menos gente.</div>`;
    const c = u.criticas[0], fc = c && wz.funcoes.find(x => x.critica && x.nome === c.nome);
    if (n && fc) {
      const prec = Math.ceil(c.minimo.reduce((a, m) => a + m, 0) / 5);
      if (fc.n < prec) html += `<div class="nota">Para ter ${esc(rotuloFuncao(c.nome).toLowerCase())} todo dia, precisa de ${prec}. Você colocou ${fc.n}.</div>`;
    }
    if (n > 200) html += '<div class="nota">Até 200 pessoas por unidade. Divida em mais de uma unidade.</div>';
    if (conta.porte === 'mei' && n > 1) html += '<div class="nota">MEI pode ter só 1 funcionário registrado. Confira com a contabilidade.</div>';
    if ($('#qConta')) $('#qConta').innerHTML = html;
    const r = $('.quiz-resumo'); if (r) r.innerHTML = wizResumo();
  };
  if (id === 'funcoes') {
    const tot = () => { const t = totalWz(); $('#fnTotal').textContent = t; $('#fnTotal').nextSibling.textContent = t === 1 ? ' pessoa' : ' pessoas'; contagem();
      const bt = $('#qOk'); if (bt?.firstChild) bt.firstChild.textContent = comPessoas().length >= 2 ? 'Continuar' : 'Gerar escala'; };
    const poe = (i, v) => {
      const x = wz.funcoes[i], antes = x.n; x.n = Math.max(0, Math.min(200, Math.round(+v) || 0));
      if (x.n !== antes && x.dias && !x.minMudou) x.minimo = minimoSugerido(x);
      const l = $(`.fn-linha[data-i="${i}"]`), inp = l.querySelector('input');
      if (document.activeElement !== inp || inp.value !== '') inp.value = x.n;
      l.classList.toggle('tem', x.n > 0); l.querySelector('[data-menos]').disabled = !x.n;
      tot();
    };
    const liga = l => {
      const i = +l.dataset.i, inp = l.querySelector('input');
      l.querySelector('[data-menos]').onclick = () => poe(i, wz.funcoes[i].n - 1);
      l.querySelector('[data-mais]').onclick = () => poe(i, wz.funcoes[i].n + 1);
      inp.oninput = () => poe(i, inp.value);
      inp.onblur = () => { inp.value = wz.funcoes[i].n; };
      inp.onfocus = () => inp.select();
      inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); inp.blur(); } };
    };
    $$('.fn-linha').forEach(liga);
    $('#fnOutra').onclick = () => { $('#fnNovaBox').classList.remove('hide'); $('#fnOutra').classList.add('hide'); $('#fnNova').focus(); };
    const adiciona = () => {
      const nome = $('#fnNova').value.replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!nome) return $('#fnNova').focus();
      let i = wz.funcoes.findIndex(x => semAcentoWz(x.nome) === semAcentoWz(nome));
      if (i < 0) {
        wz.funcoes.push({nome, n: 1, critica: false}); i = wz.funcoes.length - 1; guardaFuncaoCriada(nome);
        $('.fn-lista').insertAdjacentHTML('beforeend', linhaFuncao(wz.funcoes[i], i)); liga($(`.fn-linha[data-i="${i}"]`));
      } else poe(i, wz.funcoes[i].n + 1);
      $('#fnNova').value = ''; $('#fnNovaBox').classList.add('hide'); $('#fnOutra').classList.remove('hide');
      tot(); $(`.fn-linha[data-i="${i}"] [data-mais]`).focus();
    };
    $('#fnNovaOk').onclick = adiciona;
    $('#fnNova').onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); adiciona(); } };
    contagem();
    const confere = () => { if (!totalWz()) { erro('Coloque pelo menos uma pessoa em alguma função.'); return false; } if (totalWz() > 200) { erro('Até 200 pessoas por unidade.'); return false; } return true; };
    ok(() => { if (!confere()) return; wz.ajustar = false; comPessoas().forEach(([x]) => sugereFuncao(x)); prox(); });
    $('#qAjustar').onclick = () => { if (!confere()) return; wz.ajustar = true; prox(); };
  }
  if (id === 'nomes') {
    const campos = $$('.q-nome'), guarda = () => campos.forEach(c => { const x = wz.funcoes[+c.dataset.f]; (x.nomes ||= [])[+c.dataset.k] = c.value.trim(); });
    campos.forEach((c, k) => { c.oninput = guarda; c.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); if (campos[k + 1]) campos[k + 1].focus(); else $('#qOk').click(); } }; });
    if (campos[0] && matchMedia('(min-width: 700px)').matches) campos[0].focus();
    ok(() => { guarda(); prox(); });
  }
  if (id === 'setores') {
    $$('[data-temset]').forEach(b => b.onclick = () => { wz.setores.sim = b.dataset.temset === 'sim'; $$('[data-temset]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); $('#qSetBox').classList.toggle('hide', !wz.setores.sim); });
    $$('[data-qset]').forEach(b => b.onclick = () => { const n = b.dataset.qset, k = wz.setores.fora.indexOf(n); if (k >= 0) wz.setores.fora.splice(k, 1); else wz.setores.fora.push(n); b.classList.toggle('on', k >= 0); b.setAttribute('aria-pressed', k >= 0); });
    ok(() => { if (wz.setores.sim && comPessoas().every(([x]) => wz.setores.fora.includes(x.nome))) return erro('Deixe pelo menos um setor ou escolha "Não".'); prox(); });
  }
  if (id === 'regimes') {
    $$('[data-reg]').forEach(sl => sl.onchange = () => { wz.regimes[sl.dataset.reg] = sl.value; });
    $$('[data-regfn]').forEach(sl => sl.onchange = () => { if (sl.value === '-') return; $$(`[data-reg^="${sl.dataset.regfn}:"]`).forEach(x => { x.value = sl.value; wz.regimes[x.dataset.reg] = sl.value; }); });
    $$('[data-regfer]').forEach(c => c.onchange = () => { (wz.semFeriado ||= {})[c.dataset.regfer] = !c.checked; });
    ok(() => prox());
  }
  if (id === 'jornada') {
    const atualiza = () => {
      const j = jornadaDe(f);
      $('#jnConta').innerHTML = contaJornada(j);
      $('#qOk').disabled = j.bloqueia.length > 0;
      $('#jnDias').innerHTML = `<b>${f.dias}</b> ${f.dias === 1 ? 'dia' : 'dias'}`;
      $('#jnMenos').disabled = f.dias <= 1; $('#jnMais').disabled = f.dias >= 5;
      const r = $('.quiz-resumo'); if (r) r.innerHTML = wizResumo();
    };
    const muda = () => { if (!f.minMudou) f.minimo = minimoSugerido(f); f.folga.dias = f.folga.dias.slice(0, 7 - f.dias); };
    $('#jnMenos').onclick = () => { f.dias = Math.max(1, f.dias - 1); muda(); atualiza(); };
    $('#jnMais').onclick = () => { f.dias = Math.min(5, f.dias + 1); muda(); atualiza(); };
    $('#jnEnt').oninput = () => { if ($('#jnEnt').value) { f.entrada = $('#jnEnt').value; atualiza(); } };
    $('#jnSai').oninput = () => { if ($('#jnSai').value) { f.saida = $('#jnSai').value; atualiza(); } };
    $('#jnInt').onchange = () => { f.intervalo = +$('#jnInt').value; atualiza(); };
    ok(() => { const j = jornadaDe(f); if (j.bloqueia.length) return erro(j.bloqueia[0]); prox(); });
  }
  if (id === 'folgas') {
    const fo = f.folga;
    const confere = () => {
      const max = fo.modo === 'fixa' ? Math.min(2, 7 - f.dias) : 7 - f.dias, cap = minimoMax(f);
      let h = '';
      if (fo.modo !== 'rodizio' && !fo.dias.length) h += `<div class="nota">Toque nos dias de folga (até ${max}).</div>`;
      if (fo.modo === 'fixa' && f.minimo > 0 && fo.dias.length) h += `<div class="nota">Com a mesma folga para todos, ${fo.dias.map(d => DIAS[d]).join(' e ')} fica sem ninguém de ${esc(rotuloFuncao(f.nome).toLowerCase())}. Escolha "Prefiro alguns dias" ou zere o mínimo.</div>`;
      if (fo.modo !== 'rodizio' && u.abertos[6] && !fo.dias.includes(6) && fo.dias.length) h += `<div class="nota info">No domingo de folga obrigatório, um desses dias vira domingo naquela semana. Fica tudo dentro da lei.</div>`;
      if (f.minimo > cap) h += `<div class="nota">Com ${plural(f.n, 'pessoa', 'pessoas')} trabalhando ${f.dias} dias, dá para ter no máximo ${cap} por dia todos os dias.</div>`;
      $('#fgConta').innerHTML = h;
      $('#mnVal').innerHTML = `<b>${f.minimo}</b>`;
      $('#mnMenos').disabled = f.minimo <= (f.critica ? 1 : 0); $('#mnMais').disabled = f.minimo >= f.n;
    };
    $$('[data-modo]').forEach(b => b.onclick = () => {
      fo.modo = b.dataset.modo; $$('[data-modo]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
      const max = fo.modo === 'fixa' ? Math.min(2, 7 - f.dias) : 7 - f.dias;
      fo.dias = fo.modo === 'rodizio' ? [] : fo.dias.slice(0, max);
      $('#fgDiasBox').classList.toggle('hide', fo.modo === 'rodizio');
      $('#fgDiasBox .jn-tit').textContent = `Escolha até ${max} ${max === 1 ? 'dia' : 'dias'}`;
      $$('[data-fg]').forEach(x => { const on = fo.dias.includes(+x.dataset.fg); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      confere();
    });
    $$('[data-fg]').forEach(b => b.onclick = () => {
      const d = +b.dataset.fg, max = fo.modo === 'fixa' ? Math.min(2, 7 - f.dias) : 7 - f.dias, k = fo.dias.indexOf(d);
      if (k >= 0) fo.dias.splice(k, 1); else { if (fo.dias.length >= max) fo.dias.shift(); fo.dias.push(d); }
      fo.dias.sort((a, b2) => a - b2);
      $$('[data-fg]').forEach(x => { const on = fo.dias.includes(+x.dataset.fg); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      confere();
    });
    $('#mnMenos').onclick = () => { f.minimo = Math.max(f.critica ? 1 : 0, f.minimo - 1); f.minMudou = true; confere(); };
    $('#mnMais').onclick = () => { f.minimo = Math.min(f.n, f.minimo + 1); f.minMudou = true; confere(); };
    confere();
    ok(() => {
      if (fo.modo !== 'rodizio' && !fo.dias.length) return erro('Escolha os dias de folga ou deixe o app escolher.');
      if (fo.modo === 'fixa' && f.minimo > 0) return erro(`Com folga fixa igual para todos, o dia fica sem ninguém de ${rotuloFuncao(f.nome).toLowerCase()}.`);
      prox();
    });
  }
  window.scrollTo(0, 0);
}
function contaJornada(j) {
  const ok = !j.bloqueia.length;
  return `<div class="jn-total ${ok ? (j.avisa.length ? 'atencao' : 'ok') : 'ruim'}"><b>${Escala.hm(j.dia / 60)} por dia · ${Escala.hm(j.semana)} por semana</b>
    <span>${ok ? `Dentro do limite de ${j.lim}h por semana${j.lim < Escala.limiteSemanal(hojeIso()) ? ' que vale a partir de 16/12/2026' : ''}.` : esc(j.bloqueia[0])}</span></div>
    ${j.bloqueia.slice(1).concat(j.avisa).map(t => `<div class="nota">${esc(t)}</div>`).join('')}`;
}
// monta o que vai para o servidor: unidade (com o mínimo por função) e as pessoas "Caixa 1", "Caixa 2"...
function dadosDoQuiz() {
  const u = wz.un, s = seg(wz.setor || 'outro'), fs = comPessoas().map(([f]) => { sugereFuncao(f); return f; });
  // mínimo que cabe: quem é de plantão não está todo dia (4 em 12x36 = 2 por dia)
  const capDe = f => { const fi2 = wz.funcoes.indexOf(f); let t = 0; for (let k = 0; k < f.n; k++) t += diasSemanaWz(f, fi2 + ':' + k); return Math.floor(t / abertosN() + 1e-9); };
  const minF = new Map(fs.map(f => [f, Math.max(f.minimo > 0 ? 1 : 0, Math.min(f.minimo, capDe(f)))]));
  const mins = fs.map(f => minF.get(f)).reduce((a, m) => a + m, 0);
  const minimo = u.abertos.map(a => a ? Math.max(1, mins) : 0);
  const criticas = fs.filter(f => minF.get(f) > 0 && !Escala.ehFuncaoGenerica({nome: f.nome})).map(f => {
    const base = s.criticas.find(c => c.nome === f.nome);
    return {nome: f.nome, chave: semAcentoWz(rotuloFuncao(f.nome)).slice(0, 20), cargo: f.nome, minimo: u.abertos.map(a => a ? minF.get(f) : 0), explica: base?.explica || ''};
  });
  const so5x2 = fs.filter(f => { const fi2 = wz.funcoes.indexOf(f); return Array.from({length: f.n}, (_, k) => fi2 + ':' + k).some(ch => !Escala.ehCiclo(wz.regimes?.[ch])); });
  const semanaMax = Math.max(...(so5x2.length ? so5x2 : fs).map(f => jornadaDe(f).semana));
  const entradas = fs.map(f => minDe(f.entrada)), saidas = fs.map(f => { const e = minDe(f.entrada); let x = minDe(f.saida); if (x <= e) x += 1440; return x; });
  // Funcionamento: o horário do segmento (o quiz não pergunta), alargado se alguma jornada começa antes ou termina depois.
  // Só com a entrada e a saída da equipe, um mercado 7h–21h ficava "7h às 16h" e a análise perdia o aviso dos turnos.
  const abreSeg = minDe(u.abre || s.abre), fechaSeg = Math.max(minDe(u.fecha || s.fecha), abreSeg);
  const funcoes = fs.map(f => ({nome: f.nome, n: f.n, dias: f.dias, entrada: f.entrada, saida: f.saida, intervalo: f.intervalo, folga: {modo: f.folga.modo, dias: f.folga.dias}, minimo: minF.get(f), critica: !!f.critica}));
  // 12x36 e fim de semana revezado: alterna entre as pessoas (plantão um dia sim, outro não; sábado/domingo)
  const ini = semanaInicial(), cont = {f: 0}, fiDe = f => wz.funcoes.indexOf(f);
  const regDe = (f, i) => {
    const r = wz.regimes?.[fiDe(f) + ':' + i] || (u.turnosOpt === 'plantao' ? '12x36' : undefined);
    // cada esquema reveza o próprio grupo: 12x36 um em cada dia, 24x72 um em cada um dos 4 dias, 4x2 começa 2 dias depois...
    if (Escala.ehCiclo(r)) { const c = Escala.CICLOS[r], k = (cont[r] = (cont[r] ?? -1) + 1);
      // plantão de 12h: 07:00–19:00; de 24h: sem horário (o dia inteiro); 4x2, 6x2, 5x1: o horário da função
      const hor = c.horasDia === 12 ? {entrada: '07:00', saida: '19:00', intervalo_min: 60} : c.horasDia === 24 ? {entrada: null, saida: null, intervalo_min: null} : {};
      return {regime: r, plantao_inicio: soma(ini, (k * (c.ciclo - c.trab || 1)) % c.ciclo), ...hor}; }
    if (r === 'fds' && u.abertos[5] && u.abertos[6]) return {fds_alterna: Escala.fdsPara(ini, cont.f++ % 2 ? 6 : 5)};
    return {};
  };
  const pessoas = fs.flatMap(f => Array.from({length: f.n}, (_, i) => ({sem_feriado: !!wz.semFeriado?.[fiDe(f) + ':' + i], nome: (f.nomes?.[i] || '').trim().slice(0, 80) || `${rotuloFuncao(f.nome)} ${i + 1}`, cargo: f.nome, dias_semana: f.dias,
    entrada: f.entrada, saida: f.saida, intervalo_min: f.intervalo,
    folga_fixa: wz.naoTrab?.[fiDe(f) + ':' + i]?.length ? wz.naoTrab[fiDe(f) + ':' + i].slice(0, 2) : f.folga.modo === 'fixa' ? f.folga.dias.slice(0, 2) : [], folga_pref: f.folga.modo === 'preferidos' ? f.folga.dias : [], ...regDe(f, i)}))).slice(0, 200);
  // turnos: cada função se divide em blocos seguidos (1ª metade no 1º turno...), com o mínimo que cabe em cada turno
  const tdef = TURNOS_PRONTOS[u.turnosOpt]?.t || [];
  const turnos = tdef.map(([nome, inicio, fim]) => ({id: semAcentoWz(nome), nome, inicio, fim, minimo: []}));
  if (turnos.length) {
    const tamanho = turnos.map(() => 0); let k = 0;
    fs.forEach(f => { for (let i = 0; i < f.n; i++, k++) { const ti = Math.min(turnos.length - 1, Math.floor(i * turnos.length / f.n)); pessoas[k].turno = turnos[ti].id; tamanho[ti]++; } });
    turnos.forEach((t, ti) => { t.minimo = u.abertos.map(a => (a ? Math.max(1, Math.floor(tamanho[ti] / 2)) : 0)); });
    // plantão 12x36: dentro de cada turno as pessoas se alternam (uma trabalha hoje, a outra amanhã), senão o turno fica vazio em dias alternados
    if (u.turnosOpt === 'plantao') turnos.forEach(t => { let n = 0; pessoas.forEach(pp => { if (pp.turno === t.id && pp.regime === '12x36') pp.plantao_inicio = soma(ini, n++ % 2); }); });
    const ocupados = turnos.filter((t, ti) => tamanho[ti] > 0);
    turnos.splice(0, turnos.length, ...ocupados);
  }
  const setores = wz.setores?.sim && fs.length >= 2 ? fs.filter(f => !wz.setores.fora.includes(f.nome)).map(f => ({nome: f.nome, cargo: f.nome, minimo: u.abertos.map(a => a ? minF.get(f) : 0)})) : [];
  // CNPJ próprio da unidade, informado no cadastro junto com o nome
  const iUn = (conta.unidades_nomes || []).findIndex(n => semAcentoWz(n) === semAcentoWz(wz.nomeUn)), cnpjUn = iUn >= 0 ? (conta.unidades_cnpj || [])[iUn] || null : null;
  const endUn = iUn >= 0 ? (conta.unidades_end || [])[iUn] || {} : {};
  const minTurnos = u.abertos.map((a, d) => (a ? turnos.reduce((x, t) => x + (t.minimo[d] || 0), 0) : 0));
  return {setores, unidade: {...u, turnos, minimo: minimo.map((m, d) => Math.max(m, minTurnos[d])), modelo: wz.modelo === '6x1' ? '6x1' : '5x2', cnpj: cnpjUn, cep: endUn.cep || null, uf: endUn.uf || null, cidade: endUn.cidade || null, endereco: endUn.endereco || null, feriados_config: {padrao: feriadoAbreWz() ? 'abre' : 'fecha'}, nome: wz.nomeUn || conta.empresa || 'Minha unidade', setor: wz.setor || 'outro', minimo, criticas, funcoes,
    abre: horaDe(Math.min(...entradas, abreSeg)), fecha: horaDe(Math.min(Math.max(...saidas, fechaSeg), 1439)), horas_dia: Math.round(semanaMax / (wz.modelo === '6x1' ? 6 : 5) * 60) / 60}, pessoas};
}
// antes x agora: como a equipe trabalhava (6x1, o que a pessoa contou) e a primeira semana da escala nova (5x2)
function comparativo(x, esc_) {
  if (!esc_?.dados?.length || x.unidade?.modelo === '6x1') return null;
  const ini = String(esc_.inicio).slice(0, 10), ab = x.unidade.abertos || [1, 1, 1, 1, 1, 1, 1];
  let s = esc_.dados.findIndex((_, k) => soma(ini, k * 7 + 6) >= Escala.INICIO_5X2); if (s < 0) s = esc_.dados.length - 1;
  const fechado = ab.map((a, d) => a ? -1 : d).filter(d => d >= 0), nomeDias = l => l.map(d => DIAS[d] + (ab[d] ? '' : ' (fechado)')).join(' e ');
  const linhas = x.pessoas.filter(p => !Escala.ehCiclo(p.regime)).map(p => {
    const i = esc_.funcionarios.findIndex(f => f.nome === p.nome); if (i < 0) return null;
    const agora = (esc_.dados[s][i] || []).map((c, d) => c === 'F' ? d : -1).filter(d => d >= 0);
    const antes = [...new Set([...(p.folga_fixa || []).slice(0, 1), ...fechado])].sort((a, b) => a - b);
    return {nome: p.nome, antes: antes.length ? 'Folga ' + nomeDias(antes) : '1 folga na semana', agora: agora.length ? 'Folga ' + nomeDias(agora) : '—', n: agora.length};
  }).filter(Boolean);
  return linhas.length ? {unidade: x.unidade.nome, semana: soma(ini, s * 7), linhas, horas: Escala.limiteSemanal(soma(ini, s * 7 + 6) > Escala.INICIO_5X2 ? soma(ini, s * 7 + 6) : Escala.INICIO_5X2)} : null;
}
async function wizGerar() {
  const atualQ = dadosDoQuiz();
  // várias unidades: guarda esta e pergunta a próxima; no fim cria todas de uma vez (nenhuma fica pela metade)
  if (!wz.soUnidade && wz.fila && wz.fila.length > 1) {
    const ant = {...wz, pendentes: [...wz.pendentes, atualQ]};
    return wizInicio(false, ant);
  }
  const lote = [...(wz.soUnidade ? [] : wz.pendentes), atualQ], nPessoas = lote.reduce((a, x) => a + x.pessoas.length, 0);
  $('#v-comecar').innerHTML = `<div class="quiz-wrap"><div class="quiz-card quiz-oi montando"><div class="oi-masc ze-giro" style="width:130px;height:130px;margin:14px auto 0"><div style="width:86px">${window.Carregando ? Carregando.svg('correndo') : ''}</div></div><h1>Gerando ${lote.length > 1 ? `a escala das ${lote.length} unidades` : 'a escala'}…</h1>
    <p id="gerandoTx">Distribuindo as folgas de ${plural(nPessoas, 'colaborador', 'colaboradores')} dentro da lei.</p><div class="q-barra carregando"><i></i></div></div></div>`;
  const espera = new Promise(r => setTimeout(r, 1400));
  const feitas = [...wz.feitas];
  try {
    let semPlano = false;
    for (const [k, x] of lote.entries()) {
      if (lote.length > 1 && $('#gerandoTx')) $('#gerandoTx').textContent = `${x.unidade.nome}: ${k + 1} de ${lote.length}`;
      const r = await api('/api/onboarding', {method: 'POST', body: {unidade: x.unidade, pessoas: x.pessoas, setores: x.setores, inicio: semanaInicial(), semanas: 4}});
      feitas.push({id: r.equipe.id, unidade: x.unidade.nome, pessoas: x.pessoas.length, plantao: x.pessoas.some(p => Escala.ehCiclo(p.regime)), comp: comparativo(x, r.escala)});
      if (!r.escala) semPlano = true;
    }
    await espera;
    wz.pendentes = []; wz.feitas = feitas;
    conta = (await api('/api/conta').catch(() => null)) || conta;
    gravar('unidade', feitas[0].id); await carregaEquipes().catch(() => {});
    if (semPlano) return telaPagar();
    const total = feitas.reduce((a, x) => a + x.pessoas, 0), nomes = feitas.map(x => x.unidade);
    // o total de funcionários da empresa sai da equipe contada no quiz (o cadastro não pergunta mais)
    if (!wz.soUnidade && !(typeof cd !== 'undefined' && +cd?.funcionarios_qtd)) api('/api/empresa', {method: 'PUT', body: {funcionarios_qtd: total}}).catch(() => {});
    semData = semanaInicial(); diaSel = null; window.escalaRecemGerada = true;
    telaFimQuiz({pessoas: total, unidade: nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0], plantao: feitas.some(x => x.plantao), comparativos: feitas.map(x => x.comp).filter(Boolean)});
  } catch (err) {
    // o que já foi criado fica; as outras continuam guardadas para tentar de novo
    const criadas = new Set(feitas.slice(wz.feitas.length).map(x => semAcentoWz(x.unidade)));
    wz.feitas = feitas; wz.pendentes = wz.pendentes.filter(x => !criadas.has(semAcentoWz(x.unidade.nome)));
    if (criadas.has(semAcentoWz(atualQ.unidade.nome))) { await carregaEquipes().catch(() => {}); return telaFimQuiz({pessoas: feitas.reduce((a, x) => a + x.pessoas, 0), unidade: feitas.map(x => x.unidade).join(', ')}); }
    wz.i = perguntas().length - 1; wizDesenha(); $('#wzErro').textContent = err.message;
  }
}
// fim do primeiro acesso: a escala ficou pronta. Antes de abrir, o app da Google Play e os materiais (os antigos order bumps do checkout)
const CAPA_MAT_FIM = {kit_rh: 'mat-kit', calculadora: 'mat-calc', plaquinhas: 'mat-placas'};
const QUERO_FIM = {kit_rh: 'Quero o Kit RH', calculadora: 'Quero a Calculadora', plaquinhas: 'Quero as Plaquinhas'};
async function telaFimQuiz(info = {}) {
  const playStore = !window.APP_LOJA && !/iphone|ipad|ipod/i.test(navigator.userAgent);
  let mats = [];
  if (!window.APP_LOJA && conta?.papel === 'dono') mats = await api('/api/extras').then(l => (Array.isArray(l) ? l : []).filter(x => !x.comprado && x.checkout)).catch(() => []);
  const ini = semanaInicial();
  // o que ficou pronto, em 3 linhas: quem, a regra e a partir de quando
  const feito = `<ul class="fim-feito">
      <li><b>${info.pessoas ? plural(info.pessoas, 'colaborador', 'colaboradores') : 'Sua equipe'}</b><span>${info.unidade ? esc(info.unidade) : 'na escala'}</span></li>
      <li><b>${info.plantao ? 'Folgas e plantões' : '2 folgas por semana'}</b><span>${info.plantao ? 'plantões alternados e domingo em rodízio' : 'domingo em rodízio, dentro da nova lei'}</span></li>
      <li><b>4 semanas prontas</b><span>a partir de ${br(ini)} · as próximas se montam sozinhas</span></li></ul>`;
  const reaisX = v => 'R$ ' + Number(v).toFixed(2).replace('.', ',');
  const play = playStore ? `<a class="fim-play" href="https://play.google.com/store/apps/details?id=com.suaescala5x2.app" target="_blank" rel="noopener">
      <img src="/img/icone-192.png?v=20261115b" alt="" width="52" height="52"><span><b>Baixe o app na Google Play</b><small>A escala no celular, como aplicativo. É só entrar com o mesmo e-mail.</small></span><i>Baixar</i></a>` : '';
  const lista = mats.length ? `<h2 class="fim-tit">Para deixar tudo pronto na loja</h2><div class="fim-mats">${mats.map(x => `<article class="fim-mat">
      <img src="/img/capas/${CAPA_MAT_FIM[x.extra] || 'mat-kit'}.webp?v=1" alt="" width="960" height="540" loading="lazy">
      <div><b>${esc(x.nome)}</b><p>${esc(x.resumo)}</p>
      <a class="btn pq" href="${esc(comEmail(x.checkout))}" target="_blank" rel="noopener" data-mat="${esc(x.extra)}">${esc(QUERO_FIM[x.extra] || 'Quero')} · ${reaisX(x.preco)}</a></div></article>`).join('')}</div>
      <p class="dica" style="text-align:center">Pagamento único. Os arquivos aparecem em Menu → Seus materiais logo depois do pagamento.</p>` : '';
  $('#v-comecar').innerHTML = `<div class="quiz-wrap com-fases"><div class="quiz-card fim-quiz">
    <div class="q-fases" aria-hidden="true">${['Empresa', 'Equipe', 'Escala'].map(n => `<div class="q-fase feita"><i><b style="width:100%"></b></i><span>${n}</span></div>`).join('')}</div>
    <div class="fim-topo"><svg class="fim-ok" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="23"/><path d="M14 24l6 6 12-13"/></svg>
      <h1>Sua escala está pronta.</h1><p>Dentro da nova lei. Agora é conferir e mandar para a equipe.</p></div>
    ${feito}${(() => { try { return htmlComparativo(info.comparativos); } catch { return ''; } })()}
    <button class="btn q-continuar" id="fimVerEscala" type="button">Ver minha escala<span aria-hidden="true" class="q-seta">→</span></button>
    ${true ? `<button class="btn sec cheio fim-esh" id="fimEscalinha" type="button"><img src="/img/mascote.svg?v=20261115b" alt="" width="26" height="26">Conversar com a Escalinha</button>` : ''}
    ${play}${lista}</div></div>`;
  $('#fimVerEscala').onclick = () => ir('escala');
  $('#fimEscalinha')?.addEventListener('click', () => ir('escalinha'));
  document.querySelectorAll('[data-mat]').forEach(a => a.addEventListener('click', () => { if (window.rastrear) rastrear('InitiateCheckout', {value: +(mats.find(m => m.extra === a.dataset.mat)?.preco || 0), currency: 'BRL', content_name: a.dataset.mat}); }));
}
function htmlComparativo(l) {
  if (!l?.length) return '';
  const MAX = 8;
  return `<section class="fim-comp" aria-labelledby="tComp"><h2 id="tComp">Como era e como ficou</h2>
    <div class="fim-comp-res"><div><small>Antes · 6x1</small><b>6 dias de trabalho, 1 folga</b><span>até 44h por semana</span></div>
      <div class="agora"><small>Agora · 5x2</small><b>5 dias de trabalho, 2 folgas</b><span>até ${l[0].horas}h por semana</span></div></div>
    ${l.map(c => `<div class="fim-comp-un">${l.length > 1 ? `<h3>${esc(c.unidade)}</h3>` : ''}<p class="dica">Semana de ${br(c.semana)}</p>
      <table><thead><tr><th scope="col">Colaborador</th><th scope="col">Antes</th><th scope="col">Agora</th></tr></thead><tbody>
      ${c.linhas.slice(0, MAX).map(r => `<tr><th scope="row">${avc(r.nome)}<span>${esc(r.nome)}</span></th><td>${esc(r.antes)}</td><td class="${r.n >= 2 ? 'ok' : ''}">${esc(r.agora)}</td></tr>`).join('')}
      </tbody></table>${c.linhas.length > MAX ? `<p class="dica">E mais ${c.linhas.length - MAX}. Veja todos na escala.</p>` : ''}</div>`).join('')}</section>`;
}
function telaPagar() {
  $('#v-comecar').innerHTML = `<div class="vazio quiz-oi"><img src="/img/mascote.svg" alt=""><h1>Tudo pronto!</h1>
    <p>Sua equipe está salva. Falta só liberar o acesso para a escala aparecer.</p>
    ${botoesPlano() || '<p class="dica">Fale com o suporte para liberar.</p>'}
    <p class="dica">Depois de pagar, volte aqui.</p></div>`;
}

// ================= plano: mensal, anual ou acesso sem vencimento =================
const reaisPlano = n => 'R$ ' + Number(n).toFixed(2).replace('.', ',').replace(',00', '');
// Google Play: no app Android, quando o servidor está configurado, a compra é pelo pagamento do próprio Google (play.js)
let playOk = false;
async function iniciaPlay() {
  playOk = false;
  if (!window.APP_LOJA || !window.Play) return;
  playOk = await Promise.race([Play.pronto().catch(() => false), new Promise(r => setTimeout(() => r(false), 3500))]);
  if (playOk) Play.recuperar((produto, token) => api(Play.rota + 'renovar', { method: 'POST', body: { produto, token } })).then(l => { if (l.some(x => x && x.ok && !x.repetido)) location.reload(); }).catch(() => {});
}
function htmlPlay() {
  if (!playOk || conta?.papel !== 'dono') return '';
  const p = eu?.planos || {};
  setTimeout(() => ['anual', 'mensal'].forEach(k => Play.preco(k).then(v => { if (v) document.querySelectorAll(`[data-play-preco="${k}"]`).forEach(e => { e.textContent = v; }); })), 60);
  return `<div class="planos-bt play-bt"><button type="button" class="btn cheio" data-play="anual">Plano anual: <span data-play-preco="anual">${reaisPlano(p.anual)}</span></button>
    <small>1 ano de acesso${p.por_mes_anual ? `, sai ${reaisPlano(p.por_mes_anual)} por mês` : ''}.</small>
    <button type="button" class="btn sec cheio" data-play="mensal">1 mês: <span data-play-preco="mensal">${reaisPlano(p.mensal)}</span></button>
    <small>Pagamento único pela ${Play.loja}, sem cobrança automática.</small></div>`;
}
document.addEventListener('click', async ev => {
  const b = ev.target.closest?.('[data-play]');
  if (!b || b.disabled) return;
  const produto = b.dataset.play; b.disabled = true;
  try {
    const r = await Play.comprar(produto, token => api(Play.rota + 'renovar', { method: 'POST', body: { produto, token } }));
    if (r) { toast('Pagamento aprovado. Plano liberado.'); setTimeout(() => location.reload(), 900); }
  } catch (e) { toast(e.message || 'Não consegui concluir a compra. Tente de novo.'); }
  b.disabled = false;
});
// links de compra dos dois planos (o anual em destaque). Só o dono compra.
function botoesPlano(comPlanoAtual) {
  const c = eu?.checkouts, p = eu?.planos;
  if (!c && playOk) return htmlPlay();
  if (!c || !p || conta?.papel !== 'dono') return '';
  const atualMensal = comPlanoAtual && conta?.plano === 'mensal';
  return `<div class="planos-bt"><a class="btn cheio" href="${esc(c.anual)}" target="_blank" rel="noopener">Plano anual: ${reaisPlano(p.anual)} por ano</a>
    <small>${reaisPlano(p.por_mes_anual)} por mês. Você economiza ${reaisPlano(p.economia)}.</small>
    <a class="btn sec cheio" href="${esc(c.mensal)}" target="_blank" rel="noopener">1 mês: ${reaisPlano(p.mensal)}${atualMensal ? ' (o seu atual)' : ''}</a>
    <small>Pagamento único, sem cobrança automática.</small></div>`;
}
// aviso calmo no topo quando o plano venceu: o que já foi feito continua salvo e pode ser baixado
function pintaAvisoPlano() {
  let el = $('#avisoPlano');
  const mostrar = conta?.vencido && !document.body.classList.contains('modo-foco');
  if (!mostrar) { el?.remove(); return; }
  if (!el) { el = document.createElement('aside'); el.id = 'avisoPlano'; el.className = 'aviso amarelo aviso-plano'; el.setAttribute('role', 'status'); $('#principal').prepend(el); }
  const dono = conta.papel === 'dono';
  el.innerHTML = `<b>Seu plano venceu em ${br(conta.acesso_ate)}.</b> <span>${dono
    ? 'Renove para voltar a gerar e ajustar escalas. Tudo o que você já montou continua salvo e pode ser baixado.'
    : 'Peça ao dono da empresa para renovar. Tudo o que já foi montado continua salvo e pode ser baixado.'}</span>${dono ? botoesPlano(true) : ''}`;
}
// Minha conta: plano, vencimento e como trocar ou cancelar
function pintaPlano(el = $('#mcPlano')) {
  if (!el) return;
  const pl = eu.plano, p = eu.planos || {};
  if (!pl) { el.classList.add('hide'); return; }
  el.classList.remove('hide');
  const nome = pl === 'anual' ? `Anual, ${reaisPlano(p.anual)} por ano` : pl === 'mensal' ? `Mensal, ${reaisPlano(p.mensal)} por mês` : 'Acesso sem vencimento';
  const ate = eu.acesso_ate ? br(eu.acesso_ate) : '';
  let sit = '';
  if (pl !== 'vitalicio') {
    if (eu.vencido) sit = `<p class="plano-sit aviso-fraco">Seu plano venceu em ${ate}. Renove para voltar a gerar e ajustar escalas.</p>`;
    else if (eu.plano_status === 'cancelada') sit = `<p class="plano-sit">Assinatura cancelada. Você continua com acesso até ${ate}.</p>`;
    else if (eu.plano_status === 'atrasada') sit = `<p class="plano-sit aviso-fraco">Pagamento em atraso. Regularize para não perder o acesso em ${ate}.</p>`;
    else if (eu.recorrente) sit = `<p class="plano-sit">Acesso até ${ate}. A renovação é automática, pelo mesmo preço.</p>`;
    else sit = `<p class="plano-sit">Acesso até ${ate}. Pagamento único, sem renovação automática: para continuar depois disso, renove por aqui.</p>`;
  } else sit = '<p class="plano-sit">Seu acesso não tem data para acabar e inclui as atualizações da lei.</p>';
  const precisa = pl !== 'vitalicio' && (eu.vencido || !eu.recorrente || eu.plano_status === 'atrasada' || eu.plano_status === 'cancelada');
  const renovar = precisa && !eu.checkouts ? htmlPlay() : precisa
    ? `<a class="btn cheio" style="margin-top:10px" href="${esc(eu.checkouts[pl])}" target="_blank" rel="noopener">${eu.plano_status === 'atrasada' ? 'Regularizar pagamento' : 'Renovar meu plano'}</a>` : '';
  const trocar = pl === 'mensal' && eu.checkouts
    ? `<p style="margin-top:10px"><a href="${esc(eu.checkouts.anual)}" target="_blank" rel="noopener">Trocar para o anual e economizar ${reaisPlano(p.economia)}</a></p>` : '';
  const cancelar = pl !== 'vitalicio' && eu.recorrente && eu.plano_status !== 'cancelada'
    ? '<p class="dica">Para cancelar, responda o e-mail da compra ou fale com o suporte. Você usa até o fim do período pago.</p>' : '';
  const emPlano = el.id === 'plPlano';
  el.innerHTML = `<h3>Seu plano</h3><p class="plano-nome"><b>${nome}</b></p>${sit}${emPlano ? '' : `${renovar}${trocar}`}${cancelar}${emPlano ? '' : '<p style="margin-top:10px"><button type="button" class="link" data-ir="plano">Pagamentos e serviços adicionais ›</button></p>'}`;
}
// banner do Meu plano: foto do app, o plano pago, até quando vale e quanto falta
function heroPlano() {
  const pl = eu.plano, p = eu.planos || {};
  const nome = pl === 'anual' ? 'Plano de 1 ano' : pl === 'mensal' ? 'Plano de 1 mês' : pl ? 'Acesso sem vencimento' : 'Sem plano';
  const preco = pl === 'anual' ? reaisPlano(p.anual) : pl === 'mensal' ? reaisPlano(p.mensal) : '';
  const ate = eu.acesso_ate ? new Date(eu.acesso_ate) : null;
  const dias = ate ? Math.max(0, Math.ceil((ate - Date.now()) / 864e5)) : null;
  const total = pl === 'anual' ? 368 : 33, pct = dias == null ? 100 : Math.max(3, Math.min(100, Math.round(dias / total * 100)));
  const tag = eu.vencido ? '<span class="mp-tag venc">Vencido</span>' : eu.plano_status === 'atrasada' ? '<span class="mp-tag venc">Em atraso</span>' : pl ? '<span class="mp-tag ok">Pago</span>' : '';
  const linha = !pl ? 'Escolha um plano para gerar e ajustar a escala.'
    : !ate ? 'Seu acesso não tem data para acabar.'
    : eu.vencido ? `Venceu em ${br(eu.acesso_ate)}. Renove para voltar a gerar e ajustar escalas.`
    : `Vale até ${br(eu.acesso_ate)} · ${dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`}`;
  return `<section class="mp-hero" aria-label="Seu plano">
    <div class="mp-hero-tx"><small>Minha Escala 5x2</small><h1>Meu plano</h1>
      <div class="mp-plano"><b>${nome}</b>${tag}</div>
      ${preco ? `<p class="mp-preco">${preco} · pagamento único, sem cobrança automática</p>` : ''}
      <p class="mp-linha">${linha}</p>
      ${ate && !eu.vencido ? `<div class="mp-barra" role="img" aria-label="${dias} dias restantes"><i style="width:${pct}%"></i></div>` : ''}
      <p class="mp-ult" id="mpUlt"></p></div>
    <img class="mp-hero-img" src="/img/iphone-escala.webp" alt="O app Sua Escala 5x2 no celular" width="220" height="440" loading="lazy">
  </section>`;
}
// Menu › Meu Escala 5x2 › Meu plano: plano, renovar ou levar o ano, serviços adicionais e histórico de pagamentos
async function telaPlano() {
  const v = $('#v-plano'), dono = conta.papel === 'dono' && !ehModoContador();
  v.innerHTML = `${dono ? heroPlano() : `<h1>Meu plano</h1><p class="sub">Seu plano, o que você comprou e os pagamentos.</p>`}
    ${dono ? '<div class="pl-grade"><article class="cartao pl-card" id="plRenovar"></article><article class="cartao pl-card" id="plExtras"><h3>Serviços adicionais</h3><p class="dica">Carregando…</p></article></div><article class="cartao pl-card" id="plPagos"><h3>Histórico de pagamentos</h3><p class="dica">Carregando…</p></article>'
      : `<article class="cartao pl-card"><h3>O plano é do dono da empresa</h3><p>Quem paga e renova é ${esc(conta.empresa || 'o dono da empresa')}. ${conta.vencido ? `O plano venceu em ${br(conta.acesso_ate)}: peça para renovar.` : conta.acesso_ate ? `O acesso vai até ${br(conta.acesso_ate)}.` : ''}</p></article>`}
    ${typeof ganhaIndicando === 'function' && ganhaIndicando() ? `<article class="cartao pl-card pl-ind"><div><h3>Indique e ganhe 10% de desconto</h3><p>Cada empresa que comprar pelo seu link dá 10% de desconto no seu próximo pagamento.</p></div><button type="button" class="btn sec" data-ir="indique">Pegar meu link</button></article>` : ''}`;
  if (!dono) return;
  const pl = eu.plano, p = eu.planos || {}, c = eu.checkouts;
  $('#plRenovar').innerHTML = !c && playOk && pl !== 'vitalicio' ? `<h3>${pl === 'anual' ? 'Renovar' : 'Leve o ano inteiro'}</h3>${htmlPlay()}<p class="dica">O tempo novo soma ao que você ainda tem${eu.acesso_ate && !eu.vencido ? ` (hoje vai até ${br(eu.acesso_ate)})` : ''}.</p>`
    : pl === 'vitalicio' ? `<h3>Renovar</h3><p>Seu acesso não vence. Não precisa renovar.</p>`
    : !c && window.APP_IOS ? `<h3>Renovar</h3><p>A renovação ainda não está disponível neste aplicativo.</p>`
    : !c ? `<h3>Renovar</h3><p>Para renovar ou levar o ano inteiro, abra <b>suaescala5x2.com/app</b> no navegador.</p>`
    : `<h3>${pl === 'anual' ? 'Renovar' : 'Leve o ano inteiro'}</h3>
      ${pl === 'anual' ? '' : `<p>No anual sai ${reaisPlano(p.por_mes_anual)} por mês e você economiza ${reaisPlano(p.economia)} no ano.</p>`}
      <div class="pl-opcoes"><a class="pl-op destaque" href="${esc(c.anual)}" target="_blank" rel="noopener"><small>1 ano</small><b>${reaisPlano(p.anual)}</b><span>${p.por_mes_anual ? `sai ${reaisPlano(p.por_mes_anual)} por mês` : '12 meses de acesso'}</span></a>
      <a class="pl-op" href="${esc(c.mensal)}" target="_blank" rel="noopener"><small>1 mês</small><b>${reaisPlano(p.mensal)}</b><span>30 dias de acesso</span></a></div>
      <p class="dica">Pagamento único, sem cobrança automática. O tempo novo soma ao que você ainda tem${eu.acesso_ate && !eu.vencido ? ` (hoje vai até ${br(eu.acesso_ate)})` : ''}.</p>`;
  const [extras, pagos, ind] = await Promise.all([api('/api/extras').catch(() => []), api('/api/plano/pagamentos').catch(() => null), c && pl !== 'vitalicio' ? api('/api/indicacao').catch(() => null) : null]);
  if (!$('#plExtras')) return; // saiu da tela enquanto carregava
  // desconto da indicação liberado: mostra o cupom em cima das opções de renovar
  if (ind?.cupom) $('#plRenovar .pl-opcoes')?.insertAdjacentHTML('beforebegin', `<div class="pl-cupom"><small>Desconto da indicação liberado</small><b>${esc(ind.cupom)}</b><span>Digite este cupom no pagamento: ${+ind.percentual || 10}% de desconto.</span><button type="button" class="btn-mini" id="plCupom">Copiar cupom</button></div>`);
  if ($('#plCupom')) $('#plCupom').onclick = () => copiar(ind.cupom, 'Cupom copiado.');
  const ex = (Array.isArray(extras) ? extras : []).filter(x => x.comprado || (x.checkout && c));
  $('#plExtras').innerHTML = `<h3>Serviços adicionais</h3>${ex.length ? `<ul class="pl-extras">${ex.map(x => `<li><span><b>${esc(x.nome)}</b><small>${esc(x.resumo || '')}</small></span>
      ${x.comprado ? '<span class="pl-tag ok">Comprado</span><button type="button" class="btn sec pq" data-ir="materiais">Abrir</button>'
        : `<span class="pl-preco">${reaisPlano(x.preco)}</span><a class="btn sec pq" href="${esc(comEmail(x.checkout))}" target="_blank" rel="noopener">Comprar</a>`}</li>`).join('')}</ul>`
    : '<p class="dica">Nenhum serviço adicional por aqui.</p>'}`;
  const ult = Array.isArray(pagos) && pagos.find(x => x.situacao === 'Pago');
  if (ult && $('#mpUlt')) $('#mpUlt').textContent = `Último pagamento: ${ult.valor ? reaisPlano(ult.valor) : ''} em ${br(String(new Date(ult.data).toISOString()).slice(0, 10))}`;
  const forma = x => x.forma ? esc(x.forma) : '—';
  $('#plPagos').innerHTML = `<h3>Histórico de pagamentos</h3>${!Array.isArray(pagos) ? '<p class="erro-tx">Não foi possível carregar os pagamentos. Abra a tela de novo.</p>'
    : !pagos.length ? '<p class="dica">Os pagamentos aparecem aqui assim que a compra é aprovada.</p>'
    : `<div class="pl-tab-wrap"><table class="pl-tab"><thead><tr><th scope="col">Data</th><th scope="col">Descrição</th><th scope="col">Forma</th><th scope="col" class="num">Valor</th><th scope="col">Situação</th></tr></thead>
      <tbody>${pagos.map(x => `<tr><td>${br(String(new Date(x.data).toISOString()).slice(0, 10))}</td><td>${esc(x.descricao)}${x.pedido ? `<small>Pedido ${esc(x.pedido)}</small>` : ''}</td><td>${forma(x)}</td>
        <td class="num">${x.valor ? reaisPlano(x.valor) : '—'}</td><td><span class="pl-tag ${x.situacao === 'Pago' ? 'ok' : 'nao'}">${esc(x.situacao)}</span></td></tr>`).join('')}</tbody></table></div>
      <p class="dica">${window.APP_IOS ? 'O recibo da compra feita aqui vem da Apple, por e-mail.' : 'O comprovante e a nota chegam no e-mail da compra.'} Para reembolso, veja os <a href="/termos#reembolso" target="_blank" rel="noopener">Termos</a>.</p>`}`;
}

// ================= escala (tela principal) =================
// horas de cada um: as do setor da pessoa (Configurações → Setores), senão as da unidade
const horasDosSetores = fs => { const st = id => setoresU.find(s => s.id === id); return {horasPessoa: (fs || []).map(f => +st(f.setor_id)?.horas_dia || null), setorPessoa: (fs || []).map(f => st(f.setor_id)?.nome || null)}; };
// horas por dia digitadas como no relógio: "08:24", "8h24", "8,24" (= 8h24) ou "8,4" (= 8,4 horas = 8h24)
const leHorasDia = v => Escala.horasRelogio(String(v ?? ''));
const hhmmDia = h => { const mm = Math.round((+h || 0) * 60); return `${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`; };
// exigência de função que ficou sem dono (função renomeada ou removida antes da correção) não vira aviso
const criticasVivas = (eq, fs) => [...Escala.turnosComoCriticas(eq.turnos || [], eq.abertos), ...(eq.criticas || [])].filter(c => {
  // com setor escolhido na Escala, a conferência é só de quem está na visão: turno/função de outro
  // setor (ex.: DIA/NOITE dos veterinários na escala do operacional) não vira ponto de atenção aqui
  if (typeof setorSel !== 'undefined' && setorSel.length && fs) return fs.some(f => Escala.daFuncao(f, c));
  return c.turno || (!Escala.ehFuncaoGenerica(c) && (!c.cargo || (eq.funcoes || []).some(f => f.nome === c.cargo) || (fs || eq.funcionarios || []).some(f => (f.cargo || '').trim() === c.cargo.trim())));
});
const opcoesAnalise = (eq, fs) => ({modelo: eq.modelo || '5x2', horasDia: +eq.horas_dia || 8, ctx: ctxU(), criticas: criticasVivas(eq, fs), domingoSemanas: Escala.domingoSemanasDe(eq.setor), abre: eq.abre, fecha: eq.fecha, ...(fs && horasDosSetores(fs))});
// sexo vem do cadastro atual (escalas antigas não guardavam) e os domingos seguidos de antes da semana entram na conta
const comSexo = fs => fs.map(f => ({...f, sexo: f.sexo || funcs.find(x => x.id === f.id)?.sexo || null}));
function domingosAntes(e, s) {
  return e.funcionarios.map((_, i) => { let c = 0; for (let k = s - 1; k >= 0 && e.abertos[6] && e.dados[k]?.[i]?.[6] === 'T'; k--) c++; return c; });
}
const fatiaSemana = () => { const e = semana.escala; return {...e, funcionarios: comSexo(e.funcionarios), inicio: semData, semanas: 1, dados: [semanaDados()]}; };
const analiseSemana = () => { const f = fatiaSemana(); return Escala.analisar(f, {...opcoesAnalise(atual, f.funcionarios), domingosAntes: domingosAntes(semana.escala, semana.semana)}); };
// avaliador: quando a escala não fecha, a conta em palavras simples e onde corrigir
function htmlAvaliador() {
  if (!podeEditar()) return '';
  const fsem = fatiaSemana(), itens = Escala.avaliar(fsem, opcoesAnalise(atual, fsem.funcionarios));
  if (!itens.length) return '';
  return `<div class="cartao avaliador" role="region" aria-label="Por que a escala não fecha"><h3>Por que a escala não fecha</h3>
    <ul>${itens.map(i => `<li><b>${esc(i.titulo)}</b><span>${esc(i.texto)}</span></li>`).join('')}</ul>
    <div class="av-acoes">${itens.filter(i => i.data).map(i => `<button class="btn" data-dia-un="${i.data}" data-aberto="1">Fechar a unidade em ${dm(i.data)}</button>`).join('')}<button class="btn${itens.some(i => i.data) ? ' sec' : ''}" data-ir="funcionamento" data-foco="cfDias">Ajustar mínimo por dia</button><button class="btn sec" data-ir="colaboradores" data-foco="addNome">Adicionar colaborador</button></div></div>`;
}
// no Mês, anda um mês de calendário: vai para a semana do dia 1 do mês anterior/seguinte
const outroMes = d => { const {ano, mes} = mesDoPeriodo(); return segundaDe(new Date(Date.UTC(ano, mes - 1 + d, 1)).toISOString().slice(0, 10)); };
$('#semAnt').onclick = () => { recem = false; semData = modoEsc === 'mes' ? outroMes(-1) : soma(semData, -7); diaSel = null; telaEscala(); };
$('#semProx').onclick = () => { recem = false; semData = modoEsc === 'mes' ? outroMes(1) : soma(semData, 7); diaSel = null; telaEscala(); };
function tituloSemana(seg, dias = 6) {
  const fim = soma(seg, dias), a = new Date(seg + 'T12:00:00'), b = new Date(fim + 'T12:00:00');
  return a.getMonth() === b.getMonth() ? `${a.getDate()} a ${b.getDate()} de ${MES[b.getMonth()]}` : `${a.getDate()} de ${MES[a.getMonth()].slice(0, 3)} a ${b.getDate()} de ${MES[b.getMonth()].slice(0, 3)}`;
}
// M6: mostra os ajustes (folga fixa não atendida, lei do domingo) — os 3 primeiros à vista
// e o resto dentro de "e mais N ajustes", para nenhum aviso sumir.
function htmlAjustes(aj, max = 3) {
  const vis = aj.slice(0, max), resto = aj.slice(max);
  return `<div class="aviso amarelo">${vis.map(a => esc(a.texto)).join('<br>')}${resto.length ? `<details><summary>e mais ${resto.length} ${resto.length === 1 ? 'ajuste' : 'ajustes'}</summary>${resto.map(a => esc(a.texto)).join('<br>')}</details>` : ''}</div>`;
}
async function telaEscala() {
  if (!atual) {
    $('#escAviso').innerHTML = ''; $('.sem-nav').classList.add('hide');
    $('#escCorpo').innerHTML = `<div class="vazio"><img src="/img/mascote.svg" alt=""><h2>Nenhuma unidade ainda</h2><p>${conta.papel === 'dono' ? '' : 'O dono da empresa ainda não montou a escala.'}</p>${conta.papel === 'dono' ? '<button class="btn" data-ir="comecar">Começar</button>' : ''}</div>`;
    return;
  }
  $('.sem-nav').classList.remove('hide');
  const hoje = hojeIso(), segHoje = segundaDe(hoje);
  if (!semData) semData = semanaInicial();
  $('#semTit').textContent = tituloSemana(semData, modoEsc === 'mes' ? 27 : 6);
  $('#escModos').innerHTML = `<div class="esc-per" role="group" aria-label="Período">${[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(([k, t]) => `<button type="button" data-ir="escala${k === 'dia' ? '' : '/' + k}" class="${modoEsc === k ? 'on' : ''}" ${modoEsc === k ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</div>
    <label class="esc-ver"><span>Visualizar por</span><span class="esc-ver-sel"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO_VER[vistaEsc]}</svg><select id="escVista">${[['quadro', 'Quadro'], ['pessoa', 'Colaborador'], ['agenda', 'Agenda']].map(([k, t]) => `<option value="${k}" ${vistaEsc === k ? 'selected' : ''}>${t}</option>`).join('')}</select></span></label>${modoEsc === 'mes' ? `<button type="button" id="mesCurto" class="esc-curto" role="switch" aria-checked="${mesSigla}" title="Mostrar só a letra (T, F) para caber o mês numa tela" hidden><span class="sw" aria-hidden="true"></span>Resumido</button>` : ''}`;
  $('#escVista').onchange = ev => { vistaEsc = ev.target.value; gravar('esc:vista', vistaEsc); $('#escModos .esc-ver-sel svg').innerHTML = ICO_VER[vistaEsc]; if (modoEsc === 'mes') desenhaMes(); else if (semana?.escala) desenhaSemana(); };
  $('#semSub').textContent = modoEsc === 'mes' ? '4 semanas' : semData === segHoje ? 'Esta semana' : semData === soma(segHoje, 7) ? 'Semana que vem' : semData === soma(segHoje, -7) ? 'Semana passada' : '';
  $('#escCorpo').innerHTML = esqueletoSemana();
  const pedido = semData;
  const r = await api(`/api/equipes/${atual.id}/semana?data=${semData}`);
  if (pedido !== semData) return; // trocou de semana enquanto carregava
  semana = r;
  window.AppIOS?.guardaSemana(r);
  let aviso = '';
  if (window.escalaRecemGerada && r.escala) aviso = `<div class="res-ok claro" role="status"><svg viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="23"/><path d="M14 24l6 6 12-13"/></svg><div><b>Escala gerada, dentro da lei.</b><span>Toque em um nome para trocar a folga. Quando estiver certa, publique para a equipe.</span></div></div>`;
  window.escalaRecemGerada = false;
  if (r.refazerPassada && podeEditar()) aviso += `<div class="aviso azul aviso-acao"><span>${r.novos ? `${plural(r.novos, 'pessoa nova não está', 'pessoas novas não estão')} nesta semana. Quer incluir?` : 'A equipe mudou depois que esta semana foi gerada.'}</span><button type="button" class="btn-mini" id="refazPassada">${r.novos ? 'Incluir nesta semana' : 'Refazer semana'}</button></div>`;
  else if (r.novos) aviso += `<div class="aviso azul">${plural(r.novos, 'pessoa nova entra', 'pessoas novas entram')} na escala a partir de ${br(soma(semData, 7))}. Esta semana fica como estava.</div>`;
  if (r.refazerAtual && podeEditar()) aviso += `<div class="aviso azul aviso-acao"><span>A equipe mudou depois que esta semana foi gerada.</span><button type="button" class="btn-mini" id="refazAtual">Refazer semana</button></div>`;
  // M1: semana futura desatualizada que não foi refeita sozinha também oferece o botão
  if (r.refazerFuturo && podeEditar()) aviso += `<div class="aviso azul aviso-acao"><span>A equipe mudou depois que esta semana foi gerada.</span><button type="button" class="btn-mini" id="refazAtual">Refazer semana</button></div>`;
  if (r.avisoRefazer) aviso += `<div class="aviso amarelo">Não consegui refazer esta semana sozinho: ${esc(r.avisoRefazer)}</div>`;
  if (r.escala?.ajustes?.length) {
    const aj = r.escala.ajustes.filter(a => a.semana === semana.semana);
    if (aj.length) aviso += htmlAjustes(aj);
  }
  $('#escAviso').innerHTML = aviso + '<div id="escColab"></div>';
  if (typeof pintaColab === 'function') pintaColab().catch(() => {});
  if ($('#refazAtual')) $('#refazAtual').onclick = async ev => {
    ev.target.disabled = true;
    try { const x = await api(`/api/equipes/${atual.id}/refazer`, {method: 'POST', body: {de: semData, atual: true}}); toast(x.refeito ? 'Semana refeita.' + (x.overrides ? ` ${plural(x.overrides, 'ajuste manual foi mantido', 'ajustes manuais foram mantidos')}.` : '') : x.aviso || 'Não foi possível refazer.'); semana = null; telaEscala(); }
    catch (err) { toast(err.message); ev.target.disabled = false; }
  };
  if ($('#refazPassada')) $('#refazPassada').onclick = async ev => {
    ev.target.disabled = true;
    try { const x = await api(`/api/equipes/${atual.id}/refazer`, {method: 'POST', body: {de: semData, passada: true}}); toast(x.refeito ? 'Semana refeita com a equipe de hoje.' + (x.overrides ? ` ${plural(x.overrides, 'ajuste manual foi mantido', 'ajustes manuais foram mantidos')}.` : '') : x.aviso || 'Não foi possível refazer.'); semana = null; telaEscala(); }
    catch (err) { toast(err.message); ev.target.disabled = false; }
  };
  // no Mês, semana sem escala (já passou, antes da lei) não esconde o mês: o quadro mostra os dias que têm escala
  if (!r.escala && modoEsc === 'mes' && !['sem_pessoas', 'nao_pago'].includes(r.motivo)) return desenhaMes();
  if (!r.escala) {
    const m = {
      sem_pessoas: `<div class="vazio"><img src="/img/mascote.svg" alt=""><h2>Cadastre os colaboradores</h2><p>Com os colaboradores cadastrados, a escala é gerada na hora.</p>${podeEditar() ? '<button class="btn" data-ir="colaboradores">Cadastrar colaboradores</button>' : ''}</div>`,
      nao_pago: conta.vencido
        ? `<div class="vazio"><img src="/img/mascote.svg" alt=""><h2>Seu plano venceu em ${br(conta.acesso_ate)}</h2><p>Renove e a escala volta na hora. Sua equipe e o que você já montou continuam salvos.</p>${botoesPlano(true) || '<p class="dica">O dono da empresa precisa renovar o plano.</p>'}</div>`
        : `<div class="vazio"><img src="/img/mascote.svg" alt=""><h2>Falta liberar o acesso</h2><p>Sua equipe está salva. Libere e a escala aparece na hora.</p>${botoesPlano() || '<p class="dica">O dono da empresa precisa liberar o acesso.</p>'}</div>`,
      passado: '<div class="vazio"><h2>Sem escala nesta semana</h2><p>Essa semana já passou e não tinha escala no sistema.</p></div>',
      antes_lei: `<div class="vazio"><h2>A escala 5x2 começa em ${br(Escala.INICIO_5X2)}</h2><p>É quando a nova lei passa a valer. Antes disso, a escala não aparece.</p><button class="btn" id="irLei">Ver a escala a partir de ${br(Escala.INICIO_5X2).slice(0, 5)}</button></div>`,
      sem_escala: `<div class="vazio"><h2>Sem escala nesta semana</h2><p>${podeEditar() ? 'Não foi possível gerar esta semana. Se a competência já foi fechada, reabra em Fechamento.' : 'A empresa ainda não montou a escala desta semana.'}</p></div>`,
    };
    $('#escCorpo').innerHTML = m[r.motivo] || m.sem_escala;
    const irLei = $('#irLei'); if (irLei) irLei.onclick = () => { semData = segundaDe(Escala.INICIO_5X2); diaSel = null; telaEscala(); };
    return;
  }
  const e = r.escala, s = r.semana;
  if (modoEsc === 'mes') return desenhaMes();
  if (diaSel === null) { const i = semData === segHoje ? (new Date(hoje + 'T12:00:00').getDay() + 6) % 7 : e.abertos.findIndex(Boolean); diaSel = Math.max(0, i); }
  desenhaSemana();
}
// grade de uma semana (colaborador x dia); toque numa célula muda o dia daquela pessoa
// no celular a célula mostra o código curto (T, F, AT...) e a legenda aparece embaixo
const LEG_SEM = '<p class="legenda leg-sem"><span><i class="c-T"></i>Dia de trabalho (horas e horário de cada um)</span><span><i class="c-F"></i>F folga</span><span><i class="c-F"></i>FER feriado</span><span><i class="c-V"></i>FE férias</span><span><i class="c-M"></i>AT atestado</span><span><i class="c-X"></i>FA falta</span><span><i class="c-L"></i>AF afastamento</span><span><i class="c-E"></i>FX folga extra'+ii('fx')+'</span><span><i class="c-B"></i>FB folga banco'+ii('fb')+'</span></p>';
// horas trabalhadas: horas de um dia de trabalho da pessoa (entrada e saída do cadastro menos o intervalo;
// plantão pelas horas do plantão; senão as horas do setor ou da unidade) e o total de dias T vezes isso
// dia com horário diferente no cadastro (ex.: sábado sai mais cedo): {entrada, saida} daquele dia
function horaDoDia(f, d, data) {
  const c = (typeof funcs !== 'undefined' && funcs.find(x => x.id === f?.id)) || f || {};
  // horário só daquela data (mudado na escala) vale antes do horário do dia da semana
  const xd = data && (c.horarios_data?.[data] || (f?.horarios_datas?.[data] && (([entrada, saida]) => ({entrada, saida}))(f.horarios_datas[data].split('–'))));
  if (xd?.entrada && xd?.saida) return xd;
  const x = d == null ? null : c.horarios_dia?.[d];
  if (x?.entrada && x?.saida) return x;
  const t = d == null ? null : f?.horarios?.[d];
  if (t && t.includes('–')) { const [entrada, saida] = t.split('–'); return {entrada, saida}; }
  return null;
}
function horasDiaPessoa(f, d, data) {
  const c0 = (typeof funcs !== 'undefined' && funcs.find(x => x.id === f?.id)) || f || {};
  const hd = horaDoDia(f, d, data), c = {...c0, ...(hd || {})};
  if (c.entrada && c.saida) {
    const m = s => { const [h, mi] = String(s).split(':').map(Number); return h * 60 + (mi || 0); };
    let t = m(c.saida) - m(c.entrada); if (t <= 0) t += 1440;
    const intv = c.intervalo_min == null ? (t > 360 ? 60 : 0) : +c.intervalo_min;
    // dia curto com horário próprio: até 4h sem intervalo, até 6h 15 min (CLT, art. 71)
    t -= hd && t <= 360 ? Math.min(intv, t > 240 ? 15 : 0) : intv;
    if (t > 0) return t / 60;
  }
  const ciclo = Escala.CICLOS[c.regime];
  if (ciclo?.horasDia) return ciclo.horasDia;
  const st = typeof setoresU !== 'undefined' ? setoresU.find(s => s.id === c.setor_id) : null;
  return +st?.horas_dia || +atual?.horas_dia || 8;
}
// entrada e saída do dia: do cadastro da pessoa; sem cadastro, da abertura da unidade + horas do dia + intervalo
function horarioPessoa(f, d, data) {
  const hd = horaDoDia(f, d, data);
  if (hd) return [String(hd.entrada).slice(0, 5), String(hd.saida).slice(0, 5)];
  const c = (typeof funcs !== 'undefined' && funcs.find(x => x.id === f?.id)) || f || {};
  if (c.entrada && c.saida) return [String(c.entrada).slice(0, 5), String(c.saida).slice(0, 5)];
  const base = f?.hora_base || f?.horario;
  if (base && /^\d\d:\d\d–\d\d:\d\d$/.test(base)) return base.split('–');
  if ((Escala.CICLOS[c.regime]?.horasDia || 0) >= 24) return null;
  const ini = minDe(String(atual?.abre || '08:00').slice(0, 5)), h = horasDiaPessoa(f, d, data);
  if (!Number.isFinite(ini) || !h) return null;
  return [horaDe(ini), horaDe(ini + Math.round(h * 60) + (h > 6 ? 60 : h > 4 ? 15 : 0))];
}
const diaSemDe = data => (new Date(data + 'T12:00:00').getDay() + 6) % 7;
// horário de um dia só quando a pessoa tem horário no cadastro (sem cadastro não inventa na lista do dia)
const horarioDe1 = (f, d, data) => horaDoDia(f, d, data) || (funcs.find(x => x.id === f?.id) || f)?.entrada ? horarioPessoa(f, d, data) : null;
// datas: lista com a data de cada coluna, ou a data da segunda-feira (semana)
const horasTrab = (f, linha, datas) => (linha || []).reduce((t, c, i) => { if (c !== 'T') return t;
  const dt = Array.isArray(datas) ? datas[i] : datas ? soma(datas, i) : null;
  return t + horasDiaPessoa(f, dt ? diaSemDe(dt) : i % 7, dt); }, 0);
// horas por semana da pessoa: soma os dias em que ela pode trabalhar (unidade aberta, fora da folga fixa),
// cada um com o horário dele (sábado mais curto etc.); com mais dias que o necessário, conta os mais longos
function horasSemanaPessoa(f) {
  const n = f.dias_semana || 5, fixa = f.folga_fixa || [];
  const dias = DIAS.map((_, d) => d).filter(d => atual?.abertos?.[d] !== false && !fixa.includes(d));
  const hs = (dias.length ? dias : DIAS.map((_, d) => d)).map(d => horasDiaPessoa(f, d)).sort((a, b) => b - a);
  return hs.slice(0, n).reduce((a, b) => a + b, 0) + Math.max(0, n - hs.length) * horasDiaPessoa(f);
}
const fmtH = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`; };
function gradeSemana(w0, comToque = true) {
  // feriado ou dia em que a unidade fechou só naquela data também conta como fechado
  const w = {...w0, abertos: DIAS.map((_, i) => !!w0.abertos[i] && !Escala.feriadoFechado(soma(w0.inicio, i), ctxU()))};
  return `<div class="cartao tab-sem"><div class="rolagem" tabindex="0" role="region" aria-label="Semana de ${dm(w.inicio)}"><table class="tabela-escala">
    <thead><tr><th></th>${DIAS.map((d, i) => { const data = soma(w.inicio, i), f = Escala.feriado(data, ctxU()); const ed = comToque && podeEditar(); return `<th class="${f ? 'fer' : ''}${ed ? ' cab-dia' : ''}"${f ? ` title="Feriado: ${esc(f)}"` : ''}${ed ? ` data-dia-un="${data}" data-aberto="${w.abertos[i] ? 1 : 0}" role="button" tabindex="0"` : ''}>${d}<small>${dm(data)}${f ? `<span class="fer-nome"> · ${esc(f)}</span>` : data < Escala.INICIO_5X2 ? ' · 6x1' : ''}</small>${ed ? cadeadoDia(w.abertos[i], f) : ''}</th>`; }).join('')}<th class="tot-horas">Horas</th></tr></thead>
    <tbody>${w.linhas.map((l, f) => !naVisao(w.funcionarios[f]) ? '' : `<tr${w.funcionarios[f].oculto ? ' class="oculto-lin"' : ''}><td><span class="nm-olho">${esc(w.funcionarios[f].nome)}${escudo(w.funcionarios[f])}${olho(w.funcionarios[f])}</span></td>${l.map((c, d) => { const pl = c === 'F' && w.funcionarios[f].soFds, fe = c === 'F' && !pl && w.abertos[d] && Escala.feriado(soma(w.inicio, d), ctxU()); return `<td class="${!w.abertos[d] || c === 'P' || pl ? 'fc' : COD[c] ? 'A' : c}" ${pl ? 'title="Não trabalha neste dia (plantonista)" ' : ''}${comToque && podeEditar() && c !== 'P' ? `data-cel="${f}:${d}" role="button" tabindex="0"` : ''}><span class="cel-l">${pl ? '–' : fe ? 'Feriado' : esc(rotuloCel(c, w.abertos[d]))}</span><span class="cel-c" aria-hidden="true">${pl ? '–' : fe ? 'FER' : w.abertos[d] && c !== 'P' ? (c === 'T' ? fmtH(horasDiaPessoa(w.funcionarios[f], d, soma(w.inicio, d))) + ((hp => hp ? `<small class="cel-hr">${hp[0]}–${hp[1]}</small>` : '')(horarioPessoa(w.funcionarios[f], d, soma(w.inicio, d)))) : CURTO[c] || '') : '–'}</span></td>`; }).join('')}<td class="tot-horas" title="Horas trabalhadas na semana"><b>${fmtH(horasTrab(w.funcionarios[f], l, w.inicio))}</b></td></tr>`).join('')}
    <tr class="tot"><td>Trabalhando (mínimo) ${ii('minimo')}</td>${DIAS.map((_, d) => { if (!w.abertos[d]) return '<td>–</td>'; const p = w.linhas.filter((x, f) => naVisao(w.funcionarios[f]) && x[d] === 'T').length; return `<td class="${p >= w.minimo[d] ? 'ok' : 'baixo'}"><b>${p}</b> <small class="cel-l">(mín. ${w.minimo[d]})</small><small class="cel-c" aria-hidden="true">mín ${w.minimo[d]}</small></td>`; }).join('')}<td></td></tr>
    </tbody></table></div></div>`;
}
// Mês: o mês com mais dias no período de 4 semanas a partir da semana aberta.
// (Ex.: a semana de 30/11 cobre dezembro quase todo, então o quadro é dezembro.)
function mesDoPeriodo() {
  // o mês do domingo da semana aberta: a semana do dia 1 sempre cai no mês certo, para frente e para trás
  const [ano, mes] = soma(semData, 6).slice(0, 7).split('-').map(Number);
  return {ano, mes};
}
// Semanas que cobrem o mês inteiro (até 6): da segunda da semana do dia 1 até o fim do mês.
// Igual a carregaPeriodo, mas sem parar na primeira semana sem escala: uma semana
// antiga sem escala não apaga o resto do mês.
async function carregaMes(ano, mes, eqId = atual.id) {
  const daAberta = eqId === atual.id;
  const sems = [];
  const primeiro = `${ano}-${String(mes).padStart(2, '0')}-01`;
  const ultimo = `${ano}-${String(mes).padStart(2, '0')}-${new Date(ano, mes, 0).getDate()}`;
  let d = segundaDe(primeiro);
  for (let k = 0; k < 6 && d <= ultimo; k++, d = soma(d, 7)) {
    const r = daAberta && semana?.inicio === d ? semana : await api(`/api/equipes/${eqId}/semana?data=${d}`);
    if (!r.escala) continue;
    const e = r.escala;
    const idx = e.funcionarios.map((_, i) => i).filter(i => !daAberta || typeof naVisao !== 'function' || naVisao(e.funcionarios[i]));
    sems.push({inicio: d, funcionarios: idx.map(i => e.funcionarios[i]), abertos: e.abertos, minimo: daAberta && typeof minVisto === 'function' ? minVisto(e.minimo) : e.minimo, linhas: idx.map(i => e.dados[r.semana][i]), ajustes: e.ajustes || []});
  }
  return sems;
}
// Conferência do mês, no mesmo cartão do resumo da lei.
function htmlConferencia(conf) {
  if (conf.ok) return `<div class="cartao prejuizo"><div class="diag-topo ok"><img src="/img/mascote.svg?v=20261115b" alt=""><div><b>Tudo certo: folgas, domingos e cobertura</b>Todo mundo com as folgas da semana, o rodízio de domingo em dia e nenhum dia abaixo do mínimo.</div></div></div>`;
  return `<div class="cartao prejuizo"><div class="diag-topo ruim"><img src="/img/mascote.svg?v=20261115b" alt=""><div><b>Conferência: ${plural(conf.problemas.length, 'ponto precisa', 'pontos precisam')} de atenção</b>Confira os dias abaixo antes de publicar.</div></div>
    <ul class="diag">${conf.problemas.slice(0, 5).map(p => `<li><span class="ic ruim">!</span><div><span>${esc(p)}</span></div></li>`).join('')}</ul>${conf.problemas.length > 5 ? `<p class="dica" style="margin-top:8px">e mais ${conf.problemas.length - 5} ${conf.problemas.length - 5 === 1 ? 'ponto' : 'pontos'} no resumo abaixo.</p>` : ''}</div>`;
}
// Mês: uma unidade ou todas (quem tem várias unidades/lojas vê o mês de todas na mesma tela e no mesmo PDF).
function htmlQuadroMes(q, soCobertura) {
  const diaSem = data => DIA_LONGO[(new Date(data + 'T12:00:00').getDay() + 6) % 7].slice(0, 3).toLowerCase();
  const conf = soCobertura ? conferenciaMes(q, null, true) : null;
  return `<div class="rolagem" tabindex="0" role="region" aria-label="Quadro de folgas"><table class="tabela-escala tab-mes">
    <thead><tr><th>Funcionário</th>${q.dias.map(d => `<th class="${d.feriado ? 'fer' : ''}${d.semana ? ' com' : ''}${d.data === hojeIso() ? ' hoje' : ''}"${d.feriado ? ` title="Feriado: ${esc(d.feriado)}"` : ''}>${d.feriado ? `<i class="fer-ico" aria-hidden="true">${icoFer(d.feriado)}</i>` : ''}${d.data.slice(8)}<small>${diaSem(d.data)}</small></th>`).join('')}<th class="tot-folgas">Folgas</th><th class="tot-horas">Horas</th></tr></thead>
    <tbody>${q.funcs.map((f, fi) => `<tr${f.oculto ? ' class="oculto-lin"' : ''}><td><span class="nm-av">${avc(f.nome)}<span class="nm-hr">${esc(f.nome)}${f.horario ? `<small>${esc(f.horario)}</small>` : ''}</span>${olho(f)}</span></td>${q.linhas[fi].map((_, i) => {
      const c = celMes(q, fi, i), fc = q.dias[i]?.feriado ? ' fer-col' : '';
      if (c === null) return `<td class="sem${fc}">–</td>`;
      if (c === 'X') return `<td class="fc${fc}"${f.soFds && q.linhas[fi][i] === 'F' ? ' title="Não trabalha neste dia (plantonista)"' : ''}>–</td>`;
      if (c === 'H') return `<td class="F fer-f${fc}" title="Feriado: ${esc(q.dias[i].feriado)}"><span class="cel-l">Feriado</span><span class="cel-c" aria-hidden="true">${siglaMes() ? 'FER' : 'Feriado'}</span></td>`;
      return `<td class="${COD[c] ? 'A' : c}${fc}" title="${esc(rotuloCel(c, true))}"><span class="cel-l">${esc(rotuloCel(c, true))}</span><span class="cel-c" aria-hidden="true">${(siglaMes() ? SIGLA_MES : PALAVRA_MES)[c] || ''}</span></td>`;
    }).join('')}<td class="tot-folgas"><b>${q.folgas[fi] ?? '–'}</b></td><td class="tot-horas" title="Horas trabalhadas no mês"><b>${fmtH(horasTrab(f, q.linhas[fi], q.dias.map(x => x.data)))}</b></td></tr>`).join('')}</tbody>
    <tfoot><tr class="tot trab-dia"><td>Trabalhando</td>${q.dias.map((d, i) => !d.semana || !d.aberto ? `<td${d.feriado ? ' class="fer-col"' : ''}>–</td>` : d.ferFechado ? '<td class="fer-col" title="Feriado: unidade fechada">–</td>'
      : `<td class="${q.trabalhando[i] < d.minimo ? 'baixo' : d.feriado ? 'fer-col' : ''}"${q.trabalhando[i] < d.minimo ? ` title="Mínimo ${d.minimo}"` : ''}>${q.trabalhando[i]}</td>`).join('')}<td></td><td></td></tr></tfoot></table></div>
    ${conf ? `<p class="conf-mes ${conf.ok ? 'ok' : 'ruim'}">${conf.ok ? '✓ Tudo certo na cobertura' : esc(conf.problemas.slice(0, 3).join(' · ')) + (conf.problemas.length > 3 ? ` e mais ${conf.problemas.length - 3}` : '')}</p>` : ''}`;
}
async function desenhaMes() {
  $('#escCorpo').innerHTML = esqueletoSemana();
  const {ano, mes} = mesDoPeriodo();
  const lista = await api('/api/equipes').catch(() => []);
  const varias = lista.length > 1, todas = varias && mesTodas;
  const sems = await carregaMes(ano, mes);
  const q = sems.length ? quadroMes(sems, ano, mes) : null;
  semsMes = sems; quadroMesAtual = q; mesTodasDados = null; // o PDF do mês usa as mesmas semanas da tela
  const nomeMes = MES[mes - 1][0].toUpperCase() + MES[mes - 1].slice(1);
  $('#semTit').textContent = `${nomeMes} de ${ano}`;
  $('#semSub').textContent = todas ? 'Quadro de todas as unidades' : 'Quadro de folgas do mês';
  // cores sólidas do quadro (as da empresa, se escolheu; senão azul e verde)
  const cT = corMarca() || '#1351b4', cF = corFolgaMarca() || '#168821', tx = c => luz(c) > 0.35 ? escuroDe(c) : '#ffffff';
  const cores = `--mes-t:${cT};--mes-t-tx:${tx(cT)};--mes-f:${cF};--mes-f-tx:${tx(cF)}`;
  const LEG_MES = siglaMes() ? LEG_SEM.replace('<i class="c-T"></i>', `<i style="background:${cT}"></i>`).replaceAll('<i class="c-F"></i>', `<i style="background:${cF}"></i>`)
    : LEG_SEM.replace('<i class="c-T"></i>T trabalha', `<i style="background:${cT}"></i>Trabalha`).replace('<i class="c-F"></i>F folga', `<i style="background:${cF}"></i>Folga`).replace('<i class="c-F"></i>FER feriado', `<i style="background:${cF}"></i>Feriado`).replace('FE férias', 'Férias').replace('AT atestado', 'Atestado').replace('FA falta', 'Falta').replace('AF afastamento', 'Afastado').replace('FX folga extra', 'Folga extra').replace('FB folga banco', 'Folga banco');
  const troca = varias ? `<div class="setor-chips" role="group" aria-label="Unidades no quadro"><button type="button" data-mes-todas="0" class="${todas ? '' : 'on'}" aria-pressed="${!todas}">${esc(atual.nome)}</button><button type="button" data-mes-todas="1" class="${todas ? 'on' : ''}" aria-pressed="${todas}">Todas as unidades (${lista.length})</button></div>` : '';
  const ed = podeEditar();
  const botoes = `<div class="acoes-esc"><button class="btn ${fato('publicada') ? 'sec' : ''}" id="btnExportar">${todas ? 'Baixar PDF de todas' : 'Enviar escala'}</button>${ed ? `<button class="btn sec" id="btnRefazerMes">${todas ? 'Refazer o mês de todas' : 'Refazer o mês'}</button>` : ''}</div>`;
  let corpo;
  if (todas) {
    const unidades = [];
    for (const u of [atual, ...lista.filter(x => x.id !== atual.id)]) {
      const ss = u.id === atual.id ? sems : await carregaMes(ano, mes, u.id);
      unidades.push({id: u.id, nome: u.nome, sems: ss, q: !ss.length ? null : u.id === atual.id ? q : quadroMes(ss, ano, mes, ctxU(u))});
    }
    mesTodasDados = unidades.filter(u => u.q);
    corpo = unidades.map(u => `<div class="cartao tab-sem cores-mes${siglaMes() ? ' mes-sigla' : ''}${mesCabe() ? ' mes-cabe' : ''}" style="${cores}"><h3 class="mes-uni">${esc(u.nome)}</h3>${u.q ? htmlQuadroMes(u.q, true) : '<p class="dica">Ainda não há escala neste mês.</p>'}</div>`).join('') + LEG_MES + botoes;
  } else if (!q) {
    corpo = '<div class="vazio"><h2>Ainda não há escala neste mês</h2></div>' + (ed ? botoes : '');
  } else {
    const vistaMes = vistaEsc === 'pessoa' ? htmlMesPessoas(q) : vistaEsc === 'agenda' ? htmlMesAgenda(q) : `<div class="cartao tab-sem cores-mes${siglaMes() ? ' mes-sigla' : ''}${mesCabe() ? ' mes-cabe' : ''}" style="${cores}">${htmlQuadroMes(q, false)}</div>${LEG_MES}`;
    corpo = `${chipsSetor()}${vistaMes}${htmlConferencia(conferenciaMes(q, sems))}${botoes}${(() => { const ajs = sems.flatMap(w => w.ajustes || []); return ajs.length ? htmlAjustes(ajs) : ''; })()}${htmlPrejuizo(resumoPeriodo(sems))}`;
  }
  $('#escCorpo').innerHTML = troca + corpo;
  // no celular o quadro rola até hoje; no computador começa no dia 1 (a barra de rolagem fica lá embaixo e o começo do mês sumia)
  if (innerWidth < 760) $$('#escCorpo .tab-mes').forEach(t => {
    const r = t.closest('.rolagem'), alvo = t.querySelector('th.hoje') || t.querySelector('th.com');
    if (r && alvo && r.scrollWidth > r.clientWidth) r.scrollLeft = Math.max(0, alvo.offsetLeft - t.querySelector('th').offsetWidth - 4);
  });
  const sw = $('#mesCurto');
  if (sw) { sw.hidden = mesCabe() || !(todas || (q && vistaEsc === 'quadro')); sw.setAttribute('aria-checked', mesSigla); sw.onclick = () => { mesSigla = !mesSigla; gravar('mes:curto', mesSigla ? '1' : ''); desenhaMes(); }; }
  $$('[data-mes-todas]').forEach(b => b.onclick = () => { mesTodas = b.dataset.mesTodas === '1'; gravar('mes:todas', mesTodas ? '1' : ''); desenhaMes(); });
  const bx = $('#btnExportar');
  if (bx) bx.onclick = async () => {
    if (!todas) return folhaExportar();
    bx.disabled = true; bx.textContent = 'Montando o PDF…';
    try { baixar(await pdfDaEscala(semsMes), `escalas-${nomeMes.toLowerCase()}-${ano}.pdf`); } catch { toast('Não foi possível montar o PDF.'); }
    bx.disabled = false; bx.textContent = 'Baixar PDF de todas';
  };
  const br2 = $('#btnRefazerMes');
  if (br2) br2.onclick = async () => {
    const mm = String(mes).padStart(2, '0'), ult = `${ano}-${mm}-${new Date(ano, mes, 0).getDate()}`;
    if (!confirm(`Refazer as próximas semanas de ${nomeMes.toLowerCase()}${todas ? ' em todas as unidades' : ''}?\n\nA semana em curso fica como está e as trocas feitas à mão são mantidas.`)) return;
    br2.disabled = true; br2.textContent = 'Refazendo…';
    let ok = 0, aviso = '';
    for (const u of todas ? lista : [atual]) {
      const x = await api(`/api/equipes/${u.id}/refazer`, {method: 'POST', body: {de: `${ano}-${mm}-01`, ate: ult}}).catch(e => ({aviso: e.message}));
      if (x.refeito) ok++; else if (x.aviso) aviso = x.aviso;
    }
    toast(ok ? (todas ? `Mês refeito em ${plural(ok, 'unidade', 'unidades')}.` : 'Mês refeito.') : aviso || 'Não há semanas futuras neste mês para refazer.');
    semana = null; telaEscala();
  };
  if (!todas) ligaChipsSetor(desenhaMes);
  pintaTopo();
}
function semanaDados() { const e = semana.escala; return e.dados[semana.semana]; }
function desenhaSemana() {
  const e = semana.escala, s = semana.semana, sem = semanaDados(), hoje = hojeIso(), ed = podeEditar();
  // a lei nesta semana
  const a = analiseSemana(), ferF = d => e.abertos[d] && Escala.feriadoFechado(soma(semData, d), ctxU());
  const minV = minVisto(e.minimo), vis = sem.map((_, f) => f).filter(f => naVisao(e.funcionarios[f])), trab = d => vis.filter(f => sem[f][d] === 'T').length;
  const furos = DIAS.map((_, d) => e.abertos[d] && !ferF(d) && trab(d) < minV[d]).filter(Boolean).length;
  const status = !a.problemas ? `<button class="status ok" id="btnAnalise"><span class="ic">✓</span><span>Escala dentro da lei<small>Toque para ver os detalhes</small></span></button>`
    : a.foraDaLei?.length ? `<button class="status lei" id="btnAnalise"><span class="ic">!</span><span>Escala fora da lei<small>${esc(a.foraDaLei.slice(0, 2).join(' · '))}. Toque para ver como corrigir</small></span></button>`
    : `<button class="status ruim" id="btnAnalise"><span class="ic">!</span><span>${esc(a.resumo)}<small>${furos ? `${plural(furos, 'dia fica', 'dias ficam')} com menos gente. ` : ''}Toque para ver o que fazer</small></span></button>`;
  const pills = DIAS.map((d, i) => {
    const data = soma(semData, i), p = trab(i), fer = Escala.feriado(data, ctxU());
    const falta = e.abertos[i] && !ferF(i) && p < minV[i];
    return `<button data-dia="${i}" class="${i === diaSel ? 'on' : ''} ${data === hoje ? 'hoje' : ''} ${e.abertos[i] ? '' : 'fechado'}"><small>${d}</small><b>${data.slice(8)}</b>${falta ? '<i></i>' : fer ? '<i class="fer"></i>' : ''}</button>`;
  }).join('');
  let corpo;
  if (modoEsc === 'semana' && vistaEsc === 'agenda') corpo = htmlSemanaAgenda(e, sem);
  else if (modoEsc === 'semana' && vistaEsc === 'quadro') corpo = gradeSemana({inicio: semData, funcionarios: e.funcionarios, abertos: e.abertos, minimo: minV, linhas: sem}) + LEG_SEM;
  else if (modoEsc === 'dia' && vistaEsc === 'pessoa' && e.abertos[diaSel]) corpo = htmlDiaPessoas(e, sem, diaSel, minV);
  else if (modoEsc === 'dia' && vistaEsc === 'agenda' && e.abertos[diaSel]) corpo = htmlDiaAgenda(e, sem, diaSel);
  else if (modoEsc === 'semana' && vistaEsc === 'pessoa') {
    corpo = `<ul class="pp">${e.funcionarios.map((f, fi) => {
      if (!naVisao(f)) return '';
      const dias = sem[fi], folgas = dias.map((c, d) => c === 'F' && e.abertos[d] ? DIA_LONGO[d].toLowerCase() : null).filter(Boolean);
      const fora = [...new Set(dias.map(c => COD[c]).filter(Boolean))];
      return `<li data-pessoa="${fi}"><div class="top"><b class="nm-av">${avc(f.nome)}${esc(f.nome)}${escudo(f)}</b><span class="folga">${fora.length ? esc(fora.join(', ')) : folgas.length ? 'Folga ' + folgas.join(' e ') : 'Sem folga'} · ${fmtH(horasTrab(f, dias, semData))} na semana</span></div>
        <div class="sem sem-h">${dias.map((c, d) => { const fe = !e.abertos[d] || c === 'P'; return `<span class="c-${fe ? '0' : c}"><em>${DIAS[d].slice(0, 3)} <small>${dm(soma(semData, d))}</small></em>${fe ? '<b>–</b><i>fechado</i>' : c === 'T' ? `<b>${fmtH(horasDiaPessoa(f, d, soma(semData, d)))}</b><i>de trabalho</i>${(hp => hp ? `<i class="sem-hr">${hp[0]}<br>${hp[1]}</i>` : '')(horarioPessoa(f, d, soma(semData, d)))}` : c === 'F' ? '<b>Folga</b>' : `<b>${esc(CURTO[c] || '')}</b><i>${esc(COD[c] || '')}</i>`}</span>`; }).join('')}</div></li>`;
    }).join('')}</ul>`;
  } else {
    const d = diaSel, data = soma(semData, d), fer = Escala.feriado(data, ctxU());
    if (!e.abertos[d]) corpo = `<div class="dia-tit"><h2>${dataLonga(data)}</h2></div><div class="grupo"><p class="vazio-grupo">Fechado neste dia. Ninguém trabalha.</p></div>`;
    else {
      const grupo = cod => sem.map((x, f) => ({x: x[d], f})).filter(o => naVisao(e.funcionarios[o.f]) && (cod === 'A' ? COD[o.x] : o.x === cod));
      const T = grupo('T'), F = grupo('F'), A = grupo('A');
      const btn = (o, cls) => `<button class="nome ${cls}" data-f="${o.f}">${avc(e.funcionarios[o.f]?.nome, 'pq')}<span class="nome-tx">${esc(e.funcionarios[o.f]?.nome)}${escudo(e.funcionarios[o.f])}${cls === 'A' ? `<small>${esc(COD[o.x])}</small>` : (cargoVisivel(e.funcionarios[o.f]) || e.funcionarios[o.f]?.horario) ? `<small>${esc([cargoVisivel(e.funcionarios[o.f]), cls === 'T' ? (hp => hp ? hp.join('–') : '')(horarioDe1(e.funcionarios[o.f], d, data)) : ''].filter(Boolean).join(' · '))}</small>` : ''}</span></button>`;
      corpo = `<div class="dia-tit"><h2>${dataLonga(data)}</h2><span class="${T.length >= minV[d] ? 'ok' : 'baixo'}">${T.length} trabalhando · mínimo ${minV[d]}</span></div>
        ${fer ? (ferF(d) ? `<div class="nota info" style="margin:0 0 10px">${icoFer(fer)} Feriado: <b>${esc(fer)}</b>. A unidade fecha e todos folgam. Para abrir, marque em Funcionamento.</div>`
          : `<div class="nota" style="margin:0 0 10px">${icoFer(fer)} Feriado: <b>${esc(fer)}</b>. A unidade abre: quem trabalha hoje recebe em dobro ou ganha outra folga (Lei 605/49).</div>`) : ''}
        ${!ferF(d) && T.length < minV[d] ? `<div class="nota" style="margin:0 0 10px">Falta gente${setoresVistos().length ? ' em ' + esc(nomeSetoresVistos()) : ''}: precisa de pelo menos ${minV[d]} trabalhando.${ed ? ' Toque em quem folga para trocar.' : ''}</div>` : ''}
        <div class="grupo T"><h3>Trabalham <em>${T.length}</em></h3><div class="nomes">${T.map(o => btn(o, 'T')).join('') || '<span class="vazio-grupo">Ninguém</span>'}</div></div>
        <div class="grupo F"><h3>Folgam <em>${F.length}</em></h3><div class="nomes">${F.map(o => btn(o, 'F')).join('') || '<span class="vazio-grupo">Ninguém</span>'}</div></div>
        ${A.length ? `<div class="grupo A"><h3>Não vêm <em>${A.length}</em></h3><div class="nomes">${A.map(o => btn(o, 'A')).join('')}</div></div>` : ''}`;
    }
  }
  $('#escCorpo').innerHTML = `${status}${a.problemas ? htmlAvaliador() : ''}${chipsSetor()}${modoEsc === 'dia' ? `<div class="dias">${pills}</div>` : ''}${corpo}
    <div class="acoes-esc"><button class="btn ${fato('publicada') || (a.problemas && htmlAvaliador()) ? 'sec' : ''}" id="btnExportar">Enviar escala</button>${ed ? '<button class="btn sec" data-faltar>Lançar ausência</button>' : ''}</div>
    ${htmlComoMontada(e, s)}`;
  $$('[data-dia]').forEach(b => b.onclick = () => { diaSel = +b.dataset.dia; desenhaSemana(); });
  ligaChipsSetor(desenhaSemana);
  $('#btnAnalise').onclick = () => folhaAnalise();
  $('#btnExportar').onclick = () => folhaExportar();
  if (ed) {
    $$('#escCorpo [data-f]').forEach(b => b.onclick = () => folhaPessoaDia(+b.dataset.f, diaSel));
    $$('#escCorpo [data-pessoa]').forEach(li => li.onclick = () => folhaPessoaSemana(+li.dataset.pessoa));
    $$('#escCorpo [data-cel]').forEach(td => td.onclick = () => { const [f, d] = td.dataset.cel.split(':').map(Number); diaSel = d; folhaPessoaDia(f, d); });
    $$('#escCorpo [data-ag]').forEach(b => b.onclick = () => { const [f, d] = b.dataset.ag.split(':').map(Number); diaSel = d; folhaPessoaDia(f, d); });
  }
}

// --- folhas de ação ---
function htmlAnalise(a) {
  const ic = i => i.ok === true ? '<span class="ic ok">✓</span>' : i.ok === false ? '<span class="ic ruim">!</span>' : '<span class="ic info">i</span>';
  return `<div class="diag-topo ${a.problemas ? 'ruim' : 'ok'}"><img src="/img/mascote.svg" alt=""><div><b>${esc(a.resumo)}</b>
    ${plural(a.n, 'pessoa', 'pessoas')} · ${Escala.hm(a.horasSemana)} por semana cada</div></div>
    <ul class="diag">${a.itens.map(i => `<li>${ic(i)}<div><b>${esc(i.titulo)}</b><span>${esc(i.texto)}</span></div></li>`).join('')}</ul>`;
}
function folhaAnalise() {
  folha(`<h2>Esta semana e a lei</h2>${htmlAnalise(analiseSemana())}
    <button class="btn cheio sec" data-ir="aula/0" style="margin-top:12px">Ver as aulas da nova lei</button>`);
}
async function trocaCelulas(pares, msg, desfazendo) {
  const eid = semana.escala.id, sem = semana.semana;
  const troca = async () => { let r; for (const [f, d] of pares) r = (await api(`/api/escalas/${eid}`, {method: 'PATCH', body: {semana: sem, funcionario: f, dia: d}})); return r; };
  try {
    const r = await troca();
    if (semana?.escala?.id === eid) { semana.escala.dados = r.dados; if (Array.isArray(r.ajustes)) semana.escala.ajustes = r.ajustes; $('#escAviso').innerHTML = ''; }
    fechaFolha(); if (location.hash.startsWith('#escala')) desenhaSemana();
    // a troca é o próprio inverso: trocar de novo as mesmas células volta como estava
    if (!desfazendo) toast(msg, async () => { const d = await troca(); if (semana?.escala?.id === eid) { semana.escala.dados = d.dados; if (Array.isArray(d.ajustes)) semana.escala.ajustes = d.ajustes; desenhaSemana(); } });
  } catch (err) { toast(err.message); }
}
function folhaPessoaDia(f, d) {
  const e = semana.escala, sem = semanaDados(), c = sem[f][d], nome = e.funcionarios[f].nome, n1 = nomeCurto(nome);
  const data = soma(semData, d), quando = `${naDia(d)} (${dm(data)})`;
  const outros = cod => sem[f].map((x, i) => x === cod && e.abertos[i] && i !== d ? i : -1).filter(i => i >= 0);
  const botoesDias = (lista, acao) => `<div class="dias-escolha">${lista.map(i => `<button data-${acao}="${i}">${DIA_LONGO[i]}<small>${dm(soma(semData, i))}</small></button>`).join('')}</div>`;
  if (COD[c]) {
    return folha(`<h2>${esc(nome)}</h2><p style="margin-top:6px">${esc(COD[c])} ${quando}.</p>
      <div class="opcoes-grandes"><button data-ir="colaboradores/ausencias">Ver ou apagar o que foi lançado<small>Ausências do mês</small></button></div>`);
  }
  if (!e.abertos[d]) {
    // dia em que a unidade fecha: já conta como folga; daqui dá para lançar a outra folga da semana
    const trab = outros('T');
    folha(`<h2>${esc(n1)} ${quando}</h2><p style="margin-top:6px">A unidade fecha ${naDia(d)}, então esse dia já conta como folga de ${esc(n1)}.</p>
      ${trab.length ? `<p style="margin-top:12px">Dar mais uma folga para ${esc(n1)} nesta semana em qual dia?</p>${botoesDias(trab, 'folga')}` : '<p class="dica" style="margin-top:12px">Não tem outro dia de trabalho nesta semana.</p>'}`);
    $$('[data-folga]').forEach(b => b.onclick = () => trocaCelulas([[f, +b.dataset.folga]], `Pronto. ${n1} folga ${DIA_LONGO[+b.dataset.folga].toLowerCase()}.`));
    return;
  }
  if (c === 'F') {
    const trab = outros('T');
    const nFolgas = sem[f].filter((x, i) => x === 'F' && e.abertos[i]).length;
    folha(`<h2>${esc(n1)} folga ${quando}</h2><p style="margin-top:6px">Para qual dia você quer mudar a folga?</p>
      ${trab.length ? botoesDias(trab, 'para') : '<p class="dica" style="margin-top:12px">Não tem outro dia para trocar nesta semana.</p>'}
      <p class="dica" style="margin-top:16px">Ou a folga não era para existir:</p>
      <div class="opcoes-grandes"><button id="fpTira">Só tirar a folga<small>${esc(n1)} trabalha ${naDia(d)} e as outras folgas continuam${nFolgas <= 2 ? '. Fica com menos de 2 folgas na semana' : ''}</small></button></div>`);
    $$('[data-para]').forEach(b => b.onclick = () => trocaCelulas([[f, d], [f, +b.dataset.para]], `Pronto. ${n1} agora folga ${DIA_LONGO[+b.dataset.para].toLowerCase()}.`));
    $('#fpTira').onclick = () => trocaCelulas([[f, d]], `Pronto. ${n1} trabalha ${DIA_LONGO[d].toLowerCase()}.`);
    return;
  }
  const folgas = outros('F');
  folha(`<h2>${esc(n1)} trabalha ${quando}</h2>
    <div class="opcoes-grandes">
      <button id="fpHora">Mudar horário neste dia<small>${(hp => hp ? `Hoje ${hp[0]}–${hp[1]}. ` : '')(horarioPessoa(e.funcionarios[f], d, data))}Entrada e saída só deste dia ou de toda ${DIA_LONGO[d].toLowerCase()}</small></button>
      <button id="fpFolga">Dar folga neste dia<small>Trocar com outra folga ou dar uma folga a mais</small></button>
      <button id="fpFalta">${esc(n1)} faltou<small>Fica marcado como falta</small></button>
      <button id="fpAtestado">${esc(n1)} trouxe atestado</button>
      <button id="fpMais">Férias, afastamento ou outro</button>
    </div>`);
  $('#fpFolga').onclick = () => {
    // folga a mais (feriado, Natal, prêmio): vira folga extra e as outras folgas da semana ficam como estão
    const extra = `<div class="opcoes-grandes" style="margin-top:14px"><button id="fpNormal">Folga da semana<small>Conta como uma das folgas da semana, sem trocar com outro dia</small></button><button id="fpExtra">Só dar folga, sem trocar<small>As outras folgas da semana continuam</small></button><button id="fpBanco">Folga e descontar do banco de horas<small>Fica FB na escala</small></button></div>`;
    folha(`<h2>Dar folga para ${esc(n1)} ${quando}</h2>${folgas.length ? `<p style="margin-top:6px">Trocar com outra folga: ${esc(n1)} trabalha em qual dia?</p>${botoesDias(folgas, 'de')}<p class="dica" style="margin-top:16px">Ou é uma folga a mais:</p>` : ''}${extra}`);
    $$('[data-de]').forEach(b => b.onclick = () => trocaCelulas([[f, d], [f, +b.dataset.de]], `Pronto. ${n1} folga ${DIA_LONGO[d].toLowerCase()} e trabalha ${DIA_LONGO[+b.dataset.de].toLowerCase()}.`));
    const extraOc = banco => salvaOcorrencia({funcionario_id: fid, tipo: 'folga_extra', inicio: data, fim: data, compensa_banco: banco}, `Pronto. ${n1} tem folga ${banco ? 'do banco' : 'extra'} ${DIA_LONGO[d].toLowerCase()} e as outras folgas continuam.`);
    $('#fpNormal').onclick = () => trocaCelulas([[f, d]], `Pronto. ${n1} folga ${DIA_LONGO[d].toLowerCase()}.`);
    $('#fpExtra').onclick = () => extraOc(false);
    $('#fpBanco').onclick = () => extraOc(true);
  };
  const fid = e.funcionarios[f].id;
  $('#fpHora').onclick = () => folhaHorarioDia(e.funcionarios[f], d, data);
  $('#fpFalta').onclick = () => salvaOcorrencia({funcionario_id: fid, tipo: 'falta', inicio: data, fim: data}, `Falta de ${n1} lançada.`);
  $('#fpAtestado').onclick = () => folhaDatas(fid, nome, 'atestado', data);
  $('#fpMais').onclick = () => folhaTipo(fid, nome, data);
}
// mudar a entrada e a saída de um dia: só nesta data ou em todo dia igual da semana (sábado, por exemplo)
function folhaHorarioDia(pf, d, data) {
  const n1 = nomeCurto(pf.nome), hp = horarioPessoa(pf, d, data) || [atual.abre || '08:00', atual.fecha || '17:00'];
  const c = funcs.find(x => x.id === pf.id) || pf, temData = !!c.horarios_data?.[data], temDia = !!c.horarios_dia?.[d];
  const dl = DIA_LONGO[d].toLowerCase(), todaTxt = d >= 5 ? `Todo ${dl}` : `Toda ${dl}`;
  folha(`<h2>Horário de ${esc(n1)} ${naDia(d)} (${dm(data)})</h2>
    <div class="lado" style="margin-top:8px"><div><label for="hdEnt">Entrada</label><input id="hdEnt" type="time" value="${esc(hp[0])}"></div><div><label for="hdSai">Saída</label><input id="hdSai" type="time" value="${esc(hp[1])}"></div></div>
    <p class="dica" id="hdConta" style="margin-top:4px" aria-live="polite"></p>
    <label style="margin-top:12px">Vale para</label>
    <div class="opcoes-grandes hd-vale"><button type="button" data-vale="0" class="on">Só neste dia<small>${esc(dataLonga(data))}</small></button>
      <button type="button" data-vale="1">${todaTxt}<small>Fica no cadastro de ${esc(n1)}, para as próximas semanas também</small></button></div>
    <p class="erro" id="hdErro"></p>
    <button class="btn cheio" id="hdSalvar">Salvar horário</button>
    ${temData || temDia ? `<button class="btn cheio sec" id="hdNormal" style="margin-top:8px">Voltar ao horário normal${temData ? ' neste dia' : ` de ${dl}`}</button>` : ''}`);
  let todo = false;
  $$('[data-vale]').forEach(b => b.onclick = () => { todo = b.dataset.vale === '1'; $$('[data-vale]').forEach(x => x.classList.toggle('on', x === b)); });
  const conta = () => { const en = $('#hdEnt').value, sa = $('#hdSai').value; if (!en || !sa) { $('#hdConta').textContent = ''; return; }
    let b = minDe(sa) - minDe(en); if (b <= 0) b += 1440; const iv = +(c.intervalo_min ?? (b > 360 ? 60 : 0)) || 0;
    const t = b - (b <= 360 ? Math.min(iv, b > 240 ? 15 : 0) : iv);
    $('#hdConta').textContent = `${Escala.hm(Math.max(0, t) / 60)} de trabalho${iv && b > 240 ? ` (já tirando ${b <= 360 ? Math.min(iv, 15) : iv} min de intervalo)` : ''}${t > 600 ? '. Passa de 10h no dia (CLT, art. 59).' : ''}`; };
  ['#hdEnt', '#hdSai'].forEach(k => $(k).oninput = conta); conta();
  const salva = async (body, msg) => {
    try { await api(`/api/funcionarios/${pf.id}/horario-dia`, {method: 'PUT', body: {data, ...body}});
      funcs = await api(`/api/equipes/${atual.id}/funcionarios`); fechaFolha(); toast(msg); recarregaOcorrencia();
    } catch (err) { $('#hdErro').textContent = err.message; }
  };
  $('#hdSalvar').onclick = () => salva({entrada: $('#hdEnt').value, saida: $('#hdSai').value, todo},
    `Pronto. ${n1} ${todo ? todaTxt.toLowerCase().replace(/^todo |^toda /, m => 'em ' + m) : naDia(d)}: ${$('#hdEnt').value}–${$('#hdSai').value}.`);
  if ($('#hdNormal')) $('#hdNormal').onclick = () => salva({entrada: '', saida: '', todo: !temData}, `Pronto. ${n1} volta ao horário normal.`);
}
function folhaPessoaSemana(f) {
  const e = semana.escala, nome = e.funcionarios[f].nome;
  folha(`<h2>${esc(nome)}</h2><p style="margin-top:6px">Toque no dia que quer mudar.</p>${`<div class="dias-escolha">${DIAS.map((d, i) => semanaDados()[f][i] !== 'P' ? `<button data-dd="${i}">${DIA_LONGO[i]}<small>${!e.abertos[i] ? 'fechado' : semanaDados()[f][i] === 'T' ? 'trabalha' : semanaDados()[f][i] === 'F' ? 'folga' : esc(COD[semanaDados()[f][i]] || '')}</small></button>` : '').join('')}</div>`}`);
  $$('[data-dd]').forEach(b => b.onclick = () => folhaPessoaDia(f, +b.dataset.dd));
}
// Lançar ausência ou férias: uma folha só (quem → o quê → quando), com atalhos de data e o resumo antes de salvar
const AUS_ICO = {
  falta: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>',
  atestado: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M12 8v6M9 11h6M9 17.5h6"/>',
  ferias: '<path d="M12 21V11M4 11a8 8 0 0116 0z"/><path d="M12 3v2"/>',
  afastamento: '<path d="M4 20V9l8-5 8 5v11z"/><path d="M10 20v-5h4v5"/>',
  folga_extra: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  banco_horas: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>'
};
const ausIco = k => `<svg class="au-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AUS_ICO[k] || ''}</svg>`;
const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5) + 1;
// atestado (foto ou PDF) guardado na ausência: foto é reduzida no aparelho (até 1800px, JPEG) antes de subir
const COM_ANEXO = ['atestado', 'afastamento', 'falta'];
async function preparaAnexo(arq) {
  if (!arq) return null;
  if (arq.type === 'application/pdf') { if (arq.size > 6e6) throw new Error('O PDF passa de 6 MB. Mande uma foto do atestado.'); return arq; }
  if (!/^image\//.test(arq.type)) throw new Error('Envie uma foto ou um PDF.');
  const img = await createImageBitmap(arq).catch(() => null);
  if (!img) { if (arq.size > 6e6) throw new Error('A foto passa de 6 MB.'); return arq; }
  const k = Math.min(1, 1800 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
  cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
  const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.82));
  return new File([b], (arq.name || 'atestado').replace(/\.[^.]+$/, '') + '.jpg', {type: 'image/jpeg'});
}
async function enviaAnexo(oid, arq) {
  const f = await preparaAnexo(arq), headers = {'Content-Type': f.type, 'x-nome': encodeURIComponent(f.name || '')};
  if (conta?.id) headers['x-conta'] = conta.id;
  const r = await fetch(`/api/ocorrencias/${oid}/anexo`, {method: 'PUT', headers, body: f});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 413 ? 'O arquivo é grande demais (máximo 6 MB).' : j.erro || 'Não deu para guardar o arquivo.');
  return j;
}
async function verAnexo(o) {
  const headers = conta?.id ? {'x-conta': conta.id} : {};
  try {
    const r = await fetch(`/api/ocorrencias/${o.id}/anexo`, {headers});
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || 'Não deu para abrir o arquivo.');
    const blob = await r.blob(), url = URL.createObjectURL(blob), pdf = blob.type === 'application/pdf', nome = esc(o.anexo_nome || 'atestado');
    folha(`<h2>${esc(ROTULO[o.tipo])} de ${esc(nomeCurto(o.funcionario))}</h2><p class="dica" style="margin-top:4px">${o.inicio === o.fim ? br(o.inicio) : br(o.inicio) + ' a ' + br(o.fim)}</p>
      ${pdf ? `<p style="margin-top:14px">${nome}</p>` : `<img src="${url}" alt="Comprovante" style="display:block;width:100%;max-height:60vh;object-fit:contain;margin-top:14px;border-radius:12px;background:var(--cinza)">`}
      <a class="btn cheio" style="margin-top:14px" href="${url}" download="${nome}">${pdf ? 'Abrir o PDF' : 'Baixar a foto'}</a>
      ${podeEditar() ? '<button class="btn-link cheio perigo" id="anxTirar" style="margin-top:8px">Tirar o arquivo</button>' : ''}`);
    const t = $('#anxTirar'); if (t) t.onclick = async () => { try { await api(`/api/ocorrencias/${o.id}/anexo`, {method: 'DELETE'}); fechaFolha(); toast('Arquivo tirado.'); recarregaOcorrencia(); } catch (err) { toast(err.message); } };
  } catch (err) { toast(err.message); }
}
// escolher arquivo (câmera ou galeria) e guardar direto numa ausência já lançada
function escolheAnexo(oid, depois) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,application/pdf';
  i.onchange = async () => { const f = i.files[0]; if (!f) return; toast('Guardando o arquivo…'); try { await enviaAnexo(oid, f); toast('Atestado guardado.'); depois?.(); } catch (err) { toast(err.message); } };
  i.click();
}

function folhaAusencia({fid = null, tipo = null, data = null, compensa = false} = {}) {
  if (!podeEditar()) return;
  if (!funcs.length) return toast('Coloque sua equipe primeiro.');
  const st = {fid, tipo, ini: data || (diaSel !== null && semData ? soma(semData, diaSel) : hojeIso()), fim: null, horas: '', sinal: 1, compensa, busca: '', arq: null};
  st.fim = tipo === 'ferias' ? soma(st.ini, 29) : st.ini;
  const pessoa = () => funcs.find(x => x.id === st.fid);
  const atalhos = () => {
    const h = hojeIso();
    if (st.tipo === 'ferias') return [[10, '10 dias'], [15, '15 dias'], [20, '20 dias'], [30, '30 dias']].map(([n, r]) => [r, st.ini, soma(st.ini, n - 1)]);
    if (st.tipo === 'afastamento') return [[15, '15 dias'], [30, '30 dias'], [60, '60 dias'], [120, '120 dias']].map(([n, r]) => [r, st.ini, soma(st.ini, n - 1)]);
    if (st.tipo === 'banco_horas') return [['Hoje', h, h], ['Ontem', soma(h, -1), soma(h, -1)]];
    return [['Hoje', h, h], ['Amanhã', soma(h, 1), soma(h, 1)], ['Até domingo', h, soma(segundaDe(h), 6)], ['3 dias', h, soma(h, 2)]];
  };
  const resumo = () => {
    const p = pessoa();
    if (!p || !st.tipo) return '';
    const n1 = esc(nomeCurto(p.nome));
    if (st.tipo === 'banco_horas') {
      const v = parseFloat(String(st.horas).replace(',', '.'));
      return v > 0 ? `<b>${n1}</b> ${st.sinal > 0 ? 'fez' : 'ficou devendo'} <b>${hBR(v).replace('+', '')}</b> em ${br(st.ini)}.` : `Quantas horas ${n1} ${st.sinal > 0 ? 'fez a mais' : 'ficou devendo'}?`;
    }
    const n = diasEntre(st.ini, st.fim);
    return `<b>${ROTULO[st.tipo]}</b> de <b>${n1}</b>: ${st.ini === st.fim ? br(st.ini) : `${br(st.ini)} a ${br(st.fim)}`} · ${n} dia${n > 1 ? 's' : ''}`;
  };
  const pinta = () => {
    const p = pessoa(), banco = st.tipo === 'banco_horas', lista = funcs.filter(f => !st.busca || f.nome.toLowerCase().includes(st.busca.toLowerCase()));
    folha(`<div class="au">
      <h2>Lançar ausência ou férias</h2>
      <section class="au-passo"><h3>Quem</h3>
        ${p ? `<div class="au-quem">${avc(p.nome)}<div><b>${esc(p.nome)}</b>${cargoVisivel(p) ? `<small>${esc(cargoVisivel(p))}</small>` : ''}</div><button class="btn-link" id="auTroca">Trocar</button></div>`
          : `${funcs.length > 8 ? `<input id="auBusca" class="au-busca" placeholder="Buscar pelo nome" value="${esc(st.busca)}" autocomplete="off">` : ''}
          <div class="au-pessoas">${lista.map(f => `<button data-aup="${f.id}">${avc(f.nome)}<span>${esc(nomeCurto(f.nome))}</span></button>`).join('') || '<p class="dica">Ninguém com esse nome.</p>'}</div>`}
      </section>
      <section class="au-passo${p ? '' : ' apagado'}"><h3>O que aconteceu</h3>
        <div class="au-tipos">${TIPOS.map(([k, n, d]) => `<button data-aut="${k}" class="au-t-${k}${st.tipo === k ? ' on' : ''}" ${p ? '' : 'disabled'}>${ausIco(k)}<b>${n}</b><small>${d}</small></button>`).join('')}</div>
      </section>
      ${p && st.tipo ? `<section class="au-passo"><h3>${banco ? 'Dia e horas' : 'Quando'}</h3>
        <div class="au-atalhos">${atalhos().map(([r, a, b]) => `<button class="chip${st.ini === a && st.fim === b ? ' on' : ''}" data-aua="${a}|${b}">${r}</button>`).join('')}</div>
        <div class="lado"><div><label for="odIni">${banco ? 'Dia' : 'De'}</label><input id="odIni" type="date" value="${st.ini}"></div>
        ${banco ? `<div><label for="odHoras">Horas</label><input id="odHoras" inputmode="decimal" placeholder="2 ou 1,5" value="${esc(st.horas)}"></div>`
          : `<div><label for="odFim">Até</label><input id="odFim" type="date" value="${st.fim}" min="${st.ini}"></div>`}</div>
        ${banco ? `<div class="au-sinal"><button data-ausinal="1" class="${st.sinal > 0 ? 'on' : ''}">Fez hora extra</button><button data-ausinal="-1" class="${st.sinal < 0 ? 'on' : ''}">Saiu mais cedo</button></div>` : ''}
        ${st.tipo === 'folga_extra' ? `<label class="ck" style="margin-top:12px"><input type="checkbox" id="odCompensa" ${st.compensa ? 'checked' : ''}> Descontar do banco de horas ${ii('descontar')}</label><p class="dica" style="margin-top:4px">Tira do saldo as horas de um dia de trabalho de ${esc(nomeCurto(p.nome))} para cada dia de folga.</p>` : ''}
        ${['ferias', 'afastamento', 'atestado'].includes(st.tipo) ? '<p class="dica" style="margin-top:8px">A escala das próximas semanas se refaz sozinha para cobrir. Se algum dia desta semana ficar com menos gente, o app avisa quem está de folga.</p>' : ''}
        ${COM_ANEXO.includes(st.tipo) ? `<div class="au-anexo"><label class="btn sec" for="odArq">${st.arq ? 'Trocar o arquivo' : st.tipo === 'falta' ? 'Guardar justificativa (foto ou PDF)' : 'Guardar o atestado (foto ou PDF)'}</label>
          <input id="odArq" type="file" accept="image/*,application/pdf" hidden><span class="dica">${st.arq ? `Vai junto: ${esc(st.arq.name)}` : 'Opcional. Tire a foto na hora ou escolha da galeria.'}</span></div>` : ''}
      </section>
      <p class="au-resumo" id="auResumo">${resumo()}</p>` : ''}
      <p class="erro" id="odErro"></p>
      <button class="btn cheio" id="odSalvar" ${p && st.tipo ? '' : 'disabled'}>${p && st.tipo ? `Lançar ${ROTULO[st.tipo].toLowerCase()}` : 'Escolha quem e o que aconteceu'}</button>
    </div>`);
    const tr = $('#auTroca'); if (tr) tr.onclick = () => { st.fid = null; pinta(); };
    const bu = $('#auBusca'); if (bu) bu.oninput = () => { st.busca = bu.value; const pos = bu.selectionStart; pinta(); const n = $('#auBusca'); n.focus(); n.setSelectionRange(pos, pos); };
    $$('[data-aup]').forEach(b => b.onclick = () => { st.fid = +b.dataset.aup; pinta(); });
    $$('[data-aut]').forEach(b => b.onclick = () => {
      const antes = st.tipo; st.tipo = b.dataset.aut;
      if (st.tipo === 'ferias' && antes !== 'ferias') st.fim = soma(st.ini, 29);
      else if (antes === 'ferias' || st.tipo === 'banco_horas') st.fim = st.ini;
      pinta();
    });
    $$('[data-aua]').forEach(b => b.onclick = () => { [st.ini, st.fim] = b.dataset.aua.split('|'); pinta(); });
    $$('[data-ausinal]').forEach(b => b.onclick = () => { st.sinal = +b.dataset.ausinal; pinta(); });
    const ini = $('#odIni'), fim = $('#odFim'), hr = $('#odHoras'), ck = $('#odCompensa');
    const mostra = () => { const r = $('#auResumo'); if (r) r.innerHTML = resumo(); $$('[data-aua]').forEach(b => b.classList.toggle('on', b.dataset.aua === `${st.ini}|${st.fim}`)); };
    if (ini) ini.onchange = () => { st.ini = ini.value || st.ini; if (st.tipo === 'banco_horas' || st.fim < st.ini) st.fim = st.ini; if (fim) { fim.value = st.fim; fim.min = st.ini; } mostra(); };
    if (fim) fim.onchange = () => { st.fim = fim.value < st.ini ? st.ini : fim.value; fim.value = st.fim; mostra(); };
    if (hr) hr.oninput = () => { st.horas = hr.value; mostra(); };
    if (ck) ck.onchange = () => { st.compensa = ck.checked; };
    const ar = $('#odArq'); if (ar) ar.onchange = () => { st.arq = ar.files[0] || null; pinta(); };
    $('#odSalvar').onclick = () => {
      const p = pessoa(); if (!p || !st.tipo) return;
      const banco = st.tipo === 'banco_horas', v = Math.abs(parseFloat(String(st.horas).replace(',', '.')));
      if (banco && !(v > 0)) { $('#odErro').textContent = 'Diga quantas horas.'; return; }
      salvaOcorrencia({funcionario_id: p.id, tipo: st.tipo, inicio: st.ini, fim: banco ? st.ini : st.fim, horas: banco ? String(v * st.sinal) : undefined, compensa_banco: st.tipo === 'folga_extra' && st.compensa},
        `${ROTULO[st.tipo]} de ${nomeCurto(p.nome)} lançad${['falta', 'ferias'].includes(st.tipo) ? 'a' : 'o'}${st.arq && COM_ANEXO.includes(st.tipo) ? ', com o arquivo guardado' : ''}.`, $('#odErro'), COM_ANEXO.includes(st.tipo) ? st.arq : null);
    };
  };
  pinta();
}
function folhaFaltar() { folhaAusencia(); }
function folhaTipo(fid, nome, data) { folhaAusencia({fid, data}); }
function folhaDatas(fid, nome, tipo, data, compensa = false) { folhaAusencia({fid, tipo, data, compensa}); }
// férias e afastamento mudam as próximas semanas: refaz (também ao desfazer)
async function refazPorOcorrencia(o) {
  if (!['ferias', 'afastamento', 'atestado'].includes(o.tipo)) return {};
  const f = funcs.find(x => x.id === o.funcionario_id), eqId = o.equipe_id || f?.equipe_id || atual.id;
  return api(`/api/equipes/${eqId}/refazer`, {method: 'POST', body: {de: o.inicio, ate: o.fim}}).catch(() => ({}));
}
const recarregaOcorrencia = () => { semana = null; if (location.hash.startsWith('#colaboradores/banco')) telaBanco(); else if (/^#colaboradores\/(ausencias|ferias)/.test(location.hash)) telaOcorrencias(); else if (location.hash.startsWith('#escala') || !location.hash) telaEscala(); };
// depois de lançar ausência: dias de hoje em diante que ficaram abaixo do mínimo, e quem está de folga para chamar
async function avisoCobertura(o) {
  if (!['atestado', 'falta', 'ferias', 'afastamento'].includes(o.tipo) || !o.inicio) return '';
  const f = funcs.find(x => x.id === o.funcionario_id), eqId = o.equipe_id || f?.equipe_id || atual.id, hoje = hojeIso(), fim = o.fim || o.inicio, out = [];
  try {
    for (let seg = segundaDe(o.inicio > hoje ? o.inicio : hoje), n = 0; seg <= fim && n < 2; seg = soma(seg, 7), n++) {
      const r = await api(`/api/equipes/${eqId}/semana?data=${seg}`), e = r?.escala, dados = e?.dados?.[r.semana];
      if (!dados) continue;
      for (let d = 0; d < 7; d++) {
        const data = soma(seg, d);
        if (data < hoje || data < o.inicio || data > fim || !e.abertos[d] || (e.minimo?.[d] || 0) <= 0) continue;
        if (typeof ctxU === 'function' && Escala.feriadoFechado?.(data, ctxU())) continue;
        const p = dados.filter(x => x[d] === 'T').length;
        if (p >= e.minimo[d]) continue;
        const livres = e.funcionarios.filter((_, i) => dados[i]?.[d] === 'F').map(x => nomeCurto(x.nome));
        out.push(`${DIA_LONGO[d].toLowerCase()} ${data.slice(8)}/${data.slice(5, 7)} fica com ${p} de ${e.minimo[d]}${livres.length ? ` (de folga: ${livres.slice(0, 3).join(', ')})` : ''}`);
      }
    }
  } catch { return ''; }
  return out.length ? ` Atenção: ${out.slice(0, 3).join('; ')}. Na Escala, toque no nome de quem está de folga para chamar.` : '';
}
async function salvaOcorrencia(body, msg, elErro, arquivo) {
  try {
    const oc = await api('/api/ocorrencias', {method: 'POST', body});
    if (arquivo) { try { await enviaAnexo(oc.id, arquivo); } catch (err) { msg = msg.replace(', com o arquivo guardado', '') + ' O arquivo não foi: ' + err.message; } }
    const r = await refazPorOcorrencia(body);
    const cob = await avisoCobertura(body);
    fechaFolha(); toast(msg + (r.refeito ? ' A escala das próximas semanas foi refeita.' : '') + cob, async () => {
      // M5: o servidor já regenera ao apagar a ocorrência; o front só refaz se ele não conseguiu.
      const del = await api(`/api/ocorrencias/${oc.id}`, {method: 'DELETE'}); if (!del.refeito) await refazPorOcorrencia(body); if (del.aviso) toast(del.aviso); recarregaOcorrencia();
    });
    recarregaOcorrencia();
  } catch (err) {
    // férias por cima de uma folga extra: oferece tirar a folga e lançar de uma vez
    if (err.dados?.pode_substituir && !body.substituir) {
      const tx = `${err.message} Quer tirar a folga extra e lançar ${ROTULO[body.tipo]?.toLowerCase() || 'a ausência'}?`;
      const go = () => salvaOcorrencia({...body, substituir: true}, msg + ' A folga extra que estava nesses dias saiu.', elErro, arquivo);
      if (elErro) { elErro.innerHTML = `${esc(tx)}<button class="btn cheio" type="button" style="margin-top:10px" id="ocSubst">Tirar a folga extra e lançar</button>`; $('#ocSubst').onclick = go; }
      else if (confirm(tx)) go();
      return;
    }
    if (elErro) elErro.textContent = err.message; else toast(err.message);
  }
}

// ================= banco de horas =================
const hBR = n => { const v = Math.round(Math.abs(+n || 0) * 60), h = Math.floor(v / 60), m = v % 60; return `${+n < 0 ? '−' : +n > 0 ? '+' : ''}${h}h${m ? String(m).padStart(2, '0') : ''}`; };
let bhDados = null;
// banco de horas: quem entra (prestador e cargo de confiança ficam fora sem marcar) e o filtro de setor da Escala
const noBanco = f => !(f.fora_banco ?? (f.prestador || f.confianca));
const bhSetor = p => !setorSel.length || setorSel.includes(p.setor_id ?? null);
// Planilha do mês: como a planilha que o cliente faz com o programa de ponto (uma linha por colaborador, um dia por coluna,
// horas a mais ou a menos em HH:MM). Aceita colar do Excel/Planilhas (Ctrl+V espalha a linha e as linhas de baixo).
let bhVista = 'resumo', bhMes = null;
const hmBH = n => { if (!n) return ''; const v = Math.round(Math.abs(n) * 60); return `${n < 0 ? '-' : ''}${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };
const leHora = t => { t = String(t || '').trim().replace('−', '-').replace(/\s/g, ''); if (!t) return 0;
  let m = t.match(/^([+-]?)(\d{1,3}):(\d{1,2})$/); if (m && +m[3] < 60) return (m[1] === '-' ? -1 : 1) * (+m[2] + m[3] / 60);
  m = t.match(/^([+-]?)(\d{1,3})(?:[.,](\d+))?h?$/); if (m) return (m[1] === '-' ? -1 : 1) * parseFloat(m[2] + '.' + (m[3] || 0));
  return NaN; };
let bhSalvando = null, bhPendente = false, bhTimer = null;
async function telaBancoMes(mes) {
  const el = $('#bhCorpo'), ed = podeEditar();
  if (bhTimer) { clearTimeout(bhTimer); bhTimer = null; if (bhPendente && bhSalvar) await bhSalvar(); }
  bhMes = mes || bhMes || hojeIso().slice(0, 7);
  if (bhModo === 'ano' || bhTodas) return telaBancoVisao();
  let r; try { r = await api(`/api/equipes/${atual.id}/banco/mes?mes=${bhMes}`); } catch (e) { el.innerHTML = `<p class="erro-tx">${esc(e.message)}</p>`; return; }
  r.pessoas = r.pessoas.filter(bhSetor);
  const [a, m] = bhMes.split('-').map(Number), n = new Date(a, m, 0).getDate(), dias = Array.from({length: n}, (_, i) => `${bhMes}-${String(i + 1).padStart(2, '0')}`);
  const pode = ed && !r.fechado, nomeMes = MES[m - 1][0].toUpperCase() + MES[m - 1].slice(1);
  const ds = d => DIA_LONGO[(new Date(d + 'T12:00:00').getDay() + 6) % 7].slice(0, 3).toLowerCase();
  const tipoDia = d => Escala.feriado(d, ctxU()) ? 'fer' : new Date(d + 'T12:00:00').getDay() === 0 ? 'dom' : '';
  const cls = v => v > 0 ? 'pos' : v < 0 ? 'neg' : '';
  el.innerHTML = `<div class="bh-topo"><button class="btn sec" id="bhVoltar">‹ Saldos</button>
      <div class="bhm-nav"><button type="button" class="btn sec" id="bhmAnt" aria-label="Mês anterior">‹</button><b>${nomeMes} de ${a}</b><button type="button" class="btn sec" id="bhmProx" aria-label="Próximo mês">›</button></div>
      <div class="bhm-acoes"><span class="bhm-status" id="bhmStatus" role="status" aria-live="polite">${r.fechado ? 'Mês fechado: só leitura' : pode ? 'Salva sozinho' : ''}</span>
      ${pode ? '<button type="button" class="btn sec" id="bhmImporta">Importar do ponto</button>' : ''}<button type="button" class="btn sec" id="bhmImp">Imprimir ou PDF</button><button type="button" class="btn sec" id="bhmXls">Baixar Excel</button>${conta?.papel === 'dono' ? '<button type="button" class="btn sec" id="bhmSheets">Google Planilhas</button>' : ''}</div></div>
    ${bhControles()}${chipsSetor()}
    ${pode ? '<p class="dica" style="margin:0 0 10px">Digite as horas de cada dia como no ponto: <b>01:20</b> a mais, <b>-00:48</b> a menos. Pode colar do Excel ou do Google Planilhas. Tudo fica salvo aqui, sem precisar de outra planilha.</p>' : ''}
    ${cabImpBanco(`${esc(nomeVisao())} · ${nomeMes} de ${a}`)}
    <div class="bh-tab-wrap bhm-wrap"><table class="bhm"><thead><tr><th class="bhm-nome">Colaborador</th><th class="num">Saldo de antes ${ii('saldoAntes')}</th>
      ${dias.map(d => `<th class="bhm-d ${tipoDia(d)}">${+d.slice(8)}<small>${ds(d)}</small></th>`).join('')}<th class="num">No mês ${ii('noMes')}</th><th class="num">Saldo ${ii('saldo')}</th></tr></thead>
    <tbody>${r.pessoas.map((p, pi) => `<tr data-p="${p.id}"><th class="bhm-nome" scope="row"><span class="nm-av">${avc(p.nome, 'pq')}${esc(p.nome)}</span></th>
      <td class="num">${pode && p.inicial_editavel ? `<input class="bhm-c bhm-ini" data-ini="${p.id}" value="${hmBH(p.inicial)}" inputmode="text" aria-label="Saldo de antes de ${esc(p.nome)}" data-r="${pi}" data-c="0">` : `<span class="bhm-v ${cls(p.anterior)}">${hmBH(p.anterior) || '00:00'}</span>`}</td>
      ${dias.map((d, di) => `<td class="${tipoDia(d)}">${p.fb?.[d] || p.fb_dias?.includes(d) ? `<span class="bhm-v bhm-fbv" title="Folga banco${p.fb?.[d] ? ': ' + hmBH(p.fb[d]) + ' saem do banco sozinhas' : p.fb_futura?.[d] ? ': ' + hmBH(p.fb_futura[d]) + ' saem do banco no dia' : ': as horas saem do banco sozinhas'}">FB</span>` : pode ? `<input class="bhm-c" data-d="${d}" value="${hmBH(p.dias[d])}" aria-label="${esc(p.nome)}, ${br(d)}" data-r="${pi}" data-c="${di + 1}">` : `<span class="bhm-v ${cls(p.dias[d])}">${hmBH(p.dias[d])}</span>`}</td>`).join('')}
      <td class="num"><b class="bhm-mes"></b>${p.outros || Object.keys(p.fb_futura || {}).length ? `<small class="dica" style="display:block">${bhOutros(p)}</small>` : ''}</td><td class="num"><b class="bh-saldo bhm-tot"></b></td></tr>`).join('')}</tbody>
    <tfoot><tr><th class="bhm-nome" scope="row">Total do dia</th><td class="num"><b id="bhmTotIni"></b></td>${dias.map((d, di) => `<td class="${tipoDia(d)}"><b class="bhm-td" data-col="${di + 1}"></b></td>`).join('')}<td class="num"><b id="bhmTotMes"></b></td><td class="num"><b id="bhmTotSaldo"></b></td></tr></tfoot></table></div>
    <p class="dica" style="margin-top:10px">O saldo de antes só pode ser digitado no primeiro mês de cada colaborador. Depois ele vem sozinho do mês anterior. Quando a pessoa tira uma folga banco (FB) na escala, o dia aparece como FB e as horas já saem do banco sozinhas (não precisa digitar). Veterinários e médicos prestadores, e cargos de confiança, ficam fora do banco; para mudar, abra o cadastro da pessoa. O saldo final vai para o fechamento.</p>`;
  // valores atuais da tabela (lidos dos campos, ou do servidor quando é só leitura)
  const valores = () => r.pessoas.map(p => {
    const tr = $(`.bhm tbody tr[data-p="${p.id}"]`), ini = tr.querySelector('input[data-ini]');
    const dv = dias.map(d => { const i = tr.querySelector(`input[data-d="${d}"]`); return i ? leHora(i.value) : (p.dias[d] || 0); });
    const inicial = ini ? leHora(ini.value) : 0, antes = (p.inicial_editavel ? (ini ? inicial : p.anterior) : p.anterior);
    const mesT = dv.reduce((x, y) => x + (isNaN(y) ? 0 : y), 0) + p.outros;
    return {p, tr, dv, inicial, antes, mesT, saldo: (isNaN(antes) ? 0 : antes) + mesT, ruim: dv.some(isNaN) || isNaN(antes)};
  });
  const pinta = () => {
    const V = valores(); let tIni = 0, tMes = 0, tSal = 0; const col = dias.map(() => 0);
    V.forEach(v => {
      v.tr.querySelectorAll('input.bhm-c').forEach(i => { const x = leHora(i.value); i.classList.toggle('ruim', isNaN(x)); i.classList.toggle('neg', x < 0); i.classList.toggle('pos', x > 0); });
      v.tr.querySelector('.bhm-mes').textContent = hmBH(v.mesT) || '00:00'; v.tr.querySelector('.bhm-mes').className = `bhm-mes ${cls(v.mesT)}`;
      const b = v.tr.querySelector('.bhm-tot'); b.textContent = v.ruim ? 'confira' : (hmBH(v.saldo) || '00:00'); b.className = `bh-saldo bhm-tot ${cls(v.saldo)}`;
      v.dv.forEach((x, i) => { if (!isNaN(x)) col[i] += x + (v.p.fb?.[dias[i]] || 0); }); tIni += isNaN(v.antes) ? 0 : v.antes; tMes += v.mesT; tSal += v.saldo;
    });
    $$('.bhm-td').forEach(b => { const x = col[+b.dataset.col - 1]; b.textContent = hmBH(x); b.className = `bhm-td ${cls(x)}`; });
    [['#bhmTotIni', tIni], ['#bhmTotMes', tMes], ['#bhmTotSaldo', tSal]].forEach(([k, x]) => { $(k).textContent = hmBH(x) || '00:00'; $(k).className = cls(x); });
    return V;
  };
  pinta();
  const status = t => { const s = $('#bhmStatus'); if (s) s.textContent = t; };
  // salva sozinho: 1 segundo depois de parar de digitar (e ao trocar de mês ou sair)
  bhSalvar = async () => {
    bhPendente = false; clearTimeout(bhTimer); bhTimer = null;
    const V = valores(); if (V.some(v => v.ruim)) { status('Confira as horas em vermelho (use 01:20 ou -00:48)'); return; }
    const linhas = {}, iniciais = {};
    V.forEach(v => { linhas[v.p.id] = {}; v.dv.forEach((x, i) => { if (x) linhas[v.p.id][dias[i]] = Math.round(x * 10000) / 10000; }); if (v.tr.querySelector('input[data-ini]')) iniciais[v.p.id] = Math.round((v.inicial || 0) * 10000) / 10000; });
    status('Salvando…');
    const vez = (bhSalvando || Promise.resolve()).then(() => api(`/api/equipes/${atual.id}/banco/mes`, {method: 'PUT', body: {mes: bhMes, linhas, iniciais}}));
    bhSalvando = vez.catch(() => {});
    try { await vez; const h = new Date(); status(`Salvo às ${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}`); bhDados = null; }
    catch (e) { status('Não salvou: ' + e.message); bhPendente = true; }
  };
  const agenda = () => { bhPendente = true; status('Salvando…'); clearTimeout(bhTimer); bhTimer = setTimeout(bhSalvar, 1000); };
  const sai = async fn => { if (bhPendente) await bhSalvar(); fn(); };
  $('#bhVoltar').onclick = () => sai(() => { bhVista = 'resumo'; telaBanco(); });
  const outro = k => { const d = new Date(Date.UTC(a, m - 1 + k, 1)); telaBancoMes(d.toISOString().slice(0, 7)); };
  $('#bhmAnt').onclick = () => outro(-1); $('#bhmProx').onclick = () => outro(1);
  $('#bhmImp').onclick = imprimeBanco;
  $('#bhmXls').onclick = () => {
    const V = pinta(), tipo = dias.map(tipoDia);
    const cab = ['Colaborador', 'Saldo de antes', ...dias.map(d => `${+d.slice(8)} ${ds(d)}`), 'No mês', 'Saldo'];
    const corpo = V.map(v => [v.p.nome, hmBH(v.antes) || '00:00', ...v.dv.map(x => isNaN(x) ? '' : hmBH(x)), hmBH(v.mesT) || '00:00', hmBH(v.saldo) || '00:00']);
    baixar(xlsxTabela(`Banco de horas · ${atual.nome} · ${nomeMes} de ${a}`, cab, corpo, ['', '', ...tipo, '', '']), `banco-de-horas-${bhMes}.xlsx`);
  };
  ligaControles(); ligaChipsSetor(() => sai(() => telaBancoMes())); if ($('#bhmSheets')) $('#bhmSheets').onclick = () => folhaBancoSheets();
  if ($('#bhmImporta')) $('#bhmImporta').onclick = () => sai(() => folhaImportaPonto(r));
  const cel = (ri, ci) => $(`.bhm input[data-r="${ri}"][data-c="${ci}"]`);
  const vai = (i, dr, dc) => { let c = null; for (let k = 1; k <= 40 && !c; k++) { c = cel(+i.dataset.r + dr * k, +i.dataset.c + dc * k); if (+i.dataset.c + dc * k < 0) break; } /* pula o dia de folga banco (sem campo) */ if (!c && dc === -1 && +i.dataset.c === 1) c = cel(+i.dataset.r, 0); if (c) { c.focus(); c.select(); return true; } return false; };
  $$('.bhm input.bhm-c').forEach(i => {
    i.oninput = () => { pinta(); agenda(); };
    i.onfocus = () => i.select();
    i.onblur = () => { const v = leHora(i.value); if (!isNaN(v)) i.value = hmBH(v); };
    i.onkeydown = ev => {
      const ini = i.selectionStart === 0 && i.selectionEnd === 0, fim = i.selectionStart === i.value.length, tudo = i.selectionStart === 0 && i.selectionEnd === i.value.length;
      if (ev.key === 'Enter' || ev.key === 'ArrowDown') { if (vai(i, 1, 0)) ev.preventDefault(); }
      else if (ev.key === 'ArrowUp') { if (vai(i, -1, 0)) ev.preventDefault(); }
      else if (ev.key === 'ArrowRight' && (fim || tudo)) { if (vai(i, 0, 1)) ev.preventDefault(); }
      else if (ev.key === 'ArrowLeft' && (ini || tudo)) { if (vai(i, 0, -1)) ev.preventDefault(); }
    };
    i.onpaste = ev => { const t = ev.clipboardData?.getData('text') || ''; if (!/[\t\n]/.test(t.trim())) return; ev.preventDefault();
      t.replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach((lin, dr) => lin.split('\t').forEach((v, dc) => { const c = cel(+i.dataset.r + dr, +i.dataset.c + dc); if (c) c.value = v.trim(); }));
      pinta(); agenda(); };
  });
}
// Importar o banco do programa de ponto (Control iD): sobe o CSV exportado, o app lê o nome e a
// coluna do banco saldo/total, casa com quem já está cadastrado e mostra a prévia. Só salva ao confirmar.
function folhaImportaPonto(r) {
  const nomeMes = MES[+bhMes.slice(5) - 1] + ' de ' + bhMes.slice(0, 4);
  folha(`<h2>Importar do ponto (Control iD)</h2>
    <p style="margin-top:6px">Exporte o relatório do Control iD em <b>CSV</b> e escolha o arquivo aqui. O app lê o <b>nome</b> e a coluna <b>BANCO SALDO</b> (ou banco total) de cada colaborador, sem você digitar um por um.</p>
    <input type="file" id="impArquivo" accept=".csv,text/csv" style="margin-top:14px">
    <div id="impPrevia"></div>`);
  const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
  const saldoDe = t => {
    t = String(t ?? '').trim().replace('−', '-').replace(/\s/g, '');
    if (!t || /#/.test(t)) return NaN;
    let m = t.match(/^([+-]?)(\d{1,4}):(\d{1,2})(?::(\d{1,2}))?$/);
    if (m) return (+m[3] < 60 && +(m[4] || 0) < 60) ? (m[1] === '-' ? -1 : 1) * (+m[2] + m[3] / 60 + (m[4] || 0) / 3600) : NaN;
    m = t.match(/^([+-]?\d+)(?:[.,](\d+))?h?$/i);
    return m ? parseFloat(m[1] + '.' + (m[2] || 0)) : NaN;
  };
  const parseCsv = texto => {
    const linhas = texto.replace(/^\ufeff/, '').split(/\r?\n/).filter(l => l.trim());
    const cab = linhas.findIndex(l => /nome/i.test(l) && /banco|saldo/i.test(l));
    if (cab < 0) throw new Error('Não achei as colunas de nome e banco saldo nesse arquivo. Exporte o relatório do Control iD em CSV e tente de novo.');
    const sep = [';', ',', '\t'].sort((a, b) => linhas[cab].split(b).length - linhas[cab].split(a).length)[0];
    const celulas = l => { const out = []; let cur = '', aspas = false;
      for (let i = 0; i < l.length; i++) { const c = l[i];
        if (aspas && c === '"' && l[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') aspas = !aspas;
        else if (c === sep && !aspas) { out.push(cur.trim()); cur = ''; }
        else cur += c; }
      out.push(cur.trim()); return out; };
    const cols = celulas(linhas[cab]).map(norm);
    const iNome = cols.findIndex(c => c.includes('NOME'));
    const iSaldo = ['BANCO SALDO', 'BANCO TOTAL', 'SALDO BANCO', 'SALDO TOTAL', 'BANCO'].map(k => cols.indexOf(k)).find(i => i >= 0)
      ?? cols.findIndex(c => c.includes('BANCO') && (c.includes('SALDO') || c.includes('TOTAL')));
    if (iNome < 0 || iSaldo < 0) throw new Error('Não achei a coluna BANCO SALDO nesse arquivo.');
    return linhas.slice(cab + 1).map(l => { const c = celulas(l); return {nome: c[iNome] || '', saldo: saldoDe(c[iSaldo])}; }).filter(x => x.nome);
  };
  const casa = nome => {
    const n = norm(nome), pessoas = r.pessoas;
    return pessoas.find(p => norm(p.nome) === n)
      || (pessoas.filter(p => norm(p.nome).startsWith(n) || n.startsWith(norm(p.nome))).length === 1 ? pessoas.find(p => norm(p.nome).startsWith(n) || n.startsWith(norm(p.nome))) : null)
      || (pessoas.filter(p => { const a = norm(p.nome).split(' '), b = n.split(' '); return a[0] === b[0] && a[a.length - 1] === b[b.length - 1]; }).length === 1
        ? pessoas.find(p => { const a = norm(p.nome).split(' '), b = n.split(' '); return a[0] === b[0] && a[a.length - 1] === b[b.length - 1]; }) : null);
  };
  $('#impArquivo').onchange = async ev => {
    const arq = ev.target.files?.[0], box = $('#impPrevia');
    if (!arq) return;
    box.innerHTML = '<p class="dica" style="margin-top:12px">Lendo o arquivo…</p>';
    try {
      const lidas = parseCsv(await arq.text());
      const itens = lidas.map(x => ({...x, pessoa: casa(x.nome)}));
      const bons = itens.filter(x => x.pessoa && Number.isFinite(x.saldo));
      const fora = itens.filter(x => !x.pessoa || !Number.isFinite(x.saldo));
      const saldoApp = p => (p.anterior || 0) + Object.values(p.dias || {}).reduce((a, b) => a + b, 0) + (p.outros || 0);
      box.innerHTML = `
        <p style="margin-top:14px"><b>${bons.length}</b> ${bons.length === 1 ? 'colaborador casou' : 'colaboradores casaram'} com o cadastro${fora.length ? ` · <b>${fora.length}</b> ficaram de fora` : ''}.</p>
        <label class="ck" style="margin-top:10px"><input type="radio" name="impDestino" value="antes" checked> Usar como <b>saldo de antes de ${nomeMes}</b> (o banco que a pessoa traz para este mês)</label>
        <label class="ck" style="margin-top:6px"><input type="radio" name="impDestino" value="fechar"> <b>Fechar ${nomeMes}</b> com esse saldo (o saldo final do mês fica igual ao do ponto)</label>
        <div class="bh-tab-wrap" style="margin-top:12px"><table><thead><tr><th>Colaborador</th><th class="num">Banco no ponto</th><th class="num">Saldo no app</th></tr></thead>
        <tbody>${bons.map(x => `<tr><td>${esc(x.pessoa.nome)}</td><td class="num"><b>${hmBH(x.saldo) || '00:00'}</b></td><td class="num">${hmBH(saldoApp(x.pessoa)) || '00:00'}</td></tr>`).join('')}</tbody></table></div>
        ${fora.length ? `<p class="dica" style="margin-top:10px">Ficaram de fora (nome não casou ou saldo ilegível): ${fora.map(x => esc(x.nome)).join(', ')}. Confira o nome no cadastro e importe de novo se precisar.</p>` : ''}
        <p class="erro" id="impErro"></p>
        <button class="btn cheio" id="impConfirma" ${bons.length ? '' : 'disabled'} style="margin-top:12px">Confirmar importação</button>`;
      $('#impConfirma').onclick = async () => {
        const destino = document.querySelector('input[name="impDestino"]:checked')?.value || 'antes';
        $('#impConfirma').disabled = true;
        try {
          const resp = await api(`/api/equipes/${atual.id}/banco/importar`, {method: 'POST', body: {mes: bhMes, destino,
            linhas: bons.map(x => ({funcionario_id: x.pessoa.id, saldo: Math.round(x.saldo * 10000) / 10000}))}});
          fechaFolha(); bhDados = null;
          toast(`Banco importado do ponto: ${resp.importados} ${resp.importados === 1 ? 'colaborador atualizado' : 'colaboradores atualizados'}.`);
          telaBancoMes(bhMes);
        } catch (e) { $('#impErro').textContent = e.message; $('#impConfirma').disabled = false; }
      };
    } catch (e) { box.innerHTML = `<p class="erro" style="margin-top:12px">${esc(e.message)}</p>`; }
  };
}
let bhSalvar = null;
let bhModo = 'mes', bhTodas = false, bhAno = null;
// Mês ou Ano; esta unidade ou todas (só com 2+ unidades)
// banco de horas impresso deitado (paisagem), com a tabela ocupando a folha inteira
// cabeçalho e rodapé da impressão com a marca (logo, cores e o endereço do site); só aparecem no papel
// explica o que entrou no "No mês" sem estar digitado na planilha (folga banco e lançamentos à mão)
function bhOutros(p) {
  const fb = p.folga_banco || 0, mao = Math.round(((p.outros || 0) - fb) * 10000) / 10000, partes = [];
  const dts = o => Object.keys(o || {}).sort().map(d => br(d).slice(0, 5)).join(', ');
  if (fb) partes.push(`já inclui ${hmBH(fb)} da folga banco (FB de ${dts(p.fb)})`);
  if (mao) partes.push(`${fb ? '' : 'já inclui '}${hmBH(mao)} lançadas à mão`);
  const fut = Object.values(p.fb_futura || {}).reduce((a, b) => a + b, 0);
  if (fut) partes.push(`a folga banco de ${dts(p.fb_futura)} (${hmBH(fut)}) entra no saldo no dia dela, como no relógio de ponto`);
  return partes.join('; ');
}
function cabImpBanco(sub) {
  const emp = conta?.empresa || '';
  return `<div class="bhm-titulo-imp"><img src="/img/logo-claro-completo.webp?v=1" alt="Sua Escala 5x2" width="814" height="148"><div class="bhi-tx"><b>Banco de horas</b><span>${emp ? esc(emp) + ' · ' : ''}${sub}</span></div><span class="bhi-dom">suaescala5x2.com</span></div>
    <div class="bhi-pe">Feito no Sua Escala 5x2 · suaescala5x2.com · impresso em ${new Date().toLocaleDateString('pt-BR')}</div>`;
}
// Impressão do banco de horas: monta uma cópia só para o papel. O cabeçalho vai no thead de uma tabela de fora,
// que o navegador repete em toda página; cada unidade fica inteira numa página (não corta "AB ML" no meio).
async function imprimeBanco() {
  const v = $('#v-banco'), fonte = $('#bhCorpo'), cab = fonte?.querySelector('.bhm-titulo-imp'), pe = fonte?.querySelector('.bhi-pe');
  if (!v || !cab) return;
  const copia = no => {
    const c = no.cloneNode(true);
    const orig = [...no.querySelectorAll('input')];
    c.querySelectorAll('input').forEach((inp, i) => { const sp = document.createElement('span'); sp.className = 'bhm-v ' + (inp.className || ''); sp.textContent = orig[i]?.value || ''; inp.replaceWith(sp); });
    c.querySelectorAll('.ii').forEach(x => x.remove());
    return c;
  };
  const doc = document.createElement('div'); doc.className = 'bhi-doc';
  const t = document.createElement('table'); t.className = 'bhi-pag';
  t.innerHTML = '<thead><tr><td></td></tr></thead><tbody><tr><td></td></tr></tbody><tfoot><tr><td><div class="bhi-esp"></div></td></tr></tfoot>';
  const topo = copia(cab);
  // com logomarca da empresa, ela vai no lugar da nossa (a nossa fica no rodapé)
  const logo = await logoEmpresa().catch(() => null);
  if (logo) { const im = topo.querySelector('img'); im.src = logo.src; im.alt = conta?.empresa || ''; im.removeAttribute('width'); im.removeAttribute('height'); topo.querySelector('.bhi-dom')?.remove(); }
  t.tHead.rows[0].cells[0].appendChild(topo);
  const corpo = t.tBodies[0].rows[0].cells[0];
  let bloco = null;
  for (const el of fonte.children) {
    if (el.classList.contains('bhm-un')) { bloco = document.createElement('section'); bloco.className = 'bhi-bloco'; bloco.appendChild(copia(el)); corpo.appendChild(bloco); }
    else if (el.classList.contains('bhm-wrap')) { if (!bloco) { bloco = document.createElement('section'); bloco.className = 'bhi-bloco'; corpo.appendChild(bloco); } bloco.appendChild(copia(el)); bloco = null; }
  }
  doc.appendChild(t); if (pe) doc.appendChild(copia(pe));
  v.appendChild(doc);
  const pg = document.createElement('style'); pg.textContent = '@page{size:A4 landscape;margin:0}'; document.head.appendChild(pg);
  document.body.classList.add('print-bh'); window.print(); document.body.classList.remove('print-bh'); pg.remove(); doc.remove();
}
function bhControles() {
  return `<div class="bhm-vis"><div class="bhm-seg" role="group" aria-label="Ver por">${[['mes', 'Mês'], ['ano', 'Ano inteiro']].map(([k, t]) => `<button type="button" data-bmodo="${k}" aria-pressed="${bhModo === k}">${t}</button>`).join('')}</div>
    ${(equipes || []).length > 1 ? `<div class="bhm-seg" role="group" aria-label="Unidades"><button type="button" data-btodas="" aria-pressed="${!bhTodas}">${esc(atual.nome)}</button><button type="button" data-btodas="1" aria-pressed="${bhTodas}">Todas as unidades</button></div>` : ''}</div>`;
}
function ligaControles() {
  $$('[data-bmodo]').forEach(b => b.onclick = async () => { if (bhPendente && bhSalvar) await bhSalvar(); bhModo = b.dataset.bmodo; telaBancoMes(); });
  $$('[data-btodas]').forEach(b => b.onclick = async () => { if (bhPendente && bhSalvar) await bhSalvar(); bhTodas = !!b.dataset.btodas; telaBancoMes(); });
}
async function folhaBancoSheets() {
  let {token} = await api('/api/empresa/banco/link').catch(() => ({}));
  if (!token) ({token} = await api('/api/empresa/banco/link', {method: 'POST', body: {}}));
  const base = `${location.origin}/api/publico/banco/${token}.csv`, fMes = `=IMPORTDATA("${base}?mes=${bhMes}")`, fAno = `=IMPORTDATA("${base}?ano=${bhMes.slice(0, 4)}")`;
  folha(`<h2>Banco de horas no Google Planilhas</h2>
    <p style="margin-top:6px">O banco de horas de <b>todas as unidades</b> vai para uma planilha sua e <b>se atualiza sozinho</b> quando você lançar horas aqui. Você continua lançando aqui no app; a planilha é só para ver.</p>
    <ol class="passos-sheets"><li>Escolha o que quer levar e toque no botão verde. Ele copia e abre uma planilha nova.</li><li>Na planilha, toque na primeira célula (A1) e cole.</li></ol>
    <button class="btn cheio" id="shMes">Copiar o mês de ${MES[+bhMes.slice(5) - 1]} e abrir</button>
    <button class="btn sec" id="shAno" style="margin-top:8px">Copiar o ano de ${bhMes.slice(0, 4)} e abrir</button>
    <p class="dica" style="margin-top:12px">O Google confere de hora em hora. Esse link é só seu: não é o mesmo link que a equipe recebe. Se ele vazar, desligue abaixo e gere outro.</p>
    <button type="button" class="link" id="shDesliga" style="margin-top:6px">Desligar este link</button>`);
  const vai = (f, b) => async () => { try { await navigator.clipboard.writeText(f); } catch { prompt('Copie e cole na célula A1:', f); } window.open('https://sheets.new', '_blank', 'noopener'); b.textContent = 'Copiado! Agora cole na célula A1'; };
  $('#shMes').onclick = vai(fMes, $('#shMes')); $('#shAno').onclick = vai(fAno, $('#shAno'));
  $('#shDesliga').onclick = async () => { await api('/api/empresa/banco/link', {method: 'POST', body: {desligar: true}}); fechaFolha(); toast('Link desligado. As planilhas que usavam ele param de atualizar.'); };
}
// Leitura: ano inteiro (esta unidade ou todas) e mês de todas as unidades
async function telaBancoVisao() {
  const el = $('#bhCorpo'), ano = bhMes.slice(0, 4), [a, m] = bhMes.split('-').map(Number), nomeMes = MES[m - 1][0].toUpperCase() + MES[m - 1].slice(1);
  const uns = bhTodas ? equipes : [atual], cls = v => v > 0 ? 'pos' : v < 0 ? 'neg' : '', h0 = v => hmBH(v) || '00:00';
  const MC = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  el.innerHTML = '<p class="dica">Carregando…</p>';
  let dados; try { dados = await Promise.all(uns.map(u => api(bhModo === 'ano' ? `/api/equipes/${u.id}/banco/ano?ano=${ano}` : `/api/equipes/${u.id}/banco/mes?mes=${bhMes}`))); }
  catch (e) { el.innerHTML = `<p class="erro-tx">${esc(e.message)}</p>`; return; }
  const titulo = bhModo === 'ano' ? `Ano de ${ano}` : `${nomeMes} de ${a}`;
  const dias = bhModo === 'mes' ? Array.from({length: new Date(a, m, 0).getDate()}, (_, i) => `${bhMes}-${String(i + 1).padStart(2, '0')}`) : [];
  const tipoDia = d => Escala.feriado(d, ctxU()) ? 'fer' : new Date(d + 'T12:00:00').getDay() === 0 ? 'dom' : '';
  const planilha = []; // para o Excel
  const tabela = (u, r) => {
    if (u.id === atual.id) r = {...r, pessoas: r.pessoas.filter(bhSetor)};
    if (bhModo === 'ano') {
      const tot = Array(12).fill(0); let tA = 0, tS = 0;
      r.pessoas.forEach(p => { p.meses.forEach((x, i) => tot[i] += x); tA += p.anterior; tS += p.saldo; planilha.push([u.nome, p.nome, h0(p.anterior), ...p.meses.map(x => hmBH(x)), h0(p.saldo)]); });
      return `<table class="bhm bhm-ano"><thead><tr><th class="bhm-nome">Colaborador</th><th class="num">Antes de ${ano}</th>${MC.map((x, i) => `<th class="num"><button type="button" class="bhm-irmes" data-mes="${ano}-${String(i + 1).padStart(2, '0')}">${x}</button></th>`).join('')}<th class="num">Saldo</th></tr></thead>
        <tbody>${r.pessoas.map(p => `<tr><th class="bhm-nome" scope="row"><span class="nm-av">${avc(p.nome, 'pq')}${esc(p.nome)}</span></th><td class="num"><span class="bhm-v ${cls(p.anterior)}">${h0(p.anterior)}</span></td>${p.meses.map(x => `<td class="num"><span class="bhm-v ${cls(x)}">${hmBH(x)}</span></td>`).join('')}<td class="num"><b class="bh-saldo ${cls(p.saldo)}">${h0(p.saldo)}</b></td></tr>`).join('')}</tbody>
        <tfoot><tr><th class="bhm-nome" scope="row">Total</th><td class="num"><b class="${cls(tA)}">${h0(tA)}</b></td>${tot.map(x => `<td class="num"><b class="${cls(x)}">${hmBH(x)}</b></td>`).join('')}<td class="num"><b class="${cls(tS)}">${h0(tS)}</b></td></tr></tfoot></table>`;
    }
    const col = dias.map(() => 0); let tM = 0, tS = 0;
    // a folga banco (FB) aparece no dia dela e entra no total do dia, para a linha somar igual ao No mês
    const linhas = r.pessoas.map(p => { const noMes = Object.values(p.dias).reduce((x, y) => x + y, 0) + p.outros, sal = p.anterior + noMes; dias.forEach((d, i) => col[i] += (p.dias[d] || 0) + (p.fb?.[d] || 0)); tM += noMes; tS += sal;
      const celD = d => { const v = (p.dias[d] || 0) + (p.fb?.[d] || 0); return p.fb?.[d] ? (p.dias[d] ? hmBH(v) + ' (FB)' : 'FB') : hmBH(p.dias[d]); };
      planilha.push([u.nome, p.nome, h0(p.anterior), ...dias.map(celD), h0(noMes), h0(sal)]);
      return `<tr><th class="bhm-nome" scope="row"><span class="nm-av">${avc(p.nome, 'pq')}${esc(p.nome)}</span></th><td class="num"><span class="bhm-v ${cls(p.anterior)}">${h0(p.anterior)}</span></td>${dias.map(d => `<td class="${tipoDia(d)}">${p.fb?.[d] && !p.dias[d] ? `<span class="bhm-v bhm-fbv" title="Folga banco: ${hmBH(p.fb[d])}">FB</span>` : `<span class="bhm-v ${cls(p.dias[d])}">${hmBH(p.dias[d])}</span>${p.fb?.[d] ? `<small class="bhm-fb" title="Folga banco: ${hmBH(p.fb[d])}">FB</small>` : ''}`}</td>`).join('')}<td class="num"><b class="${cls(noMes)}">${h0(noMes)}</b></td><td class="num"><b class="bh-saldo ${cls(sal)}">${h0(sal)}</b></td></tr>`; });
    return `<table class="bhm"><thead><tr><th class="bhm-nome">Colaborador</th><th class="num">Saldo de antes</th>${dias.map(d => `<th class="bhm-d ${tipoDia(d)}">${+d.slice(8)}</th>`).join('')}<th class="num">No mês</th><th class="num">Saldo</th></tr></thead><tbody>${linhas.join('')}</tbody>
      <tfoot><tr><th class="bhm-nome" scope="row">Total do dia</th><td></td>${col.map((x, i) => `<td class="${tipoDia(dias[i])}"><b class="${cls(x)}">${hmBH(x)}</b></td>`).join('')}<td class="num"><b class="${cls(tM)}">${h0(tM)}</b></td><td class="num"><b class="${cls(tS)}">${h0(tS)}</b></td></tr></tfoot></table>`;
  };
  const corpo = uns.map((u, i) => `${uns.length > 1 ? `<h3 class="bhm-un">${esc(u.nome)}</h3>` : ''}<div class="bh-tab-wrap bhm-wrap">${tabela(u, dados[i])}</div>`).join('');
  el.innerHTML = `<div class="bh-topo"><button class="btn sec" id="bhVoltar">‹ Saldos</button>
      <div class="bhm-nav"><button type="button" class="btn sec" id="bhmAnt" aria-label="Anterior">‹</button><b>${titulo}</b><button type="button" class="btn sec" id="bhmProx" aria-label="Próximo">›</button></div>
      <div class="bhm-acoes"><button type="button" class="btn sec" id="bhmImp">Imprimir ou PDF</button><button type="button" class="btn sec" id="bhmXls">Baixar Excel</button>${conta?.papel === 'dono' ? '<button type="button" class="btn sec" id="bhmSheets">Google Planilhas</button>' : ''}</div></div>
    ${bhControles()}${chipsSetor()}
    <p class="dica" style="margin:0 0 10px">${bhModo === 'ano' ? 'Quanto cada pessoa fez em cada mês, e o saldo. Toque num mês para abrir a planilha dele.' : 'Todas as unidades juntas, só para ver. Para lançar horas, escolha uma unidade.'}</p>
    ${cabImpBanco(`${bhTodas ? 'Todas as unidades' : esc(atual.nome)} · ${titulo}`)}${corpo}`;
  $('#bhVoltar').onclick = () => { bhVista = 'resumo'; telaBanco(); };
  const anda = k => { if (bhModo === 'ano') bhMes = `${+ano + k}-${bhMes.slice(5)}`; else { const d = new Date(Date.UTC(a, m - 1 + k, 1)); bhMes = d.toISOString().slice(0, 7); } telaBancoVisao(); };
  $('#bhmAnt').onclick = () => anda(-1); $('#bhmProx').onclick = () => anda(1);
  $('#bhmImp').onclick = imprimeBanco;
  $('#bhmXls').onclick = () => {
    const cab = bhModo === 'ano' ? ['Unidade', 'Colaborador', 'Antes de ' + ano, ...MC, 'Saldo'] : ['Unidade', 'Colaborador', 'Saldo de antes', ...dias.map(d => String(+d.slice(8))), 'No mês', 'Saldo'];
    const tipos = bhModo === 'ano' ? [] : ['', '', '', ...dias.map(tipoDia), '', ''];
    baixar(xlsxTabela(`Banco de horas · ${bhTodas ? 'Todas as unidades' : atual.nome} · ${titulo}`, cab, planilha, tipos), `banco-de-horas-${bhModo === 'ano' ? ano : bhMes}${bhTodas ? '-todas' : ''}.xlsx`);
  };
  if ($('#bhmSheets')) $('#bhmSheets').onclick = () => folhaBancoSheets();
  $$('.bhm-irmes').forEach(b => b.onclick = () => { bhModo = 'mes'; bhTodas = false; bhMes = b.dataset.mes; telaBancoMes(); });
  ligaControles(); ligaChipsSetor(telaBancoVisao);
}
addEventListener('beforeunload', ev => { if (bhPendente) { bhSalvar && bhSalvar(); ev.preventDefault(); } });
async function telaBanco() {
  if (!atual) return ir('comecar');
  const el = $('#bhCorpo'), ed = podeEditar(), dono = conta.papel === 'dono';
  try { bhDados = await api(`/api/equipes/${atual.id}/banco`); } catch (e) { el.innerHTML = `<p class="erro-tx">${esc(e.message)}</p>`; return; }
  const {prazo} = bhDados, pessoas = bhDados.pessoas.filter(bhSetor);
  const alerta = p => p.vencidas > 0 ? `<span class="bh-alerta venc">${hBR(p.vencidas).replace('+', '')} passaram do prazo</span>`
    : p.vencendo > 0 ? `<span class="bh-alerta">${hBR(p.vencendo).replace('+', '')} vencem até ${br(p.vence_primeiro)}</span>` : '';
  if (bhVista === 'mes') return telaBancoMes();
  el.innerHTML = `<div class="bh-topo">${ed ? '<button class="btn cheio" id="bhLancar">Lançar horas</button>' : ''}<button class="btn sec" id="bhPlan">Planilha do mês</button>
      <p class="dica">Prazo para compensar ${ii('prazo')}: <b>${prazo} meses</b> (${prazo === 12 ? 'acordo ou convenção coletiva' : 'acordo individual por escrito'}).${dono ? ' <button type="button" class="link" id="bhPrazo">Mudar</button>' : ''}</p></div>
    ${chipsSetor()}
    ${pessoas.length ? `<div class="bh-tab-wrap"><table><thead><tr><th scope="col">Colaborador</th><th scope="col" class="num">Horas a mais</th><th scope="col" class="num">Horas a menos</th><th scope="col" class="num">Saldo ${ii('saldo')}</th><th scope="col">Situação</th></tr></thead><tbody>
      ${pessoas.map(p => `<tr><td><button type="button" class="bh-nome nm-av" data-bh="${p.id}">${avc(p.nome, 'pq')}<span>${esc(p.nome)}${cargoVisivel(p) ? `<small>${esc(cargoVisivel(p))}</small>` : ''}</span></button></td>
        <td class="num">${p.creditos ? hBR(p.creditos) : '—'}</td><td class="num">${p.debitos ? hBR(-p.debitos) : '—'}</td>
        <td class="num"><span class="bh-saldo ${p.saldo > 0 ? 'pos' : p.saldo < 0 ? 'neg' : ''}">${p.saldo ? hBR(p.saldo) : '0h'}</span>${p.depois ? `<small class="dica" style="display:block">${hBR(p.depois)} já marcado para depois (folga banco que ainda vai acontecer)</small>` : ''}${p.saldo > 0 && p.horas_dia ? `<small class="dica" style="display:block">≈ ${String(Math.floor(p.saldo / p.horas_dia * 10) / 10).replace('.', ',')} dia(s) de folga</small>` : ''}</td>
        <td>${alerta(p) || (p.saldo < 0 ? '<span class="dica">Deve horas</span>' : p.saldo > 0 ? '<span class="dica">Em dia</span>' : '<span class="dica">Sem saldo</span>')}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="vazio"><p>${bhDados.pessoas.length ? 'Ninguém deste setor no banco de horas.' : 'Cadastre os colaboradores para usar o banco de horas.'}</p></div>`}
    <p class="dica" style="margin-top:10px">O saldo vai até o fim deste mês, igual à Planilha do mês. Prestadores de serviço e cargos de confiança ficam fora do banco; para mudar, abra o cadastro da pessoa em Colaboradores.</p>
    <details class="cartao" style="margin-top:16px"><summary><b>Como funciona o banco de horas</b></summary>
      <p style="margin-top:10px">A hora extra pode virar folga em vez de ser paga, se houver acordo. Por acordo individual escrito, as horas precisam ser compensadas em até 6 meses; por acordo ou convenção coletiva, em até 1 ano (CLT, art. 59, §§ 2º e 5º). O que não for compensado no prazo é pago como hora extra, com o adicional.</p>
      <p>Para dar folga com as horas do banco, lance uma <b>folga de compensação</b>: a escala mostra a folga e o saldo desconta sozinho.</p></details>`;
  $$('#v-banco [data-bh]').forEach(b => b.onclick = () => folhaExtrato(+b.dataset.bh));
  ligaChipsSetor(telaBanco);
  if ($('#bhLancar')) $('#bhLancar').onclick = () => folhaBancoQuem();
  $('#bhPlan').onclick = () => { bhVista = 'mes'; telaBancoMes(); };
  if ($('#bhPrazo')) $('#bhPrazo').onclick = () => {
    folha(`<h2>Prazo para compensar</h2><div class="bh-tipos">
      <button data-pz="6" class="${prazo === 6 ? 'on' : ''}">6 meses<small>Acordo individual por escrito com cada colaborador</small></button>
      <button data-pz="12" class="${prazo === 12 ? 'on' : ''}">1 ano<small>Acordo coletivo ou convenção da categoria</small></button></div>`);
    $$('[data-pz]').forEach(b => b.onclick = async () => { try { await api('/api/empresa/banco', {method: 'PUT', body: {prazo: +b.dataset.pz}}); fechaFolha(); toast('Prazo salvo.'); telaBanco(); } catch (e) { toast(e.message); } });
  };
}
function folhaBancoQuem() {
  folha(`<h2>Lançar horas</h2><p class="dica" style="margin-top:4px">Escolha o colaborador.</p><div class="opcoes-grandes">${funcs.filter(noBanco).map(f => `<button data-quem="${f.id}" class="com-av">${avc(f.nome, 'pq')}${esc(f.nome)}${cargoVisivel(f) ? `<small>${esc(cargoVisivel(f))}</small>` : ''}</button>`).join('')}</div>`);
  $$('[data-quem]').forEach(b => b.onclick = () => folhaBancoTipo(+b.dataset.quem));
}
function folhaBancoTipo(fid) {
  const f = funcs.find(x => x.id === fid) || bhDados?.pessoas.find(x => x.id === fid), n1 = nomeCurto(f?.nome || '');
  folha(`<h2>Banco de horas de ${esc(n1)}</h2><div class="bh-tipos">
    <button data-bt="mais">Fez hora extra<small>Entra como crédito no banco</small></button>
    <button data-bt="menos">Chegou atrasado ou saiu mais cedo<small>Desconta do banco</small></button>
    <button data-bt="folga">Folga de compensação<small>Dá a folga na escala e desconta as horas do dia</small></button></div>`);
  $$('[data-bt]').forEach(b => b.onclick = () => {
    if (b.dataset.bt === 'folga') return folhaDatas(fid, f.nome, 'folga_extra', hojeIso(), true);
    const menos = b.dataset.bt === 'menos';
    folha(`<h2>${menos ? 'Horas a menos' : 'Hora extra'} de ${esc(n1)}</h2>
      <div class="lado"><div><label for="bhDia">Dia</label><input id="bhDia" type="date" value="${hojeIso()}"></div>
      <div><label for="bhH">Horas</label><input id="bhH" inputmode="decimal" placeholder="Ex.: 2 ou 1,5"></div></div>
      <label for="bhObs">Motivo (opcional)</label><input id="bhObs" maxlength="200" placeholder="${menos ? 'Ex.: consulta médica' : 'Ex.: inventário'}">
      <p class="erro" id="bhErro"></p><button class="btn cheio" id="bhSalvar">Salvar</button>`);
    $('#bhSalvar').onclick = () => {
      const h = Math.abs(parseFloat(String($('#bhH').value).replace(',', '.')));
      if (!h) { $('#bhErro').textContent = 'Informe as horas.'; return; }
      salvaOcorrencia({funcionario_id: fid, tipo: 'banco_horas', inicio: $('#bhDia').value, fim: $('#bhDia').value, horas: menos ? -h : h, obs: $('#bhObs').value}, `${menos ? 'Desconto' : 'Hora extra'} de ${n1} lançado.`, $('#bhErro'));
    };
  });
}
function folhaExtrato(fid) {
  const p = bhDados?.pessoas.find(x => x.id === fid); if (!p) return;
  const ed = podeEditar();
  folha(`<h2 class="h-av">${avc(p.nome)}${esc(p.nome)}</h2><p class="dica" style="margin-top:4px">Saldo: <b class="bh-saldo ${p.saldo > 0 ? 'pos' : p.saldo < 0 ? 'neg' : ''}">${p.saldo ? hBR(p.saldo) : '0h'}</b>${p.vence_primeiro ? ` · horas mais antigas vencem em ${br(p.vence_primeiro)}` : ''}</p>
    ${ed ? `<button class="btn cheio" style="margin-top:12px" id="exLancar">Lançar horas para ${esc(nomeCurto(p.nome))}</button>` : ''}
    ${p.lancamentos.length ? `<ul class="bh-extrato">${p.lancamentos.map(l => `<li><span><b>${br(l.data)}</b> · ${esc(l.obs || (l.horas > 0 ? 'Hora extra' : 'Horas a menos'))}<small>${l.por ? 'Lançado por ' + esc(l.por) : ''}</small></span>
      <b class="bh-saldo ${l.horas > 0 ? 'pos' : 'neg'}">${hBR(l.horas)}</b>${ed && !l.vinculo ? `<button type="button" class="btn-mini" data-apaga="${l.id}" aria-label="Apagar lançamento de ${br(l.data)}">Apagar</button>` : ''}</li>`).join('')}</ul>`
      : '<p class="dica" style="margin-top:12px">Nenhum lançamento ainda.</p>'}
    ${p.lancamentos.some(l => l.vinculo) ? '<p class="dica">Para desfazer um desconto de folga de compensação, apague a folga em Ausências.</p>' : ''}`);
  if ($('#exLancar')) $('#exLancar').onclick = () => folhaBancoTipo(fid);
  $$('[data-apaga]').forEach(b => b.onclick = async () => { try { await api(`/api/ocorrencias/${b.dataset.apaga}`, {method: 'DELETE'}); fechaFolha(); toast('Lançamento apagado.'); telaBanco(); } catch (e) { toast(e.message); } });
}

// ================= equipe =================
function telaPessoas() {
  if (!atual) return ir('comecar');
  const fs = funcoesDaUnidade();
  $('#pesSub').textContent = `${plural(funcs.length, 'colaborador', 'colaboradores')} em ${atual.nome}. Toque em um colaborador para editar nome, função ou folga fixa.`;
  const pedeSexo = jor?.etapa === 'sexo' && atual.abertos?.[6];
  const linha = f => `<li data-fid="${f.id}">${avc(f.nome)}<div><b>${esc(f.nome)}${escudo(f)}</b><small>${[f.cargo && !cargoVisivel(f) ? f.cargo + ' · toque para identificar' : f.cargo, (atual.turnos || []).find(t => t.id === f.turno) ? 'turno ' + (atual.turnos.find(t => t.id === f.turno).nome) + ' ' + atual.turnos.find(t => t.id === f.turno).inicio + '–' + atual.turnos.find(t => t.id === f.turno).fim : '', Escala.ehCiclo(f.regime) ? Escala.CICLOS[f.regime].curto : '', !Escala.ehCiclo(f.regime) && (f.fds_alterna === 0 || f.fds_alterna === 1) && atual.abertos[5] && atual.abertos[6] ? 'reveza sáb/dom' : '', f.folga_fixa.length ? 'folga fixa ' + f.folga_fixa.map(d => DIAS[d]).join(' e ') + (f.folga_alterna?.dias?.length ? ', reveza com ' + f.folga_alterna.dias.map(d => DIAS[d]).join(' e ') : '') : '', (f.folga_pref || []).length ? 'prefere ' + f.folga_pref.map(d => DIAS[d]).join(' e ') : '', (f.dias_semana || 5) !== 5 ? (f.dias_semana || 5) + ' dias por semana' : '', Escala.ehCiclo(f.regime) ? 'média de ' + fmtH(horasDiaPessoa(f) * 7 * Escala.CICLOS[f.regime].trab / Escala.CICLOS[f.regime].ciclo) + ' por semana' : fmtH(horasSemanaPessoa(f)) + ' por semana', pedeSexo && !f.sexo ? 'falta informar o sexo' : ''].filter(Boolean).map(esc).join(' · ') || (fs.length ? 'Toque para escolher a função' : '')}</small></div><span class="seta">›</span></li>`;
  // com setores: um bloco por setor (e "Sem setor" no fim)
  const blocos = setoresU.length ? [...setoresU.map(s => [s.nome, funcs.filter(f => f.setor_id === s.id)]), ['Sem setor', funcs.filter(f => !setoresU.some(s => s.id === f.setor_id))]].filter(([, l]) => l.length) : [[null, funcs]];
  $('#listaP').innerHTML = funcs.length ? blocos.map(([t, l]) => (t ? `<li class="lista-sec" aria-hidden="true">${esc(t)} <em>${l.length}</em></li>` : '') + l.map(linha).join('')).join('')
    + (setoresU.length || !podeEditar() ? '' : '<li class="lista-sec-link"><button type="button" class="link" data-ir="setores">Dividir em setores (opcional)</button></li>')
    : '<li class="lista-vazia"><b>Nenhum colaborador ainda</b><span class="dica">Escreva o primeiro nome no campo acima.</span></li>';
  $$('[data-fid]').forEach(li => li.onclick = () => folhaFunc(funcs.find(x => x.id === +li.dataset.fid)));
}
$('#formAdd').onsubmit = async e => {
  e.preventDefault();
  const nome = $('#addNome').value.trim(); if (!nome) return $('#addNome').focus();
  try {
    const [novo] = await api(`/api/equipes/${atual.id}/funcionarios`, {method: 'POST', body: [{nome, cargo: ''}]});
    $('#addNome').value = ''; funcs = await api(`/api/equipes/${atual.id}/funcionarios`); telaPessoas();
    toast(`${nomeCurto(nome)} entrou na equipe. Aparece na escala a partir de ${br(soma(segundaDe(hojeIso()), 7))}. Para incluir já nesta semana, abra a escala: o aviso azul do topo tem o botão "Refazer semana".`, async () => {
      await api(`/api/funcionarios/${novo.id}`, {method: 'DELETE'}); funcs = funcs.filter(x => x.id !== novo.id); semana = null; telaPessoas();
    });
  } catch (err) { toast(err.message); }
};
function folhaFunc(f) {
  const fs = funcoesDaUnidade(), fixa = [...f.folga_fixa], alt = [...(f.folga_alterna?.dias || [])];
  const segAlt = segundaDe(hojeIso()), altNesta = f.folga_alterna ? ((Escala.semanaAbs(segAlt) + (+f.folga_alterna.par || 0)) % 2 + 2) % 2 === 1 : false;
  folha(`<h2 class="h-av">${avc(f.nome)}${esc(f.nome)}</h2>
    <label for="efNome">Nome</label><input id="efNome" value="${esc(f.nome)}">
    <label for="efCargo">Função</label>${fs.length ? `<select id="efCargo"><option value="">—</option>${[...new Set([...fs, f.cargo].filter(Boolean))].map(x => `<option ${x === f.cargo ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` : `<input id="efCargo" value="${esc(f.cargo || '')}" placeholder="Ex.: Atendente">`}
    ${(atual.turnos || []).length ? `<label for="efTurno">Turno ${ii('turnos')}</label><select id="efTurno"><option value="">Sem turno (horário próprio)</option>${atual.turnos.map(t => `<option value="${esc(t.id)}" ${t.id === f.turno ? 'selected' : ''}>${esc(t.nome)} · ${esc(t.inicio)}–${esc(t.fim)}</option>`).join('')}</select>` : ''}
    ${setoresU.length ? `<label for="efSetor">Setor</label><select id="efSetor"><option value="">Sem setor</option>${setoresU.map(s => `<option value="${s.id}" ${s.id === f.setor_id ? 'selected' : ''}>${esc(s.nome)}</option>`).join('')}</select>` : `<label>Setor</label><p class="dica" style="margin:4px 0 0">Esta unidade ainda não tem setores. <button type="button" class="link" data-ir="setores">Criar setores</button></p>`}
    <label for="efSexo">Sexo</label><select id="efSexo"><option value="">Não informar</option><option value="F" ${f.sexo === 'F' ? 'selected' : ''}>Feminino</option><option value="M" ${f.sexo === 'M' ? 'selected' : ''}>Masculino</option></select>
    <p class="dica" style="margin-top:4px">Usado só para o revezamento de domingo previsto em lei.</p>
    <label for="efRegime">Jornada ${ii('jornada')}</label><select id="efRegime"><option value="5x2">5x2 (2 folgas na semana)</option>${Object.entries(Escala.CICLOS).map(([k, c]) => `<option value="${k}" ${f.regime === k ? 'selected' : ''}>${c.nome}</option>`).join('')}</select><p class="dica" id="efRegDica" ${Escala.ehCiclo(f.regime) ? 'hidden' : ''}>Não precisa de data de início: a troca é automática. Até 15/12/2026 a escala sai em 6x1 (1 folga) e a partir de 16/12/2026 em 5x2 (2 folgas).</p>
    <div id="efPlantaoBox" ${Escala.ehCiclo(f.regime) ? '' : 'hidden'}><label for="efPlantao" id="efPlantaoRot">${Escala.ehPlantao(f.regime) || !Escala.ehCiclo(f.regime) ? 'Dia de um plantão' : 'Primeiro dia de trabalho do ciclo'}</label><input id="efPlantao" type="date" value="${f.plantao_inicio ? String(f.plantao_inicio).slice(0, 10) : plantaoSugerido(f)}">
      <p class="dica" style="margin-top:4px" id="efCicloDica"></p><p class="dica" id="efPlantaoPar" style="margin-top:4px"></p></div>
    <div class="lado"><div><label for="efEnt">Entrada</label><input id="efEnt" type="time" value="${esc(f.entrada || '')}"></div><div><label for="efSai">Saída</label><input id="efSai" type="time" value="${esc(f.saida || '')}"></div></div>
    <label for="efAlm">Almoço (intervalo)</label><select id="efAlm">${opcoesAlmoco(f.intervalo_min)}</select>
    <div id="efDifBox" ${Escala.ehCiclo(f.regime) ? 'hidden' : ''}><label>Dias com horário diferente ${ii('horaDif')}</label>
      <p class="dica" style="margin:2px 0 6px">Ex.: no sábado sai às 12:00. Toque no dia.</p>
      <div class="dias-chip" id="efDif"></div><div id="efDifHoras"></div></div>
    <p class="dica" id="efJornada" style="margin-top:4px" aria-live="polite"></p>
    <div id="efSoFdsBox" ${Escala.ehCiclo(f.regime) ? 'hidden' : ''}><label class="ck" style="margin-top:12px"><input type="checkbox" id="efSoFds" ${f.so_fds ? 'checked' : ''}> Trabalha só no fim de semana e nos feriados ${ii('soFds')}</label>
      <p class="dica" style="margin-top:4px">Para o plantonista de sábado, domingo e feriado: entra sozinho nesses dias e folga nos outros.</p></div>
    <div id="efFixaBox" ${Escala.ehCiclo(f.regime) || f.so_fds ? 'hidden' : ''}><label>Folga fixa (só se vocês combinaram) ${ii('folgaFixa')}</label><div class="dias-chip" id="efFixa"></div>
      <label class="ck" style="margin-top:10px"><input type="checkbox" id="efAltOn" ${alt.length ? 'checked' : ''}> Reveza com outra folga, semana sim, semana não ${ii('folgaAlterna')}</label>
      <div id="efAltDet" ${alt.length ? '' : 'hidden'}><label>Na outra semana, folga em</label><div class="dias-chip" id="efAlt"></div>
        <label for="efAltPar">Nesta semana (${br(segAlt).slice(0, 5)} a ${br(soma(segAlt, 6)).slice(0, 5)}), folga</label>
        <select id="efAltPar"><option value="fixa" ${altNesta ? '' : 'selected'}>nos dias da folga fixa</option><option value="outra" ${altNesta ? 'selected' : ''}>nos dias da outra semana</option></select></div></div>
    ${atual.abertos[5] && atual.abertos[6] ? (() => { const sg = segundaDe(hojeIso()), at = f.fds_alterna === 0 || f.fds_alterna === 1 ? Escala.folgaFdsNa(f.fds_alterna, sg) : null;
      return `<div id="efFdsBox" ${Escala.ehCiclo(f.regime) || f.so_fds ? 'hidden' : ''}><label for="efFds">Sábado e domingo ${ii('fds')}</label><select id="efFds"><option value="">A escala decide</option>
        <option value="5" ${at === 5 ? 'selected' : ''}>Revezar: folga no sábado ${br(soma(sg, 5)).slice(0, 5)} e trabalha no domingo</option>
        <option value="6" ${at === 6 ? 'selected' : ''}>Revezar: folga no domingo ${br(soma(sg, 6)).slice(0, 5)} e trabalha no sábado</option></select>
        <p class="dica" style="margin-top:4px">Revezar: todo fim de semana folga num dia e trabalha no outro, alternando sozinho a cada semana. A outra folga cai num dia de semana (a folga fixa, se tiver).</p></div>`; })() : ''}
    <label class="ck" style="margin-top:14px"><input type="checkbox" id="efFeriado" ${f.sem_feriado ? '' : 'checked'}> Trabalha nos feriados ${ii('feriadoPessoa')}</label>
    <p class="dica" style="margin-top:4px">Desmarcado: nos feriados em que a unidade abre, ${esc(nomeCurto(f.nome || 'a pessoa'))} folga e continua com as folgas da semana.</p>
    <div id="efPrefBox" ${Escala.ehCiclo(f.regime) || f.so_fds ? 'hidden' : ''}><label>Dias de preferência (prefiro folgar — não é garantido) ${ii('preferencia')}</label><div class="dias-chip" id="efPref"></div>
      <p class="dica" style="margin-top:4px">A escala tenta dar a folga nestes dias, mas a folga fixa e a lei do domingo passam na frente.</p></div>
    <div id="efDiasBox" ${Escala.ehCiclo(f.regime) || f.so_fds ? 'hidden' : ''}><label for="efDias">Dias de trabalho por semana ${ii('diasSemana')}</label><select id="efDias">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${n === (f.dias_semana || 5) ? 'selected' : ''} ${n === 6 && !f.confianca && !f.prestador ? 'hidden disabled' : ''}>${n} ${n === 1 ? 'dia' : 'dias'}</option>`).join('')}</select></div>
    <label class="ck" style="margin-top:12px"><input type="checkbox" id="efConf" ${f.confianca ? 'checked' : ''}> Cargo de confiança (gerente) ${ii('confianca')}</label>
    <p class="dica" style="margin-top:4px">Fora do controle de jornada: pode trabalhar até 6 dias, com 1 dia de descanso na semana.</p>
    <label class="ck" style="margin-top:12px"><input type="checkbox" id="efPrest" ${f.prestador ? 'checked' : ''}> Prestador de serviço (não é CLT) ${ii('prestador')}</label>
    <p class="dica" style="margin-top:4px">Autônomo ou PJ, como o médico ou o veterinário terceirizado: pode trabalhar até 6 dias, fora da conta de horas.</p>
    <label class="ck" style="margin-top:12px"><input type="checkbox" id="efBanco" ${(f.fora_banco ?? (f.prestador || f.confianca)) ? '' : 'checked'}> Entra no banco de horas ${ii('foraBanco')}</label>
    <p class="dica" style="margin-top:4px">Desmarque para tirar a pessoa da planilha do banco de horas (ex.: veterinário ou médico prestador).</p>
    <label class="ck" style="margin-top:12px"><input type="checkbox" id="efUltimo" ${f.por_ultimo ? 'checked' : ''}> Mostrar por último na escala ${ii('ultimo')}</label>
    <p class="dica" style="margin-top:4px">Para quem fica de fora da ordem alfabética, como o gerente ou o dono.</p>
    <details style="margin-top:14px"><summary class="link">Mais dados (para a contabilidade)</summary>
      <label for="efMat">Matrícula</label><input id="efMat" value="${esc(f.matricula || '')}">
      <div class="lado"><div><label for="efAdm">Admissão</label><input id="efAdm" type="date" value="${f.admissao ? String(f.admissao).slice(0, 10) : ''}"></div><div><label for="efTel">WhatsApp</label><input id="efTel" inputmode="tel" value="${esc(f.telefone || '')}"></div></div>
    </details>
    <p class="erro" id="efErro"></p>
    <button class="btn cheio" id="efSalvar">Salvar</button>
    <button class="btn cheio sec" id="efMover" style="margin-top:8px">Mover para outra unidade ou empresa</button>
    <button class="btn cheio perigo" id="efTirar" style="margin-top:8px">Tirar ${esc(nomeCurto(f.nome))} da equipe</button>`);
  const pref = [...(f.folga_pref || [])];
  // dias com horário diferente: {d: {entrada, saida}}
  const difs = JSON.parse(JSON.stringify(f.horarios_dia || {}));
  const pintaDif = () => {
    $('#efDif').innerHTML = DIAS.map((d, i) => `<button type="button" data-d="${i}" class="${difs[i] ? 'on' : ''}" ${atual.abertos[i] ? '' : 'disabled title="A unidade fecha neste dia"'}>${d}</button>`).join('');
    $('#efDifHoras').innerHTML = Object.keys(difs).sort().map(d => `<div class="dif-lin"><b>${DIA_LONGO[d]}</b><div class="lado"><div><label for="efDE${d}">Entrada</label><input id="efDE${d}" type="time" value="${esc(difs[d].entrada || '')}"></div>
      <div><label for="efDS${d}">Saída</label><input id="efDS${d}" type="time" value="${esc(difs[d].saida || '')}"></div></div></div>`).join('');
    $$('#efDif button').forEach(b => b.onclick = () => { const d = +b.dataset.d; if (difs[d]) delete difs[d]; else difs[d] = {entrada: $('#efEnt').value || atual.abre || '08:00', saida: $('#efSai').value || atual.fecha || '17:00'}; pintaDif(); contaJornada(); });
    Object.keys(difs).forEach(d => { $('#efDE' + d).oninput = () => { difs[d].entrada = $('#efDE' + d).value; contaJornada(); }; $('#efDS' + d).oninput = () => { difs[d].saida = $('#efDS' + d).value; contaJornada(); }; });
  };
  const chips = () => {
    // B5: dia em que a unidade fecha não pode ser folga fixa nem preferida — a pessoa já folga ali
    const btn = (d, i, on) => `<button type="button" data-d="${i}" class="${on ? 'on' : ''}" ${atual.abertos[i] ? '' : 'disabled title="A unidade fecha neste dia"'}>${d}</button>`;
    $('#efFixa').innerHTML = DIAS.map((d, i) => btn(d, i, fixa.includes(i))).join('');
    $$('#efFixa button').forEach(b => b.onclick = () => { const d = +b.dataset.d, i = fixa.indexOf(d); if (i >= 0) fixa.splice(i, 1); else { if (fixa.length >= 2) fixa.shift(); fixa.push(d); const pi = pref.indexOf(d); if (pi >= 0) pref.splice(pi, 1); } chips(); });
    $('#efAlt').innerHTML = DIAS.map((d, i) => btn(d, i, alt.includes(i))).join('');
    $$('#efAlt button').forEach(b => b.onclick = () => { const d = +b.dataset.d, i = alt.indexOf(d); if (i >= 0) alt.splice(i, 1); else { if (alt.length >= 2) alt.shift(); alt.push(d); } chips(); });
    $('#efPref').innerHTML = DIAS.map((d, i) => btn(d, i, pref.includes(i))).join('');
    $$('#efPref button').forEach(b => b.onclick = () => { const d = +b.dataset.d, i = pref.indexOf(d); if (i >= 0) pref.splice(i, 1); else { const fi = fixa.indexOf(d); if (fi >= 0) fixa.splice(fi, 1); pref.push(d); } chips(); });
  };
  chips();
  $('#efAltOn').onchange = () => { $('#efAltDet').hidden = !$('#efAltOn').checked; };
  // quem já está no 12x36 nos mesmos dias: dois plantonistas no mesmo dia deixam o outro dia descoberto
  const parPlantao = () => { const d = $('#efPlantao').value, r = $('#efRegime').value; const iguais = d && Escala.ehCiclo(r) ? colegas12x36(f, r).filter(c => mesmoPlantao(c.plantao_inicio, d, r)) : [];
    $('#efPlantaoPar').innerHTML = iguais.length ? `Plantão nos mesmos dias de ${esc(iguais.map(c => nomeCurto(c.nome)).join(' e '))}. Para revezar, comece em outro dia. <button type="button" class="link" id="efAlterna">Revezar</button>` : '';
    if ($('#efAlterna')) $('#efAlterna').onclick = () => { $('#efPlantao').value = plantaoSugerido(f, r); parPlantao(); }; };
  $('#efPlantao').oninput = parPlantao; parPlantao();
  // horas do dia e da semana com o almoço: avisa, não impede salvar (o app conta dias, não horas)
  const contaJornada = () => {
    const ent = $('#efEnt').value, sai = $('#efSai').value, alm = $('#efAlm').value;
    if (!ent || !sai || Escala.ehCiclo($('#efRegime').value)) { $('#efJornada').innerHTML = ''; return; }
    // com dias de horário diferente, a semana conta os dias mais longos que a pessoa pode trabalhar (o pior caso)
    const intv = alm ? +alm : 0, nDias = +$('#efDias')?.value || f.dias_semana || 5;
    // dia curto (até 6h, ex.: sábado 08:00–12:00) não tem o almoço de 1h: até 4h sem intervalo, de 4h a 6h 15 min (CLT, art. 71)
    const minDoDia = (e2, s2) => { let b = minDe(s2) - minDe(e2); if (b <= 0) b += 1440; return Math.max(0, b - (b <= 360 ? Math.min(intv, b > 240 ? 15 : 0) : intv)); };
    const base = minDoDia(ent, sai), ok = Object.entries(difs).filter(([, x]) => x.entrada && x.saida);
    const porDia = DIAS.map((_, d) => !atual.abertos[d] ? null : difs[d]?.entrada && difs[d]?.saida ? minDoDia(difs[d].entrada, difs[d].saida) : base).filter(x => x != null).sort((a, b) => b - a);
    const j = jornadaDe({entrada: ent, saida: sai, intervalo: intv, dias: nDias, ...(ok.length && {semanaMin: porDia.slice(0, nDias).reduce((a, b) => a + b, 0)})});
    const livre = $('#efConf')?.checked || $('#efPrest')?.checked;
    const longo = livre ? [] : ok.filter(([, x]) => minDoDia(x.entrada, x.saida) > 600).map(([d]) => DIA_LONGO[d]);
    // cargo de confiança: fora do controle de jornada (CLT, art. 62, II), mostra as horas sem os avisos
    if ($('#efConf')?.checked) { j.bloqueia = []; j.avisa = ['Cargo de confiança: fora do controle de jornada (CLT, art. 62, II).']; }
    else if ($('#efPrest')?.checked) { j.bloqueia = []; j.avisa = ['Prestador de serviço: fora da conta de horas da CLT.']; }
    const msgs = [...j.bloqueia, ...(longo.length ? [`${longo.join(' e ')}: passa de 10h no dia (CLT, art. 59).`] : []), ...j.avisa];
    const extra = ok.map(([d, x]) => `${DIAS[d]} ${Escala.hm(minDoDia(x.entrada, x.saida) / 60)}`).join(' · ');
    $('#efJornada').innerHTML = `<b>${Escala.hm(j.dia / 60)} por dia${extra ? ' · ' + esc(extra) : ''} · ${ok.length ? 'até ' : ''}${Escala.hm(j.semana)} por semana</b>${alm ? '' : ' (sem almoço informado)'}${msgs.length ? `<br><span class="${j.bloqueia.length || longo.length ? 'erro-tx' : ''}">${esc(msgs.join(' '))}</span>` : ''}`;
  };
  const seisDias = () => { const c = $('#efConf').checked || $('#efPrest').checked, o6 = $('#efDias option[value="6"]');
    if (o6) { o6.hidden = !c; o6.disabled = !c; if (c && $('#efDias').value === '5') $('#efDias').value = '6'; if (!c && $('#efDias').value === '6') $('#efDias').value = '5'; } contaJornada(); };
  $('#efConf').addEventListener('change', seisDias); $('#efPrest').addEventListener('change', seisDias);
  // só fim de semana e feriado: a escala já decide os dias; some o que não vale para essa pessoa
  const soFdsVis = () => { const so = $('#efSoFds').checked && !Escala.ehCiclo($('#efRegime').value); ['#efFixaBox', '#efPrefBox', '#efDiasBox', '#efFdsBox'].forEach(k => { if ($(k)) $(k).hidden = so || Escala.ehCiclo($('#efRegime').value); }); if (so) $('#efFeriado').checked = true; };
  $('#efSoFds').addEventListener('change', soFdsVis);
  ['#efEnt', '#efSai', '#efAlm', '#efDias'].forEach(k => { if (!$(k)) return; $(k).addEventListener('input', contaJornada); $(k).addEventListener('change', contaJornada); }); $('#efRegime').addEventListener('change', contaJornada); pintaDif(); contaJornada();
  const dicaCiclo = () => { const r = $('#efRegime').value, c = Escala.CICLOS[r]; $('#efPlantaoRot').textContent = Escala.ehPlantao(r) ? 'Dia de um plantão' : 'Primeiro dia de trabalho do ciclo';
    if (!c) { $('#efCicloDica').textContent = ''; return; }
    const med = Escala.mediaSemanal(r, +atual?.horas_dia || 8), lim = Escala.limiteSemanal(hojeIso());
    $('#efCicloDica').textContent = (r === '12x36' ? 'A escala segue dia sim, dia não a partir dessa data. A 12x36 já compensa domingo e feriado (CLT, art. 59-A).'
      : `${c.nome}, contado dessa data. Precisa estar no acordo ou na convenção coletiva da categoria.`)
      + ` Dá ${Escala.hm(med)} por semana na média${med > lim + 1e-9 ? `, acima de ${lim}h: só vale se a convenção coletiva autorizar. Confirme com o contador.` : '.'}`; };
  dicaCiclo();
  if ($('#efTurno')) $('#efTurno').onchange = () => { const t = (atual.turnos || []).find(x => x.id === $('#efTurno').value); if (t) { $('#efEnt').value = t.inicio; $('#efSai').value = t.fim; } };
  $('#efRegime').onchange = () => { dicaCiclo(); const p = Escala.ehCiclo($('#efRegime').value); $('#efRegDica').hidden = p; $('#efPlantaoBox').hidden = !p; $('#efFixaBox').hidden = p; $('#efDifBox').hidden = p; $('#efPrefBox').hidden = p; $('#efDiasBox').hidden = p; if ($('#efFdsBox')) $('#efFdsBox').hidden = p; $('#efSoFdsBox').hidden = p; soFdsVis(); parPlantao(); };
  // banco de horas: sem escolha da pessoa, segue o automático (prestador e cargo de confiança ficam fora)
  let bancoMexeu = f.fora_banco != null;
  $('#efBanco').onchange = () => { bancoMexeu = true; };
  [$('#efConf'), $('#efPrest')].forEach(c => c.addEventListener('change', () => { if (!bancoMexeu) $('#efBanco').checked = !($('#efConf').checked || $('#efPrest').checked); }));
  $('#efSalvar').onclick = async () => {
    const regime = $('#efRegime').value;
    const ciclo = Escala.ehCiclo(regime);
    const body = {regime, plantao_inicio: ciclo ? $('#efPlantao').value || hojeIso() : null, nome: $('#efNome').value, cargo: $('#efCargo').value, matricula: $('#efMat').value, admissao: $('#efAdm').value, telefone: $('#efTel').value, folga_fixa: ciclo ? [] : fixa, folga_alterna: ciclo || !$('#efAltOn').checked || !fixa.length || !alt.filter(d => !fixa.includes(d)).length ? null : {dias: alt.filter(d => !fixa.includes(d)), par: ((($('#efAltPar').value === 'outra' ? 1 : 0) - Escala.semanaAbs(segAlt)) % 2 + 2) % 2},
      folga_pref: ciclo ? [] : pref, dias_semana: ciclo ? (f.dias_semana || 5) : (+$('#efDias').value || 5),
      sem_feriado: !$('#efFeriado').checked && !(!ciclo && $('#efSoFds').checked), confianca: !ciclo && $('#efConf').checked,
      prestador: !ciclo && $('#efPrest').checked, so_fds: !ciclo && $('#efSoFds').checked,
      ...($('#efFds') && {fds_alterna: ciclo || !$('#efFds').value ? null : Escala.fdsPara(segundaDe(hojeIso()), +$('#efFds').value)}),
      fora_banco: bancoMexeu ? !$('#efBanco').checked : null, por_ultimo: $('#efUltimo').checked, sexo: $('#efSexo').value || null, entrada: $('#efEnt').value || null, saida: $('#efSai').value || null, intervalo_min: $('#efAlm').value === '' ? null : +$('#efAlm').value,
      horarios_dia: ciclo ? null : Object.fromEntries(Object.entries(difs).filter(([, x]) => x.entrada && x.saida))};
    // quem já trabalha com a escala publicada: mudar horário ou folga fixa pede cuidado (CLT, art. 468). No primeiro cadastro, não avisa.
    const mudou = ('fds_alterna' in body && (f.fds_alterna ?? null) !== body.fds_alterna) || (f.entrada && body.entrada !== f.entrada) || (f.saida && body.saida !== f.saida) || !!f.confianca !== body.confianca || !!f.prestador !== body.prestador || !!f.so_fds !== body.so_fds || JSON.stringify(f.horarios_dia || {}) !== JSON.stringify(body.horarios_dia || {}) || [...f.folga_fixa].sort().join() !== [...body.folga_fixa].sort().join() || JSON.stringify(f.folga_alterna || null) !== JSON.stringify(body.folga_alterna)
      || [...(f.folga_pref || [])].sort().join() !== [...body.folga_pref].sort().join() || (f.dias_semana || 5) !== body.dias_semana
      || (f.regime || '5x2') !== regime || (ciclo && String(f.plantao_inicio || '').slice(0, 10) !== body.plantao_inicio);
    if (mudou && atual.publicada && !await avisoArt468()) return;
    const setorNovo = $('#efSetor') ? +$('#efSetor').value || null : f.setor_id ?? null, setorAntes = f.setor_id ?? null;
    const turnoNovo = $('#efTurno') ? $('#efTurno').value || null : f.turno ?? null, turnoAntes = f.turno ?? null;
    try {
      await api(`/api/funcionarios/${f.id}`, {method: 'PUT', body});
      if (turnoNovo !== turnoAntes) { await api(`/api/funcionarios/${f.id}/turno`, {method: 'PUT', body: {turno_id: turnoNovo}}); semana = null; semsMes = null; }
      if (!!f.por_ultimo !== body.por_ultimo) { semana = null; semsMes = null; }
      if (setorNovo !== setorAntes) { await api(`/api/funcionarios/${f.id}/setor`, {method: 'PUT', body: {setor_id: setorNovo}}); await carregaSetores(); semana = null; }
      fechaFolha(); funcs = await api(`/api/equipes/${atual.id}/funcionarios`); telaPessoas();
      // M4: setor e folga podem mudar no mesmo salvar — os dois avisos aparecem, num só toast.
      const avisos = [];
      if (setorNovo !== setorAntes) avisos.push(`${nomeCurto(body.nome)} mudou de setor.`);
      // 12x36: o plantão é dia sim, dia não a partir da data do cadastro. Mudou a jornada ou o dia do plantão?
      // Refaz já a partir da semana em curso, senão a escala aberta continua no desenho antigo.
      const mudouFds = ('fds_alterna' in body && (f.fds_alterna ?? null) !== body.fds_alterna) || !!f.sem_feriado !== body.sem_feriado;
      const mudou12 = (f.regime || '5x2') !== regime || (ciclo && String(f.plantao_inicio || '').slice(0, 10) !== body.plantao_inicio) || mudouFds;
      if (mudou12) {
        try {
          const r = await api(`/api/equipes/${atual.id}/refazer`, {method: 'POST', body: {de: hojeIso(), ate: soma(hojeIso(), 34), atual: true}});
          semana = null; semsMes = null;
          avisos.push(r.refeito ? `A escala de ${nomeCurto(body.nome)} foi refeita a partir desta semana.` : (r.aviso || 'Salvo.'));
        } catch (e) { avisos.push(e.message); }
      }
      if ([...f.folga_fixa].sort().join() !== [...body.folga_fixa].sort().join() || [...(f.folga_pref || [])].sort().join() !== [...body.folga_pref].sort().join() || (f.dias_semana || 5) !== body.dias_semana) {
        // refaz já as semanas que vêm (a semana em curso fica como está: a equipe pode já estar seguindo ela)
        let ok = false;
        try { const r = await api(`/api/equipes/${atual.id}/refazer`, {method: 'POST', body: {de: hojeIso(), ate: soma(hojeIso(), 42)}}); ok = !!r.refeito; } catch {}
        semana = null; semsMes = null;
        avisos.push(`${ok ? 'A folga nova já está na escala a partir da semana que vem.' : 'A folga nova entra nas próximas semanas.'} Esta semana continua igual: para mudar ela também, abra a Escala, toque no nome da pessoa e troque a folga.`);
      }
      if (avisos.length) toast(avisos.join(' '), setorNovo !== setorAntes ? async () => {
        await api(`/api/funcionarios/${f.id}/setor`, {method: 'PUT', body: {setor_id: setorAntes}}); await carregaSetores(); semana = null; funcs = await api(`/api/equipes/${atual.id}/funcionarios`); telaPessoas();
      } : undefined);
      else toast('Salvo.');
    } catch (err) { if ($('#efErro')) $('#efErro').textContent = err.message; else toast(err.message); }
  };
  $('#efMover').onclick = () => folhaMover(f);
  $('#efTirar').onclick = async () => {
    try {
      await api(`/api/funcionarios/${f.id}`, {method: 'DELETE'}); fechaFolha(); funcs = funcs.filter(x => x.id !== f.id); semana = null; telaPessoas();
      toast(`${nomeCurto(f.nome)} saiu da equipe.`, async () => { await api(`/api/funcionarios/${f.id}/reativar`, {method: 'POST'}); funcs = await api(`/api/equipes/${atual.id}/funcionarios`); semana = null; telaPessoas(); });
    } catch (err) { $('#efErro').textContent = err.message; }
  };
}

// mover o colaborador para outra unidade (ou outra empresa da mesma conta): leva o cadastro, as ausências e o banco de horas
async function folhaMover(f) {
  const n1 = nomeCurto(f.nome);
  let ds;
  try { ds = await api(`/api/funcionarios/${f.id}/destinos`); } catch (err) { toast(err.message); return; }
  if (!ds.length) {
    folha(`<h2>Mover ${esc(n1)}</h2><p style="margin-top:8px">Você ainda não tem outra unidade.</p>
      <div class="opcoes-grandes" style="margin-top:12px"><button data-ir="unidades">Criar outra unidade<small>Menu → Configurações → Unidades e empresas</small></button></div>`);
    return;
  }
  const grupos = [...new Set(ds.map(d => d.empresa))];
  folha(`<h2>Mover ${esc(n1)}</h2><p style="margin-top:6px">De <b>${esc(atual.nome)}</b> para:</p>
    <label for="mvPara">Unidade</label><select id="mvPara">${grupos.map(g => `<optgroup label="${esc(g)}">${ds.filter(d => d.empresa === g).map(d => `<option value="${d.id}">${esc(d.nome)}${d.mesma_empresa ? '' : ' · outra empresa'}</option>`).join('')}</optgroup>`).join('')}</select>
    <label style="margin-top:12px">A partir de quando</label>
    <div class="opcoes-grandes hd-vale"><button type="button" data-mv="1" class="on">Já nesta semana<small>Refaz a escala desta semana nas duas unidades</small></button>
      <button type="button" data-mv="0">A partir da semana que vem<small>Esta semana fica como está</small></button></div>
    <p class="dica" style="margin-top:8px">Vão junto o cadastro, as ausências e o banco de horas. O setor fica vazio na unidade nova.</p>
    <p class="erro" id="mvErro"></p>
    <button class="btn cheio" id="mvOk">Mover ${esc(n1)}</button>`);
  let agora = true;
  $$('[data-mv]').forEach(b => b.onclick = () => { agora = b.dataset.mv === '1'; $$('[data-mv]').forEach(x => x.classList.toggle('on', x === b)); });
  $('#mvOk').onclick = async () => {
    const para = ds.find(d => d.id === +$('#mvPara').value);
    $('#mvOk').disabled = true;
    try {
      const r = await api(`/api/funcionarios/${f.id}/mover`, {method: 'POST', body: {equipe_id: para.id, agora}});
      fechaFolha(); semana = null; semsMes = null;
      funcs = await api(`/api/equipes/${atual.id}/funcionarios`); telaPessoas();
      toast(`Pronto. ${n1} agora está em ${para.nome}${para.mesma_empresa ? '' : ' (' + para.empresa + ')'}${agora ? ', já nesta semana' : ', a partir da semana que vem'}.${r.aviso ? ' ' + r.aviso : ''}`);
    } catch (err) { $('#mvErro').textContent = err.message; $('#mvOk').disabled = false; }
  };
}
async function sair() {
  if (!confirm('Sair da sua conta?')) return;
  await window.AppIOS?.sair();
  await api('/api/sair', {method: 'POST'}).catch(() => {}); gravar('conta', ''); location.href = '/app';
}

// ================= mais =================
// ===== aparência: claro, escuro ou automático (segue o aparelho). A escolha fica no aparelho. =====
const TEMAS = [['claro', 'Claro', 'Fundo branco'], ['escuro', 'Escuro', 'Fundo escuro, cansa menos a vista à noite'], ['auto', 'Automático', 'Segue o celular ou o computador']];
const temaAtual = () => { const t = ler('tema'); return TEMAS.some(x => x[0] === t) ? t : 'claro'; };
const temaEscuro = () => { const t = temaAtual(); return t === 'escuro' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); };
const SOL = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
const LUA = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
function aplicaTema(t) {
  gravar('tema', t);
  const troca = () => { if (t === 'claro') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t; pintaTemaUI(); };
  // troca de tema como uma folha de papel virando (do canto de cima para baixo); sem animação para quem pediu menos movimento
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(troca);
  else troca();
}
function pintaTemaUI() {
  const b = $('#muTema');
  if (b) b.innerHTML = temaEscuro() ? `${SOL}<span>Modo claro</span>` : `${LUA}<span>Modo escuro</span>`;
  $$('[data-escolhe-tema]').forEach(x => x.setAttribute('aria-checked', String(x.dataset.escolheTema === temaAtual())));
}
document.addEventListener('click', e => {
  const op = e.target.closest('[data-escolhe-tema]');
  if (op) { aplicaTema(op.dataset.escolheTema); return; }
  if (e.target.closest('#muTema')) aplicaTema(temaEscuro() ? 'claro' : 'escuro');
});
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', pintaTemaUI); } catch {}
document.addEventListener('DOMContentLoaded', pintaTemaUI);

function telaConfig() {
  const mc = ehModoContador(), dono = conta.papel === 'dono', ed = podeEditar();
  const item = (ir, t, d) => `<li><button data-ir="${ir}"><span>${t}${d ? `<small>${d}</small>` : ''}</span><span class="seta">›</span></button></li>`;
  let h = '<ul class="menu">';
  if (!mc && ed) h += item('funcionamento', 'Funcionamento', atual ? `${hora(atual.abre)} às ${hora(atual.fecha)} · dias e mínimo por dia` : 'Dias, horário e mínimo por dia');
  h += item('unidades', 'Unidades e empresas', mc ? 'Trocar de empresa' : `${plural(equipes.length, 'unidade', 'unidades')} · trocar, criar ou cadastrar outra empresa`);
  if (!mc && atual) h += item('setores', 'Setores', setoresU.length ? `${setoresU.map(s => esc(s.nome)).slice(0, 3).join(', ')}${setoresU.length > 3 ? '…' : ''} · mínimo por setor` : 'Opcional: açougue, frente de caixa, cozinha...');
  if (dono) h += item('empresa', 'Dados da empresa', 'CNPJ, endereço, feriados e histórico');
  h += '</ul><ul class="menu">';
  h += item('conta', 'Minha conta e foto de perfil', esc(eu.email));
  h += '</ul>';
  h += `<h2 class="cfg-tit" id="aparencia">Aparência</h2><div class="tema-op" role="radiogroup" aria-label="Aparência">${TEMAS.map(([v, t, d]) =>
    `<button type="button" role="radio" data-escolhe-tema="${v}" aria-checked="${v === temaAtual()}"><i class="tema-mini ${v}" aria-hidden="true"></i><b>${t}</b><small>${d}</small></button>`).join('')}</div>`;
  if (dono && !mc) h += `<section class="cartao cfg-zerar" aria-labelledby="tZerar"><h3 id="tZerar">Recomeçar do zero</h3>
    <p class="dica">Apaga as unidades, os colaboradores, as escalas, as ausências e o cadastro da empresa, e abre o primeiro acesso de novo. Seu login e o seu plano continuam.</p>
    <button type="button" class="btn sec perigo" id="cfgZerar">Recomeçar do zero</button></section>`;
  $('#maisTit').textContent = 'Configurações';
  $('#maisCorpo').innerHTML = h;
  $('#cfgZerar')?.addEventListener('click', folhaZerar);
}
function folhaZerar() {
  const PALAVRA = 'RECOMEÇAR';
  folha(`<h2>Recomeçar do zero?</h2>
    <p>Isso apaga <b>${plural(equipes.length, 'unidade', 'unidades')}</b> com todos os colaboradores, escalas, ausências, banco de horas e fechamentos, e o cadastro da empresa. Não dá para desfazer.</p>
    <p class="dica">Seu login, o seu plano e os materiais comprados continuam. Se quiser guardar a escala atual, baixe antes em Escala → Enviar escala.</p>
    <label for="zrPalavra">Para confirmar, escreva <b>${PALAVRA}</b></label><input id="zrPalavra" autocomplete="off" autocapitalize="characters">
    <div class="lado" style="margin-top:14px"><button type="button" class="btn perigo" id="zrOk" disabled>Apagar e recomeçar</button><button type="button" class="btn sec" onclick="this.closest('dialog').close()">Cancelar</button></div>
    <p class="erro" id="zrErro"></p>`);
  const inp = $('#zrPalavra'), b = $('#zrOk'), igual = () => semAcentoWz(inp.value) === semAcentoWz(PALAVRA);
  inp.oninput = () => { b.disabled = !igual(); };
  b.onclick = async () => {
    if (!igual()) return;
    b.disabled = true; b.textContent = 'Apagando…';
    try {
      await api('/api/conta/recomecar', {method: 'POST', body: {confirma: inp.value.trim()}});
      try { Object.keys(localStorage).filter(k => k === 'unidade' || k.startsWith('funcoesCriadas:') || k.startsWith('escalinha:conversa:')).forEach(k => localStorage.removeItem(k)); } catch {}
      $('#folha').close(); location.href = '/app#comecar'; location.reload();
    } catch (err) { b.disabled = false; b.textContent = 'Apagar e recomeçar'; $('#zrErro').textContent = err.message; }
  };
  inp.focus();
}

// ================= funcionamento =================
let cfg = null;
function desenhaConfig() {
  if (!atual) return ir('comecar');
  pintaLogoUnidade();
  const fc = atual.feriados_config || {};
  cfg = {abertos: [...atual.abertos], minimo: [...atual.minimo], turnos: (atual.turnos || []).map(t => ({...t, minimo: [...(t.minimo || [])]})), criticas: (atual.criticas || []).map(c => ({...c, minimo: [...c.minimo]})),
    feriados_config: {abre: [...(fc.abre || [])], fecha: [...(fc.fecha || [])], removidos: [...(fc.removidos || [])], extras: (fc.extras || []).map(x => ({...x})), ...(fc.padrao && {padrao: fc.padrao})}};
  ferMes = hojeIso().slice(0, 7);
  $('#cfSetor').innerHTML = SEG_ORDEM.map(k => `<option value="${k}">${esc(seg(k).nome)}</option>`).join('');
  $('#cfNome').value = atual.nome; $('#cfCnpj').value = atual.cnpj ? Cadastro.mascaraCnpj(atual.cnpj) : '';
  $('#cfCnpj').oninput = e => { e.target.value = Cadastro.mascaraCnpj(e.target.value); };
  $('#cfModelo').value = atual.modelo === '6x1' ? '6x1' : '5x2';
  $('#cfUf').innerHTML = '<option value="">Mesmo da empresa</option>' + Escala.UFS.map(u => `<option ${atual.uf === u ? 'selected' : ''}>${u}</option>`).join('');
  $('#cfCep').value = atual.cep ? Cadastro.mascaraCep(atual.cep) : ''; $('#cfCidade').value = atual.cidade || '';
  $('#cfCep').oninput = async e => { e.target.value = Cadastro.mascaraCep(e.target.value); const d = Cadastro.soNum(e.target.value); if (d.length !== 8) return;
    try { const r = await api('/api/cep/' + d); if (r.uf) $('#cfUf').value = r.uf; if (r.cidade) $('#cfCidade').value = r.cidade; } catch {} };
  $('#cfFolgas').value = atual.folgas_separadas ? 'separadas' : 'juntas'; $('#cfSetor').value = atual.setor; $('#cfHoras').value = hhmmDia(+atual.horas_dia || 8);
  $('#cfAbre').value = atual.abre || seg(atual.setor).abre; $('#cfFecha').value = atual.fecha || seg(atual.setor).fecha;
  diasConfig();
}
function diasConfig() {
  $('#cfDias').innerHTML = DIAS.map((d, i) => `<div><button type="button" class="tg ${cfg.abertos[i] ? 'on' : ''}" data-i="${i}">${d}</button><input type="number" min="0" max="200" value="${cfg.minimo[i]}" data-m="${i}" aria-label="Mínimo ${d}" ${cfg.abertos[i] ? '' : 'disabled'}></div>`).join('');
  $$('#cfDias .tg').forEach(b => b.onclick = () => { const i = +b.dataset.i; cfg.abertos[i] = cfg.abertos[i] ? 0 : 1; if (!cfg.abertos[i]) { cfg.minimo[i] = 0; cfg.criticas.forEach(c => c.minimo[i] = 0); cfg.turnos.forEach(t => t.minimo[i] = 0); } else if (!cfg.minimo[i]) cfg.minimo[i] = 1; diasConfig(); });
  $$('#cfDias input').forEach(inp => inp.oninput = () => cfg.minimo[+inp.dataset.m] = +inp.value || 0);
  turnosConfig();
  $('#cfCriticas').innerHTML = cfg.criticas.map((c, ci) => `<label>Mínimo de ${esc(c.nome.toLowerCase())} em cada dia</label><div class="dias-conf">${DIAS.map((d, i) => `<div><span class="dia-rot">${d}</span><input type="number" min="0" max="50" value="${c.minimo[i]}" data-cc="${ci}" data-ci="${i}" aria-label="${DIA_LONGO[i]}: mínimo de ${esc(c.nome.toLowerCase())}" ${cfg.abertos[i] ? '' : 'disabled'}></div>`).join('')}</div><p class="dica" style="margin-top:6px">${esc(c.explica || '')}</p>`).join('');
  $$('[data-cc]').forEach(inp => inp.oninput = () => cfg.criticas[+inp.dataset.cc].minimo[+inp.dataset.ci] = +inp.value || 0);
  feriadosConfig();
}
// turnos da unidade: manhã, tarde, noite ou plantão dia/noite, cada um com horário e quantas pessoas no mínimo
const TURNOS_PRONTOS = {
  duas: {rot: 'Manhã e tarde', t: [['Manhã', '08:00', '14:00'], ['Tarde', '14:00', '20:00']]},
  tres: {rot: 'Manhã, tarde e noite (24h)', t: [['Manhã', '06:00', '14:00'], ['Tarde', '14:00', '22:00'], ['Noite', '22:00', '06:00']]},
  plantao: {rot: 'Plantão dia e noite (12h)', t: [['Dia', '07:00', '19:00'], ['Noite', '19:00', '07:00']]},
};
const novoTurno = (nome, inicio, fim, qtd = 1, abertos = cfg.abertos) => ({id: 't' + Math.random().toString(36).slice(2, 7), nome, inicio, fim, minimo: abertos.map(a => (a ? qtd : 0))});
function turnosConfig() {
  const el = $('#cfTurnos'); if (!el) return;
  const ts = cfg.turnos;
  const h = t => Escala.hm(Escala.horasTurno(t));
  el.innerHTML = `<label style="margin-top:18px">Turnos ${ii('turnos')}</label>
    <p class="dica" style="margin-top:0">Se a unidade tem manhã, tarde, noite ou plantão, cadastre os turnos. A escala garante gente em cada um, todo dia.</p>
    ${ts.map((t, i) => `<div class="turno-lin" data-ti="${i}">
      <div class="lado"><div><label for="tn${i}">Nome do turno</label><input id="tn${i}" data-tf="nome" value="${esc(t.nome)}" maxlength="30"></div>
      <div><label for="ti${i}">Começa às</label><input id="ti${i}" type="time" data-tf="inicio" value="${esc(t.inicio)}"></div>
      <div><label for="tf${i}">Termina às</label><input id="tf${i}" type="time" data-tf="fim" value="${esc(t.fim)}"></div>
      <div><label for="tq${i}">Pessoas por dia</label><input id="tq${i}" type="number" min="0" max="50" data-tf="qtd" value="${Math.max(0, ...t.minimo)}"></div></div>
      <p class="dica" style="margin:4px 0 0">${h(t)} de turno${t.fim <= t.inicio ? ' (termina no dia seguinte)' : ''}. <button type="button" class="link perigo" data-turno-tira="${i}">Tirar este turno</button></p></div>`).join('')}
    <div class="lado" style="margin-top:8px"><button type="button" class="btn sec" id="turnoAdd">Adicionar turno</button>
    ${ts.length ? '' : `<select id="turnoPronto" aria-label="Modelos de turnos"><option value="">Usar um modelo…</option>${Object.entries(TURNOS_PRONTOS).map(([k, v]) => `<option value="${k}">${v.rot}</option>`).join('')}</select>`}</div>`;
  $$('#cfTurnos [data-tf]').forEach(inp => {
    const grava = () => { const t = ts[+inp.closest('[data-ti]').dataset.ti], f = inp.dataset.tf;
      if (f === 'qtd') t.minimo = cfg.abertos.map(a => (a ? Math.max(0, Math.min(50, +inp.value || 0)) : 0)); else t[f] = inp.value; };
    inp.oninput = grava;
    inp.onchange = () => { grava(); if (inp.dataset.tf === 'inicio' || inp.dataset.tf === 'fim') turnosConfig(); };
  });
  $$('#cfTurnos [data-turno-tira]').forEach(b => b.onclick = () => { ts.splice(+b.dataset.turnoTira, 1); turnosConfig(); });
  $('#turnoAdd').onclick = () => { if (ts.length >= 6) return toast('No máximo 6 turnos por unidade.'); ts.push(novoTurno('Turno ' + (ts.length + 1), '08:00', '16:00')); turnosConfig(); };
  const pr = $('#turnoPronto');
  if (pr) pr.onchange = () => { const m = TURNOS_PRONTOS[pr.value]; if (m) { cfg.turnos = m.t.map(([n, a, b]) => novoTurno(n, a, b)); turnosConfig(); toast('Turnos criados. Agora escolha o turno de cada pessoa em Colaboradores.'); } };
}
// feriados do ano (do ano atual até 2030): "A empresa abre neste feriado", Remover, pontos facultativos e Adicionar outro
let ferMes = null;
const FER_ATE = 2030;
const TIPO_FER = {nacional: 'Nacional', estadual: 'Estadual', municipal: 'Municipal', extra: 'Adicionado por você', facultativo: 'Ponto facultativo'};
function feriadosConfig() {
  const el = $('#cfFeriados'); if (!el) return;
  const fc = cfg.feriados_config, padrao = Escala.configFeriados(fc, cfg.abertos).padraoAbre, ctx = {...conta.ctx, ...(cfg.uf && {uf: cfg.uf}), config: Escala.configFeriados(fc, cfg.abertos)}, a = +ferMes.slice(0, 4), a0 = +hojeIso().slice(0, 4), de = a === a0 ? hojeIso() : a + '-01-01', ate = a + '-12-31';
  const lista = Escala.feriadosEntre(de, ate, ctx);
  const diaSem = d => DIA_LONGO[(new Date(d + 'T12:00:00').getDay() + 6) % 7].toLowerCase();
  el.innerHTML = `<label style="margin-top:18px">Feriados</label>
    <div class="fer-nav"><button type="button" class="link" id="ferAnt" aria-label="Ano anterior" ${a <= a0 ? 'disabled' : ''}>‹</button><b>${a === a0 ? 'Próximos feriados de ' + a : 'Feriados de ' + a}</b><button type="button" class="link" id="ferProx" aria-label="Próximo ano" ${a >= FER_ATE ? 'disabled' : ''}>›</button></div>
    <label for="ferPadrao" style="margin-top:8px">Nos feriados, a unidade ${ii('feriadoAbre')}</label><select id="ferPadrao"><option value="abre" ${padrao ? 'selected' : ''}>Abre (quem trabalha recebe em dobro ou ganha outra folga)</option><option value="fecha" ${padrao ? '' : 'selected'}>Fecha (todos folgam)</option></select>
    <p class="dica" style="margin-top:4px">${padrao ? 'Desmarque abaixo o feriado em que fecha: nele todos folgam. Quem não trabalha em feriado: desmarque "Trabalha nos feriados" no cadastro da pessoa.' : 'Marque abaixo o feriado em que a unidade abre.'}</p>
    <ul class="fer-lista">${lista.map(f => f.tipo === 'facultativo'
      ? `<li class="removido"><div><b>${dm(f.data)} · ${esc(f.nome)}</b><small>${diaSem(f.data)} · Ponto facultativo · dia normal</small></div>
      <button type="button" class="link" data-fer-vira="${f.data}" data-nome="${esc(f.nome)}">Fechar neste dia</button></li>`
      : `<li class="${f.removido ? 'removido' : ''}"><div><b>${dm(f.data)} · ${esc(f.nome)}</b><small>${diaSem(f.data)} · ${TIPO_FER[f.tipo]}${f.removido ? ' · tratado como dia normal' : ''}</small>
      ${f.removido ? '' : `<label class="ck"><input type="checkbox" data-fer-abre="${f.data}" ${f.abre ? 'checked' : ''}> A empresa abre neste feriado ${ii('feriadoAbre')}</label>`}</div>
      <button type="button" class="link ${f.removido ? '' : 'perigo'}" data-fer-${f.removido ? 'volta' : 'tira'}="${f.data}">${f.removido ? 'Voltar' : 'Remover'}</button></li>`).join('') || '<li><span class="dica">Nenhum feriado.</span></li>'}</ul>
    ${lista.some(f => f.abre && !f.removido) ? '<div class="nota" style="margin-top:8px">Quem trabalha no feriado recebe em dobro ou ganha outra folga (Lei 605/49).</div>' : ''}
    <details class="fer-add"><summary class="link">Adicionar outro feriado</summary>
      <div class="lado"><div><label for="ferData">Data</label><input id="ferData" type="date" value="${de}"></div><div><label for="ferNome">Nome</label><input id="ferNome" placeholder="Ex.: Padroeiro da cidade"></div></div>
      <button type="button" class="btn sec" id="ferAdd" style="margin-top:8px">Adicionar</button></details>
    <details class="fer-add"><summary class="link">Recesso de fim de ano (a unidade fecha alguns dias)</summary>
      <p class="dica" style="margin-top:6px">Nos dias do recesso a unidade fica fechada e todos folgam. Some na escala e no link da equipe.</p>
      <div class="lado"><div><label for="recDe">De</label><input id="recDe" type="date" value="${a}-12-24"></div><div><label for="recAte">Até</label><input id="recAte" type="date" value="${a + 1}-01-01"></div></div>
      <button type="button" class="btn sec" id="recAdd" style="margin-top:8px">Fechar nesses dias</button></details>`;
  // cada mudança de feriado já grava na unidade (sem precisar do Salvar lá embaixo)
  const fer = async () => { feriadosConfig(); try { const e = await api(`/api/equipes/${atual.id}`, {method: 'PUT', body: {feriados_config: fc}}); await carregaEquipes(); atual = equipes.find(x => x.id === e.id) || atual; semana = null; semsMes = null; toast('Feriado salvo na escala.'); } catch (err) { toast(err.message); } };
  const tira = (l, d) => { const i = l.indexOf(d); if (i >= 0) l.splice(i, 1); };
  $('#ferPadrao').onchange = () => { fc.padrao = $('#ferPadrao').value; fc.abre = []; fc.fecha = []; fer(); };
  $('#ferAnt').onclick = () => { if (a > a0) { ferMes = (a - 1) + '-01'; feriadosConfig(); } };
  $('#ferProx').onclick = () => { if (a < FER_ATE) { ferMes = (a + 1) + '-01'; feriadosConfig(); } };
  // ponto facultativo: vira feriado da unidade (fechada, todos folgam)
  $$('[data-fer-vira]').forEach(b => b.onclick = () => { const d = b.dataset.ferVira; fc.fecha ||= []; tira(fc.removidos, d); fc.extras = fc.extras.filter(x => x.data !== d);
    fc.extras.push({data: d, nome: b.dataset.nome}); tira(fc.abre, d); if (padrao) fc.fecha.push(d); fer(); });
  $$('[data-fer-abre]').forEach(c => c.onchange = () => { const d = c.dataset.ferAbre; fc.fecha ||= []; tira(fc.abre, d); tira(fc.fecha, d); if (c.checked !== padrao) (c.checked ? fc.abre : fc.fecha).push(d); fer(); });
  $$('[data-fer-tira]').forEach(b => b.onclick = () => { const d = b.dataset.ferTira, ex = fc.extras.findIndex(x => x.data === d); tira(fc.abre, d);
    if (ex >= 0) fc.extras.splice(ex, 1); else fc.removidos.push(d); fer(); });
  $$('[data-fer-volta]').forEach(b => b.onclick = () => { tira(fc.removidos, b.dataset.ferVolta); fer(); });
  // recesso: cada dia do período vira um dia fechado da unidade (feriado de nome "Recesso", ou o feriado que já existe naquele dia)
  $('#recAdd').onclick = () => {
    const de = $('#recDe').value, ate = $('#recAte').value;
    if (!de || !ate || ate < de) return toast('Escolha o primeiro e o último dia do recesso.');
    if (Escala.diasEntre ? Escala.diasEntre(de, ate) > 45 : false) return toast('O recesso pode ter até 45 dias.');
    fc.fecha ||= [];
    let n = 0;
    for (let d = de; d <= ate && n < 46; d = soma(d, 1), n++) {
      tira(fc.removidos, d); tira(fc.abre, d);
      const ja = Escala.feriado(d, {uf: ctxU().uf, locais: ctxU().locais});
      fc.extras = fc.extras.filter(x => x.data !== d);
      if (!ja) fc.extras.push({data: d, nome: 'Recesso'});
      if (padrao && !fc.fecha.includes(d)) fc.fecha.push(d);
    }
    ferMes = de.slice(0, 7); fer();
    toast(`Recesso marcado: ${dm(de)} a ${dm(ate)}.`);
  };
  $('#ferAdd').onclick = () => {
    const d = $('#ferData').value, nome = $('#ferNome').value.trim();
    if (!d) return $('#ferData').focus();
    tira(fc.removidos, d); fc.extras = fc.extras.filter(x => x.data !== d); fc.extras.push({data: d, nome: nome || 'Feriado'});
    ferMes = d.slice(0, 7); fer();
  };
}
$('#cfSetor').onchange = () => { const s = seg($('#cfSetor').value); cfg = {abertos: [...s.abertos], minimo: [...s.minimo], criticas: s.criticas.map(c => ({...c, minimo: [...c.minimo]}))}; $('#cfAbre').value = s.abre; $('#cfFecha').value = s.fecha; diasConfig(); };
$('#btnSalvarCfg').onclick = async () => {
  // mudar as horas de quem já trabalha com a escala publicada: aviso do art. 468 da CLT
  { const hd = leHorasDia($('#cfHoras').value); if (!(hd >= 1 && hd <= 12)) { toast('Horas por dia: escreva como no relógio, por exemplo 08:24 ou 08:00.'); $('#cfHoras').focus(); return; } }
  if (atual.publicada && Math.abs((leHorasDia($('#cfHoras').value) || 8) - (+atual.horas_dia || 8)) > 0.01 && !await avisoArt468()) return;
  if ($('#folha').open) fechaFolha();
  try {
    const e = await api(`/api/equipes/${atual.id}`, {method: 'PUT', body: {...cfg, nome: $('#cfNome').value, cnpj: Cadastro.soCnpj($('#cfCnpj').value), modelo: $('#cfModelo').value, cep: Cadastro.soNum($('#cfCep').value), uf: $('#cfUf').value, cidade: $('#cfCidade').value.trim(), folgas_separadas: $('#cfFolgas').value === 'separadas', setor: $('#cfSetor').value, horas_dia: leHorasDia($('#cfHoras').value), abre: $('#cfAbre').value, fecha: $('#cfFecha').value}});
    await carregaEquipes(); atual = equipes.find(x => x.id === e.id) || atual; pintaTopo(); semana = null;
    toast('Salvo. A escala das próximas semanas se ajusta sozinha.'); ir('escala');
  } catch (err) { toast(err.message); }
};
$('#btnExcluir').onclick = async () => {
  if (!confirm(`Excluir "${atual.nome}" com toda a equipe e as escalas? Não dá para desfazer.`)) return;
  await api(`/api/equipes/${atual.id}`, {method: 'DELETE'}); gravar('unidade', ''); await carregaEquipes(); ir('escala');
};

// ================= férias e faltas =================
const limitesMes = m => { const de = m + '-01'; return [de, soma(soma(soma(de, 32).slice(0, 7) + '-01', 0), -1)]; };
$('#ocMes').onchange = () => telaOcorrencias();
// navegação de mês (‹ dezembro de 2026 ›): o valor continua no campo escondido (AAAA-MM), como era no campo nativo
function pintaMesNav(id, rotulo) {
  const campo = $('#' + id), nav = $('#' + id + 'Nav'); if (!campo || !nav || !campo.value) return;
  const [a, m] = campo.value.split('-').map(Number);
  nav.innerHTML = `<button type="button" class="seta" data-passo-mes="-1" aria-label="Mês anterior">‹</button><div class="tit" aria-live="polite"><b>${MES[m - 1]} de ${a}</b><small>${rotulo}</small></div><button type="button" class="seta" data-passo-mes="1" aria-label="Próximo mês">›</button>`;
  nav.querySelectorAll('[data-passo-mes]').forEach(b => b.onclick = () => { const d = new Date(a, m - 1 + +b.dataset.passoMes, 15); campo.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; campo.onchange(); });
}
let ocFiltro = '', ocModo = 'ausencias';
// izinho + "Ver a aula" ao lado do título das telas de cadastro (cada funcionalidade com a sua explicação)
const TELA_EXPLICA = { pessoas: 'telaColab', funcoes: 'telaFuncoes', setores: 'telaSetores', banco: 'telaBanco' };
function explicaTela(vista) {
  const k = vista === 'ocorrencias' ? (ocModo === 'ferias' ? 'telaFerias' : 'telaAusencias') : TELA_EXPLICA[vista]; if (!k) return;
  const h1 = $(`#v-${vista} h1`); if (!h1 || h1.querySelector('.ii')) return;
  const aula = (II_LINK[k] || [])[0];
  h1.insertAdjacentHTML('beforeend', `${ii(k)}${aula ? `<a class="h1-aula" href="#aula/${aula}">Ver a aula</a>` : ''}`);
}
async function telaOcorrencias() {
  const fer = ocModo === 'ferias';
  if (!$('#ocMes').value) $('#ocMes').value = mesAtual();
  const h1 = $('#v-ocorrencias h1'); h1.textContent = fer ? 'Férias' : 'Ausências';
  $('#ocSub').textContent = fer ? 'Quem está de férias agora e quem vai sair nos próximos 12 meses. A escala já tira a pessoa nesses dias.' : 'Faltas, atestados, afastamentos, folgas extras e banco de horas do mês. Já aparecem na escala e no fechamento.';
  $('#ocLancar').textContent = fer ? 'Lançar férias' : 'Lançar ausência';
  $('#ocMesNav').hidden = fer;
  // férias: de 60 dias atrás a 1 ano para frente, sem navegar mês a mês
  const [de, ate] = fer ? [soma(hojeIso(), -60), soma(hojeIso(), 365)] : (pintaMesNav('ocMes', 'Ausências do mês'), limitesMes($('#ocMes').value));
  const todas = (await api(`/api/ocorrencias?de=${de}&ate=${ate}`)).filter(o => fer ? o.tipo === 'ferias' : o.tipo !== 'ferias')
    .sort((x, y) => fer ? String(x.inicio).localeCompare(String(y.inicio)) : 0);
  // filtro: férias, faltas e atestados, afastamento, folga extra, banco de horas (só aparecem os que têm lançamento no mês)
  const grupoOc = t => ['falta', 'atestado'].includes(t) ? 'faltas' : t;
  const FILTRO_OC = [['', 'Todas'], ['faltas', 'Faltas e atestados'], ['afastamento', 'Afastamentos'], ['folga_extra', 'Folgas extras'], ['banco_horas', 'Banco de horas']];
  const conta_ = k => todas.filter(o => !k || grupoOc(o.tipo) === k).length;
  if (ocFiltro && !conta_(ocFiltro)) ocFiltro = '';
  let fil = $('#ocFiltro'); if (!fil) { fil = document.createElement('div'); fil.id = 'ocFiltro'; fil.className = 'oc-filtro'; fil.setAttribute('role', 'group'); fil.setAttribute('aria-label', 'Filtrar ausências'); $('#ocLista').before(fil); }
  const chips = FILTRO_OC.filter(([k]) => !k || conta_(k));
  fil.hidden = fer || chips.length < 3; fil.style.display = fil.hidden ? "none" : "";
  fil.innerHTML = chips.map(([k, t]) => `<button type="button" class="chip${ocFiltro === k ? ' on' : ''}" aria-pressed="${ocFiltro === k}" data-ocf="${k}">${t} <span>${conta_(k)}</span></button>`).join('');
  fil.querySelectorAll('[data-ocf]').forEach(b => b.onclick = () => { ocFiltro = b.dataset.ocf; telaOcorrencias(); });
  const lista = todas.filter(o => !ocFiltro || grupoOc(o.tipo) === ocFiltro);
  const dias = o => o.tipo === 'banco_horas' ? `${+o.horas > 0 ? '+' : ''}${hmBH(+o.horas)}` : plural(Math.round((Date.parse(o.fim) - Date.parse(o.inicio)) / 864e5) + 1, 'dia', 'dias');
  const hj = hojeIso(), quando = o => !fer ? '' : String(o.fim).slice(0, 10) < hj ? ' <span class="dica">· já voltou</span>' : String(o.inicio).slice(0, 10) <= hj ? ' <span class="tipo tipo-ferias">De férias agora</span>' : '';
  $('#ocLista').innerHTML = lista.length ? lista.map(o => `<li class="oc-item">${avc(o.funcionario)}<div class="oc-meio"><b>${esc(o.funcionario)}</b> <span class="tipo tipo-${o.tipo}">${esc(ROTULO[o.tipo])}</span>${quando(o)}<br>
      <span class="dica">${o.inicio === o.fim ? br(o.inicio) : br(o.inicio) + ' a ' + br(o.fim)} · ${dias(o)}${equipes.length > 1 ? ' · ' + esc(o.equipe) : ''}</span></div>
      <div class="oc-acoes">${o.anexo_tipo ? `<button class="link" data-ver-anx="${o.id}">Ver ${o.tipo === 'falta' ? 'justificativa' : 'atestado'}</button>` : COM_ANEXO.includes(o.tipo) && podeEditar() ? `<button class="link" data-add-anx="${o.id}">Guardar ${o.tipo === 'falta' ? 'justificativa' : 'atestado'}</button>` : ''}
      ${podeEditar() ? `<button class="link perigo" data-del-oc="${o.id}">Apagar</button>` : ''}</div></li>`).join('')
    : fer ? `<li class="oc-vazio"><b>Ninguém de férias por agora</b>${podeEditar() ? '<span class="dica">Combinou as férias de alguém? Lance pelo botão acima e a escala já sai certa.</span>' : ''}</li>`
    : `<li class="oc-vazio"><b>Nenhuma ausência em ${MES[+$('#ocMes').value.slice(5) - 1]}</b>${podeEditar() ? '<span class="dica">Falta, atestado ou afastamento: lance pelo botão acima.</span>' : ''}</li>`;
  $$('[data-ver-anx]').forEach(b => b.onclick = () => verAnexo(lista.find(x => String(x.id) === b.dataset.verAnx)));
  $$('[data-add-anx]').forEach(b => b.onclick = () => escolheAnexo(+b.dataset.addAnx, telaOcorrencias));
  $$('[data-del-oc]').forEach(b => b.onclick = async () => {
    const o = lista.find(x => String(x.id) === b.dataset.delOc);
    try {
      // M5: o servidor já regenera as semanas ao apagar; o front só refaz se ele não conseguiu.
      const del = await api(`/api/ocorrencias/${o.id}`, {method: 'DELETE'}); if (!del.refeito) await refazPorOcorrencia(o); if (del.aviso) toast(del.aviso); telaOcorrencias();
      const volta = {funcionario_id: o.funcionario_id, equipe_id: o.equipe_id, tipo: o.tipo, inicio: String(o.inicio).slice(0, 10), fim: String(o.fim).slice(0, 10), horas: o.horas ?? undefined, obs: o.obs || undefined};
      toast(`${ROTULO[o.tipo]} de ${nomeCurto(o.funcionario)} apagad${['falta', 'ferias'].includes(o.tipo) ? 'a' : 'o'}.`, async () => { await api('/api/ocorrencias', {method: 'POST', body: volta}); await refazPorOcorrencia(volta); telaOcorrencias(); });
    } catch (err) { toast(err.message); }
  });
}

// ================= fechamento do mês =================
let fech = null;
['#fechMes', '#fechEq'].forEach(s => $(s).onchange = () => telaFechamento());
async function telaFechamento() {
  const semEscala = jor && !fato('escala') && conta.papel !== 'contador';
  $$('#v-fechamento > :not(.abas):not(h1):not(.guia)').forEach(el => el.classList.toggle('hide', semEscala));
  if (semEscala) return;
  if (!$('#fechMes').value) { const d = new Date(); $('#fechMes').value = d.getDate() <= 10 ? new Date(d.getFullYear(), d.getMonth() - 1, 15).toISOString().slice(0, 7) : mesAtual(); }
  pintaMesNav('fechMes', 'Competência');
  const v = $('#fechEq').value;
  $('#fechEq').innerHTML = '<option value="">Todas as unidades</option>' + equipes.map(e => `<option value="${e.id}">${esc(e.nome)}</option>`).join('');
  $('#fechEq').value = v; $('#fechEq').closest('div').classList.toggle('hide', equipes.length < 2);
  fech = await api(`/api/relatorio?mes=${$('#fechMes').value}${$('#fechEq').value ? '&equipe=' + $('#fechEq').value : ''}`);
  const nomeMes = new Date(fech.de + 'T12:00:00').toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'});
  $('#fechSub').textContent = `${fech.empresa || ''}${fech.cnpj ? ' · CNPJ ' + Cadastro.mascaraCnpj(fech.cnpj) : ''} · ${nomeMes}`;
  const nomeMesCurto = $('#fechMes').value.split('-').reverse().join('/'), futuro = $('#fechMes').value > mesAtual();
  $('#fechStatus').innerHTML = fech.fechado
    ? `<div class="status-mes"><div><span class="selo fechado">Competência fechada</span> ${ii('competencia')}</div><p class="dica">Fechado em ${new Date(fech.fechado.em).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'})}${fech.fechado.por ? ' por ' + esc(fech.fechado.por) : ''}. Os números não mudam mais.</p>${conta.papel === 'dono' ? '<button class="btn sec" id="btnReabrir">Reabrir competência</button>' : ''}</div>`
    : `<div class="status-mes"><div><span class="selo aberto">Competência aberta</span> ${ii('competencia')}</div><p class="dica">${futuro ? 'Este mês ainda não começou.' : conta.papel === 'contador' ? 'A empresa ainda não fechou esta competência. Os números podem mudar.' : 'No fim do mês, confira e feche a competência. A contabilidade recebe um aviso e os números ficam guardados.'}</p>${podeEditar() && !futuro ? `<button class="btn ${!jor || jor.etapa === 'fechar' || $('#fechMes').value < mesAtual() ? '' : 'sec'}" id="btnFecharMes">Fechar competência</button>` : ''}</div>`;
  if ($('#btnFecharMes')) $('#btnFecharMes').onclick = async () => {
    if (!confirm(`Fechar a competência ${nomeMesCurto}? A contabilidade é avisada e as escalas do mês não mudam mais.`)) return;
    try { const r = await api('/api/fechamentos', {method: 'POST', body: {mes: $('#fechMes').value}}); toast(r.contadores_avisados ? 'Competência fechada. A contabilidade foi avisada.' : 'Competência fechada. Libere o acesso da contabilidade para ela receber o fechamento.'); telaFechamento(); }
    catch (err) { toast(err.message); }
  };
  if ($('#btnReabrir')) $('#btnReabrir').onclick = async () => {
    if (!confirm(`Reabrir a competência ${nomeMesCurto}? Depois de corrigir, feche de novo para avisar a contabilidade.`)) return;
    await api('/api/fechamentos/' + $('#fechMes').value, {method: 'DELETE'}); toast('Competência reaberta.'); telaFechamento();
  };
  $('#fechAvisos').innerHTML = '';
  if (fech.contabilidade_viu && conta.papel !== 'contador') $('#fechStatus .status-mes')?.insertAdjacentHTML('beforeend', `<p class="cont-viu"><span aria-hidden="true">✓</span> ${esc(fech.contabilidade_viu.nome || 'A contabilidade')} ${fech.contabilidade_viu.acao.startsWith('Baixou') ? 'baixou a planilha desta competência' : 'abriu esta competência'} ${quandoFoi(fech.contabilidade_viu.em)}.</p>`);
  const L = fech.linhas;
  // sem ninguém no mês, baixar e imprimir não têm o que entregar
  $('#btnCsv').closest('.acoes').classList.toggle('hide', !L.length);
  $('#fechEspelho').closest('.cartao').classList.toggle('hide', !L.length);
  if (!L.length) { $('#fechResumo').innerHTML = '<p class="dica">Ninguém neste mês.</p>'; $('#fechEspelho').innerHTML = ''; return; }
  // confira antes de fechar: o que costuma faltar no fim do mês (ausências, feriados trabalhados, banco de horas, contabilidade)
  if (!fech.fechado && podeEditar() && $('#fechMes').value <= mesAtual()) {
    const soma_ = k => L.reduce((a, l) => a + (+l[k] || 0), 0);
    const aus = soma_('faltas') + soma_('atestado') + soma_('ferias') + soma_('afastamento'), ferT = soma_('feriados'), banco = L.filter(l => +l.banco_mes).length;
    const temCont = jor?.fatos ? jor.fatos.contador : true;
    const it = (ok, tit, txt, ir_, bt) => `<li class="${ok ? 'ok' : 'pend'}"><span class="ck" aria-hidden="true">${ok ? '✓' : '!'}</span><div><b>${tit}</b><small>${txt}</small></div>${ir_ ? `<button type="button" class="btn-mini" data-ir="${ir_}">${bt}</button>` : ''}</li>`;
    $('#fechAvisos').innerHTML = `<section class="fech-ck cartao" aria-labelledby="tFck"><h2 id="tFck">Antes de fechar, confira</h2><ul>
      ${it(true, aus ? `${plural(aus, 'dia de ausência lançado', 'dias de ausência lançados')}` : 'Nenhuma ausência lançada', 'Faltas, atestados, férias e afastamentos do mês entram no fechamento. Faltou lançar alguma?', 'colaboradores/ausencias', 'Ver ausências')}
      ${ferT ? it(true, `${plural(ferT, 'feriado trabalhado', 'feriados trabalhados')}`, 'Quem trabalhou no feriado recebe em dobro ou ganha outra folga (Lei 605/49).', '', '') : ''}
      ${banco ? it(true, `Banco de horas de ${plural(banco, 'colaborador', 'colaboradores')}`, 'Confira o saldo antes de mandar para a contabilidade.', 'colaboradores/banco', 'Ver banco') : ''}
      ${conta.papel === 'dono' ? it(temCont, temCont ? 'A contabilidade tem acesso' : 'A contabilidade ainda não tem acesso', temCont ? 'Ela recebe um aviso por e-mail quando você fechar.' : 'Libere o acesso para ela receber o fechamento sem você mandar planilha.', temCont ? '' : 'fechamento/contabilidade', 'Liberar acesso') : ''}
    </ul></section>`;
  }
  const n = v => v ? `<b>${v}</b>` : '<span class="dica">0</span>';
  const h = v => v ? `<b>${v > 0 ? '+' : ''}${hmBH(v)}</b>` : '<span class="dica">0</span>';
  $('#fechResumo').innerHTML = `<table class="tab"><thead><tr><th>Colaborador</th>${equipes.length > 1 ? '<th>Unidade</th>' : ''}<th class="n">Trabalhou</th><th class="n">Folgas</th><th class="n">Domingos</th><th class="n">Feriados</th><th class="n">Faltas</th><th class="n">Atestado</th><th class="n">Férias</th><th class="n">Afast.</th><th class="n">Banco</th></tr></thead><tbody>
    ${L.map(l => `<tr><td><span class="nm-av">${avc(l.nome, 'pq')}<span class="nm-hr"><b>${esc(l.nome)}</b>${l.horario ? `<small>${esc(l.horario)}</small>` : ''}</span></span>${l.matricula ? ` <span class="dica">${esc(l.matricula)}</span>` : ''}</td>${equipes.length > 1 ? `<td>${esc(l.equipe)}</td>` : ''}
      <td class="n">${n(l.trabalhados)}</td><td class="n">${n(l.folgas)}</td><td class="n">${n(l.domingos)}</td><td class="n">${n(l.feriados)}</td><td class="n">${n(l.faltas)}</td><td class="n">${n(l.atestado)}</td>
      <td class="n">${n(l.ferias)}</td><td class="n">${n(l.afastamento)}</td><td class="n">${h(l.banco_mes)}</td></tr>`).join('')}</tbody></table>
    <p class="dica" style="margin-top:10px">Domingos e feriados = dias trabalhados. Feriado trabalhado: pagar em dobro ou dar outra folga (Lei 605/49).</p>`;
  $('#fechEspelho').innerHTML = `<table class="espelho"><thead><tr><th>Colaborador</th>${fech.dias.map(d => `<th class="${d.dia === 'Dom' ? 'dom' : ''} ${d.feriado ? 'fer' : ''}" title="${d.feriado ? esc(d.feriado) : ''}">${d.data.slice(8)}<br>${d.dia.slice(0, 1)}</th>`).join('')}</tr></thead><tbody>
    ${L.map(l => `<tr><td><span class="nm-av">${avc(l.nome, 'mi')}<span class="nm-hr">${esc(l.nome)}${l.horario ? `<small>${esc(l.horario)}</small>` : ''}</span></span></td>${l.codigos.map((c, i) => `<td class="${c ? 'c-' + c : ''} ${fech.dias[i].dia === 'Dom' && !c ? 'dom' : ''}">${CURTO[c] || ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
$('#btnImpFech').onclick = () => { document.body.classList.add('print-fech'); window.print(); document.body.classList.remove('print-fech'); };
$('#btnCsv').onclick = async () => {
  $('#btnCsv').disabled = true;
  try {
    const r = await fetch(`/api/relatorio?formato=csv&mes=${$('#fechMes').value}${$('#fechEq').value ? '&equipe=' + $('#fechEq').value : ''}`, {headers: {'x-conta': conta.id}});
    if (!r.ok) throw new Error('Não foi possível gerar a planilha.');
    const url = URL.createObjectURL(await r.blob()), a = document.createElement('a');
    a.href = url; a.download = `fechamento-${$('#fechMes').value}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('Planilha baixada. Abre no Excel e no Google Planilhas.');
  } catch (err) { toast(err.message); }
  $('#btnCsv').disabled = false;
};

// ================= painel do contador (escritório) =================
// Todas as empresas que liberaram acesso: competências dos últimos 6 meses, pendências, contato do dono e o link para trazer clientes.
const MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesCurto = m => MES_CURTO[+m.slice(5, 7) - 1] + '/' + m.slice(2, 4);
const mesLongo = m => m.split('-').reverse().join('/');
let contFiltro = 'todas', contBusca = '';
async function telaContador() {
  const r = await api('/api/contador');
  const E = r.empresas, mAnt = mesLongo(r.mes_anterior), mesAtNome = MES_CURTO[+r.mes_atual.slice(5) - 1];
  // pendências de cada empresa: competência anterior aberta, plano vencido ou não liberado, sem escala no mês
  E.forEach(e => {
    e.nova = !!e.criada_mes && e.criada_mes > r.mes_anterior;
    e.fechou_ant = e.fechados.includes(r.mes_anterior);
    e.pend = [
      !e.nova && !e.fechou_ant && { t: `Falta fechar ${mAnt}`, c: 'alerta' },
      e.plano_vencido && { t: 'Plano vencido', c: 'erro' },
      !e.plano_ativo && !e.plano_vencido && { t: 'Plano não liberado', c: 'erro' },
      e.plano_ativo && !e.tem_escala && { t: `Sem escala em ${mesAtNome}`, c: 'alerta' },
    ].filter(Boolean);
  });
  const pessoas = E.reduce((t, e) => t + e.funcionarios, 0), base = E.filter(e => !e.nova).length, fechadas = E.filter(e => !e.nova && e.fechou_ant).length;
  const comPend = E.filter(e => e.pend.length).length;
  $('#contSub').textContent = E.length ? `${plural(E.length, 'empresa', 'empresas')} · ${plural(pessoas, 'colaborador', 'colaboradores')}` : '';
  const msgCliente = `Oi! A partir de 16/12 a empresa precisa sair da 6x1 e usar a escala 5x2. Indico a Sua Escala 5x2: monta a escala dentro da nova lei em poucos minutos, e eu recebo o fechamento do mês direto pelo app, sem planilha. Comece por este link: ${r.convite.link}`;
  const convite = `<section class="cartao cont-convite" aria-labelledby="tConv">
      <h2 id="tConv">Traga seus clientes</h2>
      <p>Mande o seu link. Quem comprar por ele vê um aviso no app para liberar o seu acesso com um toque, e a empresa aparece aqui.</p>
      <div class="ind-link"><input readonly aria-label="Seu link para clientes" value="${esc(r.convite.link)}" onclick="this.select()"><button class="btn pq sec" id="contCopiar">Copiar</button></div>
      <a class="btn btn-zap" href="https://wa.me/?text=${encodeURIComponent(msgCliente)}" target="_blank" rel="noopener"><img src="/img/formatos/whatsapp-branco.svg?v=20261115b" alt="" width="22" height="22">Mandar no WhatsApp</a>
      ${r.convite.indicados ? `<p class="dica">${plural(r.convite.indicados, 'cliente veio', 'clientes vieram')} pelo seu link${r.convite.com_acesso ? `, ${r.convite.com_acesso} já ${r.convite.com_acesso === 1 ? 'liberou' : 'liberaram'} o acesso` : ''}.</p>` : ''}
      <details class="cont-ja"><summary>O cliente já usa a Sua Escala 5x2?</summary>
        <p>Peça para ele abrir <b>Menu → Fechamento → Acesso da contabilidade</b> e colocar o seu e-mail: <b>${esc(r.convite.email)}</b>. A empresa aparece aqui na hora.</p></details>
    </section>`;
  if (!E.length) {
    $('#contEmpresas').innerHTML = `<div class="cartao vazio"><img src="/img/mascote.svg" alt=""><h2>Nenhuma empresa ainda</h2>
      <p>Quando um cliente liberar o seu acesso, a empresa aparece aqui com a escala, as faltas e o fechamento do mês.</p></div>${convite}`;
    $('#contCopiar').onclick = () => copiar(r.convite.link, 'Link copiado.');
    return;
  }
  $('#contEmpresas').innerHTML = `<div class="cont-resumo">
      <div><b>${E.length}</b><span>${E.length === 1 ? 'empresa' : 'empresas'}</span></div>
      <div><b>${pessoas}</b><span>colaboradores</span></div>
      ${base ? `<div><b>${fechadas}<small>/${base}</small></b><span>fecharam ${mAnt}</span></div>` : `<div><b>${E.filter(e => e.fechados.includes(r.mes_atual)).length}<small>/${E.length}</small></b><span>fecharam ${mesLongo(r.mes_atual)}</span></div>`}
      <div class="${comPend ? 'tem' : ''}"><b>${comPend}</b><span>com pendência</span></div>
    </div>
    <div class="cont-barra">
      <input type="search" id="contBusca" placeholder="Buscar empresa, CNPJ ou cidade" aria-label="Buscar empresa" value="${esc(contBusca)}">
      <div class="cont-filtro" role="group" aria-label="Filtrar empresas">${[['todas', 'Todas'], ['pend', 'Com pendência'], ['ok', 'Em dia']].map(([k, t]) => `<button type="button" data-cf="${k}" aria-pressed="${contFiltro === k}">${t}</button>`).join('')}</div>
    </div>
    <div class="cont-lista" id="contLista"></div>
    ${convite}`;
  const pinta = () => {
    const b = contBusca.trim().toLowerCase(), so = x => String(x || '').toLowerCase(), dig = b.replace(/\D/g, '');
    const lista = E.filter(e => (contFiltro === 'todas' || (contFiltro === 'pend' ? e.pend.length : !e.pend.length))
      && (!b || [e.empresa, e.nome_fantasia, e.cidade, e.dono_nome].some(x => so(x).includes(b)) || (dig.length >= 3 && (e.cnpj || '').includes(dig))));
    $('#contLista').innerHTML = lista.length ? lista.map(e => {
      const nome = e.nome_fantasia || e.empresa;
      const zap = (e.dono_whatsapp || '').replace(/\D/g, ''), fone = zap.length >= 10 ? (zap.length <= 11 ? '55' + zap : zap) : '';
      const cobra = `Oi, ${nomeCurto(e.dono_nome || '')}! Aqui é ${eu.nome}, da contabilidade. Pode fechar a competência ${mAnt} na Sua Escala 5x2? É em Menu → Fechamento → Fechar competência. Assim eu já baixo as faltas, os atestados e as férias para a folha.`;
      const meses = r.meses.map(m => {
        const antes = e.criada_mes && m < e.criada_mes, f = e.fechados.includes(m), atual = m === r.mes_atual;
        return antes ? `<span class="cm vazio" title="${mesLongo(m)}: antes de usar o app">${mesCurto(m)}</span>`
          : `<button type="button" class="cm ${f ? 'f' : atual ? 'a' : 'p'}" data-abrir="${e.id}" data-mes="${m}" title="Competência ${mesLongo(m)}: ${f ? 'fechada' : atual ? 'em andamento' : 'não fechada'}">${mesCurto(m)}</button>`;
      }).join('');
      return `<article class="cartao cont-emp">
        <div class="ce-topo">${avc(nome)}<div class="ce-nome"><h3>${esc(nome)}</h3>
          <p class="meta">${[e.cnpj && 'CNPJ ' + esc(Cadastro.mascaraCnpj(e.cnpj)), e.porte_nome && esc(e.porte_nome), (e.cidade || e.uf) && esc([e.cidade, e.uf].filter(Boolean).join('/'))].filter(Boolean).join(' · ')}</p></div></div>
        <div class="ce-pend">${e.pend.length ? e.pend.map(p => `<span class="ce-chip ${p.c}">${p.t}</span>`).join('') : '<span class="ce-chip ok">Em dia</span>'}</div>
        <div class="ce-nums">
          <div><b>${e.funcionarios}</b><span>${e.funcionarios === 1 ? 'colaborador' : 'colaboradores'} em ${plural(e.unidades, 'unidade', 'unidades')}</span></div>
          <div><b>${e.faltas_atestados_at}</b><span>faltas e atestados em ${mesAtNome}</span></div>
          <div><b>${e.ausentes_hoje}</b><span>${e.ausentes_hoje === 1 ? 'ausente' : 'ausentes'} hoje${e.ferias_hoje ? ` (${e.ferias_hoje} em férias)` : ''}</span></div>
        </div>
        <div class="ce-meses" role="group" aria-label="Competências dos últimos 6 meses">${meses}</div>
        <p class="ce-dono">${esc(e.dono_nome || '')}${e.dono_acesso ? ` entrou no app ${quandoFoi(e.dono_acesso)}` : ''}${e.visto_em ? ` · você abriu ${quandoFoi(e.visto_em)}` : ''}</p>
        <div class="acoes">
          ${e.nova ? '' : `<button class="btn pq ${e.fechou_ant ? '' : 'sec'}" data-abrir="${e.id}" data-mes="${r.mes_anterior}">${e.fechou_ant ? 'Baixar' : 'Ver'} fechamento de ${mAnt}</button>`}
          <button class="btn pq sec" data-abrir="${e.id}">Ver a escala</button>
          ${!e.nova && !e.fechou_ant ? (fone ? `<a class="btn pq sec" href="https://wa.me/${fone}?text=${encodeURIComponent(cobra)}" target="_blank" rel="noopener">Pedir o fechamento</a>`
            : e.dono_email ? `<a class="btn pq sec" href="mailto:${esc(e.dono_email)}?subject=${encodeURIComponent('Fechamento de ' + mAnt)}&body=${encodeURIComponent(cobra)}">Pedir o fechamento</a>` : '') : ''}
        </div>
      </article>`;
    }).join('') : '<p class="dica" style="padding:20px 0">Nenhuma empresa com esse filtro.</p>';
    $$('#contLista [data-abrir]').forEach(b => b.onclick = () => {
      gravar('conta', b.dataset.abrir); gravar('unidade', '');
      if (b.dataset.mes) try { sessionStorage.setItem('fechMes', b.dataset.mes); } catch {}
      location.hash = b.dataset.mes ? 'fechamento' : 'escala'; location.reload();
    });
  };
  pinta();
  $('#contBusca').oninput = e => { contBusca = e.target.value; pinta(); };
  $$('[data-cf]').forEach(b => b.onclick = () => { contFiltro = b.dataset.cf; $$('[data-cf]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); pinta(); });
  $('#contCopiar').onclick = () => copiar(r.convite.link, 'Link copiado.');
}

// ================= acessos =================
// quando foi (hoje 14:32, ontem 09:10, 03/12 18:00)
const quandoFoi = iso => { const d = new Date(iso), h = d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
  const dia = d.toLocaleDateString('sv-SE', {timeZone: 'America/Sao_Paulo'}), hoje = hojeIso();
  return dia === hoje ? `hoje, ${h}` : dia === soma(hoje, -1) ? `ontem, ${h}` : `${br(dia)}, ${h}`; };
async function telaAcessos() {
  const [m, atv] = await Promise.all([api('/api/membros'), api('/api/contabilidade/atividade').catch(() => [])]);
  // o que a contabilidade fez: abriu e baixou o fechamento (o dono acompanha sem precisar perguntar)
  let box = $('#atvCont'); if (!box) { box = document.createElement('section'); box.id = 'atvCont'; box.className = 'cartao atv-cont'; $('#listaMembros').after(box); }
  const temCont = m.some(x => x.papel === 'contador');
  box.hidden = !temCont;
  box.innerHTML = `<h2>O que a contabilidade fez</h2>${atv.length ? `<ul>${atv.map(a => `<li><span class="m-av">${avatar(a.usuario_id, a.nome, a.foto_em)}</span><div><b>${esc(a.nome || 'Contabilidade')}</b> <span>${esc(a.acao.charAt(0).toLowerCase() + a.acao.slice(1))}</span><small>${quandoFoi(a.criado_em)}</small></div></li>`).join('')}</ul>`
    : '<p class="dica">Ainda nada. Quando a contabilidade abrir ou baixar o fechamento, aparece aqui e no sino.</p>'}`;
  $('#listaMembros').innerHTML = m.map(x => `<li><div><span class="m-av">${avatar(x.usuario_id, x.nome, x.foto_em)}</span><b>${esc(x.nome)}</b> · ${esc(x.email)}</div>
      <div class="form-linha"><div><select data-papel="${x.id}"><option value="contador" ${x.papel === 'contador' ? 'selected' : ''}>Contador</option><option value="gestor" ${x.papel === 'gestor' ? 'selected' : ''}>Gerente</option></select></div>
      <div style="flex:0 0 auto">${x.ativo ? `<span class="badge-ok">Ativo</span>${x.ultimo_acesso ? `<small class="m-ult">Entrou ${quandoFoi(x.ultimo_acesso)}</small>` : ''}` : '<span class="badge-esp">Ainda não entrou</span>'}</div>
      <div style="flex:0 0 auto"><button class="link perigo" data-rm="${x.id}">Tirar acesso</button></div></div></li>`).join('');
  $$('[data-papel]').forEach(s => s.onchange = async () => { try { await api(`/api/membros/${s.dataset.papel}`, {method: 'PATCH', body: {papel: s.value}}); toast('Alterado.'); } catch (err) { toast(err.message); } });
  $$('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm('Tirar o acesso? A pessoa deixa de ver a empresa na hora.')) return; await api(`/api/membros/${b.dataset.rm}`, {method: 'DELETE'}); telaAcessos(); });
}
$('#formMembro').onsubmit = async e => {
  e.preventDefault(); $('#erroMembro').textContent = ''; $('#conviteBox').innerHTML = '';
  try {
    const email = $('#mEmail').value;
    const r = await api('/api/membros', {method: 'POST', body: {email, nome: $('#mNome').value, papel: $('#mPapel').value}});
    $('#conviteBox').innerHTML = `<div class="convite">Pronto. Mandamos o convite para <b>${esc(email)}</b>.${r.link ? ` Se preferir, mande o link no WhatsApp: <button type="button" class="link" id="btnCopiaConvite">Copiar link</button>` : ' A pessoa já tem conta e vê sua empresa ao entrar.'}</div>`;
    if (r.link) $('#btnCopiaConvite').onclick = () => copiar(r.link, 'Link copiado.');
    $('#mEmail').value = $('#mNome').value = ''; telaAcessos();
  } catch (err) { $('#erroMembro').textContent = err.message; }
};

// ================= empresa =================
async function telaEmpresa() {
  const [c, h] = await Promise.all([api('/api/empresa'), api('/api/historico')]);
  $('#emAviso').innerHTML = c.cadastro_em ? '' : '<div class="aviso amarelo">Falta completar o cadastro da empresa. <button class="link" data-ir="cadastro">Completar passo a passo ›</button></div>';
  $('#emNome').value = c.nome; $('#emRazao').value = c.razao_social; $('#emCidade').value = c.cidade;
  $('#emCnpj').value = Cadastro.mascaraCnpj(c.cnpj); $('#emCnpjOk').textContent = '';
  $('#emPorte').innerHTML = Object.entries(Cadastro.PORTES).map(([k, [n, d]]) => `<label><input type="radio" name="emPorte" value="${k}" ${c.porte === k ? 'checked' : ''}>${n}<small>${d}</small></label>`).join('');
  $('#emUf').innerHTML = '<option value="">—</option>' + c.ufs.map(u => `<option ${c.uf === u ? 'selected' : ''}>${u}</option>`).join('');
  $('#emFer').value = c.feriados_locais.map(md => md.slice(3) + '/' + md.slice(0, 2)).join(', ');
  $('#emResp').value = c.responsavel; $('#emTel').value = Cadastro.mascaraTel(c.telefone);
  $('#emCargo').innerHTML = '<option value="">—</option>' + [...new Set([...Cadastro.CARGOS, c.responsavel_cargo].filter(Boolean))].map(x => `<option ${x === c.responsavel_cargo ? 'selected' : ''}>${esc(x)}</option>`).join('');
  $('#emCep').value = Cadastro.mascaraCep(c.cep); $('#emEnd').value = c.endereco;
  $('#emSeg').innerHTML = '<option value="">—</option>' + SEG_ORDEM.map(k => `<option value="${k}" ${c.segmento === k ? 'selected' : ''}>${esc(seg(k).nome)}</option>`).join('');
  $('#emFunc').value = c.funcionarios_qtd || ''; $('#emUnid').value = c.unidades_qtd || '';
  $('#emOrigem').innerHTML = '<option value="">—</option>' + Object.entries(Cadastro.ORIGENS).map(([k, [n]]) => `<option value="${k}" ${c.como_conheceu === k ? 'selected' : ''}>${n}</option>`).join('');
  $('#emOrigemOutro').value = c.como_conheceu_outro; $('#emOrigemOutroBox').classList.toggle('hide', c.como_conheceu !== 'outro');
  pintaLogoEmpresa();
  $('#listaHist').innerHTML = h.length ? `<table class="tab"><tbody>${h.slice(0, 60).map(x => `<tr><td class="dica" style="white-space:nowrap">${new Date(x.criado_em).toLocaleString('pt-BR', {dateStyle: 'short', timeStyle: 'short'})}</td><td>${esc(x.quem)}: ${esc(x.acao)}</td></tr>`).join('')}</tbody></table>`
    : '<p class="dica">Nada registrado ainda.</p>';
}
$('#emCnpj').oninput = e => {
  e.target.value = Cadastro.mascaraCnpj(e.target.value);
  const v = Cadastro.soCnpj(e.target.value), st = $('#emCnpjOk');
  st.className = 'q-valida ' + (v.length === 14 ? (Cadastro.cnpjValido(v) ? 'ok' : 'ruim') : '');
  st.textContent = v.length === 14 ? (Cadastro.cnpjValido(v) ? 'CNPJ confere' : 'Esse CNPJ não confere') : '';
};
$('#emTel').oninput = e => { e.target.value = Cadastro.mascaraTel(e.target.value); };
// logomarca: o navegador reduz para até 600x200 (PNG, mantém o fundo transparente) antes de enviar
async function pintaLogoEmpresa() {
  const img = await logoEmpresa();
  $('#emLogoPrev').innerHTML = img ? `<img src="${img.src}" alt="Logomarca da empresa">` : '<span class="dica">Sem logomarca</span>';
  $('#emLogoTirar').hidden = !img;
  pintaCores(img);
}
// as cores que mais aparecem na logo (sem branco, preto, cinza e transparente), juntando tons parecidos
function coresDaLogo(img, max = 4) {
  if (!img) return [];
  const cv = document.createElement('canvas'), k = Math.min(1, 120 / Math.max(img.naturalWidth, img.naturalHeight));
  cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
  const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, cv.width, cv.height);
  const d = ctx.getImageData(0, 0, cv.width, cv.height).data, grupos = new Map();
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]]; if (a < 200) continue;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (mx - mn < 40 || mx < 40) continue;
    const ch = [r, g, b].map(v => v >> 5).join(','), x = grupos.get(ch) || {n: 0, r: 0, g: 0, b: 0};
    x.n++; x.r += r; x.g += g; x.b += b; grupos.set(ch, x);
  }
  const hex = m => '#' + [m.r / m.n, m.g / m.n, m.b / m.n].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const dist = (a, b) => Math.hypot(...[1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
  const out = [];
  for (const m of [...grupos.values()].filter(m => m.n >= 6).sort((a, b) => b.n - a.n)) { const h = hex(m); if (out.every(o => dist(o, h) > 60)) out.push(h); if (out.length >= max) break; }
  return out;
}
const corDaLogo = img => coresDaLogo(img, 1)[0] || null;
// cartão Cores da escala: escolhe, vê a prévia e salva
const PADRAO_TRAB = ['#1351b4', '#168821', '#0c1b33', '#c4161c'], PADRAO_FOLGA = ['#ffcd07', '#f97316', '#9ae6b4', '#cbd5e1'];
let cxEsc = {trab: null, folga: null, logo: []};
function pintaCores(img) {
  cxEsc = {trab: conta?.cor_marca || null, folga: conta?.cor_folga || null, logo: coresDaLogo(img)};
  $('#cxDaLogo').hidden = !cxEsc.logo.length; desenhaCores();
}
function desenhaCores() {
  const bolas = (id, chave, padrao) => {
    const lista = [...new Set([...cxEsc.logo, ...padrao].map(c => c.toLowerCase()))].slice(0, 6), atual = (cxEsc[chave] || padrao[0]).toLowerCase();
    const extra = lista.includes(atual) ? '' : `<button type="button" role="radio" aria-checked="true" aria-label="Cor ${atual}" data-c="${atual}" style="background:${atual}"></button>`;
    $(id).innerHTML = lista.map(c => `<button type="button" role="radio" aria-checked="${c === atual}" aria-label="Cor ${c}" data-c="${c}" style="background:${c}"></button>`).join('') + extra
      + `<label class="cx-mais" title="Outra cor"><span>+</span><input type="color" value="${atual}" aria-label="Escolher outra cor"></label>`;
    $(id).querySelectorAll('button').forEach(b => b.onclick = () => { cxEsc[chave] = b.dataset.c === padrao[0] ? null : b.dataset.c; desenhaCores(); });
    $(id).querySelector('input').oninput = e => { cxEsc[chave] = e.target.value; desenhaCores(); };
  };
  bolas('#cxTrab', 'trab', PADRAO_TRAB); bolas('#cxFolga', 'folga', PADRAO_FOLGA);
  const [tf, tt] = corTrabalho(cxEsc.trab), [ff, ft] = corFolga(cxEsc.folga), img = logoCache.img;
  const cel = c => c === 'F' ? `<span class="c" style="background:${ff};color:${ft};font-weight:800">FOLGA</span>` : `<span class="c" style="background:${tf};color:${tt}">Trab.</span>`;
  const linhas = [['Ana', 'TTFTT'], ['Bruno', 'FTTTT'], ['Carla', 'TTTFT']];
  $('#cxPrev').innerHTML = `<div class="cx-topo" style="border-color:${cxEsc.trab || '#d5dce6'}">${img ? `<img src="${img.src}" alt="">` : `<span class="cx-marca" style="${cxEsc.trab ? `background:${escuroDe(cxEsc.trab)}` : ''}">Sua escala</span>`}<b>${esc(nomeVisao?.() || '')}</b></div>
    <div class="cx-tab"><span></span>${['Seg', 'Ter', 'Qua', 'Qui', 'Sex'].map(d => `<span class="d">${d}</span>`).join('')}
    ${linhas.map(([n, l]) => `<span class="n">${n}</span>${[...l].map(cel).join('')}`).join('')}</div>`;
  const mudou = (cxEsc.trab || null) !== (conta?.cor_marca || null) || (cxEsc.folga || null) !== (conta?.cor_folga || null);
  $('#cxSalvar').disabled = !mudou; $('#cxSalvar').textContent = mudou ? 'Salvar cores' : 'Cores salvas';
  $('#cxPadrao').hidden = !cxEsc.trab && !cxEsc.folga;
}
async function salvaCor(cor, folga) {
  try { const r = await api('/api/empresa/cor', {method: 'PUT', body: {cor, folga}}); conta.cor_marca = r.cor_marca; conta.cor_folga = r.cor_folga;
    cxEsc.trab = r.cor_marca; cxEsc.folga = r.cor_folga; desenhaCores(); toast(cor || folga ? 'Cores salvas. A escala já sai com elas.' : 'Voltou às cores padrão.'); }
  catch (err) { $('#emLogoErro').textContent = err.message; }
}
$('#cxSalvar').onclick = () => salvaCor(cxEsc.trab, cxEsc.folga);
$('#cxPadrao').onclick = () => { cxEsc.trab = cxEsc.folga = null; desenhaCores(); };
$('#emLogoArq').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; $('#emLogoErro').textContent = '';
  if (!f) return;
  try {
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) throw new Error('Use uma imagem em PNG, JPG ou WebP.');
    const url = URL.createObjectURL(f);
    const im = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => falha(new Error('Não foi possível abrir essa imagem.')); i.src = url; });
    URL.revokeObjectURL(url);
    const k = Math.min(1, 600 / im.naturalWidth, 200 / im.naturalHeight), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    let arq = await new Promise(r => cv.toBlob(r, 'image/png'));
    if (arq && arq.size > 280 * 1024) arq = await new Promise(r => cv.toBlob(r, 'image/webp', 0.9));
    const r = await fetch('/api/empresa/logo', {method: 'PUT', credentials: 'same-origin', headers: {'Content-Type': arq.type, ...(conta?.id ? {'x-conta': conta.id} : {})}, body: arq});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'Não foi possível salvar a logomarca.');
    conta.logo_em = j.logo_em; await pintaLogoEmpresa();
    toast('Logomarca salva. Escolha abaixo as cores da escala: as da sua logo já aparecem primeiro.');
  } catch (err) { $('#emLogoErro').textContent = err.message; }
};
$('#emLogoTirar').onclick = async () => {
  if (!confirm('Tirar a logomarca da escala?')) return;
  try { await api('/api/empresa/logo', {method: 'DELETE'}); conta.logo_em = null; await pintaLogoEmpresa(); toast('Logomarca tirada.'); }
  catch (err) { $('#emLogoErro').textContent = err.message; }
};
$('#emCep').oninput = async e => {
  e.target.value = Cadastro.mascaraCep(e.target.value);
  const d = Cadastro.soNum(e.target.value); if (d.length !== 8) return;
  try { const r = await api('/api/cep/' + d); $('#emUf').value = r.uf; if (r.cidade) $('#emCidade').value = r.cidade; if (r.endereco && !$('#emEnd').value) $('#emEnd').value = r.endereco + ', '; } catch {}
};
$('#emOrigem').onchange = () => $('#emOrigemOutroBox').classList.toggle('hide', $('#emOrigem').value !== 'outro');
$('#formEmpresa').onsubmit = async e => {
  e.preventDefault(); $('#erroEmpresa').textContent = '';
  try {
    await api('/api/empresa', {method: 'PUT', body: {nome: $('#emNome').value, razao_social: $('#emRazao').value, cnpj: $('#emCnpj').value, porte: $('input[name=emPorte]:checked')?.value,
      uf: $('#emUf').value, cidade: $('#emCidade').value, feriados_locais: $('#emFer').value, responsavel: $('#emResp').value, responsavel_cargo: $('#emCargo').value,
      telefone: $('#emTel').value, cep: $('#emCep').value, endereco: $('#emEnd').value.replace(/,\s*$/, ''), segmento: $('#emSeg').value,
      funcionarios_qtd: $('#emFunc').value, unidades_qtd: $('#emUnid').value, como_conheceu: $('#emOrigem').value, como_conheceu_outro: $('#emOrigemOutro').value}});
    conta = await api('/api/conta'); pintaTopo(); pintaLateral(); toast('Dados da empresa salvos.');
  } catch (err) { $('#erroEmpresa').textContent = err.message; }
};

// ================= minha conta =================
function telaConta() { window.AppIOS?.pintaConta($('#mcIphone')); pintaAvatares(); pintaPlano(); $('#contaEmail').textContent = eu.email; $('#mcNome').value = eu.nome || ''; $('#mcZap').value = eu.whatsapp || ''; }
$('#formConta').onsubmit = async e => {
  e.preventDefault();
  try { await api('/api/eu', {method: 'PUT', body: {nome: $('#mcNome').value, whatsapp: $('#mcZap').value}}); eu = semCompraNoApp(await api('/api/eu')); toast('Salvo.'); } catch (err) { toast(err.message); }
};
$('#formTrocaSenha').onsubmit = async e => {
  e.preventDefault(); $('#erroSenhaConta').textContent = '';
  try { await api('/api/eu/senha', {method: 'POST', body: {atual: $('#mcAtual').value, nova: $('#mcNova').value}}); $('#mcAtual').value = $('#mcNova').value = ''; toast('Senha trocada.'); }
  catch (err) { $('#erroSenhaConta').textContent = err.message; }
};

$('#mcExcluir').onclick = () => {
  const dono = conta?.papel === 'dono';
  folha(`<h2>Excluir minha conta</h2>
    <p>${dono ? 'Vamos apagar agora o seu login, a empresa, as unidades, a equipe, as escalas, os fechamentos e as conversas. Gerentes e contador perdem o acesso.' : 'Vamos apagar agora o seu login e o seu acesso às empresas. Os dados de cada empresa continuam com ela.'}</p>
    <p style="margin-top:8px"><b>Não dá para desfazer.</b> ${dono ? 'O tempo que falta do seu plano também se perde. Se precisar, baixe antes as escalas e os fechamentos.' : ''}</p>
    <form id="formExcluir">
      <label for="exSenha">Sua senha</label><input id="exSenha" type="password" autocomplete="current-password" required>
      <label for="exConfirma">Escreva EXCLUIR para confirmar</label><input id="exConfirma" autocomplete="off" autocapitalize="characters" required>
      <p class="erro" id="exErro" role="alert"></p>
      <div class="lado" style="margin-top:14px"><button type="button" class="btn sec" id="exCancelar">Cancelar</button><button class="btn perigo" id="exOk">Excluir de vez</button></div>
    </form>
    <p class="dica" style="margin-top:12px">O registro das compras fica guardado pelo prazo da lei fiscal. As cópias de segurança somem em até 14 dias.</p>`);
  $('#exCancelar').onclick = fechaFolha;
  $('#formExcluir').onsubmit = async e => {
    e.preventDefault(); $('#exErro').textContent = ''; $('#exOk').disabled = true;
    try {
      await api('/api/eu/excluir', {method: 'POST', body: {senha: $('#exSenha').value, confirma: $('#exConfirma').value}});
      // limpa o aparelho, menos a marca do app da Play Store (sem ela apareceriam links de compra)
      try { const and = localStorage.getItem('appAndroid'); localStorage.clear(); sessionStorage.clear(); if (and) localStorage.setItem('appAndroid', and); } catch {}
      location.href = '/excluir-conta?feito=1';
    } catch (err) { $('#exErro').textContent = err.message; $('#exOk').disabled = false; }
  };
};

try { const m = sessionStorage.getItem('fechMes'); if (m) { $('#fechMes').value = m; sessionStorage.removeItem('fechMes'); } } catch {}
if (tokenAcesso) telaSenha(); else iniciar();

// ================= Agenda: a semana como uma agenda (colunas por dia, eixo de horas, turnos em blocos) =================
let agFiltro = new Set(); // funções escondidas na legenda
const AG_COR = [['#1351b4', '#e8f0fb'], ['#168821', '#e3f5e1'], ['#8a6400', '#fff5c2'], ['#4b2a9a', '#ece7fb'], ['#0b7a8a', '#dff4f6'], ['#c2571a', '#fde9dc'], ['#566173', '#eef1f5']];
const minDia = t => { if (!t) return null; const [h, m] = String(t || '').split(':').map(Number); return isNaN(h) ? null : h * 60 + (m || 0); };
const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
function turnoDe(fid, d) {
  const f = funcs.find(x => x.id === fid) || {}, fn = (atual.funcoes || []).find(x => x.nome === f.cargo) || {}, hd = horaDoDia(f, d, d == null ? null : soma(semData, d)) || {};
  let ini = minDia(hd.entrada || f.entrada || fn.entrada || atual.abre) ?? 480, fim = minDia(hd.saida || f.saida || fn.saida);
  const intervalo = +(f.intervalo_min ?? fn.intervalo ?? 60) || 0;
  if (fim == null) fim = ini + Math.round((+atual.horas_dia || 8) * 60) + intervalo;
  if (fim <= ini) fim += 1440;
  // dia curto com horário próprio: até 4h sem intervalo, até 6h 15 min
  const iv = hd.entrada && fim - ini <= 360 ? Math.min(intervalo, fim - ini > 240 ? 15 : 0) : intervalo;
  return { ini, fim: Math.min(fim, ini + 16 * 60), intervalo: iv };
}
function htmlAgenda(e, sem) {
  const hoje = hojeIso(), funcoes = [...new Set(e.funcionarios.map(f => f.cargo || 'Equipe'))];
  const cor = c => AG_COR[funcoes.indexOf(c) % AG_COR.length];
  const visiveis = e.funcionarios.map((f, i) => ({ ...f, i, cargo: f.cargo || 'Equipe' })).filter(f => !agFiltro.has(f.cargo) && naVisao(f));
  const turnos = visiveis.map(f => ({ ...f, ...turnoDe(f.id) }));
  const h0 = Math.floor(Math.min(...turnos.map(t => t.ini), 24 * 60) / 60) * 60, h1 = Math.ceil(Math.max(...turnos.map(t => t.fim), h0 + 60) / 60) * 60;
  const PX = 22; // pixels por 30 min
  const y = m => (m - h0) / 30 * PX, alt = (h1 - h0) / 30 * PX;
  const eixo = [];
  for (let m = h0; m < h1; m += 60) eixo.push(`<span style="top:${y(m)}px">${hhmm(m)}</span>`);
  const colunas = DIAS.map((d, k) => {
    const data = soma(semData, k), fer = Escala.feriado(data, ctxU());
    const cab = `<div class="ag-cab ${data === hoje ? 'hoje' : ''}"><small>${d}</small><b>${Number(data.slice(8))}</b>${fer ? `<em title="${esc(fer)}">feriado</em>` : ''}</div>`;
    if (!e.abertos[k]) return { cab, dia: '<p class="ag-folgas">Fechado</p>', blocos: '<div class="ag-fechado">Fechado</div>' };
    const folgas = turnos.filter(t => sem[t.i][k] === 'F').map(t => esc(t.nome));
    const doDia = turnos.map(t => ({...t, ...turnoDe(t.id, k)})).filter(t => sem[t.i][k] === 'T' || COD[sem[t.i][k]]).sort((a, b) => a.ini - b.ini || a.fim - b.fim);
    // turnos que se sobrepõem ficam lado a lado (como na agenda do Google)
    let grupo = [], fimGrupo = -1;
    const fecha = () => { const n = Math.max(...grupo.map(t => t.lane)) + 1; grupo.forEach(t => t.n = n); grupo = []; };
    const fins = []; doDia.forEach(t => { if (t.ini >= fimGrupo && grupo.length) { fecha(); fins.length = 0; } let l = fins.findIndex(f => f <= t.ini); if (l < 0) { l = fins.length; fins.push(0); } fins[l] = t.fim; t.lane = l; grupo.push(t); fimGrupo = Math.max(fimGrupo, t.fim); });
    if (grupo.length) fecha();
    const blocos = doDia.map(t => {
      const c = sem[t.i][k], ausente = COD[c], [forte, claro] = cor(t.cargo), meio = t.ini + Math.round((t.fim - t.ini - t.intervalo) / 2);
      const rotulo = `${t.nome}, ${t.cargo}, ${hhmm(t.ini % 1440)} às ${hhmm(t.fim % 1440)}${ausente ? ', ' + COD[c] : ''}`;
      const pausa = t.intervalo && !ausente ? `<i class="ag-pausa" style="top:${y(meio) - y(t.ini)}px;height:${t.intervalo / 30 * PX}px"></i>` : '';
      const n = t.n, estreito = n >= 3;
      return `<button type="button" class="ag-bloco ${ausente ? 'ausente' : ''} ${estreito ? 'estreito' : ''}" data-ag="${t.i}:${k}" aria-label="${esc(rotulo)}" title="${esc(rotulo)}"
        style="top:${y(t.ini)}px;height:${Math.max(18, y(t.fim) - y(t.ini))}px;left:calc(${t.lane} * 100% / ${n});width:calc(100% / ${n} - 3px);--forte:${forte};--claro:${claro}">
        ${pausa}<b>${esc(estreito ? iniciaisDe(t.nome) : t.nome)}</b><small>${ausente ? esc(COD[c]) : `${hhmm(t.ini % 1440)}–${hhmm(t.fim % 1440)}`}</small></button>`;
    }).join('');
    return { cab, dia: `<p class="ag-folgas">${folgas.length ? `<b>Folga:</b> ${folgas.join(', ')}` : ''}</p>`, blocos };
  });
  const linhas = []; for (let m = h0; m < h1; m += 30) linhas.push(`<i class="${m % 60 ? 'meia' : ''}" style="top:${y(m)}px"></i>`);
  const segHoje = segundaDe(hoje);
  return `<div class="ag-topo"><button type="button" class="btn sec pq" id="agHoje" ${semData === segHoje ? 'disabled' : ''}>Hoje</button>
      <div class="ag-legenda" role="group" aria-label="Filtrar por função">${funcoes.map(c => `<button type="button" data-agf="${esc(c)}" aria-pressed="${!agFiltro.has(c)}" class="${agFiltro.has(c) ? 'off' : ''}" style="--forte:${cor(c)[0]};--claro:${cor(c)[1]}">${esc(c)}</button>`).join('')}</div></div>
    <div class="ag" style="--alt:${alt}px">
      <div class="ag-grade">
        <div class="ag-canto"></div>${colunas.map(c => c.cab).join('')}
        <div class="ag-canto dia">Dia todo</div>${colunas.map(c => `<div class="ag-diatodo">${c.dia}</div>`).join('')}
        <div class="ag-eixo">${eixo.join('')}</div>${colunas.map((c, k) => `<div class="ag-col ${soma(semData, k) === hoje ? 'hoje' : ''}"><div class="ag-linhas">${linhas.join('')}</div>${c.blocos}</div>`).join('')}
      </div></div>`;
}
function ligaAgenda() {
  $$('#escCorpo [data-ag]').forEach(b => b.onclick = () => { const [f, d] = b.dataset.ag.split(':').map(Number); diaSel = d; if (podeEditar()) folhaPessoaDia(f, d); });
  $$('#escCorpo [data-agf]').forEach(b => b.onclick = () => { const c = b.dataset.agf; agFiltro.has(c) ? agFiltro.delete(c) : agFiltro.add(c); if (agFiltro.size >= new Set(semana.escala.funcionarios.map(f => f.cargo || 'Equipe')).size) agFiltro.delete(c); desenhaSemana(); });
  const h = $('#agHoje'); if (h) h.onclick = () => { semData = segundaDe(hojeIso()); diaSel = null; telaEscala(); };
  // no celular, começa no dia de hoje (3 dias por tela, arrasta para os lados)
  const g = $('#escCorpo .ag'), hoje = $('#escCorpo .ag-col.hoje');
  if (g && hoje && g.scrollWidth > g.clientWidth) g.scrollLeft = Math.max(0, hoje.offsetLeft - g.querySelector('.ag-eixo').offsetWidth);
}

// tabelas largas (.rolagem): marca quando há mais para o lado (a borda direita esmaece) e quando chegou ao fim
function medeRolagens() {
  $$('#principal .rolagem').forEach(el => {
    const sobra = el.scrollWidth - el.clientWidth;
    el.classList.toggle('rola', sobra > 4); el.classList.toggle('rola-fim', sobra > 4 && el.scrollLeft >= sobra - 4);
  });
}
(() => {
  let espera = 0; const agenda = () => { if (!espera) espera = requestAnimationFrame(() => { espera = 0; medeRolagens(); }); };
  document.addEventListener('scroll', e => { if (e.target?.classList?.contains('rolagem')) agenda(); }, true);
  window.addEventListener('resize', agenda);
  new MutationObserver(agenda).observe($('#principal'), {childList: true, subtree: true});
})();

// plantão (12x36, 24x48, 24x72, 4x2): colegas no mesmo esquema e sugestão que reveza com eles (um em cada dia do ciclo)
function colegas12x36(f, r = f.regime) { return (funcs || []).filter(c => c.id !== f.id && c.regime === r && Escala.ehCiclo(r) && c.plantao_inicio && (!f.cargo || !c.cargo || c.cargo === f.cargo)); }
function mesmoPlantao(a, b, r = '12x36') { const n = Escala.CICLOS[r]?.ciclo || 2, d = Math.round((new Date(String(a).slice(0, 10) + 'T12:00:00') - new Date(String(b).slice(0, 10) + 'T12:00:00')) / 864e5); return ((d % n) + n) % n === 0; }
function plantaoSugerido(f, r = Escala.ehCiclo(f.regime) ? f.regime : '12x36') {
  const h = hojeIso(), cs = colegas12x36(f, r), n = Escala.CICLOS[r].ciclo;
  // o dia do ciclo com menos colegas começando
  const conta = Array.from({length: n}, (_, k) => cs.filter(c => mesmoPlantao(c.plantao_inicio, soma(h, k), r)).length);
  return soma(h, conta.indexOf(Math.min(...conta)));
}

// almoço em minutos: as durações mais usadas (1h36 = 2h menos os 24 min da semana de 42h)
function opcoesAlmoco(v) {
  const base = [0, 15, 30, 45, 60, 72, 75, 84, 90, 96, 105, 120, 150, 180];
  const lista = v != null && !base.includes(+v) ? [...base, +v].sort((a, b) => a - b) : base;
  const rot = m => m === 0 ? 'Sem intervalo' : m < 60 ? `${m} minutos` : Escala.hm(m / 60);
  return `<option value="" ${v == null ? 'selected' : ''}>Não informado</option>` + lista.map(m => `<option value="${m}" ${v != null && +v === m ? 'selected' : ''}>${rot(m)}</option>`).join('');
}

// ================= modos de ver: por colaborador e agenda (dia, semana e mês) =================
const ICO_VER = {
  quadro: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9 4.5v15"/>',
  pessoa: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>',
  agenda: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M7 13.5h5M7 17h8"/>'
};
// foto do colaborador: as iniciais num círculo, com uma cor fixa para cada nome
// escudo do cargo de confiança (gerente), ao lado do nome
// olhinho ao lado do nome: esconde a pessoa da escala enviada (imagem, PDF, planilha, link da equipe); ela continua trabalhando
const OLHO_ABERTO = '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>';
const OLHO_FECHADO = '<path d="M3 3l18 18M10.6 6.1A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.7M6.3 7.6C3.9 9.3 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.7 0 3.2-.5 4.4-1.2M9.9 10a3 3 0 0 0 4.2 4.2"/>';
const olho = f => !f?.id || !podeEditar() ? '' : `<button type="button" class="olho${f.oculto ? ' fechado' : ''}" data-olho="${f.id}" aria-pressed="${!!f.oculto}" title="${f.oculto ? 'Escondido da escala enviada. Toque para mostrar' : 'Esconder da escala enviada'}" aria-label="${f.oculto ? 'Mostrar' : 'Esconder'} ${esc(f.nome)} na escala enviada"><svg viewBox="0 0 24 24" aria-hidden="true">${f.oculto ? OLHO_FECHADO : OLHO_ABERTO}</svg></button>`;
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-olho]'); if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  const fid = +b.dataset.olho, oc = b.getAttribute('aria-pressed') !== 'true';
  try {
    await api(`/api/funcionarios/${fid}/oculto`, {method: 'PUT', body: {oculto: oc}});
    const marca = l => (l || []).forEach(x => { if (x?.id === fid) x.oculto = oc; });
    marca(semana?.escala?.funcionarios); marca(funcs); (semsMes || []).forEach(w => marca(w.funcionarios)); (mesTodasDados || []).forEach(u => (u.sems || []).forEach(w => marca(w.funcionarios)));
    const nome = (funcs || []).find(x => x.id === fid)?.nome || semana?.escala?.funcionarios?.find(x => x.id === fid)?.nome || '';
    if (modoEsc === 'mes') desenhaMes(); else desenhaSemana();
    toast(oc ? `${nomeCurto(nome)} não aparece mais na escala enviada. Continua trabalhando normalmente.` : `${nomeCurto(nome)} volta a aparecer na escala enviada.`);
  } catch (err) { toast(err.message); }
});
// cadeado no cabeçalho do dia: aberto (cinza) = a unidade abre, fechado (vermelho) = fechada no dia.
// Feriado com a unidade aberta ganha o cadeado em amarelo e "Fechar?", para lembrar que dá para fechar.
const CAD_ABERTO = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/>';
const CAD_FECHADO = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
function cadeadoDia(aberto, fer) {
  const cls = aberto ? (fer ? 'cad-dia sugere' : 'cad-dia') : 'cad-dia fechado';
  const txt = aberto ? (fer ? 'Fechar?' : '') : 'Fechada';
  return `<span class="${cls}" title="${aberto ? 'Fechar a unidade neste dia' : 'Unidade fechada neste dia. Toque para abrir'}"><svg viewBox="0 0 24 24" aria-hidden="true">${aberto ? CAD_ABERTO : CAD_FECHADO}</svg>${txt ? `<b>${txt}</b>` : ''}<i class="sr">${aberto ? 'Fechar a unidade neste dia' : 'Abrir a unidade neste dia'}</i></span>`;
}
// fechar ou abrir a unidade num dia só: toque no cabeçalho do dia (Semana)
function folhaDiaUnidade(data, aberto) {
  const f = Escala.feriado(data, ctxU()), nomeDia = `${dataLonga(data)}${f ? ' · ' + f : ''}`;
  const cad = (fechado, cls = '') => `<svg class="du-cad ${cls}" viewBox="0 0 24 24" aria-hidden="true">${fechado ? CAD_FECHADO : CAD_ABERTO}</svg>`;
  // os dois botões do mesmo tamanho, cada um com o cadeado do que vai acontecer (no celular, um embaixo do outro)
  folha(`<div class="du-topo">${cad(!aberto, aberto ? '' : 'fechado')}<div><h2>${aberto ? 'Fechar a unidade neste dia?' : 'Abrir a unidade neste dia?'}</h2><p class="dica" style="margin-top:4px">${esc(atual.nome)} · ${esc(nomeDia)}</p></div></div>
      <p style="margin-top:10px">${aberto ? 'Ninguém trabalha nesse dia e ele conta como descanso de todos, fora das 2 folgas da semana.' : 'A equipe volta a trabalhar nesse dia, com o mínimo de pessoas de sempre.'} A semana é refeita na hora.</p>
      <div class="lado du-bts" style="margin-top:14px">
        <button class="btn cheio" id="duSim">${cad(aberto)}<span>${aberto ? 'Fechar neste dia' : 'Abrir neste dia'}</span></button>
        <button class="btn sec" id="duNao">${cad(!aberto)}<span>${aberto ? 'Deixar aberta' : 'Deixar fechada'}</span></button>
      </div>`);
  $('#duNao').onclick = fechaFolha;
  $('#duSim').onclick = async () => {
    const b = $('#duSim'); b.disabled = true; b.querySelector('span').textContent = 'Refazendo a semana…';
    try {
      const r = await api(`/api/equipes/${atual.id}/dia`, {method: 'PUT', body: {data, fecha: aberto}});
      atual.feriados_config = r.feriados_config; const eq = equipes.find(x => x.id === atual.id); if (eq) eq.feriados_config = r.feriados_config;
      fechaFolha(); semana = null; semsMes = null; telaEscala();
      toast(aberto ? `Pronto. ${atual.nome} fecha em ${dm(data)}.` : `Pronto. ${atual.nome} abre em ${dm(data)}.`);
    } catch (e) { b.disabled = false; b.querySelector('span').textContent = aberto ? 'Fechar neste dia' : 'Abrir neste dia'; toast(e.message); }
  };
}
document.addEventListener('click', ev => {
  const th = ev.target.closest('[data-dia-un]'); if (!th) return;
  folhaDiaUnidade(th.dataset.diaUn, th.dataset.aberto === '1');
});
document.addEventListener('keydown', ev => { const th = ev.target.closest?.('[data-dia-un]'); if (th && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); folhaDiaUnidade(th.dataset.diaUn, th.dataset.aberto === '1'); } });
const escudo = f => f?.confianca ? `<svg class="escudo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Cargo de confiança"><title>Cargo de confiança</title><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>` : '';
function avc(nome, cls = '') {
  let h = 0; for (const ch of String(nome || '')) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return `<span class="avc ${cls}" style="--h:${h}" aria-hidden="true">${esc(iniciaisDe(nome))}</span>`;
}
const situacao = c => c === 'T' ? 'Trabalha' : c === 'F' ? 'Folga' : COD[c] || '–';
// Dia › Por colaborador: cada pessoa numa linha, com a situação e o horário do dia
function htmlDiaPessoas(e, sem, d, minV) {
  const data = soma(semData, d), vis = e.funcionarios.map((f, i) => ({f, i})).filter(o => naVisao(o.f));
  const ordem = {T: 0, F: 1}, T = vis.filter(o => sem[o.i][d] === 'T').length;
  vis.sort((a, b) => (ordem[sem[a.i][d]] ?? 2) - (ordem[sem[b.i][d]] ?? 2));
  return `<div class="dia-tit"><h2>${dataLonga(data)}</h2><span class="${T >= minV[d] ? 'ok' : 'baixo'}">${T} trabalhando · mínimo ${minV[d]}</span></div>
    <ul class="vp-lista">${vis.map(({f, i}) => { const c = sem[i][d], t = turnoDe(f.id, d); return `<li><button type="button" data-f="${i}">${avc(f.nome)}<span class="vp-nome"><b>${esc(f.nome)}</b><small>${esc(cargoVisivel(f) || '')}</small></span>
      <span class="vp-st st-${COD[c] ? 'A' : c}">${esc(situacao(c))}</span><span class="vp-h">${c === 'T' ? `${hhmm(t.ini % 1440)}–${hhmm(t.fim % 1440)}` : ''}</span></button></li>`; }).join('')}</ul>`;
}
// Dia › Agenda: a linha do tempo do dia, uma barra por pessoa (como uma agenda deitada)
function htmlDiaAgenda(e, sem, d) {
  const data = soma(semData, d), vis = e.funcionarios.map((f, i) => ({f, i, ...turnoDe(f.id, d)})).filter(o => naVisao(o.f));
  const trab = vis.filter(o => sem[o.i][d] === 'T' || COD[sem[o.i][d]]).sort((a, b) => a.ini - b.ini || a.f.nome.localeCompare(b.f.nome));
  const folgam = vis.filter(o => sem[o.i][d] === 'F');
  const h0 = Math.floor(Math.min(...trab.map(t => t.ini), minDia(atual.abre) ?? 480) / 60) * 60, h1 = Math.ceil(Math.max(...trab.map(t => t.fim), h0 + 8 * 60) / 60) * 60;
  const pc = m => ((m - h0) / (h1 - h0) * 100).toFixed(2) + '%';
  const horas = []; for (let m = h0; m <= h1; m += 60) horas.push(m);
  return `<div class="dia-tit"><h2>${dataLonga(data)}</h2><span>${trab.filter(o => sem[o.i][d] === 'T').length} trabalhando</span></div>
    <div class="cartao gt"><div class="gt-eixo"><span></span><div>${horas.map(m => `<i style="left:${pc(m)}">${hhmm(m % 1440).slice(0, 2)}h</i>`).join('')}</div></div>
    ${trab.map(o => { const c = sem[o.i][d], aus = COD[c]; return `<button type="button" class="gt-lin" data-f="${o.i}"><span class="gt-quem">${avc(o.f.nome)}<b>${esc(o.f.nome)}</b></span>
      <span class="gt-trilho">${horas.map(m => `<i style="left:${pc(m)}"></i>`).join('')}<em class="${aus ? 'aus' : ''}" style="left:${pc(o.ini)};width:calc(${pc(o.fim)} - ${pc(o.ini)})">${aus ? esc(aus) : `${hhmm(o.ini % 1440)} – ${hhmm(o.fim % 1440)}`}</em></span></button>`; }).join('') || '<p class="dica" style="padding:12px">Ninguém trabalha neste dia.</p>'}
    ${folgam.length ? `<p class="gt-folga"><b>Folgam:</b> ${folgam.map(o => `<button type="button" class="nm-av lk" data-f="${o.i}">${avc(o.f.nome, 'pq')}${esc(o.f.nome)}</button>`).join('')}</p>` : ''}</div>`;
}
// Semana › Agenda: um dia por linha, com quem trabalha (e o horário) e quem folga
function htmlSemanaAgenda(e, sem) {
  // semana como calendário: um dia por coluna, da esquerda para a direita (no celular, rola para o lado)
  const hoje = hojeIso(), vis = e.funcionarios.map((f, i) => ({f, i, ...turnoDe(f.id)})).filter(o => naVisao(o.f));
  return `<div class="ags" role="list">${DIAS.map((dn, d) => {
    const data = soma(semData, d), fer = Escala.feriado(data, ctxU());
    const cab = `<div class="ags-cab"><small>${dn}</small><b>${Number(data.slice(8))}</b></div>`;
    if (!e.abertos[d]) return `<div class="ags-col fechado${data === hoje ? ' hoje' : ''}" role="listitem">${cab}<p class="ags-vazio">Fechado</p></div>`;
    const t = vis.filter(o => sem[o.i][d] === 'T').map(o => ({...o, ...turnoDe(o.f.id, d)})).sort((a, b) => a.ini - b.ini || a.f.nome.localeCompare(b.f.nome));
    const f = vis.filter(o => sem[o.i][d] === 'F'), a = vis.filter(o => COD[sem[o.i][d]]);
    return `<div class="ags-col${data === hoje ? ' hoje' : ''}" role="listitem">${cab}${fer ? `<p class="ags-fer">${icoFer(fer)}<span>${esc(fer)}</span></p>` : ''}
      <div class="ags-trab">${t.map(o => `<button type="button" class="ags-p" data-ag="${o.i}:${d}">${avc(o.f.nome, 'pq')}<span><b>${esc(nomeCurto(o.f.nome))}</b><small>${hhmm(o.ini % 1440)}–${hhmm(o.fim % 1440)}</small></span></button>`).join('') || '<p class="ags-vazio">Ninguém trabalha</p>'}</div>
      ${f.length || a.length ? `<div class="ags-folga">${f.length ? `<small>Folgam</small>${f.map(o => `<span>${avc(o.f.nome, 'mi')}${esc(nomeCurto(o.f.nome))}</span>`).join('')}` : ''}${a.map(o => `<span class="aus">${avc(o.f.nome, 'mi')}${esc(nomeCurto(o.f.nome))} · ${esc(COD[sem[o.i][d]])}</span>`).join('')}</div>` : ''}</div>`;
  }).join('')}</div>`;
}
// Mês › Por colaborador: o calendário do mês de cada pessoa, com as folgas marcadas
function htmlMesPessoas(q) {
  const pad = (new Date(q.dias[0].data + 'T12:00:00').getDay() + 6) % 7;
  return `<div class="mp-grade">${q.funcs.map((f, fi) => `<div class="cartao mp"><div class="mp-top">${avc(f.nome)}<b>${esc(f.nome)}</b><span>${q.folgas[fi] == null ? 'Plantonista' : plural(q.folgas[fi], 'folga', 'folgas')} · ${fmtH(horasTrab(f, q.linhas[fi], q.dias.map(x => x.data)))}</span></div>
    <div class="mp-cal">${DIAS.map(d => `<small>${d.slice(0, 1)}</small>`).join('')}${'<i></i>'.repeat(pad)}${q.linhas[fi].map((_, k) => (c => `<i class="mc-${c === null ? 'n' : c === 'X' ? 'x' : c === 'H' ? 'F' : COD[c] ? 'A' : c}${q.dias[k].data === hojeIso() ? ' hoje' : ''}" title="${esc(br(q.dias[k].data) + ': ' + (c === null ? 'sem escala' : c === 'X' ? (q.linhas[fi][k] === 'F' ? 'não trabalha' : 'fechado') : c === 'H' ? 'feriado (' + q.dias[k].feriado + ')' : situacao(c)))}">${Number(q.dias[k].data.slice(8))}</i>`)(celMes(q, fi, k))).join('')}</div></div>`).join('')}</div>
    <p class="legenda"><span><i class="mc-T"></i>Trabalha</span><span><i class="mc-F"></i>Folga</span><span><i class="mc-A"></i>Ausência</span><span><i class="mc-x"></i>Fechado</span></p>`;
}
// Mês › Agenda: o calendário do mês, com quem folga em cada dia
function htmlMesAgenda(q) {
  const pad = (new Date(q.dias[0].data + 'T12:00:00').getDay() + 6) % 7;
  return `<div class="cartao ma"><div class="ma-cal">${DIAS.map(d => `<div class="ma-cab">${d}</div>`).join('')}${'<div class="ma-d vazio"></div>'.repeat(pad)}${q.dias.map((d, k) => {
    const folgam = q.funcs.filter((_, fi) => q.linhas[fi][k] === 'F'), aus = q.funcs.filter((_, fi) => COD[q.linhas[fi][k]]);
    const fech = !d.aberto || d.ferFechado;
    return `<div class="ma-d ${d.data === hojeIso() ? 'hoje' : ''} ${fech ? 'fech' : ''}"><b>${Number(d.data.slice(8))}</b>${d.feriado ? `<em>${icoFer(d.feriado)} ${esc(d.feriado)}</em>` : ''}
      ${!d.semana ? '' : fech ? '<span class="ma-f">Fechado</span>' : `<span class="ma-t">${q.trabalhando[k]}<span class="ma-tx"> trabalham</span></span>${folgam.length ? '<small class="ma-fl">Folgam:</small>' : ''}${folgam.map(f => `<span class="ma-p">${avc(f.nome, 'mi')}${esc(f.nome)}</span>`).join('')}${aus.length ? '<small class="ma-fl">Ausentes:</small>' : ''}${aus.map(f => `<span class="ma-p aus">${avc(f.nome, 'mi')}${esc(f.nome)}</span>`).join('')}`}</div>`;
  }).join('')}</div></div><p class="legenda"><span>Em cada dia aparecem os nomes de quem <b>folga</b>.</span></p>`;
}

// ================= Colaboradores › Funções =================
// funções da unidade: as que a empresa cadastrou; sem cadastro, as do segmento e as que a equipe já usa
function funcoesDaUnidade() {
  const proprias = (atual?.funcoes || []).map(f => f.nome).filter(Boolean);
  const base = proprias.length ? proprias : seg(atual?.setor).funcoes || [];
  return [...new Set([...base, ...funcs.map(f => f.cargo).filter(Boolean)])];
}
async function salvaFuncoes(nomes, extra = {}) {
  const e = await api(`/api/equipes/${atual.id}/funcoes`, {method: 'PUT', body: {nomes, ...extra}});
  Object.assign(atual, e); const i = equipes.findIndex(x => x.id === e.id); if (i >= 0) equipes[i] = {...equipes[i], ...e};
  funcs = await api(`/api/equipes/${atual.id}/funcionarios`); semana = null;
}
function telaFuncoes() {
  if (!atual) return ir('comecar');
  const ed = podeEditar(), nomes = funcoesDaUnidade();
  const qtd = n => funcs.filter(f => f.cargo === n).length;
  // sugestões: as funções criadas antes ou que existem nas outras unidades, mais as do tipo de negócio
  const tem = new Set(nomes.map(semAcentoWz)), sugest = [...funcoesSugeridas(), ...(seg(atual?.setor).funcoes || [])].filter(n => !tem.has(semAcentoWz(n)) && tem.add(semAcentoWz(n))).slice(0, 12);
  $('#fnCorpo').innerHTML = `${ed ? `<form class="add-pessoa" id="fnForm"><input id="fnNome" placeholder="Nome da função (ex.: Caixa, Cozinha, Gerente)" maxlength="60" autocomplete="off" aria-label="Nome da nova função"><button class="btn sec">Adicionar</button></form>
    ${sugest.length ? `<p class="setor-sug">Sugestões: ${sugest.map(n => `<button type="button" class="chip-sug" data-fn-sug="${esc(n)}">+ ${esc(n)}</button>`).join('')}</p>` : ''}` : ''}
    <ul class="lista fn-l">${nomes.map(n => `<li><div><b>${esc(n)}</b><small>${qtd(n) ? plural(qtd(n), 'colaborador', 'colaboradores') : 'Ninguém nesta função ainda'}</small></div>
      ${ed ? `<span class="fn-acoes"><button type="button" class="btn-mini" data-fn-ren="${esc(n)}">Renomear</button><button type="button" class="btn-mini perigo" data-fn-del="${esc(n)}">Remover</button></span>` : ''}</li>`).join('') || '<li class="lista-vazia"><b>Nenhuma função ainda</b><span class="dica">Escreva a primeira no campo acima.</span></li>'}</ul>
    ${funcs.some(f => !f.cargo) ? `<p class="dica" style="margin-top:12px">${plural(funcs.filter(f => !f.cargo).length, 'colaborador está', 'colaboradores estão')} sem função. Toque no nome em <button type="button" class="link" data-ir="colaboradores">Colaboradores</button> para escolher.</p>` : ''}`;
  if (!ed) return;
  $('#fnForm').onsubmit = async ev => {
    ev.preventDefault();
    const n = $('#fnNome').value.trim(); if (!n) return $('#fnNome').focus();
    if (nomes.some(x => x.toLowerCase() === n.toLowerCase())) return toast('Essa função já existe.');
    try { await salvaFuncoes([...nomes, n]); guardaFuncaoCriada(n); toast(`Função ${n} criada.`); telaFuncoes(); $('#fnNome').focus(); } catch (err) { toast(err.message); }
  };
  $$('[data-fn-sug]').forEach(b => b.onclick = async () => {
    const n = b.dataset.fnSug; b.disabled = true;
    try { await salvaFuncoes([...nomes, n]); toast(`Função ${n} criada.`); telaFuncoes(); } catch (err) { b.disabled = false; toast(err.message); }
  });
  $$('[data-fn-ren]').forEach(b => b.onclick = () => {
    const de = b.dataset.fnRen;
    folha(`<h2>Renomear função</h2><label for="fnNovo">Novo nome</label><input id="fnNovo" value="${esc(de)}" maxlength="60">
      <p class="dica" style="margin-top:6px">${qtd(de) ? `${plural(qtd(de), 'colaborador passa', 'colaboradores passam')} a ter o nome novo.` : ''}</p><button class="btn cheio" id="fnSalva" style="margin-top:12px">Salvar</button>`);
    $('#fnSalva').onclick = async () => {
      const para = $('#fnNovo').value.trim(); if (!para) return;
      try { await salvaFuncoes(nomes.map(x => x === de ? para : x), {renomear: {de, para}}); fechaFolha(); toast('Função renomeada.'); telaFuncoes(); } catch (err) { toast(err.message); }
    };
  });
  $$('[data-fn-del]').forEach(b => b.onclick = async () => {
    const n = b.dataset.fnDel;
    if (qtd(n) && !confirm(`${plural(qtd(n), 'colaborador fica', 'colaboradores ficam')} sem função. Remover ${n}?`)) return;
    try { await salvaFuncoes(nomes.filter(x => x !== n), {remover: n}); toast(`Função ${n} removida.`); telaFuncoes(); } catch (err) { toast(err.message); }
  });
}

// ================= logomarca de cada unidade (Funcionamento) =================
const logoUnidadeUrl = u => u?.logo_em ? `/api/equipes/${u.id}/logo?v=${encodeURIComponent(u.logo_em)}` : '';
function pintaLogoUnidade() {
  const el = $('#cfLogo'); if (!el || !atual) return;
  const url = logoUnidadeUrl(atual);
  el.innerHTML = url ? `<img src="${url}" alt="">` : `<span>${esc(iniciaisDe(atual.nome))}</span>`;
  $('#cfLogoTira').hidden = !url || !podeEditar();
  $('#cfLogoArq').disabled = !podeEditar();
}
async function reduzImagem(f) {
  if (!/^image\/(png|jpeg|webp)$/.test(f.type)) throw new Error('Use uma imagem em PNG, JPG ou WebP.');
  const url = URL.createObjectURL(f);
  const im = await new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => falha(new Error('Não foi possível abrir essa imagem.')); i.src = url; });
  URL.revokeObjectURL(url);
  const k = Math.min(1, 600 / im.naturalWidth, 200 / im.naturalHeight), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k));
  cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
  let arq = await new Promise(r => cv.toBlob(r, 'image/png'));
  if (arq && arq.size > 280 * 1024) arq = await new Promise(r => cv.toBlob(r, 'image/webp', 0.9));
  return arq;
}
$('#cfLogoArq').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; $('#cfLogoErro').textContent = '';
  if (!f || !atual) return;
  try {
    const arq = await reduzImagem(f);
    const r = await fetch(`/api/equipes/${atual.id}/logo`, {method: 'PUT', credentials: 'same-origin', headers: {'Content-Type': arq.type, ...(conta?.id ? {'x-conta': conta.id} : {})}, body: arq});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'Não foi possível salvar a logomarca.');
    atual.logo_em = j.logo_em; const u = equipes.find(x => x.id === atual.id); if (u) u.logo_em = j.logo_em;
    pintaLogoUnidade(); toast('Logomarca da unidade salva.');
  } catch (err) { $('#cfLogoErro').textContent = err.message; }
};
$('#cfLogoTira').onclick = async () => {
  try { await api(`/api/equipes/${atual.id}/logo`, {method: 'DELETE'}); atual.logo_em = null; const u = equipes.find(x => x.id === atual.id); if (u) u.logo_em = null; pintaLogoUnidade(); toast('Logomarca tirada.'); }
  catch (err) { toast(err.message); }
};

// aba aberta desde antes de uma publicação: avisa e deixa atualizar com um toque (evita rodar código velho)
(() => {
  let v0 = null, avisou = false;
  const confere = async () => {
    if (avisou || document.hidden) return;
    try {
      const r = await fetch('/api/health', {cache: 'no-store'}); if (!r.ok) return;
      const v = (await r.json()).v; if (!v) return;
      if (v0 === null) { v0 = v; return; }
      if (v !== v0) {
        avisou = true;
        const d = document.createElement('div'); d.setAttribute('role', 'status');
        d.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;background:#071d41;color:#fff;padding:12px 16px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.3);display:flex;gap:12px;align-items:center;max-width:92vw;font:600 .95rem "Public Sans",sans-serif';
        d.innerHTML = '<span>Tem uma versão nova do Sua Escala 5x2.</span><button type="button" style="background:#ffcd07;color:#071d41;border:0;border-radius:8px;padding:8px 12px;font:700 .9rem inherit;cursor:pointer">Atualizar</button>';
        d.querySelector('button').onclick = () => location.reload();
        document.body.appendChild(d);
      }
    } catch {}
  };
  confere(); setInterval(confere, 5 * 60 * 1000); document.addEventListener('visibilitychange', confere);
})();
