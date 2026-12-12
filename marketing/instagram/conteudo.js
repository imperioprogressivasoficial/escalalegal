// Conteúdo dos posts do Instagram da Sua Escala 5x2.
// Fatos tirados de app/public/ajuda.html. Datas escritas com "a partir de" para valer antes e depois de 16/12/2026.

const HASH = '#escala5x2 #fimda6x1 #escala6x1 #pequenasempresas #comercio #departamentopessoal #empreendedor';

const textos = [
  ['Duas folgas por semana para cada funcionário. Parece simples até você tentar montar a escala de uma loja que abre 7 dias.'],
  ['A 6x1 sai de cena a partir de 16/12/2026. A escala da sua empresa precisa mudar junto.'],
  ['O salário não muda. A jornada cai para 42 horas. O que dá trabalho é a escala.'],
  ['Loja aberta 7 dias, 2 pessoas por dia na semana e 3 no fim de semana. Na 5x2 você precisa de pelo menos 4 funcionários. A conta: 16 ÷ 5 = 3,2.'],
  ['Quem trabalha no feriado recebe em dobro ou ganha outra folga. Isso não mudou.'],
  ['No comércio, a folga cai no domingo pelo menos 1 vez a cada 3 semanas.'],
  ['Mulher que trabalha no domingo folga no domingo a cada 15 dias. Está na CLT, art. 386.'],
  ['11 horas de descanso entre o fim de um dia e o começo do outro. Fechou a loja às 22h, só volta às 9h.'],
  ['Folga junta não é obrigatória. Mas pergunta para a sua equipe o que ela prefere.'],
  ['Escala no caderno não avisa quando você esqueceu alguém no domingo.'],
  ['Na fiscalização ou numa reclamação trabalhista, a escala é prova. Guarde a sua.'],
  ['eSocial: todo contrato ativo precisa ser atualizado até 15 de janeiro de 2027. Até de quem já folgava 2 dias.'],
  ['Até 15/12/2027 o limite é 42 horas por semana. Depois, 40.'],
  ['42 horas em 5 dias dá 8h24 por dia, sem hora extra, até 15/12/2027.'],
  ['Passou do limite da semana? É hora extra, com no mínimo 50% a mais, ou banco de horas, conforme a CLT.'],
  ['A pergunta que todo dono está fazendo esta semana: quem vai cobrir o sábado?'],
  ['Montar a escala 5x2 no papel leva a tarde inteira. No app, você responde umas perguntas e ela sai pronta.'],
  ['Sua equipe não precisa instalar nada. Recebe o link no WhatsApp e vê as próprias folgas.'],
  ['Funcionário perguntando "quando eu folgo?" todo dia? Manda o link da escala.'],
  ['Farmácia aberta precisa de farmacêutico durante todo o horário. A escala tem que saber disso.'],
  ['O salário-hora muda de conta: divide por 210 com 42 horas e por 200 com 40.'],
  ['Banco de horas acumulado até 15/12/2026 segue o acordo antigo.'],
  ['MEI pode ter 1 empregado. Na 5x2 ele folga 2 dias, e nesses dias quem cobre é você.'],
  ['Onde há trabalho no domingo, a escala de revezamento é mensal e fica à disposição da fiscalização.'],
  ['Não é só dar mais uma folga. É redistribuir a semana inteira sem deixar dia descoberto.'],
  ['A loja abre igual. A escala muda toda.'],
  ['Dono de pequeno negócio não tem RH. Tem o celular.'],
  ['A 5x2 não é a 6x1 com um dia a mais de folga. É outra conta.'],
  ['Ninguém gosta de saber da folga na véspera.'],
  ['Escala boa é a que sua equipe entende sem você precisar explicar.'],
  ['Quem folgou domingo passado? Se você precisou abrir o caderno para responder, a gente pode ajudar.'],
  ['A 12x36 continua existindo. Mas ela dá, em média, 42 horas por semana, acima das 40 que valem a partir de 16/12/2027.'],
  ['Atestado na segunda de manhã. Quem cobre? Você lança a ausência e vê o dia na hora.'],
  ['Sua contabilidade pode ver a escala e o fechamento do mês sem te pedir planilha.'],
  ['Escala no grupo do WhatsApp em foto torta do caderno? Tem jeito melhor.'],
  ['R$ 19,90 por 1 mês. Sem assinatura. Só paga de novo se quiser renovar.'],
  ['Feriado nacional, estadual e da sua cidade. A escala já sabe de todos.'],
  ['Dezembro é o pior mês para mudar a escala. E a mudança é agora.'],
  ['Uma das duas folgas deve cair no domingo sempre que possível.'],
  ['Funcionário quer trocar a folga? Ele pede pelo link e você aprova com um toque, sem bagunçar a semana.'],
];

