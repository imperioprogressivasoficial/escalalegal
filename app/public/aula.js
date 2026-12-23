const hmAula = x => { const m = Math.round((+x || 0) * 60); return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`; };
// Sua Escala 5x2 — a aula da nova lei, uma lição por tela (igual ao quiz).
// Cada lição: o que diz a lei, um exemplo que se vê, o que muda no seu negócio e uma pergunta rápida para fixar.
let aulaI = 0;
const miniLinha = (nome, dias) => `<div class="ml"><b>${nome}</b>${dias.map((c, i) => `<i class="${c}">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'][i]}</i>`).join('')}</div>`;
function licoes() {
  const s = seg(atual?.setor || conta?.segmento || 'outro'), ds = Escala.domingoSemanasDe(atual?.setor || 'outro');
  const h = +(atual?.horas_dia) || 8, lim = Escala.limiteSemanal(hojeIso());
  const negocio = s.nome.split(' /')[0].toLowerCase();
  return [
    {tit: 'O que mudou', texto: 'A Emenda Constitucional 141/2026 acabou com a escala 6x1. Desde a mudança, ninguém trabalha 6 dias seguidos: cada pessoa tem <b>2 folgas por semana</b>, sem reduzir o salário.',
      exemplo: `<p class="ex-tit">Antes e depois, numa semana</p>${miniLinha('6x1', ['t', 't', 't', 't', 't', 't', 'f'])}${miniLinha('5x2', ['t', 't', 't', 't', 't', 'f', 'f'])}`,
      pratica: 'Passa a valer em <b>16 de dezembro de 2026</b>. Toda empresa com funcionário em 6x1 precisa refazer a escala.',
      p: 'Uma pessoa pode trabalhar de segunda a sábado e folgar só no domingo?', op: ['Pode', 'Não pode'], certa: 1,
      exp: 'Como regra, não. São 2 folgas por semana. Exceção só por acordo ou convenção coletiva, compensando a folga no mesmo mês.'},
    {tit: 'As 2 folgas', texto: 'As 2 folgas são por semana e para cada pessoa. A lei pede que <b>uma delas caia no domingo sempre que possível</b>. Quando dá, as duas folgas ficam juntas, que a equipe prefere.',
      exemplo: `<p class="ex-tit">Folgas juntas e espalhadas</p>${miniLinha('Ana', ['t', 't', 't', 't', 't', 'f', 'f'])}${miniLinha('Bruno', ['f', 't', 't', 'f', 't', 't', 't'])}<p class="ex-nota">As duas formas valem. Juntas é melhor para quem trabalha.</p>`,
      pratica: 'Quem abre todos os dias continua abrindo. O que muda é o rodízio: cada um folga em dias diferentes para o dia nunca ficar vazio.',
      p: 'A loja pode abrir 7 dias com todo mundo em 5x2?', op: ['Pode', 'Não pode'], certa: 0,
      exp: 'Pode. A lei limita a jornada de cada pessoa, não o horário da loja. É só fazer o rodízio de folgas.'},
    {tit: 'As horas', texto: `Até <b>8 horas por dia</b>. Por semana, o limite é <b>${lim}h</b> agora${lim > 40 ? ` e cai até <b>40h</b> em 16/12/2027` : ''}. Hora a mais é hora extra, paga com no mínimo 50% a mais, ou vai para o banco de horas.${lim === 42 ? ' Na transição, até 15/12/2027, as 42h podem ser divididas em 5 dias de até 8h24 sem hora extra (decisão provisória do STF).' : ''}`,
      exemplo: `<div class="ex-conta"><span>${hmAula(h)}</span><small>por dia</small><em>×</em><span>5</span><small>dias</small><em>=</em><span class="ok">${hmAula(h * 5)}</span><small>por semana</small></div>`,
      pratica: `Com ${hmAula(h)} por dia, cada pessoa trabalha ${hmAula(h * 5)} na semana${h * 5 <= 40 ? ': já dentro do limite final de 40h.' : '. Revise com o contador: passa do limite.'} O almoço não conta nessas horas.`,
      p: 'Uma pessoa que trabalha 9h em um dia faz hora extra?', op: ['Sim', 'Não'], certa: 0,
      exp: 'Sim. 9h passa do limite do dia: a hora a mais é extra (ou banco de horas, se houver acordo).'},
    {tit: 'Domingo', texto: s.comercio
      ? 'No comércio, o domingo de folga de cada pessoa tem que cair <b>pelo menos 1 vez a cada 3 semanas</b> (Lei 10.101). O trabalho no domingo também depende da lei da sua cidade.'
      : `No seu tipo de negócio, a folga cai no domingo <b>pelo menos 1 vez a cada ${ds} semanas</b> (Portaria do Ministério do Trabalho). A convenção da sua categoria pode exigir mais.`,
      exemplo: `<p class="ex-tit">Rodízio de domingo em 3 semanas</p>${miniLinha('Sem. 1', ['t', 't', 't', 't', 't', 'f', 'f'])}${miniLinha('Sem. 2', ['t', 'f', 't', 't', 'f', 't', 't'])}${miniLinha('Sem. 3', ['f', 't', 't', 'f', 't', 't', 't'])}<p class="ex-nota">Domingo de folga na semana 1: depois, só pode repetir trabalho em 2 domingos.</p>`,
      pratica: 'Para mulheres que trabalham no domingo, o rodízio é de 15 dias (CLT, art. 386, e Portaria MTE 2.041/2026). O app já faz isso quando o sexo está no cadastro.',
      p: s.comercio ? 'No comércio, alguém pode trabalhar 4 domingos seguidos?' : 'Precisa dar folga no domingo de tempos em tempos?', op: ['Sim', 'Não'], certa: s.comercio ? 1 : 0,
      exp: s.comercio ? 'Não. No comércio, a cada 3 semanas a folga tem que cair no domingo.' : `Precisa. Pelo menos 1 domingo de folga a cada ${ds} semanas.`},
    {tit: 'Feriado', texto: 'Quem trabalha no feriado <b>recebe o dia em dobro ou ganha outra folga</b> na semana (Lei 605/49). No comércio, abrir no feriado depende da convenção coletiva e da lei da cidade.',
      exemplo: `<div class="ex-fer"><b>20/11</b><span>Consciência Negra</span><p>4 pessoas trabalham no feriado = <b>4 dias para pagar em dobro</b> ou 4 folgas para dar.</p></div>`,
      pratica: 'É aqui que mais se perde dinheiro sem perceber. A Sua Escala 5x2 marca os feriados e conta quantos dias foram trabalhados neles.',
      p: 'Trabalhou no feriado e não ganhou folga. O que a empresa deve?', op: ['Nada', 'O dia em dobro'], certa: 1,
      exp: 'O dia em dobro. Ou, no lugar disso, uma folga em outro dia.'},
    {tit: 'Descanso entre um dia e outro', texto: 'Entre o fim de um dia de trabalho e o começo do outro, a pessoa descansa <b>pelo menos 11 horas</b> (CLT, art. 66). Em jornada de mais de 6h, o almoço tem de 1 a 2 horas (art. 71).',
      exemplo: `<div class="ex-hora"><span>Fecha a loja<b>22h</b></span><em>11h de descanso</em><span>Pode voltar<b>9h</b></span></div>`,
      pratica: 'Quem fecha à noite não pode abrir cedo no dia seguinte. Combine os turnos pensando nisso.',
      p: 'Quem saiu às 22h pode entrar às 7h no dia seguinte?', op: ['Pode', 'Não pode'], certa: 1,
      exp: 'Não pode: são só 9 horas de descanso. O mínimo é 11.'},
    {tit: 'MEI, micro e pequena empresa', texto: 'A regra vale para <b>todos os tamanhos de empresa</b>. A emenda prevê medidas de transição para MEI, micro e pequenas empresas, ligadas à manutenção dos empregos, por uma lei complementar que ainda não saiu. Isso não tira a obrigação das duas folgas.',
      exemplo: '<div class="ex-fer"><b>MEI</b><span>só 1 funcionário</span><p>Ele folga 2 dias por semana. Nesses dias, quem cobre é o dono.</p></div>',
      pratica: 'Se sair uma regra especial para o seu porte, a Sua Escala 5x2 avisa.',
      p: 'Microempresa está fora da nova regra?', op: ['Está fora', 'Vale também'], certa: 1,
      exp: 'Vale também. A lei futura pode trazer medidas de transição, não dispensa da regra.'},
    {tit: 'Onde a empresa perde dinheiro', texto: 'Quase sempre é no detalhe: <b>feriado trabalhado sem pagar em dobro</b>, <b>hora extra todo dia</b>, alguém <b>sem domingo de folga</b> por semanas e <b>escala que não existe no papel</b>. Isso vira multa e processo trabalhista.',
      exemplo: '<ul class="ex-lista"><li>Feriado trabalhado: pague em dobro ou dê folga</li><li>Escala por escrito, guardada: é a sua prova</li><li>Rodízio de domingo em dia</li><li>Hora extra só de vez em quando</li></ul>',
      pratica: 'A escala que você baixa aqui (PDF ou Excel) fica guardada como prova de que a empresa seguiu a lei. Mande também para o seu contador.',
      p: 'Guardar a escala por escrito ajuda a empresa?', op: ['Ajuda', 'Não faz diferença'], certa: 0,
      exp: 'Ajuda. Em uma fiscalização ou processo, a escala por escrito mostra que as folgas foram dadas.'},
  ];
}
// Aulas do app (10 a 12), depois das 8 da lei: o que entrou no app na semana da virada.
// Rotas #aula/banco, #aula/folgas e #aula/virada (aulaIndice). Capa feita em HTML (capaAulaApp), sem imagem.
const miniPlan = () => {
  const cols = [['24', 'qui', ''], ['25', 'sex', 'fer'], ['26', 'sáb', ''], ['27', 'dom', 'dom']];
  const lin = (nome, antes, dias, mes, saldo) => `<tr><th>${nome}</th><td>${antes}</td>${dias.map((v, i) => `<td class="${cols[i][2]}${v.startsWith('-') ? ' neg' : v ? ' pos' : ''}">${v}</td>`).join('')}<td>${mes}</td><td><b class="${saldo.startsWith('-') ? 'neg' : 'pos'}">${saldo}</b></td></tr>`;
  return `<p class="ex-tit">Planilha do mês (um pedaço de dezembro)</p><div class="mp-wrap"><table class="mp"><thead><tr><th>Colaborador</th><th>Saldo de antes</th>${cols.map(c => `<th class="${c[2]}">${c[0]}<small>${c[1]}</small></th>`).join('')}<th>No mês</th><th>Saldo</th></tr></thead>
    <tbody>${lin('Ana', '02:00', ['01:20', '', '-00:48', '00:30'], '01:02', '03:02')}${lin('Bruno', '-01:30', ['', '02:00', '', '-01:00'], '01:00', '-00:30')}</tbody>
    <tfoot><tr><th>Total do dia</th><td></td><td class="pos">01:20</td><td class="fer pos">02:00</td><td class="neg">-00:48</td><td class="dom neg">-00:30</td><td></td><td></td></tr></tfoot></table></div>
    <p class="ex-nota">Domingo em cinza, feriado em verde. As contas de No mês, Saldo e Total do dia o app faz sozinho.</p>`;
};
function licoesApp() {
  return [
    {k: 'banco', tit: 'Banco de horas na planilha do mês', video: 'aula-banco', capa: '<span class="ac-mot ac-plan"><i>01:20</i><i class="n">-00:48</i><i>00:30</i><i class="s">03:02</i></span>',
      texto: 'Em <b>Colaboradores → Banco de horas → Planilha do mês</b>, cada colaborador é uma linha e cada dia do mês é uma coluna, igual à planilha que sai do programa de ponto. Digite <b>01:20</b> para horas a mais e <b>-00:48</b> para horas a menos (1,5 também vale). Salva sozinho 1 segundo depois, sem botão de salvar: aparece "Salvo às 14:32". As setas e o Enter andam entre as células, e dá para colar várias linhas e colunas do Excel ou do Google Planilhas.',
      exemplo: miniPlan(),
      pratica: 'O <b>Saldo de antes</b> você digita só no primeiro mês de cada pessoa: é o saldo que ela já tem. Depois ele vem sozinho do mês anterior. Para guardar ou mandar: <b>Imprimir ou PDF</b> e <b>Baixar Excel</b>. Mês fechado no Fechamento fica só para leitura, e o saldo final vai para o fechamento que o contador recebe.',
      p: 'A pessoa saiu 48 minutos mais cedo. O que você digita no dia?', op: ['00:48', '-00:48'], certa: 1,
      exp: 'Hora a menos leva o sinal de menos: -00:48. Hora a mais vai sem sinal, como 01:20.'},
    {k: 'folgas', tit: 'Folga banco e folga fixa', capa: '<span class="ac-mot ac-dias"><i>Q</i><i>Q</i><i class="b">FB</i><i>S</i><i class="f">D</i></span>',
      texto: 'Para dar uma folga paga com as horas do banco, lance uma <b>folga extra</b> e marque <b>Descontar do banco de horas</b>. Na escala o dia aparece como <b>FB · Folga banco</b>, em verde, e as horas daquele dia saem do saldo da pessoa. Sem marcar, fica <b>FX · Folga extra</b>: um dia de folga a mais, sem desconto. Se você apagar a folga, o desconto some junto.',
      exemplo: `<p class="ex-tit">Ana tinha +8h no banco</p>${miniLinha('Ana', ['t', 't', 'b', 't', 't', 'f', 'f'])}<p class="ex-nota">Folga banco na quarta (em verde): o saldo dela vai de +8h para 0h. As 2 folgas da semana continuam no sábado e no domingo.</p>`,
      pratica: 'A <b>folga fixa</b> (ex.: quarta e domingo) fica no cadastro: Colaboradores → toque no nome. Ao salvar, as próximas semanas são refeitas na hora. A semana atual fica como está, porque a equipe pode já estar seguindo ela. Para mudar essa também, abra a Escala e toque em <b>Refazer semana</b>.',
      p: 'Você quer dar uma folga e tirar as horas do banco. O que faz?', op: ['Só a folga extra', 'Folga extra + Descontar do banco'], certa: 1,
      exp: 'Com a caixa marcada, a escala mostra FB e o saldo perde as horas de um dia de trabalho. Sem marcar, é FX, sem desconto.'},
    {k: 'funcoes', tit: 'Funções: quem faz o quê', capa: '<span class="ac-mot ac-dias"><i>CX</i><i>RP</i><i class="b">GE</i></span>',
      texto: 'Função é o trabalho de cada pessoa: Caixa, Cozinha, Repositor, Gerente. Em <b>Colaboradores → Funções</b> você cria, renomeia e remove as funções da unidade. Renomear troca a função de todo mundo que já tinha ela. Depois é só tocar no colaborador e escolher a função dele.',
      exemplo: `<p class="ex-tit">Por que a função importa</p>${miniLinha('Caixa 1', ['t', 't', 'f', 't', 't', 'f', 't'])}${miniLinha('Caixa 2', ['f', 't', 't', 't', 'f', 't', 't'])}<p class="ex-nota">Com a função marcada, o app não deixa os dois caixas folgarem no mesmo dia quando a função precisa de gente todo dia.</p>`,
      pratica: 'Quando uma função não pode faltar em dia nenhum (o farmacêutico na farmácia, por exemplo), o mínimo dela fica em <b>Menu → Configurações → Funcionamento</b>, na linha "Mínimo de ... em cada dia". A escala garante esse número.',
      p: 'Você renomeou a função "Atendente" para "Vendedor". O que acontece com quem era atendente?', op: ['Fica sem função', 'Vira vendedor sozinho'], certa: 1,
      exp: 'Renomear leva todo mundo junto. Só remover a função deixa as pessoas sem ela.'},
    {k: 'setores', tit: 'Setores: dividir a unidade', capa: '<span class="ac-mot ac-dias"><i>AÇ</i><i class="b">CX</i><i>CZ</i></span>',
      texto: 'Setor é uma parte da unidade com o próprio mínimo de gente: açougue, frente de caixa, cozinha, recepção. Crie em <b>Colaboradores → Setores</b>, toque no setor para dizer quantas pessoas ele precisa por dia e, se for o caso, as horas por dia de quem é dele. Depois, no cadastro de cada colaborador, escolha o setor.',
      exemplo: `<p class="ex-tit">Mercado com 2 setores</p>${miniLinha('Açougue', ['t', 't', 't', 'f', 't', 'f', 't'])}${miniLinha('Caixa', ['t', 'f', 't', 't', 't', 't', 'f'])}<p class="ex-nota">Cada setor tem o seu mínimo. O app não deixa o açougue vazio só porque o caixa está cheio.</p>`,
      pratica: 'Na Escala, os botões de setor acima do quadro mostram um setor ou vários juntos. O que você enviar (imagem, PDF, WhatsApp) sai só com os setores marcados. Sem setor nenhum, a escala vale para a unidade toda.',
      p: 'Setor e função são a mesma coisa?', op: ['São iguais', 'Não: setor é o lugar, função é o trabalho'], certa: 1,
      exp: 'Setor é a parte da loja (açougue). Função é o que a pessoa faz (açougueiro, auxiliar). Um setor pode ter várias funções.'},
    {k: 'ausencias', tit: 'Ausências: falta, atestado e afastamento', capa: '<span class="ac-mot ac-dias"><i>T</i><i class="f">AT</i><i>T</i><i class="f">FA</i></span>',
      texto: 'Em <b>Colaboradores → Ausências</b> você lança falta, atestado, afastamento e folga extra. Toque em <b>Lançar ausência</b>, escolha a pessoa, o que aconteceu e os dias. A escala se ajusta sozinha e o lançamento entra no fechamento do mês que vai para o contador.',
      exemplo: `<p class="ex-tit">Atestado de 2 dias</p>${miniLinha('Maria', ['t', 'f', 'f', 't', 't', 'f', 't'])}<p class="ex-nota">Terça e quarta viram AT (atestado). O app puxa outra pessoa se o dia ficar abaixo do mínimo.</p>`,
      pratica: 'No atestado, na falta e no afastamento dá para guardar a foto ou o PDF do comprovante: botão <b>Guardar atestado</b>. Lançou errado? Toque em <b>Apagar</b> e depois em Desfazer, se mudar de ideia. Mês fechado não aceita lançamento novo.',
      p: 'A pessoa entregou atestado de hoje. Precisa mexer na escala à mão?', op: ['Precisa', 'Não, é só lançar o atestado'], certa: 1,
      exp: 'Lançou, a escala muda sozinha e o fechamento já conta o atestado.'},
    {k: 'ferias', tit: 'Férias sem mexer na escala', capa: '<span class="ac-mot ac-dias"><i>T</i><i class="b">FÉ</i><i class="b">FÉ</i><i class="b">FÉ</i></span>',
      texto: 'Em <b>Colaboradores → Férias</b> você vê quem está de férias e quem vai sair. Toque em <b>Lançar férias</b>, escolha a pessoa e o primeiro dia: o app já sugere 30 dias, e você muda se forem 10, 15 ou 20. Nos dias de férias a pessoa sai da escala e as folgas dos outros são refeitas para cobrir.',
      exemplo: `<p class="ex-tit">João de férias a partir de quarta</p>${miniLinha('João', ['t', 't', 'b', 'b', 'b', 'b', 'b'])}<p class="ex-nota">Os dias de férias aparecem como FÉ na escala e no PDF que a equipe recebe.</p>`,
      pratica: 'Marque as férias assim que forem combinadas: a escala das próximas semanas já sai certa. As férias entram no fechamento do mês para o contador. Se cancelar, apague o lançamento e a escala volta.',
      p: 'O app sugeriu 30 dias, mas serão 15. O que você faz?', op: ['Lança 30 e apaga depois', 'Muda o último dia antes de salvar'], certa: 1,
      exp: 'É só ajustar o último dia na hora de lançar.'},
    {k: 'virada', tit: 'A virada da 6x1 para a 5x2 no app', capa: '<span class="ac-mot ac-vira"><b>6x1</b><em>→</em><b class="v">5x2</b></span>',
      texto: 'Você não precisa fazer nada. A semana que termina antes de <b>16/12/2026</b> sai em 6x1, com 1 folga. Da semana do dia 16 em diante, sai em 5x2, com 2 folgas. Por isso o começo de dezembro mostra "· 6x1" no cabeçalho do dia.',
      exemplo: `<p class="ex-tit">A mesma pessoa, antes e depois do dia 16</p>${miniLinha('Até 13/12', ['t', 't', 't', 't', 't', 't', 'f'])}${miniLinha('Do dia 14', ['t', 't', 'f', 't', 't', 't', 'f'])}<p class="ex-nota">Com folga fixa na quarta e no domingo, a quarta só aparece a partir da semana do dia 16. Antes disso a semana é 6x1 e só cabe 1 folga.</p>`,
      pratica: 'Na 5x2 não tem data de início para preencher. A data só aparece para quem é 12x36 (<b>Dia de um plantão</b>), porque o app precisa saber em que dia cai o plantão para seguir o dia sim, dia não. Para ver o mês inteiro numa tela: Escala → Mês → chave <b>Resumido</b>, que troca as palavras pelas siglas (T, F, FB, FX). A coluna de feriado fica cinza.',
      p: 'Precisa colocar data de início para quem trabalha na 5x2?', op: ['Precisa', 'Não precisa'], certa: 1,
      exp: 'Não precisa. A virada é automática. A data só existe na 12x36, para o app saber o dia do plantão.'},
  ];
}
// rota #aula/X → posição na sequência (0 = vídeo do app, 1 a 8 = lei, 9 a 11 = aulas do app)
function aulaIndice(extra) {
  const nL = licoes().length, k = licoesApp().findIndex(a => a.k === extra);
  if (k >= 0) return nL + 1 + k;
  return extra === 'app' || isNaN(+extra) ? 0 : Math.max(0, +extra) + 1;
}
// capa 16:9 das aulas do app, no mesmo jeito das capas em imagem (etiqueta amarela e título grande)
const capaAulaApp = (l, n) => `<span class="aula-capa">${l.capa || ''}<span class="ac-txt"><em>Aula ${n} · No app</em><b>${l.tit}</b></span></span>`;
if (typeof document !== 'undefined' && !document.getElementById('aulaAppCss')) document.head.insertAdjacentHTML('beforeend', `<style id="aulaAppCss">
.aula-capa{position:relative;display:block;width:100%;aspect-ratio:16/9;overflow:hidden;container-type:inline-size;color:#fff;text-align:left;
  background:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px) 0 0/6.25% 11.1%,linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px) 0 0/6.25% 11.1%,radial-gradient(70% 80% at 85% 10%,#1f5fc4 0,transparent 65%),linear-gradient(160deg,#0f2a5c,#071d41)}
.aula-capa .ac-txt{position:absolute;left:5%;right:5%;bottom:7%;display:flex;flex-direction:column;align-items:flex-start;gap:2cqw}
.aula-capa .ac-txt em{font:800 2.6cqw/1 var(--display);font-style:normal;text-transform:uppercase;letter-spacing:.02em;background:var(--amarelo);color:#0c1b33;border-radius:.8cqw;padding:.9cqw 1.3cqw}
.aula-capa .ac-txt b{font:900 6.2cqw/1.02 var(--display);text-transform:uppercase;max-width:94%;text-wrap:balance}
.aula-capa .ac-mot{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);display:flex;gap:1.6cqw;white-space:nowrap}
.ac-plan{display:grid!important;grid-template-columns:repeat(2,auto)}.ac-plan i{font:800 5cqw/1 var(--display);font-style:normal;padding:1.6cqw 2.6cqw;border-radius:1.2cqw;background:rgba(255,255,255,.12);color:#9fe6a6;text-align:center}
.ac-plan i.n{color:#ffb0b3}.ac-plan i.s{background:#168821;color:#fff}
.ac-dias i{font:800 3.6cqw/1 var(--display);font-style:normal;width:9cqw;height:9cqw;display:grid;place-items:center;border-radius:1.4cqw;background:rgba(255,255,255,.14)}
.ac-dias i.b{background:#168821}.ac-dias i.f{background:var(--amarelo);color:#4a3a00}
.ac-vira{align-items:center}.ac-vira b{font:900 13cqw/1 var(--display);color:rgba(255,255,255,.45)}.ac-vira b.v{color:var(--amarelo)}.ac-vira em{font:800 8cqw/1 var(--corpo);font-style:normal;color:#fff}
.aula-card .aula-capa{border-radius:0}.nf-arte.capa .aula-capa{height:100%}
.ml i.b{background:var(--verde);color:#fff}
.mp-wrap{overflow-x:auto}.mp{border-collapse:collapse;font-size:.82rem;min-width:100%;font-variant-numeric:tabular-nums}
.mp th,.mp td{border:1px solid var(--linha);padding:6px 7px;text-align:center;white-space:nowrap;color:var(--tinta)}
.mp thead th{font-weight:700;color:var(--mut);background:var(--sup2)}.mp thead th small{display:block;font-weight:600;font-size:.72rem}
.mp tbody th,.mp tfoot th{text-align:left}.mp .dom{background:var(--trilho)}.mp .fer{background:var(--verde-claro)}
.mp .pos{color:var(--verde-tx);font-weight:700}.mp .neg{color:var(--vermelho-tx);font-weight:700}.mp tfoot td,.mp tfoot th{font-weight:700}
</style>`);
// Aulas e ajuda: a lista com as capas (estilo streaming). A 1 é o vídeo do app; da 2 à 9, a nova lei; da 10 à 12, o app.
const aulasVistas = () => { try { return new Set(JSON.parse(ler('aulasVistas') || '[]')); } catch { return new Set(); } };
function marcaAssistida(n) { const s = aulasVistas(); s.add(n); gravar('aulasVistas', JSON.stringify([...s])); }
// vídeo de cada aula: 1 = app; 2 a 9 = nova lei (video/aula-0N.mp4, com pôster e legenda)
function videoAula(n, arq) {
  const base = arq || (n === 1 ? 'aula-app' : `aula-${String(n).padStart(2, '0')}`);
  return `<video class="aula-video" controls preload="none" playsinline poster="/video/${base}.jpg?v=1" data-aula="${n}"><source src="/video/${base}.mp4?v=1" type="video/mp4">
    <track kind="captions" src="/video/${base}.vtt?v=2" srclang="pt-BR" label="Português" default></video>`;
}
function telaAulas() {
  const L = licoes(), A = licoesApp(), vistas = aulasVistas(), total = L.length + A.length + 1;
  const card = (ir, n, sub, tit, arte) => `<button type="button" class="aula-card ${vistas.has(n) ? 'vista' : ''}" data-ir="${ir}" aria-label="Aula ${n}: ${esc(tit)}${vistas.has(n) ? ' (assistida)' : ''}">${arte || `<img src="/img/capas/aula-${String(n).padStart(2, '0')}.webp?v=1" alt="" width="960" height="540" loading="lazy" decoding="async">`}<small>${vistas.has(n) ? '<b>Assistida</b> · ' : ''}${sub}</small></button>`;
  const feitas = [...vistas].filter(n => n >= 1 && n <= total).length;
  $('#v-aula').innerHTML = `<h1>Aulas</h1>
    <p class="sub">Como usar o app e a nova lei, em vídeos curtos com legenda e teste rápido.</p>
    <div class="aulas-prog"><span><b>${feitas}</b> de ${total} assistidas</span><i style="--p:${Math.round(feitas / total * 100)}%"></i></div>
    <div class="aulas-grade">${card('aula/app', 1, 'Vídeo · 1 min', 'Como usar o app')}${L.map((l, i) => card('aula/' + i, i + 2, 'Vídeo · com teste rápido', l.tit.replace(/<[^>]+>/g, ''))).join('')}${A.map((l, i) => card('aula/' + l.k, L.length + i + 2, `Novo · ${l.video ? 'Vídeo · ' : ''}com teste rápido`, l.tit, capaAulaApp(l, L.length + i + 2))).join('')}</div>
    <p style="margin-top:18px"><a class="link" href="/ajuda" style="display:inline-flex;align-items:center;min-height:44px">Ajuda completa e a lei ›</a></p>`;
}
// Aula aberta: aulaI 0 = vídeo, aulaI k = lição k da lei.
function telaAula() {
  const L = licoes(), A = licoesApp(), total = L.length + A.length + 1;
  if (aulaI >= total) {
    $('#v-aula').innerHTML = `<div class="quiz"><div class="vazio quiz-oi"><img src="/img/mascote.svg?v=20261115b" alt=""><h1>Pronto! Você terminou as aulas.</h1>
      <p>Você já sabe usar o app e o principal da nova lei. A Sua Escala 5x2 monta a escala seguindo tudo isso: 2 folgas, horas, domingo e feriado.</p></div>
      <button class="btn cheio" data-ir="escala">Ver minha escala</button>
      <p style="text-align:center;margin-top:14px"><a class="link" href="/ajuda">Ler a ajuda completa</a> · <button class="link" id="aulaDeNovo">Ver as aulas de novo</button></p></div>`;
    $('#aulaDeNovo').onclick = () => ir('aula');
    return;
  }
  const topo = `<div class="quiz-topo"><button class="link" id="aulaVolta">‹ ${aulaI ? 'Voltar' : 'Aulas'}</button><span>Aula ${aulaI + 1} de ${total}</span></div>
    <div class="passos"><span class="on" style="flex:${aulaI + 1}"></span><span style="flex:${Math.max(total - aulaI - 1, 0.0001)}"></span></div>`;
  const proximo = `<button class="btn cheio fixo-baixo" id="aulaProx">${aulaI === total - 1 ? 'Terminar' : 'Próxima aula'}</button>`;
  if (aulaI === 0) {
    $('#v-aula').innerHTML = `<div class="quiz">${topo}
      <div class="quiz-q aula"><p class="aula-etq">Aula 1 · Vídeo</p><h1>Como usar o app</h1>
        <p class="aula-txt">Em 1 minuto, com legenda: a semana, trocar uma folga, lançar uma ausência e publicar a escala.</p>
        ${videoAula(1)}
        <p class="dica">Depois vêm as 8 aulas da nova lei, de 1 minuto cada, e 3 aulas sobre o banco de horas, as folgas e a virada para a 5x2.</p></div>
      ${proximo}</div>`;
  } else {
    const doApp = aulaI > L.length, l = doApp ? A[aulaI - L.length - 1] : L[aulaI - 1];
    $('#v-aula').innerHTML = `<div class="quiz">${topo}
    <div class="quiz-q aula">
      <p class="aula-etq">Aula ${aulaI + 1} · ${doApp ? 'No app' : 'A nova lei, sem juridiquês'}</p>
      <h1>${l.tit}</h1>
      ${!doApp ? videoAula(aulaI + 1) : l.video ? videoAula(aulaI + 1, l.video) : ''}
      ${!doApp && (aulaI === 1 || aulaI === 3) ? '<p class="dica">No áudio do vídeo a data falada é 15 de dezembro. A data que vale é <b>16 de dezembro</b> (Decreto 13.173/2026), como está na legenda e no texto abaixo.</p>' : ''}
      <p class="aula-txt">${l.texto}</p>
      <div class="aula-ex">${l.exemplo}</div>
      <div class="nota info"><b>Na prática:</b> ${l.pratica}</div>
      <div class="aula-teste"><p><b>Teste rápido:</b> ${esc(l.p)}</p><div class="lado">${l.op.map((o, i) => `<button class="btn sec" data-r="${i}">${esc(o)}</button>`).join('')}</div><div id="aulaResp"></div></div>
    </div>
    ${proximo}</div>`;
    $$('[data-r]').forEach(b => b.onclick = () => {
      const ok = +b.dataset.r === l.certa;
      $$('[data-r]').forEach(x => { x.disabled = true; x.classList.toggle('certa', +x.dataset.r === l.certa); x.classList.toggle('errada', x === b && !ok); });
      $('#aulaResp').innerHTML = `<div class="nota ${ok ? 'ok' : ''}">${ok ? 'Isso! ' : 'Quase. '}${esc(l.exp)}</div>`;
      if (doApp && !l.video) marcaAssistida(aulaI + 1); // aula sem vídeo: conta como vista ao responder
    });
    // vídeo de aula do app que ainda não está no servidor: tira o quadro preto
    const vid = $('#v-aula video[data-aula]');
    if (doApp && vid) fetch(vid.querySelector('source').src, {method: 'HEAD'}).then(r => { if (!r.ok) vid.remove(); }).catch(() => {});
  }
  $('#aulaVolta').onclick = () => { if (!aulaI) return ir('aula'); aulaI--; telaAula(); };
  $('#aulaProx').onclick = () => { $('#v-aula video')?.pause(); aulaI++; telaAula(); window.scrollTo(0, 0); };
  $$('#v-aula video[data-aula]').forEach(v => v.addEventListener('ended', () => { marcaAssistida(+v.dataset.aula); toast('Aula assistida.'); }));
  window.scrollTo(0, 0);
}
