// 60 Reels do @suaescala5x2 (1080x1920). Fatos só de app/public/ajuda.html. Preço só o atual: R$ 19,90.
// Cada roteiro: arq (nome do arquivo), tema, cenas. A primeira cena (gancho) já está inteira no quadro 0 e serve de capa.
// Temas: noite, papel, amarelo, azul, verde, foto, caderno, plantao, zap.
// Marcação nos textos: *destaque* na cor do tema, [marca-texto], \n quebra.
const CTA = { tipo: 'cta', d: 3800 };
const ROTEIROS = [
  // ---------- 1. Lei e urgência ----------
  { arq: 'v01-lei-fim-da-6x1', tema: 'plantao', tarja: 'NOVA LEI', tarjaSub: 'A escala 6x1 acabou', gancho: 'A escala 6x1 acabou.', cenas: [
    { tipo: 'gancho', t: 'A escala 6x1 *acabou.*', s: 'Em 20 segundos você entende o que muda.', d: 3000 },
    { tipo: 'frase', t: 'A partir de *16 de dezembro de 2026*, vale a 5x2.', d: 3600 },
    { tipo: 'semana', t: '5 dias de trabalho. 2 de folga.', folgas: [2, 6], s: 'Para *cada pessoa*, toda semana.', d: 4600 },
    { tipo: 'num', t: 'Horas por semana', de: '44h', para: '42h', s: 'E *40h* a partir de 16/12/2027.', d: 4600 },
    { tipo: 'frase', t: 'E o salário [não pode diminuir.]', g: 1, d: 3200 },
    CTA] },
  { arq: 'v02-lei-2-folgas', tema: 'amarelo', gancho: '2 folgas por semana. Para todo mundo.', cenas: [
    { tipo: 'gancho', t: '2 folgas por semana. Para *todo mundo.*', lado: 'e', d: 3000 },
    { tipo: 'semana', t: 'Cada pessoa folga 2 dias na semana', folgas: [2, 6], s: 'Uma delas, de preferência, no *domingo*.', d: 4800 },
    { tipo: 'quiz', p: 'Precisa ser sábado e domingo?', r: 'Não', e: 'Pode ser em qualquer dia. Juntas é melhor, mas não é obrigatório.', d: 5200 },
    { tipo: 'frase', t: 'O difícil é *encaixar todo mundo* sem deixar a loja vazia.', d: 3800 },
    CTA] },
  { arq: 'v03-lei-42-horas', tema: 'noite', gancho: '44h viraram 42h. Sua escala já mudou?', cenas: [
    { tipo: 'gancho', t: '44h viraram 42h. Sua escala *já mudou?*', d: 3000 },
    { tipo: 'num', t: 'Limite por semana desde 16/12/2026', de: '44h', para: '42h', d: 4200 },
    { tipo: 'frase', t: 'Na transição, dá para fazer *5 dias de até 8h24*, sem hora extra.', s: 'Vale até 15/12/2027.', d: 4600 },
    { tipo: 'frase', t: 'Passou disso? É *hora extra* (mínimo 50%) ou banco de horas.', d: 4000 },
    CTA] },
  { arq: 'v04-lei-40-horas-2027', tema: 'papel', gancho: 'Em 2027 cai de novo: 40 horas.', cenas: [
    { tipo: 'gancho', t: 'Em 2027 cai de novo: *40 horas.*', lado: 'e', d: 3000 },
    { tipo: 'linha', t: 'Anote as datas', itens: [['16/12/2026', 'Começa a 5x2 e o limite de *42h*'], ['15/01/2027', 'Prazo para atualizar o *eSocial*'], ['16/12/2027', 'O limite cai para *40h* por semana']], d: 5200 },
    { tipo: 'num', de: '42h', para: '40h', s: 'E o salário continua *igual*.', d: 4200 },
    { tipo: 'frase', t: 'Quem monta a escala agora já fica [pronto para 2027.]', d: 3600 },
    CTA] },
  { arq: 'v05-lei-salario', tema: 'verde', gancho: 'Trabalha menos. Ganha o mesmo.', cenas: [
    { tipo: 'gancho', t: 'Trabalha menos. *Ganha o mesmo.*', d: 3000 },
    { tipo: 'quiz', p: 'A empresa pode reduzir o salário por causa da 5x2?', r: 'Não', e: 'A emenda proíbe reduzir o salário por causa da redução da jornada.', d: 5600 },
    { tipo: 'frase', t: 'O que muda é a *organização*: 2 folgas e menos horas.', d: 3600 },
    { tipo: 'frase', t: 'Muda a conta da hora: divisor *210* com 42h e *200* com 40h.', s: 'Fale com o seu contador.', d: 4400 },
    CTA] },
  { arq: 'v06-lei-domingo-rodizio', tema: 'azul', gancho: 'Domingo agora é rodízio.', cenas: [
    { tipo: 'gancho', t: 'Domingo agora é *rodízio.*', s: 'Quem folga e quando, pela lei.', d: 3000 },
    { tipo: 'lista', t: 'Domingo de folga:', m: 'n', itens: ['Comércio: *1 a cada 3 semanas*', 'Outras atividades: *1 a cada 4*', 'Mulheres: *a cada 15 dias*'], d: 4800 },
    { tipo: 'rodizio', t: 'No comércio, fica assim', pessoas: ['Ana', 'Bruno', 'Carla', 'Diego', 'Eva', 'Fábio'], sem: 6, s: 'Cada um folga 1 domingo a cada 3.', d: 5600 },
    { tipo: 'frase', t: 'Esquecer o rodízio vira *passivo trabalhista.*', d: 3200 },
    CTA] },
  { arq: 'v07-lei-11-horas', tema: 'noite', gancho: 'Fechou a loja às 22h? Só volta às 9h.', cenas: [
    { tipo: 'gancho', t: 'Fechou a loja às 22h? Só volta *às 9h.*', lado: 'e', d: 3000 },
    { tipo: 'num', t: 'Descanso mínimo entre um dia e outro', para: '11h', s: 'CLT, art. 66', d: 3600 },
    { tipo: 'chat', nome: 'Gerente da loja', msgs: [['eu', 'Quem fechou hoje pode abrir amanhã às 7h?'], ['ele', 'Não. Saiu às 22h, só pode voltar *às 9h*.'], ['eu', 'Então preciso de outra pessoa na abertura.']], d: 6400 },
    { tipo: 'frase', t: 'A escala tem que respeitar as *11 horas*, todo dia.', d: 3200 },
    CTA] },
  { arq: 'v08-lei-feriado', tema: 'amarelo', gancho: 'Trabalhou no feriado? Tem que compensar.', cenas: [
    { tipo: 'gancho', t: 'Trabalhou no feriado? *Tem que compensar.*', d: 3000 },
    { tipo: 'lista', t: 'Quem trabalha no feriado:', m: 'ok', itens: ['Recebe *em dobro*', 'ou ganha *outra folga*'], s: '', d: 3800 },
    { tipo: 'cal', mes: 'Dezembro 2026', ini: 1, dias: 31, marca: { 25: 'fer' }, leg: [['fer', 'Natal']], s: 'Lei 605/49', d: 4200 },
    { tipo: 'frase', t: 'O app já traz os feriados *nacionais*, do *estado* e da sua *cidade*.', d: 4000 },
    CTA] },
  { arq: 'v09-lei-esocial', tema: 'plantao', tarja: 'PRAZO', tarjaSub: 'eSocial até 15/01/2027', gancho: '15 de janeiro de 2027. Anote.', cenas: [
    { tipo: 'gancho', t: '15 de janeiro de 2027. *Anote.*', s: 'É o prazo do eSocial.', d: 3000 },
    { tipo: 'frase', t: 'Todo contrato ativo precisa ser *atualizado no eSocial*.', d: 3600 },
    { tipo: 'lista', t: 'Com:', m: 'ok', passo: 450, itens: ['Os dias de trabalho', 'As 2 folgas', 'Os horários', 'A carga semanal'], d: 4200 },
    { tipo: 'frase', t: 'Primeiro a escala. *Depois o eSocial.*', s: 'Leve a escala pronta para o seu contador.', d: 3800 },
    CTA] },
  { arq: 'v10-lei-hora-extra', tema: 'papel', gancho: 'A hora extra não acabou.', cenas: [
    { tipo: 'gancho', t: 'A hora extra *não acabou.*', d: 3000 },
    { tipo: 'frase', t: 'O que passar do limite é *hora extra*, com adicional mínimo de *50%*.', d: 4000 },
    { tipo: 'frase', t: 'Ou vai para o [banco de horas,] conforme a CLT.', d: 3400 },
    { tipo: 'quiz', p: 'E o banco de horas de antes de 16/12?', r: 'Vale', e: 'O que foi acumulado até 15/12/2026 segue o acordo antigo.', d: 5000 },
    CTA] },

  // ---------- 2. Nichos ----------
  { arq: 'v11-mercado-sabado', tema: 'noite', gancho: 'Dono de mercado: quem fica no caixa no sábado?', cenas: [
    { tipo: 'gancho', t: 'Dono de mercado: quem fica no caixa *no sábado?*', d: 3000 },
    { tipo: 'tabela', t: 'Todo mundo quer folgar no fim de semana', furo: [5, 6], linhas: [['Ana', 'TTTTTFF'], ['Bruno', 'TTTTTFF'], ['Carla', 'FTTTTTF'], ['Diego', 'TTTTTFF'], ['Eva', 'TFTTTTF']], s: 'Sábado e domingo *descobertos*.', d: 5400 },
    { tipo: 'num', t: '2 pessoas por dia na semana, 3 no sábado e domingo', de: '3,2', para: '4', s: '16 ÷ 5 = 3,2. Você precisa de *4 pessoas*.', d: 5000 },
    { tipo: 'frase', t: 'O app faz essa conta e monta a escala com o *rodízio do domingo*.', d: 3800 },
    CTA] },
  { arq: 'v12-mercado-domingo', tema: 'amarelo', gancho: 'Mercado abre domingo. E a folga de domingo?', cenas: [
    { tipo: 'gancho', t: 'Mercado abre domingo. E a folga *de domingo?*', d: 3000 },
    { tipo: 'frase', t: 'No comércio, cada um folga *1 domingo a cada 3 semanas*.', d: 3600 },
    { tipo: 'rodizio', t: 'Assim ninguém fica sem', pessoas: ['Caixa 1', 'Caixa 2', 'Caixa 3', 'Repositor', 'Açougue', 'Padaria'], sem: 6, s: 'E a loja nunca fica vazia no domingo.', d: 5600 },
    { tipo: 'frase', t: 'O app gira o domingo sozinho e *avisa* se alguém passou de 3.', d: 3800 },
    CTA] },
  { arq: 'v13-farmacia-farmaceutico', tema: 'foto', foto: 'foto-farmacia.jpg', gancho: 'Farmácia na 5x2: e o farmacêutico no domingo?', cenas: [
    { tipo: 'gancho', t: 'Farmácia na 5x2: e o farmacêutico *no domingo?*', pos: 'baixo', d: 3200 },
    { tipo: 'frase', t: 'Farmacêutico presente durante *todo o horário*.', s: 'Lei 13.021/2014', pos: 'baixo', d: 3600 },
    { tipo: 'frase', t: 'Abre mais de 9h por dia? *2 farmacêuticos*, um em cada turno.', pos: 'baixo', d: 4000 },
    { tipo: 'semana', t: 'E cada um com 2 folgas por semana', folgas: [1, 6], s: 'No improviso, a conta *não fecha*.', d: 4600 },
    { tipo: 'frase', t: 'O app garante o farmacêutico em *todos os dias abertos*.', pos: 'baixo', d: 3600 },
    CTA] },
  { arq: 'v14-farmacia-quantos', tema: 'papel', gancho: 'Farmácia aberta 7 dias. Quantos você precisa?', cenas: [
    { tipo: 'gancho', t: 'Farmácia aberta 7 dias. *Quantos você precisa?*', lado: 'e', d: 3000 },
    { tipo: 'passos', t: 'A conta rápida', itens: ['Some o mínimo de pessoas de cada dia aberto', 'Divida por 5', 'Arredonde para cima'], d: 4600 },
    { tipo: 'num', t: '2 por dia na semana, 3 no fim de semana', de: '16 ÷ 5', para: '4', s: '*4 pessoas* para cobrir tudo.', d: 4800 },
    { tipo: 'frase', t: 'E cada uma com *1 domingo de folga a cada 3 semanas*.', d: 3600 },
    CTA] },
  { arq: 'v15-restaurante-fim-de-semana', tema: 'foto', foto: 'foto-restaurante.jpg', gancho: 'Restaurante: o movimento é sábado e domingo.', cenas: [
    { tipo: 'gancho', t: 'Restaurante: o movimento é *sábado e domingo.*', pos: 'baixo', d: 3000 },
    { tipo: 'semana', t: 'E todo mundo quer folgar...', folgas: [], x: [5, 6], s: 'Sábado e domingo *descobertos*.', d: 4400 },
    { tipo: 'semana', t: 'Na 5x2, as folgas vão para o meio da semana', folgas: [1, 2], s: 'E o domingo de folga *gira* entre a equipe.', d: 4600 },
    { tipo: 'frase', t: 'Mais gente no fim de semana. *Ninguém sem folga.*', pos: 'baixo', d: 3400 },
    CTA] },
  { arq: 'v16-lanchonete-turnos', tema: 'azul', gancho: 'Lanchonete fecha 23h. Quem abre às 7h?', cenas: [
    { tipo: 'gancho', t: 'Lanchonete fecha 23h. Quem abre *às 7h?*', d: 3000 },
    { tipo: 'num', t: 'Entre um dia e outro, no mínimo', para: '11h', s: 'de descanso. Quem fechou *não abre*.', d: 3800 },
    { tipo: 'vs', a: 'No improviso', ai: ['Quem fechou abre no outro dia', 'Domingo sempre com os mesmos', 'Folga trocada no WhatsApp'], b: 'No app', bi: ['Entrada e saída de cada um na escala', 'Domingo em rodízio', 'Escala no WhatsApp de cada um'], d: 6800 },
    CTA] },
  { arq: 'v17-salao-sabado', tema: 'foto', foto: 'foto-salao.jpg', gancho: 'Salão: sábado é o dia que mais fatura.', cenas: [
    { tipo: 'gancho', t: 'Salão: sábado é o dia que *mais fatura.*', pos: 'baixo', d: 3000 },
    { tipo: 'frase', t: 'E é o dia que *ninguém pode folgar*.', pos: 'baixo', d: 3000 },
    { tipo: 'semana', t: 'Folga de segunda e domingo', folgas: [0, 6], s: 'Sábado com a equipe *completa*.', d: 4600 },
    { tipo: 'frase', t: 'Cada profissional com 2 folgas e a *agenda de sábado cheia*.', pos: 'baixo', d: 3600 },
    CTA] },
  { arq: 'v18-clinica-12x36', tema: 'papel', gancho: 'Clínica com recepção e plantão? Dá para juntar.', cenas: [
    { tipo: 'gancho', t: 'Clínica com recepção e plantão? *Dá para juntar.*', d: 3000 },
    { tipo: 'quiz', p: 'Dá para ter 5x2 e 12x36 na mesma equipe?', r: 'Sim', e: 'No cadastro de cada pessoa você escolhe a jornada.', d: 5000 },
    { tipo: 'frase', t: 'A 12x36 trabalha dia sim, dia não, e *conta na cobertura* de cada dia.', d: 4000 },
    { tipo: 'frase', t: 'Atenção: a 12x36 dá média de *42h*, acima das 40h de 2027.', s: 'Confirme o acordo com o contador.', d: 4400 },
    CTA] },
  { arq: 'v19-loja-shopping-domingo', tema: 'foto', foto: 'foto-atendimento.jpg', gancho: 'Loja de shopping abre domingo e feriado.', cenas: [
    { tipo: 'gancho', t: 'Loja de shopping abre *domingo e feriado.*', pos: 'baixo', d: 3000 },
    { tipo: 'frase', t: 'Shopping aberto 7 dias. Cada vendedor com *2 folgas*.', pos: 'baixo', d: 3400 },
    { tipo: 'tabela', t: 'Uma semana, 5 vendedores', linhas: [['Ana', 'FFTTTTT'], ['Bia', 'TFFTTTT'], ['Caio', 'TTFFTTT'], ['Duda', 'TTTFFTT'], ['Edu', 'TTTTFFT']], s: 'Sábado e domingo *cobertos*.', d: 5400 },
    { tipo: 'frase', t: 'Feriado trabalhado: *dobro ou outra folga*.', pos: 'baixo', d: 3200 },
    CTA] },
  { arq: 'v20-loja-vendedores', tema: 'verde', gancho: 'Quantos vendedores sua loja precisa na 5x2?', cenas: [
    { tipo: 'gancho', t: 'Quantos vendedores sua loja precisa *na 5x2?*', d: 3000 },
    { tipo: 'frase', t: 'Mais gente na *sexta, no sábado e no domingo.*', d: 3200 },
    { tipo: 'num', t: '2 por dia na semana, 3 no fim de semana', de: '3,2', para: '4', s: '16 ÷ 5 = 3,2. São *4 vendedores*.', d: 5000 },
    { tipo: 'cel', img: 'iphone-quiz.webp', t: 'Você diz o mínimo de cada dia', d: 3800 },
    { tipo: 'frase', t: 'E a escala sai *pronta*, dentro da lei.', d: 3000 },
    CTA] },

  // ---------- 3. Dúvidas frequentes ----------
  { arq: 'v21-duvida-folgas-juntas', tema: 'zap', gancho: 'Preciso dar as 2 folgas juntas?', cenas: [
    { tipo: 'gancho', t: 'Preciso dar as 2 folgas *juntas?*', d: 3000 },
    { tipo: 'chat', msgs: [['eu', 'Preciso dar as 2 folgas juntas?'], ['ele', 'Não é obrigatório.'], ['ele', 'Mas é *melhor* para quem trabalha.'], ['ele', 'O app junta as folgas *sempre que dá*.']], d: 8400 },
    { tipo: 'semana', t: 'Exemplo', folgas: [2, 3], s: 'Quarta e quinta: 2 dias seguidos de descanso.', d: 4400 },
    CTA] },
  { arq: 'v22-duvida-quem-trabalha-domingo', tema: 'amarelo', gancho: 'Quem trabalha no domingo?', cenas: [
    { tipo: 'gancho', t: 'Quem trabalha *no domingo?*', d: 2800 },
    { tipo: 'quiz', p: 'Todo mundo tem que folgar todo domingo?', r: 'Não', e: 'É rodízio. No comércio, 1 domingo de folga a cada 3 semanas.', d: 5200 },
    { tipo: 'frase', t: 'Mulheres: domingo de folga *a cada 15 dias*.', s: 'CLT, art. 386', d: 3600 },
    { tipo: 'frase', t: 'Nas outras atividades: *1 a cada 4 semanas*.', d: 3200 },
    CTA] },
  { arq: 'v23-duvida-12x36', tema: 'noite', gancho: 'E a 12x36? Acabou?', cenas: [
    { tipo: 'gancho', t: 'E a 12x36? *Acabou?*', d: 2800 },
    { tipo: 'quiz', p: 'A emenda acabou com a 12x36?', r: 'Não', e: 'A 12x36 continua prevista na CLT.', d: 4600 },
    { tipo: 'num', t: 'Média da 12x36 por semana', para: '42h', s: 'Acima das *40h* que valem a partir de 16/12/2027.', d: 4200 },
    { tipo: 'frase', t: 'Confirme com o contador o *acordo* e as horas a compensar.', d: 3600 },
    CTA] },
  { arq: 'v24-duvida-mei', tema: 'papel', gancho: 'MEI e empresa pequena também entram na 5x2?', cenas: [
    { tipo: 'gancho', t: 'MEI e empresa pequena *também entram?*', lado: 'e', d: 3000 },
    { tipo: 'quiz', p: 'A regra vale para empresa pequena?', r: 'Vale', e: 'A regra vale para *todos os portes*.', d: 4400 },
    { tipo: 'frase', t: 'A emenda prevê transição para MEI e pequenas, por uma lei complementar que *ainda não saiu*.', s: 'Até ela sair, vale a regra geral.', d: 5400 },
    { tipo: 'frase', t: 'Lembrando: o MEI pode ter só *1 empregado* registrado.', d: 3400 },
    CTA] },
  { arq: 'v25-duvida-quantos-funcionarios', tema: 'amarelo', gancho: 'Vou precisar contratar mais gente?', cenas: [
    { tipo: 'gancho', t: 'Vou precisar contratar *mais gente?*', d: 2800 },
    { tipo: 'passos', t: 'Faça a conta:', itens: [['Some o mínimo de pessoas de cada dia aberto'], ['Divida por 5'], ['Arredonde para cima']], d: 4600 },
    { tipo: 'frase', t: 'Exemplo: 2 por dia de segunda a sexta e 3 no sábado e domingo = *16*.', d: 4200 },
    { tipo: 'num', t: '16 ÷ 5', de: '3,2', para: '4', s: 'Você precisa de *4 pessoas*.', d: 4400 },
    CTA] },
  { arq: 'v26-duvida-folga-fixa', tema: 'zap', gancho: 'Funcionário pediu folga fixa. Pode?', cenas: [
    { tipo: 'gancho', t: 'Funcionário pediu folga fixa. *Pode?*', d: 2800 },
    { tipo: 'chat', nome: 'Sua Escala 5x2', msgs: [['eu', 'A Bia pediu folga fixa na quarta. Pode?'], ['ele', 'Pode. A outra folga entra no *rodízio*.'], ['ele', 'E o domingo de folga dela continua valendo.']], d: 7600 },
    { tipo: 'semana', t: 'A semana da Bia', folgas: [2, 6], s: 'Quarta fixa, a outra folga *gira*.', d: 4400 },
    CTA] },
  { arq: 'v27-duvida-abrir-domingo', tema: 'verde', gancho: 'Posso abrir minha loja no domingo?', cenas: [
    { tipo: 'gancho', t: 'Posso abrir minha loja *no domingo?*', d: 2800 },
    { tipo: 'quiz', p: 'O comércio pode abrir no domingo?', r: 'Depende', cor: 'meio', e: 'Depende da lei do seu *município*.', d: 4600 },
    { tipo: 'frase', t: 'Abriu? A escala de revezamento é *mensal* e fica à disposição da fiscalização.', d: 4400 },
    { tipo: 'frase', t: 'No app ela sai em *PDF*, pronta para imprimir.', d: 3200 },
    CTA] },
  { arq: 'v28-duvida-5x2-sabado-domingo', tema: 'azul', gancho: '5x2 é folga no sábado e no domingo?', cenas: [
    { tipo: 'gancho', t: '5x2 é folga no sábado *e no domingo?*', d: 2800 },
    { tipo: 'quiz', p: 'As 2 folgas têm que ser no fim de semana?', r: 'Não', e: 'São 2 folgas por semana, em qualquer dia.', d: 4800 },
    { tipo: 'semana', t: 'Pode ser assim', folgas: [1, 6], s: 'Uma delas, de preferência, no *domingo*.', d: 4400 },
    { tipo: 'frase', t: 'Comércio aberto no sábado segue *aberto*. Só muda a escala.', d: 3400 },
    CTA] },
  { arq: 'v29-duvida-8h24', tema: 'noite', gancho: 'Posso fazer 8h24 por dia?', cenas: [
    { tipo: 'gancho', t: 'Posso fazer *8h24 por dia?*', d: 2800 },
    { tipo: 'quiz', p: '5 dias de 8h24 sem hora extra?', r: 'Pode', e: 'Na transição: de 16/12/2026 a 15/12/2027.', d: 4800 },
    { tipo: 'num', t: '5 dias × 8h24', para: '42h', s: 'O limite da semana na transição.', d: 3800 },
    { tipo: 'frase', t: 'É uma decisão *provisória* do STF. Fique de olho.', d: 3400 },
    CTA] },
  { arq: 'v30-duvida-fiscalizacao', tema: 'papel', gancho: 'A fiscalização pode pedir minha escala?', cenas: [
    { tipo: 'gancho', t: 'A fiscalização pode pedir *minha escala?*', lado: 'e', d: 2800 },
    { tipo: 'quiz', p: 'Precisa ter a escala do mês guardada?', r: 'Sim', e: 'Onde há trabalho no domingo, a escala de revezamento é *mensal* e fica à disposição da fiscalização.', d: 5800 },
    { tipo: 'icones', t: 'No app, ela sai pronta', n: 3, s: 'PDF, Excel ou impressa.', d: 3800 },
    { tipo: 'cel', img: 'mes.png', t: 'O mês inteiro, com o rodízio do domingo', d: 3800 },
    CTA] },

  // ---------- 4. App e oferta ----------
  { arq: 'v31-app-2-minutos', tema: 'noite', gancho: 'Escala 5x2 pronta em 2 minutos.', cenas: [
    { tipo: 'gancho', t: 'Escala 5x2 pronta *em 2 minutos.*', mascote: 1, d: 3200 },
    { tipo: 'passos', t: 'Você só responde', itens: [['O tipo do seu negócio'], ['Os dias que abre'], ['Quantas pessoas em cada função']], d: 4800 },
    { tipo: 'cel', img: 'iphone-quiz.webp', t: 'Pergunta por pergunta', d: 3600 },
    { tipo: 'cel', img: 'iphone-escala.webp', t: 'E a escala sai pronta', d: 3800 },
    CTA] },
  { arq: 'v32-app-whatsapp', tema: 'zap', gancho: 'Mandou a escala no WhatsApp. Pronto.', cenas: [
    { tipo: 'gancho', t: 'Mandou a escala no WhatsApp. *Pronto.*', d: 3000 },
    { tipo: 'cel', img: 'iphone-saidas.webp', t: 'Toque em Enviar escala', d: 3800 },
    { tipo: 'chat', nome: 'Equipe Loja Centro', msgs: [['eu', 'Escala da semana que vem no link.'], ['ele', 'Recebi! Minha folga é terça e domingo?'], ['eu', 'Isso. E confirma ali que leu.']], d: 6600 },
    { tipo: 'frase', t: 'Cada um vê *a própria escala* e toca em "Li e estou ciente".', d: 3800 },
    CTA] },
  { arq: 'v33-app-formatos', tema: 'azul', gancho: 'PDF, Excel, imagem ou link. Você escolhe.', cenas: [
    { tipo: 'gancho', t: 'PDF, Excel, imagem ou link. *Você escolhe.*', d: 3000 },
    { tipo: 'icones', t: 'A escala sai em todo formato', n: 6, d: 4600 },
    { tipo: 'frase', t: 'Imprime e cola na parede. *Ou manda no grupo.*', d: 3200 },
    { tipo: 'cel', img: 'iphone-saidas.webp', d: 3400 },
    CTA] },
  { arq: 'v34-app-google-play', tema: 'verde', gancho: 'Agora tem app na Google Play.', cenas: [
    { tipo: 'gancho', t: 'Agora tem app *na Google Play.*', d: 3000 },
    { tipo: 'play', t: 'Sua Escala 5x2 no celular', d: 4600 },
    { tipo: 'frase', t: 'Abre direto no celular, em *tela cheia*.', d: 3000 },
    { tipo: 'cel', img: 'dia.png', t: 'Quem trabalha hoje, num toque', d: 3800 },
    CTA] },
  { arq: 'v35-oferta-1990', tema: 'amarelo', gancho: 'R$ 19,90. Sem assinatura.', cenas: [
    { tipo: 'gancho', t: 'R$ 19,90. *Sem assinatura.*', d: 2800 },
    { tipo: 'preco', t: 'Quanto custa?', d: 4200 },
    { tipo: 'lista', t: 'Está incluso:', passo: 500, itens: ['Escala 5x2 dentro da lei', 'Rodízio do domingo', 'WhatsApp, PDF e Excel', 'Férias e atestados'], d: 4800 },
    { tipo: 'frase', t: 'O link de compra está em *suaescala5x2.com*.', d: 3200 },
    CTA] },
  { arq: 'v36-oferta-sem-renovacao', tema: 'papel', gancho: 'Pagou uma vez. Não vem cobrança todo mês.', cenas: [
    { tipo: 'gancho', t: 'Pagou uma vez. *Não vem cobrança todo mês.*', lado: 'e', d: 3000 },
    { tipo: 'frase', t: 'É *1 mês* de acesso por R$ 19,90.', d: 3000 },
    { tipo: 'quiz', p: 'Tem cobrança automática?', r: 'Não', e: 'Pagamento único. Só paga de novo *se quiser renovar*.', d: 4800 },
    { tipo: 'preco', d: 3800 },
    CTA] },
  { arq: 'v37-app-troca-folga', tema: 'noite', gancho: 'Toca no nome e troca a folga.', cenas: [
    { tipo: 'gancho', t: 'Toca no nome e *troca a folga.*', d: 2800 },
    { tipo: 'cel', img: 'semana.png', t: 'A semana inteira numa tela', rola: 260, d: 4200 },
    { tipo: 'frase', t: 'Trocou? O app confere na hora e avisa se ficar *fora da lei*.', d: 3800 },
    { tipo: 'cel', img: 'dia.png', t: 'E mostra quem trabalha hoje', d: 3600 },
    CTA] },
  { arq: 'v38-app-mes', tema: 'foto', foto: 'foto-planejando.jpg', gancho: 'Chega de montar escala no papel.', cenas: [
    { tipo: 'gancho', t: 'Chega de montar escala *no papel.*', pos: 'baixo', d: 3000 },
    { tipo: 'cel', img: 'mes.png', t: 'O mês inteiro de uma vez', foto: 0, d: 4200 },
    { tipo: 'frase', t: 'Feriados, domingos e folgas *num lugar só*.', pos: 'baixo', d: 3200 },
    { tipo: 'preco', s: 'Escala pronta e dentro da lei.', d: 3800 },
    CTA] },

  // ---------- 5. Contador e gestão ----------
  { arq: 'v39-contador-conta-gratis', tema: 'papel', gancho: 'Contador: sua conta é grátis.', cenas: [
    { tipo: 'gancho', t: 'Contador: sua conta é *grátis.*', s: 'Quem paga é o cliente.', d: 3000 },
    { tipo: 'frase', t: 'Seus clientes montam a escala. *Você acompanha* num painel só.', d: 3800 },
    { tipo: 'cel', img: 'contador.png', t: 'Todas as empresas juntas', d: 3800 },
    { tipo: 'lista', passo: 500, itens: ['Quem já fechou o mês', 'Faltas e atestados', 'Pedir o fechamento no WhatsApp'], d: 3800 },
    { tipo: 'frase', t: 'Crie a sua em *suaescala5x2.com/app?contador*', d: 3200 },
    CTA] },
  { arq: 'v40-contador-fechamento', tema: 'noite', gancho: 'Fechamento do mês sem caçar informação.', cenas: [
    { tipo: 'gancho', t: 'Fechamento do mês *sem caçar informação.*', d: 3000 },
    { tipo: 'lista', t: 'O contador recebe:', passo: 500, itens: ['Dias trabalhados e folgas', 'Domingos e feriados trabalhados', 'Faltas, atestados e férias', 'Banco de horas'], d: 4800 },
    { tipo: 'frase', t: 'Mês fechado *congela* os números.', d: 2800 },
    { tipo: 'frase', t: 'O contador recebe o aviso e *baixa pronto*.', d: 3200 },
    CTA] },
  { arq: 'v41-gestao-ferias', tema: 'azul', gancho: 'Férias de um não podem quebrar a escala.', cenas: [
    { tipo: 'gancho', t: 'Férias de um não podem *quebrar a escala.*', d: 3000 },
    { tipo: 'cel', img: 'ausencias.png', t: 'Lance as férias', d: 3800 },
    { tipo: 'frase', t: 'A escala se *refaz sozinha* para cobrir quem saiu.', d: 3400 },
    { tipo: 'frase', t: 'Ficou algum dia descoberto? *O app avisa.*', d: 3000 },
    CTA] },
  { arq: 'v42-gestao-atestado', tema: 'zap', gancho: 'Atestado às 7h da manhã. E agora?', cenas: [
    { tipo: 'gancho', t: 'Atestado às 7h da manhã. *E agora?*', d: 2800 },
    { tipo: 'chat', nome: 'Bia (caixa)', msgs: [['ele', 'Bom dia, estou com atestado hoje.'], ['eu', 'Melhoras! Vou ajustar a escala.']], d: 5000 },
    { tipo: 'frase', t: 'Lança o atestado e você vê *o furo do dia* na hora.', d: 3600 },
    { tipo: 'frase', t: 'Troca uma folga em 1 toque. E o atestado já vai para o *fechamento do contador*.', d: 4400 },
    CTA] },
  { arq: 'v43-gestao-funcionario-novo', tema: 'verde', gancho: 'Contratou alguém no meio do mês?', cenas: [
    { tipo: 'gancho', t: 'Contratou alguém *no meio do mês?*', d: 2800 },
    { tipo: 'passos', itens: [['Cadastre em Colaboradores'], ['Escolha a função e o horário'], ['As próximas semanas se ajustam']], d: 4800 },
    { tipo: 'frase', t: 'As semanas que já passaram *ficam como estavam*.', d: 3200 },
    { tipo: 'cel', img: 'colab.png', t: 'A equipe toda numa lista', d: 3600 },
    CTA] },
  { arq: 'v44-gestao-banco-de-horas', tema: 'amarelo', gancho: 'Banco de horas sem caderninho.', cenas: [
    { tipo: 'gancho', t: 'Banco de horas *sem caderninho.*', d: 2800 },
    { tipo: 'cel', img: 'banco.png', t: 'O saldo de cada pessoa', d: 3800 },
    { tipo: 'frase', t: 'Deu uma folga extra? Ela pode *descontar do banco* na hora.', d: 3600 },
    { tipo: 'frase', t: 'Prazo para compensar: *6 ou 12 meses*.', s: 'CLT, art. 59', d: 3400 },
    CTA] },
  { arq: 'v45-gestao-ciencia', tema: 'noite', gancho: 'Ele disse que não sabia da folga?', cenas: [
    { tipo: 'gancho', t: 'Ele disse que *não sabia* da folga?', d: 2800 },
    { tipo: 'frase', t: 'Cada um recebe o link da escala e toca em *Li e estou ciente*.', d: 3800 },
    { tipo: 'frase', t: 'A escala mudou? O link *avisa* e mostra o que mudou.', d: 3600 },
    { tipo: 'frase', t: 'E dá para *pedir troca de folga* por ali. Você aprova em 1 toque.', d: 4000 },
    CTA] },
  { arq: 'v46-gestao-varias-unidades', tema: 'papel', gancho: '2 lojas? Cada uma com a sua escala, num app só.', cenas: [
    { tipo: 'gancho', t: '2 lojas? Cada uma com a sua escala, *num app só.*', lado: 'e', d: 3000 },
    { tipo: 'frase', t: 'Cada unidade com seus *feriados* e suas *funções*.', d: 3200 },
    { tipo: 'cel', img: 'inicio.png', t: 'Quem trabalha hoje em cada unidade', d: 3800 },
    { tipo: 'frase', t: 'Gerente edita. Contador *só lê e baixa*.', d: 3200 },
    CTA] },

  // ---------- 6. Datas ----------
  { arq: 'v47-natal', tema: 'verde', gancho: 'Natal na 5x2: quem trabalha no dia 25?', cenas: [
    { tipo: 'gancho', t: 'Natal na 5x2: quem trabalha *no dia 25?*', d: 3000 },
    { tipo: 'cal', mes: 'Dezembro 2026', ini: 1, dias: 31, marca: { 16: 'lei', 25: 'fer' }, leg: [['lei', 'Começa a 5x2'], ['fer', 'Natal']], d: 4600 },
    { tipo: 'frase', t: 'Trabalhou no dia 25? *Dobro ou outra folga.*', d: 3200 },
    { tipo: 'frase', t: 'Monte o fim de ano *agora* e mande para a equipe.', d: 3200 },
    CTA] },
  { arq: 'v48-ano-novo', tema: 'noite', gancho: '1º de janeiro é feriado. Já tem escala?', cenas: [
    { tipo: 'gancho', t: '1º de janeiro é feriado. *Já tem escala?*', d: 3000 },
    { tipo: 'cal', mes: 'Janeiro 2027', ini: 4, dias: 31, marca: { 1: 'fer', 15: 'lei' }, leg: [['fer', 'Feriado'], ['lei', 'Prazo do eSocial']], d: 4600 },
    { tipo: 'frase', t: 'E dia *15/01* é o prazo do eSocial.', d: 3000 },
    { tipo: 'frase', t: 'Escala pronta = contador com *tudo em mãos*.', d: 3200 },
    CTA] },
  { arq: 'v49-dezembro-comercio', tema: 'amarelo', gancho: 'Dezembro no comércio: loja cheia e a lei muda no meio.', cenas: [
    { tipo: 'gancho', t: 'Dezembro no comércio: loja cheia e *a lei muda no meio.*', d: 3200 },
    { tipo: 'linha', itens: [['Até 15/12', 'Ainda 6x1: *1 folga* por semana'], ['16/12 em diante', '5x2: *2 folgas* por semana'], ['25/12', 'Natal: dobro ou outra folga']], d: 5000 },
    { tipo: 'cal', mes: 'Dezembro 2026', ini: 1, dias: 31, marca: { 16: 'lei', 25: 'fer' }, leg: [['lei', 'Começa a 5x2'], ['fer', 'Natal']], d: 4400 },
    { tipo: 'frase', t: 'O app monta *dezembro inteiro*, já com a virada.', d: 3400 },
    CTA] },
  { arq: 'v50-ferias-janeiro', tema: 'foto', foto: 'foto-cafeteria.jpg', gancho: 'Janeiro é mês de férias. E a escala?', cenas: [
    { tipo: 'gancho', t: 'Janeiro é mês de férias. *E a escala?*', pos: 'baixo', d: 3000 },
    { tipo: 'lista', t: 'Antes de aprovar as férias, veja:', m: 'n', itens: ['Quem cobre a função', 'Se algum dia fica descoberto', 'O rodízio do domingo'], d: 4600 },
    { tipo: 'frase', t: 'Lançou as férias? A escala *se refaz sozinha.*', pos: 'baixo', d: 3400 },
    { tipo: 'cel', img: 'ausencias.png', t: 'Férias, atestados e faltas num lugar só', d: 4000 },
    CTA] },
  { arq: 'v51-feriados-2027', tema: 'papel', gancho: 'Os feriados nacionais de 2027.', cenas: [
    { tipo: 'gancho', t: 'Os feriados nacionais *de 2027.*', s: 'Salve para montar a escala.', d: 3000 },
    { tipo: 'lista', m: 'n', passo: 380, itens: ['01/01 sexta: Confraternização', '26/03 sexta: Sexta-feira Santa', '21/04 quarta: Tiradentes', '01/05 sábado: Dia do Trabalho', '07/09 terça: Independência'], d: 4600 },
    { tipo: 'lista', m: 'n', passo: 380, itens: ['12/10 terça: N. Sra. Aparecida', '02/11 terça: Finados', '15/11 segunda: Proclamação', '20/11 sábado: Consciência Negra', '25/12 sábado: Natal'], d: 4600 },
    { tipo: 'frase', t: 'O app já traz esses, os do seu *estado* e os da sua *cidade*.', d: 3400 },
    CTA] },
  { arq: 'v52-feriado-prolongado', tema: 'azul', gancho: 'Feriado prolongado: loja aberta e equipe na escala.', cenas: [
    { tipo: 'gancho', t: 'Feriado prolongado: *loja aberta?*', d: 2800 },
    { tipo: 'frase', t: 'Quem trabalha no feriado recebe *em dobro* ou ganha *outra folga*.', d: 3800 },
    { tipo: 'cel', img: 'feriados.png', t: 'Os feriados no app, por ano', d: 3800 },
    { tipo: 'frase', t: 'Cada feriado aparece *na escala* antes de você enviar.', d: 3200 },
    CTA] },
  { arq: 'v53-carnaval', tema: 'noite', gancho: 'Carnaval é feriado?', cenas: [
    { tipo: 'gancho', t: 'Carnaval *é feriado?*', s: '8 e 9 de fevereiro de 2027', d: 2800 },
    { tipo: 'quiz', p: 'Carnaval é feriado nacional?', r: 'Não', e: 'É *ponto facultativo*. Veja se é feriado no seu estado ou cidade.', d: 5000 },
    { tipo: 'cal', mes: 'Fevereiro 2027', ini: 0, dias: 28, marca: { 8: 'f', 9: 'f' }, leg: [['f', 'Ponto facultativo']], d: 4000 },
    { tipo: 'frase', t: 'No app, os pontos facultativos aparecem *junto dos feriados*.', d: 3400 },
    CTA] },

  // ---------- 7. Antes x depois ----------
  { arq: 'v54-antes-depois-caderno', tema: 'caderno', gancho: 'Escala no caderno: funciona até o sábado.', cenas: [
    { tipo: 'gancho', t: 'Escala no caderno: funciona *até o sábado.*', d: 3000 },
    { tipo: 'frase', t: 'Ana folga terça. Bruno folga quarta. Carla... *e o sábado?*', d: 4000 },
    { tipo: 'frase', t: 'Ninguém lembrou do *domingo da Carla.*', d: 3000 },
    { tipo: 'vs', a: 'No caderno', ai: ['Rasura toda semana', 'Domingo sem controle', 'Ninguém confere a lei'], b: 'No app', bi: ['Pronta em minutos', 'Rodízio automático', 'Aviso se sair da lei'], d: 6400 },
    CTA] },
  { arq: 'v55-antes-depois-planilha', tema: 'noite', gancho: 'Sua planilha quebra no sábado.', cenas: [
    { tipo: 'gancho', t: 'Sua planilha *quebra no sábado.*', d: 2800 },
    { tipo: 'planilha', t: 'A planilha de sempre', s: 'Fim de semana com *?* e ninguém sabe quem vem.', d: 4800 },
    { tipo: 'tabela', t: 'No app', linhas: [['Ana', 'FFTTTTT'], ['Bruno', 'TFFTTTT'], ['Carla', 'TTFFTTT'], ['Diego', 'TTTFFTT'], ['Eva', 'TTTTFFT']], s: 'Sábado e domingo *cobertos*, dentro da lei.', d: 5200 },
    { tipo: 'frase', t: 'E manda no *WhatsApp* de cada um.', d: 2800 },
    CTA] },
  { arq: 'v56-antes-depois-whatsapp', tema: 'zap', gancho: 'Antes: 30 mensagens para trocar uma folga.', cenas: [
    { tipo: 'gancho', t: 'Antes: 30 mensagens para *trocar uma folga.*', d: 3000 },
    { tipo: 'chat', nome: 'Grupo da loja', digita: false, msgs: [['ele', 'Alguém troca o sábado comigo?'], ['ele', 'Eu troco se for o domingo'], ['eu', 'Mas domingo você já folgou semana passada'], ['ele', 'Então quem fica no caixa?'], ['ele', '???']], d: 6400 },
    { tipo: 'frase', t: 'Depois: a pessoa *pede a troca* no link da escala.', d: 3200 },
    { tipo: 'frase', t: 'Você *aprova em 1 toque* e a escala já muda.', d: 3200 },
    CTA] },
  { arq: 'v57-antes-depois-domingo', tema: 'amarelo', gancho: 'Sempre os mesmos trabalhando no domingo?', cenas: [
    { tipo: 'gancho', t: 'Sempre os mesmos trabalhando *no domingo?*', d: 3000 },
    { tipo: 'vs', a: 'Antes', ai: ['Os mesmos 3 todo domingo', 'Reclamação na segunda', 'Risco de processo'], b: 'Depois', bi: ['Domingo em rodízio', 'Cada um sabe o seu', 'Alerta se passar de 3'], d: 6600 },
    { tipo: 'rodizio', pessoas: ['Ana', 'Bruno', 'Carla'], sem: 6, s: '1 domingo de folga a cada 3 semanas.', d: 4400 },
    CTA] },
  { arq: 'v58-antes-depois-tempo', tema: 'caderno', gancho: 'Horas montando escala. Ou 2 minutos.', cenas: [
    { tipo: 'gancho', t: 'Horas montando escala. *Ou 2 minutos.*', d: 3000 },
    { tipo: 'vs', a: 'Na mão', ai: ['Conta folga por folga', 'Confere domingo um por um', 'Refaz quando alguém falta'], b: 'No app', bi: ['Responde umas perguntas', 'Rodízio automático', 'Refaz sozinha'], d: 6600 },
    { tipo: 'cel', img: 'iphone-escala.webp', t: 'Pronta para enviar', d: 3400 },
    { tipo: 'frase', t: 'O tempo que sobra é *seu*.', d: 2800 },
    CTA] },
  { arq: 'v59-antes-depois-fiscalizacao', tema: 'plantao', tarja: 'FISCALIZAÇÃO', tarjaSub: 'Cadê a escala do mês?', gancho: 'Chegou a fiscalização. Cadê a escala?', cenas: [
    { tipo: 'gancho', t: 'Chegou a fiscalização. *Cadê a escala?*', d: 3000 },
    { tipo: 'vs', a: 'Antes', ai: ['Papel na gaveta', 'Rasura e corretivo', 'Domingo sem controle'], b: 'Depois', bi: ['PDF pronto do mês', 'Rodízio registrado', 'Cada um deu ciência'], d: 6600 },
    { tipo: 'frase', t: 'A escala de revezamento é *mensal*. Tenha a sua *pronta*.', d: 3400 },
    { tipo: 'icones', t: 'No app, em PDF, Excel ou impressa', n: 3, d: 3400 },
    CTA] },
  { arq: 'v60-antes-depois-6x1-5x2', tema: 'noite', gancho: 'Sua escala 6x1 contra a 5x2.', cenas: [
    { tipo: 'gancho', t: 'Sua escala 6x1 *contra a 5x2.*', d: 2800 },
    { tipo: 'semana', t: 'Antes: 6x1', folgas: [6], s: '1 folga por semana, até *44h*.', d: 3800 },
    { tipo: 'semana', t: 'Agora: 5x2', folgas: [2, 6], s: '2 folgas por semana, até *42h*.', d: 4200 },
    { tipo: 'frase', t: 'Mesma equipe. Mesmo salário. *Outra escala.*', g: 1, d: 3200 },
    CTA] },
];
// Tempo de leitura: quem ficou curto ganha mais tempo nas cenas do meio (até +45%), para dar 24 s ou mais.
ROTEIROS.forEach(r => {
  const tot = r.cenas.reduce((a, c) => a + (c.d || 4000), 0), meio = r.cenas.slice(1, -1), m = meio.reduce((a, c) => a + (c.d || 4000), 0);
  if (tot >= 24000) return;
  const f = Math.min(1.45, (24000 - (tot - m)) / m);
  r.cenas = r.cenas.map((c, i) => i === 0 || i === r.cenas.length - 1 ? c : { ...c, d: Math.round((c.d || 4000) * f / 100) * 100 });
});
if (typeof module !== 'undefined') module.exports = ROTEIROS;