const dicas = [
  ['2 folgas', 'por semana', 'Cada pessoa tem 2 folgas de 24 horas na mesma semana. Uma delas no domingo, sempre que possível.'],
  ['42 horas', 'por semana', 'É o limite de 16/12/2026 a 15/12/2027. Pode ser 5 dias de até 8h24, sem hora extra.'],
  ['40 horas', 'a partir de 16/12/2027', 'O caminho mais simples: 5 dias de 8 horas.'],
  ['Salário igual', 'sem redução', 'A emenda proíbe reduzir o salário por causa da redução da jornada.'],
  ['1 domingo', 'a cada 3 semanas', 'No comércio, a folga cai no domingo pelo menos uma vez a cada 3 semanas (Lei 10.101).'],
  ['15 dias', 'domingo das mulheres', 'Para mulheres que trabalham no domingo, o revezamento é quinzenal (CLT, art. 386).'],
  ['Em dobro', 'no feriado', 'Quem trabalha no feriado recebe em dobro ou ganha outra folga (Lei 605/49).'],
  ['11 horas', 'entre um dia e outro', 'É o descanso mínimo entre o fim de uma jornada e o começo da próxima.'],
  ['1 a 2 horas', 'de almoço', 'É o intervalo para quem trabalha mais de 6 horas no dia.'],
  ['15/01/2027', 'prazo do eSocial', 'Todo contrato ativo precisa ser atualizado: dias de trabalho, folgas, horários e carga semanal.'],
  ['50%', 'de hora extra', 'O que passar do limite da semana é hora extra com adicional mínimo de 50%, ou vai para o banco de horas.'],
  ['Divisor 210', 'do salário-hora', 'Com 42 horas, o salário-hora é o salário dividido por 210. Com 40 horas, por 200.'],
  ['Escala mensal', 'onde abre domingo', 'A escala de revezamento é mensal e fica à disposição da fiscalização.'],
  ['Farmacêutico', 'todo dia', 'Farmácia aberta precisa de farmacêutico durante todo o horário (Lei 13.021/2014).'],
  ['1 domingo', 'a cada 4 semanas', 'Fora do comércio, nas atividades que abrem domingo, a regra é pelo menos 1 vez a cada 4 semanas (Portaria MTE 2.041/2026).'],
];

// [foto, titulo, texto]
const G = 'google-ads/imagens/', BL = '../app/public/img/blog/';
const segmentos = [
  [G + 'cafeteria-quadrada.jpg', 'Mercado na 5x2', 'Número mínimo de caixas todo dia, com reforço no fim de semana. Domingo de folga 1 a cada 3 semanas.'],
  [G + 'farmacia-quadrada.jpg', 'Farmácia na 5x2', 'Farmacêutico presente durante todo o horário. Se abre mais de 9 horas, 2 farmacêuticos por dia, um em cada turno.'],
  [G + 'atendimento-quadrada.jpg', 'Loja na 5x2', 'Mínimo de vendedores por dia, com mais gente na sexta, no sábado e no domingo.'],
  [G + 'restaurante-quadrada.jpg', 'Restaurante na 5x2', 'Gente na cozinha todo dia que abre. Domingo de folga 1 a cada 3 semanas.'],
  [G + 'confeitaria-quadrada.jpg', 'Padaria na 5x2', 'Padeiro todo dia. Atenção às 11 horas de descanso de quem faz o pão de madrugada.'],
  [G + 'salao-quadrada.jpg', 'Salão na 5x2', 'Mais profissionais na sexta e no sábado. Domingo de folga 1 a cada 4 semanas.'],
  [G + 'caixa-quadrada.jpg', 'Lanchonete na 5x2', 'Cozinha e balcão cobertos todo dia que abre, com as 2 folgas de cada um na mesma semana.'],
  [G + 'planejando-quadrada.jpg', 'Escritório na 5x2', 'Já folga sábado e domingo? A 5x2 de segunda a sexta sai pronta. Confira só as 42 horas.'],
  [BL + 'foto-domingo-escala-5x2-comercio.webp', 'Domingo no comércio', 'A folga cai no domingo pelo menos 1 vez a cada 3 semanas. Para as mulheres, a cada 15 dias.'],
  [BL + 'foto-banco-de-horas-hora-extra-5x2.webp', 'Feriado na escala', 'Trabalhou no feriado, recebe em dobro ou ganha outra folga. No comércio, depende da convenção e da lei da cidade.'],
  [BL + 'foto-jornada-42-horas.webp', '42 horas na prática', 'Pode ser 5 dias de 8h24 até 15/12/2027. A partir daí, 40 horas: 5 dias de 8 horas.'],
  [BL + 'foto-escala-5x2-6x1-12x36.webp', 'Hora extra e banco de horas', 'Passou do limite, é hora extra de no mínimo 50% ou banco de horas. O banco acumulado até 15/12/2026 segue o acordo antigo.'],
];

// [imagem, titulo, texto, moldura?] moldura = print cru que precisa de borda de celular
const P = '_prints/', IMG = '../app/public/img/';
const app = [
  [IMG + 'iphone-quiz.webp', 'Responda umas perguntas.', 'Dias que abre, quantas pessoas em cada função. A escala sai pronta.'],
  [IMG + 'iphone-escala.webp', 'Quem trabalha e quem folga hoje.', 'Num toque, para cada dia da semana.'],
  [IMG + 'iphone-semana.webp', 'A semana inteira na tela.', 'As 2 folgas de cada um, sem dia descoberto.'],
  [IMG + 'iphone-saidas.webp', 'Mande do jeito que sua equipe usa.', 'WhatsApp, PDF, Excel, Google Planilhas, imagem ou impresso.'],
  [IMG + 'mac-tabela.webp', 'No computador também.', 'O mês inteiro numa tabela, pronta para imprimir.', 'largo'],
  [P + 'dia.png', 'A escala avisa se está dentro da lei.', 'E mostra quem já leu e quem pediu troca de folga.', 'cel'],
  [P + 'mes.png', 'O mês inteiro em cores.', 'Cada cor é um dia de trabalho ou de folga. Bate o olho e entende.', 'cel'],
  [P + 'feriados.png', 'Os feriados já estão lá.', 'Nacionais, do seu estado e da sua cidade, com quanto falta para cada um.', 'cel'],
  [P + 'ausencias.png', 'Falta, atestado, férias.', 'Lança em segundos e a escala se ajusta.', 'cel'],
  [P + 'contador.png', 'Sua contabilidade vê tudo.', 'O contador acompanha a escala e baixa o fechamento do mês.', 'cel'],
];

const perguntas = [
  ['Preciso dar as duas folgas juntas?', 'Não é obrigatório, mas é melhor para quem trabalha. A Sua Escala 5x2 junta as folgas sempre que o mínimo do dia deixa.'],
  ['O salário diminui?', 'Não. A emenda proíbe reduzir o salário por causa da redução da jornada.'],
  ['Posso combinar folga fixa com alguém?', 'Pode. No cadastro da pessoa você marca a folga fixa e a escala respeita.'],
  ['Preciso mexer no eSocial?', 'Sim. Todo contrato ativo precisa ser atualizado até 15/01/2027, mesmo de quem já folgava 2 dias.'],
  ['Meu funcionário precisa baixar app?', 'Não. Ele abre o link, escolhe o nome e vê as próprias folgas.'],
  ['E quem trabalha 12x36?', 'Continua. No app a pessoa trabalha dia sim, dia não e conta na cobertura do dia.'],
  ['Trabalhou no feriado, e agora?', 'Recebe em dobro ou ganha outra folga (Lei 605/49).'],
  ['Sou MEI com 1 funcionário. E aí?', 'Ele folga 2 dias por semana. Nesses dias a loja fica sem funcionário, a não ser que você cubra.'],
  ['Quantas pessoas eu preciso?', 'Some quantas pessoas você quer em cada dia e divida por 5. Loja aberta 7 dias, 2 por dia na semana e 3 no fim de semana: 16 ÷ 5 = 3,2. Ou seja, 4 pessoas.'],
  ['Tem assinatura?', 'Não. É R$ 19,90 por 1 mês. Só paga de novo se quiser renovar.'],
];

const contador = [
  ['texto', 'Contador: seus clientes vão perguntar da 5x2 esta semana. Tenha a resposta pronta.'],
  ['imagem', 'contador/card-contador.png'],
  ['dica', 'Fechamento', 'sem correr atrás', 'O cliente libera o seu acesso e você baixa o fechamento do mês direto no painel.'],
  ['texto', 'Conta de contador é grátis. O cliente libera o seu e-mail e a empresa aparece no seu painel.'],
  ['texto', 'Qual cliente ainda não fechou o mês? No painel do contador você vê em um segundo.'],
];

// Carrosséis: [titulo da capa, foto da capa ou null, slides [[titulo, texto]], legenda]
const carrosseis = [
  ['O que muda com o fim da 6x1', G + 'caixa-quadrada.jpg', [
    ['2 folgas por semana', 'Cada pessoa tem 2 folgas de 24 horas na mesma semana. Uma delas no domingo, sempre que possível.'],
    ['42 horas, depois 40', '42 horas por semana a partir de 16/12/2026. 40 horas a partir de 16/12/2027.'],
    ['O salário fica igual', 'A emenda proíbe reduzir o salário por causa da redução da jornada.'],
    ['O domingo continua no rodízio', 'No comércio, folga no domingo pelo menos 1 vez a cada 3 semanas. Mulheres, a cada 15 dias.'],
    ['eSocial até 15/01/2027', 'Todo contrato ativo precisa ser atualizado com os dias, as folgas, os horários e a carga semanal.'],
  ], 'Salve para consultar depois. Resumo do que muda com a 5x2.'],
  ['Como montar a escala 5x2', G + 'planejando-quadrada.jpg', [
    ['Passo 1', 'Anote os dias que a empresa abre e o horário de cada dia.'],
    ['Passo 2', 'Defina quantas pessoas você precisa em cada dia, no mínimo.'],
    ['Passo 3', 'Some tudo e divida por 5. Esse é o número mínimo de funcionários.'],
    ['Passo 4', 'Distribua 2 folgas para cada um, sem deixar dia abaixo do mínimo.'],
    ['Passo 5', 'Confira o rodízio de domingo, as 11 horas entre jornadas e os feriados.'],
  ], 'O passo a passo para montar a escala 5x2 na mão. Ou deixe o app fazer a conta.'],
  ['Domingo na escala 5x2', BL + 'foto-domingo-escala-5x2-comercio.webp', [
    ['Comércio', 'Folga no domingo pelo menos 1 vez a cada 3 semanas (Lei 10.101).'],
    ['Outras atividades', 'Pelo menos 1 vez a cada 4 semanas (Portaria MTE 2.041/2026).'],
    ['Mulheres', 'Revezamento quinzenal: domingo de folga a cada 15 dias (CLT, art. 386).'],
    ['Escala mensal', 'Onde há trabalho no domingo, a escala de revezamento é mensal e fica à disposição da fiscalização.'],
    ['Convenção coletiva', 'A convenção da sua categoria pode exigir mais. Vale conferir com o contador.'],
  ], 'Tudo sobre o domingo na 5x2, em 5 cartões.'],
  ['5 erros na escala 5x2', null, [
    ['Esquecer o domingo das mulheres', 'Quem trabalha no domingo folga no domingo a cada 15 dias.'],
    ['Deixar dia descoberto', 'Duas folgas para cada um não podem deixar o sábado sem gente.'],
    ['Emendar dias demais', 'Precisa de pelo menos um descanso a cada 6 dias seguidos de trabalho.'],
    ['Esquecer as 11 horas', 'Fechou às 22h, só volta às 9h do dia seguinte.'],
    ['Não avisar a equipe', 'Escala que ninguém viu vira falta e discussão.'],
  ], 'Qual desses você já cometeu? Conta aqui nos comentários.'],
  ['Quantos funcionários eu preciso na 5x2?', G + 'atendimento-quadrada.jpg', [
    ['A regra', 'Cada pessoa trabalha 5 dias por semana. Então some as vagas de todos os dias e divida por 5.'],
    ['Exemplo', 'Loja aberta 7 dias: 2 pessoas de segunda a sexta e 3 no sábado e no domingo.'],
    ['A conta', '2 × 5 + 3 × 2 = 16 vagas na semana. 16 ÷ 5 = 3,2.'],
    ['O resultado', 'Arredonda para cima: 4 pessoas, no mínimo.'],
    ['E o domingo?', 'Com o rodízio de domingo, às vezes precisa de mais uma pessoa. O app faz essa conta.'],
  ], 'A conta que todo dono está fazendo agora.'],
  ['44, 42, 40: as horas da nova lei', null, [
    ['Até 15/12/2026', 'Limite de 44 horas por semana.'],
    ['16/12/2026 a 15/12/2027', 'Limite de 42 horas. Pode ser 5 dias de até 8h24, sem hora extra.'],
    ['A partir de 16/12/2027', 'Limite de 40 horas: 5 dias de 8 horas.'],
    ['Passou do limite?', 'Hora extra de no mínimo 50% ou banco de horas, conforme a CLT.'],
    ['Salário-hora', 'Divide por 210 com 42 horas e por 200 com 40.'],
  ], 'A linha do tempo das horas. Salve este post.'],
  ['A 5x2 em cada tipo de negócio', G + 'restaurante-quadrada.jpg', [
    ['Mercado', 'Mínimo de caixas todo dia, com reforço no fim de semana.'],
    ['Farmácia', 'Farmacêutico durante todo o horário em que abre.'],
    ['Restaurante', 'Gente na cozinha todo dia que abre.'],
    ['Salão', 'Mais profissionais na sexta e no sábado. Domingo de folga 1 a cada 4 semanas.'],
    ['Escritório', 'Já folga sábado e domingo? A 5x2 de segunda a sexta sai pronta.'],
  ], 'Marque aqui quem tem um desses negócios.'],
  ['Contador: a 5x2 dos seus clientes num lugar só', null, [
    ['Conta grátis', 'O contador cria a conta sem pagar nada.'],
    ['O cliente libera', 'Ele coloca o seu e-mail no app e a empresa aparece no seu painel.'],
    ['Você vê tudo', 'Quem fechou o mês, faltas, atestados e quem está ausente hoje.'],
    ['Fechamento pronto', 'Baixa o fechamento de cada mês direto do painel.'],
    ['Cliente atrasado?', 'Pede o fechamento pelo painel, que abre o WhatsApp dele com a mensagem pronta.'],
  ], 'Contador, crie sua conta grátis em suaescala5x2.com/app?contador'],
];

module.exports = { HASH, textos, dicas, segmentos, app, perguntas, contador, carrosseis };
